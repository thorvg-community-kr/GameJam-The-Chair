import { cleaningDraw, person } from './cleaning';
import { monitorDraw } from './monitor';
import { officeCopierBody, officeSheet } from './props';
import { roofFor, roofShape } from './skyline';
import { urgentCopierDraw, urgentPapersDraw } from './urgent-copier';
import { windowView } from './window-view';
import { LEVEL } from '../../../game/level';
import { URGENT_VOLLEY_ID } from '../../../game/stages/office/copier/decide';
import { geyserPhase } from '../../../game/stages/office/geyser/decide';
import { translate } from '../../../i18n';
import { EFFECT_STYLE } from '../../art';
import { SIGN_FONT } from '../../fonts';
import { player, debugCollisions } from '../player';
import { ceilingCctvs } from '../shared/ceiling-cctv';
import { officeControlHints } from '../shared/control-hints';
import {
    plant,
    desk,
    binBack,
    binFront,
    practiceFloor,
    checkpointFlag,
    chairPictogram,
} from '../shared/decor';

import type { WindowView } from './window-view';
import type { DeepReadonly, Person } from '../../../game/types';
import type { RenderCtx } from '../../context';
import type { Vector } from '../../types';
const POT_SUNK_Y = 31;
const EXIT = { left: LEVEL.goal - 45, right: LEVEL.goal + 81 };
// Match the camera before building paths. Keep a few screen pixels for
// antialiasing at fractional zoom and along the opening iris.
function inView(ctx: RenderCtx, left: number, right: number) {
    const pad = 3 / ctx.scale;
    return right >= ctx.cam - pad && left <= ctx.cam + ctx.W / ctx.scale + pad;
}
function exitDoor(ctx: RenderCtx, goal: number, wallFoot: number) {
    const top = wallFoot - 205;
    ctx.rect(goal - 35, top, 106, 205, '#677d7e');
    ctx.rect(goal - 27, top + 8, 90, 190, '#b5c4bf');
    ctx.rod(goal + 40, top + 85, goal + 40, top + 124, {
        w: 4,
        c: '#677d7e',
    });
    chairPictogram(ctx, goal + 18, 'exit', top - 70);
}
const PANE = { top: 87, bottom: 266, width: 183 };
function cityRandom(seed: number, index: number) {
    let s = Math.imul(seed ^ index, 0x45d9f3b) >>> 0;
    return () => {
        s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
        return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
    };
}
type CityPath = {
    points: Vector[];
    fill: 'buildingFar' | 'building' | 'lit' | 'flicker';
};
function cityRect(x: number, y: number, w: number, h: number): Vector[] {
    return [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
    ];
}
type CityRow = {
    width: [number, number];
    gap: [number, number];
    height: [number, number];
    body: 'buildingFar' | 'building';
};
function cityRow(
    paths: CityPath[],
    left: number,
    rand: () => number,
    row: CityRow,
) {
    const towers: Array<{
        left: number;
        top: number;
        width: number;
    }> = [];
    const span = (range: [number, number]) =>
        range[0] + rand() * (range[1] - range[0]);
    for (let at = left - rand() * 14; at < left + PANE.width;) {
        const width = span(row.width);
        const top = PANE.bottom - span(row.height) * (PANE.bottom - PANE.top);
        const from = Math.max(at, left);
        const to = Math.min(at + width, left + PANE.width);
        if (to - from > 4) {
            paths.push({
                points: cityRect(from, top, to - from, PANE.bottom - top),
                fill: row.body,
            });
            const roof = roofFor(Math.floor(rand() * 1000));
            if (
                from === at &&
                to === at + width &&
                top - width * 0.6 > PANE.top + 4
            ) {
                roofShape(
                    (points) => paths.push({ points, fill: row.body }),
                    at,
                    top,
                    width,
                    {
                        roof,
                        color: row.body,
                    },
                );
            }
            towers.push({ left: at, top, width });
        }
        at += width + span(row.gap);
    }
    return towers;
}
function buildCity(seed: number, left: number, index: number) {
    const paths: CityPath[] = [];
    const rand = cityRandom(seed, index);
    cityRow(paths, left, rand, {
        width: [34, 58],
        gap: [-8, 8],
        height: [0.48, 0.8],
        body: 'buildingFar',
    });
    const near = cityRow(paths, left, rand, {
        width: [32, 56],
        gap: [4, 22],
        height: [0.24, 0.52],
        body: 'building',
    });
    near.forEach((tower, n) => {
        const size = Math.max(5, tower.width * 0.14);
        let k = 0;
        for (
            let y = tower.top + size * 1.5;
            y + size * 1.2 < PANE.bottom - size;
            y += size * 3, k++
        ) {
            for (const [c, at] of [0.26, 0.58].entries()) {
                const wx = tower.left + tower.width * at;
                if (wx < left + 2 || wx + size > left + PANE.width - 2) {
                    continue;
                }
                const flickers =
                    n === ((index % near.length) + near.length) % near.length &&
                    k === 1 &&
                    c === 0;
                paths.push({
                    points: cityRect(wx, y, size, size * 1.2),
                    fill: flickers ? 'flicker' : 'lit',
                });
            }
        }
    });
    return { seed, left, paths };
}

// Cache only world coordinates. Camera transforms, dusk and the blinking
// light still use the current frame, including after a replay seek.
const cities = new Map<number, ReturnType<typeof buildCity>>();
function windowCity(
    ctx: RenderCtx,
    left: number,
    index: number,
    view: WindowView,
) {
    const seed = ctx.state.skylineSeed;
    let city = cities.get(index);
    if (!city || city.seed !== seed || city.left !== left) {
        city = buildCity(seed, left, index);
        if (cities.size >= 32) {
            cities.clear();
        }
        cities.set(index, city);
    }
    const period = 3.4 + (((index % 3) + 3) % 3) * 0.7;
    const phase = (ctx.t + ((index * 1.37) % period) + period) % period;
    const flicker = phase < 0.38 ? view.unlit : view.lit;
    for (const { points, fill } of city.paths) {
        ctx.polygon(points, fill === 'flicker' ? flicker : view[fill]);
    }
}
function drawOfficeBackground(ctx: RenderCtx) {
    const F = ctx.F;
    const C = ctx.C;
    const VW = ctx.VW;
    const H = ctx.H;
    const scale = ctx.scale;
    const cam = ctx.cam;
    const { GOAL, solids, left, right, bin, cleaning } =
        drawOfficeBackgroundDetails(ctx, cam, VW, H, scale);
    ceilingCctvs(ctx, 940);
    const rearFloor = F - 62;
    ctx.rect(cam, 287, VW, rearFloor - 287, '#a0a7b1');
    ctx.rect(cam, rearFloor - 5, VW, 6, '#848e9d');
    ctx.rect(cam, rearFloor + 1, VW, F - rearFloor - 1, '#aeb3bb');
    if (inView(ctx, GOAL - 45, GOAL + 81)) {
        exitDoor(ctx, GOAL, rearFloor);
    }
    for (const ob of solids) {
        ctx.polygon(
            ob.p.map((v) => [v.x, v.y]),
            C.floor,
        );
        const [topLeft, topRight] = ob.p;
        ctx.rod(topLeft.x, topLeft.y, topRight.x, topRight.y, {
            w: 1.2,
            c: '#a5abb5',
        });
    }
    ctx.rod(cam, rearFloor + 28, cam + VW, rearFloor + 28, {
        w: 0.9,
        c: '#9da5b1',
    });
    for (let x = Math.floor(left / 110) * 110; x < right; x += 110) {
        ctx.rod(x + 15, rearFloor + 1, x, F, {
            w: 1,
            c: '#9ca5b1',
        });
        if (x <= bin.a - 30 || x >= bin.b + 35) {
            ctx.rod(x, F, x - 35, F + 150, {
                w: 1.15,
                c: '#a7adb6',
            });
        }
    }
    for (let x = 110; x < GOAL; x += 420) {
        if (x < left - 200 || x > right) {
            continue;
        }
        if (inView(ctx, x, x + 140)) {
            desk(ctx, x);
        }
        const plantX = x + (x === 110 ? 295 : 205);
        const potX =
            Math.abs(plantX - cleaning.x - 55) < 70 ? plantX + 90 : plantX;
        const clear = (left: number, right: number) =>
            potX + 25 <= left || potX - 25 >= right;
        if (
            inView(ctx, potX - 45, potX + 45) &&
            clear(EXIT.left, EXIT.right) &&
            clear(LEVEL.copier.x - 70, LEVEL.copier.x + 70)
        ) {
            plant(ctx, potX);
        }
    }
}
function drawOfficeBackgroundDetails(
    ctx: RenderCtx,
    cam: number,
    viewportWidth: number,
    height: number,
    scale: number,
) {
    const vertical = ctx.vertical;
    const solids = ctx.solids;
    const cleaning = ctx.cleaning;
    const bin = ctx.bin;
    const GOAL = ctx.GOAL;
    const left = ctx.cam - 100;
    const right = ctx.cam + ctx.VW + 100;
    ctx.rect(cam, -vertical, viewportWidth, height / scale, '#a9afbc');
    ctx.rect(cam, -vertical, viewportWidth, 57 + vertical, '#747d91');
    ctx.rod(cam, 57, cam + viewportWidth, 57, {
        w: 4,
        c: '#d1d1c6',
    });
    const view = windowView(ctx.windowDusk);
    for (
        let i = Math.floor(cam / 235) - 1;
        i < (cam + viewportWidth) / 235 + 1;
        i++
    ) {
        const x = i * 235;
        if (!inView(ctx, x + 17, x + 214)) {
            continue;
        }
        if (x + 214 <= EXIT.left || x + 17 >= EXIT.right) {
            ctx.rect(x + 17, 80, 197, 193, view.frame);
            if (view.skyTop === view.skyBottom) {
                ctx.rect(x + 24, 87, 183, 179, view.skyTop);
            } else {
                ctx.gradientPolygon(
                    [
                        [x + 24, 87],
                        [x + 207, 87],
                        [x + 207, 266],
                        [x + 24, 266],
                    ],
                    ctx.gradientFill(0, 87, 0, 266, {
                        stops: [
                            [0, view.skyTop],
                            [1, view.skyBottom],
                        ],
                    }),
                );
            }
            windowCity(ctx, x + 24, i, view);
            ctx.rod(x + 113, 87, x + 113, 267, {
                w: 4,
                c: view.frame,
            });
            ctx.rod(x + 24, 179, x + 207, 179, {
                w: 3,
                c: view.frame,
            });
        }
        ctx.rect(x + 43, 27, 145, 7, '#f1e9cf');
    }
    return { GOAL, solids, left, right, bin, cleaning };
}
function drawOfficePeople(ctx: RenderCtx) {
    const people = ctx.people;
    const left = ctx.cam - 100;
    const right = ctx.cam + ctx.VW + 100;
    let cleaner: DeepReadonly<Person> | undefined;
    for (const n of people) {
        if (n.x > left && n.x < right) {
            if (n.id === 'cleaner') {
                cleaner = n;
            } else {
                person(ctx, n);
            }
        }
    }
    cleaningDraw(ctx, cleaner);
}
function drawOfficeCopier(ctx: RenderCtx) {
    const { x, burst } = ctx.copier;
    if (inView(ctx, x - 71, x + 65)) {
        officeCopierBody(ctx, x, ctx.F, burst > 0, ctx.t);
    }
    urgentCopierDraw(ctx);
}
function drawOfficePapers(ctx: RenderCtx) {
    const C = ctx.C;
    const papers = ctx.papers;
    for (const z of papers) {
        if (z.volley >= URGENT_VOLLEY_ID || !inView(ctx, z.x - 12, z.x + 12)) {
            continue;
        }
        ctx.withTransform({ ox: z.x, oy: z.y, rotation: z.a }, () =>
            officeSheet(ctx, C.paper),
        );
    }
    urgentPapersDraw(ctx, papers);
}
function drawOfficeGeysers(ctx: RenderCtx) {
    const F = ctx.F;
    const t = ctx.t;
    const left = ctx.cam - 100;
    const right = ctx.cam + ctx.VW + 100;
    for (const g of LEVEL.geysers) {
        if (g.x < left - 80 || g.x > right + 80) {
            continue;
        }
        const phase = geyserPhase(g, t);
        ctx.rect(g.x - 32, F - 2, 64, 6, '#3a414c');
        for (let i = 0; i < 5; i++) {
            ctx.rect(g.x - 28 + i * 12, F + 1, 8, 2, '#1e232c');
        }
        ctx.rect(g.x - 34, F - 6, 68, 5, '#5a6372');
        if (phase.kind === 'warning') {
            const charge = 1 - phase.remaining / 0.8;
            const shake = Math.sin(t * 42) * charge * 2;
            ctx.rect(
                g.x - 30 + shake,
                F - 12,
                60,
                6,
                ctx.tint('#f1d36a', 0.4 + charge * 0.5),
            );
            for (let i = 0; i < 4; i++) {
                ctx.rect(
                    g.x - 22 + i * 12 + shake,
                    F - 10 - charge * 6,
                    8,
                    3 + charge * 4,
                    ctx.tint('#fbe59a', 0.3 + charge * 0.6),
                );
            }
            ctx.ellipse(g.x, F + 10, 42 + charge * 18, 4, {
                c: ctx.tint('#f1d36a', charge * 0.5),
            });
        } else if (phase.kind === 'burst') {
            const u = phase.age / 0.4;
            const envelope = Math.min(
                1,
                phase.age / 0.08,
                phase.remaining / 0.12,
            );
            const topY = F - 40 - Math.min(u, 1) * 150;
            for (let i = 0; i < 9; i++) {
                const sway = Math.sin(t * 9 + i * 1.3) * 10;
                const stripX = g.x - 24 + i * 6 + sway;
                const stripTop = topY + i * 4 - (i % 2) * 8;
                ctx.rect(
                    stripX,
                    stripTop,
                    4,
                    F - stripTop - 2,
                    ctx.tint('#f5f3e8', envelope),
                );
                ctx.rect(stripX, stripTop, 4, 3, ctx.tint('#c9c4b1', envelope));
            }
            for (let i = 0; i < 6; i++) {
                const spin = t * 6 + i * 1.7;
                const ox = Math.sin(spin) * 32;
                const oy = topY - 12 - ((i * 11) % 36);
                ctx.polygon(
                    [
                        [g.x + ox - 8, oy],
                        [g.x + ox + 8, oy - 3],
                        [g.x + ox + 7, oy + 7],
                        [g.x + ox - 7, oy + 8],
                    ],
                    ctx.tint('#efeadb', envelope * 0.9),
                );
            }
            ctx.rect(
                g.x - 36,
                F - 10,
                72,
                10,
                ctx.tint('#e5deca', envelope * 0.5),
            );
        }
    }
}
function drawOfficeForeground(ctx: RenderCtx) {
    const F = ctx.F;
    const state = ctx.state;
    const p = ctx.player;
    practiceFloor(ctx);
    if (inView(ctx, 1373, 1432)) {
        checkpointFlag(ctx, 1400, F, state.officeCheckpoint);
    }
    for (let x = 1490; x < 1545; x += 18) {
        ctx.polygon(
            [
                [x, F - 4],
                [x + 12, F - 4],
                [x + 24, F - 12],
                [x + 12, F - 12],
            ],
            '#e1c38b',
        );
    }
    const showBin = inView(ctx, ctx.bin.x - 110, ctx.bin.x + 110);
    if (showBin) {
        binBack(ctx);
    }
    ctx.ellipse(p.x, F + 8, 45, 5, {
        c: '#91959c',
    });
    if (ctx.inBin) {
        const rider = ctx.player;
        const x = ctx.bin.x;
        const rim = ctx.F - 30;
        const line = (px: number, py: number) =>
            [px, py, px, py, px, py] as [
                number,
                number,
                number,
                number,
                number,
                number,
            ];
        ctx.player = { ...rider, y: ctx.F + POT_SUNK_Y, a: 0 };
        ctx.withLayer(
            {
                key: 'pot-face',
                clip: ctx.pathCommand(
                    [x - 20, rim - 90],
                    [
                        line(x + 26, rim - 90),
                        line(x + 26, rim - 4),
                        line(x - 20, rim - 4),
                    ],
                ),
            },
            () => player(ctx),
        );
        ctx.player = rider;
    } else {
        player(ctx);
    }
    if (showBin) {
        binFront(ctx);
    }
    officeControlHints(ctx);
    debugCollisions(ctx);
    for (const z of ctx.specks) {
        ctx.withTransform({ ox: z.x, oy: z.y, rotation: z.a }, () => {
            ctx.rect(-3, -2, 7, 4, z.color);
        });
    }
}
function drawOfficeOverlays(ctx: RenderCtx) {
    const F = ctx.F;
    const C = ctx.C;
    const VW = ctx.VW;
    const H = ctx.H;
    const scale = ctx.scale;
    const cam = ctx.cam;
    const vertical = ctx.vertical;
    const copier = ctx.copier;
    const x = ctx.copier.x;
    if (ctx.glare > 0) {
        ctx.rect(
            cam,
            -vertical,
            VW,
            H / scale,
            '#fff7d5' +
                Math.round(Math.min(0.22, ctx.glare * 0.16) * 255)
                    .toString(16)
                    .padStart(2, '0'),
        );
    }
    if (copier.flash > 0 && ctx.mode === 'play') {
        const age = EFFECT_STYLE.copierFlashDuration - copier.flash;
        const pop = 0.9 + 0.1 * Math.min(1, age / 0.06);
        const y = F - 205;
        const line = translate('copier.printer', ctx.locale);
        const radiusX = Math.max(
            82,
            ctx.measureText(line, 18, SIGN_FONT) / 2 + 24,
        );
        const burst: Vector[] = Array.from({ length: 24 }, (_, i) => {
            const angle = (i / 24) * ctx.TAU;
            const radius = i % 2 === 0 ? 1 : 0.76;
            return [
                x + Math.cos(angle) * radiusX * radius * pop,
                y + Math.sin(angle) * 37 * radius * pop,
            ];
        });
        ctx.polygon(
            [
                [x - 16, y + 21],
                [x + 5, F - 151],
                [x + 16, y + 20],
            ],
            C.ink,
        );
        ctx.polygon(burst, C.ink);
        ctx.polygon(
            burst.map(([px, py]) => [x + (px - x) * 0.94, y + (py - y) * 0.88]),
            '#fff0bc',
        );
        ctx.label(line, x, y + 6, 18, {
            color: C.ink,
            font: SIGN_FONT,
        });
    }
}
export function drawWorld(ctx: RenderCtx): void {
    ctx.commands = [];
    ctx.ox = ctx.oy = ctx.rotation = 0;
    drawOfficeBackground(ctx);
    drawOfficePeople(ctx);
    drawOfficeCopier(ctx);
    drawOfficePapers(ctx);
    monitorDraw(ctx);
    drawOfficeGeysers(ctx);
    drawOfficeForeground(ctx);
    drawOfficeOverlays(ctx);
}
