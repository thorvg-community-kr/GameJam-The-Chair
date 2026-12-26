import assert from 'node:assert/strict';
import test from 'node:test';

import { loadSource } from './support/load.mjs';
const {
    paint,
    createPaintPool,
    createRenderCtx,
    createRenderStats,
    resetRenderStats,
    createLayerOverrides,
} = await loadSource(`
    export { paint, createPaintPool } from './src/render/paint';
    export { createRenderStats, resetRenderStats, createLayerOverrides } from './src/render/perf';
    export { createRenderCtx } from './tests/support/render-context';
`);
// ThorVG 1.1.3 throws when removing an on-canvas scene with children added
// since its last update.
function fakeThorvg() {
    const log = [];
    const chain = function () {
        return this;
    };
    class Paint {
        constructor() {
            this.onCanvas = false;
            this.stale = false;
        }
    }
    class Shape extends Paint {}
    for (const name of [
        'moveTo',
        'lineTo',
        'cubicTo',
        'close',
        'fill',
        'stroke',
        'trimPath',
        'blend',
        'visible',
        'appendRect',
        'appendPath',
        'opacity',
    ]) {
        Shape.prototype[name] = chain;
    }
    Shape.prototype.reset = function () {
        log.push('shape-reset');
        return this;
    };
    class Scene extends Paint {
        constructor() {
            super();
            this.children = [];
            this.rendered = false;
        }
        add(child) {
            this.children.push(child);
            if (this.onCanvas && this.rendered) {
                this.stale = true;
            }
            return this;
        }
        remove() {
            log.push('scene-remove');
            this.children = [];
            return this;
        }
    }
    for (const name of [
        'resetEffects',
        'gaussianBlur',
        'motionBlur',
        'blend',
        'opacity',
        'clip',
        'mask',
        'visible',
        'transform',
    ]) {
        Scene.prototype[name] = function (...args) {
            log.push('scene-' + name);
            return chain.apply(this, args);
        };
    }
    Scene.prototype.mask = function (shape, method) {
        this.maskShape = shape;
        this.maskMethod = method;
        return this;
    };
    Scene.prototype.clip = function (shape) {
        this.clipShape = shape;
        return this;
    };
    class Text extends Paint {
        constructor() {
            super();
            this.calls = {};
        }
    }
    for (const name of [
        'align',
        'font',
        'text',
        'fontSize',
        'fill',
        'outline',
        'opacity',
        'transform',
        'visible',
    ]) {
        Text.prototype[name] = function (...args) {
            this.calls[name] = args;
            return this;
        };
    }
    return fakeThorvgDetails(log, Shape, Scene, Text);
}
const square = (x, layer) => ({
    kind: 'path',
    points: [
        [x, 10],
        [x + 10, 10],
        [x + 10, 20],
        [x, 20],
    ],
    fill: '#336699',
    ...(layer ? { layer } : {}),
});
function fakeThorvgDetails(log, Shape, Scene, Text) {
    class Gradient {
        setStops() {
            return this;
        }
        dispose() {}
    }
    class Canvas {
        constructor() {
            this.paints = [];
        }
        add(paint) {
            paint.onCanvas = true;
            this.paints.push(paint);
            log.push('add');
            return this;
        }
        remove() {
            log.push('remove');
            if (this.paints.some((paint) => paint.stale)) {
                throw new Error('RuntimeError: null function');
            }
            for (const paint of this.paints) {
                paint.onCanvas = false;
            }
            this.paints = [];
            return this;
        }
        update() {
            for (const paint of this.paints) {
                paint.stale = false;
                paint.rendered = true;
            }
            return { render() {} };
        }
    }
    const TVG = {
        Shape,
        Scene,
        Text,
        Canvas,
        LinearGradient: Gradient,
        RadialGradient: Gradient,
        PathCommand: { Close: 0, MoveTo: 1, LineTo: 2, CubicTo: 3 },
        BlendMethod: { Normal: 0, Multiply: 1, Screen: 2, Add: 3, Overlay: 4 },
        StrokeCap: { Butt: 0, Round: 1 },
        StrokeJoin: { Round: 1 },
        MaskMethod: { Alpha: 1, InvAlpha: 2 },
    };
    return { TVG, canvas: new Canvas(), log };
}
function frame(ctx, layerShapes, plainShapes) {
    const layer = { key: 'water-body', opacity: 0.9 };
    ctx.commands = [
        ...Array.from({ length: layerShapes }, (_, i) =>
            square(20 + i * 12, layer),
        ),
        ...Array.from({ length: plainShapes }, (_, i) => square(200 + i * 12)),
    ];
}
test('a layer that gains children on a reordering frame does not blank the canvas', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    frame(ctx, 2, 3);
    paint(ctx, TVG, canvas, pool);
    frame(ctx, 12, 5);
    assert.doesNotThrow(() => paint(ctx, TVG, canvas, pool));
    assert.ok(
        canvas.paints.length > 0,
        'the canvas still holds the scene after the rebuild',
    );
});
test('a failed rebuild is retried on the next frame instead of leaving the canvas empty', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const plainFirst = (plain) => {
        frame(ctx, 2, 0);
        ctx.commands = [
            ...Array.from({ length: plain }, (_, i) => square(200 + i * 12)),
            ...ctx.commands,
        ];
    };
    plainFirst(4);
    paint(ctx, TVG, canvas, pool);
    paint(ctx, TVG, canvas, pool);
    const remove = canvas.remove;
    canvas.remove = function () {
        canvas.remove = remove;
        remove.call(this);
        throw new Error('RuntimeError: null function');
    };
    ctx.commands = [
        square(200, { key: 'fresh', opacity: 0.5 }),
        ...ctx.commands,
    ];
    assert.throws(() => paint(ctx, TVG, canvas, pool));
    assert.equal(canvas.paints.length, 0);
    paint(ctx, TVG, canvas, pool);
    assert.ok(
        canvas.paints.length > 0,
        'the next frame rebuilds the emptied canvas',
    );
});
test('top-level shapes that come and go between layers keep the canvas child list', () => {
    const { TVG, canvas, log } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const stats = createRenderStats();
    const glow = { key: 'glow', opacity: 0.5 };
    const draw = (before, after) => {
        ctx.commands = [
            ...Array.from({ length: before }, (_, i) => square(10 + i * 12)),
            square(150, glow),
            ...Array.from({ length: after }, (_, i) => square(200 + i * 12)),
            square(-500),
        ];
        resetRenderStats(stats);
        paint(ctx, TVG, canvas, pool, { stats, incremental: true });
        return stats.reorder;
    };
    assert.equal(draw(2, 3), true);
    const removes = log.filter((entry) => entry === 'remove').length;
    for (const [before, after] of [
        [5, 1],
        [1, 8],
        [3, 0],
        [9, 4],
    ]) {
        assert.equal(draw(before, after), false);
        assert.equal(stats.topShapes, before + after);
    }
    assert.equal(
        log.filter((entry) => entry === 'remove').length,
        removes,
        'no frame empties the canvas',
    );
    assert.equal(stats.poolTop, 9 + 8);
});
test('profiling counts pooled ThorVG objects, effects and paint-order rebuilds without changing the picture', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const stats = createRenderStats();
    const blurred = {
        key: 'glow',
        blur: 4,
        motionBlur: { distance: 6, angle: 0 },
        clip: square(0),
        mask: square(0),
    };
    ctx.commands = [
        square(20, blurred),
        square(40, blurred),
        square(200),
        square(220),
        square(1000),
    ];
    paint(ctx, TVG, canvas, pool, {
        stats,
    });
    assert.equal(stats.commands, 5);
    assert.equal(stats.topShapes, 2, 'the off-canvas square is culled');
    assert.equal(stats.poolTop, 2);
    assert.equal(stats.layers, 1);
    assert.equal(stats.layerSlots, 1);
    assert.equal(stats.layerShapes, 2);
    assert.equal(stats.parkedShapes, 0);
    assert.equal(stats.reorder, true);
    assert.equal(stats.gaussianBlurs, 1);
    assert.equal(stats.motionBlurs, 1);
    assert.equal(stats.blurAmount, 10);
    assert.equal(stats.masks, 1);
    assert.equal(stats.clips, 1);
    assert.equal(stats.blurArea, 32 * 12);
    assert.deepEqual(stats.layerList, [
        {
            key: 'glow',
            shapes: 2,
            area: 32 * 12,
            effects: ['blur4', 'motion', 'clip', 'mask'],
        },
    ]);
    assert.ok(stats.syncMs >= 0 && stats.renderMs >= 0);
    resetRenderStats(stats);
    paint(ctx, TVG, canvas, pool, {
        stats,
    });
    resetRenderStats(stats);
    paint(ctx, TVG, canvas, pool, {
        stats,
    });
    assert.equal(stats.reorder, false);
    ctx.commands = [
        square(20, blurred),
        square(200),
        square(220),
        square(1000),
    ];
    resetRenderStats(stats);
    paint(ctx, TVG, canvas, pool, {
        stats,
    });
    assert.equal(stats.parkedShapes, 1);
});
test('debug layer overrides hide a layer or draw it as plain shapes, and leave other layers alone', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const stats = createRenderStats();
    const overrides = createLayerOverrides();
    const sun = { key: 'sun', blend: 'screen', opacity: 0.5 };
    const fog = { key: 'fog', blur: 2 };
    ctx.commands = [
        square(20, sun),
        square(40, fog),
        square(60, fog),
        square(200),
    ];
    const run = () => {
        resetRenderStats(stats);
        paint(ctx, TVG, canvas, pool, {
            stats,
            overrides,
        });
        return {
            keys: stats.layerList.map((layer) => layer.key),
            top: stats.topShapes,
            commands: stats.commands,
        };
    };
    assert.deepEqual(run(), { keys: ['sun', 'fog'], top: 1, commands: 4 });
    assert.deepEqual(stats.layerList[0].effects, ['α0.50', 'screen']);
    overrides.hidden.add('fog');
    assert.deepEqual(run(), { keys: ['sun'], top: 1, commands: 2 });
    overrides.flat.add('sun');
    assert.deepEqual(run(), { keys: [], top: 2, commands: 2 });
    overrides.hidden.clear();
    overrides.flat.clear();
    assert.deepEqual(run(), { keys: ['sun', 'fog'], top: 1, commands: 4 });
    assert.equal(ctx.commands[0].layer, sun);
});
test('a layer that drops its mask or clip gets a fresh scene instead of a pass-through stand-in', () => {
    // ThorVG cannot detach masks; a transparent stand-in caused GL smearing.
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const sceneOf = () =>
        canvas.paints.find((paint) => paint instanceof TVG.Scene);
    const draw = (layer) => {
        ctx.commands = [square(20, layer), square(200)];
        paint(ctx, TVG, canvas, pool);
        paint(ctx, TVG, canvas, pool);
    };
    draw({ key: 'glint', blend: 'screen', mask: square(0), clip: square(0) });
    const masked = sceneOf();
    assert.ok(masked.maskShape && masked.clipShape);
    assert.equal(masked.maskMethod, TVG.MaskMethod.Alpha);
    draw({ key: 'glint', blend: 'screen', clip: square(0) });
    const unmasked = sceneOf();
    assert.notEqual(unmasked, masked, 'dropping the mask replaces the scene');
    assert.equal(unmasked.maskShape, undefined);
    assert.ok(unmasked.clipShape, 'the clip it still has is set up again');
    assert.ok(!canvas.paints.includes(masked), 'the old scene left the canvas');
    draw({ key: 'glint', blend: 'screen', clip: square(0) });
    assert.equal(sceneOf(), unmasked, 'an unchanged layer keeps its scene');
    draw({
        key: 'glint',
        blend: 'screen',
        clip: square(0),
        mask: square(0),
        maskInvert: true,
    });
    assert.equal(sceneOf(), unmasked, 'adding a mask reuses the scene');
    assert.equal(unmasked.maskMethod, TVG.MaskMethod.InvAlpha);
    draw({ key: 'glint', blend: 'screen', clip: square(0), mask: square(0) });
    const flipped = sceneOf();
    assert.notEqual(
        flipped,
        unmasked,
        'flipping the mask mode replaces the scene',
    );
    assert.equal(flipped.maskMethod, TVG.MaskMethod.Alpha);
    draw({ key: 'glint', blend: 'screen' });
    assert.equal(
        sceneOf().clipShape,
        undefined,
        'dropping the clip replaces the scene too',
    );
});
test('retained geometry is traced once while its ThorVG Scene transform can change every frame', () => {
    const { TVG, canvas, log } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const retained = (tx) => ({
        key: 'retained:test-wall',
        retained: {
            geometry: 'test-wall',
            transform: {
                e11: 1,
                e12: 0,
                e13: tx,
                e21: 0,
                e22: 1,
                e23: 0,
                e31: 0,
                e32: 0,
                e33: 1,
            },
            bounds: { left: tx, top: 10, right: tx + 10, bottom: 20 },
        },
    });
    ctx.commands = [square(10, retained(0))];
    paint(ctx, TVG, canvas, pool);
    const firstTraceCount = log.filter((item) => item === 'shape-reset').length;
    ctx.commands = [square(10, retained(80))];
    paint(ctx, TVG, canvas, pool);
    assert.equal(
        log.filter((item) => item === 'shape-reset').length,
        firstTraceCount,
        'moving the retained Scene does not retrace its child path',
    );
});
test('ThorVG Text keeps its place in the command order so later shapes paint over it', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const text = {
        content: '흔들리지',
        font: 'Black Han Sans',
        size: 40,
        x: 100,
        y: 50,
        rotation: 0.1,
        fill: '#fff0cc',
        outline: { width: 3, color: '#27344d' },
    };
    ctx.commands = [
        square(10),
        {
            kind: 'text',
            points: [
                [60, 30],
                [140, 30],
                [140, 70],
                [60, 70],
            ],
            text,
        },
        square(100),
    ];
    paint(ctx, TVG, canvas, pool);
    const kinds = canvas.paints.map((paint) => paint.constructor.name);
    assert.deepEqual(
        kinds,
        ['Scene', 'Text', 'Text', 'Scene'],
        'outline, fill, then the actor drawn after the sign',
    );
    const [back, front] = canvas.paints.slice(1, 3);
    assert.deepEqual(
        back.calls.outline,
        [3, 0x27, 0x34, 0x4d],
        'the outline sits under the fill',
    );
    assert.equal(front.calls.outline, undefined);
    assert.deepEqual(
        front.calls.fontSize,
        [30],
        'CSS px are converted to ThorVG points',
    );
    assert.deepEqual(front.calls.align, [0.5, 0.5]);
    assert.equal(front.calls.transform[0].e13, 100);
    assert.ok(Math.abs(front.calls.transform[0].e21 - Math.sin(0.1)) < 1e-9);
    ctx.commands = [square(10), square(100)];
    paint(ctx, TVG, canvas, pool);
    assert.equal(front.calls.visible[0], false);
    assert.equal(
        canvas.paints[0].children.length,
        2,
        'both squares share one top-level bucket',
    );
});
test('a layer that changes nothing is painted as plain shapes, and one faded to nothing is skipped', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const stats = createRenderStats();
    const plain = { key: 'group-only' };
    const gone = { key: 'faded', opacity: 0.001 };
    const seen = { key: 'fading', opacity: 0.5 };
    ctx.commands = [
        square(20, plain),
        square(40, plain),
        square(60, gone),
        square(80, seen),
    ];
    paint(ctx, TVG, canvas, createPaintPool(), {
        stats,
    });
    assert.equal(
        stats.topShapes,
        2,
        'the effect-free layer draws its two squares directly',
    );
    assert.equal(stats.layers, 1, 'only the half-faded layer needs a Scene');
    assert.deepEqual(
        stats.layerList.map((layer) => layer.key),
        ['fading'],
    );
});
test('back-to-back layers that only screen-blend share one Scene; any other effect or a plain shape between keeps them apart', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const stats = createRenderStats();
    const rec = { key: 'rec', blend: 'screen' };
    const beam = { key: 'beam', blend: 'screen' };
    const beam2 = { key: 'beam', blend: 'screen' };
    const faded = { key: 'faded', blend: 'screen', opacity: 0.5 };
    const lit = { key: 'lit', blend: 'add' };
    ctx.commands = [
        square(20, rec),
        square(40, beam),
        square(60, beam2),
        square(80, faded),
        square(100, lit),
        square(120),
        square(140, rec),
    ];
    paint(ctx, TVG, canvas, createPaintPool(), {
        stats,
    });
    assert.deepEqual(
        stats.layerList.map((layer) => [layer.key, layer.shapes]),
        [
            ['rec', 3],
            ['faded', 1],
            ['lit', 1],
            ['rec', 1],
        ],
    );
});

test('incremental frames retain unchanged paths and effects while opacity changes', () => {
    const { TVG, canvas, log } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const layer = { key: 'opening-clock-shadow', blur: 6, opacity: 0.5 };
    const draw = () => paint(ctx, TVG, canvas, pool, { incremental: true });
    ctx.commands = [square(20, layer), square(100)];
    draw();
    const scene = canvas.paints[0];
    draw();
    log.length = 0;
    ctx.commands = [square(20, { ...layer }), square(100)];
    draw();
    assert.equal(canvas.paints[0], scene);
    assert.deepEqual(log, []);
    ctx.commands[0].layer.opacity = 0.7;
    draw();
    assert.deepEqual(log, ['scene-opacity']);
    log.length = 0;
    ctx.commands[0].layer.blur = 3;
    draw();
    assert.deepEqual(log, ['scene-resetEffects', 'scene-gaussianBlur']);
});

test('incremental paint detects nested edits and restores paths after a backwards seek', () => {
    const { TVG, canvas, log } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    ctx.commands = [square(20)];
    const draw = () => paint(ctx, TVG, canvas, pool, { incremental: true });
    draw();
    log.length = 0;
    ctx.commands[0].points[0][0] = 21;
    draw();
    assert.equal(log.filter((x) => x === 'shape-reset').length, 1);
    log.length = 0;
    ctx.commands[0].points[0][0] = 20;
    draw();
    assert.equal(log.filter((x) => x === 'shape-reset').length, 1);
    log.length = 0;
    draw();
    assert.deepEqual(log, []);
    paint(ctx, TVG, canvas, pool);
    assert.equal(pool.changes, null);
    log.length = 0;
    draw();
    assert.equal(log.filter((x) => x === 'shape-reset').length, 1);
});

test('incremental paths detect curve edits, closure and switching back to a solid fill', () => {
    const { TVG, canvas, log } = fakeThorvg();
    const ctx = createRenderCtx({});
    const pool = createPaintPool();
    ctx.commands = [square(10)];
    const path = ctx.commands[0];
    const widths = [];
    TVG.Shape.prototype.stroke = function ({ width }) {
        widths.push(width);
        return this;
    };
    const draw = () => {
        log.length = 0;
        paint(ctx, TVG, canvas, pool, { incremental: true });
        return log.filter((item) => item === 'shape-reset').length;
    };
    assert.equal(draw(), 1);
    path.curves = [[2, 3, 4, 5, 6, 7]];
    assert.equal(draw(), 1);
    assert.equal(draw(), 0);
    path.curves[0][4]++;
    assert.equal(draw(), 1);
    path.open = true;
    assert.equal(draw(), 1);
    delete path.curves;
    assert.equal(draw(), 1);
    path.stroke = { width: 3, color: '#ffffff' };
    assert.equal(draw(), 0);
    path.stroke.width = 5;
    assert.equal(draw(), 0);
    delete path.stroke;
    assert.equal(draw(), 0);
    assert.deepEqual(widths, [3, 5, 0]);
});

test('incremental masks update only when changed and disappearing masks replace their Scene', () => {
    const { TVG, canvas, log } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const layer = { key: 'orbit-credits', mask: square(0), opacity: 0.5 };
    ctx.commands = [square(20, layer)];
    const draw = () => paint(ctx, TVG, canvas, pool, { incremental: true });
    draw();
    const original = canvas.paints[0];
    log.length = 0;
    draw();
    assert.deepEqual(log, []);
    layer.mask.points[0][0] = 1;
    draw();
    assert.equal(log.filter((x) => x === 'shape-reset').length, 1);
    delete layer.mask;
    draw();
    assert.notEqual(canvas.paints[0], original);
});

test('incremental text becomes visible again after being removed and reintroduced', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const text = {
        kind: 'text',
        points: [[100, 100]],
        text: {
            content: 'THE END',
            font: 'Jua',
            size: 20,
            x: 100,
            y: 100,
            rotation: 0,
            fill: '#ffffff',
        },
    };
    const draw = () => paint(ctx, TVG, canvas, pool, { incremental: true });
    ctx.commands = [text];
    draw();
    const front = pool.texts[0].front;
    ctx.commands = [];
    draw();
    assert.equal(front.calls.visible[0], false);
    ctx.commands = [text];
    draw();
    assert.equal(front.calls.visible[0], true);
});

test('incremental moving paths retain their fill until the fill itself changes', () => {
    const { TVG, canvas, log } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    let fills = 0;
    const originalFill = TVG.Shape.prototype.fill;
    TVG.Shape.prototype.fill = function (...args) {
        fills++;
        return originalFill.apply(this, args);
    };
    const draw = () => paint(ctx, TVG, canvas, pool, { incremental: true });
    ctx.commands = [square(20)];
    draw();
    assert.equal(fills, 1);
    log.length = 0;
    ctx.commands[0].points[0][0] = 21;
    draw();
    assert.equal(log.filter((x) => x === 'shape-reset').length, 1);
    assert.equal(fills, 1, 'ThorVG reset preserves fill and stroke');
    ctx.commands[0].fill = '#ffffff';
    log.length = 0;
    draw();
    assert.equal(fills, 2);
    assert.equal(log.filter((x) => x === 'shape-reset').length, 0);
});

const groupOpen = (group) => ({ kind: 'group', points: [], group });
const groupClose = { kind: 'group', points: [], group: null };
test('a group wraps its commands, layers and text in one masked ThorVG Scene', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const stats = createRenderStats();
    const glow = { key: 'glow', blur: 2 };
    const mask = square(0);
    ctx.commands = [
        square(10),
        groupOpen({ key: 'iris', mask }),
        square(20),
        square(30, glow),
        groupClose,
        square(40),
    ];
    paint(ctx, TVG, canvas, pool, { stats });
    assert.equal(canvas.paints.length, 3, 'shape, group scene, shape');
    const group = canvas.paints[1];
    assert.ok(group instanceof TVG.Scene);
    assert.equal(group.maskShape !== undefined, true);
    assert.equal(group.maskMethod, TVG.MaskMethod.Alpha);
    assert.equal(group.children.length, 2, 'a plain shape and the glow layer');
    assert.ok(group.children[1] instanceof TVG.Scene);
    assert.equal(stats.groups, 1);
    assert.equal(stats.masks, 1);
    assert.equal(stats.topShapes, 3);

    paint(ctx, TVG, canvas, pool);
    resetRenderStats(stats);
    paint(ctx, TVG, canvas, pool, { stats });
    assert.equal(stats.reorder, false, 'an unchanged group keeps its order');
    assert.equal(canvas.paints[1], group);
});
test('layers moving in and out of a group never share a Scene with the group copy', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const glow = { key: 'glow', blur: 2 };
    const outside = () => {
        ctx.commands = [square(10), square(30, glow)];
    };
    const inside = () => {
        ctx.commands = [
            square(10),
            groupOpen({ key: 'iris', mask: square(0) }),
            square(30, glow),
            square(50),
            groupClose,
        ];
    };
    outside();
    paint(ctx, TVG, canvas, pool, { incremental: true });
    const top = canvas.paints[1];
    inside();
    assert.doesNotThrow(() =>
        paint(ctx, TVG, canvas, pool, { incremental: true }),
    );
    const group = canvas.paints[1];
    assert.notEqual(group.children[0], top);
    outside();
    assert.doesNotThrow(() =>
        paint(ctx, TVG, canvas, pool, { incremental: true }),
    );
    assert.equal(canvas.paints[1], top);
    inside();
    paint(ctx, TVG, canvas, pool, { incremental: true });
    assert.equal(canvas.paints[1], group);
    assert.equal(group.children.length, 2);
});
test('a group whose mask disappears gets a fresh Scene', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    ctx.commands = [
        groupOpen({ key: 'iris', mask: square(0) }),
        square(20),
        groupClose,
    ];
    paint(ctx, TVG, canvas, pool);
    const masked = canvas.paints[0];
    ctx.commands = [groupOpen({ key: 'iris' }), square(20), groupClose];
    paint(ctx, TVG, canvas, pool);
    assert.notEqual(canvas.paints[0], masked);
});
test('a layer inside a group that drops its mask is replaced inside the group Scene', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const draw = (layer) => {
        ctx.commands = [
            groupOpen({ key: 'iris', mask: square(0) }),
            square(20, layer),
            groupClose,
        ];
        paint(ctx, TVG, canvas, pool);
    };
    draw({ key: 'glow', mask: square(0) });
    const group = canvas.paints[0];
    const masked = group.children[0];
    draw({ key: 'glow', blur: 2 });
    assert.equal(canvas.paints[0], group);
    assert.equal(group.children.length, 1);
    assert.notEqual(group.children[0], masked);
});

test('reordering layers keeps the raster transform on the canvas root', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    Object.assign(ctx, { W: 400, H: 300 });
    const pool = createPaintPool();
    const root = new TVG.Scene();
    pool.root = root;
    canvas.add(root);
    frame(ctx, 2, 3);
    paint(ctx, TVG, canvas, pool);
    assert.equal(root.children.length, 2);
    frame(ctx, 0, 4);
    paint(ctx, TVG, canvas, pool);
    assert.deepEqual(canvas.paints, [root]);
    assert.deepEqual(root.children, [pool.top[0].scene]);
});

test('incremental ThorVG blur tracks direction independently of sigma', () => {
    const { TVG, canvas } = fakeThorvg();
    const directions = [];
    TVG.Scene.prototype.gaussianBlur = function (sigma, direction) {
        directions.push([sigma, direction]);
        return this;
    };
    const ctx = createRenderCtx({});
    const pool = createPaintPool();
    const layer = { key: 'beam', blur: 6 };
    ctx.commands = [square(20, layer)];
    for (const axis of [undefined, 'x', 'x', 'y', undefined]) {
        layer.blurAxis = axis;
        paint(ctx, TVG, canvas, pool, { incremental: true });
    }
    assert.deepEqual(directions, [
        [6, 0],
        [6, 1],
        [6, 2],
        [6, 0],
    ]);
});

test('ThorVG batches polygon vertices without sharing coordinates or closing open paths', () => {
    const { TVG, canvas } = fakeThorvg();
    const ctx = createRenderCtx({});
    const pool = createPaintPool();
    const paths = [];
    const curves = [];
    TVG.Shape.prototype.appendPath = function (commands, points) {
        paths.push({ commands, points });
        return this;
    };
    TVG.Shape.prototype.cubicTo = function (...args) {
        curves.push(args);
        return this;
    };
    const points = [2, 1, 4, 9, 6, 12];
    ctx.commands = [
        square(1),
        { ...square(2), open: true },
        square(3),
        { ...square(4), curves: [points] },
    ];
    paint(ctx, TVG, canvas, pool);
    assert.equal(paths.length, 3);
    assert.deepEqual(paths[0].commands, [1, 2, 2, 2, 0]);
    assert.deepEqual(paths[1].commands, [1, 2, 2, 2]);
    assert.equal(paths[0].commands, paths[2].commands);
    for (const [i, path] of paths.entries()) {
        assert.equal(path.points, ctx.commands[i].points);
    }
    assert.deepEqual(curves, [points]);
});
