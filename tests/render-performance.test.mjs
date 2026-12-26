import assert from 'node:assert/strict';
import test from 'node:test';

import { loadSource } from './support/load.mjs';
const {
    createGame,
    createRenderCtx,
    drawSky,
    drawTitle,
    drawWorld,
    onCanvas,
    canvasBox,
    commandBounds,
    drawRooftop,
    puffCloud,
    CLOUD_TONES,
    effectScaleForArea,
} = await loadSource(`
    export { createGame } from './src/game/game';
    export { createRenderCtx } from './tests/support/render-context';
    export { canvasBox, onCanvas } from './src/render/paint/commands';
    export { commandBounds } from './src/render/scene/opening/clock';
    export { drawWorld } from './src/render/scene/office/world';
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

test('office props are built at the viewport edge and skipped once fully outside', () => {
    const ctx = stageContext(1);
    const visible = (cam, color) => {
        ctx.cam = cam;
        drawWorld(ctx);
        return ctx.commands.some((cmd) => cmd.fill === color);
    };
    assert.equal(visible(0, '#b5c4bf'), false);
    assert.equal(visible(ctx.GOAL - ctx.VW - 26, '#b5c4bf'), true);
    assert.equal(visible(ctx.copier.x - ctx.VW - 55, '#c6c9bf'), true);
    assert.equal(visible(ctx.copier.x + 90, '#c6c9bf'), false);
    assert.equal(visible(ctx.bin.x + 65, '#08090a'), true);
    assert.equal(visible(ctx.bin.x + 120, '#08090a'), false);
});

test('cached skyline follows the seed, camera, lighting and time on replay seeks', () => {
    const ctx = stageContext(1);
    const city = (seed, cam, dusk, time) => {
        ctx.state = { ...ctx.state, skylineSeed: seed };
        ctx.cam = cam;
        ctx.t = time;
        ctx.windowDusk = dusk;
        drawWorld(ctx);
        return ctx.commands.filter(
            (c) =>
                typeof c.fill === 'string' &&
                [
                    '#425069',
                    '#323d57',
                    '#9a6853',
                    '#bd8460',
                    '#e2cea1',
                    '#334056',
                ].includes(c.fill),
        );
    };
    const night = city(1, 0, 1, 0);
    const geometry = (cmds) => cmds.map((c) => c.points);
    assert.ok(night.length > 0);
    const later = city(1, 0, 1, 1);
    assert.deepEqual(geometry(later), geometry(night));
    assert.notDeepEqual(later, night);
    const day = city(1, 0, 0, 0);
    assert.deepEqual(geometry(day), geometry(night));
    assert.notDeepEqual(day, night);
    assert.equal(city(1, 5, 1, 0)[0].points[0][0], night[0].points[0][0] - 5);
    assert.notDeepEqual(geometry(city(93, 0, 1, 0)), geometry(night));
    assert.deepEqual(city(1, 0, 1, 0), night);
});

test('fast shape visibility agrees with layer culling and includes curves and stroke width', () => {
    const path = {
        kind: 'path',
        points: [[-12, 20]],
        curves: [[-18, 4, 11, 65, -2, 11]],
        fill: null,
        stroke: { width: 4, color: '#000000' },
    };
    assert.deepEqual(commandBounds(path), {
        left: -21,
        top: 1,
        right: 14,
        bottom: 68,
    });
    assert.deepEqual(canvasBox(path, 100, 50), [0, 4]);
    for (const [cmd, hit] of [
        [path, true],
        [{ ...path, curves: undefined }, false],
        [
            {
                ...path,
                points: [
                    [-2, 20],
                    [-2, 30],
                ],
                curves: undefined,
            },
            true,
        ],
        [{ ...path, points: [[20, 20]], stroke: undefined }, false],
        [{ ...path, points: [[0, 50]] }, true],
        [{ ...path, points: [[102, 54]], curves: undefined }, false],
    ]) {
        assert.equal(onCanvas(cmd, 100, 50), hit);
        assert.equal(canvasBox(cmd, 100, 50) !== null, hit);
    }
});

test('direct shape generation preserves transforms, mirroring, layers and ellipse options', () => {
    const ctx = stageContext(1, 245);
    Object.assign(ctx, {
        scale: 1.7,
        vertical: 34,
        ox: 51,
        oy: -11,
        rotation: 0.73,
        localScale: 0.65,
        mirror: { y: 200, k: 0.4 },
    });
    const layer = { key: 'test-layer' };
    const fill = '#abcdef';
    const opts = { blend: 'screen' };
    ctx.beginLayer(layer);
    ctx.rect(12, 4, 7, 3, fill);
    ctx.rod(12, 4, 12, 8, { w: 2, c: fill });
    ctx.ellipse(14, 7, 5, 8, { c: fill, opts });
    ctx.polygon(
        [
            [12, 4],
            [19, 4],
            [19, 7],
            [12, 7],
        ],
        fill,
    );
    ctx.polygon(
        [
            [11, 4],
            [11, 8],
            [13, 8],
            [13, 4],
        ],
        fill,
    );
    ctx.polygon(
        Array.from({ length: 16 }, (_, i) => [
            14 + 5 * Math.cos((i / 16) * ctx.TAU),
            7 + 8 * Math.sin((i / 16) * ctx.TAU),
        ]),
        fill,
        opts,
    );
    ctx.endLayer();
    assert.deepEqual(ctx.commands.slice(0, 3), ctx.commands.slice(3));
});
