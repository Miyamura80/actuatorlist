import { fieldCaveat } from "../../../../src/catalog/evidence";
import { PriceSparkline } from "../../components/prices/PriceSparkline";
import { InfoTip } from "../../components/ui/InfoTip";
import { TierSwap } from "../../components/ui/Tier";
import { COLUMN_MAP, type ColumnDef, LINEAR_COLUMNS, tierOf, withUnit } from "../../lib/columns";
import type { Actuator } from "../../types";
import { AXES, type AxisKey, spread } from "./profile";

const TILES = [...AXES.map((axis) => axis.key), ...LINEAR_COLUMNS.map((c) => c.key), "peak_current_a", "power_w"].map((key) => COLUMN_MAP[key]);
export const hasTiles = (a: Actuator) => TILES.some((c) => c.value(a) !== null);
const isAxis = (key: string): key is AxisKey => AXES.some((axis) => axis.key === key);

interface Props {
    actuator: Actuator;
    raw: boolean;
    active: AxisKey | null;
    onActive: (key: AxisKey | null) => void;
}

// One tile per published figure: its level in icons, the figure behind it, and
// where it falls among parts of the same type.
export function SpecTiles({ actuator: a, raw, active, onActive }: Props) {
    const known = TILES.filter((c) => c.value(a) !== null);
    if (known.length === 0) return null;
    return (
        <dl className="part-tiles" style={{ "--n": known.length } as React.CSSProperties}>
            {known.map((c) => {
                const caveat = fieldCaveat(a, c.key);
                const level = tierOf(c, a);
                const axis = isAxis(c.key) ? c.key : null;
                return (
                    // biome-ignore lint/a11y/noStaticElementInteractions: pointing at a tile only lights its spoke; the radar's own buttons do the same by keyboard.
                    <div className="spec part-tile" key={c.key} data-field={c.key} data-on={(axis && active === axis) || undefined} onMouseEnter={() => onActive(axis)} onMouseLeave={() => onActive(null)}>
                        <dt>{c.label}</dt>
                        {caveat && <dd className="part-caveat"><InfoTip label={`About this ${c.label.toLowerCase()}`} mark="asterisk">{caveat}</InfoTip></dd>}
                        <dd className="part-figure">
                            {raw || !c.tiers || !level ? <b>{withUnit(c, a)}</b> : <TierSwap icon={c.tiers.icon} level={level}><b>{withUnit(c, a)}</b></TierSwap>}
                            {c.key === "price_usd" && <PriceSparkline id={a.id} />}
                        </dd>
                        <Spread a={a} column={c} />
                    </div>
                );
            })}
        </dl>
    );
}

function Spread({ a, column }: { a: Actuator; column: ColumnDef }) {
    const s = spread(a, column);
    if (!s) return null;
    return (
        <dd className="part-spread" aria-hidden="true">
            {/* biome-ignore lint/suspicious/noArrayIndexKey: marks have no identity and never reorder. */}
            {s.peers.map((x, i) => <i key={i} style={{ left: `${x * 100}%` }} />)}
            <b style={{ left: `${s.own * 100}%` }} />
        </dd>
    );
}
