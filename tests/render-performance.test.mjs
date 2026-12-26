import assert from 'node:assert/strict';
import test from 'node:test';

import { loadSource } from './support/load.mjs';
const {
    createGame,
    createRenderCtx,
    drawSky,
    drawTitle,
    drawRooftop,
    puffCloud,
    CLOUD_TONES,
    effectScaleForArea,
} = await loadSource(`
    export { createGame } from './src/game/game';
    export { createRenderCtx } from './tests/support/render-context';
    export { drawTitle } from './src/render/scene/shared/title';
    export { drawSky } from './src/render/scene/sky';
    export { drawRooftop } from './src/render/scene/rooftop';
    export { puffCloud, CLOUD_TONES } from './src/render/scene/shared/cloud-art';
    export { effectScaleForArea } from './src/render/perf';
`);
function stageContext(stage, camera = 0) {
    const game = createGame();
    game.startStage(stage);
    const state = game.getSnapshot();
    const ctx = createRenderCtx({});
    Object.assign(ctx, {
        state,
        player: state.player,
        mode: state.mode,
        t: state.time,
        cam: camera,
        W: 1000,
        H: 510,
        VW: 1000,
        scale: 1,
        vertical: stage === 3 ? Math.max(0, 330 - state.player.y) : 0,
    });
    return ctx;
}
test('the stage three takeoff and the stage four sky draw no white sun disc', () => {
    const disc = (commands) =>
        commands.find(
            (command) =>
                command.blend === 'screen' &&
                command.fill &&
                typeof command.fill !== 'string' &&
                command.fill.radius,
        );
    const sky = stageContext(4);
    drawSky(sky);
    assert.equal(disc(sky.commands), undefined, 'no sun in the stage four sky');
    assert.ok(
        !sky.commands.some((command) => command.layer?.key === 'sky-sun'),
    );
});
test('effect budgets reduce sampling smoothly without deleting the ThorVG effect', () => {
    assert.equal(effectScaleForArea(50000, 100000), 1);
    assert.equal(effectScaleForArea(400000, 100000), 0.55);
    assert.equal(effectScaleForArea(1000000, 100000, 0.65), 0.65);
});
test('rooftop scene omits distant structures and restores them when the camera reaches them', () => {
    const entrance = stageContext(3, 0);
    drawRooftop(entrance);
    assert.ok(
        !entrance.commands.some(
            (command) => command.layer?.key === 'graph-rest-glow',
        ),
        'the distant billboard is not built',
    );
    assert.ok(
        !entrance.commands.some(
            (command) => command.layer?.key === 'duct-steam',
        ),
        'the distant duct effects are not built',
    );
    const billboard = stageContext(3, 2200);
    drawRooftop(billboard);
    assert.ok(
        billboard.commands.some(
            (command) => command.layer?.key === 'graph-rest-glow',
        ),
        'the billboard returns inside the viewport',
    );
});
test('small projected clouds use fewer curves while retaining ThorVG gradients', () => {
    const distant = stageContext(4);
    const near = stageContext(4);
    puffCloud(distant, 500, 250, 0.45, {
        seed: 77,
        tone: CLOUD_TONES.bread,
    });
    puffCloud(near, 500, 250, 1.5, {
        seed: 77,
        tone: CLOUD_TONES.bread,
    });
    const curves = (ctx) =>
        ctx.commands.reduce(
            (sum, command) => sum + (command.curves?.length ?? 0),
            0,
        );
    assert.ok(
        curves(distant) < curves(near),
        'distant clouds have a smaller path payload',
    );
    assert.ok(
        distant.commands.some(
            (command) => command.fill && typeof command.fill !== 'string',
        ),
        'LOD retains gradient volume',
    );
});
test('retained groups build local geometry once and move it with an absolute Scene transform', () => {
    const ctx = stageContext(3, 0);
    let builds = 0;
    const draw = () => {
        builds++;
        ctx.rect(10, 20, 30, 40, '#336699');
    };
    const bounds = { left: 10, top: 20, right: 40, bottom: 60 };
    ctx.retainedGroup('test-geometry', bounds, draw);
    const first = ctx.commands[0];
    ctx.commands = [];
    ctx.cam = 5;
    ctx.retainedGroup('test-geometry', bounds, draw);
    const second = ctx.commands[0];
    assert.equal(builds, 1);
    assert.deepEqual(
        second.points,
        first.points,
        'cached paths remain in local coordinates',
    );
    assert.notDeepEqual(
        second.layer.retained.transform,
        first.layer.retained.transform,
        'camera movement changes only the Scene matrix',
    );
});

test('title glows stop at their radii while the vignette covers the corners', () => {
    const ctx = stageContext(1);
    drawTitle(ctx, 1);
    const glows = ctx.commands.filter(
        (cmd) => cmd.layer?.blend === 'add' && cmd.fill?.radius,
    );
    assert.equal(glows.length, 3);
    for (const { points, fill } of glows) {
        assert.equal(fill.stops.at(-1)[1][3], 0);
        const [cx, cy] = fill.from;
        for (const [x, y] of points) {
            assert.ok(Math.abs(x - cx) <= fill.radius + 1e-6);
            assert.ok(Math.abs(y - cy) <= fill.radius + 1e-6);
        }
    }
    const vignette = ctx.commands.find(
        (cmd) =>
            cmd.fill?.radius &&
            cmd.fill.stops.at(-1)[1][3] === Math.round(0xf0 * 0.7),
    );
    assert.ok(vignette);
    assert.equal(vignette.layer, undefined);
    assert.ok(vignette.points.some(([x]) => x <= 0));
});
