import { expect, test } from "bun:test";
import { companyLogoHtml } from "@/server/agent/html/company-logo";
import { HUMANOID_GUIDE_PATH } from "@/server/agent/humanoid-guide";
import { get } from "./agent-helpers";

test("a self-hosted logo is an image, anything else the maker's initials", () => {
    expect(companyLogoHtml("CubeMars (T-Motor)")).toContain(
        'src="/logos/brands/cubemars',
    );
    expect(companyLogoHtml("CubeMars (T-Motor)")).toContain('alt=""');
    expect(companyLogoHtml("CubeMars (T-Motor)", 20, true)).toContain('alt="CubeMars"');
    expect(companyLogoHtml("ENCOS")).toContain('aria-hidden="true">EN<');
    expect(companyLogoHtml("ENCOS", 16, true)).toContain(
        'role="img" aria-label="ENCOS"',
    );
    expect(companyLogoHtml('<b>"x"')).not.toContain("<b>");
});

test("a wordmark too wide for the tile falls back to the company's short form", () => {
    expect(companyLogoHtml("DAMIAO")).toContain(">DM<");
    expect(companyLogoHtml("DAMIAO", 64)).toContain("<img");
});

test("a rebadged part shows its OEM", () => {
    expect(companyLogoHtml("Waveshare (Feetech OEM)")).toBe(companyLogoHtml("Feetech"));
});

test("server-rendered part rows and comparison cards carry the maker's logo", async () => {
    const guide = await (await get(HUMANOID_GUIDE_PATH)).text();
    const badges =
        guide.match(
            /<span class="brand-badge"[^>]*>(<img|<span) class="company-logo/g,
        ) ?? [];
    expect(badges.length).toBe((guide.match(/class="brand-badge"/g) ?? []).length);
    expect(badges.length).toBeGreaterThan(0);
    for (const path of [
        "/comparisons/cubemars-ak60-6-vs-mjbots-qdd100",
        "/comparisons/cubemars-ak80-9-vs-xiaomi-cybergear",
    ]) {
        const html = await (await get(path)).text();
        expect(html.match(/<img class="company-logo/g)).toHaveLength(2);
    }
});
