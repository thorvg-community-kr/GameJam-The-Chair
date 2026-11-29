import type { RenderCtx } from '../../context';

/** The stage 1 copier standing on floor line `floor`; also clocks out in the credits. */
export function officeCopierBody(
    ctx: RenderCtx,
    x: number,
    floor: number,
    charging: boolean,
    t: number,
): void {
    ctx.ellipse(x + 3, floor - 20, 61, 4.2, {
        c: '#515c6d56',
    });
    ctx.rect(x - 56, floor - 108, 112, 88, '#c6c9bf');
    ctx.rect(x - 48, floor - 96, 40, 61, '#aeb7b5');
    ctx.rect(x - 1, floor - 96, 47, 22, '#717f88');
    ctx.rect(x + 6, floor - 91, 21, 9, charging ? '#edc883' : '#9fbdad');
    if (charging) {
        for (const dx of [-34, -10, 14, 38]) {
            ctx.ellipse(x + dx, floor - 103, 7, 4, {
                c: '#6a7880',
            });
            ctx.rod(
                x + dx,
                floor - 106,
                x + dx + Math.sin(t * 22) * 4,
                floor - 100,
                {
                    w: 2,
                    c: '#e4d8b6',
                },
            );
        }
        ctx.polygon(
            [
                [x - 71, floor - 125],
                [x - 61, floor - 139],
                [x - 51, floor - 125],
            ],
            '#edd0a1',
        );
    }
    ctx.rect(x - 56, floor - 120, 112, 12, '#dcdccc');
    ctx.polygon(
        [
            [x - 45, floor - 121],
            [x + 35, floor - 132],
            [x + 48, floor - 151],
            [x - 35, floor - 143],
        ],
        '#e7e4d6',
    );
    ctx.rect(x - 65, floor - 91, 22, 7, '#333d49');
    ctx.rect(x + 42, floor - 91, 23, 7, '#333d49');
    for (let j = 0; j < 3; j++) {
        ctx.rect(x - 37, floor - 70 + j * 11, 22, 3, '#737f87');
    }
}
/** One copied sheet centred on the origin; also clocks out in the credits. */
export function officeSheet(ctx: RenderCtx, paper: string): void {
    ctx.rect(-10, -6, 20, 12, paper);
    ctx.rod(-6, -2, 6, -2, {
        w: 1,
        c: '#9a9e9d',
    });
    ctx.rod(-6, 2, 3, 2, {
        w: 1,
        c: '#b3b3a7',
    });
}
