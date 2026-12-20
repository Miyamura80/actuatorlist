import { PublicFooter } from "../../../components/PublicFooter";
import { PublicHeader } from "../../../components/PublicHeader";
import { countryFlag } from "../../../../../src/country-flag";
import { HUB_COUNTRIES, HUB_STOPS, SC_LEDE, SC_PATH, SC_TITLE } from "../../../../../src/supply-chain/hub";
import "../../tools.css";
import "./hub.css";

// /sc: the supply chain hub. The chain reads left to right as a rail of
// stops, one per atlas page; the countries sit below it.
export function Hub({ menuOpen = false }: { menuOpen?: boolean }) {
    return <div className="tool-page hub-page">
        <PublicHeader path={SC_PATH} initialOpen={menuOpen} />
        <main className="tool-main">
            <header className="tool-head hub-head">
                <p className="tool-kicker">Supply chain</p>
                <h1>{SC_TITLE}</h1>
                <p className="tool-lede">{SC_LEDE}</p>
            </header>

            <section className="hub-section" aria-labelledby="hub-chain">
                <h2 id="hub-chain" className="hub-label">The chain</h2>
                <ol className="hub-rail">
                    {HUB_STOPS.map((s, i) => <li key={s.href}>
                        <a href={s.href} className="hub-stop">
                            <span className="hub-stage"><b>{String(i + 1).padStart(2, "0")}</b>{s.stage}</span>
                            <span className="hub-node" aria-hidden="true" />
                            <span className="hub-count">{s.count ?? "→"}</span>
                            <span className="hub-name">{s.label}</span>
                            {s.unit && <span className="hub-unit">{s.unit}</span>}
                        </a>
                    </li>)}
                </ol>
            </section>

            {HUB_COUNTRIES.length > 0 && <section className="hub-section" aria-labelledby="hub-countries">
                <h2 id="hub-countries" className="hub-label">By country</h2>
                <div className="hub-countries">
                    {HUB_COUNTRIES.map((c) => <a key={c.href} href={c.href} className="hub-country">
                        <span className="hub-flag" aria-hidden="true">{countryFlag(c.code)}</span>
                        <span className="hub-name">{c.name}</span>
                        <span className="hub-meta"><b>{c.companies}</b> companies · <b>{c.sites}</b> sites</span>
                    </a>)}
                </div>
            </section>}
        </main>
        <PublicFooter />
    </div>;
}
