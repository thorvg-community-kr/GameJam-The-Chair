import { LABEL_FONT } from '../../../fonts';

import type { RenderCtx } from '../../../context';
import type { FontName } from '../../../fonts';
import type {
    Blend,
    Gradient,
    LayerSpec,
    PathCommand,
    Stroke,
    Vector,
} from '../../../types';

/** Width of the credits stage; its height follows the screen. */
export const STAGE_WIDTH = 320;
/** The stage is laid out for the game's 1000:510 view. */
export const STAGE_HEIGHT = (STAGE_WIDTH * 510) / 1000;

/** A 2D placement inside the stage: translate, rotate, then scale. */
export type Frame = {
    x: number;
    y: number;
    rot: number;
    sx: number;
    sy: number;
};
export const ROOT: Frame = { x: 0, y: 0, rot: 0, sx: 1, sy: 1 };

/**
 * Stage-space drawing on top of a RenderCtx. The stage is 320 units wide and
 * fitted inside the screen, so every cut keeps its layout on any screen.
 */
export type Kit = {
    ctx: RenderCtx;
    /** Screen px per stage unit. */
    s: number;
    ox: number;
    oy: number;
};

export function createKit(ctx: RenderCtx): Kit {
    const s = Math.min(ctx.W / STAGE_WIDTH, ctx.H / STAGE_HEIGHT);
    return {
        ctx,
        s,
        ox: (ctx.W - STAGE_WIDTH * s) / 2,
        oy: (ctx.H - STAGE_HEIGHT * s) / 2,
    };
}

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
export const smooth = (v: number): number => {
    const t = clamp01(v);
    return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number): number =>
    a + (b - a) * t;
/** 0 → 1 → 0 over `length` seconds starting at `at`. */
export const pulse = (u: number, at: number, length: number): number => {
    const k = (u - at) / length;
    return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k);
};
/** A slam: big at the hit, settling to 1 within `length` seconds. */
export const slam = (u: number, length = 0.12): number =>
    u < 0 ? 0 : 1 + 0.7 * (1 - smooth(u / length));
/** Deterministic noise in 0..1 for an index. */
export const hash = (i: number): number => {
    const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
};
export function alpha(color: string, a: number): string {
    const k = Math.round(clamp01(a) * 255)
        .toString(16)
        .padStart(2, '0');
    return color.slice(0, 7) + k;
}

/** A frame inside `parent`: at a point, turned, and scaled (uniform or [x, y]). */
export function child(
    parent: Frame,
    [x, y]: Vector,
    rot = 0,
    scale: number | Vector = 1,
): Frame {
    const [sx, sy] = typeof scale === 'number' ? [scale, scale] : scale;
    const [px, py] = local(parent, x, y);
    return {
        x: px,
        y: py,
        rot: parent.rot + rot,
        sx: parent.sx * sx,
        sy: parent.sy * sy,
    };
}
/** A frame point in stage units. */
export function local(f: Frame, x: number, y: number): Vector {
    const c = Math.cos(f.rot);
    const s = Math.sin(f.rot);
    const lx = x * f.sx;
    const ly = y * f.sy;
    return [f.x + lx * c - ly * s, f.y + lx * s + ly * c];
}
/** A frame point in screen px. */
export function screen(k: Kit, f: Frame, x: number, y: number): Vector {
    const [sx, sy] = local(f, x, y);
    return [k.ox + sx * k.s, k.oy + sy * k.s];
}

export type ShapeOptions = {
    stroke?: Omit<Stroke, 'width'> & { width: number };
    layer?: LayerSpec;
    blend?: Blend;
    open?: boolean;
    trim?: [number, number];
};
export type Fill = string | null | ((k: Kit, f: Frame) => Gradient);

export function shape(
    k: Kit,
    f: Frame,
    points: Vector[],
    fill: Fill,
    opts: ShapeOptions = {},
): PathCommand {
    const command: PathCommand = {
        kind: 'path',
        points: points.map(([x, y]) => screen(k, f, x, y)),
        fill: typeof fill === 'function' ? fill(k, f) : fill,
        ...(opts.open ? { open: true } : {}),
        ...(opts.stroke
            ? {
                  stroke: {
                      ...opts.stroke,
                      width:
                          opts.stroke.width *
                          k.s *
                          Math.sqrt(Math.abs(f.sx * f.sy)),
                  },
              }
            : {}),
        ...(opts.blend ? { blend: opts.blend } : {}),
        ...(opts.trim ? { trim: opts.trim } : {}),
        ...(opts.layer ? { layer: opts.layer } : {}),
    };
    k.ctx.commands.push(command);
    return command;
}

/** Corner arc points, for rounded rectangles built from polygons. */
function corner(
    cx: number,
    cy: number,
    r: number,
    from: number,
    steps = 4,
): Vector[] {
    return Array.from({ length: steps + 1 }, (_, i): Vector => {
        const a = from + (i / steps) * (Math.PI / 2);
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
}
export function roundRect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
): Vector[] {
    const q = Math.min(r, w / 2, h / 2);
    if (q <= 0) {
        return [
            [x, y],
            [x + w, y],
            [x + w, y + h],
            [x, y + h],
        ];
    }
    return [
        ...corner(x + w - q, y + q, q, -Math.PI / 2),
        ...corner(x + w - q, y + h - q, q, 0),
        ...corner(x + q, y + h - q, q, Math.PI / 2),
        ...corner(x + q, y + q, q, Math.PI),
    ];
}
export function ellipsePoints(
    cx: number,
    cy: number,
    rx: number,
    ry = rx,
    steps = 20,
): Vector[] {
    return Array.from({ length: steps }, (_, i): Vector => {
        const a = (i / steps) * Math.PI * 2;
        return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    });
}
/** A rounded rectangle given as [x, y, width, height, corner radius]. */
export const rect = (
    k: Kit,
    f: Frame,
    [x, y, w, h, r]: [number, number, number, number, number],
    fill: Fill,
    opts?: ShapeOptions,
): PathCommand => shape(k, f, roundRect(x, y, w, h, r), fill, opts);
/** A circle given as [centre x, centre y, radius]. */
export const circle = (
    k: Kit,
    f: Frame,
    [cx, cy, r]: [number, number, number],
    fill: Fill,
    opts?: ShapeOptions,
): PathCommand => shape(k, f, ellipsePoints(cx, cy, r), fill, opts);
/** An open round-capped stroke given as [colour, width]. */
export const line = (
    k: Kit,
    f: Frame,
    points: Vector[],
    [color, width]: [string, number],
    opts: Omit<ShapeOptions, 'stroke' | 'open'> = {},
): PathCommand =>
    shape(k, f, points, null, {
        ...opts,
        open: true,
        stroke: { width, color, cap: 'round' },
    });

export type TextStyle = {
    font?: FontName;
    color: string;
    opacity?: number;
    /** Shrinks the text to fit this many stage units (before frame scale). */
    maxWidth?: number;
    layer?: LayerSpec;
    /** -1 left, 0 centre, 1 right. */
    align?: -1 | 0 | 1;
    outline?: { width: number; color: string };
};
/** Width in stage units at `size`. */
export const textWidth = (
    k: Kit,
    content: string,
    size: number,
    font: FontName = LABEL_FONT,
): number => k.ctx.measureText(content, size, font);

/** The size `content` is drawn at once it is fitted to `maxWidth`. */
export function fittedSize(
    k: Kit,
    content: string,
    size: number,
    style: Pick<TextStyle, 'font' | 'maxWidth'>,
): number {
    if (!style.maxWidth) {
        return size;
    }
    const width = textWidth(k, content, 1, style.font);
    return width > 0 ? Math.min(size, style.maxWidth / width) : size;
}
/** Text centred vertically at a frame point; follows the frame's rotation. */
export function text(
    k: Kit,
    f: Frame,
    content: string,
    [x, y, size]: [number, number, number],
    style: TextStyle,
): void {
    if (!content.trim() || (style.opacity ?? 1) <= 0.01) {
        return;
    }
    const font = style.font ?? LABEL_FONT;
    const fitted = fittedSize(k, content, size, style);
    const half = textWidth(k, content, fitted, font) / 2;
    const cx = x - (style.align ?? 0) * half;
    const scale = Math.sqrt(Math.abs(f.sx * f.sy));
    const [px, py] = screen(k, f, cx, y);
    const draw = () =>
        k.ctx.screenText(content, px, py, fitted * k.s * scale, {
            fill: style.color,
            opts: {
                font,
                rotation: f.rot,
                ...(style.opacity !== undefined && style.opacity < 1
                    ? { opacity: style.opacity }
                    : {}),
                ...(style.outline
                    ? {
                          outline: {
                              width: style.outline.width * k.s * scale,
                              color: style.outline.color,
                          },
                      }
                    : {}),
            },
        });
    if (style.layer) {
        k.ctx.withLayer(style.layer, draw);
    } else {
        draw();
    }
}

/**
 * Parts joined by small vector dots, the way "A · B" is written. None of the
 * three fonts carry a middle dot, so it is drawn as a circle.
 */
export function dotted(
    k: Kit,
    f: Frame,
    parts: readonly string[],
    [x, y, size]: [number, number, number],
    style: TextStyle,
): void {
    const font = style.font ?? LABEL_FONT;
    const gap = 1.4;
    const widths = parts.map((part) => textWidth(k, part, 1, font));
    const total = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
    const fitted = style.maxWidth
        ? Math.min(size, style.maxWidth / Math.max(0.01, total))
        : size;
    let left = x - (total * fitted) / 2;
    parts.forEach((part, i) => {
        const w = widths[i] * fitted;
        text(k, f, part, [left + w / 2, y, fitted], {
            ...style,
            maxWidth: undefined,
            align: 0,
        });
        left += w;
        if (i < parts.length - 1) {
            circle(
                k,
                f,
                [left + (gap * fitted) / 2, y, fitted * 0.09],
                alpha(style.color, style.opacity ?? 1),
                style.layer ? { layer: style.layer } : {},
            );
            left += gap * fitted;
        }
    });
}

/** A stamped check mark; `grow` 0..1 draws the stroke on with a trim path. */
export function check(
    k: Kit,
    f: Frame,
    size: number,
    color: string,
    {
        grow = 1,
        ...opts
    }: Omit<ShapeOptions, 'stroke' | 'open' | 'trim'> & { grow?: number } = {},
): void {
    if (grow <= 0) {
        return;
    }
    shape(
        k,
        f,
        [
            [-0.42 * size, 0.02 * size],
            [-0.12 * size, 0.34 * size],
            [0.48 * size, -0.4 * size],
        ],
        null,
        {
            ...opts,
            open: true,
            trim: [0, Math.min(1, grow)],
            stroke: { width: size * 0.2, color, cap: 'round' },
        },
    );
}

/** An eighth note drawn as vectors; no font carries ♪. */
export function note(
    k: Kit,
    f: Frame,
    size: number,
    color: string,
    { double = false, ...opts }: ShapeOptions & { double?: boolean } = {},
): void {
    const head = (x: number) =>
        shape(
            k,
            f,
            ellipsePoints(x, 0.3 * size, 0.2 * size, 0.15 * size, 12),
            color,
            opts,
        );
    head(-0.2 * size);
    line(
        k,
        f,
        [
            [-0.02 * size, 0.28 * size],
            [-0.02 * size, -0.45 * size],
        ],
        [color, size * 0.08],
        opts,
    );
    if (double) {
        head(0.32 * size);
        line(
            k,
            f,
            [
                [0.5 * size, 0.28 * size],
                [0.5 * size, -0.5 * size],
            ],
            [color, size * 0.08],
            opts,
        );
        line(
            k,
            f,
            [
                [-0.02 * size, -0.45 * size],
                [0.5 * size, -0.5 * size],
            ],
            [color, size * 0.16],
            opts,
        );
        return;
    }
    line(
        k,
        f,
        [
            [-0.02 * size, -0.45 * size],
            [0.3 * size, -0.2 * size],
        ],
        [color, size * 0.08],
        opts,
    );
}

/** A small speaker drawn as vectors, for "this is a sound". */
export function speaker(
    k: Kit,
    f: Frame,
    [x, y, size]: [number, number, number],
    color: string,
    { opacity = 1, ...opts }: ShapeOptions & { opacity?: number } = {},
): void {
    const c = alpha(color, opacity);
    const u = size / 10;
    shape(
        k,
        f,
        [
            [x - 5 * u, y - 2 * u],
            [x - 2.5 * u, y - 2 * u],
            [x + 1 * u, y - 4.5 * u],
            [x + 1 * u, y + 4.5 * u],
            [x - 2.5 * u, y + 2 * u],
            [x - 5 * u, y + 2 * u],
        ],
        c,
        opts,
    );
    shape(
        k,
        f,
        Array.from({ length: 5 }, (_, i): Vector => {
            const a = -0.8 + (i / 4) * 1.6;
            return [x + 2.5 * u + Math.cos(a) * 3 * u, y + Math.sin(a) * 3 * u];
        }),
        null,
        {
            ...opts,
            open: true,
            stroke: { width: 0.9 * u, color: c, cap: 'round' },
        },
    );
}

/**
 * Three sound-wave arcs rippling out to the right, no text: `grow` 0..1 runs
 * them out and fades them, the outer ones a beat behind.
 */
export function soundRipple(
    k: Kit,
    f: Frame,
    grow: number,
    {
        color,
        ...opts
    }: Omit<ShapeOptions, 'stroke' | 'open'> & { color: string },
): void {
    for (let j = 0; j < 3; j++) {
        const g = clamp01((grow - j * 0.15) / 0.7);
        if (g <= 0 || g >= 1) {
            continue;
        }
        const r = 3 + j * 3 + 4 * g;
        shape(
            k,
            f,
            Array.from({ length: 7 }, (_, i): Vector => {
                const a = -0.75 + (i / 6) * 1.5;
                return [Math.cos(a) * r, Math.sin(a) * r];
            }),
            null,
            {
                ...opts,
                open: true,
                stroke: {
                    width: 1.3,
                    color: alpha(color, Math.sin(Math.PI * g)),
                    cap: 'round',
                },
            },
        );
    }
}

/** A spiky comic burst behind a "bang". */
export function burst(
    k: Kit,
    f: Frame,
    r: number,
    color: string,
    opts: ShapeOptions = {},
): void {
    shape(
        k,
        f,
        Array.from({ length: 16 }, (_, i): Vector => {
            const a = (i / 16) * Math.PI * 2 + 0.2;
            const d = i % 2 === 0 ? r : r * (0.45 + 0.12 * hash(i));
            return [Math.cos(a) * d, Math.sin(a) * d];
        }),
        color,
        opts,
    );
}

/** A full-screen veil, for hard cuts to the dark office and for dimming. */
export function veil(k: Kit, color: string, a: number, key: string): void {
    if (a <= 0) {
        return;
    }
    const { W, H } = k.ctx;
    k.ctx.commands.push({
        kind: 'path',
        points: [
            [0, 0],
            [W, 0],
            [W, H],
            [0, H],
        ],
        fill: alpha(color, a),
        layer: { key },
    });
}
