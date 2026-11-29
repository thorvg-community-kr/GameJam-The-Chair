import { PLAYER_OUTLINES } from './art';
import { skyWindResponse } from '../sky/wind-response';

import type { RenderCtx } from '../../context';
export function playerChair(ctx: RenderCtx): void {
    const C = ctx.C;
    const state = ctx.state;
    const rotation = ctx.rotation;
    ctx.rotation += skyWindResponse(ctx).chairTilt;
    if (state.hasExtinguisher) {
        ctx.rod(-39, -49, -45, -13, {
            w: 4,
            c: '#394657',
        });
        ctx.rect(-54, -48, 16, 39, '#b75f4a');
        ctx.ellipse(-46, -48, 8, 5, {
            c: '#c7765c',
        });
        ctx.rect(-52, -37, 12, 11, '#eee5cd');
        ctx.rod(-46, -52, -46, -59, {
            w: 4,
            c: '#394657',
        });
        ctx.rod(-49, -59, -35, -59, {
            w: 3,
            c: '#394657',
        });
        ctx.rod(-45, -52, -34, -44, {
            w: 3,
            c: '#394657',
        });
    }
    chairWheelBase(ctx, C.steel, ctx.wheel);
    backrest(ctx);
    ctx.rect(-30, -15, 62, 12, '#6f7687');
    ctx.rod(-15, -22, -15, -8, {
        w: 3,
        c: C.steel,
    });
    ctx.rod(20, -22, 20, -8, {
        w: 3,
        c: C.steel,
    });
    ctx.rotation = rotation;
}
/** Gas column, legs and wheels turned by `wheel`; also clocks out in the credits. */
export function chairWheelBase(
    ctx: RenderCtx,
    steel: string,
    wheel: number,
): void {
    ctx.rod(0, -4, 0, 16, {
        w: 6,
        c: steel,
    });
    ctx.rod(-29, 21, 0, 13, {
        w: 5,
        c: steel,
    });
    ctx.rod(0, 13, 29, 21, {
        w: 5,
        c: steel,
    });
    for (const x of [-27, 27]) {
        ctx.ellipse(x, 23, 7, 8, {
            c: '#3f4650',
        });
        ctx.rod(
            x - 3 * Math.cos(wheel),
            23 - 3 * Math.sin(wheel),
            x + 3 * Math.cos(wheel),
            23 + 3 * Math.sin(wheel),
            {
                w: 1,
                c: '#9197a2',
            },
        );
    }
}
const BACKREST_PIVOT: [number, number] = [-24, -12];
function backrest(ctx: RenderCtx) {
    const angle = ctx.chairPose.backrest;
    const [px, py] = BACKREST_PIVOT;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const swing = ([x, y]: readonly number[]): [number, number] => [
        px + (x - px) * c - (y - py) * s,
        py + (x - px) * s + (y - py) * c,
    ];
    const [a, b] = [swing([-24, -10]), swing([-31, -61])];
    ctx.rod(a[0], a[1], b[0], b[1], {
        w: 7,
        c: '#515665',
    });
    ctx.polygon(PLAYER_OUTLINES.backrest.map(swing), '#666d80');
}
