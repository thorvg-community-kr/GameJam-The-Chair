import { VIEW, drawFigure, riderPose, tipForward } from './figures';
import { ROOT, screen, shape, smooth, text, veil } from './kit';
import { translate } from '../../../../i18n';
import { LABEL_FONT } from '../../../fonts';
import { lottieSource } from '../../../lottie';
import { CREDITS } from '../credits-data';

import type { Kit } from './kit';

const DEG = Math.PI / 180;
/** `formed` is when the splash animation has finished drawing the logo. */
const LOGO = { width: 128, aspect: 16 / 9, y: 54, formed: 6.6, speed: 3 };
/** Drawn instead of the Lottie logo when it could not be loaded. */
export const POWERED_BY = 'Powered by ThorVG';
const LINES = { drawnBy: 1.8, label: 2.8, names: 3.1 };

/** The splash's ThorVG Lottie logo, screened so its black backdrop drops out. */
function logo(k: Kit, u: number) {
    const [cx, cy] = screen(k, ROOT, 160, LOGO.y);
    if (!lottieSource('thorvg-logo')) {
        text(k, ROOT, POWERED_BY, [160, LOGO.y, 16], {
            color: '#f4ead5',
            maxWidth: 200,
        });
        return;
    }
    const width = LOGO.width * k.s;
    const height = width / LOGO.aspect;
    k.ctx.commands.push({
        kind: 'lottie',
        points: [
            [cx - width / 2, cy - height / 2],
            [cx + width / 2, cy + height / 2],
        ],
        lottie: {
            asset: 'thorvg-logo',
            time: Math.min(LOGO.formed, u * LOGO.speed),
            x: cx - width / 2,
            y: cy - height / 2,
            width,
            height,
        },
        layer: { key: 'credits-logo', blend: 'screen', holdsText: true },
    });
}

function glow(k: Kit) {
    const [cx, cy] = screen(k, ROOT, 160, LOGO.y + 6);
    const r = 120 * k.s;
    shape(
        k,
        ROOT,
        Array.from({ length: 28 }, (_, i): [number, number] => {
            const a = (i / 28) * Math.PI * 2;
            return [160 + Math.cos(a) * 120, LOGO.y + 6 + Math.sin(a) * 52];
        }),
        () => ({
            from: [cx, cy],
            to: [cx + r, cy],
            radius: r,
            stops: [
                [0, k.ctx.rgba('#ff6b57', 0.22)],
                [1, k.ctx.rgba('#07080f', 0)],
            ],
        }),
        { layer: { key: 'credits-logo-glow', blend: 'screen' } },
    );
}

/** ⑤ 34-40 s: the ThorVG logo draws itself, then the special thanks. */
export function drawThanks(k: Kit, u: number): void {
    veil(k, '#07080f', 0.86, 'credits-dim');
    glow(k);
    logo(k, u);
    const { locale } = k.ctx;
    const show = (at: number) => smooth((u - at) / 0.5);
    text(k, ROOT, translate('credits.drawnBy', locale), [160, 98, 8.6], {
        color: '#f4ead5',
        opacity: show(LINES.drawnBy),
        maxWidth: 250,
    });
    text(k, ROOT, translate('credits.specialThanks', locale), [160, 114, 7], {
        color: '#9aa6bf',
        opacity: show(LINES.label),
        maxWidth: 200,
    });
    CREDITS.thanks.forEach((name, i) => {
        text(k, ROOT, name, [160, 128 + i * 12, 11], {
            font: LABEL_FONT,
            color: '#f4ead5',
            opacity: show(LINES.names + i * 0.2),
            maxWidth: 200,
        });
    });
    const hip: [number, number, number] = [0, -25, 0];
    drawFigure(k, ROOT, {
        at: [34, 106],
        scale: 0.34,
        view: VIEW.front + 0.4,
        lift: -4,
        pose: riderPose((p) => tipForward(p, hip, -14 * DEG)),
    });
    drawFigure(k, ROOT, {
        at: [286, 104],
        scale: 0.32,
        view: VIEW.front - 0.4,
        lift: -4,
        pose: {
            parts: 'chair',
            backrest: -10 * DEG,
            chair: (p) => [p[0], p[1] + 2 * Math.sin(u * 2), p[2]],
        },
    });
}
