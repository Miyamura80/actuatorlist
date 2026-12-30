// The speed each maker gives for its rated torque, in rpm, as recorded in the
// catalog notes. `max_speed_rpm` is often a no-load figure the part never
// reaches under that torque, so it can't stand in for a missing entry here.
// Left out: cubemars-ri60-kv120, whose approximate 3190 rpm gives over twice the
// power CubeMars lists.
export const RATED_SPEED_RPM: Readonly<Record<string, number>> = {
    "cubemars-ak10-9": 235,
    "cubemars-ak60-6": 490,
    "cubemars-ak70-10": 310,
    "cubemars-ak80-6": 600,
    "cubemars-ak80-9": 390,
    "cubemars-r60-kv115": 3845,
    "cubemars-ri80-v2-kv75": 2430,
    "damiao-dm-j10010-2ec": 100,
    "damiao-dm-j4310-2ec": 120,
    "damiao-dm-j4340-2ec": 36,
    "damiao-dm-j4340p-2ec": 36,
    "damiao-dm-j6248p-2ec": 40,
    "damiao-dm-j8009-2ec": 100,
    "dynamixel-h54-200-s500-r": 29,
    "dynamixel-ph54-200-s500-r": 29,
    "dynamixel-pm54-060-s250-r": 28.3,
    "elephant-mc17": 30,
    "elephant-mc20": 28,
    "encos-ec-a3814-h14-107": 47,
    "encos-ec-a4310-p2-36": 75,
    "encos-ec-a4315-p2-36": 109,
    "encos-ec-a5013-h17-100": 33,
    "encos-ec-a6416-p2-25": 107,
    "fashion-star-rx18-u100h-m": 35,
    "innfos-sca-qdd-lite-ne30-36": 30,
    "leadshine-fm2-05014": 3360,
    "mabuchi-ia-ib-a3bza": 4600,
    "mabuchi-ia-ib-b4bza": 5300,
    "mabuchi-ia-ib-c5bza": 4800, // the manual; the product page says 5000
    "mabuchi-ia-ib-d5bza": 2700,
    "myactuator-rmd-x10-s2-v3": 50,
    "myactuator-rmd-x6-8": 310,
    "myactuator-rmd-x8-120": 127,
    "myactuator-rmd-x8-pro-v2": 122,
    "robstride-00": 100,
    "robstride-03": 100,
    "steadywin-gim6010-8": 120,
    "steadywin-gim8108-8": 110,
    "steadywin-gim8115-36": 31.6,
    // Rated at 2,000 rpm input through 101:1.
    "tc-drive-tchl-17x": 19.8,
    "tc-drive-tchl-25x": 19.8,
};
