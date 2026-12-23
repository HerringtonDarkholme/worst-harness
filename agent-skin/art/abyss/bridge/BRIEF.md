# Abyss bridge: modelling brief

The bridge of a grand submarine, seen from the pilot's seat, as the full-screen skin of a coding agent. The conversation
text floats in the water in the middle of the window, so the middle of the window stays clear.

**The look** is in `refs/ref0.jpeg`, `ref1.jpeg`, `ref2.jpeg` (the user's own pictures: follow their light, colour, density and
weight; do not copy an object one to one) and `refs/start.png` (where we are; the user said "cool" to it). `ref1` is the
closest in finish: photoreal, heavy, moulded. What the user asked for, in their words: "photoreal, like a modern submarine";
"make something fancy"; "it does not feel like a cockpit i would expect in a scifi movie, so change the sizing"; "the button
size is too big"; "the lighting should follow the artwork: blue, sea color"; and about an earlier try: "way too flat, a pure
2D stuff, not polished enough, like a rough 2d game".

**Rules**
- The sea is the key light: vivid blue to cyan on near-black navy metal. Amber only in small accents. No long white strips.
- Depth and weight: thick parts, layered plates, chamfers that catch the light, real joints, fasteners, gaskets, wear at edges.
  Big simple forms first, then medium, then fine detail in clusters with calm areas between. No random boxes.
- **Controls, corrected by the user:** "too many display screens, it should have some buttons, switches; read my reference concept
  art more closely". So: real, physical, tactile controls as in `ref0`, `ref1` and the front desk of `ref2`. One small display and the
  sonar, nothing else is a screen. Small, dense, precise clusters with calm metal between; no big buttons, no toys.
- Every working control stands for something the agent can do or shows (table below). Around them a few small unlabelled fittings
  (screws, connectors, vents, dark indicator lenses) are welcome. The browser writes all words on `label_*` plates; model no text.
- No logos, brands or real products. No generated images, no downloads. Everything is made by script.
- Units are metres, +Y bow, +Z up. The pilot's eye is `EYE` in `kit.py`; the player camera is in `light.py`, 16:9, 86 degrees wide.
- Files: `kit.py` (shared: ask the main agent before changing what exists; adding is fine), `hull.py`, `console.py`, `props.py`,
  `light.py` (main agent only), `scene.py` (puts it together). Edit only your own part.
- Keep what the player cannot see out of the model. Budget after modifiers: hull 160k, console 160k, props 60k triangles.
  Use shared meshes for repeated parts (bolts, clamps).
- Materials come from `kit.py` or are new Principled ones in your file (base colour, metallic, roughness, bump). The light is
  baked for the browser later, so no volume, no glass refraction, no hair, no displacement at render time.

**Preview** (always through the lock and nice; one Blender at a time on this Mac; keep to 64 samples at 1280x720 or less):

    lockf -k -t 300 /private/tmp/claude-501/s/856395707829/scratchpad/blender/lock nice -n 19 /Applications/Blender.app/Contents/MacOS/Blender -b -t 4 --python /Users/hd/code/repl-agent/agent-skin/art/abyss/bridge/scene.py -- /abs/out.png 64

Look at every preview critically next to the reference pictures: silhouettes, scale, contact, light, anything that floats,
intersects or is cut off. Then do another round. Put previews in `/private/tmp/claude-501/s/856395707829/scratchpad/abyss/look/<your part>/`.
Finish with the absolute path of your best picture from the player camera, one close-up, the triangle count, the names of any
objects the browser must find, and what you are not happy with.

## Controls (object names are the contract with the browser)

Each moving part is its own object, origin on its axis or at its resting place, local +Z out of the panel, local +Y up the panel.
Each `label_<name>` is a flat quad with UV 0..1 just above or below its control, 5:1 unless noted, about 9 mm high, engraved-plate look.

| Where | Object | Stands for |
|---|---|---|
| left | `gauge_oxygen` (largest), `gauge_battery`, `gauge_reserve`, `gauge_thrust` round dial faces, square UV; `needle_<same>` | context left, 5-hour limit, 7-day limit, tokens per second |
| left of the sonar | `screen_dive`, 2.08:1, the only display, in a hood | task list, helpers, background work |
| centre | `sonar_dish`, square UV; `key_deny` and `key_allow`, two small lit keys left and right of it | live map; approvals |
| right of the sonar | `btn_compact` `btn_rewind` `btn_diff` `btn_plan` `btn_tasks` `btn_usage` `btn_log`: small square lit push buttons in two rows | commands |
| right of the sonar | `sw_fast`: metal toggle, tips about local X; `btn_stop`: small red button under a hinged clear guard `guard_stop` | fast mode; interrupt |
| far right | `dial_mode`, `dial_model`: knurled rotary selectors, turn about local Z; `lever_effort`: short lever in a slot with 5 notches, tips about local X | permission mode, model, effort |
| overhead | `lamp_1` to `lamp_8`: small round indicator lenses on a panel in the vault | connected tool servers |

Every control must be visible from the player camera and at least 26 px wide at 1440x810 (the pointer has to hit it); the browser enlarges
the hit area a little. Labels must be readable there: at least 11 px high, facing the eye.
