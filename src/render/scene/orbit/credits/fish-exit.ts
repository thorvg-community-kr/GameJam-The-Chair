import {
    ROOT,
    alpha,
    child,
    circle,
    ellipsePoints,
    fittedSize,
    line,
    rect,
    screen,
    shape,
    text,
    textWidth,
} from './kit';
import { translate } from '../../../../i18n';

import type { Frame, Kit } from './kit';
import type { PathCommand, Vector } from '../../../types';

/** Center of the fish building's round concrete mouth tunnel, in stage units. */
export const FISH_MOUTH: Vector = [73, 86];
/** Point between the dangling pillars where commuters drop toward Earth. */
export const FISH_DROP: Vector = [38, 108];

const SIGN = { w: 54, text: 42 };
const MOUTH = { cx: 34, cy: 10, rx: 8.5, ry: 13.5 };
const PILLARS: ReadonlyArray<{ x: number; h: number; tilt: number }> = [
    { x: -38, h: 16, tilt: -0.03 },
    { x: -20, h: 20, tilt: 0.02 },
    { x: 0, h: 14, tilt: -0.02 },
    { x: 18, h: 18, tilt: 0.04 },
];
const WINDOWS: ReadonlyArray<[number, number, number, number]> = [
    [-40, -11, 6.4, 6.8],
    [-25, -11, 6.4, 6.8],
    [-11, -9, 5.6, 6],
    [-34, 9, 6, 6.8],
    [-16, 9, 6, 6.8],
];

/** Samples points along an elliptical arc. */
function arcPoints(
    [cx, cy]: Vector,
    [rx, ry]: Vector,
    [from, to]: Vector,
    steps = 12,
): Vector[] {
    return Array.from({ length: steps + 1 }, (_, i): Vector => {
        const a = from + (i / steps) * (to - from);
        return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    });
}

/** Zero-g frame of the torn-off concrete fish building floating on the left. */
function fishFrame(u: number): Frame {
    const bobY = 3.2 * Math.sin(u * 0.9);
    const tilt = 0.032 * Math.sin(u * 0.62) - 0.02;
    return child(ROOT, [39, 76 + bobY], tilt);
}

/** Exact screen-space mouth entry point at cut time `u`. */
export function fishMouthPoint(u: number): Vector {
    const f = fishFrame(u);
    const c = Math.cos(f.rot);
    const s = Math.sin(f.rot);
    return [
        f.x + MOUTH.cx * c - MOUTH.cy * s,
        f.y + MOUTH.cx * s + MOUTH.cy * c,
    ];
}

function scaleBandPoints(): Vector[] {
    return [
        [-50, -32],
        [-32, -37],
        [-14, -34],
        [4, -22],
        [-14, -18],
        [-34, -17],
        [-50, -16],
    ];
}

function scaleClip(k: Kit, f: Frame): PathCommand {
    return {
        kind: 'path',
        points: scaleBandPoints().map(([x, y]) => screen(k, f, x, y)),
        fill: '#ffffff',
    };
}

function mouthClip(k: Kit, f: Frame): PathCommand {
    return {
        kind: 'path',
        points: ellipsePoints(
            MOUTH.cx,
            MOUTH.cy,
            MOUTH.rx - 0.8,
            MOUTH.ry - 0.8,
            24,
        ).map(([x, y]) => screen(k, f, x, y)),
        fill: '#ffffff',
    };
}

function pillars(k: Kit, f: Frame) {
    PILLARS.forEach(({ x, h, tilt }) => {
        const p = child(f, [x, 22], tilt);
        shape(
            k,
            p,
            [
                [0, 0],
                [3, 0],
                [2.8, h],
                [1.5, h - 2],
                [0.2, h + 0.8],
            ],
            '#1b2b23',
        );
        line(
            k,
            p,
            [
                [1.4, h - 1],
                [1.1, h + 2.8],
            ],
            ['#5c4b45', 0.55],
        );
    });
}

function body(k: Kit, f: Frame) {
    // Red dorsal fin atop the arched back.
    shape(
        k,
        f,
        [
            [-48, -36],
            [-41, -46],
            [-33, -44],
            [-23, -34],
        ],
        '#7d1e1e',
        { stroke: { width: 0.9, color: '#b03832' } },
    );

    // Massive weathered green concrete fish body sloping to the tubular snout.
    const hull: Vector[] = [
        [-52, -33],
        [-36, -38],
        [-18, -36],
        [0, -25],
        [18, -12],
        [34, -4],
        [32, 24],
        [6, 26],
        [-24, 25],
        [-52, 23],
    ];
    shape(k, f, hull, (kit, frame) => ({
        from: screen(kit, frame, -46, -38),
        to: screen(kit, frame, 34, 26),
        stops: [
            [0, kit.ctx.rgba('#2c4f36')],
            [0.35, kit.ctx.rgba('#1f3e2c')],
            [0.75, kit.ctx.rgba('#173125')],
            [1, kit.ctx.rgba('#0e1e18')],
        ],
    }));

    // Subtle magenta rim-light from the upper sky along the spine.
    line(
        k,
        f,
        [
            [-50, -33],
            [-36, -38],
            [-18, -36],
            [0, -25],
            [18, -12],
            [33, -4],
        ],
        [alpha('#d25fb4', 0.28), 1],
    );

    // Golden-amber painted scales clipped to the upper back.
    const scaleLayer = {
        key: 'credits-fish-scales',
        clip: scaleClip(k, f),
    };
    shape(
        k,
        f,
        scaleBandPoints(),
        (kit, frame) => ({
            from: screen(kit, frame, -48, -36),
            to: screen(kit, frame, 4, -18),
            stops: [
                [0, kit.ctx.rgba('#eaa94c')],
                [0.65, kit.ctx.rgba('#c77a2e')],
                [1, kit.ctx.rgba('#2a4a33', 0)],
            ],
        }),
        { layer: scaleLayer },
    );
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 8; col++) {
            const sx = -47 + col * 6.5 + (row % 2) * 3;
            const sy = -33 + row * 4.8;
            line(
                k,
                f,
                arcPoints([sx, sy], [3.6, 3.6], [0.15, Math.PI - 0.15], 6),
                [alpha('#1c2e1e', 0.55), 0.75],
                { layer: scaleLayer },
            );
        }
    }

    // Weathered moss and shadow patches on the concrete hull.
    shape(k, f, ellipsePoints(-12, -2, 18, 8, 16), alpha('#82af6e', 0.12));
    shape(k, f, ellipsePoints(10, 14, 15, 6.5, 16), alpha('#000000', 0.26));
}

function windowsAndEye(k: Kit, f: Frame, u: number, enterPulse: number) {
    const active = Math.floor(u * 2) % WINDOWS.length;
    WINDOWS.forEach(([wx, wy, ww, wh], idx) => {
        const bright = enterPulse > 0.1 && idx === active ? 1 : 0.82;
        rect(k, f, [wx, wy, ww, wh, 0.5], alpha('#ffe480', bright), {
            stroke: { width: 0.7, color: '#1b2c22' },
        });
        line(
            k,
            f,
            [
                [wx + ww / 2, wy],
                [wx + ww / 2, wy + wh],
            ],
            ['#1b2c22', 0.65],
        );
    });

    // Hollow dark-teal circular glass eye.
    circle(k, f, [4, -7, 6.2], '#0e2426', {
        stroke: { width: 1.2, color: '#5f8a7c' },
    });
    line(
        k,
        f,
        arcPoints([4, -7], [4.4, 4.4], [Math.PI * 1.15, Math.PI * 1.65], 8),
        [alpha('#c3eee1', 0.35), 0.85],
    );
}

function mouthInterior(k: Kit, f: Frame, enterPulse: number) {
    shape(
        k,
        f,
        ellipsePoints(MOUTH.cx, MOUTH.cy, MOUTH.rx, MOUTH.ry, 24),
        '#1b1d1c',
    );
    const layer = {
        key: 'credits-fish-mouth',
        clip: mouthClip(k, f),
    };
    shape(
        k,
        f,
        [
            [MOUTH.cx - MOUTH.rx - 2, MOUTH.cy - MOUTH.ry - 2],
            [MOUTH.cx + MOUTH.rx + 2, MOUTH.cy - MOUTH.ry - 2],
            [MOUTH.cx + MOUTH.rx + 2, MOUTH.cy + MOUTH.ry + 2],
            [MOUTH.cx - MOUTH.rx - 2, MOUTH.cy + MOUTH.ry + 2],
        ],
        (kit, frame) => ({
            from: screen(kit, frame, MOUTH.cx - MOUTH.rx, MOUTH.cy - MOUTH.ry),
            to: screen(kit, frame, MOUTH.cx + MOUTH.rx, MOUTH.cy + MOUTH.ry),
            stops: [
                [0, kit.ctx.rgba('#c9b9a8')],
                [0.48, kit.ctx.rgba('#7a6f68')],
                [1, kit.ctx.rgba('#201d1c')],
            ],
        }),
        { layer },
    );

    // Soft warm tungsten glow inside the concrete tunnel as a commuter enters.
    if (enterPulse > 0.02) {
        const glowAt = screen(k, f, MOUTH.cx - 2, MOUTH.cy);
        shape(
            k,
            f,
            ellipsePoints(
                MOUTH.cx - 1,
                MOUTH.cy,
                MOUTH.rx + 2,
                MOUTH.ry + 2,
                20,
            ),
            () => ({
                from: glowAt,
                to: glowAt,
                radius: 13 * k.s,
                stops: [
                    [0, k.ctx.rgba('#ffe696', 0.72 * enterPulse)],
                    [1, k.ctx.rgba('#ffd278', 0)],
                ],
            }),
            { layer: { ...layer, key: 'credits-fish-glow', blend: 'screen' } },
        );
    }
}

function exitSign(k: Kit, u: number) {
    const { locale } = k.ctx;
    const sign = child(
        ROOT,
        [52 + 1.2 * Math.sin(u * 0.9 + 1), 24 + 1.4 * Math.sin(u * 0.7)],
        0.03 * Math.sin(u * 0.5 + 1),
    );
    rect(k, sign, [-SIGN.w / 2, -8.5, SIGN.w, 17, 3], '#2f8f5a');
    const label = translate('credits.home', locale);
    const size = fittedSize(k, label, 7.6, { maxWidth: SIGN.text });
    const width = textWidth(k, label, size);
    const ax = -(width + 6) / 2 + 2;
    text(k, sign, label, [ax + 4, 0, size], {
        color: '#ffffff',
        align: -1,
    });
    line(
        k,
        sign,
        [
            [ax, -4.5],
            [ax, 2],
        ],
        ['#ffffff', 1.3],
    );
    shape(
        k,
        sign,
        [
            [ax - 2.8, 1],
            [ax + 2.8, 1],
            [ax, 4.8],
        ],
        '#ffffff',
    );
}

/** Back layer of the floating concrete fish building, drawn behind entering commuters. */
export function drawFishExitBack(k: Kit, u: number, enterPulse: number): void {
    const f = fishFrame(u);
    pillars(k, f);
    body(k, f);
    windowsAndEye(k, f, u, enterPulse);
    mouthInterior(k, f, enterPulse);
    exitSign(k, u);
}

/** Front rim of the concrete mouth tunnel, drawn over entering commuters so they slip inside. */
export function drawFishExitFront(k: Kit, u: number): void {
    const f = fishFrame(u);
    line(
        k,
        f,
        arcPoints(
            [MOUTH.cx, MOUTH.cy],
            [MOUTH.rx, MOUTH.ry],
            [Math.PI * 0.55, Math.PI * 1.45],
            14,
        ),
        ['#d4c8ba', 2.2],
    );
    line(
        k,
        f,
        arcPoints(
            [MOUTH.cx - 1.2, MOUTH.cy],
            [MOUTH.rx + 0.6, MOUTH.ry + 0.6],
            [Math.PI * 0.55, Math.PI * 1.45],
            14,
        ),
        ['#182b21', 1.2],
    );
}
