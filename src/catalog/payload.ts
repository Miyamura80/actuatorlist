import type { Robot } from "./types";

// What a robot's payload figure covers, for robots where that is unclear from
// the number alone. A plain robot arm has one arm, so it needs no label.
export function payloadBasisLabel(
    r: Pick<Robot, "kind" | "payload_kg" | "payload_basis" | "arms">,
): "per arm" | "whole body" | null {
    if (r.payload_kg == null) return null;
    if (r.payload_basis === "whole_body") return "whole body";
    const severalArms = r.kind === "humanoid" || (r.arms ?? 1) > 1;
    return r.payload_basis === "per_arm" && severalArms ? "per arm" : null;
}
