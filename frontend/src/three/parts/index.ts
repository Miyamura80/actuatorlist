import { partExtent } from "../../../../src/supply-chain/scenes/motion";
import type { PartShape } from "../../../../src/supply-chain/scenes/spec";
import { boltPart, cylinderPart, housingPart, laminationPart, magnetRingPart, ringPart, windingPart } from "./rotary";
import {
    circularSplinePart,
    cycloidPart,
    flexsplinePart,
    planetaryPart,
    spurGearPart,
    waveGeneratorPart,
} from "./drives";
import { ballScrewPart, bearingPart, rollerScrewPart } from "./screws";
import { encoderPart, pcbPart } from "./boards";
import { arcSegmentPart, blockPart } from "./blocks";
import { coilPart, rotorCorePart } from "./cores";
import { broachPart, finishingStonePart, gratingDiscPart, grindingWheelPart, hobPart } from "./tools";
import type { Piece } from "./geometry";

export type { Piece } from "./geometry";

// Chamfer in millimetres: a share of the part's reach, kept below a tooth on
// toothed parts.
function chamferOf(shape: PartShape): number {
    const { module = 99 } = shape.props as { module?: number };
    return Math.min(partExtent(shape).r * 0.016, module * 0.14, 1.2);
}

// Geometry for any part shape. Pure three.js, no React, so tests can build
// every part without a WebGL context.
export function buildPart(shape: PartShape): Piece[] {
    const chamfer = chamferOf(shape);
    switch (shape.component) {
        case "cylinder":
            return cylinderPart(shape.props, chamfer);
        case "ring":
            return ringPart(shape.props, chamfer);
        case "lamination-stack":
            return laminationPart(shape.props, chamfer);
        case "winding-coils":
            return windingPart(shape.props);
        case "magnet-ring":
            return magnetRingPart(shape.props, chamfer);
        case "spur-gear":
            return spurGearPart(shape.props, chamfer);
        case "planetary-stage":
            return planetaryPart(shape.props, chamfer);
        case "flexspline":
            return flexsplinePart(shape.props, chamfer);
        case "wave-generator":
            return waveGeneratorPart(shape.props, chamfer);
        case "circular-spline":
            return circularSplinePart(shape.props, chamfer);
        case "cycloid-disc":
            return cycloidPart(shape.props, chamfer);
        case "ball-screw":
            return ballScrewPart(shape.props, chamfer);
        case "roller-screw":
            return rollerScrewPart(shape.props, chamfer);
        case "bearing":
            return bearingPart(shape.props, chamfer);
        case "encoder":
            return encoderPart(shape.props, chamfer);
        case "pcb":
            return pcbPart(shape.props, chamfer);
        case "housing":
            return housingPart(shape.props, chamfer);
        case "bolt":
            return boltPart(shape.props, chamfer);
        case "block":
            return blockPart(shape.props, chamfer);
        case "arc-segment":
            return arcSegmentPart(shape.props, chamfer);
        case "rotor-core":
            return rotorCorePart(shape.props, chamfer);
        case "coil":
            return coilPart(shape.props);
        case "grinding-wheel":
            return grindingWheelPart(shape.props, chamfer);
        case "hob":
            return hobPart(shape.props, chamfer);
        case "broach":
            return broachPart(shape.props, chamfer);
        case "finishing-stone":
            return finishingStonePart(shape.props, chamfer);
        case "grating-disc":
            return gratingDiscPart(shape.props, chamfer);
    }
}
