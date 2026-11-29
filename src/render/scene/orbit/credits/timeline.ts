import { ORBIT_ENDING } from '../ending-timeline';

/** Seconds from the start of the credits at which each cut begins. */
export const CREDIT_CUTS = {
    badges: 0,
    shock: 4.8,
    pat: 8,
    coworkers: 10,
    playlist: 23,
    fonts: 31,
    thanks: 37,
    clockout: 43,
    end: 48,
} as const;
export type CreditCut = Exclude<keyof typeof CREDIT_CUTS, 'end'>;
const ORDER: CreditCut[] = [
    'badges',
    'shock',
    'pat',
    'coworkers',
    'playlist',
    'fonts',
    'thanks',
    'clockout',
];

/** Ending seconds when the last cut is over. */
export const CREDITS_END = ORBIT_ENDING.credits + CREDIT_CUTS.end;
/** The presentation closes the credits as soon as the last cut is over. */
export const CREDITS_CLOSE = CREDITS_END;

/** Ending seconds of a beat given in seconds since the credits started. */
export const creditAt = (seconds: number): number =>
    ORBIT_ENDING.credits + seconds;

/**
 * The cut on screen and the seconds since it began, as a pure function of
 * ending time. After the closing jump the last frame holds while it fades.
 */
export function creditCut(t: number): { cut: CreditCut; u: number } | null {
    if (t < ORBIT_ENDING.credits) {
        return null;
    }
    const c = Math.min(t - ORBIT_ENDING.credits, CREDIT_CUTS.end);
    const cut = ORDER.filter((name) => c >= CREDIT_CUTS[name]).at(-1)!;
    return { cut, u: c - CREDIT_CUTS[cut] };
}
