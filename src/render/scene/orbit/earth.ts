import { STAGE_FIVE } from '../../../game/stages/orbit/data';

import type { RenderCtx } from '../../context';
import type { PathCommand, DrawCommand, Vector } from '../../types';
const R = 6371;
type V3 = [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a: V3, b: V3, k = 1): V3 => [
    a[0] + b[0] * k,
    a[1] + b[1] * k,
    a[2] + b[2] * k,
];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3) => scale(a, 1 / Math.max(1e-9, Math.hypot(...a)));
const rad = Math.PI / 180;
const globe = (lon: number, lat: number): V3 => [
    Math.cos(lat * rad) * Math.cos(lon * rad),
    Math.cos(lat * rad) * Math.sin(lon * rad),
    Math.sin(lat * rad),
];
const smooth = (value: number) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
};
const alpha = (value: number) =>
    Math.round(Math.max(0, Math.min(1, value)) * 255)
        .toString(16)
        .padStart(2, '0');
/** Whether a projected outline, grown by `margin` px, can touch the screen. */
const onScreen = (points: Vector[], ctx: RenderCtx, margin = 8) => {
    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    for (const [x, y] of points) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
    }
    return (
        right >= -margin &&
        left <= ctx.W + margin &&
        bottom >= -margin &&
        top <= ctx.H + margin
    );
};
const H = STAGE_FIVE.heights;
const NEAR = 20;
export function earthAltitude(z: number): number {
    return (
        12 +
        110 * smooth((z - H.air) / (H.space - H.air)) +
        280 * smooth((z - H.space) / (H.shadow - H.space))
    );
}
/** Angle of the horizon below level, seen from the chair's altitude. */
export function earthHorizonDip(z: number): number {
    return Math.acos(R / (R + earthAltitude(z)));
}
const TRACK: Array<[number, number]> = [
    [84, 10],
    [88, 12],
    [98, 14.5],
    [108, 16],
    [117, 20],
    [122, 25.5],
    [125.5, 31],
    [126.5, 37],
];
export function groundTrack(z: number): [number, number] {
    const u =
        Math.max(0, Math.min(1, z / STAGE_FIVE.checkpoint.z)) *
        (TRACK.length - 3);
    const i = Math.min(TRACK.length - 4, Math.floor(u));
    const t = u - i;
    const [a, b, c, d] = TRACK.slice(i, i + 4);
    const spline = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
            (-a[k] + c[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t);
    return [spline(0), spline(1)];
}
const LAND: Array<{
    color: string;
    outline: Array<[number, number]>;
    inland?: true;
}> = [
    {
        color: '#5d8a4f',
        outline: [
            [92, 22],
            [94, 18],
            [97, 16],
            [98, 10],
            [100, 7],
            [103, 1.5],
            [104, 1.5],
            [103, 5],
            [101, 7],
            [100, 12],
            [102, 13],
            [105, 9],
            [106, 11],
            [109, 12],
            [109, 15],
            [106, 18],
            [108, 21],
            [110, 21],
            [113, 22],
            [117, 23],
            [120, 26],
            [122, 30],
            [121, 32],
            [120, 34],
            [119, 35],
            [122, 37],
            [121, 39],
            [118, 39],
            [118, 40],
            [121, 41],
            [124, 40],
            [126, 41],
            [128, 42],
            [130, 42.5],
            [131, 43],
            [133, 45],
            [135, 48],
            [132, 52],
            [120, 55],
            [100, 55],
            [85, 50],
            [75, 42],
            [74, 35],
            [76, 33],
            [80, 30],
            [84, 28],
            [88, 27],
            [92, 26],
        ],
    },
    {
        color: '#6b8f4a',
        outline: [
            [68, 23],
            [72, 21],
            [73, 16],
            [75, 12],
            [77, 8],
            [80, 10],
            [80, 15],
            [83, 18],
            [87, 21],
            [89, 22],
            [92, 22],
            [92, 26],
            [88, 27],
            [84, 28],
            [80, 30],
            [76, 33],
            [74, 35],
            [71, 34],
            [70, 30],
            [67, 25],
        ],
    },
    {
        color: '#5d8a4f',
        outline: [
            [80, 9.8],
            [81.8, 8],
            [81.5, 6.2],
            [80, 6],
            [79.8, 8],
        ],
    },
    {
        color: '#a39b78',
        inland: true,
        outline: [
            [78, 35],
            [90, 36],
            [100, 35],
            [102, 30],
            [98, 28],
            [88, 28],
            [80, 31],
        ],
    },
    {
        color: '#c2ab74',
        inland: true,
        outline: [
            [95, 42],
            [110, 44],
            [115, 42],
            [105, 39],
            [96, 40],
        ],
    },
    {
        color: '#c9b07a',
        inland: true,
        outline: [
            [78, 40],
            [88, 41],
            [90, 38],
            [82, 37],
            [77, 38],
        ],
    },
    {
        color: '#eef2f4',
        inland: true,
        outline: [
            [74, 35.5],
            [79, 32],
            [84, 29.2],
            [88, 28.2],
            [92, 28.4],
            [96, 29.4],
            [96, 28.6],
            [92, 27.7],
            [88, 27.5],
            [84, 28.5],
            [79, 31.2],
            [73.5, 34.8],
        ],
    },
    {
        color: '#3f6f3c',
        inland: true,
        outline: [
            [98, 20],
            [102, 22],
            [106, 22],
            [108, 25],
            [112, 25],
            [116, 26],
            [114, 23],
            [109, 21.5],
            [106, 19],
            [104, 17],
            [101, 16],
        ],
    },
    {
        color: '#3f6f3c',
        inland: true,
        outline: [
            [127.4, 39.4],
            [128.4, 38.2],
            [129.2, 36.6],
            [128.6, 35.6],
            [127.8, 36.6],
            [127.2, 38.2],
        ],
    },
    {
        color: '#9a9a5e',
        inland: true,
        outline: [
            [74, 20],
            [78, 22],
            [82, 20],
            [80, 15],
            [77, 13],
            [75, 16],
        ],
    },
    {
        color: '#5a8a52',
        outline: [
            [124.6, 39.7],
            [125.3, 37.7],
            [126.5, 37],
            [126.3, 35],
            [126.6, 34.4],
            [128.5, 34.8],
            [129.4, 35.5],
            [129.5, 36.5],
            [128.6, 38.5],
            [127.5, 39.7],
            [128.3, 40.7],
            [129.7, 41],
            [130, 42.5],
            [128, 42],
            [126, 41],
        ],
    },
    {
        color: '#5a8a52',
        outline: [
            [130.9, 34],
            [132, 33.8],
            [135, 33.5],
            [137, 34.5],
            [139.8, 35],
            [140.8, 35.7],
            [141, 38],
            [141.5, 40.5],
            [140.5, 41.2],
            [139.8, 40],
            [139.5, 38],
            [137, 37],
            [136, 35.8],
            [133, 35.5],
        ],
    },
    {
        color: '#5a8a52',
        outline: [
            [129.7, 33.5],
            [131, 33.9],
            [131.8, 32],
            [131, 31],
            [130.2, 31.3],
        ],
    },
    {
        color: '#5a8a52',
        outline: [
            [140, 42],
            [141, 41.5],
            [143, 42],
            [145.5, 43.3],
            [144, 44.3],
            [141.8, 45.4],
            [141.5, 43.5],
        ],
    },
    {
        color: '#5a8a52',
        outline: [
            [120.1, 23],
            [121, 25.2],
            [122, 25],
            [121, 22],
        ],
    },
    {
        color: '#5a8a52',
        outline: [
            [108.7, 19.2],
            [110.5, 20.1],
            [111, 19.6],
            [109.5, 18.2],
        ],
    },
    {
        color: '#5a8a52',
        outline: [
            [120, 18.5],
            [122, 18.5],
            [122, 16],
            [124, 13],
            [121, 13.8],
            [120.5, 15],
        ],
    },
    {
        color: '#4f7f46',
        outline: [
            [95.3, 5.6],
            [98, 4],
            [104, -2],
            [106, -5.8],
            [102, -4],
            [98, 1],
        ],
    },
    {
        color: '#4f7f46',
        outline: [
            [109, 1],
            [110, -2],
            [114, -3.5],
            [116.5, -1],
            [119, 5],
            [117, 7],
            [115, 5],
            [111, 2],
        ],
    },
];
const CLOUD_SIDES = 9;
type Cap = { center: V3; cos: number; sin: number };
const capOf = (points: V3[]): Cap => {
    const center = unit(points.reduce((sum, p) => add(sum, p), [0, 0, 0]));
    const cos = Math.min(...points.map((p) => dot(p, center)));
    return { center, cos, sin: Math.sqrt(Math.max(0, 1 - cos * cos)) };
};
/** Largest dot(p, axis) over any p inside the cap; axis must be unit length. */
const capReach = ({ center, cos, sin }: Cap, axis: V3) => {
    const c = dot(center, axis);
    if (c >= cos) {
        return 1;
    }
    return c * cos + Math.sqrt(Math.max(0, 1 - c * c)) * sin;
};
// Clouds sit on the unit sphere at zero drift; drift turns the camera instead.
const CLOUDS: Array<{ center: V3; points: V3[] }> = (() => {
    let seed = 4417;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 380 }, (_, k) => {
        const lon = 72 + random() * 80;
        const lat = -8 + random() * 56;
        const r = 0.3 + random() * 1.1;
        const stretch = 0.35 + random() * 0.5;
        return {
            center: globe(lon, lat),
            points: Array.from({ length: CLOUD_SIDES }, (_, i) => {
                const a = (i / CLOUD_SIDES) * Math.PI * 2;
                return globe(
                    lon + Math.cos(a) * r * (1 + 0.3 * Math.sin(i * 2.3 + k)),
                    lat + Math.sin(a) * r * stretch,
                );
            }),
        };
    });
})();
const LAND_DENSE = (() => {
    const densify = (outline: Array<[number, number]>) =>
        outline.flatMap(([lon, lat], i) => {
            const [nextLon, nextLat] = outline[(i + 1) % outline.length];
            const steps = Math.max(
                1,
                Math.ceil(Math.hypot(nextLon - lon, nextLat - lat)),
            );
            return Array.from({ length: steps }, (_, k) =>
                globe(
                    lon + ((nextLon - lon) * k) / steps,
                    lat + ((nextLat - lat) * k) / steps,
                ),
            );
        });
    return LAND.map((land) => {
        const points = densify(land.outline);
        return { ...land, points, cap: capOf(points) };
    });
})();
const LAND_ORDER = [
    ...LAND_DENSE.filter((land) => !land.inland),
    ...LAND_DENSE.filter((land) => land.inland),
];
const CITIES: Array<[number, number, number]> = [
    [127, 37.5, 3.4],
    [129, 35.1, 1.7],
    [128.6, 35.9, 1.4],
    [127.4, 36.3, 1.2],
    [126.9, 35.2, 1.2],
    [139.7, 35.7, 3],
    [135.5, 34.7, 2.3],
    [136.9, 35.2, 1.6],
    [130.4, 33.6, 1.5],
    [141.3, 43.1, 1.2],
    [116.4, 39.9, 2.6],
    [117.2, 39.1, 1.6],
    [121.5, 31.2, 2.8],
    [114.3, 30.6, 1.6],
    [113.5, 22.6, 2.8],
    [121.5, 25, 1.8],
    [106.5, 29.6, 1.6],
    [104.1, 30.7, 1.5],
    [108.9, 34.3, 1.3],
    [123.4, 41.8, 1.4],
    [125.7, 39, 0.5],
    [100.5, 13.8, 2],
    [105.8, 21, 1.4],
    [121, 14.6, 1.8],
    [90.4, 23.8, 1.8],
    [88.4, 22.6, 1.8],
    [77.2, 28.6, 2.2],
    [120.2, 30.3, 1.4],
    [118.8, 32.1, 1.4],
    [126.5, 45.8, 1.2],
];
const CITY_POINTS = CITIES.map(([lon, lat, size]) => ({
    at: globe(lon, lat),
    size,
}));
const HORIZON_STEPS = Array.from({ length: 44 }, (_, i) => {
    const t = (-86 + i * 4) * rad;
    return [Math.cos(t), Math.sin(t)] as const;
});
export type EarthCamera = {
    cx: number;
    cy: number;
    focal: number;
    roll: number;
    pitch: number;
};
type Basis = {
    up: V3;
    forward: V3;
    right: V3;
    lookUp: V3;
    lookAhead: V3;
};
// Turning the globe by +angle about its axis is the same as turning the
// camera basis by -angle, which keeps per-point work to dot products.
const turnBasis = (basis: Basis, angle: number): Basis => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const turn = ([x, y, z]: V3): V3 => [x * c + y * s, y * c - x * s, z];
    return {
        up: turn(basis.up),
        forward: turn(basis.forward),
        right: turn(basis.right),
        lookUp: turn(basis.lookUp),
        lookAhead: turn(basis.lookAhead),
    };
};
function earthFrame(
    { up, forward, right, lookUp, lookAhead }: Basis,
    h: number,
    camera: EarthCamera,
) {
    const limb = R / (R + h);
    const rim = Math.sqrt(1 - limb * limb);
    const { cx, cy, focal, roll } = camera;
    const cos = Math.cos(roll);
    const sin = Math.sin(roll);
    const lift = R + h;
    // Camera-space offsets of the eye along each axis.
    const eyeRight = lift * dot(up, right);
    const eyeUp = lift * dot(up, lookUp);
    const eyeAhead = lift * dot(up, lookAhead);
    const toCamera = (n: V3): V3 => {
        let v = n;
        const along = dot(n, up);
        if (along < limb) {
            const fx = n[0] - up[0] * along;
            const fy = n[1] - up[1] * along;
            const fz = n[2] - up[2] * along;
            const size = Math.hypot(fx, fy, fz);
            const k = size > 1e-9 ? rim / size : 0;
            const base = size > 1e-9 ? 0 : rim;
            v = [
                up[0] * limb + fx * k + forward[0] * base,
                up[1] * limb + fy * k + forward[1] * base,
                up[2] * limb + fz * k + forward[2] * base,
            ];
        }
        return [
            R * dot(v, right) - eyeRight,
            R * dot(v, lookUp) - eyeUp,
            R * dot(v, lookAhead) - eyeAhead,
        ];
    };
    const toScreen = ([ax, ay, az]: V3): Vector => {
        const x = (ax * focal) / az;
        const y = (-ay * focal) / az;
        return [cx + x * cos - y * sin, cy + x * sin + y * cos];
    };
    const project = (n: V3): Vector => {
        const at = toCamera(n);
        return toScreen([at[0], at[1], Math.max(at[2], NEAR)]);
    };
    const outline = (points: V3[]): Vector[] => {
        const cam = points.map(toCamera);
        const out: V3[] = [];
        cam.forEach((a, i) => {
            const b = cam[(i + 1) % cam.length];
            if (a[2] >= NEAR) {
                out.push(a);
            }
            if (a[2] >= NEAR !== b[2] >= NEAR) {
                const t = (NEAR - a[2]) / (b[2] - a[2]);
                out.push([
                    a[0] + (b[0] - a[0]) * t,
                    a[1] + (b[1] - a[1]) * t,
                    NEAR,
                ]);
            }
        });
        return out.length >= 3 ? out.map(toScreen) : [];
    };
    const visible = (n: V3) =>
        dot(n, up) >= limb && R * dot(n, lookAhead) - eyeAhead >= NEAR;
    /** False only when no point of the cap can be visible. */
    const mayShow = (cap: Cap) =>
        capReach(cap, up) >= limb &&
        R * capReach(cap, lookAhead) - eyeAhead >= NEAR;
    /** 0 on the horizon, 1 straight below the eye. */
    const rise = (n: V3) => (dot(n, up) - limb) / (1 - limb);
    return { project, outline, visible, mayShow, rise, limb, rim };
}
function earthView(z: number, yaw: number, camera: EarthCamera, spin = 0) {
    const h = earthAltitude(z);
    const [lon, lat] = groundTrack(z);
    const from = Math.min(z, STAGE_FIVE.checkpoint.z - 200);
    const [aLon, aLat] = groundTrack(from);
    const [bLon, bLat] = groundTrack(from + 200);
    const up = globe(lon, lat);
    const ahead = add(globe(bLon, bLat), globe(aLon, aLat), -1);
    let forward = unit(add(ahead, up, -dot(ahead, up)));
    const turn = Math.atan(yaw) + spin;
    forward = unit(
        add(scale(forward, Math.cos(turn)), cross(forward, up), Math.sin(turn)),
    );
    const { pitch } = camera;
    const basis: Basis = {
        up,
        forward,
        right: cross(forward, up),
        lookAhead: add(scale(forward, Math.cos(pitch)), up, -Math.sin(pitch)),
        lookUp: add(scale(up, Math.cos(pitch)), forward, Math.sin(pitch)),
    };
    const frame = earthFrame(basis, h, camera);
    const { limb, rim } = frame;
    const horizonPoint = (c: number, s: number) =>
        frame.project([
            up[0] * limb + (forward[0] * c + basis.right[0] * s) * rim,
            up[1] * limb + (forward[1] * c + basis.right[1] * s) * rim,
            up[2] * limb + (forward[2] * c + basis.right[2] * s) * rim,
        ]);
    const horizonAt = (t: number) => horizonPoint(Math.cos(t), Math.sin(t));
    const horizon = HORIZON_STEPS.map(([c, s]) => horizonPoint(c, s));
    return {
        ...frame,
        /** The same view of a globe turned by `angle` about its axis. */
        turned: (angle: number) =>
            earthFrame(turnBasis(basis, angle), h, camera),
        horizon,
        horizonAt,
        middle: horizon[Math.floor(horizon.length / 2)],
    };
}
type EarthView = ReturnType<typeof earthView>;
export function orbitEarth(
    ctx: RenderCtx,
    travel: number,
    camera: EarthCamera,
    yaw: number,
    {
        strength,
        night,
        spin = 0,
        cityGlow,
    }: {
        strength: number;
        night: number;
        spin?: number;
        /**
         * Brightness 0..1 of each city light by its index; absent, every
         * city shines. The credits light them one by one.
         */
        cityGlow?: readonly number[];
    },
): Vector | undefined {
    if (strength <= 0) {
        return;
    }
    const view = earthView(travel, yaw, camera, spin);
    const { horizon, middle } = view;
    const far = Math.max(ctx.W, ctx.H) * 4;
    const { surface, ground, coasts } = orbitEarthDetails(
        horizon,
        far,
        ctx,
        middle,
        {
            strength,
            view,
        },
    );
    orbitEarthDetails3(ctx, night, strength, view, surface);
    if (night > 0) {
        ctx.commands.push({
            kind: 'path',
            points: ground,
            fill: '#06101f' + alpha(0.74 * night * strength),
            layer: surface,
        });
        for (const v of coasts) {
            ctx.commands.push({
                kind: 'path',
                points: v,
                fill: null,
                stroke: {
                    width: Math.max(1, ctx.W / 800),
                    color: '#6f8fbf' + alpha(0.45 * night * strength),
                },
                layer: surface,
            });
        }
        orbitEarthLights(strength * night, view, ctx, cityGlow);
    }
    return orbitEarthDetails2(horizon, ctx, middle, strength);
}
// City lights are drawn with plain alpha instead of a screen-blended, clipped,
// translucent Scene: on the dark night side the result is nearly identical and
// it skips three offscreen compositing passes. Lights fade out towards the
// horizon so their glow never spills past the limb without the ground clip.
const LIGHT_FADE = 0.12;
function orbitEarthLights(
    glow: number,
    view: EarthView,
    ctx: RenderCtx,
    cityGlow?: readonly number[],
) {
    if (glow < 0.03) {
        return;
    }
    const layer = { key: 'orbit-earth-lights' };
    for (const [i, { at, size }] of CITY_POINTS.entries()) {
        if (!view.visible(at)) {
            continue;
        }
        const fade = Math.min(1, view.rise(at) / LIGHT_FADE);
        const k = glow * fade * (cityGlow ? (cityGlow[i] ?? 0) : 1);
        if (k < 0.03) {
            continue;
        }
        const [x, y] = view.project(at);
        const r = ((size * ctx.W) / 420) * (0.4 + 0.6 * fade);
        ctx.commands.push({
            kind: 'path',
            points: [
                [x - r * 4, y - r * 4],
                [x + r * 4, y - r * 4],
                [x + r * 4, y + r * 4],
                [x - r * 4, y + r * 4],
            ],
            layer,
            fill: {
                from: [x, y],
                to: [x + r * 4, y],
                radius: r * 4,
                stops: [
                    [0, ctx.rgba('#ffc96a', k)],
                    [0.35, ctx.rgba('#ffb84d', 0.45 * k)],
                    [1, ctx.rgba('#ffb84d', 0)],
                ],
            },
        });
        ctx.commands.push({
            kind: 'path',
            points: [
                [x - r * 2.2, y],
                [x, y - r],
                [x + r * 2.2, y],
                [x, y + r],
            ],
            fill: '#fff6dc' + alpha(k),
            layer,
        });
    }
}
/**
 * Only the city lights of `orbitEarth`'s night side, drawn the same way, for
 * scenes that layer things between the ground and its lights.
 */
export function orbitEarthCityLights(
    ctx: RenderCtx,
    travel: number,
    camera: EarthCamera,
    {
        yaw = 0,
        spin = 0,
        cityGlow,
    }: { yaw?: number; spin?: number; cityGlow?: readonly number[] },
): void {
    orbitEarthLights(1, earthView(travel, yaw, camera, spin), ctx, cityGlow);
}
/** Number of cities `orbitEarth` can light. */
export const EARTH_CITY_COUNT = CITY_POINTS.length;
/**
 * Where each city light lands on screen for a camera, and how far it is
 * above the horizon (0 at the limb, 1 straight below the eye).
 */
export function earthCities(
    travel: number,
    camera: EarthCamera,
    yaw = 0,
    spin = 0,
): Array<{ at: Vector; visible: boolean; rise: number }> {
    const view = earthView(travel, yaw, camera, spin);
    return CITY_POINTS.map(({ at }) => ({
        at: view.project(at),
        visible: view.visible(at),
        rise: view.rise(at),
    }));
}
function orbitEarthDetails3(
    ctx: RenderCtx,
    night: number,
    strength: number,
    view: EarthView,
    surface: {
        key: string;
        clip: PathCommand;
    },
) {
    const drift = ctx.t * 0.015;
    const cloud = '#ffffff' + alpha(0.5 * (1 - night * 0.85) * strength);
    const turned = view.turned(drift * rad);
    for (const { center, points } of CLOUDS) {
        if (!turned.visible(center)) {
            continue;
        }
        const v = turned.outline(points);
        if (v.length && onScreen(v, ctx)) {
            ctx.commands.push({
                kind: 'path',
                points: v,
                fill: cloud,
                layer: surface,
            });
        }
    }
}
function orbitEarthDetails2(
    horizon: Vector[],
    ctx: RenderCtx,
    middle: Vector,
    strength: number,
) {
    // Air and limb sit on black space, where screen equals plain alpha, so they
    // skip the full-canvas offscreen pass a screen-blended Scene would cost.
    const above = horizon.map(([x, y]): Vector => [x, y - ctx.H * 0.07]);
    ctx.commands.push({
        kind: 'path',
        points: [...horizon, ...above.reverse()],
        layer: { key: 'orbit-earth-air' },
        fill: {
            from: middle,
            to: [middle[0], middle[1] - ctx.H * 0.07],
            stops: [
                [0, ctx.rgba('#7fb8ff', 0.55 * strength)],
                [1, ctx.rgba('#7fb8ff', 0)],
            ],
        },
    });
    const limb = { key: 'orbit-earth-limb' };
    for (const [width, color, opacity] of [
        [ctx.W * 0.012, '#4f8fe0', 0.45],
        [ctx.W * 0.004, '#d8f0ff', 0.85],
    ] as const) {
        ctx.commands.push({
            kind: 'path',
            points: horizon,
            open: true,
            fill: null,
            stroke: { width, color: color + alpha(opacity * strength) },
            layer: limb,
        });
    }
    return middle;
}
function orbitEarthDetails(
    horizon: Vector[],
    far: number,
    ctx: RenderCtx,
    middle: Vector,
    {
        strength,
        view,
    }: {
        strength: number;
        view: EarthView;
    },
) {
    const ground: Vector[] = [
        ...horizon,
        [horizon.at(-1)![0] + far, horizon.at(-1)![1] + far],
        [horizon[0][0] - far, horizon[0][1] + far],
    ];
    const clip: DrawCommand = { kind: 'path', points: ground, fill: '#000000' };
    ctx.commands.push({
        kind: 'path',
        points: ground,
        fill: {
            from: middle,
            to: [middle[0], middle[1] + ctx.H * 0.5],
            stops: [
                [0, ctx.rgba('#8cc0e6', strength)],
                [0.18, ctx.rgba('#3f82c4', strength)],
                [1, ctx.rgba('#1b4f8f', strength)],
            ],
        },
    });
    const surface = { key: 'orbit-earth-surface', clip };
    const faded = (color: string) =>
        color.slice(0, 7) +
        alpha(
            (color.length > 7 ? parseInt(color.slice(7, 9), 16) / 255 : 1) *
                strength,
        );
    const coasts: Vector[][] = [];
    for (const land of LAND_ORDER) {
        const points = land.points;
        if (!view.mayShow(land.cap) || !points.some(view.visible)) {
            continue;
        }
        const v = view.outline(points);
        if (!v.length || !onScreen(v, ctx)) {
            continue;
        }
        if (!land.inland) {
            coasts.push(v);
        }
        ctx.commands.push({
            kind: 'path',
            points: v,
            fill: faded(land.color),
            layer: surface,
            ...(land.inland
                ? {}
                : {
                      stroke: {
                          width: Math.max(1, ctx.W / 700),
                          color: faded('#d9efe0aa'),
                      },
                  }),
        });
    }
    return { surface, ground, clip, coasts };
}
export function earthHorizonAhead(
    travel: number,
    camera: EarthCamera,
    yaw: number,
    spin = 0,
): Vector {
    return earthView(travel, yaw, camera, spin).middle;
}
/** Screen point on the horizon at `bearing` radians right of the camera, if in view. */
export function earthHorizonAt(
    travel: number,
    camera: EarthCamera,
    bearing: number,
    spin = 0,
): Vector | undefined {
    const a = Math.atan2(Math.sin(bearing), Math.cos(bearing));
    if (Math.abs(a) > 86 * rad) {
        return undefined;
    }
    return earthView(travel, 0, camera, spin).horizonAt(a);
}
export function earthSkyBottom(
    travel: number,
    camera: EarthCamera,
    yaw: number,
    width: number,
    {
        height,
        spin = 0,
    }: {
        height: number;
        spin?: number;
    },
): number {
    const horizon = earthView(travel, yaw, camera, spin).horizon;
    const skyY: number[] = [];
    for (let i = 0; i < horizon.length - 1; i++) {
        const a = horizon[i];
        const b = horizon[i + 1];
        if (a[0] >= 0 && a[0] <= width) {
            skyY.push(a[1]);
        }
        for (const x of [0, width]) {
            if ((a[0] < x && b[0] > x) || (a[0] > x && b[0] < x)) {
                skyY.push(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]));
            }
        }
    }
    const last = horizon[horizon.length - 1];
    if (last[0] >= 0 && last[0] <= width) {
        skyY.push(last[1]);
    }
    return skyY.length ? Math.min(height, Math.max(...skyY) + 16) : height;
}
