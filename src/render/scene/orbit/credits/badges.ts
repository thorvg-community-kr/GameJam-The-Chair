import { SIGH_SINK, VIEW, drawFigure, shift, tipForward } from './figures';
import {
    ROOT,
    alpha,
    check,
    child,
    circle,
    lerp,
    line,
    rect,
    roundRect,
    screen,
    shape,
    slam,
    smooth,
    text,
    textWidth,
    veil,
} from './kit';
import { CREDIT_CUTS } from './timeline';
import { translate } from '../../../../i18n';
import { SIGN_FONT, SPEECH_FONT } from '../../../fonts';
import { CREDITS } from '../credits-data';

import type { Frame, Kit } from './kit';
import type { Message } from '../../../../i18n';
import type { LayerSpec, PathCommand, Vector } from '../../../types';
import type { CreditPerson } from '../credits-data';

type Vector3 = [number, number, number];

const DEG = Math.PI / 180;
const INK = '#d2453a';
const BADGE = { w: 84, h: 118, header: 15 };
const ROW = { top: 57, step: 8.4, box: 27 };
/** The extra duties every badge carries after the four real roles. */
const EXTRA: Message[] = ['credits.role.overtime', 'credits.role.chair'];
/** Seconds into the cut when the duty stamps land on the left badge. */
const ROLE_STAMPS = [1.05, 1.3, 1.55, 1.8];
/** The overtime counter: a check, then ever bigger counts on a quickening beat. */
const COUNTER = [
    { at: 2.05, count: null, size: 6, color: '#a65e44' },
    { at: 2.5, count: '3', size: 6.6, color: '#c0503c' },
    { at: 2.85, count: '12', size: 7.6, color: INK },
    { at: 3.1, count: '99+', size: 8.8, color: '#ff2d1f' },
] as const;
/** The work log prints one line per beat below the badge; the last is next morning. */
const LOG = [
    { at: 2.05, time: '18:00' },
    { at: 2.33, time: '21:00' },
    { at: 2.57, time: '23:00' },
    { at: 2.77, time: '02:00' },
    { at: 2.93, time: '05:00' },
    { at: 3.05, time: '09:00', nextDay: true },
] as const;
/** Half a second of nothing after the last count, then the punchline. */
const CHAIR_STAMP = 3.6;
/** The right badge follows the left one on the same beat. */
const LAG = 0.3;
const SCAN = { from: 0.3, to: 1.0, verified: 0.85 };
const RECEIPT = { w: 54, line: 7.2, top: 3, runOff: 60 };

/** Seconds into the credits of the left badge's beats, for the sound. */
export const BADGE_BEATS = {
    roles: ROLE_STAMPS.map((at) => CREDIT_CUTS.badges + at),
    counter: COUNTER.map((step) => CREDIT_CUTS.badges + step.at),
    log: LOG.map((entry) => CREDIT_CUTS.badges + entry.at),
    chair: CREDIT_CUTS.badges + CHAIR_STAMP,
};
/** Seconds into the credits of the chair's beats in the close-up and the pat. */
export const CHAIR_BEATS = {
    shock: CREDIT_CUTS.shock + 0.15,
    sigh: [CREDIT_CUTS.shock + 2.0, CREDIT_CUTS.shock + 2.6] as const,
    roll: CREDIT_CUTS.pat + 0.05,
    pats: [CREDIT_CUTS.pat + 1.0, CREDIT_CUTS.pat + 1.35] as const,
};

function badgeOutline(k: Kit, f: Frame): PathCommand {
    return {
        kind: 'path',
        points: roundRect(-BADGE.w / 2, 0, BADGE.w, BADGE.h, 5).map(([x, y]) =>
            screen(k, f, x, y),
        ),
        fill: '#ffffff',
    };
}

function portrait(k: Kit, f: Frame, tired: number, i: number) {
    const hair = i === 0 ? '#2b2119' : '#5a3a26';
    const face = child(f, [0, 30]);
    circle(k, face, [0, 0, 11], '#f0c7a2');
    shape(
        k,
        face,
        [
            [-11, -1],
            [-10, -7],
            [-5, -11],
            [3, -11.5],
            [9, -8],
            [11, -2],
            [6, -6],
            [-3, -7],
        ],
        hair,
    );
    circle(k, face, [-3.8, 0, 1.25], '#1a1c24');
    circle(k, face, [3.8, 0, 1.25], '#1a1c24');
    if (tired > 0) {
        for (const x of [-3.8, 3.8]) {
            shape(
                k,
                face,
                [
                    [x - 2.6, 2.2],
                    [x, 2.8 + 2 * tired],
                    [x + 2.6, 2.2],
                    [x, 3],
                ],
                alpha('#6b4a6a', 0.9 * tired),
            );
        }
    }
    // A flat mouth: the person never shows a feeling.
    line(
        k,
        face,
        [
            [-3, 6],
            [3, 6],
        ],
        ['#7a4a3a', 0.9],
    );
}

function stamp(
    k: Kit,
    f: Frame,
    size: number,
    since: number,
    layer: LayerSpec,
) {
    if (since < 0) {
        return;
    }
    const s = slam(since);
    check(k, child(f, [0, 0], 0, s), size, INK, { grow: since / 0.08, layer });
}

/** Draws text in fixed-width cells, like a receipt printer. */
function mono(
    k: Kit,
    f: Frame,
    content: string,
    [x, y, size]: Vector3,
    { color }: { color: string },
) {
    const cell = (ch: string) => size * (ch.charCodeAt(0) < 128 ? 0.62 : 1.05);
    let left = x;
    for (const ch of content) {
        const w = cell(ch);
        text(k, f, ch, [left + w / 2, y, size], { color });
        left += w;
    }
}

/** How many log lines have printed `u` seconds into the cut. */
const printed = (u: number) => LOG.filter((entry) => u >= entry.at).length;

/**
 * The work log feeds out of the badge's bottom edge one line at a time and
 * keeps going: by morning the strip runs off the bottom of the screen.
 */
function workLog(k: Kit, f: Frame, u: number) {
    const lines = printed(u);
    if (lines === 0) {
        return;
    }
    const last = LOG[lines - 1];
    const feed = smooth((u - last.at) / 0.12);
    // After the morning line the paper keeps coming, off the bottom of the screen.
    const runOff =
        lines === LOG.length ? RECEIPT.runOff * smooth((u - last.at) / 0.6) : 0;
    const length = RECEIPT.top + RECEIPT.line * (lines - 1 + feed) + 6 + runOff;
    const strip = child(f, [0, BADGE.h - 2]);
    const half = RECEIPT.w / 2;
    const teeth = Array.from({ length: 11 }, (_, j): Vector => [
        half - (j * RECEIPT.w) / 10,
        length + (j % 2 === 0 ? 0 : 2),
    ]);
    shape(k, strip, [[-half, 0], [half, 0], ...teeth], '#fffaf0');
    const { locale } = k.ctx;
    LOG.slice(0, lines).forEach((entry, j) => {
        const y = RECEIPT.top + 3 + RECEIPT.line * j;
        const label =
            'nextDay' in entry
                ? `${entry.time} ${translate('credits.badge.nextDay', locale)}`
                : entry.time;
        mono(k, strip, label, [-half + 4, y, 5.4], {
            color: 'nextDay' in entry ? INK : '#3d4560',
        });
        line(
            k,
            strip,
            [
                [-half + 3, y + 3.6],
                [half - 3, y + 3.6],
            ],
            ['#e3d8bf', 0.4],
        );
    });
}

/** The overtime box: a check, then a count that jolts bigger and redder. */
/** A small pop that settles within a beat, so stamps stay inside the badge. */
const pop = (since: number, amount: number) =>
    since < 0 ? 0 : 1 + amount * (1 - smooth(since / 0.14));

/** The jolt of the overtime row on each count: a quick, damped shake. */
function counterJolt(u: number): number {
    const step = COUNTER.filter((item) => u >= item.at).at(-1);
    if (!step) {
        return 0;
    }
    const since = u - step.at;
    return Math.exp(-14 * since) * Math.sin(since * 60);
}

function overtimeCounter(k: Kit, f: Frame, u: number, ink: LayerSpec) {
    const step = COUNTER.filter((item) => u >= item.at).at(-1);
    if (!step) {
        return;
    }
    const since = u - step.at;
    const jolt = counterJolt(u);
    const y = ROW.top + 4 * ROW.step;
    if (step.count === null) {
        check(k, child(f, [ROW.box, y], 0, pop(since, 0.5)), 7, INK, {
            grow: since / 0.08,
            layer: ink,
        });
        return;
    }
    // Anchored at the badge edge so each bigger count grows inward.
    const at = child(
        f,
        [BADGE.w / 2 - 3 + jolt, y],
        jolt * 0.1,
        pop(since, 0.25),
    );
    const width = textWidth(k, step.count, step.size, SIGN_FONT);
    const cross = step.size * 0.22;
    const x = -width - cross - 0.8;
    for (const dir of [1, -1]) {
        line(
            k,
            at,
            [
                [x - cross, -cross * dir],
                [x + cross, cross * dir],
            ],
            [step.color, step.size * 0.14],
        );
    }
    text(k, at, step.count, [0, 0, step.size], {
        font: SIGN_FONT,
        color: step.color,
        align: 1,
    });
}

/** The punchline: one big crooked stamp over the chair-assembly row. */
function chairStamp(k: Kit, f: Frame, since: number, i: number) {
    if (since < 0) {
        return;
    }
    const y = ROW.top + 5 * ROW.step;
    const at = child(f, [0, y + 0.8], 3 * DEG, pop(since, 0.35));
    const layer: LayerSpec = {
        key: `credits-chair-stamp-${i}`,
        blend: 'multiply',
        // Ink only lands on the badge, even while the stamp is still in the air.
        clip: badgeOutline(k, f),
    };
    rect(k, at, [-BADGE.w / 2 + 4, -4.2, BADGE.w - 8, 8.4, 2], null, {
        stroke: { width: 1.3, color: INK },
        layer,
    });
    check(k, child(at, [ROW.box, -1.5]), 13, INK, { grow: since / 0.1, layer });
}

/** One employee badge as it stands `u` seconds into the cut. */
function badge(k: Kit, f: Frame, person: CreditPerson, i: number, u: number) {
    const { locale } = k.ctx;
    line(
        k,
        f,
        [
            [-12, -90],
            [0, -1],
            [12, -90],
        ],
        ['#7fb4ff', 2],
    );
    rect(k, f, [-BADGE.w / 2, 0, BADGE.w, BADGE.h, 5], '#f4ead5');
    rect(k, f, [-BADGE.w / 2, 0, BADGE.w, BADGE.header, 5], '#ffb547');
    rect(k, f, [-BADGE.w / 2, BADGE.header - 5, BADGE.w, 5, 0], '#ffb547');
    rect(k, f, [-8, -3, 16, 5, 1], '#59627f');
    text(k, f, CREDITS.company, [0, 8, 7], {
        font: SIGN_FONT,
        color: '#07080f',
        maxWidth: BADGE.w - 10,
    });
    portrait(k, f, printed(u) / LOG.length, i);
    text(k, f, person.name, [0, 48, 7.2], {
        color: '#1a1c24',
        maxWidth: BADGE.w - 8,
    });
    const ink: LayerSpec = { key: `credits-ink-${i}`, blend: 'multiply' };
    const duties = [...person.roles, ...EXTRA];
    duties.forEach((role, row) => {
        const y = ROW.top + row * ROW.step;
        text(k, f, translate(role, locale), [-BADGE.w / 2 + 6, y, 5.6], {
            color: '#3d4560',
            align: -1,
            maxWidth: 54,
        });
        const shake = row === 4 ? counterJolt(u) : 0;
        rect(k, f, [ROW.box - 3.2 + shake, y - 3.2, 6.4, 6.4, 1], null, {
            stroke: { width: 0.7, color: '#9198ae' },
        });
        if (row < ROLE_STAMPS.length) {
            stamp(k, child(f, [ROW.box, y]), 7, u - ROLE_STAMPS[row], ink);
        }
    });
    overtimeCounter(k, f, u, ink);
    chairStamp(k, f, u - CHAIR_STAMP, i);
}

function badgeFrame(i: number, u: number, sway: number): Frame {
    const w = u - i * 0.15;
    const drop = 1 - smooth(w / 0.55);
    const settle = Math.max(0, w);
    const rot =
        0.32 *
            Math.exp(-2.2 * settle) *
            Math.cos(7 * settle) *
            smooth(w / 0.2) +
        sway * Math.sin(1.3 * u + i * 1.7);
    // The badges rise a little as the log prints so the morning line stays in view.
    const lift =
        9 * smooth((u - i * LAG - LOG[0].at) / (LOG.at(-1)!.at - LOG[0].at));
    const [x, y] = i === 0 ? [150, 12] : [246, 12];
    return child(ROOT, [x, y - 190 * drop - lift], rot, 0.92);
}

function cctv(k: Kit, u: number) {
    const sweep = smooth((u - SCAN.from) / (SCAN.to - SCAN.from));
    const lens: Vector = [52, 30];
    const target = lerp(110, 290, sweep);
    if (u >= SCAN.from && u < SCAN.to + 0.3) {
        const fade = 1 - smooth((u - SCAN.to) / 0.3);
        const [lx, ly] = screen(k, ROOT, ...lens);
        const [tx, ty] = screen(k, ROOT, target, 130);
        shape(
            k,
            ROOT,
            [lens, [target - 46, 150], [target + 46, 150]],
            () => ({
                from: [lx, ly],
                to: [tx, ty],
                stops: [
                    [0, k.ctx.rgba('#ff5a4a', 0.55 * fade)],
                    [1, k.ctx.rgba('#ff5a4a', 0)],
                ],
            }),
            { layer: { key: 'credits-scan-beam', blend: 'add' } },
        );
    }
    const body = child(ROOT, [38, 24], 28 * DEG + 0.15 * Math.sin(u * 2));
    rect(k, body, [-14, -6, 28, 12, 2], '#c9cfdb');
    rect(k, body, [12, -4, 6, 8, 1], '#59627f');
    circle(
        k,
        body,
        [-7, 0, 1.8],
        Math.floor(u * 3) % 2 === 0 ? '#ff5a4a' : '#5a2a2a',
    );
    if (u >= SCAN.verified) {
        const s = slam(u - SCAN.verified);
        text(
            k,
            child(ROOT, [48, 48], 0, s),
            translate('credits.idVerified', k.ctx.locale),
            [0, 0, 7],
            { color: '#7fe0a8', maxWidth: 80 },
        );
    }
}

/** A red line sweeps each badge, clipped to the badge, as the camera reads it. */
function scanLine(k: Kit, f: Frame, i: number, u: number) {
    const from = SCAN.from + 0.2 + i * 0.3;
    const k01 = (u - from) / 0.45;
    if (k01 <= 0 || k01 >= 1) {
        return;
    }
    const y = k01 * BADGE.h;
    rect(k, f, [-BADGE.w / 2, y - 3, BADGE.w, 6, 0], alpha('#ff5a4a', 0.75), {
        layer: {
            key: `credits-scan-${i}`,
            clip: badgeOutline(k, f),
            blend: 'add',
        },
    });
}

/** ① 0-4.8 s: two badges swing in, overtime piles up, then the chair-assembly stamp. */
export function drawBadges(k: Kit, u: number): void {
    cctv(k, u);
    CREDITS.people.forEach((person, i) => {
        const f = badgeFrame(i, u, 0.025);
        workLog(k, f, u - i * LAG);
        badge(k, f, person, i, u - i * LAG);
        scanLine(k, f, i, u);
    });
}

function sweatDrop(k: Kit, f: Frame, k01: number) {
    if (k01 <= 0 || k01 >= 1) {
        return;
    }
    const d = child(f, [0, 14 * k01]);
    shape(
        k,
        d,
        [
            [0, -5],
            [3, 0],
            [2, 3],
            [0, 4],
            [-2, 3],
            [-3, 0],
        ],
        alpha('#8fd0ff', 1 - k01 * 0.6),
    );
}

/** ① 4.8-8 s: close-up. The chair jumps back, then sighs down on its gas lift. */
export function drawShock(k: Kit, u: number): void {
    veil(k, '#0b0e1c', 1, 'credits-office');
    const snap = smooth((u - 0.15) / 0.08);
    const settle = smooth((u - 0.25) / 0.35);
    const droop = smooth((u - 1.5) / 1.0);
    const backrest =
        lerp(lerp(0, -24, snap), -18, settle * snap) * (1 - droop) + 18 * droop;
    const recoil = -16 * snap + 5 * settle;
    const rear: [number, number, number] = [-26, -58, 0];
    const kick = -0.08 * Math.sin(Math.PI * smooth((u - 0.15) / 0.35));
    const sink = SIGH_SINK * smooth((u - 2.0) / 0.5);
    drawFigure(k, ROOT, {
        at: [160, 70],
        scale: 1.05,
        view: VIEW.right,
        lift: 6,
        pose: {
            parts: 'chair',
            backrest: backrest * DEG,
            sink,
            chair: (p) => shift(tipForward(p, rear, kick), [recoil, 0, 0]),
        },
    });
    if (u >= 0.17 && u < 1.5) {
        const s = slam(u - 0.17);
        text(k, child(ROOT, [112, 30], -8 * DEG, s), '!', [0, 0, 26], {
            font: SIGN_FONT,
            color: '#ffb547',
            opacity: 1 - smooth((u - 1.2) / 0.3),
        });
        sweatDrop(k, child(ROOT, [128, 34]), (u - 0.2) / 1.2);
    }
    const puff = (u - 2.0) / 0.9;
    if (puff > 0 && puff < 1) {
        const f = child(ROOT, [176, 128]);
        for (let j = 0; j < 3; j++) {
            circle(
                k,
                f,
                [6 + j * 7 * puff + 8 * puff, -j * 3 - 4 * puff, 3 + 5 * puff],
                alpha('#e9edf6', 0.7 * (1 - puff)),
            );
        }
        text(k, f, translate('credits.puff', k.ctx.locale), [34, -14, 10], {
            font: SPEECH_FONT,
            color: '#c8cfe0',
            opacity: 1 - smooth((puff - 0.6) / 0.4),
        });
    }
}

/** ① 8-10 s: the chair rolls over, offers its seat and pats the badge. */
export function drawPat(k: Kit, u: number): void {
    const [person] = CREDITS.people;
    const f = child(ROOT, [104, 14], 0.03 * Math.sin(1.3 * u), 0.85);
    const done = CREDIT_CUTS.shock - CREDIT_CUTS.badges;
    workLog(k, f, done);
    badge(k, f, person, 0, done);
    const approach = smooth(u / 0.6);
    const offer = 0.09 * smooth((u - 0.6) / 0.3);
    const pat = (at: number) =>
        Math.sin(Math.PI * Math.min(1, Math.max(0, (u - at) / 0.18)));
    const backrest = 8 + 26 * (pat(1.0) + pat(1.35));
    const front: [number, number, number] = [27, -58, 0];
    drawFigure(k, ROOT, {
        at: [158, 90],
        scale: 0.86,
        view: VIEW.left,
        lift: 4,
        pose: {
            parts: 'chair',
            backrest: backrest * DEG,
            sink: SIGH_SINK * 0.6,
            chair: (p) =>
                shift(tipForward(p, front, offer), [
                    lerp(-60, 0, approach),
                    2 * Math.abs(Math.sin(u * 14)) * (1 - approach),
                    0,
                ]),
        },
    });
    [1.0, 1.35].forEach((at, j) => {
        const since = u - at;
        if (since < 0 || since > 0.6) {
            return;
        }
        text(
            k,
            child(
                ROOT,
                [146 + j * 22, 52 - j * 10 - since * 10],
                0,
                slam(since),
            ),
            translate('credits.tap', k.ctx.locale),
            [0, 0, 9],
            {
                font: SPEECH_FONT,
                color: '#ffd27a',
                opacity: 1 - smooth((since - 0.4) / 0.2),
            },
        );
    });
}
