import { gearboxOnlyIds } from "./evidence";
import type { Actuator } from "./types";

// What a catalog entry is as a purchase: a joint you can bolt on, or a part
// that needs others before it moves. Derived from existing catalog fields.
export type PartKind =
    | "joint"
    | "geared_motor"
    | "reducer"
    | "motor_kit"
    | "drive_board";

type PartRecord = Pick<
    Actuator,
    "id" | "category" | "integrated_driver" | "peak_torque_nm" | "gear_ratio"
>;

export function partKind(a: PartRecord): PartKind {
    if (gearboxOnlyIds.has(a.id)) return "reducer";
    if (a.category === "frameless_driver") {
        // Driver boards and controller chips share a category with frameless
        // motors, but have neither torque nor a gear ratio.
        return a.peak_torque_nm === null && a.gear_ratio === null
            ? "drive_board"
            : "motor_kit";
    }
    return a.integrated_driver === true ? "joint" : "geared_motor";
}

// The kinds that are not a complete joint, and what each still needs.
export const INCOMPLETE_KINDS: readonly {
    kind: Exclude<PartKind, "joint">;
    label: string;
    needs: string;
}[] = [
    { kind: "reducer", label: "Reducers", needs: "a motor, an encoder and a drive" },
    {
        kind: "motor_kit",
        label: "Motors and motor kits",
        needs: "a drive, and usually a gearbox and an encoder",
    },
    {
        kind: "geared_motor",
        label: "Geared motors",
        needs: "a drive, unless the maker confirms one is built in",
    },
    {
        kind: "drive_board",
        label: "Drive boards",
        needs: "a motor and usually a gearbox",
    },
];
