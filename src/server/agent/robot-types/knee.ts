import { makerOf } from "@/brands";
import { ACTUATORS, type Actuator } from "@/catalog";
import { shortlist } from "@/catalog/shortlist";
import { actuatorPath } from "../catalog-md";
import { HUMANOID_USE_CASES, JOINTS } from "../humanoid-joints";
import { mdLink, mdTable, num, usd } from "../md";
import { RATED_SPEED_RPM } from "../rated-speeds";

// The humanoid guide's worked knee: every tagged part that reaches the
// reference load, and what is left when the knee bends deeper.

const G = 9.807;
const MASS_ABOVE_KNEE_KG = 47;
// Horizontal distance from the knee to the center of mass above it. The first
// is the guide's reference pose.
const LEVERS_M = [0.15, 0.2, 0.25] as const;
const RATED_PICK = "tc-drive-tchl-25x";

function load(leverM: number): number {
    return Math.round(MASS_ABOVE_KNEE_KG * G * leverM * 10) / 10;
}

function fit(a: Actuator, needNm: number): string {
    if ((a.rated_torque_nm ?? 0) >= needNm) return "**rated**";
    return (a.peak_torque_nm ?? 0) >= needNm ? "peak only" : "no";
}

function label(a: Actuator): string {
    const link = mdLink(
        `${makerOf(a.brand)} ${a.name.replace(`${makerOf(a.brand)} `, "")}`,
        actuatorPath(a.id),
    );
    return a.availability === "discontinued" ? `${link}, discontinued` : link;
}

const degreesPerSecond = (rpm: number) => `${Math.round(rpm * 6)}°/s`;

export function kneeWorkedExample(): string {
    const knee = JOINTS.find((j) => j.id === "knee");
    if (!knee || knee.torqueNm !== load(LEVERS_M[0]))
        throw new Error("Worked knee no longer matches the guide's knee estimate");
    const fits = shortlist(
        ACTUATORS,
        { torqueNm: knee.torqueNm, useCases: HUMANOID_USE_CASES },
        Number.POSITIVE_INFINITY,
    ).rows.map((r) => r.actuator);
    const loads = LEVERS_M.map(load);
    const table = mdTable(
        [
            "Actuator",
            "Rated N·m",
            "Peak N·m",
            "Mass g",
            "Price",
            ...LEVERS_M.map((m, i) => `${m.toFixed(2)} m: ${loads[i]} N·m`),
        ],
        fits.map((a) => [
            label(a),
            num(a.rated_torque_nm),
            num(a.peak_torque_nm),
            num(a.weight_g, "", 0),
            usd(a.price_usd),
            ...loads.map((need) => fit(a, need)),
        ]),
    );
    const count = (need: number) => fits.filter((a) => fit(a, need) !== "no").length;
    const deepest = loads[loads.length - 1] ?? 0;
    const ratedAtDeeper = fits.filter((a) => fit(a, loads[1] ?? 0) === "**rated**");
    const deeper = `Bending deeper moves the center of mass further behind the knee, and the load grows in step with that distance. At ${LEVERS_M[1].toFixed(2)} m, ${ratedAtDeeper.length === 0 ? "no part covers the load on rated torque" : `${ratedAtDeeper.length} cover the load on rated torque`} and ${count(loads[1] ?? 0)} of ${fits.length} still reach it at peak. At ${LEVERS_M[2].toFixed(2)} m, ${count(deepest)} do.`;
    const sections = [
        "### Worked knee shortlist",
        `Every humanoid-tagged entry that reaches the reference knee's ${knee.torqueNm} N·m, checked again at two deeper bends. The last three columns are the distance from the knee to the center of mass, and the load it makes.`,
        table,
        deeper,
    ];
    const checks = tchlChecks();
    return [...sections, ...(checks ? [checks] : [])].join("\n\n");
}

function tchlChecks(): string | null {
    const a = ACTUATORS.find((x) => x.id === RATED_PICK);
    const ratedRpm = RATED_SPEED_RPM[RATED_PICK];
    if (!a?.rated_torque_nm || !a.max_speed_rpm || !ratedRpm) return null;
    const limit = a.rated_torque_nm / (MASS_ABOVE_KNEE_KG * G);
    return `### Before buying the TCHL-25X

It is the only rated fit, so check what the rating assumes:

- **Cooling:** the catalog holds no mounting plate, heat sink or room temperature for the ${a.rated_torque_nm} N·m rating. Ask TC Drive for them, then hold the load on your own leg until the housing temperature settles.
- **Speed at rated torque:** ${ratedRpm} rpm (${degreesPerSecond(ratedRpm)}) at the output, from 2,000 rpm at the input. Ask for the torque available above that.
- **Top speed:** ${a.max_speed_rpm} rpm (${degreesPerSecond(a.max_speed_rpm)}), or 29.7 rpm (${degreesPerSecond(29.7)}) continuous. Compare both with the fastest knee swing in your gait.
- **Margin:** rated torque runs out when the center of mass is ${limit.toFixed(2)} m behind the knee.
- **Impacts:** ${a.peak_torque_nm} N·m is the start and stop limit. Backdrivability is not documented.
- **Price:** on request.`;
}
