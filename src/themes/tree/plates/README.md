# Pictures of The Tree
Made on 2026-12-22 with Codex image generation from `concepts/tree/in-tree-2-in-the-fork.png` and cut in code. Scripts and prompts: `art/tree/plates/` (sharp.py, season.py, matte.py, wind.py, sheets.py, export.sh, limb.py for `things/pictures/limb-{spring,autumn,winter}.webp`).
All full pictures share the frame of `places.js`. Straight alpha, colour bled under the edge.

| File | Size | What |
|---|---|---|
| `{summer,autumn,winter,spring}-back.webp` | 1920x1080 | sky and valley, complete, opaque; dither in the shader |
| `{season}-branches.webp` | 3840x2160 | right-hand limbs with leaves, about 30 px more under the trunk |
| `{season}-wood.webp` | 3840x2160 | trunk and bough, complete |
| `wind.webp` | 960x540 | 0 limbs and wood, 1 leaf tips and open air |
| `depth.webp` | 960x540 | rough, 0 far, 1 near |
| `leaves-autumn`, `leaves-spring`, `leaves-back`, `leaves-back-autumn` | 1024x512 | four leaves of 256x512, stalk at the top centre (summer upper sides: `view/leaves.webp`, there with a margin of 12 points and round lobes from `leaf-margin.sh`) |
| `twigs`, `twigs-autumn` | 1536x1024 | four hanging twigs, same places in both |
| `twigs-side`, `groups`, each also `-autumn` and `-spring` | 1536x1024 | four side twigs, eight leaf groups; same places in all colours up to a few px, use each sheet's own `rect` |
| `twigs-spring`, `ferns`, `clouds-2` | 1536 wide | parts to cut out |

`parts.json`: for each sheet `rect` [x, y, w, h] and `joint` [x, y] inside it, the point it hangs or grows from.
Order: back, clouds, branches, wood, near twigs. Limbs agree within one pixel of the 1672 picture between summer, spring and autumn; in winter snow raises the upper outlines.
