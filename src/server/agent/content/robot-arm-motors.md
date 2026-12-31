# Best motor for a robot arm: servo, stepper or BLDC joint

Pick by how much torque the joint has to hold:

- **Up to about 1.5 N·m:** a smart servo. That covers most wrists and grippers, and every joint of a very short, light arm.
- **Above that:** a BLDC joint actuator with the gearbox, encoder and drive built in.
- **Slow arm, known load, tight budget:** a geared stepper, if you can carry the weight.

Size each joint before you pick a brand. The shoulder and the wrist of one arm often need different motor types.

## Servo vs stepper vs BLDC joint

| | Smart servo | Geared stepper | BLDC joint actuator |
| --- | --- | --- | --- |
| Best for | Wrists, grippers and very short, light arms | Slow arms with a known load | Arms that carry payload, move fast or touch things |
| What you still add | Bus adapter and supply | Gearbox, driver, often an encoder | CAN or EtherCAT adapter and supply |
| Position feedback | Built in | None unless you add an encoder | Built in |
| If overloaded | Stalls and heats up, or shuts down | Can lose steps, unseen without an encoder | The drive limits current and the joint sags |
| Torque control | Only on models with current control | Rare | Usual |
| Watch for | Stall torque sold as the headline | Holding torque quoted at standstill, before the gearbox | Peak torque sold as the headline |

"Servo" describes the feedback loop, so a BLDC joint with an encoder and drive is a servo too. Here it means the small all-in-one bus servos sold for hobby and research arms.

## How much torque each joint needs

Payload and reach set the answer. These are holding torques with the arm straight out, from three example arms. They describe no real product.

{{loads}}

The figures are a floor. Moving the arm, friction and a safety margin add to them. [Size your own arm](/tools/robot-arm-torque-calculator) by changing the link lengths, masses and payload.

## Desktop arm: motors for each joint

Each table holds up to {{per_joint}} parts for the {{desktop}} example: the lightest complete joint from each brand whose **rated** torque covers the load, in production, with a public USD price.

{{desktop_lists}}

## 2 kg payload arm: motors for each joint

The same rule, for the {{mobile}} example.

{{mobile_lists}}

[Compare every robot arm actuator](/actuators).

## Why a servo's headline torque is not its working torque

Servo listings usually lead with stall torque, the point where the motor stops turning. Holding an arm up is continuous work, so compare the load with rated torque. These are the smart servos in the catalog tagged for robot arms with both figures published:

{{servos}}

Another {{unrated}} smart servos tagged for robot arms publish no rated torque in the sources we reviewed. Treat their stall figure as a limit, not a working load, and test the joint at your real duty.

## Using a stepper

The catalog has no stepper motors, so we do not rank models here. If you use one:

- **Read the torque-speed curve.** Torque falls as speed rises. Size at your fastest joint speed, multiplied by the gear ratio.
- **Check the gearbox limit.** Motor torque times ratio can exceed what the gearbox output is allowed to carry.
- **Add an encoder.** It catches lost steps. It does not give the motor more torque.
- **Plan for power loss.** The arm can drop when the coils switch off. Add a brake or a counterweight.
- **Count its weight.** A heavy motor at the elbow loads the shoulder. Mount it near the base and drive the joint with a belt.

## Driver, encoder and control checks

- **Bus:** hobby servos often use TTL serial. BLDC joints mostly use CAN, and some use EtherCAT. Each brand has its own commands, so mixing brands means one driver per brand.
- **Supply:** most smart servos run at about 12 V or less. BLDC joints mostly run at 24 V or 48 V. A mixed arm needs two rails.
- **Encoder side:** an encoder on the motor cannot see play in the gearbox. Look for one on the output if the tip position matters.
- **Control mode:** position control is enough for pick and place. Contact, hand guiding and force control need torque or current control.
- **Software:** check [SDK and ROS support](/sdk) before you buy.

## Before you order

1. Work out the holding torque at each joint, using the mass of the motors you picked.
2. Compare it with rated torque, then check peak torque against your fastest move.
3. Check that the speed still holds under load. Listings usually quote no-load speed.
4. Buy one, hold your real load for as long as the job lasts, and log the temperature.

The [actuator selection guide](/guides/robot-actuator-selection) covers heat, precision and efficiency in depth.

## Questions

### What type of motor is best for a robotic arm?

A geared BLDC joint with an encoder for the shoulder and elbow, and a smart servo where the joint holds about 1.5 N·m or less. A geared stepper suits slow arms with a fixed load.

### Can I use a linear actuator in a robot arm?

Yes, by pushing on a lever across the joint. The torque then changes with the joint angle, so check the worst angle. Rotary joints are simpler to size.

### Can one arm mix motor types?

Yes. A common layout puts BLDC joints at the shoulder and elbow, and light servos at the wrist and gripper. Allow for two supply voltages and two buses.
