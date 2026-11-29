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
/**
 * A sound-effect source: the in-game object, the noise it makes and who to
 * credit. `author` is the person who recorded it, or null when the site
 * itself made it; then the site's page title (with its catalogue `number`)
 * is shown.
 */
export type CreditSound = {
    object: Message;
    says: Message;
    site: string;
    licence: string;
    wave: CreditWave;
} & (
    | { author: string; title?: undefined; number?: undefined }
    | { author: null; title: string; number?: string }
);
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
            says: 'credits.says.copier',
            author: 'Noetech',
            site: FREESOUND,
            licence: CC0,
            wave: 'office',
        },
        {
            object: 'credits.sfx.paper',
            says: 'credits.says.paper',
            author: 'waterboy920',
            site: FREESOUND,
            licence: CC0,
            wave: 'office',
        },
        {
            object: 'credits.sfx.water',
            says: 'credits.says.water',
            author: 'LPA134',
            site: FREESOUND,
            licence: CC0,
            wave: 'office',
        },
        {
            object: 'credits.sfx.typing',
            says: 'credits.says.typing',
            author: null,
            title: 'Laptop Soft Keyboard Typing 63',
            number: '63',
            site: SFXMINT,
            licence: CC0,
            wave: 'office',
        },
        {
            object: 'credits.sfx.chair',
            says: 'credits.says.chair',
            author: 'SpliceSound',
            site: FREESOUND,
            licence: CC0,
            wave: 'office',
        },
        {
            object: 'credits.sfx.chime',
            says: 'credits.says.chime',
            author: null,
            title: 'Positive Notification Chime 75',
            number: '75',
            site: SFXMINT,
            licence: CC0,
            wave: 'building',
        },
        {
            object: 'credits.sfx.door',
            says: 'credits.says.door',
            author: null,
            title: 'Soft Latch Door Closing 15',
            number: '15',
            site: SFXMINT,
            licence: CC0,
            wave: 'building',
        },
        {
            object: 'credits.sfx.impact',
            says: 'credits.says.impact',
            author: null,
            title: 'Dull Wall Thud 82',
            number: '82',
            site: SFXMINT,
            licence: CC0,
            wave: 'building',
        },
        {
            object: 'credits.sfx.wind',
            says: 'credits.says.wind',
            author: 'sqeeeek',
            site: FREESOUND,
            licence: CC0,
            wave: 'building',
        },
        {
            object: 'credits.sfx.wings',
            says: 'credits.says.wings',
            author: 'IENBA',
            site: FREESOUND,
            licence: CC0,
            wave: 'sky',
        },
        {
            object: 'credits.sfx.parrot',
            says: 'credits.says.parrot',
            author: null,
            title: 'Loud Parrot Squawk 04',
            number: '04',
            site: SFXMINT,
            licence: CC0,
            wave: 'sky',
        },
        {
            object: 'credits.sfx.shutter',
            says: 'credits.says.shutter',
            author: 'Flem0527',
            site: FREESOUND,
            licence: CC0,
            wave: 'sky',
        },
        {
            object: 'credits.sfx.fail',
            says: 'credits.says.fail',
            author: null,
            title: 'Error Buzz',
            site: MILDLY,
            licence: CC0,
            wave: 'sky',
        },
        {
            object: 'credits.sfx.access',
            says: 'credits.says.access',
            author: null,
            title: 'Keycard Swipe Access Granted 01',
            number: '01',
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

/** Who the reader screen credits: the recordist, or the site's own title. */
export const soundHolder = (sound: CreditSound): string =>
    sound.author ?? sound.title;

/** The site tag, with the catalogue number unless the title already says it. */
export function soundTag(sound: CreditSound): string {
    const { number, title } = sound;
    return number && !title.endsWith(number)
        ? `${sound.site} #${number}`
        : sound.site;
}
