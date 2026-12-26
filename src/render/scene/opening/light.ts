import { clipPolygon, polygon } from './shapes';

import type { RenderCtx } from '../../context';
import type { Bounds, Gradient, Vector } from '../../types';

// 1 - Phi(k) for a Gaussian edge, sampled every sigma from -3 to +3.
export const EDGE = [0.99865, 0.97725, 0.84134, 0.5, 0.15866, 0.02275, 0.00135];

type Beam = {
    start: [Vector, Vector];
    end: [Vector, Vector];
    sigma: number;
    color: string;
    fade?: string;
    alpha?: number;
    clip?: Bounds;
};

/** Soften the near edge in the gradient. ThorVG only blurs across the beam. */
export function softBeam(ctx: RenderCtx, beam: Beam): void {
    const [a, b] = beam.start;
    const [c, d] = beam.end;
    const axis = a[0] === b[0] ? 0 : 1;
    const length = c[axis] - a[axis];
    if (length <= 0) {
        return;
    }
    const reach = 3 * beam.sigma;
    const extend = (p: Vector, q: Vector): Vector => [
        p[0] - ((q[0] - p[0]) * reach) / length,
        p[1] - ((q[1] - p[1]) * reach) / length,
    ];
    const quad = [extend(a, c), extend(b, d), d, c];
    const points = beam.clip ? clipPolygon(quad, beam.clip) : quad;
    if (points.length < 3) {
        return;
    }
    const start = ctx.rgba(beam.color, beam.alpha);
    const end = ctx.rgba(beam.fade ?? beam.color, 0);
    const stops: Gradient['stops'] = [];
    for (const [i, outside] of EDGE.entries()) {
        const distance = i * beam.sigma;
        const t = Math.max(0, (distance - reach) / length);
        if (t >= 1) {
            break;
        }
        const shade = (j: number) =>
            Math.round(start[j] + (end[j] - start[j]) * t);
        const alpha = Math.round(start[3] * (1 - t) * (1 - outside));
        stops.push([
            distance / (length + reach),
            [shade(0), shade(1), shade(2), alpha],
        ]);
    }
    stops.push([1, end]);
    const to: Vector = [...quad[0]];
    to[axis] = c[axis];
    polygon(ctx, points, { from: quad[0], to, stops });
}
