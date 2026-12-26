import type { DrawCommand, Gradient } from '../../types';

const SUNSET = {
    skyTop: '#f3a467',
    skyBottom: '#fbe3a7',
    building: '#9a6853',
    buildingFar: '#bd8460',
    lit: '#9a6853',
    unlit: '#9a6853',
    frame: '#69788c',
};
const NIGHT = {
    skyTop: '#202940',
    skyBottom: '#202940',
    building: '#425069',
    buildingFar: '#323d57',
    lit: '#e2cea1',
    unlit: '#334056',
    frame: '#69788c',
};

const rgb = (hex: string) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c: number[]) =>
    '#' +
    c
        .map((v) =>
            Math.round(Math.max(0, Math.min(255, v)))
                .toString(16)
                .padStart(2, '0'),
        )
        .join('');
const mix = (a: string, b: string, u: number) =>
    hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * u));

export type WindowView = typeof NIGHT;

export function windowView(dusk: number): WindowView {
    if (dusk === 0 || dusk === 1) {
        return dusk === 0 ? SUNSET : NIGHT;
    }
    const keys = Object.keys(NIGHT) as Array<keyof WindowView>;
    return Object.fromEntries(
        keys.map((key) => [key, mix(SUNSET[key], NIGHT[key], dusk)]),
    ) as WindowView;
}

function officeColors(dusk: number, lighting: number) {
    const strength = lighting * (0.5 + dusk * 0.38);
    const factors = rgb(mix('#f4b98c', '#2e3766', dusk)).map(
        (v) => 1 - strength + (strength * v) / 255,
    );
    const colors = new Map<string, string>();
    const shade = (color: string): string => {
        let shaded = colors.get(color);
        if (!shaded) {
            shaded =
                hex(rgb(color).map((v, i) => v * factors[i])) + color.slice(7);
            colors.set(color, shaded);
        }
        return shaded;
    };
    const paint = (fill: string | Gradient): string | Gradient => {
        if (typeof fill === 'string') {
            return shade(fill);
        }
        return {
            ...fill,
            stops: fill.stops.map(([at, [r, g, b, a]]) => [
                at,
                [
                    Math.round(r * factors[0]),
                    Math.round(g * factors[1]),
                    Math.round(b * factors[2]),
                    a,
                ],
            ]),
        };
    };
    // Match screening a beam before the tint at mid-grey, balancing the
    // error on lighter and darker surfaces.
    const sunbeam = hex(
        rgb('#ffc98a').map((v, i) => (v * factors[i]) / (2 - factors[i])),
    );
    return { shade, paint, sunbeam };
}

const evening = officeColors(0, 1);
const night = officeColors(1, 1);
function palette(dusk: number, lighting: number) {
    if (lighting === 1 && (dusk === 0 || dusk === 1)) {
        return dusk === 0 ? evening : night;
    }
    return officeColors(dusk, lighting);
}

export function officeShade(dusk: number): (color: string) => string {
    return palette(dusk, 1).shade;
}

// A constant multiply commutes with source-over. Tint only the freshly
// built office commands, before drawing the lights and lettering.
export function tintOffice(
    commands: DrawCommand[],
    dusk: number,
    lighting: number,
): string {
    const { shade, paint, sunbeam } = palette(dusk, lighting);
    for (const cmd of commands) {
        if (cmd.kind === 'path') {
            if (cmd.fill) {
                cmd.fill = paint(cmd.fill);
            }
            if (cmd.stroke) {
                cmd.stroke = { ...cmd.stroke, color: paint(cmd.stroke.color) };
            }
        } else if (cmd.kind === 'text') {
            cmd.text = { ...cmd.text, fill: shade(cmd.text.fill) };
        }
    }
    return sunbeam;
}
