import { describe, expect, test } from "bun:test";
import { investorsCard } from "@/investors-card";
import { HOME_CARD } from "@/server/agent/og-cards/home-card";
import home from "@/server/agent/og-cards/image.json";
import investors from "@/server/agent/og-cards/investors.json";
import startups from "@/server/agent/og-cards/startups.json";
import { STARTUPS } from "@/startups";
import { startupsCard } from "@/startups-card";
import { get } from "./agent-helpers";

const CARDS = [
    { name: "image", page: "/", stamp: home, live: HOME_CARD },
    { name: "investors", page: "/investors", stamp: investors, live: investorsCard() },
    { name: "startups", page: "/startups", stamp: startups, live: startupsCard() },
];

describe.each(CARDS)("link-preview card og-$name", ({ name, page, stamp, live }) => {
    const path = `/og-${name}.png?v=${stamp.version}`;

    test("is the preview of its page, and is served", async () => {
        const html = await (await get(page)).text();
        const url = `https://actuatorlist.com${path}`;
        expect(html).toContain(`<meta property="og:image" content="${url}">`);
        expect(html).toContain(`<meta name="twitter:image" content="${url}">`);
        const card = await get(path);
        expect(card.status).toBe(200);
        expect(card.headers.get("content-type")).toBe("image/png");
        // The version is the image's hash, so a new image always gets a new URL.
        const hash = new Bun.CryptoHasher("sha256").update(await card.arrayBuffer());
        expect(hash.digest("hex").slice(0, 8)).toBe(stamp.version);
    });

    // If this fails, the data on the card changed: render it again with
    //   bun frontend/scripts/og-cards/render.tsx <name>
    test("was rendered from the current data", () => {
        expect(stamp.card as unknown).toEqual(live);
    });
});

test("the API docs carry the site-wide card", async () => {
    const html = await (await get("/docs/api")).text();
    expect(html).toContain(
        `<meta property="og:image" content="https://actuatorlist.com/og-image.png?v=${home.version}">`,
    );
    expect(html).toContain('<meta property="og:title" content="actuatorlist API">');
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
});

test("the startups card counts every company and never sizes an undisclosed one", () => {
    const { count, named, rest } = startupsCard();
    expect(named.length + rest.count).toBe(count);
    const hidden = STARTUPS.map((s) => ({ ...s, raisedUsd: null }));
    expect(startupsCard(hidden)).toMatchObject({
        raised: "Undisclosed",
        named: [],
        rest: { count: STARTUPS.length, undisclosed: STARTUPS.length },
    });
});
