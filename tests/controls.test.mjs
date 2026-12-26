import assert from 'node:assert/strict';
import test from 'node:test';

import { load } from './support/load.mjs';

const { bindControls } = await load('src/ui/controls.ts');

test('movement lasts until the last matching key is released or focus is lost', (t) => {
    const target = new EventTarget();
    Object.defineProperty(globalThis, 'window', {
        value: target,
        configurable: true,
    });
    t.after(() => delete globalThis.window);
    const active = new Set();
    const game = {
        status: () => ({ mode: 'play', stage: 1 }),
        press: (input) => active.add(input),
        release: (input) => active.delete(input),
        clearInput: () => active.clear(),
    };
    bindControls(
        {},
        game,
        { accepting: () => true },
        new AbortController().signal,
    );
    const send = (type, key, code = key) =>
        target.dispatchEvent(Object.assign(new Event(type), { key, code }));

    send('keydown', 'ㅁ', 'KeyA');
    assert.ok(active.has('left'));
    send('keydown', 'ArrowLeft');
    send('keyup', 'a', 'KeyA');
    assert.ok(active.has('left'));
    send('keyup', 'ArrowLeft');
    assert.equal(active.size, 0);

    send('keydown', 'd', 'KeyD');
    send('blur');
    send('keydown', 'ArrowRight');
    send('keyup', 'ArrowRight');
    assert.equal(active.size, 0);
});
