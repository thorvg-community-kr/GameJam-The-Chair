import { FLOOR, VIEW, drawFigure, riderPose, rock, shift } from './figures';
import {
    ROOT,
    child,
    dotted,
    roundRect,
    screen,
    shape,
    slam,
    smooth,
    text,
    textWidth,
    fittedSize,
    veil,
} from './kit';
import { CREDIT_CUTS } from './timeline';
import { translate } from '../../../../i18n';
import { LABEL_FONT, SIGN_FONT, SPEECH_FONT } from '../../../fonts';
import { CREDITS } from '../credits-data';

import type { Frame, Kit } from './kit';
import type { FontName } from '../../../fonts';

const DEG = Math.PI / 180;
const CAPTION = { color: '#9aa6bf' };
const SIGN = { size: 14, width: 98, flicker: 1.5, off: 2.3, step: 0.16 };
const FLIP = { at: 2.4, length: 0.5 };
const BUBBLE_AT = 3.1;

const fontName = (font: FontName) =>
    CREDITS.fonts.find((item) => item.name === font)!;

/** Seconds into the credits of each light going out, the flip and the new line. */
export const FONT_BEATS = {
    lightsOff: Array.from(
        { length: fontName(SIGN_FONT).name.replace(/ /g, '').length },
        (_, i) => CREDIT_CUTS.fonts + SIGN.off + i * SIGN.step,
    ),
    flip: CREDIT_CUTS.fonts + FLIP.at,
    bubble: CREDIT_CUTS.fonts + BUBBLE_AT,
};

function caption(k: Kit, f: Frame, prop: string, name: string, y: number) {
    dotted(k, f, [prop, name], [0, y, 6.6], { ...CAPTION, maxWidth: 104 });
}

/** Lit letters left on the sign: the lights go out from the right. */
function litCount(name: string, u: number): number {
    const letters = name.replace(/ /g, '').length;
    const off = Math.floor(Math.max(0, (u - SIGN.off) / SIGN.step) + 1e-9);
    return u < SIGN.off ? letters : Math.max(0, letters - off);
}
function flickering(u: number): number {
    const f = (u - SIGN.flicker) / 0.7;
    if (f <= 0 || f >= 1) {
        return 1;
    }
    return [1, 0.2, 1, 0.1, 1, 0.3, 1][Math.floor(f * 7)];
}

function sign(k: Kit, u: number) {
    const font = fontName(SIGN_FONT);
    const f = child(ROOT, [84, 58], -5 * DEG);
    shape(k, f, roundRect(-56, -19, 112, 38, 4), '#1d2a4a', {
        stroke: { width: 2, color: '#59627f' },
    });
    const size = fittedSize(k, font.name, SIGN.size, {
        font: SIGN_FONT,
        maxWidth: SIGN.width,
    });
    text(k, f, font.name, [0, 0, size], { font: SIGN_FONT, color: '#2e3650' });
    // Clip the lit copy at the last lit letter, so the lights die one by one.
    const lit = litCount(font.name, u);
    if (lit > 0) {
        let seen = 0;
        let prefix = '';
        for (const ch of font.name) {
            if (seen >= lit) {
                break;
            }
            prefix += ch;
            seen += ch === ' ' ? 0 : 1;
        }
        const left = -textWidth(k, font.name, size, SIGN_FONT) / 2;
        const edge = left + textWidth(k, prefix, size, SIGN_FONT) + 0.3;
        const clip = {
            kind: 'path' as const,
            points: roundRect(-56, -19, edge + 56, 38, 0).map(([x, y]) =>
                screen(k, f, x, y),
            ),
            fill: '#ffffff',
        };
        text(k, f, font.name, [0, 0, size], {
            font: SIGN_FONT,
            color: '#ffd27a',
            opacity: flickering(u),
            layer: { key: 'credits-sign-lit', holdsText: true, clip },
        });
    }
    caption(k, f, translate(font.prop, k.ctx.locale), font.name, 30);
}

function nameplate(k: Kit, u: number) {
    const font = fontName(LABEL_FONT);
    const f = child(ROOT, [160, 100], 2 * DEG);
    const flip = smooth((u - FLIP.at) / FLIP.length);
    const back = flip >= 0.5;
    const squeeze = Math.max(0.02, Math.abs(Math.cos(Math.PI * flip)));
    const plate = child(f, [0, 0], 0, [squeeze, 1]);
    shape(
        k,
        plate,
        [
            [-40, -14],
            [30, -14],
            [40, 0],
            [30, 14],
            [-40, 14],
        ],
        back ? '#3d4560' : '#f4ead5',
    );
    if (squeeze > 0.6) {
        text(
            k,
            child(f, [-4, 0]),
            back ? translate('credits.offWork', k.ctx.locale) : font.name,
            [0, 0, back ? 16 : 15],
            {
                font: LABEL_FONT,
                color: back ? '#ffd27a' : '#1a1c24',
                maxWidth: 64,
            },
        );
    }
    caption(k, f, translate(font.prop, k.ctx.locale), font.name, 26);
}

function bubble(k: Kit, u: number) {
    const font = fontName(SPEECH_FONT);
    const f = child(ROOT, [242, 56], 4 * DEG);
    shape(
        k,
        f,
        [
            ...roundRect(-52, -19, 104, 36, 9).slice(0, 10),
            [-22, 17],
            [-36, 28],
            [-32, 17],
            ...roundRect(-52, -19, 104, 36, 9).slice(10),
        ],
        '#ffffff',
    );
    if (u < BUBBLE_AT) {
        text(k, f, font.name, [0, -1, 18], {
            font: SPEECH_FONT,
            color: '#3d4560',
        });
    } else {
        text(
            k,
            child(f, [0, -1], 0, slam(u - BUBBLE_AT)),
            translate('credits.goodWork', k.ctx.locale),
            [0, 0, 14],
            { font: SPEECH_FONT, color: '#3d4560', maxWidth: 94 },
        );
    }
    caption(k, f, translate(font.prop, k.ctx.locale), font.name, 36);
}

/** ④ 28-34 s: closing time. The sign, nameplate and bubble show each font. */
export function drawFonts(k: Kit, u: number): void {
    veil(k, '#07080f', 0.82, 'credits-dim');
    text(
        k,
        ROOT,
        translate('credits.fonts', k.ctx.locale),
        [160, 11, 9],
        CAPTION,
    );
    sign(k, u);
    nameplate(k, u);
    bubble(k, u);
    text(k, ROOT, CREDITS.fontLicence, [160, 145, 7], { color: '#c9b98f' });
    drawFigure(k, ROOT, {
        at: [28, 116],
        scale: 0.34,
        view: VIEW.front + 0.25,
        lift: 3,
        pose: riderPose((p) => p),
    });
    const jig = Math.sin(u * Math.PI * 2);
    drawFigure(k, ROOT, {
        at: [64, 118],
        scale: 0.32,
        view: VIEW.front - 0.2,
        lift: 3,
        pose: {
            parts: 'chair',
            chair: (p) =>
                shift(rock(p, FLOOR, 4 * DEG * jig), [0, 3 * Math.abs(jig), 0]),
        },
    });
}
