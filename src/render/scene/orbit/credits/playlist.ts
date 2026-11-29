import { FLOOR, VIEW, drawFigure, riderPose, rock, shift } from './figures';
import {
    ROOT,
    alpha,
    child,
    dotted,
    note,
    rect,
    screen,
    shape,
    smooth,
    text,
    veil,
} from './kit';
import { translate } from '../../../../i18n';
import { SPEECH_FONT } from '../../../fonts';
import { CREDITS } from '../credits-data';

import type { Kit } from './kit';
import type { Point3 } from '../../shared/projection';
import type { CreditTrack } from '../credits-data';

const DEG = Math.PI / 180;
/** One rock to each side per second; the chair bounces at each extreme. */
const BEAT = 0.5;
const CUT = 8;
const LIGHTS = ['#ff6bb5', '#5fa8ff', '#7fe0a8'] as const;
const LID = { x: 150, y: 8, w: 160, h: 122 };
const SCREEN = { x: LID.x + 7, y: LID.y + 7, w: LID.w - 14, h: LID.h - 16 };
const ROW_STEP = 10.6;
const GREEN = '#7fe0a8';
const DIM = '#5fa88f';

/** The laptop light on the chair, cycling through three colours. */
function glow(k: Kit, u: number) {
    const [cx, cy] = screen(k, ROOT, 96, 92);
    const r = 70 * k.s;
    LIGHTS.forEach((color, i) => {
        const phase = (((u / 1.5 - i / 3) % 1) + 1) % 1;
        const a = Math.max(0, Math.sin(phase * Math.PI * 2)) * 0.45;
        if (a <= 0.01) {
            return;
        }
        shape(
            k,
            ROOT,
            Array.from({ length: 24 }, (_, j): [number, number] => {
                const t = (j / 24) * Math.PI * 2;
                return [96 + Math.cos(t) * 66, 92 + Math.sin(t) * 74];
            }),
            () => ({
                from: [cx, cy],
                to: [cx + r, cy],
                radius: r,
                stops: [
                    [0, k.ctx.rgba(color, a)],
                    [1, k.ctx.rgba(color, 0)],
                ],
            }),
            { layer: { key: `credits-glow-${i}`, blend: 'screen' } },
        );
    });
}

function trackRow(
    k: Kit,
    track: CreditTrack,
    row: number,
    playing: boolean,
    u: number,
) {
    const y = SCREEN.y + 19 + row * ROW_STEP;
    const left = SCREEN.x + 5;
    const right = SCREEN.x + SCREEN.w - 5;
    if (playing) {
        rect(
            k,
            ROOT,
            [left - 2, y - 4.8, right - left + 4, 9.6, 2],
            alpha(GREEN, 0.18),
        );
    }
    rect(k, ROOT, [left, y - 3.6, 20, 7.2, 1.5], playing ? GREEN : '#2f5a4f');
    const chip = track.chip ? translate(track.chip, k.ctx.locale) : track.stage;
    text(k, ROOT, chip, [left + 10, y, 4.8], {
        color: playing ? '#0e2622' : GREEN,
        maxWidth: 18,
    });
    const titleX = left + 24;
    if (playing && Math.floor(u * 2) % 2 === 0) {
        shape(
            k,
            ROOT,
            [
                [titleX, y - 3],
                [titleX + 4.5, y],
                [titleX, y + 3],
            ],
            '#d9ffe9',
        );
    }
    const title = track.note
        ? `${track.title} (${translate(track.note, k.ctx.locale)})`
        : track.title;
    text(k, ROOT, title, [titleX + (playing ? 7 : 0), y, 6.2], {
        color: playing ? '#d9ffe9' : GREEN,
        align: -1,
        maxWidth: track.author ? (playing ? 60 : 67) : 104,
    });
    if (track.author) {
        text(k, ROOT, track.author, [right, y, 5.6], {
            color: DIM,
            align: 1,
            maxWidth: 42,
        });
    }
}

function laptop(k: Kit, u: number) {
    shape(
        k,
        ROOT,
        [
            [LID.x - 6, LID.y + LID.h],
            [LID.x + LID.w + 6, LID.y + LID.h],
            [LID.x + LID.w - 4, LID.y + LID.h + 10],
            [LID.x + 4, LID.y + LID.h + 10],
        ],
        '#b9b09a',
    );
    rect(k, ROOT, [LID.x, LID.y, LID.w, LID.h, 6], '#d8d0bd');
    rect(k, ROOT, [SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 3], '#0e2622');
    const { locale } = k.ctx;
    const head = SCREEN.y + 8;
    note(k, child(ROOT, [SCREEN.x + 7, head]), 6.5, GREEN);
    text(
        k,
        ROOT,
        `${translate('credits.radio', locale)} PLAYLIST`,
        [SCREEN.x + 13, head, 6.6],
        {
            color: GREEN,
            align: -1,
            maxWidth: SCREEN.w - 50,
        },
    );
    for (let i = 0; i < 5; i++) {
        const level =
            0.25 + 0.75 * Math.abs(Math.sin(u * (5 + i * 1.3) + i * 1.9));
        const h = 9 * level;
        rect(
            k,
            ROOT,
            [SCREEN.x + SCREEN.w - 30 + i * 5, head + 4 - h, 3, h, 0],
            GREEN,
        );
    }
    shape(
        k,
        ROOT,
        [
            [SCREEN.x + 4, SCREEN.y + 14],
            [SCREEN.x + SCREEN.w - 4, SCREEN.y + 14],
        ],
        null,
        { open: true, stroke: { width: 0.6, color: '#2f5a4f' } },
    );
    // Rows type in one after another.
    CREDITS.music.forEach((track, i) => {
        if (u >= i * 0.18) {
            trackRow(k, track, i, i === CREDITS.music.length - 1, u);
        }
    });
    const barY = SCREEN.y + SCREEN.h - 13;
    const barX = SCREEN.x + 5;
    const barW = SCREEN.w - 10;
    rect(k, ROOT, [barX, barY, barW, 2, 1], '#2f5a4f');
    rect(
        k,
        ROOT,
        [barX, barY, Math.max(2, barW * Math.min(1, u / CUT)), 2, 1],
        GREEN,
    );
    const track = CREDITS.music[0];
    dotted(
        k,
        ROOT,
        [track.licence, track.source],
        [SCREEN.x + SCREEN.w / 2, barY + 7.5, 5.6],
        {
            color: DIM,
        },
    );
}

/** The chair's dance: rocking side to side, a bounce on every beat. */
export function danceRock(u: number): { rock: number; bounce: number } {
    const phase = (u / (BEAT * 2)) * Math.PI;
    return {
        rock: -14 * DEG * Math.sin(phase),
        bounce: 6 * Math.abs(Math.sin(phase)),
    };
}

/** ③ 20-28 s: the office radio plays; the chair dances, the person does not. */
export function drawPlaylist(k: Kit, u: number): void {
    veil(k, '#07080f', 0.82, 'credits-dim');
    glow(k, u);
    const { rock: angle, bounce } = danceRock(u);
    drawFigure(k, ROOT, {
        at: [96, 86],
        scale: 0.62,
        view: VIEW.front,
        lift: 3,
        pose: {
            parts: 'chair',
            backrest: -4 * DEG,
            chair: (p: Point3) => shift(rock(p, FLOOR, angle), [0, bounce, 0]),
        },
    });
    drawFigure(k, ROOT, {
        at: [34, 96],
        scale: 0.42,
        view: VIEW.front + 0.25,
        lift: 3,
        pose: riderPose((p) => p),
    });
    text(k, ROOT, '...', [34, 62, 9], {
        font: SPEECH_FONT,
        color: '#9aa6bf',
        opacity: smooth((u - 0.8) / 0.4),
    });
    const notes = [
        { x: 74, y: 40, c: '#ffd27a', d: false },
        { x: 116, y: 34, c: '#ff9fd0', d: true },
        { x: 124, y: 60, c: '#8fd0ff', d: false },
    ];
    notes.forEach((item, i) => {
        const p = (((u - i / 3) % 1) + 1) % 1;
        const a = p < 0.3 ? p / 0.3 : p > 0.7 ? (1 - p) / 0.3 : 1;
        note(
            k,
            child(ROOT, [item.x, item.y + 6 - 14 * p], 0.2 * (i - 1)),
            9,
            alpha(item.c, a),
            { double: item.d },
        );
    });
    laptop(k, u);
}
