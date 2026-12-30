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
    const { named, rest } = card;
    const all = named.reduce((sum, t) => sum + t.raisedUsd, rest.raisedUsd);
    const restW = (W * rest.raisedUsd) / all;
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
                <p className="sum">
                    <b>{card.count}</b> companies <i>/</i> <b>{card.raised}</b> raised
                </p>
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
                        <span>{t.text}</span>
                    </div>
                ))}
                {rest.count > 0 && (
                    <div className="tile rest" style={{ left: W - restW, top: 0, width: restW, height: H - 3 }}>
                        <strong>+{rest.count} more</strong>
                        <span>{rest.text}</span>
                        {rest.undisclosed > 0 && <small>{rest.undisclosed} undisclosed</small>}
                        <small className="key">+ means some rounds undisclosed</small>
                    </div>
                )}
            </div>
        </>
    );
}

const CSS = `
.head { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 30px; }
.sum { margin: 0 0 8px; font: 500 24px/1 var(--mono); color: var(--muted); }
.sum b { font-weight: 600; color: var(--cyan-dim); }
.sum i { font-style: normal; color: var(--line-strong); }
.map { position: relative; width: ${W}px; height: ${H}px; margin-top: 24px; }
.tile { position: absolute; padding: 14px 14px 0; overflow: hidden; }
.tile strong, .tile span, .tile small { display: block; }
.tile span { white-space: nowrap; }
.tile strong { font: 700 25px/1.2 var(--sans); letter-spacing: -0.02em; }
.tile span { margin-top: 4px; font: 500 25px/1.2 var(--mono); letter-spacing: -0.03em; }
.tile.big strong { font-size: 34px; }
.tile.big span { font-size: 42px; }
.rest { background: var(--panel-2); border: 1px solid var(--line-strong); color: var(--text); }
.rest small { margin-top: 10px; font: 500 16px/1.2 var(--mono); letter-spacing: -0.04em; color: var(--muted); }
.rest .key { position: absolute; left: 14px; bottom: 12px; right: 10px; }
`;

export function startups() {
    const card = startupsCard();
    return { card, body: <Startups card={card} /> };
}
