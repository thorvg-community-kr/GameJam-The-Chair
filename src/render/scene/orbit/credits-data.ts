import type { Message } from '../../../i18n';

/** A person on the team, and the duties stamped on their employee badge. */
export type CreditPerson = { name: string; roles: readonly Message[] };
/** A background track, labelled by the stage chip it plays under. */
export type CreditTrack = {
    stage: string;
    /** A translated chip used instead of `stage`, such as "CREDITS". */
    chip?: Message;
    title: string;
    /** A translated note after the title, such as "reprise". */
    note?: Message;
    /** Null when the source is not known yet; only the title shows. */
    author: string | null;
    source: string;
    licence: string;
};
/** Where in the game a sound's object lives; the commuters leave in these waves. */
export type CreditWave = 'office' | 'building' | 'sky' | 'reader';
/** A sound-effect source: the in-game object, its author and where it came from. */
export type CreditSound = {
    object: Message;
    author: string;
    site: string;
    licence: string;
    wave: CreditWave;
};
export type CreditFont = { name: string; prop: Message };

export type Credits = {
    company: string;
    people: readonly CreditPerson[];
    music: readonly CreditTrack[];
    sounds: readonly CreditSound[];
    fonts: readonly CreditFont[];
    fontLicence: string;
    thanks: readonly string[];
};

const ROLES: readonly Message[] = [
    'credits.role.design',
    'credits.role.code',
    'credits.role.art',
    'credits.role.sound',
];
const CC0 = 'CC0';
const OGA = 'OpenGameArt';
const FREESOUND = 'Freesound';
const SFXMINT = 'SFXMint';
const MILDLY = 'Mildly Useless';

/** Everything the clock-out credits show; labels are i18n messages, names stay as written. */
export const CREDITS: Credits = {
    company: 'THE CHAIR Inc.',
    people: [
        { name: 'leedonggyu1848', roles: ROLES },
        { name: 'juyonLee00', roles: ROLES },
    ],
    music: [
        {
            stage: 'TITLE',
            title: 'Cyberpunk Beauty',
            author: 'Tarush Singhal',
            source: OGA,
            licence: CC0,
        },
        {
            stage: '1-2',
            title: 'Two Left Socks',
            author: 'congusbongus',
            source: OGA,
            licence: CC0,
        },
        {
            stage: '3',
            title: 'Sunset Walk',
            author: 'KiluaBoy',
            source: OGA,
            licence: CC0,
        },
        {
            stage: '4',
            title: 'Once Upon a Time',
            author: 'TAD',
            source: OGA,
            licence: CC0,
        },
        {
            stage: '5',
            title: 'Synthwave House Loop',
            author: 'Fupi',
            source: OGA,
            licence: CC0,
        },
        {
            stage: 'END',
            title: 'Up in the Sky',
            author: 'Memoraphile',
            source: OGA,
            licence: CC0,
        },
        {
            // The credits reprise the stage 1-2 song.
            stage: 'CREDITS',
            chip: 'credits.chip',
            title: 'Two Left Socks',
            note: 'credits.reprise',
            author: 'congusbongus',
            source: OGA,
            licence: CC0,
        },
    ],
    // In the order the game meets them; the commuters clock out in this order.
    sounds: [
        {
            object: 'credits.sfx.copier',
            author: 'Noetech',
            site: FREESOUND,
            licence: CC0,
            wave: 'office',
        },
        {
            object: 'credits.sfx.paper',
            author: 'waterboy920',
            site: FREESOUND,
            licence: CC0,
            wave: 'office',
        },
        {
            object: 'credits.sfx.water',
            author: 'LPA134',
            site: FREESOUND,
            licence: CC0,
            wave: 'office',
        },
        {
            object: 'credits.sfx.typing',
            author: SFXMINT,
            site: SFXMINT,
            licence: CC0,
            wave: 'office',
        },
        {
            object: 'credits.sfx.chair',
            author: 'SpliceSound',
            site: FREESOUND,
            licence: CC0,
            wave: 'office',
        },
        {
            object: 'credits.sfx.chime',
            author: SFXMINT,
            site: SFXMINT,
            licence: CC0,
            wave: 'building',
        },
        {
            object: 'credits.sfx.door',
            author: SFXMINT,
            site: SFXMINT,
            licence: CC0,
            wave: 'building',
        },
        {
            object: 'credits.sfx.impact',
            author: SFXMINT,
            site: SFXMINT,
            licence: CC0,
            wave: 'building',
        },
        {
            object: 'credits.sfx.wind',
            author: 'sqeeeek',
            site: FREESOUND,
            licence: CC0,
            wave: 'building',
        },
        {
            object: 'credits.sfx.wings',
            author: 'IENBA',
            site: FREESOUND,
            licence: CC0,
            wave: 'sky',
        },
        {
            object: 'credits.sfx.parrot',
            author: SFXMINT,
            site: SFXMINT,
            licence: CC0,
            wave: 'sky',
        },
        {
            object: 'credits.sfx.shutter',
            author: 'Flem0527',
            site: FREESOUND,
            licence: CC0,
            wave: 'sky',
        },
        {
            object: 'credits.sfx.fail',
            author: MILDLY,
            site: MILDLY,
            licence: CC0,
            wave: 'sky',
        },
        {
            object: 'credits.sfx.access',
            author: SFXMINT,
            site: SFXMINT,
            licence: CC0,
            wave: 'reader',
        },
    ],
    fonts: [
        { name: 'Black Han Sans', prop: 'credits.font.sign' },
        { name: 'Do Hyeon', prop: 'credits.font.nameplate' },
        { name: 'Jua', prop: 'credits.font.bubble' },
    ],
    fontLicence: 'SIL OFL 1.1',
    thanks: ['ThorVG Community'],
};
