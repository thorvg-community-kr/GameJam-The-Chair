import {
    alpha,
    child,
    circle,
    ellipsePoints,
    line,
    rect,
    shape,
    smooth,
} from './kit';

import type { Frame, Kit } from './kit';
import type { Message } from '../../../../i18n';

/**
 * Icon-sized drawings of every object that made a sound in the game. Each
 * takes `s`, seconds since it tapped the reader (negative while queueing),
 * and reacts with its own little goodbye right after the tap.
 */
type Draw = (k: Kit, f: Frame, s: number) => void;

/** 0 → 1 → 0 just after the tap: the goodbye moment. */
const goodbye = (s: number) =>
    s <= 0 || s >= 0.45 ? 0 : Math.sin((Math.PI * s) / 0.45);
/** Drooping in the queue, perking up once tapped out. */
const droop = (s: number) => (s < 0 ? 1 : 1 - smooth(s / 0.2));

const copier: Draw = (k, f, s) => {
    const happy = goodbye(s);
    rect(k, f, [-16, -12, 32, 26, 3], '#c9cfdb');
    rect(k, f, [-17, -17, 34, 6, 2], '#9aa3b5');
    rect(k, f, [-10, 3, 20, 3, 0], '#59627f');
    if (happy > 0) {
        rect(
            k,
            child(f, [0, 4 + 8 * happy], 0.2 * happy),
            [-7, 0, 14, 9, 0.5],
            '#fff6de',
        );
    }
};

const paper: Draw = (k, f, s) => {
    if (s < 0.1) {
        rect(k, f, [-11, -14, 22, 28, 0], '#fff6de');
        for (const [y, w] of [
            [-6, 14],
            [0, 14],
            [6, 10],
        ]) {
            line(
                k,
                f,
                [
                    [-7, y],
                    [-7 + w, y],
                ],
                ['#c9b98f', 1.1],
            );
        }
        return;
    }
    // Folded into a paper plane the moment it is off the clock.
    shape(
        k,
        f,
        [
            [-16, 2],
            [16, -9],
            [-3, 9],
        ],
        '#fff6de',
    );
    shape(
        k,
        f,
        [
            [-3, 9],
            [1, 1],
            [16, -9],
        ],
        '#e4dac4',
    );
};

const bucket: Draw = (k, f, s) => {
    const happy = goodbye(s);
    shape(
        k,
        f,
        [
            [-13, -12],
            [13, -12],
            [9, 14],
            [-9, 14],
        ],
        '#4a8fd8',
    );
    shape(
        k,
        f,
        Array.from({ length: 9 }, (_, i): [number, number] => {
            const a = Math.PI + (i / 8) * Math.PI;
            return [Math.cos(a) * 13, -12 + Math.sin(a) * 10];
        }),
        null,
        { open: true, stroke: { width: 1.5, color: '#c9cfdb' } },
    );
    for (let j = 0; j < 5 && happy > 0; j++) {
        const a = -Math.PI / 2 + (j - 2) * 0.45;
        circle(
            k,
            f,
            [Math.cos(a) * 18 * happy, -12 + Math.sin(a) * 14 * happy, 2.2],
            alpha('#8fd0ff', 1 - happy * 0.7),
        );
    }
};

const keyboard: Draw = (k, f, s) => {
    rect(k, f, [-18, -7, 36, 14, 2.5], '#3a3f52');
    const pressed = Math.floor(Math.max(0, s) * 20) % 9;
    for (let j = 0; j < 9; j++) {
        const x = -15 + (j % 3) * 4.2 + Math.floor(j / 3) * 9.6;
        const y = -4 + (j % 3) * 0;
        const down = goodbye(s) > 0 && j === pressed ? 0.8 : 0;
        rect(k, f, [x, y + down, 3.4, 3, 0.6], '#c9cfdb');
        rect(k, f, [x, y + 4.5 + down, 3.4, 3, 0.6], '#c9cfdb');
    }
};

const wheels: Draw = (k, f, s) => {
    // Five chair wheels rolling out together, each a beat out of step.
    for (let j = 0; j < 5; j++) {
        const x = -16 + j * 8;
        const bob = 1.5 * Math.abs(Math.sin(s * 8 + j));
        const spin = s * 10 + j;
        circle(k, f, [x, 8 - bob, 4.2], '#1b1e29');
        line(
            k,
            f,
            [
                [x - Math.cos(spin) * 3, 8 - bob - Math.sin(spin) * 3],
                [x + Math.cos(spin) * 3, 8 - bob + Math.sin(spin) * 3],
            ],
            ['#7b8499', 1],
        );
    }
};

const bell: Draw = (k, f, s) => {
    const ring = goodbye(s);
    const b = child(f, [0, -10], 0.35 * ring * Math.sin(s * 40));
    shape(
        k,
        b,
        [
            [-12, 16],
            [-10, 4],
            [-6, -4],
            [0, -6],
            [6, -4],
            [10, 4],
            [12, 16],
        ],
        '#ffcf5a',
    );
    circle(k, b, [0, -7, 2], '#e0a93a');
    circle(k, b, [0, 18, 2.6], '#e0a93a');
    rect(k, f, [-14, 8, 28, 4, 1], '#9a6b4a');
};

const door: Draw = (k, f, s) => {
    const swing = 1 - 0.5 * goodbye(s);
    const d = child(f, [-10, 0], 0, [swing, 1]);
    rect(k, d, [0, -17, 21, 34, 1.5], '#9a6b4a');
    rect(k, d, [3, -14, 15, 12, 1], '#b9845e');
    rect(k, d, [3, 1, 15, 12, 1], '#b9845e');
    circle(k, d, [17, 1, 1.4], '#ffcf5a');
};

const box: Draw = (k, f, s) => {
    const thud = goodbye(s);
    const b = child(f, [0, 2 * thud], 0, [1 + 0.15 * thud, 1 - 0.15 * thud]);
    rect(k, b, [-15, -12, 30, 26, 1.5], '#c9965a');
    rect(k, b, [-15, -12, 30, 5, 1.5], '#b5824a');
    rect(k, b, [-3, -12, 6, 26, 0], '#e8c27a');
};

const fan: Draw = (k, f, s) => {
    circle(k, f, [0, 0, 15], '#3d4560', {
        stroke: { width: 2, color: '#c9cfdb' },
    });
    const spin = (s < 0 ? s * 2 : s * 30) + 0.3;
    for (let j = 0; j < 3; j++) {
        const a = spin + (j * Math.PI * 2) / 3;
        shape(
            k,
            child(f, [0, 0], a),
            [
                [0, 0],
                [11, -4],
                [12, 2],
            ],
            '#c9cfdb',
        );
    }
    circle(k, f, [0, 0, 2.4], '#9aa3b5');
};

const bird: Draw = (k, f, s) => {
    const flap = Math.sin(s * (s < 0 ? 4 : 24));
    shape(k, f, ellipsePoints(0, 2, 13, 8, 16), '#5fa8ff');
    circle(k, f, [10, -5, 6], '#5fa8ff');
    circle(k, f, [12, -6, 1.2], '#0b0e1c');
    shape(
        k,
        f,
        [
            [15, -5],
            [21, -3],
            [15, -2],
        ],
        '#ffb547',
    );
    shape(
        k,
        f,
        [
            [-6, 0],
            [6, 0],
            [-2, -10 * flap - 2],
        ],
        '#3f7fd0',
    );
};

const parrot: Draw = (k, f, s) => {
    const squawk = goodbye(s);
    rect(k, f, [-10, -4, 20, 18, 3], '#9aa3b5');
    rect(k, f, [-8, -18, 16, 14, 3], '#7fe0a8');
    circle(k, f, [3, -12, 2.4], squawk > 0 ? '#ff5a4a' : '#1b1e29');
    shape(
        k,
        f,
        [
            [8, -12],
            [8 + 6 * (1 + squawk), -10],
            [8, -7],
        ],
        '#ffb547',
    );
    line(
        k,
        f,
        [
            [0, -18],
            [0, -24],
        ],
        ['#9aa3b5', 1.2],
    );
    circle(k, f, [0, -25, 1.6], '#ff5a4a');
    shape(
        k,
        f,
        [
            [-10, 6],
            [-18, 14],
            [-10, 12],
        ],
        '#59627f',
    );
};

const camera: Draw = (k, f, s) => {
    const flash = s >= 0 && s < 0.15 ? 1 - s / 0.15 : 0;
    rect(k, f, [-16, -10, 32, 22, 3], '#3d4560');
    rect(k, f, [-10, -14, 10, 5, 1.5], '#3d4560');
    circle(k, f, [2, 1, 8], '#c9cfdb');
    circle(k, f, [2, 1, 5], '#1b1e29');
    circle(k, f, [11, -6, 1.6], '#ffcf5a');
    if (flash > 0) {
        circle(k, f, [2, 1, 26 * flash + 6], alpha('#ffffff', 0.7 * flash), {
            layer: { key: 'credits-camera-flash', blend: 'screen' },
        });
    }
};

const lamp: Draw = (k, f, s) => {
    const buzz = goodbye(s);
    if (buzz > 0) {
        circle(k, f, [0, -4, 18], alpha('#ff5a4a', 0.45 * buzz), {
            layer: { key: 'credits-lamp-glow', blend: 'screen' },
        });
    }
    shape(
        k,
        f,
        Array.from({ length: 11 }, (_, j): [number, number] => {
            const a = Math.PI + (j / 10) * Math.PI;
            return [Math.cos(a) * 10, 4 + Math.sin(a) * 14];
        }),
        buzz > 0 ? '#ff7a6a' : '#d2453a',
    );
    rect(k, f, [-13, 4, 26, 8, 2], '#3d4560');
};

const DRAWS: Partial<Record<Message, Draw>> = {
    'credits.sfx.copier': copier,
    'credits.sfx.paper': paper,
    'credits.sfx.water': bucket,
    'credits.sfx.typing': keyboard,
    'credits.sfx.chair': wheels,
    'credits.sfx.chime': bell,
    'credits.sfx.door': door,
    'credits.sfx.impact': box,
    'credits.sfx.wind': fan,
    'credits.sfx.wings': bird,
    'credits.sfx.parrot': parrot,
    'credits.sfx.shutter': camera,
    'credits.sfx.fail': lamp,
};

/** The access card everyone wears; decoration only, the reader shows the credit. */
function accessCard(k: Kit, f: Frame) {
    line(
        k,
        f,
        [
            [-6, -12],
            [-12, 3],
        ],
        ['#7fb4ff', 0.9],
    );
    line(
        k,
        f,
        [
            [4, -12],
            [-2, 3],
        ],
        ['#7fb4ff', 0.9],
    );
    const card = child(f, [-14, 3], -0.15);
    rect(k, card, [-5, 0, 10, 7, 1], '#f4ead5');
    rect(k, card, [-5, 0, 10, 2.2, 1], '#ffb547');
}

/** One commuter: slumped in the queue, perky after its tap. */
export function drawCommuter(
    k: Kit,
    f: Frame,
    object: Message,
    s: number,
): void {
    const draw = DRAWS[object];
    if (!draw) {
        return;
    }
    const slump = droop(s);
    const body = child(f, [0, 0], 0.12 * slump, [1, 1 - 0.1 * slump]);
    draw(k, body, s);
    if (object !== 'credits.sfx.paper' || s < 0.1) {
        accessCard(k, body);
    }
}
