import { pathBounds } from '../path-bounds';

import type {
    Blend,
    DrawCommand,
    GroupSpec,
    PathCommand,
    LayerSpec,
    LottieSpec,
    TextSpec,
} from '../types';

export type LayerItem = {
    layer: LayerSpec;
    key: string;
    cmds: PathCommand[];
    texts: TextSpec[];
    lotties: LottieSpec[];
};
export type GroupItem = { group: GroupSpec; key: string; items: Item[] };
export type Item =
    { cmd: PathCommand } | { text: TextSpec } | LayerItem | GroupItem;

// Top-level shapes need only a visibility test, not a layer extent.
export function onCanvas(
    cmd: PathCommand,
    width: number,
    height: number,
): boolean {
    const first = cmd.points.at(0);
    if (
        first &&
        first[0] >= 0 &&
        first[0] <= width &&
        first[1] >= 0 &&
        first[1] <= height
    ) {
        return cmd.fill !== null || !!cmd.stroke;
    }
    return canvasBox(cmd, width, height) !== null;
}

// Cull off-canvas children: ThorVG SW includes their empty origin boxes in
// layer buffer bounds.
export function canvasBox(
    cmd: PathCommand,
    width: number,
    height: number,
    extent?: number[],
): [number, number] | null {
    if (cmd.fill === null && !cmd.stroke) {
        return null;
    }
    const {
        left: xMin,
        top: yMin,
        right: xMax,
        bottom: yMax,
    } = pathBounds(cmd);
    const pad = (cmd.stroke?.width ?? 0) / 2 + 1;
    if (
        xMax + pad <= 0 ||
        yMax + pad <= 0 ||
        xMin - pad >= width ||
        yMin - pad >= height
    ) {
        return null;
    }
    if (extent) {
        extent[0] = Math.min(extent[0], Math.max(0, xMin - pad));
        extent[1] = Math.min(extent[1], Math.max(0, yMin - pad));
        extent[2] = Math.max(extent[2], Math.min(width, xMax + pad));
        extent[3] = Math.max(extent[3], Math.min(height, yMax + pad));
    }
    return [
        Math.max(0, Math.min(width - 1, xMin)),
        Math.max(0, Math.min(height - 1, yMin)),
    ];
}

function effective(spec: LayerSpec) {
    return (
        (spec.opacity !== undefined && spec.opacity < 1) ||
        (!!spec.blend && spec.blend !== 'normal') ||
        !!spec.blur ||
        (!!spec.motionBlur && spec.motionBlur.distance > 0.5) ||
        !!spec.tint ||
        !!spec.dropShadow ||
        !!spec.clip ||
        !!spec.mask ||
        !!spec.retained ||
        !!spec.holdsText
    );
}

const ORDERLESS: ReadonlySet<Blend> = new Set(['screen', 'add', 'multiply']);

function blendOnly(spec: LayerSpec) {
    return (
        !!spec.blend &&
        ORDERLESS.has(spec.blend) &&
        (spec.opacity === undefined || spec.opacity >= 1) &&
        !spec.blur &&
        !(spec.motionBlur && spec.motionBlur.distance > 0.5) &&
        !spec.tint &&
        !spec.dropShadow &&
        !spec.clip &&
        !spec.mask &&
        !spec.retained &&
        !spec.effectBudget &&
        !spec.holdsText
    );
}

// Loose text keeps its own opacity, so only layered commands are culled.
const invisible = (cmd: DrawCommand) =>
    cmd.kind !== 'group' &&
    !!cmd.layer &&
    (cmd.kind !== 'text' || !!cmd.layer.holdsText) &&
    cmd.layer.opacity !== undefined &&
    cmd.layer.opacity < 1 / 255;

const sharesScene = (a: LayerSpec, b: LayerSpec) =>
    a === b || (a.blend === b.blend && blendOnly(a) && blendOnly(b));

export function collect(commands: DrawCommand[]): Item[] {
    const root: Item[] = [];
    let items = root;
    const parents: Item[][] = [];
    const seen = new Map<string, number>();
    let open: LayerItem | null = null;
    const unique = (key: string) => {
        const uses: number = seen.get(key) ?? 0;
        seen.set(key, uses + 1);
        return uses ? `${key}#${uses}` : key;
    };
    const layerFor = (layer: LayerSpec) => {
        if (!open || !sharesScene(open.layer, layer)) {
            open = {
                layer,
                key: unique(layer.key),
                cmds: [],
                texts: [],
                lotties: [],
            };
            items.push(open);
        }
        return open;
    };
    for (const cmd of commands) {
        if (cmd.kind === 'group') {
            open = null;
            if (cmd.group) {
                const group: GroupItem = {
                    group: cmd.group,
                    key: unique(cmd.group.key),
                    items: [],
                };
                items.push(group);
                parents.push(items);
                items = group.items;
            } else {
                items = parents.pop() ?? root;
            }
            continue;
        }
        if (invisible(cmd)) {
            continue;
        }
        if (cmd.kind === 'lottie') {
            layerFor(
                cmd.layer?.holdsText
                    ? cmd.layer
                    : { key: 'lottie', holdsText: true },
            ).lotties.push(cmd.lottie);
            continue;
        }
        if (cmd.kind === 'text') {
            if (cmd.layer?.holdsText) {
                layerFor(cmd.layer).texts.push(cmd.text);
                continue;
            }
            open = null;
            items.push({ text: cmd.text });
            continue;
        }
        if (!cmd.layer || !effective(cmd.layer)) {
            open = null;
            items.push({ cmd: cmd.layer ? { ...cmd, layer: undefined } : cmd });
            continue;
        }
        layerFor(cmd.layer).cmds.push(cmd);
    }
    return root;
}
