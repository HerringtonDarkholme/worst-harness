# Cabin parts

`assets/cabin/cabin.glb` holds everything, in the frame of `interior.js` (metres, y up, origin unchanged). Load it with `src/themes/cockpit/cabin.js`. A full example is `interior.example.js` in this folder: the live `interior.js` rewritten to use the model.

Rebuild (Blender, no window): `Blender -b -t 4 --python art/cabin/export.py`. Shapes are in `build.py`, texture recipes in `textures.py`, the modelling kit in `lib.py`, previews in `render.py`.

## Displays

Every face has clean 0..1 UVs with v up, so a normal `CanvasTexture` (flipY true) fits. **No face needs a flip**, except `mirror`, whose u runs right to left on purpose, so the rear camera texture shows as a mirror image.

`cabin.aspect` gives the ratios below, measured from the model, ready for `createFaces(cabin.aspect)`.

| `cabin.face.` | node | aspect (w/h) | size on screen at 1440x810 | good canvas | smallest type (13 px on screen) |
|---|---|---|---|---|---|
| driver | face_driver | 3.475 | 415 x 118 | 1772 x 510 | 0.11 of height |
| centre | face_centre | 5.936 | 433 x 76 | 2374 x 400 | 0.17 of height |
| touch | face_touch | 15.77 | 442 x 30 | 2523 x 160 | 0.44 of height |
| mode | face_mode | 1.458 | 101 x 71 | 583 x 400 | 0.18 of height |
| model | face_model | 1.458 | 107 x 73 | 583 x 400 | 0.18 of height |
| knob | face_knob | 1 (round) | 37 x 37 | 400 x 400 | 0.35 of height |
| mirror | face_mirror | 4.20 | 300 x 70 | render target | |

- The knob face is a disc: keep everything inside radius 0.48. It is only 37 px wide, so one word fits and a caption does not.
- `displayMaterial(map)` fades the outer 1.2 % of the width and 3.6 % of the height to black.

### Touch zones

Seven equal zones, full height, split by fine metal lines that are part of the model. `cabin.touchZone(uv)` gives the index.

| zone | u from | u to |
|---|---|---|
| compact | 0 | 0.1429 |
| rewind | 0.1429 | 0.2857 |
| diff | 0.2857 | 0.4286 |
| plan | 0.4286 | 0.5714 |
| tasks | 0.5714 | 0.7143 |
| usage | 0.7143 | 0.8571 |
| fast | 0.8571 | 1 |

## Moving parts and lights

| node | position | replaces in interior.js | how to drive it |
|---|---|---|---|
| spine | 0.502, 0.9455, -0.431 | selector, knob and gear plates | fixed; parent of knob, mode and model |
| knob | centre of spine | effort knob | `rotation.z = -angle`, marker points up at 0 |
| glow_mode, glow_model, glow_effort | on spine | none, new | `setLight("mode", level, dt)`; idle 0.12, hover 0.5, active 1 |
| paddle_deny, paddle_allow | 0.01 / 0.11, 0.7, -0.24 | paddles | `position.y` from 0.7 (hidden) to 0.945, as before |
| mark_deny, mark_allow | on the paddles | paddle marks and lit edge | `cabin.material.mark_deny.color` |
| wiper_arm_0, _1, wiper_blade_0, _1 | set each frame | wipers | `layWiper(part, a, b, inward)`; parts are one metre long |
| mirror | 0.455, 1.522, -0.34, scale 0.82 | mirror | fixed. Was 0.5, 1.555 at scale 0.85; moved so 16:10 does not crop it |
| bonnet | 0, 0, 0 | none, new | `cabin.bonnet`, already taken out of `root`; add it to the outside scene |

Pointer targets: `cabin.hit.touch`, `mode`, `model` (the faces themselves) and `effort`, `deny`, `allow` (invisible boxes).

`setPower(0..1)` raises the ambient line and the baked light around the displays with the ignition. Keep the `dials` and `screenGlow` point lights at 0: the baked light replaces them.

Gone: toggle switches, guard, screws, plates, key, gear gate, round dials, needles, warning lamp, cassettes. Queue, warnings and thinking lights are drawn on the displays.

## Materials

`cabin.material`: leather, suede, carbon, alu (knurled ring, paddles), satin (trim lines), chrome (glass rims), black, soft, rubber, stitch, paint (bonnet), screen, glass, ambient, glow, mark, mark_deny, mark_allow. The accent is #ff9a4d. Static parts carry baked occlusion and a light map on the second UV set.
