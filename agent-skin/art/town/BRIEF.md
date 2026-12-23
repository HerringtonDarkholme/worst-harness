# Tiny Town: from the render to the browser

The picture is `concepts/town/town.jpg`. This file says how it becomes a live scene. Built: the plate, the board with its chalk, the 56 letter cards, the trains with steam and shadow, the signal, the lamp in the left tunnel, the clock and all controls of the panel (`src/themes/town/stage.js`, `train.js`). Not built: houses that grow with the context, lit windows, the crane, the evening, the snow globes.

## The sources

- `places.py`: all places in picture points. `python3 places.py` writes `src/themes/town/places.js`. The scene reads the same numbers, so words and things cannot drift apart. Change a place only here.
- `kit.py` camera, materials, helpers. `land.py` hills, tracks, grass, trees. `houses.py` houses, station, workshop, church, crane. `trains.py`, `board.py`, `front.py` (panel), `room.py` (room and light).
- `plots.py`: the 24 places for houses, six quarters of four, from left to right; lanes, brook, pond and the place of the crane. Only data. `built=16` (the still) builds plots 0 to 15, `built=0` is the empty table, `built=24 site=0` the full town. Every part of a plot is an object called `plotNN.*`. `details.py`: people, animals, benches, washing lines and all other small things. `morning.py`: sun and sky of the table; `day=old` gives the light from before. It does not reach the board.
- `trains.py` holds two versions of every wagon: the full one for the picture, and a lighter one (`LIGHT`) that is built when `rail.py` runs. Lining is made of flat strips, because the browser trains have no textures. `SMALL` says where the three small trains rest.
- `POND` in `plots.py` is middle x, y, half length, half width, turn; `land.shore(t, r)` gives a point on its edge. `rf` of a plot chooses the roof: 0 red, 1 brown, 2 slate, 3 dark red, 4 thatch, 5 plum, 6 terracotta, 7 slate with moss, 8 brown with moss.
- `far.sh plate.png depth.png out.png`: puts the far edge of the table a little out of focus. The depth comes from `shoot.py layer=depth` (16 bit, black at 28 dm, white at 48 dm from the eye).
- `base.py`: colours, materials, simple bodies and lights, knows nothing of the scene. `kit.py` takes it over and adds the camera. The town needs no other folder.
- `rail.sh /dir /depth.png [wagons]`: the tracks as lines with their light, and the wagons as meshes, packed by `railpack.py` into `rail.js` and `rail.webp`. Run it again after every change of the land, because `rail.webp` holds the depth of the plate.
- `lantern.py`: a real lamp in the left tunnel, `shoot.py ... crop=30,1190,510,1550 layer=fore lantern=1`; the result is `lantern.webp`.
- `poses.py`: every pose of the controls, rendered in its place. `shoot.py w=4752 wide=1 layer=fore poses=/dir [only=stop,deny]`, then `python3 poses.py /dir src/themes/town` writes `hands.webp` and `hands.js`. When a control changes in `front.py`, the plate needs its new rest pose too (`crop=100,1888,3420,2200`).
  The poses of the animals (`tall`, `ewe`, `wether`, from `meadow.py`) belong to the small life. As long as the browser does not use it, leave them out: `python3 poses.py /dir /src/themes/town tall,ewe,wether`. Otherwise they lie over the meadow as still pictures.
- `age.py`: many years of use on the desk, only on its surface. Every object of the front gets an older copy of its material; `shoot.py` calls it (`age=0` leaves it out) and `poses.py` for each pose. The measure is `concepts/town/plates-old-lighter.png`, lower row: polished and cared for. No scratches, chips, stains or holes; the user found those too old.
- `folk.py`: the sheet of the people who walk, and their ways. `shoot.py w=4752 wide=1 layer=fore folk=/dir`, then `python3 folk.py /dir /src/themes/town`. Drawn by `life.js`, not connected in `stage.js` yet.
- `shoot.py train=X` puts the engine at x (4.1 is the platform). Use it for a still to compare the live train with.
- `render.sh shoot.py out=/abs/name w=3456 n=140 ev=.58 [layer=fore|room] [crop=x0,y0,x1,y1] [grass=0]`. `crop` takes two corners. One Blender at a time. Full size takes about a minute a layer on this Mac.
- `casing.py` frame, canopy, posts and drums of the board and the frame of the tasks board; `liv=green|red|coach` tries another livery. `slate.py` slate, wiped traces, ledge with chalk and sponge.
- `all.sh /dir 128`: the wide plate for the browser, packed into `src/themes/town/plate.webp`. About 5 minutes. It calls `finish.sh` (both layers, soft room, a little glow, `plate.png`) and `pack.sh`. `words.html` draws example words for the still only; the real words come from the harness.

## The eye

The eye never moves. It is a shift lens: the film is parallel to the board and to the front panel. `EYE`, `LEAN`, `world(u, v, depth)` and `flat(x, y, z)` in `places.js` are the exact same camera (1 unit = 1 dm, board at z = 0, table at y = 0). Blender x, y, z is x, -z, y there. In three.js: a perspective camera at `EYE`, turned down by `LEAN`, with an off-centre projection from `F` and `C`.

## What is a plate, what is real

| Part | How | Why |
| --- | --- | --- |
| Room | plate, already soft | far away, never changes. Leaves can sway by a small shift of the texture |
| Land, tracks, trees, station, tunnels, tower, board, panel | one plate "empty table" | full quality of the path tracer for one texture read |
| Houses, gardens, fences, lamps | second plate "full town" and an index map | see "Houses" |
| Trains, wagons | real meshes, the light is worked out in the shader and set by numbers against a still | they move and turn on the curve |
| Knob, switch, stop handle, key, two levers | every pose rendered (`hands.webp`), the browser melts two neighbours together | light and shadow are always right, for one texture read |
| Clock | dial in the plate, arc and hand in the shader | they show a value |
| Signal lamps, lamp in the tunnel | light added to the plate | cheap, and nothing of the train is painted over |
| Crane arm | not built | |
| Writing on the slate | letters by the harness (texture), chalk by a shader of the stage; `CHALK` in `stage.js` is the strength, 0 to 1 | words |
| Letters of the tool row | 56 cards are part of the plate and always there; only the letters and the leaves that turn are drawn. All changed cards turn at the same time | words |
| Steam, smoke, dust | soft puffs, 20 to 40 quads in all | live, and cheap |

The still carries trains, crane, signs and controls in one picture. For the browser the plate is rendered without them. Every one of these is an own empty with its parts below it (`Mass`), so it is left out or exported by name: `engine`, `tender`, `coach`, `Explore`, `crane`, `cranearm`, `signalhead`, `knob`, `stop`, `deny`, `allow`, `fast`, `mode`, `slider`, `globe0`, `sign.*`.

## Trains in front of and behind houses

1. `rail.webp` is the depth of the plate for the part of the picture where trains run, lossless, on a fixed scale: 28 to 35.65 dm from the eye.
2. The plate is drawn first, then the wagons. The shader compares its own depth with the map at four points and drops what lies behind. So a wagon goes behind a tree, under the canopy and into the tunnel without any sorting. In the tunnel it also gets dark within 1.2 dm, and it is taken away only 3 dm behind the arch, so nothing pops.
3. The shadow in the sun is a shadow map of the wagons; the dark below them comes from a box for each wagon. How strong it is follows the brightness of the ground AROUND a point, not of the point itself. Otherwise the grass loses its blades.
4. A wagon stands on two bogies: middle and direction come from two points on its line. The wheels turn by the way that was travelled, the rods hang on the wheels.
5. The hidden part of the round trip is 17 dm long, because the main train is 16.6 dm long.

Main train: working = runs, idle = at the platform, waiting = before the red signal. A small train belongs to a subagent; its name board is a sheet of the harness that follows the roof point given by the stage. At most 6 small trains; more share a sign.

## Houses, one by one

Two plates with the same camera and light: A without houses, B with all of them. A third small texture says for every pixel which house it belongs to (shadow included) and how high over its ground it is. The shader shows B where the house is built, otherwise A. A new house grows because the height limit rises from 0 to 1: foundation, walls, roof. One pass, no geometry, and the light is always right.

- House `p` of quarter `q` is `PLOTS[q * 4 + p]`, object names `plot%02d.*`. The still shows plots 0 to 15; 15 is the house under scaffolding. `createTown` works with 6 quarters of 12 plots; ask `stage.size` for `{ quarters: 6, plots: 4 }` or let several files share a house. Grass, trees and lanes of the table are the same in all three states apart from the plots themselves.
- Read = the windows of the house light up. Edit = scaffolding (own small sprite with depth) and the crane turns to the house, lowers its load and comes back. Write = the house grows.
- The land right of the marker of the ruler stays green as long as the context is free. After a compaction the houses go down again and stand in the snow globe.

## Light in windows, and the evening for the goal

1. Render a third picture "lamps only": all windows, street lamps and train lamps on, everything else dark. It is added to the plate. The index map switches it house by house, so one read lights one house.
2. Render a fourth plate "evening": same table, low warm rest of the sun, blue room. The goal fades day into evening in about 6 seconds and then lights the houses one after the other in the order of their distance from the station. Lanterns: 12 warm points on the platform, drawn as quads.
3. The board, the signs and the panel get darker by at most 20 percent, so that words keep their contrast.
4. Wagons blend between a day and an evening bake with the same uniform.

## The small plates

Old brass with engraved slab letters, drawn by `src/themes/town/plates.js` in the browser because their words change: `plate()` works out the metal once for each plate and size, `letter()` cuts the letters in when a text changes. Stop at work and warnings are old red paint with brass letters. A small enamel field says whose train it is, that Fast is on, that a request waits, or that the agent works.  The letters are Rokkitt (`Town Plate` in fonts.css), brought to the height and width of the approved plates; no font of the computer is named in the stack.

## Size and time

- The kept part of the picture is u -0.1875 to 1.1875 and v -0.1132 to 1.1121 (`PLATE`), so that every window shape is filled: 4752 x 2382 points. The still covers only u 0 to 1. Before the big plates: the land and the hedge of trees must reach x = 20 at the back (now 17).
- Memory without mip levels: day A and B 45 MB each, evening and lamps at half size 11 MB each, index and depth about 30 MB. Together about 140 MB. Load A and B first, the evening only when a goal is set.
- Work for one frame: target below 10 ms. Measured with the finished picture read back: see the last lines of this file.
- With nothing moving, draw nothing. "Reduce motion": trains stand, steam stands, houses appear without growing.

## Checked on the still

Words fit their places with National Park and B612 Mono from `node_modules`. Contrast was measured on the plate without letters; see the report of the picture. Letters are 52 points of 3456, the line is 74, prose is at most 2220 wide (about 90 letters).

## Frame time, measured on 23 December 2026

Window 3456 x 2234, picture 2608 x 1686 (the engine limits the number of points, `ratio` in `src/engine/film.js`), with the finished picture read back: at rest 2.7 ms in the middle and 5.0 ms at 95 percent; at work with the main train and three small ones 2.6 to 3.3 ms and 3.2 to 4.9 ms.
