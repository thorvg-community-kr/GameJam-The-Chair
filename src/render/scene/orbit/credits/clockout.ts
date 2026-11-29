import { VIEW, drawFigure, riderPose, shift, tipForward } from './figures';
import {
    ROOT,
    alpha,
    burst,
    child,
    circle,
    lerp,
    line,
    rect,
    slam,
    smooth,
    text,
} from './kit';
import { CREDIT_CUTS } from './timeline';
import { translate } from '../../../../i18n';
import { LABEL_FONT, SIGN_FONT, SPEECH_FONT } from '../../../fonts';

import type { Frame, Kit } from './kit';
import type { Point3 } from '../../shared/projection';

const DEG = Math.PI / 180;
const INK = '#d2453a';
const BEAT = {
    rise: 0.8,
    back: 0.8,
    ram: 1.3,
    hit: 1.45,
    stamp: 1.65,
    thanks: 2.3,
};
const CLOCK: [number, number] = [160, 70];

/** Seconds into the credits of the roll back, the bang and the stamp. */
export const CLOCKOUT_BEATS = {
    back: CREDIT_CUTS.clockout + BEAT.back,
    hit: CREDIT_CUTS.clockout + BEAT.hit,
    stamp: CREDIT_CUTS.clockout + BEAT.stamp,
};

/** How far the chair has rolled toward the clock, in model units. */
function ram(u: number): number {
    if (u < BEAT.ram) {
        return -20 * smooth((u - BEAT.back) / 0.45);
    }
    if (u < BEAT.hit) {
        const k = (u - BEAT.ram) / (BEAT.hit - BEAT.ram);
        return lerp(-20, 58, k * k);
    }
    return lerp(58, 30, smooth((u - BEAT.hit) / 0.5));
}

function timeCard(k: Kit, f: Frame, u: number) {
    const pop = u >= BEAT.hit ? 6 * Math.exp(-6 * (u - BEAT.hit)) : 0;
    const card = child(f, [0, -pop]);
    rect(k, card, [-15, -46, 30, 50, 1.5], '#fff6de');
    for (const [y, w] of [
        [-40, 22],
        [-12, 22],
        [-7, 16],
    ] as const) {
        line(
            k,
            card,
            [
                [-11, y],
                [-11 + w, y],
            ],
            ['#c9b98f', 0.8],
        );
    }
    const since = u - BEAT.stamp;
    if (since < 0) {
        return;
    }
    const ink = { key: 'credits-clock-ink', blend: 'multiply' as const };
    const s = child(card, [0, -26], -10 * DEG, slam(since));
    rect(k, s, [-13, -9, 26, 18, 1.5], null, {
        stroke: { width: 1.4, color: INK },
        layer: ink,
    });
    text(k, s, translate('credits.offWork', k.ctx.locale), [0, -3, 7], {
        font: SIGN_FONT,
        color: INK,
        maxWidth: 23,
    });
    text(k, s, '18:00', [0, 4.5, 5.4], { font: SIGN_FONT, color: INK });
}

function punchClock(k: Kit, u: number) {
    const rise = 1 - smooth(u / BEAT.rise);
    const shake =
        u >= BEAT.hit
            ? 0.1 *
              Math.exp(-5 * (u - BEAT.hit)) *
              Math.sin((u - BEAT.hit) * 40)
            : 0;
    const f = child(
        ROOT,
        [CLOCK[0], CLOCK[1] + 130 * rise + 2 * Math.sin(u * 1.6)],
        shake,
    );
    timeCard(k, f, u);
    rect(k, f, [-28, 0, 56, 76, 4], '#d8d0bd');
    rect(k, f, [-18, 0, 36, 3, 0], '#59627f');
    circle(k, f, [0, 25, 14], '#f4ead5', {
        stroke: { width: 1.5, color: '#59627f' },
    });
    // The hands spin while it floats up and stop at six o'clock sharp.
    const spin = (1 - smooth(u / (BEAT.rise + 0.4))) * 14;
    const hour = Math.PI + spin;
    const minute = spin * 12;
    line(
        k,
        f,
        [
            [0, 25],
            [Math.sin(hour) * 7, 25 - Math.cos(hour) * 7],
        ],
        ['#1a1c24', 1.6],
    );
    line(
        k,
        f,
        [
            [0, 25],
            [Math.sin(minute) * 10.5, 25 - Math.cos(minute) * 10.5],
        ],
        ['#1a1c24', 1.2],
    );
    rect(k, f, [-21, 48, 42, 22, 2], '#b9b09a');
    text(k, f, translate('credits.timeCard', k.ctx.locale), [0, 59, 6], {
        color: '#3d4560',
        maxWidth: 38,
    });
}

/** ⑥ 40-45 s: the chair rams the punch clock and the time card says it all. */
export function drawClockout(k: Kit, u: number): void {
    const { locale } = k.ctx;
    const hover = 3 * Math.sin(u * 1.7);
    drawFigure(k, ROOT, {
        at: [64, 92 + hover],
        scale: 0.5,
        view: VIEW.right,
        lift: 6,
        pose: riderPose((p) => tipForward(p, [0, -25, 0] as Point3, -10 * DEG)),
    });
    if (u >= BEAT.stamp + 0.3) {
        text(k, ROOT, '...', [70, 52 + hover, 10], {
            font: SPEECH_FONT,
            color: '#9aa6bf',
            opacity: smooth((u - BEAT.stamp - 0.3) / 0.3),
        });
    }
    punchClock(k, u);
    const x = ram(u);
    const lean = u >= BEAT.ram && u < BEAT.hit + 0.3 ? 0.14 : 0;
    drawFigure(k, ROOT, {
        at: [238, 88],
        scale: 0.55,
        view: VIEW.left,
        lift: 6,
        pose: {
            parts: 'chair',
            backrest: (u < BEAT.ram ? -8 : 10) * DEG,
            chair: (p) => shift(tipForward(p, [27, -58, 0], lean), [x, 0, 0]),
        },
    });
    const hit = u - BEAT.hit;
    if (hit >= 0 && hit < 0.8) {
        const fade = 1 - smooth((hit - 0.5) / 0.3);
        burst(
            k,
            child(ROOT, [196, 86], 0, slam(hit, 0.15)),
            14,
            alpha('#ffb547', fade),
            {
                layer: { key: 'credits-bang', blend: 'screen' },
            },
        );
        text(
            k,
            child(ROOT, [212, 64], -8 * DEG, slam(hit)),
            translate('credits.bang', locale),
            [0, 0, 13],
            {
                font: SPEECH_FONT,
                color: '#ffd27a',
                opacity: fade,
                outline: { width: 0.7, color: '#07080f' },
            },
        );
    }
    text(k, ROOT, translate('credits.thanks', locale), [160, 12, 13], {
        font: LABEL_FONT,
        color: '#ffd27a',
        opacity: smooth((u - BEAT.thanks) / 0.6),
        maxWidth: 220,
    });
}
