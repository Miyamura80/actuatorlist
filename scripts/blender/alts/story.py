"""The film as data: what is said, what is on screen, and which word brings it in.

BEATS is a list of shots. A line is [text, *overlays]. A "|" in the text marks the
word that brings in the next overlay; an overlay without a mark comes in with its line.
Overlays stay until the shot ends, or until a card or stat replaces them.
"""

BEATS = []
PART = ""


def part(tag):
    global PART
    PART = tag


def beat(name, clip, lines, mode="once", at=0.4, look=(1, 0.5, 0.5, 1.05, 0.5, 0.5), chart=None, source=None, tail=0.7, tag=None, pause=None):
    """mode: once | loop | back | hold. at: seconds, or "line+seconds". look: zoom, x, y at the start and end.
    pause: (frame, until), to hold a frame while the voice explains."""
    BEATS.append({"name": name, "clip": clip, "mode": mode, "at": at, "look": look, "chart": chart, "source": source, "tail": tail, "pause": pause, "tag": tag or PART, "lines": lines})  # fmt: skip


def label(point, dx, dy, title, note="", hot=False):
    return ("label", point, dx, dy, title, note, hot)


def pin(point, x, y, title, note="", hot=False):
    """A label whose box is centred at a fixed place on the 1920 x 1080 screen."""
    return ("pin", point, x, y, title, note, hot)


def card(title, note="", color="white"):
    return ("card", title, note, color)


def foot(point, title, note="", color="white"):
    return ("foot", point, title, note, color)


def stat(value, title, whose, color="cyan"):
    return ("stat", value, title, whose, color)


def fit(good, *rows):
    return ("good" if good else "weak", rows)


# ---------------------------------------------------------------- 1. the joint

part("THE ROBOT")
beat("robot", "robot", [
    ["This is a humanoid robot. The parts in |cyan are its actuators, the motors and gears that move each joint.", card("Actuators in cyan", "layout illustrative", "cyan")],
    ["A walking robot has about twenty five of them in its body, and more in its hands."],
    ["Almost every one is built around the same thing: |a strong magnet made with rare earth metals.", card("One actuator", "motor and gears in one can")],
    ["In this film we take those joints apart, and look at every serious way to build them differently."],
], at="0+0", pause=(45, "2"), tail=1.2)  # fmt: skip

part("THE USUAL JOINT")
beat("joint_explode", "joint_explode", [
    ["Start with the usual joint. Here is what is inside."],
    ["At the back sits the |drive electronics. The |housing holds everything, and carries heat away.",
     label("board", -20, -150, "Drive board"), pin("housing", 430, 940, "Housing", "sheds the heat")],
    ["The |stator is a ring of steel teeth, wrapped in copper wire.", label("stator", 0, -170, "Stator", "steel teeth, copper coils")],
    ["Inside it spins the |rotor. The cyan blocks are the magnets.", label("rotor", 0, 190, "Rotor", "rare earth magnets", True)],
    ["|Planetary gears trade speed for torque. This set turns five times slower, and pushes about five times harder.",
     label("gears", 0, -200, "Planetary gears", "5 to 1, as drawn")],
    ["And the |output flange is the part that moves the leg.", label("flange", 10, 450, "Output", "bolts to the leg")],
], at=0.8)  # fmt: skip

beat("pm_loop", "pm_loop", [
    ["Cut the motor in half, and the idea is simple."],
    ["|Current in the coils makes a magnetic field. The drive moves that field around the ring.", label("coil", -330, -120, "Live coils", "cyan shows the current", True)],
    ["The |magnets on the rotor chase it. That pull is the torque.", label("gap", -700, 330, "Magnets", "chase the field")],
    ["What makes this design so good is that the magnets work for free. They need no power, and they make no heat."],
    ["So nearly all the heat is in the copper, right next to the housing, where it can escape."],
], mode="loop")  # fmt: skip

beat("heatlaw", None, [
    ["Heat is what limits a robot joint. And it grows with the square of the torque."],
    ["Ask for twice the torque, and the copper makes four times the heat."],
    ["So here is the rule for the rest of the film. If a design makes less torque from the same current, it must push more current, and it pays for that in heat."],
], chart="heatlaw", source="Copper loss = current squared times resistance. Torque follows current until the steel saturates.")  # fmt: skip

beat("why", "swarm", [
    ["So why change a design that works so well? Because of where the magnets come from."],
    ["In twenty twenty four, |ninety four percent of sintered rare earth magnets were made in China, by the International Energy Agency's count.",
     stat("94%", "of sintered magnets made in China, 2024", "IEA, as reported")],
    ["Since April twenty twenty five, magnets that contain some of the heavier rare earths need |an export licence.", card("Export licences since April 2025", "Sm, Gd, Tb, Dy, Lu, Sc and Y items (USGS)")],
    ["Robot makers want to build millions of machines. So engineers are asking which joints can do without these magnets."],
], mode="loop", at=0)  # fmt: skip

part("THE OPTIONS")
beat("map", None, [
    ["We started from the list of alternatives on actuator list dot com, and checked what was missing."],
    ["These designs are in production somewhere today. Not always in robots, but in cars, factories, aircraft, cameras and industrial arms."],
    ["These are in pilots, or on sale as samples and development kits."],
    ["And these are still in the lab. We leave them out, apart from one, the oil filled muscle, because it is being offered for testing."],
    ["About ten were missing from the site, and we add the ones that matter most: electrostatic motors, ultrasonic motors, traction drives, and magnetic fluid clutches."],
    ["They fall into three groups. Motors without rare earth magnets. Gears and screws that change what the motor has to do. And actuators that are not motors at all."],
], chart="map", source="Stage is the furthest use we found in any industry, December 2026. It does not mean ready for a robot joint.", tail=1)  # fmt: skip

# ----------------------------------------------------------------- 2. motors

part("INDUCTION MOTOR")
beat("induction_explode", "induction_explode", [
    ["First, the induction motor. It is more than a century old, and it drives much of the world's industry."],
    ["The |housing and the |stator are familiar.", label("housing", -220, -30, "Housing"), label("stator", 0, -190, "Stator", "steel and copper")],
    ["The change is in the |rotor. There are no magnets. It is a stack of steel, with copper bars running through it.", label("rotor", 10, 230, "Rotor", "copper bars, no magnets", True)],
    ["The |cover and bearing close it up.", label("cover", 60, -110, "Cover")],
], at=1.2)  # fmt: skip
beat("induction_versus", "induction_versus", [
    ["Put the magnet motor beside it, and cut both in half."],
    ["On the left, a thin ring of |magnets. On the right, |bars of copper, joined at each end by a ring.",
     foot("left_foot", "Magnet motor", "rare earth magnets"), foot("right_foot", "Induction motor", "28 copper bars, as drawn", "cyan")],
    ["Everything else is ordinary steel and copper, which every motor factory already buys."],
], at="0+1.5")  # fmt: skip
beat("induction_loop", "induction_loop", [
    ["Here is how it works. The stator field sweeps round, just as before."],
    ["As it passes the |copper bars, it drives a current in them, the way a transformer does.", label("rotor", 560, -250, "Rotor bars", "current is induced here", True)],
    ["That current makes the rotor a magnet, for as long as the field keeps slipping past it."],
    ["And that is the weakness. The rotor must always turn a little slower than the field, even when the robot is only standing still and holding a load."],
    ["The current in those bars makes |heat in the middle of the motor, and it has to cross the air gap to get out.", card("Heat inside the rotor", "it must cross the air gap to escape", "hot")],
], mode="loop")  # fmt: skip
beat("cage_make", "cage_make", [
    ["Making the rotor is quick. Punch steel sheets, stack them, then cast or push in the bars, and join them with |end rings.", label("ring", 330, -60, "End ring", "joins the bars")],
    ["Aluminium is the easy choice, because it melts at a lower temperature. Copper wastes less power, but it wears out the casting dies sooner."],
], at="0+1")  # fmt: skip
beat("induction_heat", None, [
    ["What does that mean in a joint? Take a small robot actuator, and hold ten newton metres. The maker's own table says the magnet version runs about four minutes before it is too hot."],
    ["An induction motor of the same size makes roughly three quarters of the torque for the same heat. In our estimate, it lasts about half a minute."],
], chart="duel:induction", tail=1.2)  # fmt: skip
beat("induction_fit", "induction_explode", [
    ["So the induction motor is a |good fit where it can spin fast, and size is not critical. Wheels, pumps, conveyors, a robot's base.",
     fit(True, "wheels and pumps", "cheap, easy supply", "no magnets to lose")],
    ["It is a |weaker fit for a knee or an elbow, which must hold still under load.", fit(False, "holding a load still", "small, hollow joints", "rotor heat")],
], mode="back", at=0.5, tail=1.2)  # fmt: skip

part("SWITCHED RELUCTANCE")
beat("srm_explode", "srm_explode", [
    ["Next, the switched reluctance motor. It has the simplest rotor of all."],
    ["The |stator has twelve teeth, each with its own coil.", label("stator", 0, -190, "Stator", "12 teeth, 12 coils")],
    ["The |rotor is only shaped steel. No magnets, no copper, nothing to burn out.", label("rotor", 10, 230, "Rotor", "8 steel teeth, nothing else", True)],
], at=1.0)  # fmt: skip
beat("srm_versus", "srm_versus", [
    ["Side by side, you can see what has gone. The |magnet ring on the left is simply |missing on the right.",
     foot("left_foot", "Magnet motor", "magnets on the rotor"), foot("right_foot", "Switched reluctance", "bare steel teeth", "cyan")],
], at="0+0.8")  # fmt: skip
beat("srm_loop", "srm_loop", [
    ["Steel is always pulled toward a live magnet. That is the whole trick."],
    ["The drive fires a |pair of coils. The nearest |steel teeth are pulled into line.", label("coil", -330, -120, "Live coils", "one phase at a time", True), label("rotor", 560, -250, "Steel tooth", "pulled into line")],
    ["Just before they line up, that phase switches off, and the next one takes over."],
    ["The rotor carries no current, so it stays cool. The heat is all in the stator, which is the easy place to cool."],
    ["But the pull comes in |steps. The torque ripples, the housing rings, and you can hear it.", card("Torque comes in steps", "ripple and noise, worst at low speed", "hot")],
], mode="loop")  # fmt: skip
beat("srm_heat", None, [
    ["In the same ten newton metre test, we estimate about one minute, against four for the magnet motor."],
    ["Published results vary widely. One well funded prototype matched a magnet motor. Most fall short."],
], chart="duel:srm", tail=1)  # fmt: skip
beat("srm_fit", "srm_explode", [
    ["It is a |good fit for fans, pumps, vacuum cleaners and dusty, hot places.", fit(True, "high speed", "heat and dirt", "lowest cost rotor")],
    ["It is a |weaker fit for a gentle robot hand, or any joint where people will hear it and feel it.", fit(False, "smooth, quiet joints", "fine force control", "standard drives")],
], mode="back", at=0.5, tail=1.2)  # fmt: skip

part("SYNCHRONOUS RELUCTANCE")
beat("synrm_explode", "synrm_explode", [
    ["Synchronous reluctance is the quieter relative. The |stator is the same as in an induction motor.", label("stator", 0, -190, "Stator", "as in an induction motor")],
    ["The |rotor is steel again, but this time it is full of curved slots.", label("rotor", 10, 230, "Rotor", "steel with curved slots", True)],
], at=0.8)  # fmt: skip
beat("synrm_versus", "synrm_versus", [
    ["Cut it open, and the pattern appears. |On the left, magnets. |On the right, steel paths, separated by air.",
     foot("left_foot", "Magnet motor", "magnets on the rotor"), foot("right_foot", "Synchronous reluctance", "steel paths, air slots", "cyan")],
], at="0+0.4")  # fmt: skip
beat("synrm_loop", "synrm_loop", [
    ["Magnetic field passes easily through steel, and badly through air."],
    ["So this rotor has an easy direction, |along the steel ribs, and a hard one, across the slots.", label("rotor", 560, -250, "Steel ribs", "the easy path", True)],
    ["The field turns, and the rotor turns with it, to stay on the easy path. It moves smoothly, in step, with no slip."],
    ["With no current in the rotor, there is almost no heat there. A B B, which sells these motors, says its windings run up to |thirty degrees cooler than a comparable induction motor.",
     stat("30 \u00b0C", "cooler windings than induction, at most", "ABB's own figure")],
    ["The cost is hidden in the drive. This motor draws extra current that does no work, so the electronics must be larger."],
], mode="loop")  # fmt: skip
beat("stack_make", "stack_make", [
    ["It is made by punching |thin steel sheets, and stacking them. A new rotor is mostly a new punching tool.", label("sheet", 430, -40, "Punched sheet", "electrical steel")],
    ["The thin bridges that hold the ribs together are a compromise. Thicker is stronger at high speed. Thinner makes more torque."],
], at="0+0.6")  # fmt: skip
beat("synrm_heat", None, [
    ["At ten newton metres, our estimate is about one and a quarter minutes. Better than induction, still well behind magnets."],
], chart="duel:synrm", tail=1.4)  # fmt: skip
beat("synrm_fit", "synrm_explode", [
    ["A |good fit for factory pumps and fans, and for joints that can be a little larger.", fit(True, "steady industrial loads", "a cool rotor", "existing factories")],
    ["A |weaker fit where every gram counts, or where the drive must fit inside the joint.", fit(False, "tight weight limits", "small drive electronics", "high overload")],
], mode="back", at=0.5, tail=1.2)  # fmt: skip

part("WOUND ROTOR")
beat("wound_explode", "wound_explode", [
    ["If you can't buy magnets, you can make one from copper wire. That is the wound rotor motor."],
    ["The |rotor carries its own coils. Sliding |rings on the shaft feed them with current.", label("rotor", 10, 230, "Wound rotor", "copper coils, made magnetic", True), label("rotor_top", 60, -210, "Slip rings", "feed the rotor")],
    ["B M W and Renault both sell electric cars with this kind of motor."],
], at=1.0)  # fmt: skip
beat("wound_versus", "wound_versus", [
    ["Cut in half, the |magnets are replaced by |eight wound poles. The rotor is now a set of electromagnets.",
     foot("left_foot", "Magnet motor", "always on"), foot("right_foot", "Wound rotor", "8 poles, field on demand", "cyan")],
], at="0+0.4")  # fmt: skip
beat("wound_loop", "wound_loop", [
    ["It turns just like a magnet motor, with one extra control. You can turn the field up or down."],
    ["For a car, that is a real gain. At motorway speed a weaker field wastes less power."],
    ["For a robot joint, it hurts. The |rotor coils need power all the time, and their heat is trapped in the middle.", label("rotor", 560, -250, "Rotor coils", "always drawing power", True)],
    ["In simulation, a wound rotor |matched the target torque of a two thousand and ten Prius motor, at the same size. Its efficiency was lower.",
     stat("207 Nm", "simulated, equal to its Prius target", "Published simulation, 2022")],
], mode="loop")  # fmt: skip
beat("wound_heat", None, [
    ["In our joint test, we mark it down for that rotor copper, and estimate about a minute and a half."],
], chart="duel:wound", tail=1.4)  # fmt: skip
beat("wound_fit", "wound_explode", [
    ["A |good fit for car sized motors that run at many speeds.", fit(True, "cars and large machines", "wide speed range", "copper and steel only")],
    ["A |weaker fit for robot joints. We found no robot joint that uses one. Rings, brushes and coils are hard to fit in a hollow shaft.", fit(False, "small hollow joints", "sealed, no wear", "holding still")],
], mode="back", at=0.5, tail=1.2)  # fmt: skip

part("WEAKER MAGNETS")
beat("magnets", None, [
    ["What about keeping the magnet, and changing what it is made of?"],
    ["Magnet strength is measured as energy product. A good rare earth magnet is around fifty."],
    ["Ferrite, the black ceramic on a fridge door, is around five. It is made from iron oxide, and it is cheap."],
    ["Iron nitride is the new one. It uses only iron and nitrogen. In early twenty twenty four, its maker, Niron, had reached about ten. The theory allows far more, but it has not been shown."],
], chart="magnets", source="MIT Technology Review, January 2024. Figures in MGOe, rounded.", tail=1)  # fmt: skip
beat("ferrite_explode", "ferrite_explode", [
    ["You can't just swap ferrite into the same motor. Do that, and a published simulation keeps only half the torque."],
    ["So the |rotor is redesigned. The magnets become long spokes, standing between blocks of steel.", label("rotor", 10, 230, "Spoke rotor", "ferrite between steel", True)],
], at="1+0.2")  # fmt: skip
beat("ferrite_versus", "ferrite_versus", [
    ["Compare them. |On the left, a thin ring. |On the right, ten deep slabs, with far more surface.",
     foot("left_foot", "Magnet motor", "thin rare earth ring"), foot("right_foot", "Ferrite spokes", "10 deep slabs", "cyan")],
], at="0+0.4")  # fmt: skip
beat("ferrite_loop", "ferrite_loop", [
    ["Two |spokes push their field into each steel block, and it all leaves through the narrow face at the gap. A weak magnet, focused, acts like a stronger one.",
     label("rotor", 560, -250, "Steel block", "collects from two spokes", True)],
    ["That recovers a lot. Published studies land between about |sixty five and eighty five percent of the rare earth motor's torque.",
     stat("~72%", "of the torque, same size and heat", "Our estimate from published studies")],
    ["Ferrite has one odd habit. Most magnets are at risk when hot. Ferrite is at risk when cold, so a robot in the snow needs care."],
    ["Iron nitride would drop into the ordinary rotor shape. But we found no published motor test, so we show no torque figure for it."],
], mode="loop")  # fmt: skip
beat("ferrite_heat", None, [
    ["In the joint test, even the redesigned ferrite motor lasts about half a minute. The same size simply isn't enough. In practice you make it bigger, and heavier."],
], chart="duel:ferrite", tail=1.4)  # fmt: skip
beat("ferrite_fit", "ferrite_explode", [
    ["Ferrite is a |good fit where there is room, like a wheel hub, a tool, or a robot's base.", fit(True, "room for a larger motor", "low cost", "hot places")],
    ["It is a |weaker fit in the wrist and the ankle, where weight has to be carried and swung.", fit(False, "wrists and ankles", "deep cold", "same size swaps")],
], mode="back", at=0.5, tail=1.2)  # fmt: skip

part("AXIAL FLUX")
beat("axial_explode", "axial_explode", [
    ["Another route is to change the shape. In an axial flux motor, the parts are flat discs."],
    ["One |rotor disc sits below, with magnets on its face. The |coils sit in the middle. A |second rotor disc sits on top.",
     pin("low", 420, 260, "Rotor disc", "flat magnets", True), label("stator", 0, -230, "Stator", "coils between the discs"), pin("high", 1180, 890, "Second rotor", "pulls from the other side", True)],
], at=1.0)  # fmt: skip
beat("axial_versus", "axial_versus", [
    ["Here is |the usual motor, beside |the flat one. In one, the field crosses the gap sideways. In the other, it runs along the shaft.",
     foot("left_foot", "Radial motor", "field crosses sideways"), foot("right_foot", "Axial flux motor", "field runs along the shaft", "cyan")],
], at="0+0.8")  # fmt: skip
beat("axial_loop", "axial_loop", [
    ["Flat discs give two gains. The pull acts further from the centre, so it has more leverage. And |both faces do work.", pin("gap", 250, 420, "Two air gaps", "both faces push", True)],
    ["The best known example is from Yasa. It reports |fifty nine kilowatts per kilogram, for a car motor of twelve point seven kilograms. That is a short peak, and its own figure.",
     stat("59 kW/kg", "short peak, liquid cooled car motor", "YASA's own figure, prototype")],
    ["Yasa expects about half that power, when it runs continuously. Most high power versions still use rare earth magnets."],
    ["But the large flat face also suits ferrite. Conifer builds motors of this type, and lists one for robots, with production due in early twenty twenty seven."],
    ["The catch is |force. The magnets pull the discs together very hard, across a gap of about a millimetre. So the bearings and discs must be stiff, and the coils in the middle are hard to cool.",
     card("Strong pull, tiny gap", "stiff bearings, and coils that are hard to cool", "hot")],
], mode="loop")  # fmt: skip
beat("axial_heat", None, [
    ["In our joint test, a rare earth axial motor of the same volume could hold ten newton metres without reaching the limit. That rests on our estimate of fifteen percent more torque."],
], chart="duel:axial", tail=1.4)  # fmt: skip
beat("axial_fit", "axial_explode", [
    ["It is a |good fit for short, wide joints, such as a hip, or a wheel.", fit(True, "short, wide joints", "high torque for the weight", "wheel hubs")],
    ["It is a |weaker fit for long thin joints, and for makers without tight tolerance assembly.", fit(False, "long, thin joints", "easy assembly", "cooling the coils")],
], mode="back", at=0.5, tail=1.2)  # fmt: skip

part("ELECTROSTATIC")
beat("estat_explode", "estat_explode", [
    ["Now a motor with no magnetism at all. It works like the static that makes a balloon stick to a wall."],
    ["|Fixed plates and |turning plates are stacked in turn, and sealed in a |can filled with a special fluid.",
     pin("stator", 520, 210, "Fixed plates", "printed circuit boards"), label("rotor", 0, -230, "Turning plates", "on the shaft", True), pin("case", 250, 320, "Sealed can", "holds the fluid")],
], at=1.0, source="After C-Motive's published description. Plate count and spacing are illustrative.")  # fmt: skip
beat("estat_loop", "estat_loop", [
    ["Each plate carries |thin metal strips. Put a high voltage on them, and opposite charges attract.", pin("rotor", 1700, 90, "Electrode strips", "about 2,000 volts", True)],
    ["The voltage moves from strip to strip, and drags the next plate along with it."],
    ["Torque comes from voltage, and not from a steady current. So holding still should need very little power. That is what a robot joint wants."],
    ["C Motive, the company behind it, measured |eighty five percent efficiency, on motors of one and two horsepower.", stat("85%", "efficiency, up to 250 rpm", "C-Motive's own test")],
    ["The catch is |weight. Its first product gives sixty newton metres, and weighs over forty kilograms with its drive. That is little more than one newton metre per kilogram.",
     card("~1.3 Nm per kg, with drive", "C-Motive data sheets, 43 to 48 kg", "hot")],
], mode="loop")  # fmt: skip
beat("estat_fit", "estat_explode", [
    ["So it is a |good fit for conveyors and slow machines. It uses no magnets, and the maker says ninety percent less copper.", fit(True, "slow, steady machines", "holding with little heat", "no magnets, little copper")],
    ["It is a |weaker fit for a robot limb today. It needs thousands of volts, clean fluid, and a lot of plates.", fit(False, "anything that is carried", "compact drives", "high speed")],
], mode="back", at=0.5, tail=1.2)  # fmt: skip

part("ULTRASONIC")
beat("sonic_explode", "sonic_explode", [
    ["This motor also has no magnets and no coils. Cameras have used it since the nineteen eighties."],
    ["A |ceramic ring is bonded under a |metal ring with fine teeth. A |spring presses the |rotor down on top.",
     pin("piezo", 320, 230, "Piezo ceramic", "bends with voltage", True), label("ring", -20, -220, "Toothed ring", "carries the wave"), pin("spring", 1180, 900, "Spring", "keeps it pressed"), label("rotor", -10, -210, "Rotor")],
], at=1.0)  # fmt: skip
beat("sonic_loop", "sonic_loop", [
    ["Drive the ceramic at tens of thousands of cycles a second, and a |wave runs around the ring. It is drawn here far larger than life.", pin("ring", 1700, 985, "Travelling wave", "size exaggerated", True)],
    ["At each crest, the teeth move in tiny ellipses, and push the rotor along, like fingers passing a plate."],
    ["Because the rotor is always pressed down, it |locks when the power is off. It holds a load with no power, and no heat.", stat("0 W", "to hold still", "Follows from the design; PI says the same")],
    ["But it lives on friction. A sixty millimetre motor from Shinsei is rated at |five watts, and weighs about a quarter of a kilogram. Its stator must stay below seventy degrees.",
     card("5 W rated, 0.26 kg", "Shinsei USR60 data sheet", "hot")],
], mode="loop")  # fmt: skip
beat("sonic_fit", "sonic_explode", [
    ["A |good fit for fingers, cameras, and medical scanners, where magnets are not allowed.", fit(True, "fingers and cameras", "holding with no power", "inside MRI scanners")],
    ["A |weaker fit for legs. The surface wears, and the joint can't be pushed back by hand. And the ceramic is more than sixty percent lead.", fit(False, "legs and high power", "being pushed back", "lead free rules")],
], mode="back", at=0.5, tail=1.2)  # fmt: skip

# ------------------------------------------------------- 3. gears and screws

part("GEARS AND SCREWS")
beat("arm", "arm", [
    ["So far we have changed the motor. The other choice is to change the gear."],
    ["A motor makes power by turning fast. A robot joint moves slowly, and pushes hard. The gear converts one into the other."],
    ["With a higher ratio, the motor can be smaller. And a smaller motor needs less magnet, whatever kind it is."],
], mode="loop", at=0, look=(1, 0.5, 0.5, 1.06, 0.5, 0.45))  # fmt: skip

part("CYCLOIDAL GEAR")
beat("cyclo_explode", "cyclo_explode", [
    ["The cycloidal gear is the strong one. Most large industrial robot arms rely on it."],
    ["An |off centre cam pushes two |lobed discs around, inside a |ring of pins.", label("cam", 20, 230, "Cam", "off centre"), label("discs", 0, -210, "Lobed discs", "10 lobes, as drawn", True), pin("ring", 640, 985, "Ring of pins", "11 pins")],
    ["Posts through the holes carry the slow motion to the |output.", pin("out", 250, 260, "Output")],
], at=1.0)  # fmt: skip
beat("cyclo_loop", "cyclo_loop", [
    ["Watch one |lobe. The disc wobbles once for every turn of the motor, and falls back by one pin.", pin("disc", 270, 420, "Disc", "slips back one lobe per turn", True)],
    ["Ten lobes, so ten to one. Real gears go to a hundred and more, by adding a first stage."],
    ["Many lobes share the load at once. So it survives shocks that would strip a normal gear. Nabtesco rates its gears for |five times the normal torque, in an emergency stop.",
     stat("5x", "rated torque, in an emergency", "Nabtesco's own rating")],
    ["The cost is weight, and many ground surfaces that must match to a few thousandths of a millimetre."],
], mode="loop")  # fmt: skip
beat("cyclo_fit", "cyclo_explode", [
    ["A |good fit for hips, waists, and big arms.", fit(True, "hips and waists", "shock loads", "long life")],
    ["A |weaker fit for light wrists, or for hands that must feel a light touch.", fit(False, "light wrists", "feeling a light touch", "low cost machining")],
], mode="back", at=0.4, tail=1.2)  # fmt: skip

part("MAGNETIC GEAR")
beat("maggear_explode", "maggear_explode", [
    ["A magnetic gear has no teeth. The parts never touch."],
    ["There is an |inner ring of magnets, an |outer ring of magnets, and between them |a cage of steel blocks.",
     pin("inner", 1250, 860, "Inner magnets", "4 pole pairs"), pin("outer", 640, 960, "Outer magnets", "22 pole pairs"), label("mod", 0, -200, "Steel blocks", "26 pieces", True)],
], at=0.8)  # fmt: skip
beat("maggear_loop", "maggear_loop", [
    ["The |steel blocks reshape the field of the inner ring, so that the outer ring can lock on to it.", pin("mod", 270, 420, "Steel blocks", "reshape the field", True)],
    ["The two rings have different numbers of magnets. So one turns five and a half times slower than the other."],
    ["There is no oil, and no wear between teeth. |If you overload it, it slips, and then carries on.", card("Overload: it slips", "no broken teeth", "cyan")],
    ["Mitsubishi Heavy Industries has tested one built into a motor, with a target of |six thousand four hundred newton metres.", stat("6,400 Nm", "target peak torque, 150 kW motor", "Mitsubishi Heavy Industries")],
    ["The catch is easy to miss. It uses two rings of magnets, and usually they are rare earth. It can save wear, and still use more magnet."],
], mode="loop")  # fmt: skip
beat("maggear_fit", "maggear_explode", [
    ["A |good fit for ships, wind power, and sealed or very cold places, where oil is a problem.", fit(True, "ships and turbines", "sealed, oil free", "overload protection")],
    ["A |weaker fit if the aim is to use fewer rare earths, or a very stiff joint.", fit(False, "saving magnets", "stiff joints", "high ratio in one stage")],
], mode="back", at=0.4, tail=1.2)  # fmt: skip

part("TRACTION DRIVE")
beat("traction_loop", "traction_loop", [
    ["This one is new to our list. A traction drive turns with |smooth rollers, and no teeth at all.", pin("roller", 270, 420, "Hollow rollers", "slightly springy", True)],
    ["The hollow rollers are squeezed a little, like springs. That grip carries the torque, so there is no play."],
    ["I M Systems says its core carries |one hundred newton metres, and weighs just over half a kilogram, before the housing and bearings are added.",
     stat("100 Nm", "from a 0.55 kg core", "IMSystems' own figure")],
    ["An outside test measured |eighty percent efficiency at full speed and torque. It reached ninety only at low speed.", stat("80%", "at 1,500 rpm and 100 Nm", "Outside dynamometer test, via IMSystems")],
    ["For now, it is a development kit on pre order. The surfaces must be very hard, very smooth, and very round."],
], mode="loop")  # fmt: skip

part("ROLLER SCREW")
beat("screw_cut", "screw_cut", [
    ["Some joints pull like a muscle instead of turning. Tesla's Optimus uses this, the planetary roller screw."],
    ["Open the |nut, and there are |threaded rollers packed around a central |screw.", pin("nut", 300, 960, "Nut"), pin("roller", 1600, 940, "Threaded rollers", "8, as drawn", True), pin("screw", 1650, 180, "Screw")],
], at="1-0.6")  # fmt: skip
beat("screw_loop", "screw_loop", [
    ["Turn the screw, and the rollers orbit. The nut slides along it."],
    ["A ball screw carries its load on small points. Here, long lines of thread share it. One maker claims up to |fifteen times the load of a similar ball screw.",
     stat("15x", "a similar ball screw's load, at most", "A roller screw maker's claim")],
    ["It makes a slim, strong leg, and it takes shocks well."],
    ["But every thread has to be |ground. That is slow work, on machines that few companies make.", card("Every thread is ground", "slow, on specialist machines", "hot")],
], mode="loop")  # fmt: skip
beat("grind", "grind_make", [
    ["This is the grinding step. A |wheel follows the |thread, and takes off a few thousandths of a millimetre at a time.", pin("wheel", 480, 260, "Grinding wheel"), pin("thread", 420, 960, "Hardened thread", "", True)],
    ["Reported times run from about half an hour, to several hours for a long screw. Hold on to that. It comes back when we scale up."],
], mode="loop", at=0)  # fmt: skip

part("CABLE DRIVE")
beat("capstan", "capstan_loop", [
    ["The cable drive is the gentlest gear. A |thin cable wraps a |small drum, and pulls a |large one.",
     pin("cable", 520, 200, "Steel cable", "", True), pin("drum", 190, 300, "Small drum", "on the motor"), pin("wheel", 1730, 985, "Large drum", "moves the joint")],
    ["There are no teeth, so there is no play and very little friction. The motor can feel what the arm touches. Barrett has sold arms built this way since nineteen ninety."],
    ["The motor can also sit back in the body, which makes the arm light. The catch is that cables stretch, wear, and need to be tightened. And the large drum takes up space."],
], mode="loop", at=0)  # fmt: skip

# ------------------------------------------------------------ 4. not motors

part("ELECTRO-HYDRAULIC")
beat("eha_explode", "eha_explode", [
    ["The last group does not use gears. The first of them uses oil."],
    ["A small |motor turns a |pump. A |valve block steers the oil into a |cylinder. All of it is one sealed unit, with only wires going in.",
     label("motor", 60, 190, "Motor"), label("pump", 0, 200, "Pump", "", True), label("block", 0, 210, "Valves"), label("piston", 120, 190, "Cylinder", "", True)],
], at=0.8)  # fmt: skip
beat("eha_loop", "eha_loop", [
    ["Oil hardly compresses. So a small pump moving a little oil can make a very large force at the |piston.", pin("piston", 1000, 985, "Piston", "pushed by oil", True)],
    ["The cylinder can be placed where the force is needed, and it takes hard knocks. One robot joint from Moog and the Italian Institute of Technology gives |a hundred and seventy newton metres, from two point one kilograms.",
     stat("~81 Nm/kg", "hydraulic joint, without its pump", "Our division: 170 Nm, 2.1 kg (Moog, IIT)")],
    ["The F thirty five fighter moves its flight controls with sealed units like this one."],
    ["But the oil never fully stops leaking past the pump. To hold a load still, the motor has to keep turning, and it |heats up. And that motor usually has magnets in it.",
     card("Holding still makes heat", "the pump must keep turning", "hot")],
    ["Boston Dynamics retired its hydraulic Atlas in twenty twenty four, and moved to electric joints."],
], mode="loop")  # fmt: skip
beat("eha_fit", "eha_explode", [
    ["A |good fit for aircraft, diggers and very large robots.", fit(True, "aircraft and diggers", "very high force", "hard knocks")],
    ["A |weaker fit for robots in a home or a warehouse. Leaks, noise, and tiny pump clearances all count against it.", fit(False, "homes and warehouses", "long, still holds", "small sizes")],
], mode="back", at=0.4, tail=1.2)  # fmt: skip

part("AIR MUSCLE")
beat("muscle", "muscle_loop", [
    ["This is an air muscle. A rubber tube sits inside a |woven sleeve.", label("braid", 420, -60, "Woven sleeve", "around a rubber tube", True)],
    ["Blow it up, and the sleeve has to widen. As it widens, it gets shorter, and lifts the weight."],
    ["It is light, soft, and strong. Published figures run from |five hundred to two thousand watts per kilogram. But that counts only the muscle. The compressor, the tank and the valves are left out.",
     stat("500-2,000 W/kg", "muscle only, no compressor", "Published review")],
    ["Festo sells them for factories. They are cheap, use no rare metals, and hold a load with the valve shut."],
    ["They are hard to control precisely, and wasteful. A review puts air systems at ten to thirty percent efficiency."],
], mode="loop", at=0)  # fmt: skip

part("SHAPE MEMORY WIRE")
beat("sma_explode", "sma_explode", [
    ["The smallest actuator here is a wire. It moves the lens in tens of millions of phones."],
    ["Lift off the |can, and there are eight thin |wires, holding the |lens between them.", pin("can", 270, 230, "Can"), pin("wire", 300, 780, "Nickel titanium wire", "", True), pin("lens", 1600, 700, "Lens")],
], at="1-0.2")  # fmt: skip
beat("sma_loop", "sma_loop", [
    ["Pass a current, and the wire |warms. Its crystal structure changes, and it shortens by a few percent.", pin("wire", 1740, 780, "Hot wire", "shorter by a few percent")],
    ["Cut the current, and it cools and is stretched back. By weight, hardly anything pulls harder."],
], mode="loop", at=0)  # fmt: skip
beat("sma_time", None, [
    ["But it can only move as fast as it can cool. A wire a tenth of a millimetre thick cools in under a second. One five times thicker lifts far more, and needs seventeen seconds."],
    ["So its power comes in short pulses, with long gaps. And only one to ten percent of the electricity becomes movement."],
    ["That is why it wins in a camera, and loses in a knee."],
], chart="sma", source="Pull force and cooling time: Dynalloy Flexinol data sheet, 70 \u00b0C wire in still air. Pulse shape is illustrative.")  # fmt: skip

part("OIL-FILLED MUSCLE")
beat("hasel", "hasel_loop", [
    ["Here is the lab design we kept. It is a stack of soft |pouches, filled with |oil, with metal film on the outside.", label("electrode", 380, -110, "Metal film", "3 to 8 kilovolts", True), label("oil", 400, 90, "Oil pouch")],
    ["Switch on a high voltage, and the films zip together. The oil is pushed aside, the pouch goes round, and the stack gets shorter."],
    ["It is fast and quiet, and it needs very little power to hold. Lab versions reach |a hundred and sixty watts per kilogram at peak, and about fifty on average.",
     stat("160 W/kg", "peak in the lab, over 50 average", "Published review, power supply not included")],
    ["Measured efficiency is about fourteen to twenty percent. The force from each pouch is small, and at thousands of volts, one weak spot can end it."],
    ["Artimus Robotics sells samples, and is asking partners to test them."],
], mode="loop", at=0)  # fmt: skip

part("MAGNETIC FLUID CLUTCH")
beat("brake", "brake_loop", [
    ["One more addition. Between two drums sits |oil, full of fine iron powder.", pin("dust", 270, 420, "Iron powder in oil", "", True)],
    ["Power the |coil, and the powder lines up in chains. The oil stiffens, and the drums turn together.", pin("coil", 1790, 1000, "Coil")],
    ["One motor can spin all the time, while clutches like this pass on just as much torque as each joint needs. It is very quick, and gentle to touch."],
    ["The company Exonetik sells |thirty newton metre units. But a slipping clutch turns power into heat, so it suits short, careful movements.", card("30 Nm unit on sale", "Exonetik; slip turns into heat", "hot")],
], mode="loop", at=0)  # fmt: skip

# ----------------------------------------------------------- 5. comparisons

part("TORQUE FOR THE SAME SIZE")
beat("torque", None, [
    ["Now we can compare. First, torque. Every motor here has the same volume, and makes the same heat in its copper."],
    ["The ordinary rare earth motor is one. The axial version is a little better, at about one point one five."],
    ["Then comes the group without rare earths. Wound rotor, synchronous reluctance, switched reluctance, induction, and redesigned ferrite. They all land between about seventy and eighty five percent."],
    ["And at the bottom, ferrite simply swapped in, at half."],
    ["These bars are our estimates, from published comparisons of larger motors. The thin lines show how far those studies disagree."],
], chart="torque", tail=1.4)  # fmt: skip

part("TEMPERATURE OVER TIME")
beat("temps", None, [
    ["Now temperature. Every motor holds the same ten newton metres. The limit is a hundred and forty five degrees."],
    ["The magnet motor reaches it after about four minutes. The dots are the maker's own table, at three different loads."],
    ["Synchronous reluctance and wound rotor get there in about a minute and a half."],
    ["Induction and ferrite, in about thirty seconds."],
    ["A gap of thirty percent in torque has become a gap of eight times in time. That is the square law at work."],
    ["Real car motors behave the same way. In a government lab, a Prius motor at full power went to a hundred and fifty degrees in eighteen seconds."],
], chart="temps", tail=1.4)  # fmt: skip

part("POWER OVER TIME")
beat("power", None, [
    ["Now turn it round, and ask how much power each one can give. All of them start with a sprint, at double the magnet motor's steady power, at the same speed."],
    ["As each one reaches its limit, the drive has to cut the power. The magnet motor lasts about nine seconds. Induction and ferrite last about four."],
    ["Then they all settle. The magnet motor settles at one hundred percent, axial at a hundred and fifteen, and the others between seventy and eighty five."],
    ["So the difference shows least in a quick jump, and most in long work, like carrying a box up the stairs."],
], chart="power", tail=1.4)  # fmt: skip

part("POWER FOR THE WEIGHT")
beat("wkg", None, [
    ["What about power for each kilogram? Be careful here. Makers weigh different things."],
    ["Filled bars are steady power. Outlined bars are short peaks. And the scale jumps ten times at each line."],
    ["The electrostatic motor and the ultrasonic motor give about twenty to twenty five watts per kilogram. They are made for holding, and for slow work."],
    ["Small electric motors are typically around a hundred, and more in short bursts. The oil filled muscle is close to that."],
    ["Air muscles and hydraulic cylinders look far better. But their pumps, tanks and valves are not on the scale."],
    ["And at the far end, car motors with liquid cooling. A few thousand at peak, and nearly sixty thousand for the Yasa prototype."],
], chart="wkg", tail=1.4)  # fmt: skip

beat("nmkg", None, [
    ["For a joint, torque per kilogram often matters more."],
    ["Among the gears, bare cores look best, at close to two hundred. Put a housing and bearings on, as this cycloidal gear has, and it is nearer sixty."],
    ["The hydraulic joint reaches about eighty, without its pump."],
    ["Conifer's flat robot motor aims for about thirty six at peak, with no gear at all. The electrostatic motor is close to one."],
], chart="nmkg", tail=1.4, tag="TORQUE FOR THE WEIGHT")  # fmt: skip

part("WASTED POWER")
beat("eff", None, [
    ["Efficiency decides battery life, and how much heat you have to remove."],
    ["Good motors, of every kind, sit above ninety percent at their best speed. The electrostatic motor is close, at eighty five."],
    ["Fluids lose far more. Soft muscles and memory wire lose most of it."],
    ["But a standing robot is not at its best speed. It is holding still. Then every ordinary motor is zero percent efficient. It makes heat, and does no work."],
    ["Only a few designs hold for free, or nearly so. The ultrasonic motor, a closed valve, and the two that run on voltage instead of current."],
], chart="eff", tail=1.4)  # fmt: skip

# ------------------------------------------------------------- 6. scaling up

part("SCALING UP")
beat("demand", "swarm", [
    ["Now suppose the demand really comes."],
    ["About thirteen thousand humanoids were shipped in twenty twenty five. For twenty thirty, |Goldman Sachs is reported to expect about nine hundred thousand a year, and Bank of America one point two million.",
     card("2030: 0.9 to 1.2 million a year", "Goldman Sachs and Bank of America, as reported")],
    ["For twenty thirty five, they say |six and a half to ten million.", card("2035: 6.5 to 10 million a year", "forecasts, not orders")],
    ["So let's test two cases. One million robots a year, and ten million."],
], mode="loop", at=0)  # fmt: skip
beat("magneed", None, [
    ["Start with the magnets. Our own count, joint by joint, gives about one point two kilograms in each robot. The research firm Adamas expects about four."],
    ["At one million robots, that is one to four thousand tonnes. The world makes roughly three hundred thousand tonnes a year. So it is around one percent."],
    ["At ten million, it is about four to thirteen percent. That is a large new customer, but it is not impossible."],
    ["So the problem is less about how much. It is about where. Nearly all of it comes from one country, and it can need a licence."],
    ["As of late December twenty twenty six, China's wider export rules are reported to be paused, but only until the tenth of January."],
], chart="magneed", source="Our estimate. World output of about 300,000 t a year is an industry figure; sources disagree. Pause date from trade trackers, not confirmed at the ministry.")  # fmt: skip
beat("screws", None, [
    ["Now look at the screws. If each robot used fourteen roller screws, as Optimus is reported to, one million robots would need fourteen million."],
    ["Ten million robots would need a hundred and forty million."],
    ["The two largest factory plans we found add up to about four point four million a year. And those are plans."],
    ["So the grinding machines run out long before the metal does. The same is true for precision gears."],
], chart="screws", source="Our estimate, top-end case: not every robot uses roller screws. Plans: Beite 3.4 million and Xinjian 1 million sets a year, per Chinese press.")  # fmt: skip
beat("limits", None, [
    ["Each alternative has its own narrow point."],
    ["Induction, reluctance and wound motors use steel and copper. Even ten million robots would use less than one percent of the world's copper. Here, the limit is weight, and thin electrical steel."],
    ["Ferrite is plentiful. Iron nitride is not. Niron's first full plant is planned for fifteen hundred tonnes a year, starting in twenty twenty seven."],
    ["Axial motors need precise assembly. Electrostatic motors need high voltage drives, and one maker's fluid."],
    ["Cycloidal gears, traction drives and roller screws all need grinding, and very hard, clean steel."],
    ["Ultrasonic motors need ceramics that contain lead, under a European exemption that has to be renewed. Memory wire needs special melting and drawing, shared with medical devices."],
], chart="limits", tail=1.4)  # fmt: skip

# ---------------------------------------------------------------- 7. verdict

part("WHERE EACH ONE FITS")
beat("verdict", None, [
    ["So what would we build?"],
    ["For knees, hips and ankles, nothing without rare earths matches the magnet motor yet. The best step is to use less magnet, with better gears, better cooling, and axial shapes."],
    ["For wheels, pumps, and a heavy base, the magnet free motors are ready now. Synchronous reluctance and ferrite are the ones to try first."],
    ["For fingers and grippers, look past motors. Ultrasonic, memory wire and soft muscles all earn a place, because they are small, or because they hold for free."],
    ["And for scale, the most useful investment may not be a new motor at all. It may be more grinding machines, and magnets made in more than one country."],
], chart="verdict", tail=1.4)  # fmt: skip

part("")
beat("close", "joint_explode", [
    ["The rare earth motor became the default because it makes the most torque for the least heat."],
    ["Every design in this film gives up some of that, to win something else. A safer supply, a lower price, a silent hold, or a stronger pull."],
    ["The right joint for the next million robots will not be one design. It will be the right one, in each place."],
], mode="back", at="1+1", tail=1.2)  # fmt: skip
beat("sources", None, [[
    "The full list of sources, and every estimate, is in the notes that come with this film.",
]], chart="sources", tail=9)  # fmt: skip

SAY = {
    "A B B": "A.B.B.",
    "C Motive": "C-Motive", "Yasa": "Yahsa", "Shinsei": "Shin-say", "Nabtesco": "Nab-tesco", "Exonetik": "Exo-netic",
    "Niron": "Nigh-ron", "Adamas": "Adda-mas",
}  # fmt: skip
SHOW = {
    "actuator list dot com": "actuatorlist.com", "A B B": "ABB", "B M W": "BMW", "C Motive": "C-Motive", "Yasa": "YASA", "I M Systems": "IMSystems", "F thirty five": "F-35",
}  # fmt: skip


def shown(text):
    text = text.replace("|", "")
    for spoken, written in SHOW.items():
        text = text.replace(spoken, written)
    return text


def spoken(text):
    text = text.replace("|", "")
    for written, said in SAY.items():
        text = text.replace(written, said)
    return text


if __name__ == "__main__":
    words = sum(len(line[0].split()) for b in BEATS for line in b["lines"])
    assert len({b["name"] for b in BEATS}) == len(BEATS)
    print(len(BEATS), "beats", words, "words")
