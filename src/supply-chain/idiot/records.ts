import {
    CAR_MOTOR,
    CUP,
    MAGNET_2009,
    MAGNET_MIX,
    MAGNET_SET_2008,
    METAL_2004,
    METAL_LOSSES,
    RING_ROLLED_LOST,
    SWARF_RECOVERY,
} from "./data";

// Every sourced figure of /idiot, for the citation audit.
export function idiotRecords(): unknown {
    return {
        cup: CUP,
        magnet2009: MAGNET_2009,
        magnetSet: MAGNET_SET_2008,
        carMotor: CAR_MOTOR,
        metal2004: METAL_2004,
        magnetMix: MAGNET_MIX,
        losses: METAL_LOSSES,
        cuts: [RING_ROLLED_LOST, SWARF_RECOVERY],
    };
}
