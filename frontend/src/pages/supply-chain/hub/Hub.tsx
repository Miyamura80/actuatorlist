import { Suspense, lazy } from "react";
import { PublicFooter } from "../../../components/PublicFooter";
import { PublicHeader } from "../../../components/PublicHeader";
import { countryFlag } from "../../../../../src/country-flag";
import { HUB_COUNTRIES, HUB_STOPS, SC_LEDE, SC_PATH, SC_TITLE } from "../../../../../src/supply-chain/hub";
import { CountryThumb, StopThumb } from "./Thumbs";
import "../../tools.css";

// ?variants shows the thumbnail options to choose from (preview only).
const Variants = lazy(() => import("./variants/Variants"));
const showVariants = () => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("variants");
import "./hub.css";

// /sc: the supply chain hub. One card per atlas page in chain order, each led
// by a thumbnail, then one map card per country.
export function Hub({ menuOpen = false }: { menuOpen?: boolean }) {
    return <div className="tool-page hub-page">
        <PublicHeader path={SC_PATH} initialOpen={menuOpen} />
        <main className="tool-main">
            <header className="tool-head hub-head">
                <p className="tool-kicker">Supply chain</p>
                <h1>{SC_TITLE}</h1>
                <p className="tool-lede">{SC_LEDE}</p>
            </header>

            {showVariants() && <Suspense fallback={null}><Variants /></Suspense>}

            <section className="hub-section" aria-labelledby="hub-chain">
                <h2 id="hub-chain" className="hub-label">The chain</h2>
                <ol className="hub-grid">
                    {HUB_STOPS.map((s, i) => <li key={s.href}>
                        <a href={s.href} className="hub-card">
                            <span className="hub-thumb"><StopThumb thumb={s.thumb} /></span>
                            <span className="hub-body">
                                <span className="hub-stage"><b>{String(i + 1).padStart(2, "0")}</b>{s.stage}</span>
                                <span className="hub-name">{s.label}<span className="hub-go" aria-hidden="true">→</span></span>
                                {s.count !== undefined && <span className="hub-unit"><b>{s.count}</b> {s.unit}</span>}
                            </span>
                        </a>
                    </li>)}
                </ol>
            </section>

            {HUB_COUNTRIES.length > 0 && <section className="hub-section" aria-labelledby="hub-countries">
                <h2 id="hub-countries" className="hub-label">By country</h2>
                <div className="hub-grid">
                    {HUB_COUNTRIES.map((c) => <a key={c.href} href={c.href} className="hub-card">
                        <span className="hub-thumb"><CountryThumb country={c} /></span>
                        <span className="hub-body">
                            <span className="hub-name"><span aria-hidden="true">{countryFlag(c.code)}</span> {c.name}<span className="hub-go" aria-hidden="true">→</span></span>
                            <span className="hub-unit"><b>{c.companies}</b> companies · <b>{c.sites}</b> sites</span>
                        </span>
                    </a>)}
                </div>
            </section>}
        </main>
        <PublicFooter />
    </div>;
}
