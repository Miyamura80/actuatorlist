import { startupsCard } from "../../../src/startups-card";
import { squarify } from "../../src/components/treemap/FundingTreemap";

// /startups: the page's money-raised treemap, cut down to the biggest
// companies. Tile areas are to scale, the shared last tile included.

const W = 1072;
const H = 372;
// Brand cyan stepped down by rank; dark steps take light text.
const FILLS = ["#c3fffd", "#a3ebe8", "#86d6d3", "#69b8b5", "#559c9a", "#2f5f5e"];
const LIGHT_TEXT_FROM = 5;

type Card = ReturnType<typeof startupsCard>;

function Startups({ card }: { card: Card }) {
    const { named, restUsd } = card;
    const all = named.reduce((sum, t) => sum + t.raisedUsd, restUsd);
    const restW = (W * restUsd) / all;
    const tiles = squarify(
        named.map((t, rank) => ({ ...t, rank, area: (t.raisedUsd * W * H) / all })),
        0,
        0,
        W - restW,
        H,
    );
    return (
        <>
            <style>{CSS}</style>
            <div className="head">
                <div>
                    <p className="kicker">Startups</p>
                    <h1>Actuator startups</h1>
                </div>
                <p className="sum">Tile size: money raised</p>
            </div>
            <div className="map">
                {tiles.map((t) => (
                    <div
                        key={t.name}
                        className={`tile${t.w * t.h > 40_000 ? " big" : ""}`}
                        style={{
                            left: t.x,
                            top: t.y,
                            width: t.w - 3,
                            height: t.h - 3,
                            background: FILLS[t.rank],
                            color: t.rank < LIGHT_TEXT_FROM ? "#000" : "var(--text)",
                        }}
                    >
                        <strong>{t.name}</strong>
                    </div>
                ))}
                {restUsd > 0 && (
                    <div className="tile rest" style={{ left: W - restW, top: 0, width: restW, height: H - 3 }}>
                        <strong>And more</strong>
                    </div>
                )}
            </div>
        </>
    );
}

const CSS = `
.head { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 30px; }
.sum { margin: 0 0 8px; font: 500 20px/1 var(--mono); color: var(--muted); }
.map { position: relative; width: ${W}px; height: ${H}px; margin-top: 24px; }
.tile { position: absolute; padding: 14px 14px 0; overflow: hidden; }
.tile strong { display: block; font: 700 28px/1.15 var(--sans); letter-spacing: -0.02em; }
.tile.big strong { font-size: 46px; }
.rest { background: var(--panel-2); border: 1px solid var(--line-strong); color: var(--text); }
`;

export function startups() {
    const card = startupsCard();
    return { card, body: <Startups card={card} /> };
}
