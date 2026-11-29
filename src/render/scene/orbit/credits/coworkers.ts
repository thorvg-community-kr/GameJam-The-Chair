import { commuterFlies, commuterTop, drawCommuter } from './commuters';
import { VIEW, drawFigure, riderPose } from './figures';
import { withGameArt } from './game-art';
import {
    ROOT,
    alpha,
    child,
    circle,
    fittedSize,
    lerp,
    line,
    rect,
    roundRect,
    screen,
    shape,
    smooth,
    soundRipple,
    speaker,
    text,
    textWidth,
    veil,
} from './kit';
import {
    clock,
    driftingArt,
    earth,
    homeLights,
    homePoint,
    lampLight,
    lamps,
    lobbyPlant,
    space,
} from './scenery';
import { CREDIT_CUTS } from './timeline';
import { translate } from '../../../../i18n';
import { floatingDoorArt } from '../../sky/floating-door';
import { CREDITS, soundHolder, soundTag } from '../credits-data';

import type { Frame, Kit } from './kit';
import type { Message } from '../../../../i18n';
import type { LayerSpec, PathCommand, Vector } from '../../../types';
import type { CreditSound, CreditWave } from '../credits-data';

const DEG = Math.PI / 180;
/**
 * Everyone floats in zero-g. The reader hangs mid-frame with its card pad on
 * its right; `y` is where its post used to stand.
 */
const READER = { x: 166, y: 74, scale: 0.8, pad: [47, -18] as Vector };
const SCREEN = { x: -47, y: -81, w: 94, h: 46 };
/** Where a commuter floats to tap: its card right under the pad. */
const TAP = { x: 204, y: 90, scale: 0.7 };
/** Each place back in the queue: up and to the right, a slanted line. */
const QUEUE: Vector = [30, -12];
/** The stage 4 floating door, the way home. */
const DOOR = { x: 52, y: 70, scale: 0.3 };
/** The exit sign and the room its first line has. */
const SIGN = { w: 56, text: 44 };
/** He floats by the door, out of everyone's way. */
const PERSON = { x: 20, y: 84 };
const CHAIR = { x: 110, y: 50 };
/** Below the reader and the chair, on the way from the pad to the door. */
const PATH_LOW: Vector = [128, 112];
/** Rush hour: one tap every `step` seconds from `first`, then the reader itself. */
const BEAT = {
    first: 1.05,
    step: 0.75,
    bye: 10.6,
    reader: 11.05,
    bow: 12.3,
    hop: 1,
    /** From the door down to the Earth's night side. */
    descent: 0.6,
    readerHop: 0.75,
    readerDescent: 0.4,
};
/** Seconds after its tap a commuter steps through the door, then lands. */
const AT_DOOR = 0.25 + BEAT.hop;
const READER_AT_DOOR = 0.45 + BEAT.readerHop;
const SITE_COLORS: Record<string, string> = {
    Freesound: '#5fa8ff',
    SFXMint: '#7fe0a8',
    'Mildly Useless': '#c58cff',
};
const ONOMATOPOEIA = '#ffb547';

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
const lastOf = (wave: CreditWave) =>
    tapOf(commuters.map((sound) => sound.wave).lastIndexOf(wave));
const WAVES: readonly CreditWave[] = ['office', 'building', 'sky'];

/** Cut seconds when each coworker lands home and its city light turns on. */
const LANDINGS: readonly number[] = [
    ...commuters.map((_, i) => tapOf(i) + AT_DOOR + BEAT.descent),
    BEAT.reader + READER_AT_DOOR + BEAT.readerDescent,
];
/** Cut seconds when each wave's lamp clicks off: its last one is out the door. */
const LAMPS_OFF: readonly number[] = WAVES.map(
    (wave) => lastOf(wave) + AT_DOOR + 0.15,
);
/** Seconds into the credits when each city light turns on, in tap order. */
export const COWORKER_LIGHTS: readonly number[] = LANDINGS.map(
    (at) => CREDIT_CUTS.coworkers + at,
);
/** Seconds into the credits when each wave's ceiling lamp switches off. */
export const COWORKER_LAMPS_OFF: readonly number[] = LAMPS_OFF.map(
    (at) => CREDIT_CUTS.coworkers + at,
);
/** Seconds into the credits of the cut's beats, for the preview markers. */
export const COWORKER_BEATS = {
    idle: CREDIT_CUTS.coworkers + 0.5,
    office: CREDIT_CUTS.coworkers + tapOf(0),
    building: CREDIT_CUTS.coworkers + firstOf('building'),
    sky: CREDIT_CUTS.coworkers + firstOf('sky'),
    lampOff: CREDIT_CUTS.coworkers + LAMPS_OFF[0],
    bye: CREDIT_CUTS.coworkers + BEAT.bye,
    reader: CREDIT_CUTS.coworkers + BEAT.reader,
    home: CREDIT_CUTS.coworkers + LANDINGS[LANDINGS.length - 1],
    bow: CREDIT_CUTS.coworkers + BEAT.bow,
};

/** A slow zero-g bob, different for everyone. */
const drift = (u: number, seed: number): Vector => [
    1.2 * Math.sin(u * 0.9 + seed),
    1.6 * Math.sin(u * 1.3 + seed * 1.7),
];

/**
 * Where something is `h` (0..1) on its way from `from` to the door: a lazy
 * swoop under the reader, shrinking as it goes through.
 */
function toDoor(h: number, from: Vector, scale: number): Frame | null {
    if (h >= 1) {
        return null;
    }
    const t = smooth(h);
    const b = (p: number, q: number, r: number) =>
        (1 - t) * (1 - t) * p + 2 * (1 - t) * t * q + t * t * r;
    const enter = smooth((h - 0.8) / 0.2);
    return child(
        ROOT,
        [b(from[0], PATH_LOW[0], DOOR.x), b(from[1], PATH_LOW[1], DOOR.y)],
        0.25 * Math.sin(h * 7) * (1 - enter),
        scale * (1 - 0.8 * enter),
    );
}

/** Body of a commuter `s` seconds after its tap (negative while queueing). */
function place(s: number, i: number, flies: boolean): Frame | null {
    const [dx, dy] = drift(s, i);
    const hover = flies ? -10 : 0;
    if (s < 0) {
        // A slumped, slanted queue drifting in from the right.
        const n = -s / BEAT.step;
        return child(
            ROOT,
            [TAP.x + n * QUEUE[0] + dx, TAP.y + n * QUEUE[1] + dy + hover],
            0.06 * Math.sin(s * 0.8 + i),
            TAP.scale,
        );
    }
    if (s < 0.25) {
        // Up to the pad.
        const y = TAP.y + hover - 5 * Math.sin((Math.PI * s) / 0.25);
        return child(ROOT, [TAP.x, y], -6 * DEG, TAP.scale);
    }
    return toDoor((s - 0.25) / BEAT.hop, [TAP.x, TAP.y + hover], TAP.scale);
}

/** How far the door stands open: it swings for everyone going through. */
function doorOpen(u: number): number {
    const through = [
        ...commuters.map((_, i) => tapOf(i) + AT_DOOR),
        BEAT.reader + READER_AT_DOOR,
    ];
    return Math.max(
        0,
        ...through.map((at) => {
            const d = (u - at + 0.35) / 0.55;
            return d > 0 && d < 1 ? Math.sin(Math.PI * d) : 0;
        }),
    );
}

/** The stage 4 floating door, its sign floating by it. */
function exitDoor(k: Kit, u: number) {
    const { locale } = k.ctx;
    const [dx, dy] = drift(u, 3);
    withGameArt(
        k,
        child(
            ROOT,
            [DOOR.x + dx * 0.5, DOOR.y + dy * 0.5],
            0.03 * Math.sin(u * 0.6),
            DOOR.scale,
        ),
        [0, 0],
        (ctx) => floatingDoorArt(ctx, 0.85 * doorOpen(u)),
    );
    const top = DOOR.y - 24;
    // The exit sign points down: home is the Earth. One licence line for all.
    const sign = child(
        ROOT,
        [DOOR.x + 2 + dy * 0.4, top - 13 + dx * 0.4],
        0.04 * Math.sin(u * 0.5 + 1),
    );
    rect(k, sign, [-SIGN.w / 2, -12, SIGN.w, 24, 3], '#2f8f5a');
    const label = translate('credits.home', locale);
    const size = fittedSize(k, label, 7.5, { maxWidth: SIGN.text });
    const width = textWidth(k, label, size);
    const ax = -(width + 6) / 2 + 2;
    text(k, sign, label, [ax + 4, -4, size], {
        color: '#ffffff',
        align: -1,
    });
    line(
        k,
        sign,
        [
            [ax, -9],
            [ax, -2],
        ],
        ['#ffffff', 1.4],
    );
    shape(
        k,
        sign,
        [
            [ax - 3, -3],
            [ax + 3, -3],
            [ax, 1],
        ],
        '#ffffff',
    );
    text(k, sign, translate('credits.allCc0', locale), [0, 6, 6.4], {
        color: '#d9ffe9',
        maxWidth: SIGN.w - 6,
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

/** Line 1: a speaker, the sound's name and, in orange, the noise it makes. */
function soundLine(
    k: Kit,
    f: Frame,
    sound: CreditSound,
    y: number,
    style: { opacity: number; layer: LayerSpec; size: number },
) {
    const { locale } = k.ctx;
    const name = translate(sound.object, locale);
    const says = translate(sound.says, locale);
    const icon = 1.2;
    const gap = 0.45;
    const dot = 1.2;
    const nameW = textWidth(k, name, 1);
    const saysW = textWidth(k, says, 1);
    const total = icon + gap + nameW + dot + saysW;
    const size = Math.min(style.size, (SCREEN.w - 10) / total);
    let left = -(total * size) / 2;
    const { layer } = style;
    const grey = '#9aa6bf';
    speaker(k, f, [left + (icon * size) / 2, y, size], grey, {
        layer,
        opacity: style.opacity,
    });
    left += (icon + gap) * size;
    text(k, f, name, [left, y, size], {
        color: grey,
        opacity: style.opacity,
        align: -1,
        layer,
    });
    left += nameW * size;
    circle(
        k,
        f,
        [left + (dot * size) / 2, y, size * 0.09],
        alpha(grey, style.opacity),
        { layer },
    );
    left += dot * size;
    text(k, f, says, [left, y, size], {
        color: ONOMATOPOEIA,
        opacity: style.opacity,
        align: -1,
        layer,
    });
}

/** One centred message with a blinking right arrow, pointing at the pad. */
function prompt(k: Kit, f: Frame, u: number, layer: LayerSpec) {
    const label = translate('credits.tapToLeave', k.ctx.locale);
    const blink = 0.35 + 0.65 * (Math.cos(u * Math.PI * 2.4) > -0.3 ? 1 : 0);
    const arrow = 1.1;
    const width = textWidth(k, label, 1) + arrow;
    const size = Math.min(8, (SCREEN.w - 10) / width);
    const left = -(width * size) / 2;
    const y = SCREEN.y + SCREEN.h / 2;
    text(k, f, label, [left, y, size], {
        color: '#ffffff',
        opacity: blink,
        align: -1,
        layer,
    });
    const ax = left + (width - arrow * 0.55) * size;
    shape(
        k,
        f,
        [
            [ax - size * 0.28, y - size * 0.32],
            [ax + size * 0.32, y],
            [ax - size * 0.28, y + size * 0.32],
        ],
        alpha(ONOMATOPOEIA, blink),
        { layer },
    );
}

/**
 * The one place to read. Before anyone taps it asks for a card; then it reads
 * as a sentence: what sound, who to credit, from where; and last, a goodbye.
 */
function readerScreen(k: Kit, f: Frame, u: number) {
    const layer = {
        key: 'credits-reader-screen',
        holdsText: true,
        clip: screenClip(k, f),
    };
    rect(k, f, [SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 3], '#0e1424', {
        layer,
    });
    const last = TAPS.filter((tap) => u >= tap.at).at(-1);
    if (!last) {
        prompt(k, f, u, layer);
        return;
    }
    const top = SCREEN.y;
    const width = SCREEN.w - 6;
    if (last.sound !== self && u >= BEAT.bye) {
        text(
            k,
            f,
            translate('credits.readerBye', k.ctx.locale),
            [0, top + SCREEN.h / 2, 9],
            {
                color: '#ffffff',
                opacity: smooth((u - BEAT.bye) / 0.1),
                maxWidth: width,
                layer,
            },
        );
        return;
    }
    const { sound } = last;
    const fade = smooth((u - last.at) / 0.08);
    // A long title shrinks to fit, and the small lines shrink with it.
    const holder = soundHolder(sound);
    const big = fittedSize(k, holder, 14, { maxWidth: width });
    soundLine(k, f, sound, top + 9, {
        opacity: fade,
        layer,
        size: Math.min(5.8, 0.9 * big),
    });
    text(k, f, holder, [0, top + 23, big], {
        color: '#ffffff',
        opacity: fade,
        maxWidth: width,
        layer,
    });
    const color = SITE_COLORS[sound.site] ?? '#c9cfdb';
    const tag = soundTag(sound);
    const small = Math.min(6, 0.85 * big);
    const tagW = Math.min(width, textWidth(k, tag, small) + 8);
    rect(k, f, [-tagW / 2, top + 34, tagW, 9, 4.5], alpha(color, 0.22 * fade), {
        layer,
    });
    text(k, f, tag, [0, top + 38.5, small], {
        color,
        opacity: fade,
        maxWidth: width - 8,
        layer,
    });
}

/**
 * Frame of something `d` (0..1) on its way down from the door to its own
 * home city `j`, shrinking to a speck as it reaches the Earth.
 */
function descend(
    k: Kit,
    u: number,
    d: number,
    j: number,
    scale: number,
): Frame | null {
    if (d < 0 || d >= 1) {
        return null;
    }
    const [x, y] = homePoint(k, u, j);
    const fall = smooth(d);
    return child(
        ROOT,
        [lerp(DOOR.x, x, fall), lerp(DOOR.y, y, d * d)],
        0.6 * Math.sin(d * 9),
        scale * lerp(0.2, 0.05, fall),
    );
}

/** Where the reader is: floating at its spot, drifting out, or falling home. */
function readerFrame(k: Kit, u: number): Frame | null {
    const s = u - BEAT.reader;
    const [dx, dy] = drift(u, 7);
    const spot: Vector = [READER.x + dx * 0.4, READER.y + dy * 0.5];
    if (s < 0.45) {
        const hop = s >= 0.25 ? 4 * Math.sin((Math.PI * (s - 0.25)) / 0.2) : 0;
        return child(ROOT, [spot[0], spot[1] - hop], 0, READER.scale);
    }
    if (s < READER_AT_DOOR) {
        return toDoor((s - 0.45) / BEAT.readerHop, spot, READER.scale);
    }
    return descend(
        k,
        u,
        (s - READER_AT_DOOR) / BEAT.readerDescent,
        commuters.length,
        READER.scale * 0.5,
    );
}

/** The reader: tapped by everyone, then it taps itself, unplugs and leaves. */
function reader(k: Kit, u: number, f: Frame) {
    const s = u - BEAT.reader;
    const body = {
        key: 'credits-reader-body',
        dropShadow: {
            color: '#000000',
            opacity: 0.45,
            angle: 90,
            distance: 2 * k.s,
            sigma: 3 * k.s,
        },
    };
    rect(k, f, [-51, -86, 102, 58, 6], '#59627f', { layer: body });
    rect(k, f, [-51, -86, 102, 4, 3], '#6c7695', { layer: body });
    // The card pad hangs off the right, right above the commuter's card.
    const [px, py] = READER.pad;
    rect(k, f, [px - 3, -30, 6, py + 30 - 3, 1], '#3d4560');
    rect(k, f, [px - 9, py - 4, 18, 9, 2], '#1b1e29');
    const flash = TAPS.some(({ at }) => u - at >= 0 && u - at < 0.3);
    circle(k, f, [px + 5, py, 1.6], flash ? '#7fe0a8' : '#2b3040');
    if (s >= 0 && s < 0.45) {
        // Its own card swings up to its own pad.
        const k01 = smooth(s / 0.2);
        rect(
            k,
            child(
                f,
                [lerp(px - 30, px, k01), lerp(-6, py - 1, k01)],
                0.6 - k01,
            ),
            [-3, -2, 6, 4, 0.8],
            '#f4ead5',
        );
    }
}

/** The chair bows its backrest at each tap, and deeply once everyone has gone. */
function chairBow(u: number): number {
    const bows = TAPS.reduce((sum, { at }) => {
        const d = u - at - 0.05;
        return sum + (d > 0 && d < 0.4 ? Math.sin((Math.PI * d) / 0.4) : 0);
    }, 0);
    return (26 * Math.min(1, bows) + 40 * smooth((u - BEAT.bow) / 0.4)) * DEG;
}

/** A source with its sound rippling off its top just after it taps. */
function commuter(k: Kit, u: number, i: number) {
    const s = u - tapOf(i);
    const { object } = commuters[i];
    if (-s / BEAT.step > 5 || s >= AT_DOOR) {
        return;
    }
    const f = place(s, i, commuterFlies(object));
    if (!f) {
        return;
    }
    drawCommuter(k, f, object, s);
    const ripple = (s - 0.12) / 0.55;
    if (ripple > 0 && ripple < 1) {
        soundRipple(k, child(f, [10, commuterTop(object) - 4]), ripple, {
            color: ONOMATOPOEIA,
            layer: { key: 'credits-sound-ripple', blend: 'screen' },
        });
    }
}

/** Commuters already through the door, falling home to their own cities. */
function goingHome(k: Kit, u: number) {
    commuters.forEach(({ object }, i) => {
        const s = u - tapOf(i);
        const f = descend(k, u, (s - AT_DOOR) / BEAT.descent, i, TAP.scale);
        if (f) {
            drawCommuter(k, f, object, s);
        }
    });
}

/** How dark it is: a little darker with every lamp that clicks off. */
const darkness = (u: number) =>
    0.62 * (1 - LAMPS_OFF.reduce((sum, off) => sum + lampLight(u, off), 0) / 3);

/**
 * ② 10-23 s: the office has come apart in zero-g above the Earth's night
 * side. Every sound source clocks out through the card reader and goes home
 * through the floating door, down to its own city, which lights up; each
 * wave done, a lamp clicks off.
 */
export function drawCoworkers(k: Kit, u: number): void {
    space(k);
    earth(k, u);
    driftingArt(
        k,
        u,
        WAVES.map((wave, w) => ({
            from: firstOf(wave) - BEAT.step,
            to: LAMPS_OFF[w],
        })),
    );
    lamps(k, u, LAMPS_OFF);
    clock(k, u);
    lobbyPlant(k, u);
    exitDoor(k, u);
    const [px, py] = drift(u, 5);
    // Hands off the keys, turned to the queue, by the door.
    drawFigure(k, ROOT, {
        at: [PERSON.x + px, PERSON.y + py],
        scale: 0.22,
        view: VIEW.right,
        lift: 4,
        pose: riderPose((p) => p),
    });
    const [cx, cy] = drift(u, 9);
    drawFigure(k, ROOT, {
        at: [CHAIR.x + cx, CHAIR.y + cy],
        scale: 0.3,
        view: VIEW.right,
        lift: 4,
        pose: { parts: 'chair', backrest: chairBow(u) },
    });
    const s = u - BEAT.reader;
    const atSpot = s < READER_AT_DOOR;
    const readerAt = readerFrame(k, u);
    if (readerAt && atSpot) {
        reader(k, u, readerAt);
    }
    // The queue draws far-first, so the one at the pad is in front.
    for (let i = commuters.length - 1; i >= 0; i--) {
        commuter(k, u, i);
    }
    veil(k, '#04050d', darkness(u), 'credits-lobby-dark');
    // Its screen stays lit in the dark.
    if (readerAt && atSpot) {
        readerScreen(k, readerAt, u);
    }
    // The lit cities shine through the dark, brightest of all at the end.
    homeLights(
        k,
        u,
        LANDINGS.map((at) => u - at),
    );
    goingHome(k, u);
    if (readerAt && !atSpot) {
        // Falling home it is a speck; its screen has nothing left to say.
        reader(k, u, readerAt);
    }
}
