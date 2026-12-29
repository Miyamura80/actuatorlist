import { marketView } from "@/api/market";
import { sourceNumber } from "@/market";
import { marketBody } from "../market/page";
import { mdTable, mdText } from "../md";

// Markdown twin of /api/v1/market: the /market.md document plus the parts of
// the JSON that page leaves out, the raw inputs and the tiles we worked out.
// Source numbers follow the list in marketBody.
export function getMarketMd(): string {
    const view = marketView();
    const derived = view.splits.flatMap((s) =>
        s.tiles
            .filter((t) => t.estimated_by_us)
            .map((t) => `${mdText(t.group)}: ${mdText(t.label)}`),
    );
    return [
        marketBody(),
        "## Inputs",
        mdTable(
            ["Id", "Input", "Value", "Unit", "Note", "Sources"],
            view.inputs.map((i) => [
                i.id,
                mdText(i.label),
                i.value.toLocaleString("en-US", { maximumFractionDigits: 6 }),
                mdText(i.unit),
                mdText(i.note ?? ""),
                i.source_ids.map((id) => `[${sourceNumber(id)}]`).join(" "),
            ]),
        ),
        derived.length
            ? `Worked out by us in the region and industry splits: ${derived.join(", ")}.`
            : "",
    ]
        .filter(Boolean)
        .join("\n\n");
}
