import type { DirectoryRecord } from "../directory";

// Helpers shared by the /people record files.

// Source ids in ../sources.ts carry a "people-" prefix.
export const src = (...ids: string[]) => ids.map((id) => `people-${id}`);

// The person's own accounts: the LinkedIn /in/ slug and the X handle. Add one
// only when the profile itself names their employer or work, or their
// organisation tags it; a matching name alone is not enough.
interface Accounts {
    linkedin?: string;
    x?: string;
}

// A person's links, own accounts first, then the page about them.
export function web(
    url: string,
    { linkedin, x }: Accounts = {},
): DirectoryRecord["links"] {
    const links: DirectoryRecord["links"] = [];
    if (linkedin)
        links.push({
            kind: "linkedin",
            url: `https://www.linkedin.com/in/${linkedin}/`,
        });
    if (x) links.push({ kind: "x", url: `https://x.com/${x}` });
    links.push({ kind: "web", url });
    return links;
}
