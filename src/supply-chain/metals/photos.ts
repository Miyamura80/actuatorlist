import type { MetalId } from "./elements";
import records from "./photos.json";

// A real photo of each metal, self-hosted and openly licensed. Author and
// licence were read on the image's own page (sourceUrl). The credit must stay
// visible wherever a photo is shown: CC BY asks for the author, the licence
// and a note that the image was changed (cropped).

export const PHOTO_LICENCES = {
    "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
} as const;

export interface MetalPhoto {
    // Served URL; the file is under frontend/public at the same path.
    path: string;
    alt: string;
    sourceUrl: string;
    author: string;
    authorUrl: string;
    licence: keyof typeof PHOTO_LICENCES;
    // ISO date the source page was read.
    retrieved: string;
    // Square cut from the original, as fractions of its width.
    crop: { left: number; top: number; size: number };
}

export const METAL_PHOTOS = records as Record<MetalId, MetalPhoto>;
