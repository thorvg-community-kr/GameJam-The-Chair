import { BADGE_BEATS, CHAIR_BEATS } from '../render/scene/orbit/credits/badges';
import { CLOCKOUT_BEATS } from '../render/scene/orbit/credits/clockout';
import {
    COWORKER_LAMPS_OFF,
    COWORKER_SOUNDS,
    COWORKER_TAPS,
} from '../render/scene/orbit/credits/coworkers';
import { FONT_BEATS } from '../render/scene/orbit/credits/fonts';
import { creditAt } from '../render/scene/orbit/credits/timeline';
import { orbitEnding } from '../render/scene/orbit/ending';

import type { SceneAudio, SoundCue } from './audio-types';
import type { GameSnapshot } from '../game/game';

type Cue = { at: number; cue: Omit<SoundCue, 'key'> };

/** Every credits sound at its second of the credits; samples are the game's own. */
const CUES: Cue[] = [
    ...BADGE_BEATS.roles.map((at) => ({
        at,
        cue: { name: 'thud' as const, gain: 0.45, rate: 1.5 },
    })),
    // One tak per overtime count, each a little harder and higher.
    ...BADGE_BEATS.counter.map((at, i) => ({
        at,
        cue: {
            name: 'thud' as const,
            gain: 0.5 + 0.12 * i,
            rate: 1.6 + 0.12 * i,
        },
    })),
    // The work log prints with a short, quiet copier buzz per line.
    ...BADGE_BEATS.log.map((at) => ({
        at: at + 0.02,
        cue: { name: 'copier' as const, gain: 0.18, rate: 1.8 },
    })),
    // Silence, then the one big stamp.
    { at: BADGE_BEATS.chair, cue: { name: 'thud', gain: 1, rate: 0.9 } },
    { at: CHAIR_BEATS.shock, cue: { name: 'squeak', gain: 0.9, rate: 1.3 } },
    { at: CHAIR_BEATS.roll, cue: { name: 'squeak', gain: 0.5, rate: 1 } },
    ...CHAIR_BEATS.pats.map((at) => ({
        at,
        cue: { name: 'uiTap' as const, gain: 0.8, rate: 0.8 },
    })),
    // Each tap: a soft beep, then the source's own sound, kept low so they overlap kindly.
    ...COWORKER_TAPS.flatMap(({ at, object }) => [
        { at, cue: { name: 'attendance' as const, gain: 0.4, rate: 1 } },
        {
            at: at + 0.12,
            cue: { name: COWORKER_SOUNDS[object], gain: 0.42, rate: 1.15 },
        },
    ]),
    // Each wave done, a lobby lamp clicks off, quietly.
    ...COWORKER_LAMPS_OFF.map((at) => ({
        at,
        cue: { name: 'click' as const, gain: 0.22, rate: 1.2 },
    })),
    ...FONT_BEATS.lightsOff.map((at) => ({
        at,
        cue: { name: 'click' as const, gain: 0.3, rate: 1.4 },
    })),
    { at: FONT_BEATS.flip, cue: { name: 'paper', gain: 0.6, rate: 1.2 } },
    { at: FONT_BEATS.bubble, cue: { name: 'uiConfirm', gain: 0.6, rate: 1 } },
    { at: CLOCKOUT_BEATS.back, cue: { name: 'squeak', gain: 0.8, rate: 1.1 } },
    { at: CLOCKOUT_BEATS.hit, cue: { name: 'bonk', gain: 1, rate: 0.8 } },
    { at: CLOCKOUT_BEATS.stamp, cue: { name: 'thud', gain: 0.8, rate: 1.3 } },
];
export const CREDITS_SFX: readonly Cue[] = CUES.map(({ at, cue }) => ({
    at: creditAt(at),
    cue,
}));

/** Ending seconds while the gas lift lets out its sigh. */
const SIGH = CHAIR_BEATS.sigh.map(creditAt);

/** Credits sounds keyed to ending time, so a replay and the preview sound the same. */
export function creditsAudio(
    prev: GameSnapshot | null,
    next: GameSnapshot,
    audio: SceneAudio,
): void {
    if (
        prev?.orbit?.phase !== 'parked' ||
        next.stage !== 5 ||
        next.orbit?.phase !== 'parked' ||
        next.mode !== 'play'
    ) {
        return;
    }
    const before = orbitEnding(prev.orbit).t;
    const after = orbitEnding(next.orbit).t;
    if (after - before > 1) {
        // A skip jumps to the closing fade; nothing on the way sounds.
        return;
    }
    CREDITS_SFX.forEach(({ at, cue }, i) => {
        if (before < at && after >= at) {
            audio.shots.push({ ...cue, key: `credits-${i}` });
        }
    });
    if (after >= SIGH[0] && after < SIGH[1]) {
        audio.loops.push({
            id: 'credits-sigh',
            name: 'gasLoop',
            gain: 0.45,
            rate: 0.8,
        });
    }
}
