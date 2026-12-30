import { BALANCED_LEADERBOARD, SDK_PATH, sdkBrandPath } from "../../../../src/sdk";
import { colorForBrand } from "../../lib/brands";
import { scoreText } from "../../pages/sdk/state";
import { CompanyLogo } from "../CompanyLogo";
import { WideHighlight } from "./WideHighlight";

// As many bars as the other ranked highlights.
const TOP = BALANCED_LEADERBOARD.slice(0, 10);

// The top of the /sdk leaderboard among the home page highlights: same order,
// scores and confidence, each maker a link to its profile there. A score that
// /sdk marks low confidence is drawn hollow.
export function SdkHighlight() {
    return (
        <WideHighlight to={SDK_PATH} title="Best SDKs" sub="Score out of 100 · hollow: little evidence" className="hi-sdk">
            <ol className="hi-sdk-list">
                {TOP.map((s) => {
                    const score = scoreText(s.score.overall);
                    const detail = `${s.confidence} confidence, ${s.score.evidenceCount} evidence items`;
                    const color = colorForBrand(s.brand.catalogBrands[0] ?? s.brand.name);
                    return (
                        <li key={s.brand.id}>
                            <a
                                className="hi-sdk-row"
                                href={sdkBrandPath(s.brand.id)}
                                aria-label={`${s.brand.name}: SDK score ${score} of 100, ${detail}`}
                            >
                                <span className="hi-sdk-rank">{s.rank}</span>
                                <CompanyLogo name={s.brand.name} size={24} />
                                <span className="hi-sdk-name">{s.brand.name}</span>
                                <span className="hi-sdk-track">
                                    <span
                                        className={`hi-sdk-bar${s.confidence === "low" ? " is-low" : ""}`}
                                        style={{ width: `${s.score.overall}%`, color }}
                                    />
                                </span>
                                <b className="hi-sdk-score">{score}</b>
                                <span className="hi-sdk-tip">{detail}</span>
                            </a>
                        </li>
                    );
                })}
            </ol>
        </WideHighlight>
    );
}
