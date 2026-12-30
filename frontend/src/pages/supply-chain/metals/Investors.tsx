import { INVESTORS_PATH, METALS_PATH, METAL_STARTUPS_PATH } from "../../../../../src/paths";
import { useEffect, useState } from "react";
import { FUNDS } from "../../../../../src/investors";
import { METALS_AS_OF } from "../../../../../src/supply-chain/metals";
import {
    dealStartup,
    INVESTOR_TYPE_LABEL,
    INVESTOR_TYPES,
    METAL_INVESTORS,
} from "../../../../../src/supply-chain/metals/investors";
import { METAL_STARTUP_SEGMENTS, type MetalStartupSegment } from "../../../../../src/supply-chain/metals/startups";
import { getSource } from "../../../../../src/supply-chain/sources";
import { CompanyLogo } from "../../../components/CompanyLogo";
import { PublicFooter } from "../../../components/PublicFooter";
import { PublicHeader } from "../../../components/PublicHeader";
import { Fold } from "../../../components/ui/Fold";
import { InvestorLedger, SEGMENT_COLOR } from "./InvestorLedger";
import "../../tools.css";
import "../../investors.css";
import "./metals.css";

// /metals/investors: the /investors ledger for the magnet metal chain. Who
// backs the startups on /metals/startups, by kind of money, and which of the
// 29 top venture funds tracked on /investors have joined them.

const TITLE = "Magnet metal investors";
const SEGMENTS = Object.keys(METAL_STARTUP_SEGMENTS) as MetalStartupSegment[];
const TYPE_COLOR: Record<(typeof INVESTOR_TYPES)[number], string> = {
    corporate: "var(--inv-direct)",
    venture: "var(--inv-adj)",
    state: "#ffc48a",
    finance: "var(--inv-out)",
};

const inTop = new Set(METAL_INVESTORS.flatMap((i) => (i.topFund ? [i.topFund] : [])));
const sideline = FUNDS.filter((f) => !inTop.has(f.name)).sort((a, b) => a.name.localeCompare(b.name));
const joined = FUNDS.filter((f) => inTop.has(f.name));
const deals = METAL_INVESTORS.flatMap((i) => i.deals.map((d) => ({ inv: i, d })));

export function MetalInvestors({ menuOpen = false }: { menuOpen?: boolean }) {
    const [active, setActive] = useState<MetalStartupSegment[]>([...SEGMENTS]);
    useEffect(() => {
        const prev = document.title;
        document.title = TITLE;
        return () => {
            document.title = prev;
        };
    }, []);
    const toggle = (k: MetalStartupSegment) =>
        setActive((cur) => (cur.includes(k) ? (cur.length > 1 ? cur.filter((x) => x !== k) : cur) : SEGMENTS.filter((x) => x === k || cur.includes(x))));
    const counts = INVESTOR_TYPES.map((t) => ({ t, n: METAL_INVESTORS.filter((i) => i.type === t).length }));
    const total = METAL_INVESTORS.length;

    return (
        <div className="tool-page inv-page mt-page">
            <PublicHeader path={METALS_PATH} initialOpen={menuOpen} />
            <main className="tool-main">
                <header className="tool-head">
                    <p className="tool-kicker">
                        <a href={METALS_PATH}>Magnet metals</a> · as of {METALS_AS_OF}
                    </p>
                    <h1>
                        Who is paying for the magnet metal chain? <em>Mostly not venture funds.</em>
                    </h1>
                    <p className="tool-lede">
                        Named backers of the <a href={METAL_STARTUPS_PATH}>magnet metal startups</a>, round by round.
                    </p>
                </header>

                <section className="inv-bench mt-inv-bench" aria-label="Summary">
                    <div className="inv-out">
                        <div className="inv-n">
                            {sideline.length} of {FUNDS.length}
                        </div>
                        <p>
                            top funds from <a href={INVESTORS_PATH}>Actuator investors</a> have no magnet metal bet on record.
                            {joined.length ? ` In: ${joined.map((f) => f.name).join(", ")}.` : ""}
                        </p>
                        <div className="inv-names">
                            {sideline.map((f) => (
                                <span key={f.name} className="with-logo">
                                    <CompanyLogo name={f.name} size={16} />
                                    {f.name}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div className="mt-inv-mix">
                        <p className="mt-inv-mix-h">
                            {total} named investors, by kind of money
                        </p>
                        <div className="mt-inv-bar" role="img" aria-label={counts.map((c) => `${INVESTOR_TYPE_LABEL[c.t]} ${c.n}`).join(", ")}>
                            {counts.map((c) => (
                                <span key={c.t} style={{ flexGrow: c.n, background: TYPE_COLOR[c.t] }} />
                            ))}
                        </div>
                        <ul className="mt-inv-mix-key">
                            {counts.map((c) => (
                                <li key={c.t}>
                                    <i className="inv-k" style={{ background: TYPE_COLOR[c.t] }} />
                                    {INVESTOR_TYPE_LABEL[c.t]} <b>{c.n}</b>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <div className="inv-key" aria-label="Legend and filters">
                    {SEGMENTS.map((k) => (
                        <button key={k} type="button" aria-pressed={active.includes(k)} onClick={() => toggle(k)} title={METAL_STARTUP_SEGMENTS[k].blurb}>
                            <i className="inv-k" style={{ background: SEGMENT_COLOR[k] }} />
                            {METAL_STARTUP_SEGMENTS[k].label}
                        </button>
                    ))}
                    <span className="inv-sep">
                        <i className="inv-k inv-led" />
                        Led the round
                    </span>
                    <span>
                        <i className="inv-k inv-joined" />
                        Joined the round
                    </span>
                </div>
                <p className="inv-note-line">Tap an investor for its rounds and sources.</p>

                <InvestorLedger active={active} />

                <Fold className="inv-sources" title="Rounds and sources" count={deals.length}>
                    <div className="inv-table">
                        <table>
                            <thead>
                                <tr>
                                    <th>Investor</th>
                                    <th>Kind</th>
                                    <th>Startup</th>
                                    <th>Round</th>
                                    <th>Source</th>
                                </tr>
                            </thead>
                            <tbody>
                                {deals.map(({ inv, d }) => {
                                    const src = d.sources.map(getSource).find(Boolean);
                                    return (
                                        <tr key={`${inv.name}${d.startup}${d.round}`}>
                                            <td>{inv.name}</td>
                                            <td>{INVESTOR_TYPE_LABEL[inv.type]}</td>
                                            <td>
                                                {dealStartup(d).name}
                                                {d.lead && <span className="inv-lead">LEAD</span>}
                                            </td>
                                            <td>
                                                {d.round}, {d.year}
                                            </td>
                                            <td>
                                                {src ? (
                                                    <a href={src.url} target="_blank" rel="noopener">
                                                        {src.publisher}
                                                    </a>
                                                ) : null}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </Fold>
                <Fold className="inv-sources inv-method-fold" title="Method and caveats">
                    <p className="inv-method">
                        Only investors a press release or news report names are listed, so most rounds have more backers than
                        shown. Equity and grants count; federal and other loans do
                        not count. Venture arms of companies count as corporates. A top fund is "on the sidelines" when it backs none of
                        the startups here; paid databases were not checked, and these figures were read through search results
                        rather than the documents themselves.
                    </p>
                </Fold>
            </main>
            <PublicFooter />
        </div>
    );
}
