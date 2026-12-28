import { useState } from "react";
import { DEMO_SCENES, MAGNET_PRESS_LOOP } from "../../../../src/supply-chain/scenes/demos";
import { HERO_ACTUATOR, PRODUCT_CONCEPT } from "../../../../src/supply-chain/scenes/site-art";
import type { RobotKind } from "../../lib/robot-art";
import { ExplodeScene, ProcessLoop } from "../../three";
import { RobotScene } from "../../three/RobotScene";
import { LOOKS, LOOK_IDS, type LookId } from "../../three/looks/types";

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
];

// The kit's demo bench: one stage, one live scene at a time, in any of the
// four looks or as the original line drawing.
export default function ExplodeKitDemo() {
    const [tab, setTab] = useState(TABS[0]?.id ?? "");
    const [look, setLook] = useState<LookId | null>(null);
    const scene = SCENES.find((s) => s.id === tab);
    const robot = ROBOTS.find((r) => r.id === tab);
    // Robots have no original in this kit; they are canvas drawings elsewhere.
    const shown = robot ? (look ?? "studio") : look;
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
            <div className="sc-lab-tabs sc-lab-looks" role="group" aria-label="Look">
                {!robot && (
                    <button type="button" aria-pressed={look === null} onClick={() => setLook(null)}>
                        Original
                    </button>
                )}
                {LOOK_IDS.map((id) => (
                    <button key={id} type="button" aria-pressed={shown === id} title={LOOKS[id].blurb} onClick={() => setLook(id)}>
                        {LOOKS[id].name}
                    </button>
                ))}
            </div>
            <div id="x3-panel" role="tabpanel" aria-labelledby={`x3-tab-${tab}`}>
                {robot && shown ? (
                    <RobotScene key={`${robot.id}-${shown}`} kind={robot.id} title={robot.label} look={shown} />
                ) : scene ? (
                    <ExplodeScene
                        key={`${scene.id}-${look}`}
                        {...scene}
                        look={look ?? undefined}
                        drive={look ? "slider" : "both"}
                        defaultExplode={look ? undefined : 0.72}
                    />
                ) : (
                    <ProcessLoop key={`${MAGNET_PRESS_LOOP.id}-${look}`} loop={MAGNET_PRESS_LOOP} look={look ?? undefined} />
                )}
            </div>
        </div>
    );
}
