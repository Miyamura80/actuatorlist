import { HOME_CARD } from "../../../src/server/agent/og-cards/home-card";

// The default card: the home page's headline beside its hero render.

const CSS = `
.art { position: absolute; z-index: -1; left: 440px; top: 92px; width: 790px; mask-image: linear-gradient(90deg, transparent, #000 14%), linear-gradient(transparent, #000 12%, #000 80%, transparent); mask-composite: intersect; }
.brand { font-size: 29px; }
h1 { margin-top: 74px; font-size: 66px; line-height: 1.12; }
.sub { width: 380px; margin: 26px 0 0; font-size: 25px; line-height: 1.35; color: var(--muted); }
.kicker { position: absolute; left: 64px; bottom: 44px; font-size: 18px; color: var(--cyan-dim); }
.kicker i { margin: 0 6px; font-style: normal; color: var(--line-strong); }
`;

export function home() {
    const body = (
        <>
            <style>{CSS}</style>
            <img className="art" src="/posters/home-hero.webp" alt="" />
            <h1>
                {HOME_CARD.title.map((line) => (
                    <div key={line}>{line}</div>
                ))}
            </h1>
            <p className="sub">{HOME_CARD.sub}</p>
            <p className="kicker">
                {HOME_CARD.sections.map((s, i) => (
                    <span key={s}>
                        {i > 0 && <i>/</i>}
                        {s}
                    </span>
                ))}
            </p>
        </>
    );
    return { card: HOME_CARD, body };
}
