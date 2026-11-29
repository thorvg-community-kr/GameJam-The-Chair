import { drawCommuter } from './commuters';
import { VIEW, drawFigure, riderPose } from './figures';
import {
    ROOT,
    alpha,
    child,
    circle,
    ellipsePoints,
    lerp,
    line,
    rect,
    roundRect,
    screen,
    shape,
    smooth,
    text,
    textWidth,
} from './kit';
import { CREDIT_CUTS } from './timeline';
import { translate } from '../../../../i18n';
import { SPEECH_FONT } from '../../../fonts';
import { CREDITS } from '../credits-data';

import type { Frame, Kit } from './kit';
import type { Message } from '../../../../i18n';
import type { PathCommand } from '../../../types';
import type { CreditSound, CreditWave } from '../credits-data';

const DEG = Math.PI / 180;
const READER = { x: 170, base: 150, slot: 96 };
const SCREEN = { x: -44, y: 20, w: 88, h: 48 };
const WALK_Y = 114;
const EXIT = { x: 30 };
/** Rush hour: one tap every `step` seconds from `first`, then the reader itself. */
const BEAT = { first: 1.05, step: 0.75, reader: 11, bow: 12.15, gap: 30 };
const SITE_COLORS: Record<string, string> = {
    Freesound: '#5fa8ff',
    SFXMint: '#7fe0a8',
    'Mildly Useless': '#c58cff',
};

const commuters = CREDITS.sounds.filter((sound) => sound.wave !== 'reader');
const self = CREDITS.sounds.find((sound) => sound.wave === 'reader');
const tapOf = (i: number) => BEAT.first + i * BEAT.step;
/** Every tap of the cut in order: the commuters, then the reader itself. */
const TAPS: ReadonlyArray<{ sound: CreditSound; at: number }> = [
    ...commuters.map((sound, i) => ({ sound, at: tapOf(i) })),
    ...(self ? [{ sound: self, at: BEAT.reader }] : []),
];

/** The in-game sample each source says goodbye with. */
export const COWORKER_SOUNDS = {
    'credits.sfx.copier': 'copier',
    'credits.sfx.paper': 'paper',
    'credits.sfx.water': 'splash',
    'credits.sfx.typing': 'openingTyping',
    'credits.sfx.chair': 'squeak',
    'credits.sfx.chime': 'liftArrival',
    'credits.sfx.door': 'doorClose',
    'credits.sfx.impact': 'thud',
    'credits.sfx.wind': 'wind',
    'credits.sfx.wings': 'bird',
    'credits.sfx.parrot': 'birdCall',
    'credits.sfx.shutter': 'shutter',
    'credits.sfx.fail': 'uiError',
    'credits.sfx.access': 'checkpoint',
} as const satisfies Partial<Record<Message, string>>;
export type CoworkerObject = keyof typeof COWORKER_SOUNDS;

/** Seconds into the credits when each source taps the reader, the reader last. */
export const COWORKER_TAPS: ReadonlyArray<{
    at: number;
    object: CoworkerObject;
}> = TAPS.map(({ at, sound }) => ({
    at: CREDIT_CUTS.coworkers + at,
    object: sound.object as CoworkerObject,
}));

const firstOf = (wave: CreditWave) =>
    tapOf(commuters.findIndex((sound) => sound.wave === wave));
/** Seconds into the credits of the cut's beats, for the preview markers. */
export const COWORKER_BEATS = {
    office: CREDIT_CUTS.coworkers + tapOf(0),
    building: CREDIT_CUTS.coworkers + firstOf('building'),
    sky: CREDIT_CUTS.coworkers + firstOf('sky'),
    reader: CREDIT_CUTS.coworkers + BEAT.reader,
    bow: CREDIT_CUTS.coworkers + BEAT.bow,
};

/** Where a source stands `s` seconds after its tap (negative while queueing). */
function place(s: number, lane: number): Frame | null {
    if (s < 0) {
        const n = -s / BEAT.step;
        const depth = lane * smooth(n);
        const x = READER.x + 22 + n * BEAT.gap + 1.5 * Math.sin(s * 9);
        const y = WALK_Y - 9 * depth + 1.5 * Math.abs(Math.sin(s * 6));
        return child(ROOT, [x, y], 0, 1 - 0.14 * depth);
    }
    if (s < 0.25) {
        const y = WALK_Y - 6 * Math.sin((Math.PI * s) / 0.25);
        return child(ROOT, [READER.x + 22, y], -6 * DEG);
    }
    const h = s - 0.25;
    if (h >= 1) {
        return null;
    }
    const x = lerp(READER.x + 22, EXIT.x, smooth(h));
    const y =
        WALK_Y -
        24 * Math.sin(Math.PI * h) -
        6 * Math.abs(Math.sin(h * Math.PI * 3));
    const shrink = 1 - 0.7 * smooth((h - 0.75) / 0.25);
    return child(ROOT, [x, y], -10 * DEG + 0.2 * Math.sin(h * 14), shrink);
}

function exitDoor(k: Kit) {
    const { locale } = k.ctx;
    rect(k, ROOT, [EXIT.x - 17, 74, 34, 68, 2], '#59627f');
    rect(k, ROOT, [EXIT.x - 14, 77, 28, 65, 1], '#0b0e1c');
    shape(
        k,
        ROOT,
        [
            [EXIT.x + 14, 77],
            [EXIT.x + 24, 72],
            [EXIT.x + 24, 146],
            [EXIT.x + 14, 142],
        ],
        '#9a6b4a',
    );
    // The exit sign: the way out, and the one licence line for every source.
    const sign = child(ROOT, [EXIT.x + 6, 56]);
    rect(k, sign, [-26, -12, 52, 24, 3], '#2f8f5a');
    const label = translate('credits.offWork', locale);
    const width = Math.min(30, textWidth(k, label, 8));
    text(k, sign, label, [5, -4, 8], { color: '#ffffff', maxWidth: 30 });
    // The arrow sits on the door's side and points at it.
    const ax = 5 - width / 2 - 3;
    line(
        k,
        sign,
        [
            [ax, -4],
            [ax - 7, -4],
        ],
        ['#ffffff', 1.4],
    );
    shape(
        k,
        sign,
        [
            [ax - 10, -4],
            [ax - 6, -7],
            [ax - 6, -1],
        ],
        '#ffffff',
    );
    text(k, sign, translate('credits.allCc0', locale), [0, 6, 6.4], {
        color: '#d9ffe9',
        maxWidth: 46,
    });
}

function screenClip(k: Kit, f: Frame): PathCommand {
    return {
        kind: 'path',
        points: roundRect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 3).map(
            ([x, y]) => screen(k, f, x, y),
        ),
        fill: '#ffffff',
    };
}

/** The one place to read: the reader screen shows the source that just tapped. */
function readerScreen(k: Kit, f: Frame, u: number) {
    rect(k, f, [SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 3], '#0e1424');
    const last = TAPS.filter((tap) => u >= tap.at).at(-1);
    if (!last) {
        return;
    }
    const { sound } = last;
    const fade = smooth((u - last.at) / 0.08);
    const layer = {
        key: 'credits-reader-screen',
        holdsText: true,
        clip: screenClip(k, f),
    };
    const width = SCREEN.w - 10;
    const top = SCREEN.y;
    text(k, f, translate(sound.object, k.ctx.locale), [0, top + 10, 7], {
        color: '#9aa6bf',
        opacity: fade,
        maxWidth: width,
        layer,
    });
    text(k, f, sound.author, [0, top + 24, 15], {
        color: '#ffffff',
        opacity: fade,
        maxWidth: width,
        layer,
    });
    const color = SITE_COLORS[sound.site] ?? '#c9cfdb';
    const tag = Math.min(width, textWidth(k, sound.site, 6.4) + 8);
    rect(k, f, [-tag / 2, top + 34, tag, 9, 4.5], alpha(color, 0.22 * fade), {
        layer,
    });
    text(k, f, sound.site, [0, top + 38.5, 6.4], {
        color,
        opacity: fade,
        maxWidth: width - 8,
        layer,
    });
}

/** The reader: tapped by everyone, then it taps itself, unplugs and leaves. */
function reader(k: Kit, u: number) {
    const s = u - BEAT.reader;
    const away = s >= 0.45 ? place(s - 0.45 + 0.25, 0) : undefined;
    if (away === null) {
        return;
    }
    const hop =
        s >= 0.25 && s < 0.45 ? 5 * Math.sin((Math.PI * (s - 0.25)) / 0.2) : 0;
    const f = away
        ? child(away, [0, -40], 0, 0.6)
        : child(ROOT, [READER.x, -hop]);
    rect(k, f, [-5, 72, 10, READER.base - 72, 1], '#3d4560');
    rect(k, f, [-48, 14, 96, 58, 5], '#59627f');
    readerScreen(k, f, u);
    const flash = TAPS.some(({ at }) => u - at >= 0 && u - at < 0.3);
    rect(k, f, [3, READER.slot - 14, 10, 14, 2], '#1b1e29');
    circle(k, f, [8, READER.slot - 18, 2], flash ? '#7fe0a8' : '#2b3040');
    if (s >= 0 && s < 0.45) {
        // Its own card swings up to its own slot.
        const k01 = smooth(s / 0.2);
        rect(
            k,
            child(
                f,
                [lerp(26, 8, k01), lerp(110, READER.slot - 8, k01)],
                (1 - k01) * 0.6,
            ),
            [-5, -3.5, 10, 7, 1],
            '#f4ead5',
        );
    }
    if (!away && s < 0.3) {
        // The plug stays in the floor until it hops.
        line(
            k,
            ROOT,
            [
                [READER.x, READER.base - hop],
                [READER.x + 16, READER.base + 4],
            ],
            ['#2b3040', 1.6],
        );
    }
}

function officeProps(k: Kit, a: number) {
    rect(k, ROOT, [234, 22, 70, 46, 2], alpha('#2b3a5a', 0.5 * a));
    for (let j = 0; j < 6; j++) {
        const x = 238 + (j % 3) * 22;
        const y = 26 + Math.floor(j / 3) * 21;
        rect(k, ROOT, [x, y, 18, 17, 1], alpha('#8fb8e8', 0.35 * a));
    }
}
function rooftopProps(k: Kit, a: number, u: number) {
    const rail: Array<[number, number]> = [
        [226, 70],
        [316, 70],
    ];
    line(k, ROOT, rail, [alpha('#9aa3b5', 0.6 * a), 1.5]);
    rect(k, ROOT, [280, 36, 24, 34, 4], alpha('#6b7590', 0.5 * a));
    for (let j = 0; j < 3; j++) {
        const x = 230 + ((u * 60 + j * 37) % 90);
        const y = 30 + j * 12;
        line(
            k,
            ROOT,
            [
                [x, y],
                [x - 16, y],
            ],
            [alpha('#c8cfe0', 0.5 * a), 1],
        );
    }
}
function skyProps(k: Kit, a: number, u: number) {
    for (let j = 0; j < 3; j++) {
        const x = 240 + j * 28 - ((u * 6) % 20);
        const cloud = ellipsePoints(x, 30 + j * 14, 14, 6);
        shape(k, ROOT, cloud, alpha('#e8eef8', 0.35 * a));
    }
}
/** Faint props behind the queue hint where each wave works. */
function waveProps(k: Kit, u: number) {
    const during = (from: number, to: number) =>
        smooth((u - from + 0.5) / 0.6) * (1 - smooth((u - to + 0.5) / 0.6));
    const office = during(-1, firstOf('building'));
    const roof = during(firstOf('building'), firstOf('sky'));
    const sky = during(firstOf('sky'), BEAT.reader + 1);
    if (office > 0.01) {
        officeProps(k, office);
    }
    if (roof > 0.01) {
        rooftopProps(k, roof, u);
    }
    if (sky > 0.01) {
        skyProps(k, sky, u);
    }
}

/** The chair bows its backrest at each tap, and deeply once everyone has gone. */
function chairBow(u: number): number {
    const bows = TAPS.reduce((sum, { at }) => {
        const d = u - at - 0.05;
        return sum + (d > 0 && d < 0.4 ? Math.sin((Math.PI * d) / 0.4) : 0);
    }, 0);
    return (24 * Math.min(1, bows) + 40 * smooth((u - BEAT.bow) / 0.4)) * DEG;
}

/** Commuters on their way out (`leaving`) or still in line, farther lanes first. */
function queue(k: Kit, u: number, leaving: boolean) {
    commuters
        .map((sound, i) => ({ sound, i, lane: i % 2 }))
        .filter(({ i }) => u - tapOf(i) >= 0.25 === leaving)
        .sort((a, b) => b.lane - a.lane)
        .forEach(({ sound, i, lane }) => {
            const s = u - tapOf(i);
            const f = -s / BEAT.step > 7 ? null : place(s, lane);
            if (f) {
                drawCommuter(k, f, sound.object, s);
            }
        });
}

/** ② 10-23 s: every sound source clocks out through the card reader. */
export function drawCoworkers(k: Kit, u: number): void {
    waveProps(k, u);
    exitDoor(k);
    drawFigure(k, ROOT, {
        at: [72, 112],
        scale: 0.3,
        view: VIEW.right,
        lift: 4,
        pose: riderPose((p) => p),
    });
    // Leavers pass behind the reader so its screen stays readable.
    queue(k, u, true);
    reader(k, u);
    drawFigure(k, ROOT, {
        at: [128, 110],
        scale: 0.36,
        view: VIEW.right,
        lift: 4,
        pose: { parts: 'chair', backrest: chairBow(u) },
    });
    queue(k, u, false);
    if (u < 1) {
        text(
            k,
            ROOT,
            translate('credits.sigh', k.ctx.locale),
            [READER.x + 60, 88, 7],
            {
                font: SPEECH_FONT,
                color: '#9aa6bf',
                opacity: 1 - smooth((u - 0.7) / 0.3),
            },
        );
    }
}
