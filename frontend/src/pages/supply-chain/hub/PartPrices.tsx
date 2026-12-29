import { BOM_CASES } from "../../../../../src/supply-chain/bom";

// Prices under the bill of materials render's four coin stacks: the Optimus
// teardown's part groups, dearest first, the order the render stands them in.
const PRICES = (BOM_CASES.find((c) => c.slug === "optimus-linear")?.root.children ?? [])
    .map((n) => ({ label: n.label, price: n.unitCost?.value ?? 0 }))
    .sort((a, b) => b.price - a.price);
const STACK_X = [55, 125, 194, 267];

export default function PartPrices() {
    return <svg className="hub-chart" viewBox="0 0 320 180" role="img"
        aria-label={PRICES.map((p) => `${p.label} $${p.price}`).join(", ")}>
        {PRICES.slice(0, STACK_X.length).map((p, i) => <text key={p.label} x={STACK_X[i]} y={171}
            textAnchor="middle" className="hub-price">${p.price.toLocaleString("en-US")}</text>)}
    </svg>;
}
