import { screen } from './kit';
import { createSkyProjection } from '../../shared/projection';
import { endingChair, tipForward } from '../../sky/ending-art';

import type { Frame, Kit } from './kit';
import type { LayerSpec } from '../../../types';
import type { Point3, SkyProjection } from '../../shared/projection';
import type { EndingPose } from '../../sky/ending-art';

/** Where the chair stands; rocks and tips pivot here. */
export const FLOOR: Point3 = [0, -58, 0];
/** Seat drop when the gas lift lets go, in model units. */
export const SIGH_SINK = 9;
const DISTANCE = 1400;

export const shift = (p: Point3, d: Point3): Point3 => [
    p[0] + d[0],
    p[1] + d[1],
    p[2] + d[2],
];
/** Sideways rock in the y-z plane: reads as left/right from the front. */
export const rock = (p: Point3, c: Point3, a: number): Point3 => {
    const y = p[1] - c[1];
    const z = p[2] - c[2];
    return [
        p[0],
        c[1] + y * Math.cos(a) - z * Math.sin(a),
        c[2] + y * Math.sin(a) + z * Math.cos(a),
    ];
};
export { tipForward };

/** The camera angle: the chair faces screen right, left, or the viewer. */
export const VIEW = { right: 0, left: 2, front: -1 } as const;

export type Figure = {
    /** Stage point the model's centre (0, 15, 0) lands on. */
    at: [number, number];
    /** Stage units per model unit. */
    scale: number;
    view: number;
    pose: EndingPose;
    /** Camera height above the model centre; positive looks down. */
    lift?: number;
};

export type Model = Omit<Figure, 'pose'>;

/**
 * Draws any of the game's 3D models in its own projection, with the model's
 * centre (0, 15, 0) on a stage point and sized in stage units.
 */
export function drawModel(
    k: Kit,
    frame: Frame,
    model: Model,
    draw: (view: SkyProjection) => void,
    layer?: LayerSpec,
): void {
    const { ctx } = k;
    const [x, y] = screen(k, frame, model.at[0], model.at[1]);
    const base = Math.min(ctx.H * 1.65, ctx.W * 0.94);
    const pixels = model.scale * k.s * frame.sx;
    const view = createSkyProjection(ctx.W, ctx.H, model.view, {
        zoom: (pixels * DISTANCE) / base,
        distance: DISTANCE,
        eyeY: 15 + (model.lift ?? 0) * (DISTANCE / 400),
        offsetX: x - ctx.W / 2,
        centerY: y / ctx.H,
    });
    draw(view);
    for (const command of view.commands()) {
        ctx.commands.push(layer ? { ...command, layer } : command);
    }
}

/**
 * Draws the epilogue chair or rider in their own 3D projection, placed and
 * sized in stage units, so the credits reuse the ending art and its poses.
 */
export function drawFigure(k: Kit, frame: Frame, figure: Figure): void {
    drawModel(k, frame, figure, (view) =>
        endingChair(view, 0, 0, 0, { rest: 1, pose: figure.pose }),
    );
}

/** The rider alone, floating where the chair dropped him: always deadpan. */
export function riderPose(place: (p: Point3) => Point3): EndingPose {
    return { parts: 'rider', rider: place };
}
