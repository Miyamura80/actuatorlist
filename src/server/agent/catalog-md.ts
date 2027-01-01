import {
    ACTUATORS,
    type Actuator,
    CATEGORIES,
    ROBOT_KINDS,
    type Robot,
    type RobotKind,
} from "@/catalog";
import { evidenceFor, fieldCaveat } from "@/catalog/evidence";
import { partKind } from "@/catalog/part-kind";
import { payloadBasisLabel } from "@/catalog/payload";
import { jointRows, robotsUsingActuator } from "@/catalog/query";
import { humanoidLinks, patentLinks } from "@/related/actuator";
import { absoluteUrl } from "../site";
import { measuredSection } from "./benchmarks/markdown";
import { catalogComparisonLinks } from "./comparison-links";
import { engineeringEvidenceSection } from "./engineering-evidence";
import { bullets, humanize, mdLink, mdTable, mdText, num, usd } from "./md";
import {
    engineeringNotes,
    engineeringSources,
    productSelectionNotes,
    productSummary,
    rs01RatedPoint,
} from "./product-content";
import { sizeAJointSection } from "./size-a-joint";

// Markdown fragments describing catalog records. Shared by the page twins,
// llms-full.txt and the prerendered HTML.

export function actuatorPath(id: string): string {
    return `/actuators/${encodeURIComponent(id)}`;
}

export function categoryLabel(slug: string): string {
    return CATEGORIES.find((c) => c.slug === slug)?.label ?? humanize(slug);
}

// "Smart Servo actuator", but "Linear Actuator" and "Driver Board" as is.
function typeNoun(slug: string): string {
    const label = categoryLabel(slug);
    return /(Actuator|Motor|Board)$/.test(label) ? label : `${label} actuator`;
}

const isLinear = (a: Actuator) => a.category === "linear_actuator";

// Peak torque, or peak force for a linear actuator.
export const peakText = (a: Actuator): string =>
    isLinear(a) ? num(a.peak_force_n ?? null, "N") : num(a.peak_torque_nm, "Nm");

// "RobStride 02 (RobStride)" style label used in lists.
export function actuatorLabel(a: Actuator): string {
    return `${a.name} (${a.brand})`;
}

export function actuatorSummary(a: Actuator): string {
    const researched = productSummary(a.id);
    if (researched) return researched;
    const maker = `from ${a.brand}${a.country ? ` (${a.country})` : ""}`;
    // Only what is published: a preview full of "n/a" says nothing.
    const list = (figures: (string | null | false)[]) => {
        const text = figures.filter(Boolean).join(", ");
        return ` ${text[0]?.toUpperCase()}${text.slice(1)}.`;
    };
    const price = `price ${usd(a.price_usd)}`;
    if (partKind(a) === "drive_board") {
        return `Motor controller ${maker}. It drives a separate motor, so it has no torque rating.${list(
            [
                a.voltage_v !== null && `supply ${a.voltage_v} V`,
                a.peak_current_a !== null &&
                    `peak current ${num(a.peak_current_a, "A")}`,
                a.comm?.length ? a.comm.join(", ") : null,
                price,
            ],
        )}`;
    }
    return `${typeNoun(a.category)} ${maker}.${list([
        a.peak_force_n != null && `peak force ${num(a.peak_force_n, "N")}`,
        a.rated_force_n != null && `rated ${num(a.rated_force_n, "N")}`,
        a.stroke_mm != null && `stroke ${num(a.stroke_mm, "mm")}`,
        a.peak_torque_nm !== null && `peak torque ${num(a.peak_torque_nm, "Nm")}`,
        a.rated_torque_nm !== null && `rated ${num(a.rated_torque_nm, "Nm")}`,
        a.weight_g !== null && `weight ${num(a.weight_g, "g", 0)}`,
        a.torque_density_nm_per_kg !== null &&
            `torque density ${num(a.torque_density_nm_per_kg, "Nm/kg")}`,
        price,
    ])}`;
}

// How hard and how fast: along a line, or around an axis.
export function outputRows(a: Actuator): [string, string][] {
    if (isLinear(a))
        return [
            ["Peak force", num(a.peak_force_n ?? null, "N")],
            ["Rated force", num(a.rated_force_n ?? null, "N")],
            ["Max speed", num(a.max_speed_mm_s ?? null, "mm/s")],
            ["Stroke", num(a.stroke_mm ?? null, "mm")],
        ];
    return [
        ["Peak torque", num(a.peak_torque_nm, "Nm")],
        ["Rated torque", num(a.rated_torque_nm, "Nm")],
        ["Max speed", num(a.max_speed_rpm, "rpm", 0)],
    ];
}

function patentSection(a: Actuator): string[] {
    const links = patentLinks(a);
    if (links.length === 0) return [];
    return [
        `## Patent landscape\n\nPatent families since 2010 for this design:\n\n${bullets(links.map((l) => mdLink(l.label, absoluteUrl(l.href))))}`,
    ];
}

function specRows(a: Actuator): string[][] {
    const rows: [string, string][] = [
        ["Category", categoryLabel(a.category)],
        ...outputRows(a),
        ["Gear ratio", a.gear_ratio ?? "n/a"],
        ["Weight", num(a.weight_g, "g", 0)],
        ["Torque density", num(a.torque_density_nm_per_kg, "Nm/kg")],
        ["Price", usd(a.price_usd)],
        ["Price per Nm", a.price_per_nm === null ? "n/a" : `$${num(a.price_per_nm)}`],
        [
            "Backdrivable",
            a.backdrivable === null ? "n/a" : a.backdrivable ? "yes" : "no",
        ],
        ["Backlash", num(a.backlash_arcmin, "arcmin")],
        ["Voltage", a.voltage_v === null ? "n/a" : `${a.voltage_v} V`],
        ["Peak current", num(a.peak_current_a, "A")],
        ["Communication", a.comm?.join(", ") || "n/a"],
        ["Control modes", a.control_modes?.join(", ") || "n/a"],
        ["Encoder", a.encoder ?? "n/a"],
        [
            "Integrated driver",
            a.integrated_driver === null ? "n/a" : a.integrated_driver ? "yes" : "no",
        ],
        ["Availability", a.availability ? humanize(a.availability) : "n/a"],
        ["Data status", evidenceFor(a).label],
    ];
    return rows.map(([k, v]) => {
        if (
            productSummary(a.id) &&
            ["Backlash", "Backdrivable", "Encoder"].includes(k)
        ) {
            return [
                k,
                "Legacy catalog placeholder; not a measured family rating. See engineering notes.",
            ];
        }
        const fields: Record<string, string> = {
            "Peak torque": "peak_torque_nm",
            "Rated torque": "rated_torque_nm",
            "Max speed": "max_speed_rpm",
            "Gear ratio": "gear_ratio",
            Price: "price_usd",
            "Price per Nm": "price_per_nm",
            Voltage: "voltage_v",
            "Peak current": "peak_current_a",
            Weight: "weight_g",
            Encoder: "encoder",
            "Torque density": "torque_density_nm_per_kg",
            Backdrivable: "backdrivable",
            Backlash: "backlash_arcmin",
        };
        const field = fields[k];
        const caveat = field ? fieldCaveat(a, field) : undefined;
        let selectionCaveat: string | undefined;
        if (a.id === "robstride-01" && k === "Rated torque") {
            selectionCaveat = `at ${rs01RatedPoint.rpm} rpm with a ${rs01RatedPoint.cooling}. See Selection notes for the separate 7 N·m rating.`;
        }
        if (
            a.id === "cubemars-ak70-10" &&
            ["Weight", "Backlash", "Torque density", "Integrated driver"].includes(k)
        ) {
            selectionCaveat =
                "catalog value. Confirm shipped configuration (see Selection notes).";
        }
        return [
            k,
            mdText(
                `${v}${caveat ? `: ${caveat}` : ""}${selectionCaveat ? `: ${selectionCaveat}` : ""}`,
            ),
        ];
    });
}

function similarTo(a: Actuator, limit = 5): Actuator[] {
    // The figure each entry is listed with.
    const figure = (b: Actuator) =>
        (isLinear(b) ? b.peak_force_n : b.torque_density_nm_per_kg) ?? -1;
    return ACTUATORS.filter((b) => b.category === a.category && b.id !== a.id)
        .sort((x, y) => figure(y) - figure(x))
        .slice(0, limit);
}

export function actuatorBody(a: Actuator): string {
    const robots = robotsUsingActuator(a.id);
    const similar = similarTo(a);
    const sections = [
        `# ${mdText(a.name)} by ${mdText(a.brand)}`,
        `> ${mdText(actuatorSummary(a))}`,
        `## Specifications\n\n${mdTable(["Spec", "Value"], specRows(a))}${a.id === "cubemars-ak80-9" ? "\n\n**Legacy catalog / revision conflict:** retained catalog fields are not revalidated by this editorial review. Catalog mass is 485 g and motor-side encoder is 14-bit; the [reviewed V3.0 KV100 model page](https://www.cubemars.com/product/ak80-9-v3-0-robotic-actuator.html) lists 490 g and 16-bit inner sensing, while the [AK family manual V3.2.0](https://www.cubemars.com/data/cms/202602/ak-series-prodcut-manual-v3-2-0-for-ak-3-0-robotic-actuator.pdf) lists 21-bit. Confirm the installed revision before using these values or derived torque density; the documentation discrepancy is unresolved." : ""}`,
        `## Use cases\n\n${bullets(a.use_cases.map(humanize))}`,
    ];
    const selection = productSelectionNotes[a.id];
    const sizing = sizeAJointSection(a);
    if (sizing) sections.splice(3, 0, sizing);
    if (selection) sections.splice(3, 0, `## Selection notes\n\n${selection}`);
    if (robots.length > 0) {
        sections.push(
            `## Robots that use it\n\n${bullets(robots.map((r) => `${mdLink(r.name, absoluteUrl(`/robots#${encodeURIComponent(r.id)}`))} by ${mdText(r.brand)}: ${mdText(r.summary)}`))}`,
        );
    }
    const inHumanoids = humanoidLinks(a.id);
    if (inHumanoids.length > 0) {
        sections.push(
            `## In humanoids\n\n${bullets(inHumanoids.map((l) => `${mdLink(l.label, absoluteUrl(l.href))}: ${mdText(l.detail ?? "")}`))}`,
        );
    }
    sections.push(...patentSection(a));
    if (a.notes && !productSummary(a.id) && !selection)
        sections.push(`## Notes\n\n${mdText(a.notes)}`);
    const engineering = engineeringNotes(a.id);
    if (engineering) sections.push(engineering);
    if (a.id === "cubemars-ak80-9" || a.id === "xiaomi-cybergear") {
        sections.push(
            "## Engineering comparison\n\nRead the [AK80-9 V3.0 KV100 versus original CyberGear comparison](/comparisons/cubemars-ak80-9-vs-xiaomi-cybergear) for source-qualified efficiency, thermal duty, precision and modeling boundaries. Hardware/firmware identity and unresolved document conflicts matter; this is not a matched bench test. See the [selection guide](/guides/robot-actuator-selection) for a proposed validation protocol.",
        );
    }
    const measured = measuredSection(a);
    if (measured) sections.push(measured);
    const researchedEvidence = engineeringEvidenceSection(a.id);
    if (researchedEvidence) sections.push(researchedEvidence);
    const sources = [
        ...engineeringSources(a.id),
        a.product_url,
        a.datasheet_url,
        ...a.sources,
    ].filter((u, i, all): u is string => Boolean(u) && all.indexOf(u) === i);
    if (sources.length > 0) {
        sections.push(`## Sources\n\n${bullets(sources.map((u) => mdLink(u, u)))}`);
    }
    if (similar.length > 0) {
        sections.push(
            `## Similar ${mdText(typeNoun(a.category))}s\n\n${bullets(
                similar.map(
                    (s) =>
                        `${mdLink(actuatorLabel(s), absoluteUrl(actuatorPath(s.id)))}: ${isLinear(a) ? peakText(s) : num(s.torque_density_nm_per_kg, "Nm/kg")}`,
                ),
            )}`,
        );
    }
    const comparisons = catalogComparisonLinks([a.id]);
    if (comparisons) sections.push(comparisons);
    sections.push(
        `## Machine-readable\n\n${bullets([
            `JSON: ${absoluteUrl(`/api/v1/actuators/${encodeURIComponent(a.id)}`)}`,
            `Catalog index for agents: ${absoluteUrl("/llms.txt")}`,
        ])}`,
    );
    return sections.join("\n\n");
}

export function actuatorTable(list: readonly Actuator[]): string {
    // Force and stroke only where a list has linear actuators in it, torque
    // only where it has anything else.
    const linear = list.some(isLinear);
    const turning = !linear || !list.every(isLinear);
    return mdTable(
        [
            "Actuator",
            "Brand",
            "Category",
            ...(turning ? ["Peak Nm"] : []),
            ...(linear ? ["Peak N", "Stroke mm"] : []),
            "Weight g",
            ...(turning ? ["Nm/kg"] : []),
            "Price",
        ],
        list.map((a) => [
            mdLink(a.name, absoluteUrl(actuatorPath(a.id))),
            mdText(a.brand),
            mdText(categoryLabel(a.category)),
            ...(turning ? [num(a.peak_torque_nm)] : []),
            ...(linear ? [num(a.peak_force_n ?? null), num(a.stroke_mm ?? null)] : []),
            num(a.weight_g, "", 0),
            ...(turning ? [num(a.torque_density_nm_per_kg)] : []),
            usd(a.price_usd),
        ]),
    );
}

const AVAILABILITY: Record<NonNullable<Robot["availability"]>, string> = {
    shipping: "shipping",
    preorder: "pre-order",
    quote_only: "quote only",
    discontinued: "discontinued",
};

function runtimeFact(r: Robot): string | null {
    if (r.power === "mains") return "Runtime: mains-powered";
    if (r.power !== "battery") return null;
    const value = r.runtime_h == null ? "not published" : `${r.runtime_h} h`;
    return `Runtime: ${value}${r.runtime_note ? ` (${mdText(r.runtime_note)})` : ""}`;
}

function opennessFact(r: Robot): string | null {
    const o = r.openness;
    if (!o) return null;
    const parts = [
        o.cad && "CAD",
        o.urdf && "URDF",
        o.sdk && "SDK source",
        o.bom && "BOM",
    ].filter(Boolean);
    return `Published: ${parts.length ? parts.join(", ") : "none"}`;
}

// Power, buying and openness facts, for robots that have been researched.
function researchFacts(r: Robot): string[] {
    const sourcing = r.actuator_sourcing
        ? `Actuators: ${r.actuator_sourcing === "in_house" ? "designed in-house" : "bought off the shelf"}`
        : null;
    const availability = r.availability
        ? `Availability: ${AVAILABILITY[r.availability]}${r.lead_time ? ` (${mdText(r.lead_time)})` : ""}`
        : null;
    return [runtimeFact(r), sourcing, opennessFact(r), availability].filter(
        (x): x is string => x != null,
    );
}

export const ROBOT_KIND_LABEL: Record<RobotKind, string> = {
    humanoid: "Humanoid",
    robot_arm: "Robot arm",
    quadruped: "Quadruped",
};

const KIND_PLURAL: Record<RobotKind, string> = {
    humanoid: "humanoids",
    robot_arm: "robot arms",
    quadruped: "quadrupeds",
};

// "12 humanoids, 10 robot arms and 10 quadrupeds", in ROBOT_KINDS order.
export function robotKindCounts(robots: readonly Robot[]): string {
    const parts = ROBOT_KINDS.map(
        (k) => [k, robots.filter((r) => r.kind === k).length] as const,
    )
        .filter(([, n]) => n > 0)
        .map(([k, n]) => `${n} ${KIND_PLURAL[k]}`);
    return parts.length > 1
        ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`
        : (parts[0] ?? "no robots");
}

// The size line differs by body plan: height for humanoids, top speed for
// quadrupeds, reach for arms.
function sizeFacts(r: Robot): string[] {
    if (r.kind === "humanoid")
        return [
            `Height: ${num(r.height_m, "m", 2)}`,
            ...(r.reach_mm != null ? [`Arm reach: ${num(r.reach_mm, "mm", 0)}`] : []),
        ];
    if (r.kind === "quadruped") return [`Top speed: ${num(r.top_speed_mps, "m/s", 1)}`];
    return [`Reach: ${num(r.reach_mm, "mm", 0)}`];
}

function motorCell(j: ReturnType<typeof jointRows>[number]): string {
    if (!j.motor) return "not named by its sources";
    const label = `${j.motor.brand} ${j.motor.name}`;
    return j.motor.actuator_id
        ? mdLink(label, absoluteUrl(actuatorPath(j.motor.actuator_id)))
        : mdText(label);
}

// Payload with what it covers, such as "30 kg (per arm)".
export function payloadText(r: Robot): string {
    const basis = payloadBasisLabel(r);
    return `${num(r.payload_kg, "kg")}${basis ? ` (${basis})` : ""}`;
}

export function robotSection(r: Robot, level = 2): string {
    const h = "#".repeat(level);
    const facts = [
        `Brand: ${mdText(r.brand)}${r.country ? ` (${mdText(r.country)})` : ""}`,
        `Type: ${ROBOT_KIND_LABEL[r.kind]}`,
        `Degrees of freedom: ${num(r.dof)}`,
        `Payload: ${payloadText(r)}`,
        ...sizeFacts(r),
        `Weight: ${num(r.weight_kg, "kg", 2)}`,
        `Price: ${usd(r.price_usd)}${r.price_max_usd ? ` to ${usd(r.price_max_usd)}` : ""}`,
        ...researchFacts(r),
        ...(r.notes ? [`Notes: ${mdText(r.notes)}`] : []),
    ];
    const joints = jointRows(r).map((j) => [
        mdText(j.role),
        String(j.count),
        motorCell(j),
        num(j.motor?.peak_torque_nm ?? null, "Nm"),
    ]);
    return [
        `${h} ${mdText(r.name)} by ${mdText(r.brand)}`,
        mdText(r.summary),
        bullets(facts),
        joints.length > 0
            ? mdTable(["Joint", "Count", "Motor", "Peak torque"], joints)
            : "Joint layout not published by its sources.",
    ].join("\n\n");
}
