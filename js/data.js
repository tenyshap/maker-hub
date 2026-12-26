/* All the words, missions, hints and code live here. Edit this file to change what the hub teaches. */
const STEPS = [
  { id: 'pick', name: 'Plan' }, { id: 'design', name: 'Design' }, { id: 'print', name: 'Print' },
  { id: 'code', name: 'Code' }, { id: 'test', name: 'Test' }, { id: 'journal', name: 'Log' }
];
const SITES = {
  tinkercad: { name: 'Tinkercad', url: 'https://www.tinkercad.com/dashboard', does: 'Design parts' },
  onshape: { name: 'Onshape', url: 'https://cad.onshape.com/documents', does: 'Parametric CAD' },
  mblock: { name: 'mBlock', url: 'https://ide.mblock.cc/', does: 'Code with blocks' },
  python: { name: 'Python editor', url: 'https://python.mblock.cc/', does: 'Code with Python' }
};
const FILAMENT = [['Blue', '#2468e5'], ['White', '#f7f7f4'], ['Red', '#e8402c'], ['Yellow', '#ffcb2e'], ['Green', '#1fa35b'], ['Orange', '#ff7a1a'], ['Purple', '#7a4be0'], ['Black', '#23262e'], ['Gray', '#9aa3b2'], ['Pink', '#f56aa6']];
const HELP = [['steps', 'Step by step', 'Full instructions'], ['hints', 'Hints only', 'Reveal hints when needed'], ['solo', 'Goal only', 'No instructions']];

/* Each task: [what to do, why or how]. Each design/print/code step also has hints, revealed one at a time. */
const TINKER_EXPORT = ['Export it for printing', 'Click Export, pick .STL, and it lands in your Downloads folder.'];
const ONSHAPE_START = ['Create a document and set the units to millimeters', 'Do this first, so every number you type is in mm.'];
const ONSHAPE_EXPORT = ['Export the part as an STL', 'Right-click the part in the parts list, choose Export, pick STL and check the units say millimeter.'];
const MISSIONS = {
  nameplate: {
    title: 'Robot name plate', part: 'nameplate', skill: 'Two colors with one filament change',
    goal: 'Design a two-color name plate, then program the robot to identify itself.',
    twists: ['Add a border around the letters', 'Make a label for a tool or box', 'Make it a race number', 'Add a logo'],
    plan: [['Pick a name', 'Short names can have bigger letters. Up to 12 letters fit in the part maker.'], ['Find a flat spot on your robot', 'Look for somewhere that will not cover a sensor, a wheel or the screen.'], ['Measure that spot in millimetres', 'Your plate has to be smaller than this.']],
    tinker: [['Drag a box onto the workplane', 'Make it a little smaller than the spot you measured, and 2.4 mm tall.'], ['Add the Text shape', 'Type the name. Make it 3.6 mm tall so it stands above the plate.'], ['Sit the letters inside the plate', 'Keep both shapes flat on the workplane. The letters will stick out 1.2 mm on top.'], ['Group the shapes', 'Select both and click Group, so they become one part.'], TINKER_EXPORT],
    onshape: [ONSHAPE_START, ['Sketch the plate', 'Start a sketch on the Top plane. Draw a rectangle and dimension both sides to fit the spot you measured.'], ['Extrude it 2.4 mm', 'Extrude turns the flat sketch into a solid.'], ['Sketch the text on the top face', 'Start a new sketch on the top of the plate and use the Text tool.'], ['Extrude the text 1.2 mm and choose Add', 'Add joins the letters to the plate, so it stays one part.'], ['Change one dimension', 'Double-click the plate size in the first sketch and type a new number. Watch the model update.'], ONSHAPE_EXPORT],
    designHints: ['Is any letter hanging off the edge? Zoom out and look straight down from the top.', 'Very thin letters can break. Try a bigger size or a chunkier font.', 'Look at it from the side. If you cannot see the letters sticking up, make them taller.'],
    color: true,
    blocks: [['event', 'when button A pressed'], ['display', 'print “Hi, I am NAME” and move to a newline'], ['light', 'LED all displays blue'], ['control', 'wait 1 seconds'], ['light', 'turn off LED all']],
    code: name => `import cyberpi
import time

name = "${name}"

while True:
    if cyberpi.controller.is_press("a"):
        cyberpi.console.println("Hi, I am " + name)
        cyberpi.led.on(0, 80, 255, id="all")
        time.sleep(1)
        cyberpi.led.on(0, 0, 0, id="all")
    time.sleep(0.1)`,
    peek: ['Which line waits for button A?', 'The line that starts with “if”. Everything pushed in underneath it happens only when A is pressed.'],
    tweak: ['The three numbers in led.on are red, green and blue, from 0 to 255. Predict what 255, 0, 0 looks like, then try it.', 'How would you make purple? What about white?', 'Change time.sleep(1) to 3. What changes?'],
    bug: ['if cyberpi.controller.is_press("a")\n    cyberpi.console.println("Hi!")', 'The first line needs a colon : at the end. It tells Python that the next lines belong to the “if”.'],
    write: 'Make button B do something different, like a light show with three colors.',
    codeHints: ['Is the robot switched on and plugged in with its cable?', 'Does the editor say Connected? If not, unplug the cable, plug it back in and connect again.', 'Did you press button A on the robot, not on the keyboard?'],
    trials: 'Press A. Does the robot show its name and light up?'
  },
  bumper: {
    title: 'Front bumper', part: 'bumper', skill: 'Measuring so a part fits',
    goal: 'Make a bumper that screws onto your robot, then program it to find a box and push it slowly.',
    twists: ['Shape it like a snow plow', 'Make a wide scoop for balls', 'Add ribs to stiffen the wall', 'Add a mount for a sensor or flag'],
    plan: [['Find two spare screw holes at the front', 'They need to be the same height, with room for a screw.'], ['Measure between the holes', 'Go from the middle of one hole to the middle of the other. Write it down in millimetres.'], ['Measure how wide the front is', 'Decide if your bumper should be wider than the wheels.'], ['Check where the distance sensor looks', 'The sensor is the module with two round openings. Keep the bumper below or outside its view.']],
    tinker: [['Make a flat tab', 'Drag in a box: 22 mm deep, 3 mm tall, and 16 mm wider than your hole measurement.'], ['Make two screw holes', 'Use the cylinder hole shape, 4.4 mm wide. Put them the same distance apart as on your robot.'], ['Add the bumper wall', 'Add a box along the front edge, 3 mm deep. You choose how wide and tall.'], ['Group everything', 'The hole shapes cut through when you group. You should be able to see through them.'], TINKER_EXPORT],
    onshape: [ONSHAPE_START, ['Sketch the tab with its two holes', 'On the Top plane, draw a rectangle 22 mm deep and 16 mm wider than your hole measurement. Add two 4.4 mm circles.'], ['Dimension the hole spacing', 'Dimension from the center of one circle to the center of the other. Keep adding dimensions until the sketch lines turn black, which means it is fully defined.'], ['Extrude the tab 3 mm', 'Pick the area around the circles, so the holes stay open.'], ['Sketch the wall and extrude it', 'On the Top plane, draw a strip 3 mm deep along the front edge. Extrude it up to your wall height and choose Add.'], ['Test the design', 'Change the hole spacing by 5 mm. If the part updates cleanly, change it back. If it breaks, find the missing dimension.'], ONSHAPE_EXPORT],
    designHints: ['Measure the holes again. Even 1 mm off can stop a screw going in.', 'Print the hole test first. It is small, quick, and tells you if the holes line up.', 'Will the wall block the sensor? Make it shorter, or screw it on so the wall points down.'],
    color: false,
    blocks: [['event', 'when button A pressed'], ['control', 'repeat until   distance < 10'], ['sensor', '      ultrasonic 2 (1) distance to an object (cm)'], ['move', '      moves forward at 40 RPM for 0.2 secs'], ['move', 'moves forward at 40 RPM for 1 secs'], ['move', 'moves backward at 40 RPM for 1 secs']],
    code: () => `import cyberpi
import mbot2
import mbuild

speed = 40
stop_at = 10

while not cyberpi.controller.is_press("a"):
    pass

while mbuild.ultrasonic2.get(index=1) > stop_at:
    mbot2.forward(speed, 0.2)

mbot2.forward(speed, 1)
mbot2.backward(speed, 1)`,
    peek: ['Which number decides how close the robot gets before it pushes?', 'stop_at. It is 10, so the robot moves forward in small steps until something is about 10 cm away.'],
    tweak: ['Change stop_at to 20. Will the robot start its push closer or farther away? Predict first.', 'Change speed to 60. Does it still push gently?', 'What happens if you leave out the last line?'],
    bug: ['while mbuild.ultrasonic2.get(index=1) < stop_at:\n    mbot2.forward(speed, 0.2)', 'The sign is backwards. It should be > so the robot keeps going while the box is still far away.'],
    write: 'After the push, make the robot turn around with mbot2.turn(180) and look for another box.',
    codeHints: ['Does the robot move before you press A? Check that the first loop is there.', 'If it never stops, the bumper may be blocking the sensor, or the box may be too small to see.', 'If it stops too early, something else is in front of the sensor. Try an empty floor.'],
    trials: 'Put a light box 50 cm away and press A. Does the robot find it and push it?'
  },
  own: {
    title: 'Custom project', part: 'mount', skill: 'Writing a spec and a plan',
    twists: [], plan: [],
    tinker: [['Block it out with simple shapes', 'Boxes and cylinders first. Details later.'], ['Set the real sizes', 'Click a shape and type the millimetres you measured.'], ['Add holes or a way to attach it', '4.4 mm holes fit the robot’s M4 screws.'], ['Group the shapes', 'Now it is one part.'], TINKER_EXPORT],
    onshape: [ONSHAPE_START, ['Sketch the main shape', 'Pick the plane that matches the side you want flat on the printer.'], ['Dimension it fully', 'Black lines mean fully defined. Blue lines can still move.'], ['Extrude it', 'Type the thickness you need.'], ['Add holes or a way to attach it', 'Sketch 4.4 mm circles for M4 screws, extrude them and choose Remove.'], ONSHAPE_EXPORT],
    designHints: ['Draw it on paper first. Which shape is the biggest piece?', 'Which side should sit flat on the printer? Big flat side down works best.', 'Does part of it hang in the air? Try turning it over, or split it into two parts.'],
    color: false,
    blocks: [['event', 'when button A pressed'], ['control', 'repeat 4'], ['move', '      moves forward 20 cm until done'], ['move', '      turns right 90° until done']],
    code: () => `import cyberpi
import mbot2

while not cyberpi.controller.is_press("a"):
    pass

for side in range(4):
    mbot2.straight(20)
    mbot2.turn(90)`,
    peek: ['This one drives in a square. Which number is the length of each side?', '20. It means 20 cm.'],
    tweak: ['Change range(4) to range(3) and 90 to 120. What shape will it drive?', 'Make the square twice as big.', 'Now change it to do what your idea needs.'],
    bug: ['for side in range(4):\nmbot2.straight(20)', 'The second line needs to be pushed in with spaces, so Python knows it is inside the loop.'],
    write: 'Write the code for your idea. Start with one small thing that works, then add the next.',
    codeHints: ['List what the robot should do, one action at a time. Each action is a line.', 'Which sensor could tell the robot when to start or stop?', 'Try just the first two lines on the robot before you write the rest.'],
    trials: 'Does it meet the requirement?'
  }
};
const PRINT = {
  tasks: [['Open Bambu Studio and add your part', 'Drag the STL file from your Downloads folder onto the build plate.'], ['Check it says Bambu Lab A1', 'The printer name is at the top left. Your filament colors should be listed underneath.'], ['Lay the biggest flat side down', 'Click the part. If it is standing on an edge, use “Lay on face”.'], ['Click Slice plate', 'This turns your part into layers. Look at how long it takes and how much filament it uses.']],
  color: h => [`Add your second color above ${h} mm`, `In the preview, drag the slider on the right to just above ${h} mm. Click the + on it, choose Change Filament, and pick your second color. Then slice again.`],
  hints: ['Part not in Downloads? Go back to Design and save the file again.', 'Red warning? Read the message. It is often “outside the plate” or “needs support”.', 'If it did not stick, wash the plate with an adult, using dish soap, once it is cool.'],
  safety: ['The plate is empty and clean', 'Nothing is in the way of the moving parts', 'Hands, hair and sleeves stay back while it moves. The nozzle is very hot', 'An adult has approved the print and will watch the first layer with me']
};
const LEVELS = [['blocks', 'Blocks', 'Build it'], ['peek', 'Peek', 'Read the Python'], ['tweak', 'Tweak', 'Change and predict'], ['fix', 'Fix', 'Debug'], ['write', 'Write', 'Write your own']];
