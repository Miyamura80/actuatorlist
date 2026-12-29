import { describe, expect, test } from "bun:test";
import { METAL_REGIONS, regionShare } from "@/supply-chain/metals/regions";
import { get, getMarkdown } from "./agent-helpers";

describe("/metals/<region> pages and twins", () => {
    test("every region serves HTML, a markdown twin and a sitemap entry", async () => {
        const sitemap = await (await get("/sitemap.xml")).text();
        for (const r of METAL_REGIONS) {
            const path = `/metals/${r.slug}`;
            const res = await get(path);
            expect(res.status).toBe(200);
            const html = await res.text();
            expect(html).toContain(`<title>Magnet metals: ${r.name}`);
            // The region map is drawn on the server, before the bundle loads.
            expect(html).toContain(`aria-label="${r.name}: rare earth mines`);
            for (const twin of [await get(`${path}.md`), await getMarkdown(path)]) {
                expect(twin.status).toBe(200);
                const md = await twin.text();
                for (const h of [
                    "## Share of world supply",
                    "## Mine production and reserves",
                    "## Who leads, by stage",
                    "## Mines and plants",
                    "## Policy",
                    "## Other regions",
                ])
                    expect(md).toContain(h);
            }
            expect(sitemap).toContain(path);
        }
    });

    test("an unknown region is a 404", async () => {
        expect((await get("/metals/atlantis")).status).toBe(404);
        expect((await get("/metals/atlantis.md")).status).toBe(404);
    });

    test("region content comes from the shared datasets", async () => {
        const china = await (await get("/metals/china.md")).text();
        expect(china).toContain("| Magnets | ~94%[^");
        // Who leads: China's quota split, US magnet capacity.
        expect(china).toMatch(
            /2024 rare earth mining quota, share of China: \[China Northern Rare Earth[^\]]*\]\([^)]*\) 🇨🇳 70%/,
        );
        const us = await (await get("/metals/us.md")).text();
        expect(us).toContain(
            "Operating sintered NdFeB capacity, share of those listed: [Noveon Magnetics]",
        );
        const sea = await (await get("/metals/seasia.md")).text();
        expect(sea).toContain("Lynas Malaysia advanced materials plant");
        expect(sea).toContain("| 🇲🇾 Malaysia |");
        const india = await (await get("/metals/india.md")).text();
        expect(india).toContain(
            "Rs 7,280 crore scheme for sintered rare earth magnets",
        );
        expect(india).toContain("IREL rare earth permanent magnet plant");
        const metals = await (await get("/metals.md")).text();
        expect(metals).toContain("### By region");
        expect(metals).toContain("/metals/europe");
    });

    test("a region outside a source's split is not named, never zero", () => {
        const japan = METAL_REGIONS.find((r) => r.slug === "japan");
        if (!japan) throw new Error("japan region missing");
        expect(regionShare(japan, "nd", "magnet").kind).toBe("unnamed");
        expect(regionShare(japan, "dy", "mining").kind).toBe("gap");
    });

    test("a region's mining share counts members the stage split folds into other", () => {
        const seasia = METAL_REGIONS.find((r) => r.slug === "seasia");
        if (!seasia) throw new Error("no seasia");
        // USGS 2025: Indonesia 44,000 t and the Philippines 3,700 t of 310,000 t.
        const co = regionShare(seasia, "co", "mining");
        expect(co.kind).toBe("named");
        if (co.kind === "named") expect(co.share).toBeCloseTo(47700 / 310000, 6);
    });

    test("cobalt refining is summed from the full USGS list, Finland first in Europe", async () => {
        const at = (slug: string) => {
            const r = METAL_REGIONS.find((x) => x.slug === slug);
            if (!r) throw new Error(`no ${slug}`);
            return regionShare(r, "co", "separation");
        };
        // USGS 2023, t of 180,000: Finland, Norway, Belgium, France; Indonesia.
        const share = (slug: string) => {
            const s = at(slug);
            return s.kind === "named" ? s.share * 180000 : null;
        };
        expect(share("china")).toBeCloseTo(147000, 3);
        expect(share("japan")).toBeCloseTo(3800, 3);
        const eu = at("europe");
        if (eu.kind !== "named") throw new Error("europe not named");
        expect(eu.share).toBeCloseTo((10627 + 3500 + 700 + 127) / 180000, 6);
        const sea = at("seasia");
        if (sea.kind !== "named") throw new Error("seasia not named");
        expect(sea.share).toBeCloseTo(400 / 180000, 6);
        expect(await (await get("/metals/seasia.md")).text()).toContain("~0.2%[^");
        // The source lists no US refinery output, which is not a gap.
        expect(at("us").kind).toBe("unlisted");
        expect(await (await get("/metals/us.md")).text()).toContain("none listed[^");
        // USGS marks India NA: possible output it could not estimate.
        expect(at("india").kind).toBe("unknown");
        const india = await (await get("/metals/india.md")).text();
        expect(india).toContain("unknown; output possible but not estimated[^");
        expect(india).not.toContain("none listed");
    });
});
