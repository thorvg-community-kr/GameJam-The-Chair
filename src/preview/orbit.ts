import { orbitKeys } from './autopilot';
import { recordedScene, capture, stepGame, moveToward } from './recording';
import { parseState, createGame } from '../game/game';
import { STAGE_FIVE } from '../game/stages/orbit/data';
import { createEffects } from '../render/effects';
import {
    CREDIT_CUTS,
    CREDITS_CLOSE,
    CREDITS_END,
} from '../render/scene/orbit/credits';
import { COWORKER_BEATS } from '../render/scene/orbit/credits/coworkers';
import { ORBIT_ENDING } from '../render/scene/orbit/ending';

import type { PreviewScene } from './types';
import type { Input } from '../game/types';

export function orbitRoute(): PreviewScene {
    const game = createGame();
    game.startStage(5);
    const effects = createEffects();
    const frames = [capture(game, effects)];
    const markers = [{ at: 0, label: 'Stage 4 rear view' }];
    const { air, space, shadow } = STAGE_FIVE.heights;
    let previous = '';
    for (let i = 0; i < 9000; i++) {
        const state = game.getSnapshot();
        const orbit = state.orbit;
        if (!orbit) {
            break;
        }
        game.setInput(...orbitKeys(state));
        stepGame(game, effects);
        frames.push(capture(game, effects));
        const section =
            orbit.phase === 'parked'
                ? 'Ending'
                : orbit.z < air
                  ? '5-1 clouds'
                  : orbit.z < space
                    ? '5-2 atmosphere'
                    : orbit.z < shadow
                      ? '5-3 space'
                      : 'Earth shadow';
        if (section !== previous) {
            markers.push({ at: i / 60, label: section });
            previous = section;
        }
        if (
            orbit.phase === 'parked' &&
            i / 60 - (markers.at(-1)?.at ?? 0) > ORBIT_ENDING.end + 1
        ) {
            break;
        }
    }
    return recordedScene(
        'orbit-route',
        'Orbit · 5-1 to 5-3 and the ending',
        0,
        markers,
        frames,
    );
}

export function orbitEndingScene(aside = false): PreviewScene {
    const game = createGame();
    game.startStage(5);
    const parked = parseState(game.serialize());
    Object.assign(parked.orbit, {
        phase: 'parked',
        z: STAGE_FIVE.checkpoint.z,
        speed: 0,
        settled: 1,
        age: 76,
    });
    if (aside) {
        Object.assign(parked.p, {
            x: -STAGE_FIVE.bounds.x,
            y: STAGE_FIVE.bounds.y,
            vx: 0,
            vy: 0,
            a: 0,
        });
    }
    parked.checkpoint = 1;
    parked.time = 76;
    game.restore(JSON.stringify(parked));
    const effects = createEffects();
    const frames = [capture(game, effects)];
    const {
        release,
        focus,
        signal,
        disconnect,
        handsStop,
        wideFrom,
        spinFrom,
        spin,
        lightsOut,
        dark,
        end,
    } = ORBIT_ENDING;
    const markers = [
        { at: 0, label: 'Spray dies down' },
        { at: release, label: 'Extinguisher floats off' },
        { at: focus, label: 'Over his shoulder' },
        { at: signal, label: 'Signal dropping' },
        { at: disconnect, label: 'Network lost · disconnect sound' },
        { at: handsStop, label: 'Hands stop · nothing' },
        { at: wideFrom, label: 'Pulling back' },
        { at: spinFrom, label: 'Chair swivels, camera circles' },
        { at: spin, label: 'Laptop goes dark' },
        { at: lightsOut, label: 'Fading out' },
        { at: dark, label: 'THE END' },
    ];
    for (let i = 0; i < (end + 1) * 60; i++) {
        stepGame(game, effects);
        frames.push(capture(game, effects));
    }
    return aside
        ? recordedScene(
              'orbit-ending-aside',
              'Orbit · Ending after parking off to one side',
              0,
              markers,
              frames,
          )
        : recordedScene(
              'orbit-ending',
              'Orbit · Ending: network lost on screen, hands stop, the chair looks out, THE END',
              0,
              markers,
              frames,
          );
}

export function orbitSatelliteLightScene(): PreviewScene {
    const game = createGame();
    game.startStage(5);
    const effects = createEffects();
    const frames = [capture(game, effects)];
    const markers = [{ at: 0, label: 'Stage 5 start' }];
    const first = STAGE_FIVE.satelliteLight.beams[0];
    let previous = '';
    for (let i = 0; i < 2400; i++) {
        const state = game.getSnapshot();
        const orbit = state.orbit;
        if (!orbit || orbit.z > first.to + 200) {
            break;
        }
        game.setInput(...orbitKeys(state));
        stepGame(game, effects);
        frames.push(capture(game, effects));
        const stage =
            orbit.z < first.from
                ? 'clouds'
                : orbit.z < first.to
                  ? 'satellite light'
                  : 'past the beam';
        if (stage !== previous) {
            markers.push({ at: i / 60, label: stage });
            previous = stage;
        }
    }
    return recordedScene(
        'orbit-satellite-light',
        'Orbit · 5-1: the first beam, announced then dodged',
        0,
        markers,
        frames,
    );
}

export function orbitSatelliteLightLitScene(): PreviewScene {
    const game = createGame();
    game.startStage(5);
    const effects = createEffects();
    const frames = [capture(game, effects)];
    const markers = [{ at: 0, label: 'Stage 5 start' }];
    const first = STAGE_FIVE.satelliteLight.beams[0];
    let previous = '';
    for (let i = 0; i < 2400; i++) {
        const state = game.getSnapshot();
        const orbit = state.orbit;
        const p = state.player;
        if (!orbit || orbit.z > first.to) {
            break;
        }
        const target =
            orbit.aims[0].x +
            first.half.x +
            40 +
            90 * Math.cos(orbit.age * 0.9);
        const keys: Input[] = moveToward(p, target);
        game.setInput(...keys);
        stepGame(game, effects);
        frames.push(capture(game, effects));
        const stage =
            orbit.z < first.from - 300 ? 'approach' : 'in and out of the light';
        if (stage !== previous) {
            markers.push({ at: i / 60, label: stage });
            previous = stage;
        }
    }
    return recordedScene(
        'orbit-satellite-light-lit',
        'Orbit · The chair lights up near and inside a satellite light',
        0,
        markers,
        frames,
    );
}

const EPILOGUE_FROM = 36;
export function orbitEpilogueScene(): PreviewScene {
    const game = createGame();
    game.startStage(5);
    const parked = parseState(game.serialize());
    Object.assign(parked.orbit, {
        phase: 'parked',
        z: STAGE_FIVE.checkpoint.z,
        speed: 0,
        settled: 1 + EPILOGUE_FROM,
        age: 76 + EPILOGUE_FROM,
    });
    parked.checkpoint = 1;
    parked.time = 76 + EPILOGUE_FROM;
    game.restore(JSON.stringify(parked));
    const effects = createEffects();
    const frames = [capture(game, effects)];
    const E = ORBIT_ENDING;
    const at = (t: number) => t - EPILOGUE_FROM;
    const markers = [
        { at: 0, label: 'Black, just before THE END' },
        { at: at(E.dark), label: '0 · THE END, then the stars return' },
        { at: at(E.tap), label: '1 · Tap: side on, the backrest nudges him' },
        { at: at(E.look), label: '2 · Look back over the shoulder' },
        { at: at(E.shake), label: '3 · Shake: head snaps forward' },
        { at: at(E.strain), label: '4a · Strain: under the seat' },
        { at: at(E.drop), label: '4b · Drop: tips and flings him' },
        { at: at(E.drift), label: '4c · Drift: wide two-shot, boing' },
        {
            at: at(E.bewildered),
            label: '5 · Bewildered: looks back at the chair',
        },
        { at: at(E.stare), label: '6a · Stare: over the backrest' },
        { at: at(E.stare + 0.8), label: '6b · Stare: over his head' },
        { at: at(E.stare + 1.84), label: '6a · again (longer)' },
        { at: at(E.stare + 3.19), label: '6b · again, longest hold' },
        {
            at: at(E.ultraWide),
            label: '7 · Ultra-wide: two dots above the earth',
        },
    ];
    for (let i = 0; i < (E.hold - EPILOGUE_FROM + 1.5) * 60; i++) {
        stepGame(game, effects);
        frames.push(capture(game, effects));
    }
    return recordedScene(
        'orbit-ending-epilogue',
        'Orbit · Epilogue: the chair taps, shakes him off, and they stare',
        0,
        markers,
        frames,
    );
}

const CREDITS_FROM = ORBIT_ENDING.ultraWide - 1;
const COWORKER_MARKERS: Array<[keyof typeof COWORKER_BEATS, string]> = [
    ['idle', '② Idle: tap your card to clock out'],
    ['office', '② Wave 1: office'],
    ['lampOff', '② Wave 1 home: a lamp clicks off'],
    ['building', '② Wave 2: building and rooftop'],
    ['sky', '② Wave 3: sky and orbit'],
    ['bye', '② Good work today'],
    ['reader', '② The reader taps itself out'],
    ['home', '② The 14th light on Earth'],
    ['bow', '② Empty: the chair bows'],
];
const CREDIT_MARKERS: Array<
    [Exclude<keyof typeof CREDIT_CUTS, 'end'>, string]
> = [
    ['badges', '① Badges: stamps, overtime overflow'],
    ['shock', '① Close-up: the chair jumps back, then sighs'],
    ['pat', '① The chair pats the badge'],
    ['coworkers', '② Coworkers tap out (sound credits)'],
    ['playlist', '③ Office radio: the chair dances'],
    ['fonts', '④ Closing time (fonts)'],
    ['thanks', '⑤ ThorVG · Special thanks'],
    ['clockout', '⑥ Clock out: bang, Off work 18:00'],
];
/**
 * The ultra-wide cut, the credits roll and the return to the title. Like the
 * game page, it closes the credits when the roll is over, or skips early.
 */
export function orbitCreditsScene(skip = false): PreviewScene {
    const game = createGame();
    game.startStage(5);
    const parked = parseState(game.serialize());
    Object.assign(parked.orbit, {
        phase: 'parked',
        z: STAGE_FIVE.checkpoint.z,
        speed: 0,
        settled: 1 + CREDITS_FROM,
        age: 76 + CREDITS_FROM,
    });
    parked.checkpoint = 1;
    parked.time = 76 + CREDITS_FROM;
    game.restore(JSON.stringify(parked));
    const effects = createEffects();
    const frames = [capture(game, effects)];
    const E = ORBIT_ENDING;
    const fade = E.toTitle - E.closing;
    const closeAt = skip ? E.credits + 3 : CREDITS_CLOSE;
    const at = (t: number) => t - CREDITS_FROM;
    const markers = [
        { at: 0, label: '6b · Last stare' },
        { at: at(E.ultraWide), label: 'Ultra-wide: two dots above the earth' },
        { at: at(E.credits), label: 'Credits start · Skip button shows' },
        ...(skip
            ? [{ at: at(closeAt), label: 'Skip pressed · short fade' }]
            : [
                  ...CREDIT_MARKERS.map(([cut, label]) => ({
                      at: at(E.credits + CREDIT_CUTS[cut]),
                      label,
                  })),
                  ...COWORKER_MARKERS.map(([beat, label]) => ({
                      at: at(E.credits + COWORKER_BEATS[beat]),
                      label,
                  })),
                  { at: at(CREDITS_END), label: 'Credits end · fade to black' },
              ]),
        { at: at(closeAt + fade), label: 'Title' },
    ].sort((a, b) => a.at - b.at);
    let closed = false;
    for (let i = 0; i < (closeAt + fade + 1 - CREDITS_FROM) * 60; i++) {
        if (!closed && CREDITS_FROM + i / 60 >= closeAt) {
            game.closeCredits();
            closed = true;
        }
        stepGame(game, effects);
        frames.push(capture(game, effects));
    }
    return recordedScene(
        skip ? 'orbit-ending-credits-skip' : 'orbit-ending-credits',
        skip
            ? 'Orbit · Credits skipped: short fade to the title'
            : 'Orbit · Clock-out credits: six cuts and back to the title',
        0,
        markers,
        frames,
    );
}
