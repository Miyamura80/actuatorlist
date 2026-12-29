import { useState } from "react";
import { num } from "../../lib/format";
import { liftRatio, motorCount, payloadNote } from "../../lib/robots";
import type { Robot, RobotKind } from "../../types";
import { CompanyLogo } from "../CompanyLogo";
import { CopyLinkButton } from "../CopyLinkButton";
import { CountryFlag } from "../CountryFlag";
import { RobotArt } from "../RobotArt";
import { Level, PRICE_CUTS, priceLabel, runtimeLabel, WEIGHT_CUTS } from "./figures";
import { RobotFacts } from "./RobotFacts";
import { RobotLoadout } from "./RobotLoadout";

const KIND_LABEL: Record<RobotKind, string> = {
    humanoid: "humanoid robot",
    robot_arm: "robot arm",
    quadruped: "quadruped robot",
};

// Size stat by body plan: height for humanoids, top speed for quadrupeds,
// reach for arms.
function SizeStat({ robot }: { robot: Robot }) {
    // With no height but a known reach, show the reach under its own label.
    if (robot.kind === "humanoid" && (robot.height_m != null || robot.reach_mm == null))
        return (
            <div>
                <dt>Height</dt>
                <dd>
                    {robot.height_m == null ? "–" : `${num(robot.height_m, 2)} m`}
                    {robot.reach_mm != null && <small className="robot-stat-note">{num(robot.reach_mm)} mm arm</small>}
                </dd>
            </div>
        );
    if (robot.kind === "quadruped")
        return (
            <div>
                <dt>Top speed</dt>
                <dd>{robot.top_speed_mps == null ? "–" : `${num(robot.top_speed_mps, 1)} m/s`}</dd>
            </div>
        );
    return (
        <div>
            <dt>Reach</dt>
            <dd>{robot.reach_mm == null ? "–" : `${num(robot.reach_mm)} mm`}</dd>
        </div>
    );
}

// Thumbnail: prefer the real product photo, but fall back to the 3D
// render if the (hotlinked) image is missing or fails to load, so a rotated
// or 404'd CDN URL never shows a broken-image icon.
function RobotThumb({ robot }: { robot: Robot }) {
    const [failed, setFailed] = useState(false);
    const showPhoto = Boolean(robot.image_url) && !failed;
    return (
        <div
            className="robot-thumb"
            data-photo={showPhoto ? "true" : "false"}
            data-fit={robot.image_fit ?? "contain"}
        >
            {showPhoto ? (
                <img
                    className="robot-photo"
                    src={robot.image_url ?? undefined}
                    alt={`${robot.name} ${KIND_LABEL[robot.kind]} by ${robot.brand}`}
                    loading="lazy"
                    decoding="async"
                    onError={() => setFailed(true)}
                />
            ) : robot.image_fallback === "blank" ? (
                <span className="robot-no-photo">No photo yet</span>
            ) : (
                <RobotArt kind={robot.kind} />
            )}
            {robot.dof != null && <span className="robot-dof">{robot.dof}-DOF</span>}
        </div>
    );
}

interface CardProps {
    robot: Robot;
    active: boolean;
    // Figures instead of icon levels, shared with the side panel.
    raw: boolean;
    // Opens a catalog motor in the side panel.
    onOpen: (actuatorId: string) => void;
}

export function RobotCard({ robot, active, raw, onOpen }: CardProps) {
    const total = motorCount(robot);
    const lift = liftRatio(robot);
    const basis = payloadNote(robot);
    return (
        <article id={`robot-${robot.id}`} className="robot-card" data-active={active}>
            <RobotThumb robot={robot} />

            <div className="robot-body">
                <div className="robot-head">
                    <h3 className="robot-name">{robot.name}</h3>
                    <div className="robot-head-right">
                        <span className="robot-price">
                            <Level icon="usd" value={robot.price_usd} cuts={PRICE_CUTS} raw={raw}>{priceLabel(robot)}</Level>
                        </span>
                        <CopyLinkButton
                            path={`/robots#${robot.id}`}
                            label={`Copy link to ${robot.name}`}
                        />
                    </div>
                </div>
                <p className="robot-brand with-logo">
                    <CompanyLogo name={robot.brand} size={20} />
                    <CountryFlag country={robot.country} />
                    {robot.brand}
                </p>
                <p className="robot-summary">{robot.summary}</p>

                <dl className="robot-stats">
                    <div>
                        <dt>Payload</dt>
                        <dd>
                            {robot.payload_kg == null ? "–" : `${num(robot.payload_kg, 1)} kg`}
                            {basis && <small className="robot-stat-note">{basis}</small>}
                        </dd>
                    </div>
                    <SizeStat robot={robot} />
                    <div>
                        <dt>Weight</dt>
                        <dd>
                            <Level icon="mass" value={robot.weight_kg} cuts={WEIGHT_CUTS} raw={raw}>
                                {robot.weight_kg == null ? "–" : `${num(robot.weight_kg, 2)} kg`}
                            </Level>
                        </dd>
                    </div>
                    <div>
                        <dt>Actuators</dt>
                        <dd>{total > 0 ? total : "–"}</dd>
                    </div>
                    <div>
                        <dt>Runtime</dt>
                        <dd>{runtimeLabel(robot)}</dd>
                    </div>
                    <div>
                        <dt>Payload ÷ wt</dt>
                        <dd>
                            {lift == null ? "–" : lift.toFixed(2)}
                            {lift != null && basis && <small className="robot-stat-note">{basis}</small>}
                        </dd>
                    </div>
                </dl>

                {robot.runtime_note && <p className="robot-runtime-note">Runtime: {robot.runtime_note}</p>}

                <RobotFacts robot={robot} />

                <RobotLoadout robot={robot} onOpen={onOpen} />

                {robot.notes && (
                    <details className="robot-notes">
                        <summary>Data notes</summary>
                        <p>{robot.notes}</p>
                    </details>
                )}

                {robot.product_url && (
                    <a
                        className="robot-link"
                        href={robot.product_url}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Product page →
                    </a>
                )}
            </div>
        </article>
    );
}
