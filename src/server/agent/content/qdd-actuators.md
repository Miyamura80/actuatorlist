# QDD actuators for quadruped legs: CyberGear vs AK80-9 vs GIM8108-8

A quasi direct drive (QDD) actuator pairs a large-diameter motor with a low gear reduction, here {{max_ratio}}:1 or less. The leg stays easy to push back through the gearbox, so it can absorb a landing and sense contact through motor current. The cost is less torque per gram than a high-ratio joint.

## CyberGear, AK80-9 V3.0 and GIM8108-8 side by side

{{comparison}}

- **Lightest load, lowest mass:** CyberGear, if you can still find stock.
- **Lowest price for the torque:** GIM8108-8.
- **Highest rated torque and speed:** AK80-9 V3.0.

Read the [AK80-9 and CyberGear evidence review](/comparisons/cubemars-ak80-9-vs-xiaomi-cybergear), or [open all three in Compare](/compare?compare=cubemars-ak80-9,steadywin-gim8108-8,xiaomi-cybergear).

## Can they share a 24 V supply and one CAN bus?

- **24 V supply:** CyberGear is a 24 V part, with a 16 to 28 V operating range in its manual. The catalog lists 24 to 56 V for the GIM8108-8 and 24 to 48 V for the AK80-9. CubeMars gives the AK80-9 ratings at 48 V and its current product page does not state a 24 V range, so confirm that one before you buy.
- **48 V supply:** suits the GIM8108-8 and AK80-9. It is above CyberGear's limit.
- **Speed at 24 V:** no-load speed scales roughly with voltage. Expect about half the 48 V figure from the AK80-9 and GIM8108-8.
- **CAN:** all three have it. Each maker uses its own message format, so one bus still needs a driver per brand, matching bit rates and unique IDs.

## Where the ratings do not compare

{{conditions}}

Unknown means we found no figure in the sources we reviewed. It does not mean unlimited. Size a leg on rated torque, then test repeated peaks on your own mount with the winding temperature logged.

## Shortlist for a 15 kg quadruped

The load is {{load}} N·m at the knee: {{working}}. It is a static floor for a hypothetical robot. Trotting and landing add to it. Each row is the lightest complete joint from one brand with a rated torque that covers it, a reduction of {{max_ratio}}:1 or less, and a public USD price.

{{shortlist}}

CyberGear is missing because its 4 N·m rating is below this load. Heavier robots need more: [size the torque and speed](/tools/motor-torque-calculator) for your own leg.

## Every QDD actuator in the catalog

{{all}}

[See all robot actuators](/actuators), including integrated joints with higher reductions.

## Before you order

- **Hardware revision.** Earlier AK80-9 versions had a lower peak torque. Match the listing to V3.0 KV100.
- **Driver board.** CubeMars and Steadywin also sell these motors without one. The prices here include it.
- **Backlash and output encoder.** A motor-side encoder cannot see play in the gearbox.
- **Heat path.** Bolt the housing to metal and measure how long your peak lasts before the driver limits current.
