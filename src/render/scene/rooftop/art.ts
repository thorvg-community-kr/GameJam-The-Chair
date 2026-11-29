import { STAGE_THREE } from '../../../game/stages/rooftop/data';
import { roofFor, roofShape } from '../office/skyline';
import { CLOUD_TONES, puffCloud } from '../shared/cloud-art';

import type { RenderCtx } from '../../context';
const DUSK: Array<[number, string]> = [
    [0, '#8798b5'],
    [0.45, '#ccb0b9'],
    [0.8, '#f3c8a6'],
    [1, '#ffddac'],
];
const DAY: Array<[number, string]> = [
    [0, '#658eaf'],
    [0.45, '#90bacb'],
    [0.8, '#b6cfd4'],
    [1, '#c6d5d6'],
];
const DAY_FROM = -650;
const DAY_AT = -1820;
function mixHex(a: string, b: string, k: number) {
    const channel = (hex: string, i: number) =>
        parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    return (
        '#' +
        [0, 1, 2]
            .map((i) =>
                Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * k)
                    .toString(16)
                    .padStart(2, '0'),
            )
            .join('')
    );
}
export function rooftopSky(ctx: RenderCtx): void {
    const top = -ctx.vertical;
    const bottom = ctx.H / ctx.scale - ctx.vertical;
    const day =
        ctx.state.firstFlight.kind === 'course'
            ? 0
            : ctx.clamp((ctx.player.y - DAY_FROM) / (DAY_AT - DAY_FROM), 0, 1);
    const eased = day * day * (3 - 2 * day);
    ctx.gradientPolygon(
        [
            [ctx.cam, top],
            [ctx.cam + ctx.VW, top],
            [ctx.cam + ctx.VW, bottom],
            [ctx.cam, bottom],
        ],
        ctx.gradientFill(0, top, 0, bottom, {
            stops: DUSK.map(
                ([at, color], i) =>
                    [at, mixHex(color, DAY[i][1], eased)] as [number, string],
            ),
        }),
    );
    for (let layer = 0; layer < 3; layer++) {
        const spacing = 88 + layer * 23;
        const parallax = 0.12 + layer * 0.11;
        const offset = ctx.cam * (1 - parallax);
        const first = Math.floor((ctx.cam - offset) / spacing) - 1;
        const horizon = 470 - layer * 28;
        for (let i = first; i < first + Math.ceil(ctx.VW / spacing) + 3; i++) {
            const seed = Math.abs(Math.imul(i + 121, 1597) ^ (layer * 157));
            const h = 65 + (seed % (120 + layer * 42));
            const nudge = ((((seed >>> 4) % 9) - 4) / 4) * spacing * 0.2;
            const x = i * spacing + offset + nudge;
            const y = horizon - h;
            const w = spacing * (0.55 + (seed % 7) * 0.06);
            const body = ['#bbafb5', '#9c9aa9', '#7c899d'][layer];
            ctx.rect(x, y, w, h + 200, body);
            roofShape((points, color) => ctx.polygon(points, color), x, y, w, {
                roof: roofFor(seed),
                color: body,
            });
            if (layer > 0) {
                drawSkylineWindows(ctx, seed, x, y);
            }
        }
    }
    ctx.beginLayer({ key: 'rooftop-clouds' });
    for (let i = -1; i < 7; i++) {
        const x = i * 330 + ctx.cam * 0.72;
        const y = -360 - ((i + 6) % 3) * 95;
        puffCloud(ctx, x, y, 0.72 + ((i + 6) % 4) * 0.07, {
            seed: 300 + i,
            tone: CLOUD_TONES.dusk,
            options: { alpha: 0.62, fade: true },
        });
    }
    ctx.endLayer();
}
function wallPanels(
    ctx: RenderCtx,
    x: number,
    y: number,
    width: number,
    height: number,
) {
    ctx.gradientPolygon(
        [
            [x, y],
            [x + width, y],
            [x + width, y + height],
            [x, y + height],
        ],
        ctx.gradientFill(x, 0, x + width, 0, {
            stops: [
                [0, '#354c68'],
                [0.3, '#46627f'],
                [1, '#304660'],
            ],
        }),
    );
    const colWidth = 126;
    const rowHeight = 118;
    for (let col = 0; col < width / colWidth; col++) {
        for (let row = 0; row < height / rowHeight; row++) {
            const px = x + 16 + col * colWidth;
            const py = y + 16 + row * rowHeight;
            const w = Math.min(108, x + width - px - 8);
            const h = Math.min(100, y + height - py - 8);
            if (w < 4 || h < 4) {
                continue;
            }
            ctx.rect(px - 2, py - 2, w + 4, h + 4, '#58738c');
            ctx.rect(px, py, w, h, '#2d445f');
            ctx.gradientPolygon(
                [
                    [px + 3, py + 3],
                    [px + w, py + 3],
                    [px + w, py + h],
                    [px + 3, py + h],
                ],
                ctx.gradientFill(px, py, px + w, py + h, {
                    stops: [
                        [0, '#46607b'],
                        [1, '#3c5571'],
                    ],
                }),
            );
        }
    }
}
function column(ctx: RenderCtx, x: number, top: number, bottom: number) {
    ctx.rect(x - 5, top, 37, bottom - top, '#243951');
    ctx.rect(x + 1, top, 9, bottom - top, '#637d94');
    ctx.rect(x + 12, top, 11, bottom - top, '#3c526e');
    for (let y = top + 36; y < bottom; y += 142) {
        ctx.rect(x - 11, y, 48, 19, '#5a728b');
        ctx.rod(x - 11, y, x + 37, y, {
            w: 2,
            c: '#7e93a5',
        });
    }
}
const CEILING_LAMPS = [-180, -30, 120, 270];
export function rooftopCeilingLight(ctx: RenderCtx): void {
    for (const x of CEILING_LAMPS) {
        ceilingLampBeam(ctx, x);
    }
}
/** The soft cone under one fluorescent ceiling lamp; also used by the credits. */
export function ceilingLampBeam(ctx: RenderCtx, x: number): void {
    ctx.gradientPolygon(
        [
            [x - 4, -39],
            [x + 70, -39],
            [x + 117, 312],
            [x - 51, 312],
        ],
        ctx.gradientFill(0, -39, 0, 312, {
            stops: [
                [0, '#ffe0a426'],
                [1, '#ffe0a400'],
            ],
        }),
    );
}
/** One fluorescent ceiling lamp, its tube lit or off; also used by the credits. */
export function ceilingLamp(ctx: RenderCtx, x: number, lit = true): void {
    ctx.rect(x - 5, -54, 76, 15, '#26394f');
    ctx.rect(x, -50, 66, 5, lit ? '#f8d8a2' : '#5d6470');
}
export function rooftopWalls(ctx: RenderCtx): void {
    wallPanels(ctx, -400, -72, 850, 492);
    ctx.rect(-400, -72, 850, 14, '#273d56');
    ctx.rod(-300, -38, 420, -38, {
        w: 12,
        c: '#8192a4',
    });
    ctx.rod(-300, -42, 420, -42, {
        w: 3,
        c: '#b0b9c4',
    });
    for (const x of CEILING_LAMPS) {
        ceilingLamp(ctx, x);
    }
    for (const x of [-110, 218]) {
        ctx.rect(x, 258, 61, 145, '#233a53');
        ctx.rect(x + 4, 262, 53, 137, '#506984');
        ctx.rod(x + 10, 271, x + 10, 386, {
            w: 2,
            c: '#7f92a2',
        });
        ctx.rect(x + 41, 322, 4, 21, '#bcc2bd');
        for (let i = 0; i < 4; i++) {
            ctx.rect(x + 17, 276 + i * 7, 26, 2, '#2d455d');
        }
    }
    column(ctx, 423, -72, 420);
    wallPanels(ctx, 1240, -556, 540, 952);
    column(ctx, 1204, -650, 396);
    column(ctx, 1770, -144, 396);
    for (const x of [1450, 1470]) {
        ctx.rod(x, -440, x, 345, {
            w: 3,
            c: '#293e55',
        });
        for (let y = -400; y < 320; y += 100) {
            ctx.rod(x - 5, y, x + 5, y, {
                w: 2,
                c: '#74869a',
            });
        }
    }
    ctx.rect(1434, 296, 48, 42, '#607890');
    ctx.rect(1438, 300, 40, 34, '#405b76');
    ctx.ellipse(1468, 309, 3, 3, {
        c: '#e7bf7b',
    });
}
function shelf(ctx: RenderCtx, x: number, y: number, width: number) {
    ctx.rect(x, y + 7, width, 13, '#7f91a5');
    ctx.rect(x, y, width, 6, '#f5bf69');
    ctx.rect(x, y, width, 2, '#ffdb9d');
    ctx.rect(x, y + 19, width, 6, '#2c435c');
    for (let bx = x + 22; bx < x + width - 25; bx += 126) {
        ctx.polygon(
            [
                [bx, y + 25],
                [bx + 43, y + 25],
                [bx, y + 72],
            ],
            '#263e56',
        );
        ctx.rod(bx + 2, y + 65, bx + 38, y + 25, {
            w: 8,
            c: '#627b94',
        });
        ctx.rod(bx, y + 25, bx, y + 67, {
            w: 6,
            c: '#4d6782',
        });
    }
}
function steamPipe(
    ctx: RenderCtx,
    x: number,
    y: number,
    width: number,
    {
        height,
        from,
    }: {
        height: number;
        from: number;
    },
) {
    ctx.gradientPolygon(
        [
            [x, y],
            [x + width, y],
            [x + width, y + height],
            [x, y + height],
        ],
        ctx.gradientFill(0, y, 0, y + height, {
            stops: [
                [0, '#d5dbe1'],
                [0.3, '#a3b0bf'],
                [0.75, '#617389'],
                [1, '#3f5068'],
            ],
        }),
    );
    ctx.rect(x, y + 2, width, 2, '#eef2f5');
    for (let fx = x + 14; fx < x + width - 8; fx += 34) {
        ctx.rect(fx, y - 2, 6, height + 4, '#8697ab');
        ctx.rect(fx + 1, y - 2, 2, height + 4, '#c4ccd5');
    }
    const cap = from > 0 ? x + width : x;
    ctx.rect(cap - 3, y - 3, 6, height + 6, '#5d6f86');
    const wall = from > 0 ? x : x + width;
    ctx.polygon(
        [
            [wall, y + height],
            [wall + from * 22, y + height],
            [wall, y + height + 22],
        ],
        '#33485f',
    );
    const gx = x + width / 2;
    ctx.rod(gx, y, gx, y - 7, {
        w: 3,
        c: '#5d6f86',
    });
    ctx.ellipse(gx, y - 12, 6, 6, {
        c: '#e9e4d6',
    });
    ctx.rod(gx, y - 12, gx + 3.5, y - 15.5, {
        w: 1.5,
        c: '#c8352b',
    });
}
function parapet(
    ctx: RenderCtx,
    x: number,
    y: number,
    width: number,
    height: number,
) {
    ctx.gradientPolygon(
        [
            [x, y],
            [x + width, y],
            [x + width, y + height],
            [x, y + height],
        ],
        ctx.gradientFill(x, 0, x + width, 0, {
            stops: [
                [0, '#8091a5'],
                [0.5, '#5b6f88'],
                [1, '#3c516a'],
            ],
        }),
    );
    ctx.rect(x - 3, y - 6, width + 6, 8, '#f3bf70');
    for (let sy = y + 8; sy < y + 40; sy += 12) {
        ctx.polygon(
            [
                [x, sy],
                [x + width, sy - 6],
                [x + width, sy],
                [x, sy + 6],
            ],
            '#f2c14e',
        );
    }
    for (let sy = y + 50; sy < y + height - 10; sy += 46) {
        ctx.rect(x + 3, sy, width - 6, 3, '#2f455c');
    }
}
function shaftCeiling(ctx: RenderCtx) {
    ctx.gradientPolygon(
        [
            [1200, -640],
            [1806, -640],
            [1806, -552],
            [1200, -552],
        ],
        ctx.gradientFill(0, -640, 0, -552, {
            stops: [
                [0, '#2a3e55'],
                [1, '#4f6782'],
            ],
        }),
    );
    ctx.rect(1200, -556, 606, 4, '#8193a6');
    for (let x = 1236; x < 1800; x += 96) {
        ctx.rect(x, -552, 4, 10, '#2d4258');
    }
    ctx.rod(1510, -552, 1510, -536, {
        w: 2,
        c: '#3a4f66',
    });
    ctx.ellipse(1510, -530, 7, 6, {
        c: '#f6d79c',
    });
    ctx.gradientPolygon(
        [
            [1503, -526],
            [1517, -526],
            [1560, -430],
            [1460, -430],
        ],
        ctx.gradientFill(0, -526, 0, -430, {
            stops: [
                [0, '#ffe2a640'],
                [1, '#ffe2a600'],
            ],
        }),
    );
}
export function rooftopPlatforms(ctx: RenderCtx): void {
    if (ctx.visible({ left: 1180, top: -660, right: 1820, bottom: -420 }, 40)) {
        shaftCeiling(ctx);
    }
    for (const b of STAGE_THREE.blocks) {
        if (b.x > ctx.cam + ctx.VW + 80 || b.x + b.width < ctx.cam - 80) {
            continue;
        }
        if (b.id === 'shaft-left') {
            continue;
        }
        if (b.id === 'catwalk') {
            continue;
        }
        if (b.id.endsWith('pad') || b.id === 'duct') {
            shelf(ctx, b.x, b.y, b.width);
            continue;
        }
        if (b.id === 'pipe') {
            ctx.gradientPolygon(
                [
                    [b.x, b.y],
                    [b.x + b.width, b.y],
                    [b.x + b.width, b.y + b.height],
                    [b.x, b.y + b.height],
                ],
                ctx.gradientFill(0, b.y, 0, b.y + b.height, {
                    stops: [
                        [0, '#b6bec8'],
                        [0.3, '#8799ad'],
                        [1, '#526981'],
                    ],
                }),
            );
            for (const x of [b.x + 4, b.x + b.width - 8]) {
                ctx.rect(x, b.y, 5, b.height, '#c1c7cb');
                ctx.ellipse(x + 2, b.y + 7, 1.5, 1.5, {
                    c: '#52657a',
                });
            }
            continue;
        }
        if (b.id.startsWith('pipe-')) {
            steamPipe(ctx, b.x, b.y, b.width, {
                height: b.height,
                from: b.x <= 1240 ? 1 : -1,
            });
            continue;
        }
        if (b.id === 'parapet') {
            parapet(ctx, b.x, b.y, b.width, b.height);
            continue;
        }
        if (b.id === 'rail') {
            ctx.rect(b.x, b.y, b.width, b.height, '#71849a');
            ctx.rect(b.x, b.y, b.width, 5, '#f3bf70');
            ctx.rect(b.x + 3, b.y + 6, 4, b.height - 6, '#b3bcc8');
            continue;
        }
        rooftopPlatformsDetails(ctx, b);
    }
}
function rooftopPlatformsDetails(
    ctx: RenderCtx,
    b: {
        readonly id: string;
        readonly x: number;
        readonly y: number;
        readonly width: number;
        readonly height: number;
    },
) {
    ctx.gradientPolygon(
        [
            [b.x, b.y],
            [b.x + b.width, b.y],
            [b.x + b.width, b.y + b.height],
            [b.x, b.y + b.height],
        ],
        ctx.gradientFill(0, b.y, 0, b.y + 280, {
            stops: [
                [0, '#445d79'],
                [1, '#263e57'],
            ],
        }),
    );
    ctx.rect(b.x, b.y, b.width, 7, '#a9b5c3');
    ctx.rect(b.x, b.y, b.width, 2, '#f2c382');
    ctx.rect(b.x, b.y + 13, b.width, 8, '#253a51');
    if (b.id === 'practice') {
        for (let x = b.x + 14; x < b.x + b.width - 8; x += 16) {
            ctx.rect(x, b.y + 27, 5, b.height - 45, '#7890a6');
        }
    } else {
        for (
            let x = Math.max(b.x + 18, Math.floor(ctx.cam / 86) * 86);
            x < Math.min(b.x + b.width - 54, ctx.cam + ctx.VW + 80);
            x += 86
        ) {
            for (let row = 0; row < 9; row++) {
                const y = b.y + 37 + row * 63;
                ctx.rect(x, y, 55, 37, '#1f344c');
                ctx.rect(
                    x + 4,
                    y + 4,
                    47,
                    29,
                    (Math.floor(x / 86) + row) % 4 === 0
                        ? '#d4b491'
                        : '#62778f',
                );
                ctx.rect(x + 25, y + 3, 4, 31, '#344d68');
            }
        }
    }
}
function drawSkylineWindows(
    ctx: RenderCtx,
    seed: number,
    x: number,
    y: number,
) {
    for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 3; col++) {
            if ((seed + row * 3 + col * 7) % 4 === 0) {
                ctx.rect(x + 10 + col * 16, y + 17 + row * 23, 5, 8, '#efcda0');
            }
        }
    }
}
