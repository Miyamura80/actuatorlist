import { describe, expect, test } from "bun:test";
import {
    type AgentClient,
    findClient,
    snippetHint,
} from "../../frontend/src/lib/agent-clients";
import type { PageRead } from "../../scripts/price-snapshot/extract";
import { type Failure, failure } from "../../scripts/price-snapshot/failure";
import type { Override } from "../../scripts/price-snapshot/targets";
import type { PricedOffer } from "../../scripts/price-snapshot/variant";
import type { BenchmarkRun, RunRecord } from "../../src/benchmarks/types";
import type { Checked } from "../../src/benchmarks/validate";
import type { PriceRecord } from "../../src/prices/types";
import type { UnscoredBrand } from "../../src/sdk/brands";
import type { StaticPage } from "../../src/server/agent/page-types";
import type { BomExtra, BomNode } from "../../src/supply-chain/bom/types";
import type { Ownership } from "../../src/supply-chain/companies/types";

// States the types must refuse. `make typecheck` covers this file: an expected
// error that no longer happens is itself an error, so a type loosened by
// mistake shows up here. The values are never used.

const never = (..._: unknown[]) => expect(_.length).toBeGreaterThan(0);

describe("price snapshot", () => {
    const gone = failure("dead", "HTTP 404");
    const read = { method: "jsonld" as const, offers: [] };

    test("a page read has offers or a failure, not both and not neither", () => {
        // @ts-expect-error nothing found, and no reason given
        const silent: PageRead = { extraction: null };
        // @ts-expect-error offers and a failure at once
        const both: PageRead = { extraction: read, pageCurrency: null, failure: gone };
        never(silent, both);
    });

    test("a failure names a known cause", () => {
        // @ts-expect-error no cause: it would be guessed from the text
        const uncaused: Failure = { kind: "failure", reason: "HTTP 404" };
        // @ts-expect-error not a cause the report has a row for
        const unknown = failure("gone", "HTTP 404");
        never(uncaused, unknown);
    });

    test("an override reads a page one way", () => {
        const option = { group: "Driver Board", label: "CAN" };
        // @ts-expect-error the selector would be ignored
        const ignored: Override = { option, selector: ".price" };
        // @ts-expect-error a skipped page has no variant
        const skipped: Override = { skip: "quote only", variant: "V2" };
        never(ignored, skipped);
    });

    test("a priced offer has a currency", () => {
        // @ts-expect-error the page gave none, so there is no US price either
        const free: PricedOffer = { price: 1, priceUsd: 1, currency: null };
        never(free);
    });
});

describe("price history", () => {
    const base = {
        actuatorId: "a",
        date: "2026-12-30",
        priceUsd: 1,
        currency: "USD",
        originalPrice: 1,
        fxRate: 1,
        url: "https://shop.example.com",
        method: "manual" as const,
    };
    test("a price for another option says why", () => {
        // @ts-expect-error otherOption without a note
        const silent: PriceRecord = { ...base, otherOption: true };
        never(silent);
    });
});

describe("MCP client installs", () => {
    const base = { id: "a", name: "A", logo: "/a.svg", steps: null, note: null };
    test("a link client has a link, a snippet client has a snippet", () => {
        // @ts-expect-error a one-click install with nothing to click
        const dead: AgentClient = {
            ...base,
            effort: "one-click",
            installUrl: null,
            snippet: null,
        };
        // @ts-expect-error a command and a link at once: only the link would show
        const two: AgentClient = {
            ...base,
            effort: "command",
            installUrl: "x",
            snippet: "y",
        };
        never(dead, two);
    });
    test("only a snippet client has a hint on what to do with the snippet", () => {
        const c = findClient("claude");
        // @ts-expect-error a link client has no snippet to paste
        const hint = c && snippetHint(c);
        never(hint);
    });
});

describe("benchmark runs", () => {
    const record = {} as RunRecord;
    test("each origin brings what it needs", () => {
        // @ts-expect-error a published run that cites nothing
        const uncited: BenchmarkRun = {
            ...record,
            origin: "published",
            dataMethod: "reported",
        };
        // @ts-expect-error a community run nobody submitted
        const anonymous: BenchmarkRun = {
            ...record,
            origin: "community",
            dataMethod: "raw",
        };
        never(uncited, anonymous);
    });
    test("a checked folder is a run or its errors", () => {
        // @ts-expect-error a run that also has errors
        const both: Checked = { run: {} as BenchmarkRun, errors: ["bad date"] };
        // @ts-expect-error no run, and nothing said about why
        const silent: Checked = { errors: [] };
        never(both, silent);
    });
});

describe("supply chain records", () => {
    test("ownership carries the facts its kind has", () => {
        // @ts-expect-error a listed company without a ticker
        const unlisted: Ownership = { kind: "listed" };
        // @ts-expect-error a subsidiary of nobody
        const orphan: Ownership = { kind: "subsidiary" };
        // @ts-expect-error a private company has no ticker
        const traded: Ownership = { kind: "private", ticker: "NYSE: X" };
        never(unlisted, orphan, traded);
    });
    test("a bill of materials ends in materials", () => {
        const at = { id: "a", label: "A", sources: [] };
        // @ts-expect-error a raw material with no mass or price series
        const empty: BomNode = { ...at, kind: "material" };
        // @ts-expect-error an assembly made of nothing
        const hollow: BomNode = { ...at, kind: "assembly" };
        // @ts-expect-error makers named, but not how sure that is
        const guessed: BomExtra = { makerIds: ["nsk"] };
        never(empty, hollow, guessed);
    });
});

describe("SDK brands", () => {
    test("a brand left out of the scores says why", () => {
        const at = { id: "a", name: "A", catalogBrands: [] };
        const none = { aliases: [], searchTerms: [], repos: [] } as const;
        // @ts-expect-error no reason: the page would print an empty one
        const silent: UnscoredBrand = { ...at, ...none, kind: "none" };
        never(silent);
    });
});

describe("server pages", () => {
    test("only a React page has a part that stays after it mounts", () => {
        const at = {} as Omit<StaticPage, "kind">;
        const part = { from: "## A", label: "A" };
        // @ts-expect-error a static page has nothing that mounts over it
        const page: StaticPage = { ...at, kind: "static", persistent: part };
        never(page);
    });
});
