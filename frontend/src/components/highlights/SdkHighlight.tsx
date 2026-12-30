import { SDK_PATH } from "../../../../src/paths";
import { BALANCED_LEADERBOARD, sdkBrandPath } from "../../../../src/sdk";
import { colorForBrand } from "../../lib/brands";
import { navigate } from "../../lib/router";
import { scoreText } from "../../pages/sdk/state";
import { BarChart, type BarItem } from "../BarChart";
import { LinkedHighlight } from "./LinkedHighlight";

// The top of the /sdk leaderboard, drawn like the other ranked highlights:
// same order, scores and confidence. A score that /sdk marks low confidence is
// drawn hollow.
const ITEMS: BarItem[] = BALANCED_LEADERBOARD.slice(0, 10).map((s) => ({
    id: s.brand.id,
    name: s.brand.name,
    value: s.score.overall,
    display: scoreText(s.score.overall),
    flag: null,
    color: colorForBrand(s.brand.catalogBrands[0] ?? s.brand.name),
    maker: s.brand.name,
    title: `${s.brand.name}: SDK score ${scoreText(s.score.overall)} of 100, ${s.confidence} confidence, ${s.score.evidenceCount} evidence items`,
    hollow: s.confidence === "low",
}));

export function SdkHighlight() {
    return (
        <LinkedHighlight to={SDK_PATH} title="Best SDKs" sub="Score out of 100 · hollow: little evidence">
            <div className="hi-chart">
                <BarChart items={ITEMS} onSelect={(id) => navigate(sdkBrandPath(id))} logos flags={false} label="Best SDKs" />
            </div>
        </LinkedHighlight>
    );
}
