// The arm calculator's WebMCP argument and result shapes, shared by the page's
// own tool and the site-wide one.
import { type Arm, MAX_LINKS, MIN_LINKS, armReport, validArm } from "../../../src/engineering/arm-torque";
import { type Args, SITE, absoluteRows, numOrNull } from "./webmcp-context";

// Arm model from untyped tool arguments, or an error message for the agent.
export function armFromArgs(args: Args): Arm | string {
    const links = Array.isArray(args.links) ? args.links : [];
    if (links.length < MIN_LINKS || links.length > MAX_LINKS) return `links: ${MIN_LINKS} to ${MAX_LINKS} items`;
    const arm: Arm = {
        payload: numOrNull(args.payload_kg) ?? 0,
        comFraction: numOrNull(args.com_fraction) ?? 0.5,
        links: links.map((raw, i) => {
            const l = (raw ?? {}) as Args;
            return {
                length: numOrNull(l.length_m) ?? 0,
                mass: numOrNull(l.mass_kg) ?? 0,
                actuatorMass: i === links.length - 1 ? 0 : (numOrNull(l.actuator_mass_kg) ?? 0),
            };
        }),
    };
    return validArm(arm) ? arm : "Lengths must be above 0, masses 0 or more, com_fraction 0 to 1";
}

// armReport with absolute URLs, as every other tool result here returns.
export function armResult(arm: Arm) {
    const report = armReport(arm);
    return {
        assumptions: report.assumptions,
        joints: report.joints.map((j) => ({
            ...j,
            shortlist: absoluteRows(j.shortlist),
        })),
        calculator_url: `${SITE}${report.calculator_path}`,
    };
}

export const ARM_INPUT_SCHEMA = {
    type: "object",
    properties: {
        links: {
            type: "array",
            minItems: MIN_LINKS,
            maxItems: MAX_LINKS,
            description: "From the base outward",
            items: {
                type: "object",
                properties: {
                    length_m: { type: "number", exclusiveMinimum: 0 },
                    mass_kg: { type: "number", minimum: 0 },
                    actuator_mass_kg: {
                        type: "number",
                        minimum: 0,
                        description: "Actuator at this link's far end; ignored on the last link",
                    },
                },
                required: ["length_m", "mass_kg"],
            },
        },
        payload_kg: { type: "number", minimum: 0, description: "Payload plus gripper at the tip" },
        com_fraction: { type: "number", minimum: 0, maximum: 1, description: "Link mass position, default 0.5" },
    },
    required: ["links", "payload_kg"],
};
