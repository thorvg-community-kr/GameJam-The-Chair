import { drawBadges, drawPat, drawShock } from './credits/badges';
import { drawClockout } from './credits/clockout';
import { drawCoworkers } from './credits/coworkers';
import { drawFonts } from './credits/fonts';
import { createKit } from './credits/kit';
import { drawPlaylist } from './credits/playlist';
import { drawThanks } from './credits/thanks';
import { creditCut } from './credits/timeline';

import type { Kit } from './credits/kit';
import type { CreditCut } from './credits/timeline';
import type { RenderCtx } from '../../context';

export {
    CREDIT_CUTS,
    CREDITS_CLOSE,
    CREDITS_END,
    creditAt,
    creditCut,
} from './credits/timeline';

const CUTS: Record<CreditCut, (k: Kit, u: number) => void> = {
    badges: drawBadges,
    shock: drawShock,
    pat: drawPat,
    coworkers: drawCoworkers,
    playlist: drawPlaylist,
    fonts: drawFonts,
    thanks: drawThanks,
    clockout: drawClockout,
};

/** Cuts that keep the two specks from the ultra-wide shot behind them. */
export const creditsKeepSpecks = (t: number): boolean =>
    creditCut(t)?.cut === 'badges';

/**
 * The clock-out credits: six hard-cut gags, each a pure function of ending
 * time drawn over the epilogue's earth backdrop.
 */
export function drawCredits(ctx: RenderCtx, t: number): void {
    const at = creditCut(t);
    if (!at) {
        return;
    }
    CUTS[at.cut](createKit(ctx), at.u);
}
