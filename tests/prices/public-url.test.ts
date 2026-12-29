import { describe, expect, test } from "bun:test";
import { readPage } from "../../scripts/price-snapshot/extract";
import { PoliteFetcher, RobotsDenied } from "../../scripts/price-snapshot/fetch";
import {
    AddressRefused,
    assertPublicUrl,
    isPublicAddress,
} from "../../scripts/price-snapshot/public-url";
import { causeOf } from "../../scripts/price-snapshot/report";
import { runSnapshot } from "../../scripts/price-snapshot/snapshot";

// The collector must not be led to a private host. No test touches the
// network: names resolve from a map and answers come from another.

const SHOP = "https://shop.example.com";
const PAGE = `${SHOP}/products/motor`;
const PUBLIC = "93.184.216.34";

const redirect = (location: string) => () =>
    new Response("", { status: 302, headers: { location } });

function mocked(
    pages: Record<string, () => Response>,
    hosts: Record<string, string[]> = {},
) {
    const asked: string[] = [];
    const waits: number[] = [];
    const fetcher = new PoliteFetcher({
        delayMs: 0,
        resolve: async (host) => hosts[host] ?? [PUBLIC],
        sleep: async (ms) => {
            waits.push(ms);
        },
        fetchImpl: async (url) => {
            asked.push(url);
            return pages[url]?.() ?? new Response("", { status: 404 });
        },
    });
    return { fetcher, asked, waits };
}

describe("public addresses", () => {
    test("private, local and reserved ranges are refused", () => {
        for (const a of [
            "0.0.0.0",
            "10.1.2.3",
            "100.64.0.1",
            "127.0.0.1",
            "169.254.169.254",
            "172.16.0.1",
            "172.31.255.255",
            "192.0.2.1",
            "192.168.1.1",
            "198.18.0.1",
            "203.0.113.9",
            "224.0.0.1",
            "255.255.255.255",
            "::",
            "::1",
            "fe80::1",
            "fc00::1",
            "fd12::1",
            "ff02::1",
            "::ffff:127.0.0.1",
            "::ffff:a9fe:a9fe",
            "64:ff9b::7f00:1",
            "2001:db8::1",
            "2002:7f00:1::",
            "not an address",
        ])
            expect([a, isPublicAddress(a)]).toEqual([a, false]);
    });

    test("public addresses next to those ranges pass", () => {
        for (const a of [
            PUBLIC,
            "172.15.0.1",
            "172.32.0.1",
            "100.128.0.1",
            "2606:4700::1111",
            "2001:4860:4860::8888",
        ])
            expect([a, isPublicAddress(a)]).toEqual([a, true]);
    });

    test("URLs: scheme, credentials, literal and odd spellings", async () => {
        const resolve = async () => [PUBLIC];
        for (const url of [
            "file:///etc/passwd",
            "ftp://shop.example.com/x",
            "data:text/html,x",
            "https://user:pw@shop.example.com/",
            "http://localhost:3000/",
            "http://localhost./",
            "http://a.localhost/",
            "http://127.0.0.1/",
            "http://2130706433/",
            "http://0x7f.1/",
            "http://169.254.169.254/latest/meta-data/",
            "http://[::1]/",
            "http://[::ffff:169.254.169.254]/",
        ])
            await expect(assertPublicUrl(url, resolve)).rejects.toBeInstanceOf(
                AddressRefused,
            );
        await assertPublicUrl(PAGE, resolve);
        await assertPublicUrl(`http://${PUBLIC}/`, resolve);
    });

    test("one private address among the DNS answers is enough to refuse", async () => {
        await expect(
            assertPublicUrl(PAGE, async () => [PUBLIC, "10.0.0.5"]),
        ).rejects.toThrow("resolves to 10.0.0.5, not a public address");
        await expect(assertPublicUrl(PAGE, async () => [])).rejects.toThrow(
            "resolves to no address",
        );
    });
});

describe("requests", () => {
    const inside = "http://intranet.example.com/x";
    const hosts = { "intranet.example.com": ["192.168.0.10"] };

    test("a first URL on a private host is never requested", async () => {
        const { fetcher, asked } = mocked({}, hosts);
        await expect(fetcher.get(inside)).rejects.toBeInstanceOf(AddressRefused);
        expect(asked).toEqual([]);
    });

    test("a page redirect to a private host is refused, without a retry", async () => {
        for (const to of [
            inside,
            "http://169.254.169.254/",
            "file:///etc/passwd",
            "https://u:p@other.example.com/",
        ]) {
            const { fetcher, asked, waits } = mocked({ [PAGE]: redirect(to) }, hosts);
            await expect(fetcher.get(PAGE)).rejects.toBeInstanceOf(AddressRefused);
            expect(asked).toEqual([`${SHOP}/robots.txt`, PAGE]);
            expect(waits).toEqual([]);
        }
    });

    test("a robots.txt redirect to a private host is refused with its cause", async () => {
        const { fetcher, asked } = mocked(
            { [`${SHOP}/robots.txt`]: redirect(inside) },
            hosts,
        );
        await expect(fetcher.get(PAGE)).rejects.toThrow(
            "request not sent to `http://intranet.example.com`: resolves to 192.168.0.10",
        );
        expect(asked).toEqual([`${SHOP}/robots.txt`]);
    });

    test("a product JSON redirect fails the page, not a guess from its HTML", async () => {
        const html = await Bun.file(
            "tests/fixtures/prices/shopify-product.html",
        ).text();
        const { fetcher, asked } = mocked(
            { [PAGE]: () => new Response(html), [`${PAGE}.js`]: redirect(inside) },
            hosts,
        );
        await expect(readPage(fetcher, PAGE)).rejects.toBeInstanceOf(AddressRefused);
        expect(asked).not.toContain(inside);
    });

    test("a page redirect to another public site obeys that site's robots.txt", async () => {
        const other = "https://other.example.com";
        const { fetcher, asked } = mocked({
            [PAGE]: redirect(`${other}/p`),
            [`${other}/robots.txt`]: () => new Response("User-agent: *\nDisallow: /p"),
        });
        await expect(fetcher.get(PAGE)).rejects.toBeInstanceOf(RobotsDenied);
        expect(asked).not.toContain(`${other}/p`);
    });

    test("the report names the cause", async () => {
        const url = "https://www.seeedstudio.com/Robostride-04-Actuator-p-6775.html";
        const { fetcher } = mocked({ [url]: redirect("http://127.0.0.1:8080/") });
        const { failures } = await runSnapshot(
            { only: ["robstride-04"], dryRun: true, report: "unused.md" },
            fetcher,
            { USD: 1 },
        );
        expect(failures.map((f) => f.reason)).toEqual([
            "request not sent to `http://127.0.0.1:8080`: not a public address",
        ]);
        expect(causeOf(failures[0]?.reason ?? "")).toBe(
            "Unsafe address (request not sent)",
        );
    });
});
