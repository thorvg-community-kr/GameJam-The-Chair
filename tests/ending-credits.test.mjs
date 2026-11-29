import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

import { installInputEnvironment } from './support/input.mjs';
import { loadSource } from './support/load.mjs';

const {
    ORBIT_ENDING,
    STAGE_FIVE,
    CREDITS,
    COWORKER_TAPS,
    CREDIT_CUTS,
    CREDITS_END,
    CREDITS_CLOSE,
    creditAt,
    creditCut,
    drawCredits,
    riderPose,
    danceRock,
    POWERED_BY,
    BADGE_BEATS,
    CREDITS_SFX,
    creditsAudio,
    creditsSkippable,
    creditsFinished,
    epilogueBeat,
    stageEpilogue,
    createGame,
    viewState,
    parseCommand,
    createRecorder,
    REPLAY_DEFAULTS,
    buildTimeline,
    replayCommands,
    drawOrbit,
    createRenderCtx,
    registerLottie,
    previewScenes,
    bindInput,
    translate,
} = await loadSource(`
    export { ORBIT_ENDING } from './src/render/scene/orbit/ending-timeline';
    export { STAGE_FIVE } from './src/game/stages/orbit/data';
    export { CREDITS } from './src/render/scene/orbit/credits-data';
    export { COWORKER_TAPS } from './src/render/scene/orbit/credits/coworkers';
    export {
        CREDIT_CUTS,
        CREDITS_END,
        CREDITS_CLOSE,
        creditAt,
        creditCut,
        drawCredits,
    } from './src/render/scene/orbit/credits';
    export { riderPose } from './src/render/scene/orbit/credits/figures';
    export { danceRock } from './src/render/scene/orbit/credits/playlist';
    export { POWERED_BY } from './src/render/scene/orbit/credits/thanks';
    export { BADGE_BEATS } from './src/render/scene/orbit/credits/badges';
    export { CREDITS_SFX, creditsAudio } from './src/presentation/credits-audio';
    export { creditsSkippable, creditsFinished } from './src/presentation/credits';
    export { epilogueBeat } from './src/render/scene/orbit/epilogue-beats';
    export { stageEpilogue } from './src/render/scene/orbit/epilogue-staging';
    export { createGame, viewState, replayCommands } from './src/game/game';
    export { parseCommand } from './src/game/commands';
    export { createRecorder, REPLAY_DEFAULTS, buildTimeline } from './src/game/replay';
    export { drawOrbit } from './src/render/scene/orbit';
    export { createRenderCtx } from './tests/support/render-context';
    export { registerLottie } from './src/render/lottie';
    export { previewScenes } from './src/preview-scenes';
    export { bindInput } from './src/ui/input';
    export { translate } from './src/i18n';
`);

const E = ORBIT_ENDING;
const C = STAGE_FIVE.credits;
const CUTS = [
    'badges',
    'shock',
    'pat',
    'coworkers',
    'playlist',
    'fonts',
    'thanks',
    'clockout',
];

/** A stage-five game parked at the door, `t` seconds into the ending. */
function parkedAt(t, options = {}) {
    const game = createGame({ seed: 55, ...options });
    game.startStage(5);
    const state = JSON.parse(game.serialize());
    Object.assign(state.orbit, {
        phase: 'parked',
        z: STAGE_FIVE.checkpoint.z,
        speed: 0,
        settled: 1 + t,
    });
    state.checkpoint = STAGE_FIVE.restarts.length + 1;
    game.restore(JSON.stringify(state));
    game.drainEvents();
    return game;
}
const endingOf = (game) => game.getSnapshot().orbit.settled - 1;

function context(t, { W = 1000, H = 510, locale = 'en' } = {}) {
    const state = JSON.parse(parkedAt(0).serialize());
    state.orbit.settled = 1 + t;
    const ctx = createRenderCtx({});
    Object.assign(ctx, { state: viewState(state), t: 80 + t, W, H, locale });
    return ctx;
}
function frame(t, options) {
    const ctx = context(t, options);
    drawOrbit(ctx);
    const layer = (key) =>
        ctx.commands.filter((command) => command.layer?.key === key);
    return { ctx, layer, commands: ctx.commands };
}

/** Only the credits, drawn alone into a fresh frame. */
function credits(t, options) {
    const ctx = context(t, options);
    ctx.commands = [];
    drawCredits(ctx, t);
    return ctx;
}
const texts = (ctx) =>
    ctx.commands
        .filter((command) => command.kind === 'text')
        .map((command) => command.text.content);

test('the timeline cuts wide after the last stare, then six clock-out cuts over 48 seconds', () => {
    assert.equal(E.ultraWide, E.hold, 'the wide cut follows the last stare');
    assert.equal(E.credits, E.ultraWide + 3, 'three still seconds first');
    assert.equal(CREDIT_CUTS.end, 48);
    assert.equal(CREDITS_END, E.credits + 48);
    assert.equal(CREDITS_CLOSE, CREDITS_END, 'closes as the last cut ends');
    assert.ok(E.closing > CREDITS_CLOSE + 60, 'closing is past the credits');
    assert.ok(E.toTitle > E.closing && E.toTitle - E.closing <= 1);
    assert.equal(epilogueBeat(E.ultraWide - 0.01).cut, 'stare-rider');
    assert.equal(epilogueBeat(E.ultraWide).cut, 'wide');
    assert.equal(epilogueBeat(E.closing + 0.5).cut, 'wide');
    assert.equal(creditCut(E.credits - 0.01), null);
    const starts = CUTS.map((cut) => CREDIT_CUTS[cut]);
    assert.deepEqual(starts, [0, 4.8, 8, 10, 23, 31, 37, 43]);
    CUTS.forEach((cut, i) => {
        const begun = creditCut(creditAt(starts[i]) + 1e-9);
        assert.equal(begun.cut, cut);
        assert.ok(begun.u < 1e-6);
        const next = starts[i + 1] ?? CREDIT_CUTS.end;
        assert.equal(creditCut(creditAt(next - 0.01)).cut, cut);
    });
    assert.deepEqual(
        creditCut(E.closing + 0.5),
        { cut: 'clockout', u: 5 },
        'the last frame holds through the closing fade',
    );
});

test('the two specks bob out of step in the still second before the credits', () => {
    const at = (u) => stageEpilogue({ cut: 'wide', u, t: u + 10, shot: 0 });
    const chairY = (u) => at(u).figures[0].chair([0, 0, 0])[1];
    const riderY = (u) => at(u).figures[1].rider([0, 0, 0])[1];
    const samples = Array.from({ length: 40 }, (_, i) => i * 0.1);
    const chairPeak = samples.reduce((a, u) => (chairY(u) > chairY(a) ? u : a));
    const riderPeak = samples.reduce((a, u) => (riderY(u) > riderY(a) ? u : a));
    assert.ok(Math.abs(chairPeak - riderPeak) > 0.5, 'never in step');
});

test('the credits data names the team, the music, every sound source, the fonts and ThorVG', () => {
    assert.deepEqual(
        CREDITS.people.map((person) => person.name),
        ['leedonggyu1848', 'juyonLee00'],
    );
    for (const person of CREDITS.people) {
        assert.deepEqual(person.roles, [
            'credits.role.design',
            'credits.role.code',
            'credits.role.art',
            'credits.role.sound',
        ]);
    }
    assert.deepEqual(
        CREDITS.music.map((track) => [track.stage, track.title, track.author]),
        [
            ['TITLE', 'Cyberpunk Beauty', 'Tarush Singhal'],
            ['1-2', 'Two Left Socks', 'congusbongus'],
            ['3', 'Sunset Walk', 'KiluaBoy'],
            ['4', 'Once Upon a Time', 'TAD'],
            ['5', 'Synthwave House Loop', 'Fupi'],
            ['END', 'Up in the Sky', 'Memoraphile'],
            ['CREDITS', 'Two Left Socks', 'congusbongus'],
        ],
    );
    assert.ok(
        CREDITS.music.every(
            (track) =>
                track.licence === 'CC0' && track.source === 'OpenGameArt',
        ),
    );
    assert.equal(CREDITS.sounds.length, 14);
    assert.ok(CREDITS.sounds.every((sound) => sound.licence === 'CC0'));
    assert.ok(
        CREDITS.sounds.every(
            (sound) => sound.object && sound.author && sound.site && sound.wave,
        ),
    );
    const waves = CREDITS.sounds.map((sound) => sound.wave);
    const order = ['office', 'building', 'sky', 'reader'];
    assert.deepEqual(
        waves,
        [...waves].sort((a, b) => order.indexOf(a) - order.indexOf(b)),
        'in game order, wave by wave',
    );
    assert.equal(CREDITS.sounds.at(-1).object, 'credits.sfx.access');
    assert.deepEqual(
        CREDITS.fonts.map((font) => font.name),
        ['Black Han Sans', 'Do Hyeon', 'Jua'],
    );
    assert.equal(CREDITS.fontLicence, 'SIL OFL 1.1');
    assert.deepEqual(CREDITS.thanks, ['ThorVG Community']);
});

test('every cut is a pure function of ending time and shows its credits in both languages', () => {
    const at = (cut, u = 2) => creditAt(CREDIT_CUTS[cut] + u);
    for (const cut of CUTS) {
        const t = at(cut, cut === 'shock' || cut === 'pat' ? 1 : 3.5);
        assert.deepEqual(
            credits(t).commands,
            credits(t).commands,
            `${cut}: same time, same frame`,
        );
        assert.ok(credits(t).commands.length > 5, `${cut} draws`);
    }
    for (const locale of ['en', 'ko']) {
        const shown = (t) => texts(credits(t, { locale })).join('\n');
        const badges = shown(at('badges', 4.4));
        for (const person of CREDITS.people) {
            assert.ok(badges.includes(person.name));
            for (const role of person.roles) {
                assert.ok(badges.includes(translate(role, locale)), role);
            }
        }
        assert.ok(badges.includes(translate('credits.role.overtime', locale)));
        for (const [i, tap] of COWORKER_TAPS.entries()) {
            const sound = CREDITS.sounds[i];
            const reader = shown(creditAt(tap.at + 0.1));
            assert.ok(reader.includes(sound.author), sound.author);
            assert.ok(reader.includes(translate(sound.object, locale)));
        }
        const exit = shown(at('coworkers', 1.5));
        assert.ok(exit.includes(translate('credits.allCc0', locale)));
        const playlist = shown(at('playlist', 3));
        for (const track of CREDITS.music) {
            assert.ok(playlist.includes(track.title), track.title);
            if (track.author) {
                assert.ok(playlist.includes(track.author), track.author);
            }
        }
        const fonts = shown(at('fonts', 1));
        for (const font of CREDITS.fonts) {
            assert.ok(fonts.includes(font.name), font.name);
        }
        assert.ok(fonts.includes('SIL OFL 1.1'));
        assert.ok(
            shown(at('fonts', 5)).includes(
                translate('credits.offWork', locale),
            ),
        );
        const thanks = shown(at('thanks', 4));
        assert.ok(thanks.includes(translate('credits.drawnBy', locale)));
        assert.ok(thanks.includes('ThorVG Community'));
        assert.ok(
            shown(at('clockout', 4.5)).includes(
                translate('credits.thanks', locale),
            ),
        );
    }
    assert.deepEqual(credits(E.credits - 0.1).commands, []);
});

/** Seconds into the credits when nothing is walking in or swinging past an edge. */
const SETTLED = [
    1,
    2.5,
    3.2,
    3.5,
    4.4,
    4.7,
    5,
    7,
    9.5,
    ...COWORKER_TAPS.map((tap) => tap.at + 0.1),
    22.5,
    24,
    27,
    30.5,
    32,
    34.5,
    36.9,
    38,
    40.5,
    42.5,
    44,
    45.5,
    47.9,
];
test('every credit line stays on screen on phones in English and Korean', () => {
    const screens = [
        [390, 199],
        [568, 290],
        [844, 430],
        [1000, 510],
        [1280, 720],
    ];
    const cases = screens.flatMap(([W, H]) =>
        ['en', 'ko'].flatMap((locale) =>
            SETTLED.map((c) => ({ W, H, locale, c })),
        ),
    );
    let checked = 0;
    for (const { W, H, locale, c } of cases) {
        const ctx = credits(creditAt(c), { W, H, locale });
        // Lines centred off screen are swinging in, walking in or hopping away.
        const lines = ctx.commands
            .filter((command) => command.kind === 'text')
            .map((command) => command.text)
            .filter((text) => text.y >= 0 && text.y <= H)
            .filter((text) => text.x >= 0 && text.x <= W);
        for (const text of lines) {
            const half =
                (ctx.measureText(text.content, 1, text.font) * text.size) / 2;
            assert.ok(
                text.x - half >= -0.5 && text.x + half <= W + 0.5,
                `${text.content} fits ${W}x${H} ${locale} at ${c}`,
            );
            checked++;
        }
    }
    assert.ok(checked > 500, 'lines were checked');
});

test('overtime counts up in its own box and the work log prints in order, then one stamp after a pause', () => {
    const at = (u) => creditAt(CREDIT_CUTS.badges + u);
    const shown = (u) => texts(credits(at(u))).join('\n');
    const { counter, log, chair } = BADGE_BEATS;
    assert.deepEqual(
        counter,
        [...counter].sort((a, b) => a - b),
    );
    const gaps = counter.slice(1).map((t, i) => t - counter[i]);
    assert.ok(
        gaps.every((gap, i) => i === 0 || gap < gaps[i - 1]),
        'the counter quickens',
    );
    assert.ok(shown(counter[3] + 0.05).includes('99+'));
    assert.ok(!shown(counter[2] + 0.05).includes('99+'));
    const times = ['18:00', '21:00', '23:00', '02:00', '05:00'];
    const logged = (u) =>
        times.filter((time) => shown(u).replace(/\n/g, '').includes(time))
            .length;
    assert.ok(logged(log[2] + 0.01) < logged(log[4] + 0.01), 'line by line');
    const lastBeat = Math.max(...counter, ...log);
    assert.ok(chair - lastBeat >= 0.45, 'a pause before the punchline');
    assert.ok(chair < CREDIT_CUTS.shock - 0.5, 'and it lands before the cut');
    for (const locale of ['en', 'ko']) {
        const text = texts(credits(at(4.6), { locale })).join('');
        assert.ok(
            text.includes(
                translate('credits.badge.nextDay', locale).replace(/ /g, ''),
            ),
        );
    }
    const stamp = (u) =>
        credits(at(u)).commands.filter(
            (command) => command.layer?.key === 'credits-chair-stamp-0',
        );
    assert.equal(stamp(chair - 0.25).length, 0);
    assert.ok(stamp(chair + 0.3).length > 0);
});

/** The reader screen's lines at `t`: object, author and site. */
const readerLines = (t, options) =>
    credits(t, options)
        .commands.filter(
            (command) =>
                command.kind === 'text' &&
                command.layer?.key === 'credits-reader-screen',
        )
        .map((command) => command.text);

test('every source taps the reader once, in game order, and the reader clocks itself out last', () => {
    assert.equal(COWORKER_TAPS.length, 14);
    assert.deepEqual(
        COWORKER_TAPS.map((tap) => tap.object),
        CREDITS.sounds.map((sound) => sound.object),
    );
    assert.equal(COWORKER_TAPS.at(-1).object, 'credits.sfx.access');
    const gaps = COWORKER_TAPS.slice(1, -1).map(
        (tap, i) => tap.at - COWORKER_TAPS[i].at,
    );
    assert.ok(
        gaps.every((gap) => Math.abs(gap - 0.75) < 1e-9),
        'rush hour',
    );
    const from = CREDIT_CUTS.coworkers;
    const shown = [];
    for (let c = from; c < CREDIT_CUTS.playlist; c += 0.05) {
        const [name] = readerLines(creditAt(c));
        if (name && name.content !== shown.at(-1)) {
            shown.push(name.content);
        }
    }
    assert.deepEqual(
        shown,
        CREDITS.sounds.map((sound) => translate(sound.object, 'en')),
        'each once, in order',
    );
    assert.deepEqual(
        readerLines(creditAt(from + 12.5)),
        [],
        'the reader has gone before the bow',
    );
});

test('the longest credit fits the reader screen on phones and desktops', () => {
    const fail = CREDITS.sounds.findIndex(
        (sound) => sound.author === 'Mildly Useless',
    );
    for (const [W, H] of [
        [390, 199],
        [1000, 510],
    ]) {
        for (const locale of ['en', 'ko']) {
            for (const tap of COWORKER_TAPS) {
                const ctx = credits(creditAt(tap.at + 0.1), { W, H, locale });
                const lines = ctx.commands.filter(
                    (command) => command.layer?.key === 'credits-reader-screen',
                );
                const clip = lines[0].layer.clip.points.map(([x]) => x);
                const [left, right] = [Math.min(...clip), Math.max(...clip)];
                for (const { text } of lines.filter((c) => c.kind === 'text')) {
                    const half =
                        (ctx.measureText(text.content, 1, text.font) *
                            text.size) /
                        2;
                    assert.ok(
                        text.x - half >= left && text.x + half <= right,
                        `${text.content} fits the screen at ${W} ${locale}`,
                    );
                }
            }
            const author = readerLines(creditAt(COWORKER_TAPS[fail].at + 0.1), {
                W,
                H,
                locale,
            }).find((text) => text.content === 'Mildly Useless');
            assert.ok(author, 'Mildly Useless is on the screen');
        }
    }
});

test('the playlist lists every stage, the unknown ending theme, then the credits reprise as now playing', () => {
    for (const [W, H] of [
        [390, 199],
        [1000, 510],
    ]) {
        for (const locale of ['en', 'ko']) {
            const ctx = credits(creditAt(CREDIT_CUTS.playlist + 4), {
                W,
                H,
                locale,
            });
            const lines = ctx.commands
                .filter((command) => command.kind === 'text')
                .map((command) => command.text);
            const chips = ['TITLE', '1-2', '3', '4', '5', 'END'].concat(
                translate('credits.chip', locale),
            );
            const rows = chips.map(
                (chip) => lines.find((text) => text.content === chip)?.y,
            );
            assert.ok(
                rows.every((y) => y !== undefined),
                `${W} ${locale}`,
            );
            assert.ok(
                rows.every((y, i) => i === 0 || y > rows[i - 1]),
                'in order, one under another',
            );
            const reprise = `Two Left Socks (${translate('credits.reprise', locale)})`;
            const playing = lines.find((text) => text.content === reprise);
            assert.ok(playing, 'the credits row');
            assert.ok(Math.abs(playing.y - rows.at(-1)) < 1, 'is last');
            assert.ok(lines.some((text) => text.content === 'Up in the Sky'));
            const bar = ctx.commands.find(
                (command) =>
                    command.kind === 'path' &&
                    command.points.every(([, y]) => y > rows.at(-1)),
            );
            assert.ok(bar, 'the progress bar sits below the last row');
        }
    }
});

test('the person stays deadpan: drawn only through a placement-only pose', () => {
    const pose = riderPose((p) => p);
    assert.deepEqual(Object.keys(pose).sort(), ['parts', 'rider']);
    const dir = 'src/render/scene/orbit/credits';
    for (const file of readdirSync(dir)) {
        const source = readFileSync(`${dir}/${file}`, 'utf8');
        if (file !== 'figures.ts') {
            assert.ok(
                !/parts: 'rider'|parts: 'all'|headYaw/.test(source),
                `${file} draws the person only through riderPose`,
            );
        }
    }
});

test('the chair dances side to side on the beat and never spins', () => {
    const samples = Array.from({ length: 81 }, (_, i) => i * 0.1);
    const rocks = samples.map((u) => danceRock(u).rock);
    assert.ok(Math.max(...rocks) > 0.2 && Math.min(...rocks) < -0.2);
    assert.ok(rocks.every((a) => Math.abs(a) <= (14 * Math.PI) / 180 + 1e-9));
    assert.ok(samples.every((u) => danceRock(u).bounce >= 0));
});

test('cuts use ThorVG clips, masks, blends and gradients for their gags', () => {
    const layers = (t) =>
        credits(t)
            .commands.map((command) => command.layer)
            .filter(Boolean);
    const scan = layers(creditAt(0.7));
    assert.ok(
        scan.some((layer) => layer.blend === 'add'),
        'the scan beam',
    );
    assert.ok(
        scan.some((layer) => layer.clip),
        'the scan line is clipped to the badge',
    );
    assert.ok(
        layers(creditAt(2)).some((layer) => layer.blend === 'multiply'),
        'stamp ink',
    );
    const sign = layers(creditAt(CREDIT_CUTS.fonts + 1)).find(
        (layer) => layer.key === 'credits-sign-lit',
    );
    assert.ok(sign?.clip && sign.holdsText, 'the lit sign is clipped');
    const width = (u) => {
        const lit = credits(creditAt(CREDIT_CUTS.fonts + u)).commands.find(
            (command) => command.layer?.key === 'credits-sign-lit',
        );
        if (!lit) {
            return 0;
        }
        const xs = lit.layer.clip.points.map(([x]) => x);
        return Math.max(...xs) - Math.min(...xs);
    };
    assert.ok(width(2.5) < width(1), 'the lights go out from the right');
    assert.equal(width(5.5), 0, 'until the sign is dark');
    assert.ok(
        layers(creditAt(CREDIT_CUTS.playlist + 0.4)).some(
            (layer) => layer.blend === 'screen',
        ),
        'the laptop light',
    );
});

test('cut five reuses the splash Lottie logo, drawing itself and then holding', () => {
    const at = (u) => creditAt(CREDIT_CUTS.thanks + u);
    assert.ok(texts(credits(at(1))).includes(POWERED_BY), 'text until loaded');
    registerLottie('thorvg-logo', '{}');
    const logo = (u) =>
        credits(at(u)).commands.find((command) => command.kind === 'lottie');
    assert.equal(logo(1).lottie.asset, 'thorvg-logo');
    assert.equal(logo(1).layer.blend, 'screen');
    assert.ok(logo(1).lottie.time > logo(0.5).lottie.time);
    assert.equal(logo(5).lottie.time, logo(4).lottie.time, 'holds the logo');
});

test('credits sounds fire once at their beat from the game samples, and a skip stays silent', () => {
    const shots = (from, to) => {
        const audio = { shots: [], loops: [] };
        creditsAudio(
            parkedAt(from).getSnapshot(),
            parkedAt(to).getSnapshot(),
            audio,
        );
        return audio;
    };
    const first = creditAt(BADGE_BEATS.roles[0]);
    assert.equal(shots(first - 0.01, first + 0.005).shots.length, 1);
    assert.equal(shots(first + 0.005, first + 0.01).shots.length, 0);
    const names = new Set(CREDITS_SFX.map(({ cue }) => cue.name));
    for (const name of [
        'thud',
        'squeak',
        'attendance',
        'copier',
        'splash',
        'paper',
        'bonk',
    ]) {
        assert.ok(names.has(name), name);
    }
    assert.ok(
        CREDITS_SFX.every(({ at }) => at >= E.credits && at < CREDITS_END),
    );
    const sigh = creditAt(CREDIT_CUTS.shock + 2.2);
    assert.equal(shots(sigh, sigh + 0.01).loops[0].name, 'gasLoop');
    assert.deepEqual(shots(E.credits + 3, C.closing), { shots: [], loops: [] });
});

test('closing fades the whole frame to black over the last cut before the title', () => {
    const black = (t) => {
        const [card] = frame(t).layer('orbit-ending-black');
        return card ? parseInt(card.fill.slice(7, 9), 16) / 255 : 0;
    };
    assert.equal(black(CREDITS_CLOSE - 0.1), 0, 'the last cut holds');
    assert.equal(black(E.closing), 0);
    assert.ok(black((E.closing + E.toTitle) / 2) > 0.2);
    assert.ok(black(E.toTitle - 0.001) > 0.95);
    assert.ok(
        texts(frame(E.closing + 0.2).ctx).includes(
            translate('credits.thanks', 'en'),
        ),
        'the thanks fades out with the frame',
    );
});

test('closing the credits only works once they roll, and jumps to the closing fade', () => {
    assert.deepEqual(parseCommand({ type: 'closeCredits' }), {
        type: 'closeCredits',
    });
    const early = parkedAt(E.credits - 0.5);
    early.closeCredits();
    assert.ok(Math.abs(endingOf(early) - (E.credits - 0.5)) < 1e-9);
    assert.equal(creditsSkippable(early.getSnapshot()), false);
    const rolling = parkedAt(E.credits + 3);
    assert.equal(creditsSkippable(rolling.getSnapshot()), true);
    assert.equal(creditsFinished(rolling.getSnapshot()), false);
    rolling.closeCredits();
    assert.equal(endingOf(rolling), C.closing);
    assert.equal(creditsSkippable(rolling.getSnapshot()), false);
    rolling.closeCredits();
    assert.equal(endingOf(rolling), C.closing, 'a second close does nothing');
    const paused = parkedAt(E.credits + 3);
    paused.pause();
    paused.closeCredits();
    assert.ok(endingOf(paused) < C.closing, 'ignored while paused');
    assert.equal(creditsFinished(parkedAt(CREDITS_CLOSE).getSnapshot()), true);
    assert.equal(
        creditsFinished(parkedAt(CREDITS_CLOSE - 0.1).getSnapshot()),
        false,
    );
});

test('after the closing fade the game is back on the title, keeping progress like a restart', () => {
    const game = parkedAt(C.closing + C.fade - 0.05, {
        progress: { deaths: 7, completedStage: 4 },
    });
    let reset = 0;
    for (let i = 0; i < 12; i++) {
        game.step();
        reset += game
            .drainEvents()
            .filter((event) => event.type === 'reset').length;
    }
    const after = game.getSnapshot();
    assert.equal(after.mode, 'intro');
    assert.equal(after.stage, 1);
    assert.equal(after.deaths, 7);
    assert.equal(after.completedStage, 4);
    assert.equal(reset, 1, 'a new attempt starts like any restart');
});

test('replays reproduce the credits roll and a skip back to the title', () => {
    const recorder = createRecorder(() => REPLAY_DEFAULTS, 55);
    const game = parkedAt(E.credits - 1, {
        onAttemptStart: recorder.onAttemptStart,
        onCommand: recorder.onCommand,
        onStep: recorder.onStep,
    });
    // Restoring does not start an attempt; record from the parked state.
    recorder.onAttemptStart(game.serialize());
    const start = JSON.parse(game.serialize());
    const log = [];
    for (let i = 0; i < 120 * 4; i++) {
        if (i === 120 * 3) {
            log.push([
                JSON.parse(game.serialize()).tick,
                { type: 'closeCredits' },
            ]);
            game.closeCredits();
        }
        game.step();
    }
    const live = JSON.parse(game.serialize());
    assert.equal(live.mode, 'intro', 'skipped to the title');
    const replayed = replayCommands(start, log, live.tick);
    assert.deepEqual(replayed.state, live);
    const file = recorder.latest(1);
    assert.ok(
        file.commands.some(([, command]) => command.type === 'closeCredits'),
    );
    assert.equal(buildTimeline(file).divergedAt, null);
});

test('the skip button shows from the first credit, not during the epilogue, and Esc skips too', (t) => {
    const env = installInputEnvironment(t);
    const skip = Object.assign(new EventTarget(), { hidden: true });
    const root = {
        isConnected: true,
        querySelector: (selector) =>
            selector === '[data-skip-credits]' ? skip : null,
        querySelectorAll: () => [],
    };
    assert.equal(creditsSkippable(parkedAt(E.stare + 1).getSnapshot()), false);
    assert.equal(
        creditsSkippable(parkedAt(E.ultraWide + 0.5).getSnapshot()),
        false,
        'not during the still second either',
    );
    const game = parkedAt(E.credits + 2);
    const unbind = bindInput(root, game);
    try {
        skip.dispatchEvent(new Event('click'));
        assert.equal(endingOf(game), C.closing, 'the button skips');
    } finally {
        unbind();
    }
    const keyed = parkedAt(E.credits + 2);
    const unbindKeyed = bindInput(root, keyed);
    try {
        env.key('keydown', 'Escape');
        assert.equal(endingOf(keyed), C.closing, 'Esc skips');
        assert.equal(keyed.status().mode, 'play', 'instead of pausing');
    } finally {
        unbindKeyed();
    }
});

test('the preview registers a marker for every cut, the end and the title', () => {
    const scene = previewScenes
        .find((item) => item.id === 'orbit-ending-credits')
        .create();
    const labels = scene.markers.map((marker) => marker.label).join('\n');
    for (const label of [
        'Ultra-wide',
        'Credits start',
        '① Badges',
        '① Close-up',
        '① The chair pats',
        '② Coworkers',
        '③ Office radio',
        '④ Closing time',
        '⑤ ThorVG',
        '⑥ Clock out',
        'Credits end',
        'Title',
    ]) {
        assert.ok(labels.includes(label), label);
    }
    const title = scene.markers.find((marker) => marker.label === 'Title');
    assert.equal(scene.sample(title.at + 0.2).state.mode, 'intro');
    assert.ok(
        previewScenes.some((item) => item.id === 'orbit-ending-credits-skip'),
    );
});
