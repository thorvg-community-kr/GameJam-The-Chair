import { VIEW, drawModel } from './figures';
import { withGameArt } from './game-art';
import { child, line, rect, smooth } from './kit';
import { liftArrivalLamp, liftCar, liftDoors } from '../../building';
import { doorPanel } from '../../building/meeting-doors';
import { mopBucket } from '../../office/cleaning';
import { officeCopierBody, officeSheet } from '../../office/props';
import { warningLamp } from '../../office/urgent-copier';
import { personalBoxArt } from '../../personal-box';
import { chairWheelBase } from '../../player/chair';
import { ventGrille } from '../../rooftop/duct';
import { cctvModel, placer } from '../../shared/cctv-models';
import { gearItemArt } from '../../sky/gear';
import { robotParrotArt } from '../../sky/robot-parrot';
import { skyBird } from '../../sky/wind';

import type { Frame, Kit } from './kit';
import type { SkyHazard } from '../../../../game/stages/sky/data';
import type { Message } from '../../../../i18n';

/**
 * Every object that made a sound in the game clocks out as itself: each one
 * is drawn by the game's own renderer, shrunk onto the credits stage. `s` is
 * seconds since it tapped the reader (negative while queueing).
 */
type Art = {
    /** Height of its top above its feet (or body centre, for flyers). */
    top: number;
    /** Flyers hover over the floor strip instead of walking on it. */
    flies?: boolean;
    draw: (k: Kit, f: Frame, s: number) => void;
};

/** 0 → 1 → 0 just after the tap: the goodbye moment. */
const goodbye = (s: number) =>
    s <= 0 || s >= 0.45 ? 0 : Math.sin((Math.PI * s) / 0.45);
/** Drooping in the queue, perking up once tapped out. */
const droop = (s: number) => (s < 0 ? 1 : 1 - smooth(s / 0.2));

/** A stage 4 hazard stand-in: the bird renderers read only these fields. */
const hazard = (
    at: [number, number],
    spin: number,
    extra: Partial<SkyHazard> = {},
): SkyHazard => ({
    id: 'credits',
    kind: 'bird',
    x: at[0],
    y: at[1],
    r: 0,
    spin,
    // 0 picks the macaw, the most colourful of the stage 4 birds.
    focusId: 0,
    ...extra,
});

const ART: Partial<Record<Message, Art>> = {
    'credits.sfx.copier': {
        top: 31,
        draw: (k, f, s) =>
            withGameArt(k, child(f, [0, 0], 0, 0.24), [0, -20], (ctx) =>
                officeCopierBody(ctx, 0, 0, goodbye(s) > 0, s),
            ),
    },
    'credits.sfx.paper': {
        top: 16,
        draw: (k, f, s) => {
            const flutter = s < 0 ? 0.08 * Math.sin(s * 5) : 0.5 * goodbye(s);
            withGameArt(
                k,
                child(child(f, [0, -8], flutter), [0, 0], 0, 1.3),
                [0, 0],
                (ctx) => officeSheet(ctx, ctx.C.paper),
            );
        },
    },
    'credits.sfx.water': {
        top: 31,
        draw: (k, f, s) =>
            withGameArt(k, child(f, [0, 0], 0, 0.42), [0, 7], (ctx, at) =>
                mopBucket(ctx, at, f.rot - 0.25 * goodbye(s), 1),
            ),
    },
    'credits.sfx.typing': {
        top: 9,
        draw: (k, f, s) =>
            withGameArt(k, child(f, [0, 0], 0, 0.55), [0, 6], (ctx) =>
                gearItemArt(
                    ctx,
                    'keyboard',
                    hazard([0, 0], s * (goodbye(s) > 0 ? 6 : 1.5), {
                        kind: 'gear',
                    }),
                ),
            ),
    },
    'credits.sfx.chair': {
        top: 18,
        draw: (k, f, s) =>
            withGameArt(k, child(f, [0, 0], 0, 0.5), [0, 31], (ctx) =>
                chairWheelBase(ctx, ctx.C.steel, s * 9),
            ),
    },
    'credits.sfx.chime': {
        top: 35,
        draw: (k, f, s) =>
            withGameArt(k, child(f, [0, 0], 0, 0.13), [0, 420], (ctx) => {
                liftCar(ctx, 0, 0);
                liftDoors(ctx, 0, 0.6 * goodbye(s));
                liftArrivalLamp(ctx, 0, 162, s < 0 ? 0 : s + 0.2);
            }),
    },
    'credits.sfx.door': {
        top: 33,
        draw: (k, f, s) =>
            withGameArt(k, child(f, [0, 0], 0, 0.14), [0, 419], (ctx) =>
                doorPanel(ctx, 0, 0.4 * goodbye(s)),
            ),
    },
    'credits.sfx.impact': {
        top: 24,
        draw: (k, f, s) => {
            const thud = goodbye(s);
            const squash = child(f, [0, 0], 0, [
                1 + 0.12 * thud,
                1 - 0.12 * thud,
            ]);
            withGameArt(k, child(squash, [0, 0], 0, 0.26), [62, 56], (ctx) =>
                personalBoxArt(ctx),
            );
        },
    },
    'credits.sfx.wind': {
        top: 38,
        draw: (k, f, s) =>
            withGameArt(k, child(f, [0, 0], 0, 0.55), [-7, 30], (ctx) =>
                ventGrille(ctx, 0, 0, {
                    kind: goodbye(s) > 0 ? 'blow' : 'idle',
                    age: Math.max(0, s),
                }),
            ),
    },
    'credits.sfx.wings': {
        top: 12,
        flies: true,
        draw: (k, f, s) =>
            withGameArt(k, child(f, [0, 0], 0, 0.42), [0, 0], (ctx, at) =>
                skyBird(ctx, hazard(at, s * 14)),
            ),
    },
    'credits.sfx.parrot': {
        top: 12,
        flies: true,
        draw: (k, f, s) =>
            // The white robot, as in stage 4 (#157).
            withGameArt(k, child(f, [0, 0], 0, 0.32), [0, 0], (ctx, at) =>
                robotParrotArt(ctx, hazard(at, s * 12), 'liquid', {
                    eyeBlur: false,
                }),
            ),
    },
    'credits.sfx.shutter': {
        top: 22,
        draw: (k, f, s) =>
            drawModel(
                k,
                f,
                { at: [0, -13], scale: 0.75, view: VIEW.front, lift: 3 },
                (view) => {
                    const snap = goodbye(s);
                    cctvModel(
                        view,
                        'ptz',
                        placer([0, 15, 0], -0.5 + 0.3 * snap, 1),
                    );
                },
            ),
    },
    'credits.sfx.fail': {
        top: 26,
        draw: (k, f, s) =>
            withGameArt(k, child(f, [0, 0], 0, 1), [0, 16], (ctx) =>
                warningLamp(ctx, 0, 0, goodbye(s) > 0, s),
            ),
    },
};

/** Height of the object's top above its feet, in stage units (negative is up). */
export const commuterTop = (object: Message): number =>
    -(ART[object]?.top ?? 24);

/** Whether the object flies past the reader instead of walking. */
export const commuterFlies = (object: Message): boolean =>
    ART[object]?.flies ?? false;

/** The access card everyone wears: a short thin strap and a small card on top. */
function accessCard(k: Kit, f: Frame, top: number, s: number) {
    const swing = 0.25 * Math.sin(s * 6);
    const strap = child(f, [0, top], swing);
    line(
        k,
        strap,
        [
            [-1.6, 0],
            [0, -3.5],
            [1.6, 0],
        ],
        ['#7fb4ff', 0.5],
    );
    rect(k, strap, [-3, -7.6, 6, 4.2, 0.6], '#f4ead5');
    rect(k, strap, [-3, -7.6, 6, 1.4, 0.6], '#ffb547');
}

/** One commuter standing on `f` (its feet): slumped in the queue, perky after its tap. */
export function drawCommuter(
    k: Kit,
    f: Frame,
    object: Message,
    s: number,
): void {
    const art = ART[object];
    if (!art) {
        return;
    }
    const slump = art.flies ? 0 : droop(s);
    const body = child(f, [0, 0], -0.1 * slump, [1, 1 - 0.1 * slump]);
    art.draw(k, body, s);
    accessCard(k, body, -art.top, s);
}
