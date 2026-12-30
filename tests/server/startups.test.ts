import { expect, test } from "bun:test";
import stamp from "@/server/agent/og-cards/startups.json";
import { STARTUPS } from "@/startups";
import { startupsCard } from "@/startups-card";
import { get } from "./agent-helpers";

const CARD = `/og-startups.png?v=${stamp.version}`;

test("/startups previews with its own card, which is served", async () => {
    const html = await (await get("/startups")).text();
    const url = `https://actuatorlist.com${CARD}`;
    expect(html).toContain(`<meta property="og:image" content="${url}">`);
    expect(html).toContain(`<meta name="twitter:image" content="${url}">`);
    const card = await get(CARD);
    expect(card.status).toBe(200);
    expect(card.headers.get("content-type")).toBe("image/png");
    // The version is the image's hash, so a new image always gets a new URL.
    const hash = new Bun.CryptoHasher("sha256").update(await card.arrayBuffer());
    expect(hash.digest("hex").slice(0, 8)).toBe(stamp.version);
});

// If this fails, the startup data changed: render the card again with
//   bun frontend/scripts/og-cards/render.tsx startups
test("the /startups card was rendered from the current data", () => {
    expect(stamp.card).toEqual(startupsCard());
});

test("the card counts every company and never sizes an undisclosed one", () => {
    const { count, named, rest } = startupsCard();
    expect(named.length + rest.count).toBe(count);
    const hidden = STARTUPS.map((s) => ({ ...s, raisedUsd: null }));
    expect(startupsCard(hidden)).toMatchObject({
        raised: "Undisclosed",
        named: [],
        rest: { count: STARTUPS.length, undisclosed: STARTUPS.length },
    });
});
