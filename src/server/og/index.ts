import { ACTUATORS, getActuator } from "@/catalog";
import { comparisonDirectory } from "@/catalog/comparison-registry";
import type { Page } from "../agent/page-types";
import { actuatorCard } from "./actuator-card";
import { comparisonCard } from "./comparison-card";
import { type Drawing, draw, drawingVersion } from "./draw";
import { pageCard } from "./page-card";

// Link-preview images, drawn on request from the live catalog. The home,
// startups and investors cards are rendered ahead of time instead
// (frontend/scripts/og-cards) and set as their page's own `image`.

export const OG_PREFIX = "/og";

export type CardPage = Pick<Page, "path" | "title">;

const pairs = new Map(comparisonDirectory(ACTUATORS).map((p) => [p.path, p.ids]));

export function cardFor(page: CardPage): Drawing {
    const model = /^\/actuators\/([^/]+)$/.exec(page.path)?.[1];
    const actuator = model && getActuator(decodeURIComponent(model));
    if (actuator) return actuatorCard(actuator);
    const [a, b] = (pairs.get(page.path) ?? []).map(getActuator);
    return a && b ? comparisonCard(a, b) : pageCard(page);
}

const urls = new Map<string, string>();

// The version is a hash of the card, so a changed card gets a new address and
// link-preview scrapers fetch it again.
export function cardUrl(page: CardPage): string {
    let url = urls.get(page.path);
    if (!url) {
        url = `${OG_PREFIX}${page.path}.jpg?v=${drawingVersion(cardFor(page))}`;
        urls.set(page.path, url);
    }
    return url;
}

const images = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();

// Drawn once per process; a failed drawing is tried again next time.
export function cardImage(page: CardPage): Promise<Uint8Array<ArrayBuffer>> {
    let image = images.get(page.path);
    if (!image) {
        image = draw(cardFor(page));
        images.set(page.path, image);
        image.catch(() => images.delete(page.path));
    }
    return image;
}
