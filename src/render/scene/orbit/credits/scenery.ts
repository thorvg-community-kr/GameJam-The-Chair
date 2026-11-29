import { VIEW, drawModel } from './figures';
import { withGameArt } from './game-art';
import {
    ROOT,
    child,
    circle,
    ellipsePoints,
    hash,
    lerp,
    line,
    screen,
    shape,
    smooth,
} from './kit';
import { STAGE_FIVE } from '../../../../game/stages/orbit/data';
import { doorPanel } from '../../building/meeting-doors';
import { officeSheet } from '../../office/props';
import { ceilingLamp, ceilingLampBeam } from '../../rooftop/art';
import { ventGrille } from '../../rooftop/duct';
import { placer } from '../../shared/cctv-models';
import { CLOUD_TONES, puffCloud } from '../../shared/cloud-art';
import { desk, plant } from '../../shared/decor';
import {
    EARTH_CITY_COUNT,
    earthCities,
    earthHorizonDip,
    orbitEarth,
    orbitEarthCityLights,
} from '../earth';
import { satelliteModel } from '../watch';

import type { Frame, Kit } from './kit';
import type { RenderCtx } from '../../../context';
import type { Vector } from '../../../types';
import type { EarthCamera } from '../earth';

/**
 * The office has come apart in zero-g above the Earth's night side: floating
 * lamps, clock and plant, and the game's own Earth with its city lights.
 */

/** The three fluorescent ceiling lamps from the rooftop, floating overhead. */
export const LAMPS: readonly number[] = [74, 160, 246];
const LAMP_Y = 8;
const CLOCK = { x: 276, y: 18, r: 8 };
const PLANT = { x: 298, y: 104 };
/** The ending's orbit, where the chair parked. */
const TRAVEL = STAGE_FIVE.checkpoint.z;
/**
 * Over-Earth framing: horizon a little under the middle of the frame, turned
 * so the Korean, Japanese and Chinese cities lie on the visible night side.
 * At the start it eases up from cut ①'s lower horizon.
 */
const EARTH = { from: 0.6, to: 0.48, zoom: 0.3, spin: (21 * Math.PI) / 12 };
const EASE = 0.9;

/** Stage units covered by the screen, so the backdrop reaches every edge. */
export function stageEdges(k: Kit): {
    left: number;
    right: number;
    top: number;
    bottom: number;
} {
    return {
        left: -k.ox / k.s,
        right: (k.ctx.W - k.ox) / k.s,
        top: -k.oy / k.s,
        bottom: (k.ctx.H - k.oy) / k.s,
    };
}

function earthCamera(
    width: number,
    height: number,
    horizon: number,
): EarthCamera {
    const cy = height * 0.5;
    const focal = Math.min(height * 1.65, width * 0.94) * EARTH.zoom;
    return {
        cx: width / 2,
        cy,
        focal,
        roll: 0,
        pitch:
            earthHorizonDip(TRAVEL) -
            Math.atan((horizon * height - cy) / focal),
    };
}
const cameraAt = (ctx: RenderCtx, u: number) =>
    earthCamera(ctx.W, ctx.H, lerp(EARTH.from, EARTH.to, smooth(u / EASE)));

/**
 * The 14 game cities the coworkers go home to, in tap order: visible, clear
 * of the horizon and apart from each other on screen, then scattered so
 * each landing lights a different part of the night side.
 */
export const HOME_CITIES: readonly number[] = (() => {
    const [W, H] = [1000, 510];
    const picked: Array<{ i: number; at: Vector }> = [];
    earthCities(TRAVEL, earthCamera(W, H, EARTH.to), 0, EARTH.spin)
        .map((city, i) => ({ ...city, i }))
        .filter(
            ({ visible, rise, at: [x, y] }) =>
                visible &&
                rise > 0.1 &&
                x > 40 &&
                x < W - 40 &&
                y > EARTH.to * H + 12 &&
                y < H - 12,
        )
        .sort((a, b) => a.at[1] - b.at[1])
        .forEach(({ i, at }) => {
            const apart = picked.every(
                (p) => Math.hypot(p.at[0] - at[0], p.at[1] - at[1]) > 24,
            );
            if (apart && picked.length < 14) {
                picked.push({ i, at });
            }
        });
    const byX = picked.sort((a, b) => a.at[0] - b.at[0]);
    return byX.map((_, j) => byX[(j * 5) % byX.length].i);
})();

/** Where home city `j` is on screen right now, in stage units. */
export function homePoint(k: Kit, u: number, j: number): Vector {
    const cities = earthCities(TRAVEL, cameraAt(k.ctx, u), 0, EARTH.spin);
    const [x, y] = cities[HOME_CITIES[j]].at;
    return [(x - k.ox) / k.s, (y - k.oy) / k.s];
}

/** The game's Earth, all night side; no city is lit yet. */
export function earth(k: Kit, u: number): void {
    orbitEarth(k.ctx, TRAVEL, cameraAt(k.ctx, u), 0, {
        strength: 1,
        night: 1,
        spin: EARTH.spin,
        cityGlow: [],
    });
}

/** The game's city lights, each home city fading in as its coworker lands. */
export function homeLights(k: Kit, u: number, ages: readonly number[]): void {
    const cityGlow = Array.from({ length: EARTH_CITY_COUNT }, () => 0);
    ages.forEach((age, j) => {
        cityGlow[HOME_CITIES[j]] = smooth(age / 0.25);
    });
    orbitEarthCityLights(k.ctx, TRAVEL, cameraAt(k.ctx, u), {
        spin: EARTH.spin,
        cityGlow,
    });
}

/** Deep space: a subtle magenta-plum sky over midnight blue and fixed stars. */
export function space(k: Kit): void {
    const e = stageEdges(k);
    const box: Vector[] = [
        [e.left, e.top],
        [e.right, e.top],
        [e.right, e.bottom],
        [e.left, e.bottom],
    ];
    shape(k, ROOT, box, (kit, f) => ({
        from: screen(kit, f, 0, e.top),
        to: screen(kit, f, 0, e.bottom),
        stops: [
            [0, kit.ctx.rgba('#30103a')],
            [0.32, kit.ctx.rgba('#241136')],
            [0.65, kit.ctx.rgba('#102038')],
            [1, kit.ctx.rgba('#081020')],
        ],
    }));
    const glow = screen(k, ROOT, 130, 26);
    shape(
        k,
        ROOT,
        ellipsePoints(130, 26, 170, 72, 24),
        () => ({
            from: glow,
            to: glow,
            radius: 170 * k.s,
            stops: [
                [0, k.ctx.rgba('#c33a98', 0.24)],
                [0.6, k.ctx.rgba('#6e1c76', 0.1)],
                [1, k.ctx.rgba('#6e1c76', 0)],
            ],
        }),
        { layer: { key: 'credits-magenta-nebula', blend: 'screen' } },
    );
    for (let i = 0; i < 70; i++) {
        const x = lerp(e.left, e.right, hash(i));
        const y = lerp(e.top, e.bottom, hash(i + 100));
        circle(k, ROOT, [x, y, 0.25 + 0.35 * hash(i + 200)], '#faeaff');
    }
}

/** How lit lamp `j` is: 1 until it clicks off, fading over a moment. */
export const lampLight = (u: number, off: number): number =>
    1 - smooth((u - off) / 0.25);

/** The rooftop's fluorescent lamps, adrift; each clicks off after its wave. */
export function lamps(k: Kit, u: number, offs: readonly number[]): void {
    LAMPS.forEach((x, j) => {
        const light = lampLight(u, offs[j]);
        const f = child(
            ROOT,
            [x, LAMP_Y + 1.2 * Math.sin(u * 0.7 + j * 2)],
            0.05 * Math.sin(u * 0.45 + j),
            0.3,
        );
        if (light > 0.01) {
            withGameArt(k, f, [33, -46], (ctx) => ceilingLampBeam(ctx, 0), {
                layer: { key: `credits-lamp-pool-${j}`, opacity: light },
            });
        }
        withGameArt(k, f, [33, -46], (ctx) => ceilingLamp(ctx, 0, light > 0.5));
    });
}

/** The office clock, floating, stopped at quitting time but for its second hand. */
export function clock(k: Kit, u: number): void {
    const f = child(
        ROOT,
        [CLOCK.x, CLOCK.y + 1.5 * Math.sin(u * 0.9)],
        0.12 * Math.sin(u * 0.5),
    );
    circle(k, f, [0, 0, CLOCK.r + 1], '#3a3f4c');
    circle(k, f, [0, 0, CLOCK.r], '#f4efe2');
    for (let h = 0; h < 12; h++) {
        const a = (h / 12) * Math.PI * 2;
        const r0 = h % 3 === 0 ? CLOCK.r - 2 : CLOCK.r - 1.2;
        line(
            k,
            f,
            [
                [Math.sin(a) * r0, -Math.cos(a) * r0],
                [Math.sin(a) * (CLOCK.r - 0.4), -Math.cos(a) * (CLOCK.r - 0.4)],
            ],
            ['#3a3f4c', 0.5],
        );
    }
    // 18:00: the hour hand straight down, the minute hand straight up.
    line(
        k,
        f,
        [
            [0, 0],
            [0, CLOCK.r * 0.5],
        ],
        ['#1b1e29', 1.1],
    );
    line(
        k,
        f,
        [
            [0, 0],
            [0, -CLOCK.r * 0.78],
        ],
        ['#1b1e29', 0.8],
    );
    const tick = (Math.floor(u) / 60) * Math.PI * 2;
    line(
        k,
        f,
        [
            [0, 0],
            [Math.sin(tick) * CLOCK.r * 0.85, -Math.cos(tick) * CLOCK.r * 0.85],
        ],
        ['#d2453a', 0.4],
    );
    circle(k, f, [0, 0, 0.8], '#1b1e29');
}

/** The office plant, drifting by in zero-g. */
export function lobbyPlant(k: Kit, u: number): void {
    withGameArt(
        k,
        child(
            child(ROOT, [PLANT.x, PLANT.y + 1.5 * Math.sin(u * 0.8 + 1)]),
            [0, 0],
            0.15 * Math.sin(u * 0.4),
            0.42,
        ),
        [0, -10],
        (ctx) => plant(ctx, 0),
        { floor: 0 },
    );
}

/** Pieces of the stage the wave worked in, drifting slowly far behind. */
export function driftingArt(
    k: Kit,
    u: number,
    waves: ReadonlyArray<{ from: number; to: number }>,
): void {
    waves.forEach(({ from, to }, w) => {
        const shown =
            smooth((u - from + 0.6) / 0.6) * (1 - smooth((u - to) / 0.6));
        if (shown <= 0.01) {
            return;
        }
        const layer = { key: `credits-drift-${w}`, opacity: 0.45 * shown };
        const p = (u - from + 0.6) / (to - from + 1.2);
        const at = (x0: number, y: number, spin: number): Frame =>
            child(ROOT, [lerp(x0, x0 - 70, p), y], spin * p);
        if (w === 0) {
            withGameArt(
                k,
                child(at(300, 62, 0.2), [0, 0], 0, 0.14),
                [70, -25],
                (ctx) => desk(ctx, 0),
                {
                    layer,
                    floor: 0,
                },
            );
            withGameArt(
                k,
                child(at(330, 34, 2.4), [0, 0], 0, 0.9),
                [0, 0],
                (ctx) => officeSheet(ctx, ctx.C.paper),
                { layer },
            );
        } else if (w === 1) {
            withGameArt(
                k,
                child(at(306, 70, -0.3), [0, 0], 0, 0.09),
                [0, 303],
                (ctx) => doorPanel(ctx, 0, 0),
                { layer },
            );
            withGameArt(
                k,
                child(at(334, 36, 1.2), [0, 0], 0, 0.35),
                [-6, 0],
                (ctx) => ventGrille(ctx, 0, 0, { kind: 'idle', age: 0 }),
                { layer },
            );
        } else {
            withGameArt(
                k,
                child(at(312, 66, 0), [0, 0], 0, 0.1),
                [0, 0],
                // The cloud places itself, so it gets the world point.
                (ctx, origin) =>
                    puffCloud(ctx, origin[0], origin[1], 1, {
                        seed: 7,
                        tone: CLOUD_TONES.ascent,
                    }),
                { layer },
            );
            drawModel(
                k,
                at(340, 34, 0.15),
                { at: [0, 0], scale: 0.08, view: VIEW.front, lift: 2 },
                (view) => satelliteModel(view, placer([0, 15, 0], 0.4)),
                layer,
            );
        }
    });
}
