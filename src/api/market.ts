import {
    FACTS,
    FLOW_GAPS,
    FLOW_VIEWS,
    MARKET_AS_OF,
    MARKET_CHARTS,
    MARKET_PATH,
    MARKET_SCOPES,
    MARKET_SPLITS,
    SOURCES,
    jointFlows,
    jointLabel,
    jointTotal,
    robotLabel,
} from "@/market";
import { absoluteUrl } from "@/server/site";
import { SOURCE_REUSE } from "@/supply-chain/reuse";
import { z } from "zod";
import { json } from "./http";
import { schemaRegistry } from "./schemas";

// /api/v1/market: the /market data. Same wire shape as the MCP tool
// get_market. Records cite sources by id; `sources` lists them once.

const sourceIds = z.array(z.string()).describe("Ids in `sources`.");

const marketOut = z.object({
    as_of: z.string(),
    url: z.string(),
    sizes: z.array(
        z.object({
            id: z.string(),
            label: z.string(),
            year: z.number().int(),
            usd: z.number(),
            counts: z.string(),
            source_ids: sourceIds,
        }),
    ),
    forecasts: z.array(
        z.object({
            id: z.string(),
            title: z.string(),
            unit: z.enum(["USD", "units"]),
            note: z.string(),
            series: z.array(
                z.object({
                    id: z.string(),
                    label: z.string(),
                    scope: z.string(),
                    published: z.string().optional(),
                    estimated_by_us: z.boolean(),
                    source_ids: sourceIds,
                    points: z.array(
                        z.object({
                            year: z.number().int(),
                            value: z.number(),
                            low: z.number().optional(),
                            high: z.number().optional(),
                            kind: z.enum(["actual", "estimate", "projection"]),
                            note: z.string().optional(),
                        }),
                    ),
                }),
            ),
        }),
    ),
    joint_flows: z.object({
        estimated_by_us: z.literal(true),
        left_out: z.array(z.string()),
        views: z.array(
            z.object({
                id: z.string(),
                title: z.string(),
                total_joints: z.number(),
                robots: z.array(
                    z.object({
                        robot: z.string(),
                        units: z.number(),
                        joints: z.number(),
                        basis: z.string(),
                        source_ids: sourceIds,
                    }),
                ),
                flows: z.array(
                    z.object({
                        drive: z.string(),
                        robot: z.string(),
                        joints: z.number(),
                    }),
                ),
            }),
        ),
    }),
    splits: z.array(
        z.object({
            id: z.string(),
            title: z.string(),
            unit: z.string(),
            note: z.string(),
            source_ids: sourceIds,
            tiles: z.array(
                z.object({
                    group: z.string(),
                    label: z.string(),
                    value: z.number(),
                    estimated_by_us: z.boolean(),
                }),
            ),
        }),
    ),
    inputs: z.array(
        z.object({
            id: z.string(),
            label: z.string(),
            value: z.number(),
            unit: z.string(),
            note: z.string().optional(),
            source_ids: sourceIds,
        }),
    ),
    sources: z.array(
        z.object({
            id: z.string(),
            publisher: z.string(),
            title: z.string(),
            url: z.string(),
            as_of: z.string(),
            confidence: z.enum(["high", "medium", "low"]),
            reuse: z.enum(SOURCE_REUSE),
        }),
    ),
});

export const MarketSchema = marketOut;
schemaRegistry.add(MarketSchema, { id: "Market" });

export function marketView(): z.infer<typeof marketOut> {
    return {
        as_of: MARKET_AS_OF,
        url: absoluteUrl(MARKET_PATH),
        sizes: MARKET_SCOPES.map((s) => ({
            id: s.id,
            label: s.label,
            year: s.year,
            usd: s.value,
            counts: s.counts,
            source_ids: [...s.sources],
        })),
        forecasts: MARKET_CHARTS.map((c) => ({
            id: c.id,
            title: c.title,
            unit: c.unit,
            note: c.note,
            series: c.series.map((s) => ({
                id: s.id,
                label: s.label,
                scope: s.scope,
                ...(s.published ? { published: s.published } : {}),
                estimated_by_us: Boolean(s.own),
                source_ids: [...s.sources],
                points: s.points.map((p) => ({ ...p })),
            })),
        })),
        joint_flows: {
            estimated_by_us: true,
            left_out: [...FLOW_GAPS],
            views: FLOW_VIEWS.map((v) => ({
                id: v.id,
                title: v.title,
                total_joints: Math.round(jointTotal(v)),
                robots: v.inputs.map((i) => ({
                    robot: robotLabel(i.robot),
                    units: i.units,
                    joints: Math.round(jointTotal(v, i.robot)),
                    basis: `${i.unitsNote} ${i.jointsNote}`,
                    source_ids: [...i.sources],
                })),
                flows: jointFlows(v).map((f) => ({
                    drive: jointLabel(f.joint),
                    robot: robotLabel(f.robot),
                    joints: Math.round(f.joints),
                })),
            })),
        },
        splits: MARKET_SPLITS.map((s) => ({
            id: s.id,
            title: s.title,
            unit: s.unit,
            note: s.note,
            source_ids: [...s.sources],
            tiles: s.tiles.map((t) => ({
                group: t.group,
                label: t.label,
                value: Math.round(t.value),
                estimated_by_us: t.derived,
            })),
        })),
        inputs: Object.entries(FACTS).map(([id, f]) => ({
            id,
            label: f.label,
            value: f.value,
            unit: f.unit,
            ...("note" in f && f.note ? { note: f.note } : {}),
            source_ids: [...f.sources],
        })),
        sources: Object.entries(SOURCES).map(([id, s]) => ({
            id,
            publisher: s.publisher,
            title: s.title,
            url: s.url.startsWith("/") ? absoluteUrl(s.url) : s.url,
            as_of: s.asOf,
            confidence: s.confidence,
            reuse: s.reuse,
        })),
    };
}

export const getMarketHandler = (): Response => json(marketView());
