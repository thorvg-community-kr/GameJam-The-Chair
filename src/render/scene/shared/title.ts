import { translate } from '../../../i18n';
import { SIGN_FONT } from '../../fonts';
import { sprayPlume } from '../effects/spray';
import { tintOffice } from '../office/window-view';
import { drawWorld } from '../office/world';
import { EDGE, softBeam } from '../opening/light';
import { PathBuilder, push, radial, screenRect } from '../opening/shapes';

import type { RenderCtx } from '../../context';
import type { Gradient, Vector } from '../../types';
export const TITLE_SIGN = {
    left: 0.055,
    top: 0.73,
    width: 0.25,
    height: 0.15,
} as const;
const DASH = 200;
const VIEW = 720;
const QUIET = { from: 2.45, loop: (3 * Math.PI * 2) / 24 };
export function drawTitle(ctx: RenderCtx, time: number): void {
    const saved = {
        cam: ctx.cam,
        VW: ctx.VW,
        scale: ctx.scale,
        vertical: ctx.vertical,
        player: ctx.player,
        state: ctx.state,
        t: ctx.t,
        wheel: ctx.wheel,
        people: ctx.people,
        papers: ctx.papers,
        monitors: ctx.monitors,
    };
    const goal = ctx.GOAL;
    ctx.VW = VIEW;
    ctx.scale = ctx.W / ctx.VW;
    ctx.cam = goal - DASH - ctx.VW * 0.5;
    ctx.vertical = (ctx.H * 0.86) / ctx.scale - ctx.player.y;
    ctx.t = QUIET.from + (time % QUIET.loop);
    ctx.wheel = time * 9;
    ctx.player = {
        ...ctx.player,
        x: goal - DASH,
        a: -0.1 - 0.015 * Math.sin(time * 9),
    };
    ctx.state = {
        ...ctx.state,
        player: ctx.player,
        hasExtinguisher: true,
        spray: {
            ...ctx.state.spray,
            burst: 0.2 + 0.03 * Math.sin(time * 23),
            dir: { x: -0.96, y: 0.28 },
        },
    };
    ctx.people = [];
    ctx.papers = [];
    ctx.monitors = ctx.monitors.map((monitor) => ({
        ...monitor,
        active: false,
        warning: false,
    }));
    ctx.commands = [];
    drawWorld(ctx);
    tintOffice(ctx.commands, 1, 1);
    openDoor(ctx, time);
    speedLines(ctx, time);
    sprayPlume(ctx);
    laptopGlow(ctx);
    vignette(ctx);
    titleWords(ctx);
    startSign(ctx, time);
    Object.assign(ctx, saved);
}
function openDoor(ctx: RenderCtx, time: number) {
    const goal = ctx.GOAL;
    const foot = ctx.F - 62;
    const top = foot - 205;
    const pulse = 0.92 + 0.08 * Math.sin(time * 2.3);
    const [dx, dy] = ctx.screenPoint(goal + 18, top + 100);
    ctx.beginLayer({
        key: 'title-door-glow',
        blend: 'add',
        opacity: 0.8 * pulse,
    });
    screenRect(
        ctx,
        radial(ctx, dx, dy, 420 * ctx.scale, {
            stops: [
                [0, '#d8ffe6'],
                [0.22, '#8fe8b8aa'],
                [0.6, '#3b8a6a33'],
                [1, '#12302600'],
            ],
        }),
    );
    ctx.endLayer();
    ctx.beginLayer({
        key: 'title-door-spill',
        blend: 'screen',
        blur: 10.2,
        blurAxis: 'x',
        opacity: 0.55 * pulse,
    });
    softBeam(ctx, {
        start: [
            ctx.screenPoint(goal - 27, foot),
            ctx.screenPoint(goal + 63, foot),
        ],
        end: [
            ctx.screenPoint(goal - 260, ctx.F + 150),
            ctx.screenPoint(goal + 190, ctx.F + 150),
        ],
        sigma: 8,
        color: '#e9fff1',
        fade: '#9be7c0',
    });
    ctx.endLayer();
    ctx.rect(goal - 27, top + 8, 90, 190, '#f2fff6');
    ctx.polygon(
        [
            [goal + 63, top + 8],
            [goal + 98, top - 6],
            [goal + 98, foot + 14],
            [goal + 63, foot - 7],
        ],
        '#55666a',
    );
    ctx.rod(goal + 88, top + 92, goal + 88, top + 126, {
        w: 4,
        c: '#3d4b4f',
    });
}
function speedLines(ctx: RenderCtx, time: number) {
    const p = ctx.player;
    ctx.beginLayer({ key: 'title-speed', opacity: 0.75 });
    for (let i = 0; i < 6; i++) {
        const y = p.y - 112 + i * 21;
        const run = (time * 1.6 + i * 0.37) % 1;
        const tail = p.x - 60 - run * 150;
        const length = 40 + (i % 3) * 25;
        ctx.rod(tail - length, y, tail, y, {
            w: 3,
            c: ctx.tint('#e9fff1', 1 - run),
        });
    }
    ctx.endLayer();
}
function laptopGlow(ctx: RenderCtx) {
    const [lx, ly] = ctx.screenPoint(ctx.player.x + 44, ctx.player.y - 46);
    ctx.beginLayer({ key: 'title-laptop', blend: 'add', opacity: 0.7 });
    screenRect(
        ctx,
        radial(ctx, lx, ly, 120 * ctx.scale, {
            stops: [
                [0, '#9fd2ff'],
                [0.25, '#6fa9e099'],
                [1, '#2a3b6000'],
            ],
        }),
    );
    ctx.endLayer();
}
function vignette(ctx: RenderCtx) {
    const r = Math.hypot(ctx.W, ctx.H) / 2;
    screenRect(
        ctx,
        radial(ctx, ctx.W * 0.62, ctx.H * 0.5, r, {
            alpha: 0.7,
            stops: [
                [0, '#0b0d1800'],
                [0.5, '#0b0d1800'],
                [1, '#0b0d18f0'],
            ],
        }),
    );
}
function titleWords(ctx: RenderCtx) {
    const left = ctx.W * TITLE_SIGN.left;
    const size = Math.min(ctx.H * 0.2, ctx.W * 0.12);
    const [gx, gy] = [left + size * 1.3, ctx.H * 0.14 + size];
    ctx.beginLayer({ key: 'title-word-glow', blend: 'add', opacity: 0.55 });
    screenRect(
        ctx,
        radial(ctx, gx, gy, size * 2.6, {
            stops: [
                [0, '#7fe7b4aa'],
                [0.5, '#2f7a5a44'],
                [1, '#12302600'],
            ],
        }),
    );
    ctx.endLayer();
    const words: Array<[string, number]> = [
        ['THE', ctx.H * 0.14 + size * 0.5],
        ['CHAIR', ctx.H * 0.14 + size * 1.45],
    ];
    for (const [word, y] of words) {
        const width = ctx.measureText(word, size);
        ctx.screenText(
            word,
            left + width / 2 + size * 0.04,
            y + size * 0.07,
            size,
            {
                fill: '#0b1418',
            },
        );
        ctx.screenText(word, left + width / 2, y, size, {
            fill: '#eafff2',
            opts: {
                outline: { width: size * 0.05, color: '#14262b' },
            },
        });
    }
}
function signGlow(
    ctx: RenderCtx,
    { x, y, w, h }: { x: number; y: number; w: number; h: number },
    glow: number,
) {
    const sigma = h * 0.35;
    const left = x - h * 0.1 - sigma * 3;
    const right = x + w + h * 0.1 + sigma * 3;
    const top = y - h * 0.1;
    const bottom = y + h * 1.1;
    const stops: Gradient['stops'] = [];
    for (const [i, outside] of EDGE.entries()) {
        const t = (i * sigma) / (right - left);
        const color = ctx.rgba('#5fd39a', 1 - outside);
        stops.push([t, color], [1 - t, color]);
    }
    ctx.beginLayer({
        key: 'title-sign-glow',
        blend: 'add',
        blur: sigma,
        blurAxis: 'y',
        opacity: 0.65 * glow,
    });
    push(ctx, {
        kind: 'path',
        points: [
            [left, top],
            [right, top],
            [right, bottom],
            [left, bottom],
        ],
        fill: {
            from: [left, 0],
            to: [right, 0],
            stops: stops.sort(([a], [b]) => a - b),
        },
    });
    ctx.endLayer();
}
function startSign(ctx: RenderCtx, time: number) {
    const x = ctx.W * TITLE_SIGN.left;
    const y = ctx.H * TITLE_SIGN.top;
    const w = ctx.W * TITLE_SIGN.width;
    const h = ctx.H * TITLE_SIGN.height;
    const glow = 0.75 + 0.25 * Math.sin(time * 3);
    signGlow(ctx, { x, y, w, h }, glow);
    push(
        ctx,
        roundRect(x, y, w, h, h * 0.12).command('#557f78', {
            width: Math.max(2, h * 0.05),
            color: '#e2eee0',
        }),
    );
    const u = h / 43;
    const icon = (px: number, py: number): Vector => [
        x + h * 0.18 + px * u,
        y + py * u,
    ];
    const block = (
        px: number,
        py: number,
        pw: number,
        ph: number,
        fill: string,
    ) =>
        push(ctx, {
            kind: 'path',
            points: [
                icon(px, py),
                icon(px + pw, py),
                icon(px + pw, py + ph),
                icon(px, py + ph),
            ],
            fill,
        });
    block(0, 7, 19, 29, '#d5e6da');
    block(4, 12, 11, 24, '#557f78');
    block(5, 14, 3, 11, '#e2eee0');
    block(5, 23, 10, 3, '#e2eee0');
    block(9, 26, 2, 4, '#e2eee0');
    block(6, 29, 8, 2, '#e2eee0');
    for (const wx of [7, 13]) {
        push(ctx, circleAt(...icon(wx, 33), 1.6 * u).command('#e2eee0'));
    }
    const arrowLeft = x + w - h * 0.62;
    const mid = y + h / 2;
    push(ctx, {
        kind: 'path',
        points: [
            [arrowLeft, mid - h * 0.05],
            [arrowLeft + h * 0.24, mid - h * 0.05],
            [arrowLeft + h * 0.24, mid + h * 0.05],
            [arrowLeft, mid + h * 0.05],
        ],
        fill: '#e2eee0',
    });
    push(ctx, {
        kind: 'path',
        points: [
            [arrowLeft + h * 0.18, mid - h * 0.2],
            [arrowLeft + h * 0.42, mid],
            [arrowLeft + h * 0.18, mid + h * 0.2],
        ],
        fill: '#e2eee0',
    });
    const label = translate('button.start', ctx.locale);
    const textLeft = x + h * 0.18 + 24 * u;
    const textRight = arrowLeft - h * 0.12;
    const size = Math.min(
        h * 0.46,
        (textRight - textLeft) / Math.max(0.1, ctx.measureText(label, 1)),
    );
    ctx.screenText(label, (textLeft + textRight) / 2, mid + h * 0.02, size, {
        fill: '#f4fff7',
        opts: { font: SIGN_FONT },
    });
}
function roundRect(x: number, y: number, w: number, h: number, r: number) {
    return new PathBuilder(x + r, y)
        .line(x + w - r, y)
        .corner(x + w, y, x + w, y + r)
        .line(x + w, y + h - r)
        .corner(x + w, y + h, x + w - r, y + h)
        .line(x + r, y + h)
        .corner(x, y + h, x, y + h - r)
        .line(x, y + r)
        .corner(x, y, x + r, y);
}
function circleAt(cx: number, cy: number, r: number) {
    return new PathBuilder(cx + r, cy)
        .corner(cx + r, cy + r, cx, cy + r)
        .corner(cx - r, cy + r, cx - r, cy)
        .corner(cx - r, cy - r, cx, cy - r)
        .corner(cx + r, cy - r, cx + r, cy);
}
