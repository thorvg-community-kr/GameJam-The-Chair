import type { SkyHazard, SkyRobot } from '../../../game/stages/sky/data';
import type { RenderCtx } from '../../context';
const CHROME: Array<[number, string]> = [
    [0, '#f7f9fb'],
    [0.35, '#c3ccd6'],
    [0.7, '#6b7889'],
    [1, '#2a313b'],
];
function chrome(
    ctx: RenderCtx,
    x1: number,
    y1: number,
    x2: number,
    {
        y2,
        stops = CHROME,
    }: {
        y2: number;
        stops?: Array<[number, string]>;
    },
) {
    return ctx.gradientFill(x1, y1, x2, y2, {
        stops,
    });
}
function lensEye(
    ctx: RenderCtx,
    h: SkyHazard,
    [x, y]: [number, number],
    r: number,
    blur: boolean,
) {
    const pulse = 0.8 + Math.sin(h.spin * 0.55) * 0.2;
    // Without the blur the radial gradient alone gives the soft glow.
    if (blur) {
        ctx.beginLayer({ key: `robot-eye-glow-${h.id}`, blur: r * ctx.scale });
    }
    ctx.ellipse(x, y, r * 2.6, r * 2.6, {
        c: ctx.radialFill(
            x,
            y,
            r * 2.6,
            [
                [0, '#ff3a1a'],
                [0.4, '#ff2a1a88'],
                [1, '#ff2a1a00'],
            ],
            pulse * 0.8,
        ),
    });
    if (blur) {
        ctx.endLayer();
    }
    ctx.ellipse(x, y, r * 1.3, r * 1.3, {
        c: chrome(ctx, x - r, y - r, x + r, {
            y2: y + r,
        }),
    });
    ctx.ellipse(x, y, r * 1.05, r * 1.05, {
        c: '#07080a',
    });
    ctx.ellipse(x, y, r * 0.82, r * 0.82, {
        c: ctx.radialFill(
            x,
            y,
            r * 0.82,
            [
                [0, '#fff3b0'],
                [0.12, '#ffcf3a'],
                [0.3, '#ff3a1a'],
                [0.7, '#9a0c06'],
                [1, '#2a0302'],
            ],
            pulse,
        ),
    });
    ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.22, r * 0.14, {
        c: '#ffffffaa',
    });
}
type Stops = Array<[number, string]>;
const MIRROR: Stops = [
    [0, '#ffffff'],
    [0.25, '#cfe2f2'],
    [0.5, '#7d8ea3'],
    [0.62, '#e8eef4'],
    [1, '#3a4452'],
];
function dropletBody(
    ctx: RenderCtx,
    h: SkyHazard,
    gradient: Stops,
    { eye = 4, eyeBlur = true }: { eye?: number; eyeBlur?: boolean } = {},
) {
    const flap = Math.sin(h.spin);
    const ripple = Math.sin(h.spin * 2.3) * 1.2;
    ctx.effectPath(
        [12, -3],
        [
            [26, -6, 40, -6 + flap * 3, 52, -3 + flap * 3],
            [40, 2 + flap * 2, 26, 6, 13, 5],
        ],
        chrome(ctx, 12, -6, 12, {
            y2: 6,
            stops: gradient,
        }),
    );
    ctx.effectPath(
        [2, -3],
        [
            [8, -16 * flap - 8, 16, -28 * flap - 6, 26, -24 * flap - 2],
            [18, -12 * flap - 1, 12, -2, 12, 1],
        ],
        chrome(ctx, 0, -30, 26, {
            y2: 0,
            stops: gradient,
        }),
    );
    ctx.effectPath(
        [-22, -10],
        [
            [-14, -18 + ripple, 2, -12, 14, -5],
            [22, 0, 16, 10, 4, 11],
            [-6, 12, -14, 6, -18, 2],
            [-24, -2, -26, -6, -22, -10],
        ],
        chrome(ctx, 0, -16, 0, {
            y2: 12,
            stops: gradient,
        }),
    );
    ctx.effectPath([-16, -12], [[-8, -15, 4, -11, 12, -6]], '#ffffffaa');
    ctx.effectPath(
        [-22, -8],
        [
            [-28, -10, -33, -5, -31, 1],
            [-28, 0, -25, -1, -22, -1],
        ],
        chrome(ctx, -33, -10, -22, {
            y2: 2,
            stops: gradient,
        }),
    );
    lensEye(ctx, h, [-14, -5], eye, eyeBlur);
    ctx.effectPath(
        [-2, -1],
        [
            [8, 10 * flap + 2, 18, 12 * flap + 4, 24, 8 * flap + 8],
            [12, 8, 4, 6, -2, -1],
        ],
        chrome(ctx, -2, -2, 24, {
            y2: 10,
            stops: gradient,
        }),
    );
}
function blackChrome(ctx: RenderCtx, h: SkyHazard, eyeBlur: boolean) {
    const M: Stops = [
        [0, '#a8b2c0'],
        [0.22, '#2a2f38'],
        [0.5, '#0b0d10'],
        [0.62, '#4a525f'],
        [1, '#07080a'],
    ];
    dropletBody(ctx, h, M, { eye: 4.4, eyeBlur });
    const pulse = 0.55 + Math.sin(h.spin * 0.55) * 0.25;
    ctx.strokePath(
        [-22, -10],
        [[-14, -17, 2, -12, 14, -5]],
        {
            width: 1.1,
            color: ctx.gradientFill(-22, 0, 14, 0, {
                stops: [
                    [0, '#ff3a1a'],
                    [1, '#ff3a1a00'],
                ],
                alpha: pulse,
            }),
            cap: 'round',
        },
        { blend: 'add' },
    );
    ctx.strokePath(
        [-31, 1],
        [[-28, 0, -25, -1, -22, -1]],
        { width: 0.8, color: ctx.tint('#ff3a1a', pulse), cap: 'round' },
        { blend: 'add' },
    );
}
/**
 * A stage 4 robot parrot. `eyeBlur` false draws the eye's glow as a plain
 * radial gradient, for scenes that avoid blur passes (the end credits).
 */
export function robotParrotArt(
    ctx: RenderCtx,
    h: SkyHazard,
    robot: SkyRobot,
    { eyeBlur = true }: { eyeBlur?: boolean } = {},
): void {
    ctx.ox = h.x;
    ctx.oy = h.y;
    ctx.localScale = 1.45;
    if (robot === 'liquid') {
        dropletBody(ctx, h, MIRROR, { eyeBlur });
    } else {
        blackChrome(ctx, h, eyeBlur);
    }
    ctx.ox = ctx.oy = ctx.rotation = 0;
    ctx.localScale = 1;
}
