import { PublicHeader } from "./components/PublicHeader";
import { PublicFooter } from "./components/PublicFooter";
import { useMemo, useState } from "react";
import { ACTUATORS } from "./lib/data";
import { Hero } from "./components/Hero";
import { HighlightCards } from "./components/HighlightCards";
import { RankList } from "./components/RankList";
import type { RankItem } from "./components/RankList";
import { Scatter } from "./components/Scatter";
import { TradeoffChart } from "./components/leaderboard/TradeoffChart";
import { DetailPanel } from "./components/DetailPanel";
import { Fold } from "./components/ui/Fold";
import type { Actuator } from "./types";

export default function App({ menuOpen = false }: { menuOpen?: boolean }) {
    const [selected, setSelected] = useState<Actuator | null>(null);

    const rankItems: RankItem[] = useMemo(
        () =>
            ACTUATORS.filter((a) => a.torque_density_nm_per_kg != null)
                .slice()
                .sort(
                    (a, b) =>
                        (b.torque_density_nm_per_kg ?? 0) - (a.torque_density_nm_per_kg ?? 0),
                )
                .slice(0, 20)
                .map((a) => ({
                    id: a.id,
                    name: a.name,
                    value: a.torque_density_nm_per_kg as number,
                    display: `${Math.round(a.torque_density_nm_per_kg as number)}`,
                })),
        [],
    );

    const openById = (id: string) => {
        const a = ACTUATORS.find((x) => x.id === id);
        if (a) setSelected(a);
    };

    return (
        <>
        <PublicHeader path="/" initialOpen={menuOpen} />
        <div className="shell">
            <main className="content">
                <Hero count={ACTUATORS.length} />

                <section id="highlights" className="block">
                    <h2 className="block-title">
                        Verified leaders
                    </h2>
                    <HighlightCards actuators={ACTUATORS} onSelect={openById} />
                </section>

                <section id="scatter" className="block">
                    <h2 className="block-title">
                        Torque density vs Cost
                    </h2>
                    <ScatterKey />
                    <Scatter actuators={ACTUATORS} onSelect={openById} />
                    <Fold title="Top 20 by torque density" headline="N·m/kg">
                        <RankList items={rankItems} n={20} onSelect={openById} />
                    </Fold>
                </section>

                <section id="tradeoff" className="block">
                    <h2 className="block-title">
                        Compliance vs Precision
                    </h2>
                    <p className="block-sub">
                        Low gearing feels contact; high gearing holds position. No
                        actuator does both. The cheapest in each band is lit, with
                        backlash in arcmin where published.
                    </p>
                    <TradeoffChart actuators={ACTUATORS} onSelect={openById} />
                </section>
            </main>

            <DetailPanel actuator={selected} onClose={() => setSelected(null)} />
        </div>
        <PublicFooter path="/" />
        </>
    );
}

// Picture key for the scatter: the shaded sweet spot and the dotted frontier.
function ScatterKey() {
    return (
        <div className="scatter-key" aria-label="Chart key">
            <span>
                <svg width="18" height="12" aria-hidden="true">
                    <rect width="18" height="12" fill="var(--cyan)" opacity="0.14" />
                </svg>
                Dense and cheap
            </span>
            <span>
                <svg width="22" height="12" aria-hidden="true">
                    <path d="M1 10 L21 2" stroke="var(--cyan)" strokeWidth="1.5" />
                </svg>
                Nothing beats these on both
            </span>
        </div>
    );
}
