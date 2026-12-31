import {
    AI_ARMS_NOTE,
    AI_ROBOTICS_DEFINITION,
    AI_ROBOTS,
    ARM_PRICE_NOTE,
    ARM_RACE,
    ARM_RANGE_NOTE,
    ARM_SHARE_NOTE,
    BOTTOM_UP_FORMULA,
    CROSS_CHECK,
    FACTORY,
    FACTORY_JOINTS_EACH,
    FACTS,
    FLOW_GAPS,
    FLOW_VIEWS,
    GROWTH_NOTE,
    HUMANOID_DESIGNS,
    HUMANOID_GROWTH,
    HUMANOID_JOINTS,
    HUMANOID_POINTS,
    MARKET_AS_OF,
    MARKET_CHARTS,
    MARKET_PATH,
    MARKET_SCOPES,
    MARKET_SPLITS,
    OVERTAKE,
    PRICE_CHECK,
    QUADRUPED_YEAR_ON_YEAR,
    SIZE_CHECK,
    SOURCES,
    armRange,
    armShareNeeded,
    armsTotal,
    bottomUp,
    dollarTotal,
    humanoidTotal,
    isAiRobot,
    jointFlows,
    jointLabel,
    jointTotal,
    robotLabel,
    unpricedRobots,
} from "@/market";
import { absoluteUrl } from "@/server/site";
import { SOURCE_REUSE } from "@/supply-chain/reuse";
import { z } from "zod";
import { json } from "./http";
import { schemaRegistry } from "./schemas";

// /api/v1/market: the /market data. Same wire shape as the MCP tool
// get_market. Records cite sources by id; `sources` lists them once.

const sourceIds = z.array(z.string()).describe("Ids in `sources`.");

const projected = z
    .boolean()
    .describe("True for a forecast, false for a year that has happened.");

const marketOut = z.object({
    as_of: z.string(),
    url: z.string(),
    ai_robotics: z
        .object({
            definition: z.string(),
            robots: z.array(z.string()),
            arms_note: z.string(),
        })
        .describe(
            "The kinds of robot this market view follows. Nobody publishes how many of them run AI.",
        ),
    robot_growth: z.object({
        estimated_by_us: z.literal(true),
        note: z.string(),
        steps: z
            .array(
                z.object({
                    robot: z.enum(["humanoid", "quadruped"]),
                    publisher: z.string(),
                    from: z.string(),
                    to: z.string(),
                    robots_before: z.number(),
                    robots_after: z.number(),
                    years: z.number().int(),
                    times: z.number(),
                    times_per_year: z.number(),
                    projected,
                    source_ids: sourceIds,
                }),
            )
            .describe("Each step compares two figures from one publisher."),
    }),
    sizes: z.array(
        z.object({
            id: z.string(),
            label: z.string(),
            year: z.number().int(),
            usd: z.number(),
            projected,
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
                            projected,
                            note: z.string().optional(),
                        }),
                    ),
                }),
            ),
        }),
    ),
    bottom_up: z
        .object({
            estimated_by_us: z.literal(true),
            formula: z.string(),
            actuators_per_humanoid: z.object({
                typical: z.number(),
                low: z.number(),
                high: z.number(),
                robots: z.number().int(),
                left_out: z
                    .array(
                        z.object({ id: z.string(), name: z.string(), why: z.string() }),
                    )
                    .describe(
                        "Humanoids whose main body is not fully mapped, so not counted.",
                    ),
                hands: z.string(),
            }),
            usd_per_humanoid: z.number(),
            factory_robots_2025: z.object({
                robots: z.number(),
                joints_each: z.number(),
                joints: z.number(),
                usd: z.number(),
            }),
            overtakes_factory_robots_at: z.object({
                humanoids_by_joints: z.number(),
                humanoids_by_usd: z.number(),
            }),
            points: z.array(
                z.object({
                    publisher: z.string(),
                    year: z.number().int(),
                    humanoids: z.number(),
                    projected,
                    actuators: z.number(),
                    usd: z.number(),
                    times_factory_joints: z.number(),
                    times_factory_usd: z.number(),
                    source_ids: sourceIds,
                }),
            ),
        })
        .describe(
            "Humanoids shipped in a year times actuators per robot in today's designs, next to factory robots in 2025.",
        ),
    joint_flows: z.object({
        estimated_by_us: z.literal(true),
        price_notes: z.array(z.string()),
        left_out: z.array(z.string()),
        views: z.array(
            z.object({
                id: z.string(),
                title: z.string(),
                year: z.number().int(),
                projected,
                humanoid_count_by: z.string(),
                total_joints: z.number(),
                total_usd: z
                    .number()
                    .nullable()
                    .describe("Priced robots only; see `not_priced`."),
                not_priced: z.array(z.string()),
                robots: z.array(
                    z.object({
                        robot: z.string(),
                        ai_robotics: z
                            .boolean()
                            .describe(
                                "True for the kinds of robot this view follows, whether or not each one runs AI; false for robots shown only for scale.",
                            ),
                        units: z.number(),
                        joints: z.number(),
                        usd: z.number().nullable(),
                        usd_per_joint: z.number().nullable(),
                        price_basis: z.string(),
                        basis: z.string(),
                        source_ids: sourceIds,
                    }),
                ),
                flows: z.array(
                    z.object({
                        drive: z.string(),
                        robot: z.string(),
                        joints: z.number(),
                        usd: z.number().nullable(),
                    }),
                ),
            }),
        ),
    }),
    arms_vs_humanoids: z
        .object({
            estimated_by_us: z.literal(true),
            projected,
            note: z.string(),
            arm_forecasts: z
                .array(
                    z.object({
                        publisher: z.string(),
                        year: z.number().int(),
                        robots: z.number(),
                        usd: z.number(),
                        joints: z.number(),
                        source_ids: sourceIds,
                    }),
                )
                .describe(
                    "All factory robots, cobots included, lowest first. `forecasts` uses IFR's.",
                ),
            forecasts: z.array(
                z.object({
                    humanoid_count_by: z.string(),
                    arms_usd: z.number(),
                    humanoids_usd: z.number(),
                    arm_share_needed_by_usd: z
                        .number()
                        .describe(
                            "Share of arms that must run AI for those alone to match the humanoids. Above 1, not even all of them would.",
                        ),
                    arms_joints: z.number(),
                    humanoids_joints: z.number(),
                    arm_share_needed_by_joints: z.number(),
                }),
            ),
        })
        .describe("Every robot arm around 2030 against each humanoid forecast."),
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

const whole = (v: number | null) => (v === null ? null : Math.round(v));

export function marketView(): z.infer<typeof marketOut> {
    return {
        as_of: MARKET_AS_OF,
        url: absoluteUrl(MARKET_PATH),
        ai_robotics: {
            definition: AI_ROBOTICS_DEFINITION,
            robots: AI_ROBOTS.map(robotLabel),
            arms_note: AI_ARMS_NOTE,
        },
        robot_growth: {
            estimated_by_us: true,
            note: GROWTH_NOTE,
            steps: [
                ...HUMANOID_GROWTH.map((g) => ({ robot: "humanoid" as const, ...g })),
                { robot: "quadruped" as const, ...QUADRUPED_YEAR_ON_YEAR },
            ].map((g) => ({
                robot: g.robot,
                publisher: g.publisher,
                from: g.from,
                to: g.to,
                robots_before: g.before,
                robots_after: g.after,
                years: g.years,
                times: Number(g.times.toFixed(2)),
                times_per_year: Number(g.timesPerYear.toFixed(2)),
                projected: g.projected,
                source_ids: [...g.sources],
            })),
        },
        sizes: MARKET_SCOPES.map((s) => ({
            id: s.id,
            label: s.label,
            year: s.year,
            usd: s.value,
            projected: false,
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
                points: s.points.map((p) => ({
                    ...p,
                    projected: p.kind === "projection",
                })),
            })),
        })),
        bottom_up: {
            estimated_by_us: true,
            formula: BOTTOM_UP_FORMULA,
            actuators_per_humanoid: {
                typical: HUMANOID_JOINTS,
                low: HUMANOID_DESIGNS.low,
                high: HUMANOID_DESIGNS.high,
                robots: HUMANOID_DESIGNS.robots,
                left_out: HUMANOID_DESIGNS.leftOut.map((r) => ({ ...r })),
                hands: HUMANOID_DESIGNS.handsNote,
            },
            usd_per_humanoid: CROSS_CHECK.perRobot,
            factory_robots_2025: {
                robots: FACTORY.robots,
                joints_each: FACTORY_JOINTS_EACH,
                joints: FACTORY.actuators,
                usd: Math.round(FACTORY.usd),
            },
            overtakes_factory_robots_at: {
                humanoids_by_joints: Math.round(OVERTAKE.joints),
                humanoids_by_usd: Math.round(OVERTAKE.usd),
            },
            points: HUMANOID_POINTS.map((p) => {
                const b = bottomUp(p.humanoids);
                return {
                    publisher: p.publisher,
                    year: p.year,
                    humanoids: p.humanoids,
                    projected: p.projected,
                    actuators: b.actuators,
                    usd: Math.round(b.usd),
                    times_factory_joints: Number(b.timesFactory.toFixed(2)),
                    times_factory_usd: Number(b.timesFactoryUsd.toFixed(2)),
                    source_ids: [...p.sources],
                };
            }),
        },
        joint_flows: {
            estimated_by_us: true,
            price_notes: [PRICE_CHECK, ...SIZE_CHECK],
            left_out: [...FLOW_GAPS],
            views: FLOW_VIEWS.map((v) => ({
                id: v.id,
                title: v.title,
                year: v.year,
                projected: v.projected,
                humanoid_count_by: v.publisher,
                total_joints: jointTotal(v),
                total_usd: whole(dollarTotal(v)),
                not_priced: unpricedRobots(v).map(robotLabel),
                robots: v.inputs.map((i) => ({
                    robot: robotLabel(i.robot),
                    ai_robotics: isAiRobot(i.robot),
                    units: i.units,
                    joints: jointTotal(v, i.robot),
                    usd: whole(dollarTotal(v, i.robot)),
                    usd_per_joint: i.price.usd,
                    price_basis: i.price.note,
                    basis: `${i.unitsNote} ${i.jointsNote}`,
                    source_ids: [...new Set([...i.sources, ...i.price.sources])],
                })),
                flows: jointFlows(v).map((f) => ({
                    drive: jointLabel(f.joint),
                    robot: robotLabel(f.robot),
                    joints: f.joints,
                    usd: whole(f.usd),
                })),
            })),
        },
        arms_vs_humanoids: {
            estimated_by_us: true,
            projected: true,
            note: `${ARM_PRICE_NOTE} ${ARM_RANGE_NOTE} ${ARM_SHARE_NOTE} ${AI_ARMS_NOTE}`,
            arm_forecasts: armRange("usd").map((p, i) => ({
                publisher: p.publisher,
                year: p.year,
                robots: p.robots,
                usd: Math.round(p.amount),
                joints: Math.round(armRange("joints")[i]?.amount ?? 0),
                source_ids: [...p.sources],
            })),
            forecasts: ARM_RACE.map((v) => ({
                humanoid_count_by: v.publisher,
                arms_usd: Math.round(armsTotal(v, "usd")),
                humanoids_usd: Math.round(humanoidTotal(v, "usd")),
                arm_share_needed_by_usd: Number(armShareNeeded(v, "usd").toFixed(3)),
                arms_joints: armsTotal(v, "joints"),
                humanoids_joints: humanoidTotal(v, "joints"),
                arm_share_needed_by_joints: Number(
                    armShareNeeded(v, "joints").toFixed(3),
                ),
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
                value: t.value,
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
