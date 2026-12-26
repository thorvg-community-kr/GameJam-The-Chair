const RESOLUTIONS = ['auto', 'native', '960', '1280', '1920', '2560'] as const;
const STORAGE_KEY = 'the-chair-resolution';

export type Resolution = (typeof RESOLUTIONS)[number];

export function parseResolution(raw: string | null): Resolution {
    return RESOLUTIONS.find((option) => option === raw) ?? 'auto';
}

export function loadResolution(): Resolution {
    try {
        return parseResolution(localStorage.getItem(STORAGE_KEY));
    } catch {
        return 'auto';
    }
}

export function saveResolution(resolution: Resolution): void {
    try {
        localStorage.setItem(STORAGE_KEY, resolution);
    } catch {}
}
