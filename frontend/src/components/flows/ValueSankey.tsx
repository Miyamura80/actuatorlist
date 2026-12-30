import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { formatValue } from "../../../../src/supply-chain/format";
import { NodeBadge, type NodeBadgeProps } from "./NodeBadge";
import { ProcessStepChip } from "./ProcessStepChip";
import { NODE_PADDING, type FlowLink, type LaidNode, flowPath, layoutSankey, valueAdded } from "./sankey-layout";
import { useWidth } from "./use-width";
import "./flows.css";

export type { FlowLink } from "./sankey-layout";

export interface FlowNode {
    id: string;
    label: string;
    badges?: NodeBadgeProps[];
    // /manufacturing step ids that make this node.
    steps?: string[];
    // "value": a source of value added rather than a part (labour and
    // overhead, gross profit); drawn in its own tone with its links tinted.
    // "unpriced": hatched with its links, for a flow whose size is not known.
    tone?: "value" | "unpriced";
    // Tints the node and its links (a link takes its source's colour, else
    // its target's).
    color?: string;
}

export interface ValueSankeyProps {
    nodes: readonly FlowNode[];
    links: readonly FlowLink[];
    label: string;
    unit?: string;
    format?: (v: number) => string;
    // A node's own value text, when a plain total would mislead (say, shares
    // of different wholes meeting in one node).
    nodeValue?: (id: string, v: number) => string;
    // Caption of the screen-reader table, when it needs more than the label.
    caption?: string;
    // Resting readout in place of the sinks' total; null shows the label alone.
    headline?: string | null;
    // Makes each band readable on its own: hover, tap or focus one and the
    // readout shows this text. Without it only nodes respond.
    linkText?: (source: string, target: string, value: number) => string;
    selectedId?: string | null;
    onSelectNode?: (id: string) => void;
    // Hover or focus moved onto a node (null when it leaves), to light the
    // same part in a linked view.
    onHoverNode?: (id: string | null) => void;
    // Extra content in a node's label block, after its badges.
    renderNode?: (node: FlowNode, laid: LaidNode) => ReactNode;
    // Shared value scale across several Sankeys (see layoutSankey).
    valueMax?: number;
    // The same scale as pixels per unit, horizontal charts only.
    pxPerValue?: number;
    // Nodes stay in the given order, for charts whose values move.
    keepOrder?: boolean;
    orientation?: "auto" | "horizontal" | "vertical";
    // Chart height when horizontal; vertical charts grow with their depth.
    height?: number;
}

// Below this width the chart turns top to bottom.
export const VERTICAL_BELOW = 600;
const LABEL_MIN = 64;
const SINK_LABEL = 44;
// Thinnest band a pointer or finger can still hit.
const LINK_HIT = 16;

// The colour as a custom property, so the lit and dimmed states stay in CSS.
const tint = (color: string | undefined) => (color ? ({ "--fk-tint": color } as CSSProperties) : undefined);

function usdFormat(unit: string) {
    return (v: number) => (unit === "USD" && Math.abs(v) < 1e5 ? `$${Math.round(v).toLocaleString("en-US")}` : formatValue(v, unit));
}

// Value-added Sankey: band width is the value that flows, left to right
// (top to bottom on narrow screens). Hover or focus a node to light its
// upstream and downstream paths; click to select it (`onSelectNode`).
export function ValueSankey({ nodes, links, label, caption = label, unit = "USD", format, linkText, nodeValue, headline, selectedId, onSelectNode, onHoverNode, renderNode, valueMax, pxPerValue, keepOrder, orientation = "auto", height = 400 }: ValueSankeyProps) {
    const { ref, width } = useWidth<HTMLElement>(720);
    const fmt = format ?? usdFormat(unit);
    const text = (n: LaidNode) => nodeValue?.(n.id, n.value) ?? fmt(n.value);
    const vertical = orientation === "vertical" || (orientation === "auto" && width < VERTICAL_BELOW);
    const [hover, setHoverState] = useState<string | null>(null);
    // The latest hover and callback, so unmounting mid-hover (a keyed
    // remount on a mode switch) clears the linked view's highlight.
    const hoverRef = useRef<{ id: string | null; cb?: (id: string | null) => void }>({ id: null });
    useEffect(() => {
        hoverRef.current.cb = onHoverNode;
    });
    const setHover = (id: string | null) => {
        setHoverState(id);
        hoverRef.current.id = id;
        onHoverNode?.(id);
    };
    useEffect(() => () => {
        if (hoverRef.current.id !== null) hoverRef.current.cb?.(null);
    }, []);
    const [picked, setPicked] = useState<string | null>(null);
    const selected = selectedId !== undefined ? selectedId : picked;
    const ids = useMemo(() => nodes.map((n) => n.id), [nodes]);
    const depth = useMemo(() => layoutSankey(ids, links, { width: 600, height: 400 }).nodes.reduce((m, n) => Math.max(m, n.depth), 0), [ids, links]);
    const h = vertical ? Math.max(320, (depth + 1) * 150) : height;
    const layout = useMemo(() => layoutSankey(ids, links, {
        width,
        // Room under the last row for its labels.
        height: vertical ? h - SINK_LABEL : h,
        vertical,
        nodeWidth: vertical ? 8 : 10,
        nodePadding: vertical ? 10 : NODE_PADDING,
        valueMax,
        pxPerValue: vertical ? undefined : pxPerValue,
        keepOrder,
    }), [ids, links, width, h, vertical, valueMax, pxPerValue, keepOrder]);
    const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
    const [hoverLink, setHoverLink] = useState<string | null>(null);
    const [pickedLink, setPickedLink] = useState<string | null>(null);
    const linkFocus = linkText && !hover ? (hoverLink ?? pickedLink) : null;
    const activeLink = linkFocus ? layout.links.find((l) => l.key === linkFocus) : undefined;
    const focus = activeLink ? null : (hover ?? selected ?? null);
    const nodePath = useMemo(() => (focus ? flowPath(links, focus) : null), [links, focus]);
    const path = activeLink ? { nodes: new Set([activeLink.source, activeLink.target]), links: new Set([activeLink.key]) } : nodePath;
    const linkName = (l: { source: string; target: string }) => `${byId.get(l.source)?.label ?? l.source} to ${byId.get(l.target)?.label ?? l.target}`;
    const pickLink = (key: string) => setPickedLink((k) => (k === key ? null : key));
    const lit = (id: string) => !path || path.nodes.has(id);
    const sinks = layout.nodes.filter((n) => n.outflow === 0);
    const total = sinks.reduce((s, n) => s + n.value, 0);
    const active = focus ? layout.nodes.find((n) => n.id === focus) : undefined;
    const activeNode = active ? byId.get(active.id) : undefined;
    const select = (id: string) => {
        const next = selected === id ? null : id;
        setPickedLink(null);
        if (selectedId === undefined) setPicked(next);
        onSelectNode?.(next ?? id);
    };
    const labelSide = (n: LaidNode) => (vertical ? "below" : n.x0 < width / 2 ? "right" : "left");
    return <figure className={`fk-sankey${vertical ? " is-vertical" : ""}${path ? " has-focus" : ""}`} ref={ref}>
        <div className="fk-readout" aria-live="polite">
            {activeLink && linkText ? <>
                <span className="fk-readout-name">{linkName(activeLink)}</span>
                <b>{linkText(activeLink.source, activeLink.target, activeLink.value)}</b>
            </> : active && activeNode ? <>
                <span className="fk-readout-name">{activeNode.label}</span>
                <b>{text(active)}</b>
                {active.inflow > 0 && valueAdded(active) > 0 ? <span className="fk-readout-sub">+{fmt(valueAdded(active))} added</span> : null}
            </> : <>
                <span className="fk-readout-name">{label}</span>
                {headline === null ? null : <b>{headline ?? fmt(total)}</b>}
            </>}
        </div>
        <div className="fk-sankey-stage" style={{ height: h }}>
            <svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} aria-hidden="true">
                {layout.links.map((l) => <path key={l.key} style={tint(byId.get(l.source)?.color ?? byId.get(l.target)?.color)} className={`fk-link${!path || path.links.has(l.key) ? " is-lit" : ""}${byId.get(l.source)?.tone ? ` is-${byId.get(l.source)?.tone}` : ""}`}
                    d={l.d} strokeWidth={Math.max(1, l.width)} />)}
                {layout.nodes.map((n) => <rect key={n.id} style={tint(byId.get(n.id)?.color)} className={`fk-node${lit(n.id) ? " is-lit" : ""}${n.id === selected ? " is-selected" : ""}${byId.get(n.id)?.tone ? ` is-${byId.get(n.id)?.tone}` : ""}`}
                    x={n.x0} y={n.y0} width={Math.max(1, n.x1 - n.x0)} height={Math.max(1, n.y1 - n.y0)} />)}
                {linkText ? [...layout.links].sort((a, b) => b.width - a.width).map((l) => <path key={l.key} className="fk-link-hit" d={l.d} strokeWidth={Math.max(LINK_HIT, l.width)}
                    onPointerEnter={() => setHoverLink(l.key)} onPointerLeave={() => setHoverLink(null)} onClick={() => pickLink(l.key)} />) : null}
            </svg>
            {layout.nodes.map((n) => {
                const node = byId.get(n.id);
                if (!node) return null;
                const side = labelSide(n);
                const room = vertical ? n.x1 - n.x0 >= LABEL_MIN : true;
                const pos = side === "below"
                    ? { left: n.x0, top: n.y1 + 4, maxWidth: Math.max(LABEL_MIN, n.x1 - n.x0 - 4) }
                    : side === "right" ? { left: n.x1 + 6, top: (n.y0 + n.y1) / 2 } : { right: width - n.x0 + 6, top: (n.y0 + n.y1) / 2 };
                return <div key={n.id}>
                    <button type="button" className={`fk-node-hit${n.id === selected ? " is-selected" : ""}`}
                        style={{ left: n.x0 - 6, top: n.y0 - 6, width: n.x1 - n.x0 + 12, height: Math.max(12, n.y1 - n.y0 + 12) }}
                        aria-label={`${node.label}: ${text(n)}${n.inflow > 0 && valueAdded(n) > 0 ? `, ${fmt(valueAdded(n))} added` : ""}`}
                        aria-pressed={n.id === selected}
                        onPointerEnter={() => setHover(n.id)} onPointerLeave={() => setHover(null)}
                        onFocus={() => setHover(n.id)} onBlur={() => setHover(null)}
                        onClick={() => select(n.id)} />
                    {room ? <div className={`fk-label is-${side}${lit(n.id) ? "" : " is-dim"}`} style={pos}>
                        <span className="fk-label-line">
                            <span className="fk-label-name">{node.label}</span>
                            <span className="fk-label-value">{text(n)}</span>
                        </span>
                        {node.badges?.length || node.steps?.length || renderNode ? <span className="fk-label-badges">
                            {node.badges?.map((b, i) => <NodeBadge key={i} {...b} />)}
                            {node.steps?.map((s) => <ProcessStepChip key={s} stepId={s} />)}
                            {renderNode?.(node, n)}
                        </span> : null}
                    </div> : null}
                </div>;
            })}
            {linkText ? layout.links.map((l) => <button key={l.key} type="button" className="fk-link-key" style={{ left: l.mid.x, top: l.mid.y }}
                aria-label={`${linkName(l)}: ${linkText(l.source, l.target, l.value)}`} aria-pressed={l.key === pickedLink}
                onFocus={() => setHoverLink(l.key)} onBlur={() => setHoverLink(null)} onClick={() => pickLink(l.key)} />) : null}
        </div>
        <div className="fk-sr">
            <table>
                <caption>{caption}</caption>
                <thead><tr><th scope="col">Node</th><th scope="col">Value</th><th scope="col">Value added</th><th scope="col">Flows into</th></tr></thead>
                <tbody>
                    {layout.nodes.map((n) => <tr key={n.id}>
                        <th scope="row">{byId.get(n.id)?.label ?? n.id}</th>
                        <td>{text(n)}</td>
                        <td>{byId.get(n.id)?.tone === "unpriced" ? text(n) : fmt(valueAdded(n))}</td>
                        <td>{links.filter((l) => l.source === n.id).map((l) => byId.get(l.target)?.label ?? l.target).join(", ")}</td>
                    </tr>)}
                </tbody>
            </table>
        </div>
    </figure>;
}
