import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { bomCasePath } from "../../../../../src/supply-chain/bom/path";
import { idiotText } from "../../../../../src/supply-chain/bom/format";
import {
    BANDS,
    BAND_KIND,
    BAND_LABEL,
    type Band,
    COMPARED,
    JOINTS,
    type JointMoney,
    TERM_SOURCE,
} from "../../../../../src/supply-chain/idiot";
import { CaseLogo } from "../bom/BomUses";
import { FootnoteRef } from "../../../components/supply-chain/SourcedValue";
import { InfoTip } from "../../../components/ui/InfoTip";
import { BAND_COLOR, TileField, reducedMotion } from "./TileField";
import { dollars } from "../../../../../src/supply-chain/idiot/text";
import { type Mountain, type Tile, bandTiles, layout } from "./tiles";
import { useSize } from "./use-size";

// The opening: every dollar of four joints as a tile, in three scenes that
// change as the page scrolls. The same tiles travel from scene to scene.

const SCENES = [
    { id: "price", tab: "Price and metal" },
    { id: "fair", tab: "Per $1 of metal" },
    { id: "where", tab: "Where it goes" },
] as const;

const priceMountains: Mountain[] = JOINTS.map((j) => ({
    id: j.slug,
    bands: bandTiles(j.bands, Math.round(j.price.value)),
}));

const fairMountains: Mountain[] = COMPARED.map((c) => ({
    id: c.id,
    bands: ["metal", ...new Array<Band>(Math.max(0, Math.round(c.index) - 1)).fill("unknown")],
}));

const jointById = new Map<string, JointMoney>(JOINTS.map((j) => [j.slug, j]));
const low = JOINTS.reduce((m, j) => Math.min(m, j.index), Number.POSITIVE_INFINITY);
const high = JOINTS.reduce((m, j) => Math.max(m, j.index), 0);
// The top of the widest range, not the middle.
const mostLost = Math.max(...JOINTS.map((j) => j.lostRange[1]));

function PriceLabel({ joint, split }: { joint: JointMoney; split: boolean }) {
    const guess = joint.price.confidence !== "reported";
    return <>
        <a className="ix-name" href={bomCasePath(joint.slug)}><CaseLogo name={joint.name} size={16} />{joint.label}</a>
        {split ? null : <b className="ix-big">~{idiotText(joint.index)}</b>}
        <span className="ix-price"><b>{dollars(joint.price.value, guess)}</b>{split ? null : <> on <em>{dollars(joint.bands.metal, true)} of metal</em></>}</span>
    </>;
}

function FairLabel({ id }: { id: string }) {
    const c = COMPARED.find((x) => x.id === id);
    if (!c) return null;
    return <>
        <span className="ix-name" data-joint={c.joint}>{c.label}</span>
        <b className="ix-big">~${Math.round(c.index)}</b>
        <span className="ix-meta">{c.year}</span>
        <span className="ix-meta">{c.volume}</span>
    </>;
}

function Legend() {
    return <ul className="ix-legend">
        {BANDS.map((b) => <li key={b} data-band={b}>
            <i aria-hidden="true" style={b === "unknown" ? { borderColor: BAND_COLOR[b] } : { background: BAND_COLOR[b], borderColor: BAND_COLOR[b] }} />
            <span>{BAND_LABEL[b]}</span>
            <em>{BAND_KIND[b]}</em>
        </li>)}
    </ul>;
}

function Words({ scene }: { scene: number }) {
    const panels: ReactNode[] = [
        <>
            <h1>The idiot index</h1>
            <p>A robot joint costs {Math.round(low)} to {Math.round(high)} times the metal inside it.
                <InfoTip label="About the idiot index">
                    Elon Musk's name for a simple test: the price of a part divided by the cost of its raw material. A high number does not mean waste. It means the money goes somewhere other than the material.
                </InfoTip>
                <FootnoteRef sources={TERM_SOURCE.sources} asOf={TERM_SOURCE.asOf} confidence="reported" />
            </p>
            <p className="ix-key"><i aria-hidden="true" /> One tile is one dollar. The bright tiles are the metal.</p>
        </>,
        <>
            <h2>For every $1 of metal</h2>
            <p>A magnet costs about $3. A car motor, about $7. Robot joints start at ${Math.round(low)}.
                <InfoTip label="About this comparison">
                    Not all from one year. The magnets and the car motor are US lab cost studies from 2004 to 2009, with metal at prices of that time. Joints use September 2026 metal prices against prices from 2023 to 2026. The car motor and magnets are bought by the hundred thousand, most joints one at a time.
                </InfoTip>
            </p>
        </>,
        <>
            <h2>Where the rest goes</h2>
            <p>Metal cut away is about ${Math.round(mostLost)} a joint at most. The big blank is work and waste that nobody publishes.
                <InfoTip label="About the split">
                    Metal cut away is our sum from published loss rates. Profit is the makers' published gross margin, and for the robot arm joint a typical maker's. Xiaomi's is not public. Blank tiles pay for labour, machines, slow grinding, rejected parts and unnamed margins. Some of that is real work: screw and gear surfaces are ground to thousandths of a millimetre. Some is waste. Nobody has published the split.
                </InfoTip>
            </p>
            <Legend />
        </>,
    ];
    return <div className="ix-words">
        {panels.map((p, i) => <div key={SCENES[i]?.id} className="ix-panel" data-on={i === scene} inert={i !== scene}>{p}</div>)}
    </div>;
}

function Tip({ tile }: { tile: Tile }) {
    const joint = jointById.get(tile.group);
    if (!joint) return null;
    return <p className="ix-tip" style={{ left: tile.x, top: tile.y }}>
        <b>{BAND_LABEL[tile.band]}</b> {dollars(joint.bands[tile.band], true)} of {dollars(joint.price.value)}
    </p>;
}

export function Story() {
    const root = useRef<HTMLElement>(null);
    const [scene, setScene] = useState(0);
    const [hover, setHover] = useState<Tile | null>(null);
    const [stage, size] = useSize({ width: 1072, height: 700 });
    const narrow = size.width < 700;

    useEffect(() => {
        const read = () => {
            const box = root.current?.getBoundingClientRect();
            if (!box) return;
            const travel = box.height - window.innerHeight;
            const at = travel > 0 ? -box.top / travel : 0;
            setScene(Math.max(0, Math.min(SCENES.length - 1, Math.floor(at * SCENES.length + 0.02))));
        };
        read();
        window.addEventListener("scroll", read, { passive: true });
        window.addEventListener("resize", read);
        return () => {
            window.removeEventListener("scroll", read);
            window.removeEventListener("resize", read);
        };
    }, []);

    const go = (i: number) => {
        const el = root.current;
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        const travel = el.offsetHeight - window.innerHeight;
        window.scrollTo({ top: top + (travel * (i + 0.5)) / SCENES.length, behavior: reducedMotion() ? "auto" : "smooth" });
    };

    const view = useMemo(() => layout(scene === 1 ? fairMountains : priceMountains, {
        width: size.width,
        height: size.height,
        minCell: narrow ? (scene === 1 ? Math.min(74, (size.width - 40) / 4) : Math.min(150, (size.width - 12) / 2)) : scene === 1 ? 118 : 150,
        labelHeight: scene === 2 ? 64 : scene === 1 ? (narrow ? 122 : 112) : 92,
        headroom: narrow ? 8 : 0,
        gap: narrow || scene === 1 ? 10 : 24,
        maxPitch: narrow ? 8 : 12,
        maxLines: narrow ? 3 : 1,
    }), [scene, size.width, size.height, narrow]);
    const drop = (size.height - view.height) * (narrow ? 0.5 : 1);
    const tiles = useMemo(() => view.tiles.map((t) => ({ ...t, y: t.y + drop })), [view, drop]);

    return <section className="ix-story" ref={root} aria-label="The idiot index in three pictures">
        <div className="ix-sticky">
            <Words scene={scene} />
            <div className="ix-stage" ref={stage}>
                <TileField tiles={tiles} width={size.width} height={size.height} coloured={scene === 2}
                    onHover={scene === 2 ? setHover : undefined}
                    label={scene === 1
                        ? `For each dollar of metal: ${COMPARED.map((c) => `${c.label} about $${Math.round(c.index)}`).join(", ")}.`
                        : `Price over metal: ${JOINTS.map((j) => `${j.label} ${dollars(j.price.value)} on ${dollars(j.bands.metal)} of metal`).join(", ")}.`} />
                {scene === 2 && hover ? <Tip tile={hover} /> : null}
                {view.cells.map((c) => {
                    const joint = jointById.get(c.id);
                    return <div key={`${scene === 1}-${c.id}`} className="ix-label" style={{ left: c.left, width: c.width, top: c.ground + drop + 8 }}>
                        {scene === 1 ? <FairLabel id={c.id} /> : joint ? <PriceLabel joint={joint} split={scene === 2} /> : null}
                    </div>;
                })}
            </div>
            <nav className="ix-steps" aria-label="Pictures">
                {SCENES.map((s, i) => <button key={s.id} type="button" aria-current={i === scene ? "step" : undefined} onClick={() => go(i)}>{s.tab}</button>)}
            </nav>
        </div>
    </section>;
}
