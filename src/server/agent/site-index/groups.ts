import {
    FOOTER_GROUPS,
    FOOTER_MORE,
    PUBLIC_LINKS,
    headerMenus,
} from "../../../public-navigation";
import { SITE_DOCUMENTS, type SiteEntry } from "./documents";

// Groups for /index, worked out from the page registry and the navigation so a
// new page lands here on its own:
//   - pages that share a first path segment ("/metals", "/metals/us") form a
//     folder, whatever they are;
//   - every other page goes to the section its navigation link sits in;
//   - a page with no navigation link goes to "More".

export interface IndexGroup {
    label: string;
    folder: boolean;
    entries: SiteEntry[];
}

const firstSegment = (path: string) => `/${path.split("/")[1] ?? ""}`;

function footerPaths(label: string): string[] {
    return [...FOOTER_GROUPS, ...FOOTER_MORE]
        .filter((g) => g.label === label)
        .flatMap((g) => g.links.map(([href]) => href));
}

// Section label and its paths, in navigation order.
function navSections(): { label: string; paths: string[] }[] {
    return [
        {
            label: "Catalog",
            paths: [...PUBLIC_LINKS.map(([href]) => href), ...footerPaths("Catalog")],
        },
        // A menu with several columns is one section under the menu's own name:
        // a column label such as "Chain" says little without it.
        ...headerMenus().map((menu) => ({
            label: (menu.groups.length === 1 && menu.groups[0]?.label) || menu.label,
            paths: menu.groups.flatMap((g) => g.links.map((l) => l.href)),
        })),
        {
            label: "Agents and docs",
            paths: [...footerPaths("Agents"), ...SITE_DOCUMENTS.map((d) => d.path)],
        },
        { label: "About", paths: footerPaths("Project") },
    ];
}

export function siteIndexGroups(pages: readonly SiteEntry[]): IndexGroup[] {
    const segments = Map.groupBy(pages, (p) => firstSegment(p.path));
    const folders: IndexGroup[] = [];
    const loose = new Map<string, SiteEntry>();
    for (const [label, entries] of segments) {
        if (entries.length > 1) {
            entries.sort((a, b) => a.path.localeCompare(b.path));
            folders.push({ label, folder: true, entries });
        } else for (const e of entries) loose.set(e.path, e);
    }
    folders.sort((a, b) => a.label.localeCompare(b.label));
    for (const doc of SITE_DOCUMENTS) loose.set(doc.path, doc);

    // Taking an entry out of `loose` keeps a page linked twice to one section.
    const take = (path: string): SiteEntry[] => {
        const entry = loose.get(path);
        loose.delete(path);
        return entry ? [entry] : [];
    };
    const sections = navSections().map(({ label, paths }) => ({
        label,
        folder: false,
        entries: paths.flatMap(take),
    }));
    const more = { label: "More", folder: false, entries: [...loose.values()] };
    return [...folders, ...sections, more].filter((g) => g.entries.length > 0);
}
