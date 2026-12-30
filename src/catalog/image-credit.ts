// Credit for a robot photo that did not come from the maker's own product
// page. Creative Commons asks for the author, the licence, a link to the
// original and a note that the photo was changed; author and licence are read
// on source_url.

export const IMAGE_LICENCES = {
    "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
    "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
    "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
    "Public domain": null,
    "Press kit": null,
} as const;

export interface ImageCredit {
    author: string;
    licence: keyof typeof IMAGE_LICENCES;
    source_url: string;
}
