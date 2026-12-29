import { StopThumb } from "../Thumbs";
import "./variants.css";

// /sc?variants: the poker thumbnails for Metal investors, side by side.

const OPTIONS = [
    { name: "A · Metal hand", note: "Five magnet metals as a poker hand (on the card now)", render: "investors-hand", alt: "Poker hand of magnet metals beside stacks of chips" },
    { name: "B · Chip stacks", note: "One chip per deal, one stack per year", render: "investors-chips", alt: "Poker chip stacks growing by year, with a pair of aces" },
    { name: "C · All in", note: "One chip in the pot per investor", render: "investors-pot", alt: "Pile of poker chips between two hands" },
    { name: "D · The table", note: "Royal flush on the board", render: "investors-table", alt: "Poker table with a royal flush" },
];

export default function Variants() {
    return <section className="hub-section hub-variants" aria-label="Thumbnail options">
        <h2 className="hub-label">Metal investors · poker options</h2>
        <div className="hub-var-grid">
            {OPTIONS.map((o) => <figure key={o.name} className="hub-card">
                <span className="hub-thumb"><StopThumb thumb={{ render: o.render, alt: o.alt }} /></span>
                <figcaption className="hub-body">
                    <span className="hub-name">{o.name}</span>
                    <span className="hub-unit">{o.note}</span>
                </figcaption>
            </figure>)}
        </div>
    </section>;
}
