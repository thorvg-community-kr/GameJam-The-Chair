import { screen } from './kit';

import type { Frame, Kit } from './kit';
import type { RenderCtx } from '../../../context';
import type { LayerSpec, Vector } from '../../../types';

/**
 * Runs one of the game's own 2D renderers inside a credits frame. The game
 * draws in world units through `RenderCtx`; here its camera is pointed so
 * that the renderer's `anchor` point lands on the frame's origin, one world
 * unit per frame unit (scale the frame to shrink the art). Renderers that
 * place themselves get `at`, the world point of their local origin. Every
 * camera field is restored after.
 */
export function withGameArt(
    k: Kit,
    f: Frame,
    anchor: Vector,
    draw: (ctx: RenderCtx, at: Vector) => void,
    {
        layer = null,
        floor,
    }: {
        /** A layer every command joins, such as a faded backdrop. */
        layer?: LayerSpec | null;
        /** The floor line `F` for renderers that stand on the stage floor. */
        floor?: number;
    } = {},
): void {
    const { ctx } = k;
    const saved = {
        scale: ctx.scale,
        cam: ctx.cam,
        vertical: ctx.vertical,
        ox: ctx.ox,
        oy: ctx.oy,
        rotation: ctx.rotation,
        localScale: ctx.localScale,
        mirror: ctx.mirror,
        layer: ctx.layer,
        F: ctx.F,
    };
    const unit = k.s * f.sx;
    const [px, py] = screen(k, f, 0, 0);
    const c = Math.cos(f.rot);
    const s = Math.sin(f.rot);
    const at: Vector = [
        px / unit - (anchor[0] * c - anchor[1] * s),
        py / unit - (anchor[0] * s + anchor[1] * c),
    ];
    Object.assign(ctx, {
        scale: unit,
        cam: 0,
        vertical: 0,
        ox: at[0],
        oy: at[1],
        rotation: f.rot,
        localScale: 1,
        mirror: null,
        layer,
        F: floor ?? ctx.F,
    });
    try {
        draw(ctx, at);
    } finally {
        Object.assign(ctx, saved);
    }
}
