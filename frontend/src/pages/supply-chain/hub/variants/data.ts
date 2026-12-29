import { BOM_CASES } from "../../../../../../src/supply-chain/bom";
import {
    MEASURE_TYPES,
    MEASURE_TYPE_LABEL,
    POLICY_MEASURES,
    startDate,
} from "../../../../../../src/supply-chain/policy";

// Numbers behind the /sc thumbnail options, read from each page's dataset.

// A teardown's price and its top-level groups' prices, by node id.
export function teardownPrices(slug: string) {
    const c = BOM_CASES.find((x) => x.slug === slug);
    const groups = Object.fromEntries((c?.root.children ?? []).map((n) => [n.id, n.unitCost?.value ?? 0]));
    return { name: c?.name ?? slug, total: c?.root.unitCost?.value ?? 0, groups };
}

export const TYPE_LABELS = MEASURE_TYPES.map((t) => MEASURE_TYPE_LABEL[t]);

// Measures per jurisdiction, most first, split by type and with their start
// years. Multilateral deals (INTL) have no flag, so they sort last.
export const JURISDICTIONS = [...new Set(POLICY_MEASURES.map((m) => m.jurisdiction))]
    .map((code) => {
        const own = POLICY_MEASURES.filter((m) => m.jurisdiction === code);
        return {
            code: code as string,
            count: own.length,
            inForce: own.filter((m) => m.status === "in-force").length,
            types: MEASURE_TYPES.map((t) => own.filter((m) => m.type === t).length),
            years: own.map((m) => Number(startDate(m).slice(0, 4))).filter(Boolean),
        };
    })
    .sort((a, b) => Number(a.code === "INTL") - Number(b.code === "INTL") || b.count - a.count);

export const EU_MEMBERS = [
    "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
    "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
];
