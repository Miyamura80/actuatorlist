interface ApplicationGroup {
    key: string;
    label: string;
}

// Raw use_case tags are inconsistent, so roll them up into a few buckets.
// robot_arm is on nearly every part, so it never decides a bucket on its own.
const APPLICATION_TAGS: Record<string, readonly string[]> = {
    legged: ["quadruped_leg", "legged_robot"],
    humanoid: ["humanoid_joint", "humanoid"],
    exoskeleton: ["exoskeleton", "mobility"],
    arms: [
        "cobot_joint",
        "cobot_arm",
        "cobot",
        "heavy_arm",
        "swing_arm_manipulator",
        "small_joint",
        "direct_drive_joint",
    ],
    industrial: [
        "industrial_robot_joint",
        "industrial",
        "industrial_servo",
        "industrial_automation",
        "assembly_automation",
        "machine_tool",
        "agv",
        "heavy_positioning",
    ],
    precision: [
        "surgical_robotics",
        "medical_robotics",
        "semiconductor",
        "positioning_stage",
        "gimbal",
    ],
    hobby: ["diy_qdd"],
};
const FALLBACK_APPLICATION = "hobby";

export const APPLICATION_GROUPS: readonly ApplicationGroup[] = [
    {
        key: "legged",
        label: "Legged robots",
    },
    {
        key: "humanoid",
        label: "Humanoids",
    },
    {
        key: "exoskeleton",
        label: "Exoskeletons & mobility",
    },
    {
        key: "arms",
        label: "Cobots & robot arms",
    },
    {
        key: "industrial",
        label: "Industrial automation",
    },
    {
        key: "precision",
        label: "Precision & medical",
    },
    {
        key: "hobby",
        label: "Hobby, DIY & education",
    },
];

export function applicationsOf(a: { use_cases: readonly string[] }): string[] {
    const keys = APPLICATION_GROUPS.map((g) => g.key).filter((key) =>
        a.use_cases.some((u) => APPLICATION_TAGS[key]?.includes(u)),
    );
    return keys.length ? keys : [FALLBACK_APPLICATION];
}
