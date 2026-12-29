import { useState } from "react";
import { DEMO_SCENES, MAGNET_PRESS_LOOP } from "../../../../src/supply-chain/scenes/demos";
import { HERO_ACTUATOR, PRODUCT_CONCEPT } from "../../../../src/supply-chain/scenes/site-art";
import type { RobotKind } from "../../lib/robot-art";
import { ExplodeScene, ProcessLoop } from "../../three";
import { RobotScene } from "../../three/RobotScene";

const SCENES = [...DEMO_SCENES, HERO_ACTUATOR, PRODUCT_CONCEPT];
const ROBOTS: { id: RobotKind; label: string }[] = [
    { id: "robot_arm", label: "Robot arm" },
    { id: "humanoid", label: "Humanoid" },
    { id: "quadruped", label: "Quadruped" },
];
const TABS = [
    ...SCENES.map((s) => ({ id: s.id, label: s.title })),
    { id: MAGNET_PRESS_LOOP.id, label: MAGNET_PRESS_LOOP.title },
    ...ROBOTS,
    ...ROBOTS.map((r) => ({ id: `figure-${r.id}`, label: `${r.label}, whole` })),
];

// The kit's demo bench: one stage, one live scene at a time.
export default function ExplodeKitDemo() {
    const [tab, setTab] = useState(TABS[0]?.id ?? "");
    const scene = SCENES.find((s) => s.id === tab);
    const robot = ROBOTS.find((r) => tab.endsWith(r.id));
    return (
        <div className="sc-lab-3d">
            <div className="sc-lab-tabs" role="tablist" aria-label="Demo scenes">
                {TABS.map((t, i) => (
                    <button
                        key={t.id}
                        type="button"
                        role="tab"
                        id={`x3-tab-${t.id}`}
                        aria-selected={t.id === tab}
                        aria-controls="x3-panel"
                        onClick={() => setTab(t.id)}
                    >
                        <b>{String.fromCharCode(65 + i)}</b>
                        {t.label}
                    </button>
                ))}
            </div>
            <div id="x3-panel" role="tabpanel" aria-labelledby={`x3-tab-${tab}`}>
                {robot ? (
                    <RobotScene key={tab} kind={robot.id} title={robot.label} figure={tab !== robot.id} />
                ) : scene ? (
                    <ExplodeScene key={scene.id} {...scene} />
                ) : (
                    <ProcessLoop loop={MAGNET_PRESS_LOOP} />
                )}
            </div>
        </div>
    );
}
