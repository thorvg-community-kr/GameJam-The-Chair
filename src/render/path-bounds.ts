import type { Bounds, PathCommand } from './types';

// Include every Bézier control point so the box encloses the whole curve.
export function pathBounds(cmd: PathCommand): Bounds {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const [x, y] of cmd.points) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
    }
    if (cmd.curves) {
        for (const c of cmd.curves) {
            left = Math.min(left, c[0], c[2], c[4]);
            right = Math.max(right, c[0], c[2], c[4]);
            top = Math.min(top, c[1], c[3], c[5]);
            bottom = Math.max(bottom, c[1], c[3], c[5]);
        }
    }
    return { left, top, right, bottom };
}
