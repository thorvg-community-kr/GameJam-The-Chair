import type { PathCommand } from '../types';

export class PaintChanges {
    private values = new WeakMap<object, Map<string, unknown>>();
    private paths = new WeakMap<object, number[]>();

    pathChanged(target: object, path: PathCommand): boolean {
        let numbers = this.paths.get(target);
        if (!numbers) {
            numbers = [];
            this.paths.set(target, numbers);
        }
        const { points, curves } = path;
        const curveCount = curves?.length ?? 0;
        const open = path.open ? 1 : 0;
        let different =
            numbers[0] !== points.length ||
            numbers[1] !== curveCount ||
            numbers[2] !== open;
        numbers[0] = points.length;
        numbers[1] = curveCount;
        numbers[2] = open;
        let index = 3;
        for (const point of points) {
            if (
                numbers[index] !== point[0] ||
                numbers[index + 1] !== point[1]
            ) {
                different = true;
            }
            numbers[index++] = point[0];
            numbers[index++] = point[1];
        }
        if (curves) {
            for (const curve of curves) {
                for (const value of curve) {
                    if (numbers[index] !== value) {
                        different = true;
                    }
                    numbers[index++] = value;
                }
            }
        }
        if (numbers.length !== index) {
            numbers.length = index;
        }
        return different;
    }

    paintChanged(target: object, path: PathCommand): boolean {
        const { fill, stroke, trim, blend } = path;
        return this.changed(
            target,
            'paint',
            stroke || trim || blend ? [fill, stroke, trim, blend] : fill,
        );
    }

    changed(target: object, property: string, value: unknown): boolean {
        let previous = this.values.get(target);
        if (!previous) {
            previous = new Map();
            this.values.set(target, previous);
        }
        if (previous.has(property) && same(previous.get(property), value)) {
            return false;
        }
        previous.set(property, snapshot(value));
        return true;
    }
}

// Structural compare and copy with JSON semantics (undefined object fields are
// absent), so per-frame checks allocate nothing until a value really changes.
function same(a: unknown, b: unknown): boolean {
    if (a === b) {
        return true;
    }
    if (!isObject(a) || !isObject(b)) {
        return Number.isNaN(a) && Number.isNaN(b);
    }
    const list = Array.isArray(a);
    if (list !== Array.isArray(b)) {
        return false;
    }
    return list
        ? sameList(a as unknown[], b as unknown[])
        : sameRecord(
              a as Record<string, unknown>,
              b as Record<string, unknown>,
          );
}

function isObject(value: unknown): value is object {
    return typeof value === 'object' && value !== null;
}

function sameList(a: unknown[], b: unknown[]): boolean {
    if (a.length !== b.length) {
        return false;
    }
    for (let i = 0; i < a.length; i++) {
        if (!same(a[i], b[i])) {
            return false;
        }
    }
    return true;
}

function sameRecord(
    a: Record<string, unknown>,
    b: Record<string, unknown>,
): boolean {
    for (const key in a) {
        if (!same(a[key], b[key])) {
            return false;
        }
    }
    for (const key in b) {
        if (a[key] === undefined && b[key] !== undefined) {
            return false;
        }
    }
    return true;
}

function snapshot(value: unknown): unknown {
    if (typeof value !== 'object' || value === null) {
        return value;
    }
    if (Array.isArray(value)) {
        return value.map(snapshot);
    }
    const copy: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(value)) {
        if (field !== undefined) {
            copy[key] = snapshot(field);
        }
    }
    return copy;
}

export function needsUpdate(
    changes: PaintChanges | null,
    target: object,
    property: string,
    value: unknown,
): boolean {
    return changes?.changed(target, property, value) ?? true;
}
