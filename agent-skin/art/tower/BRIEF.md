# The Tower: modelling brief

The study of a mage at the top of the highest tower of a snowbound city, as the full-screen skin of a coding agent. Design:
`../../concepts/tower.md` (read it first). The old picture `../../concepts/tower.png` shows the light and the finish, not the layout.

**The look, in the user's words:** "follow the AAA game for fantasy middle age, Tolkien style, like Elder Scrolls or Witcher 3".
So: grounded, lived-in northern medieval fantasy with film-quality realism. Heavy hand-cut stone, old oak, forged iron, worn brass,
vellum, wax, fur, snow. Carved knotwork and beast heads on the important pieces, plain honest craft on the rest. Weathered, never
clean, never cartoonish, no glowing neon. It must be our own: no copied characters, creatures, symbols, maps, logos or alphabets
from any game, film or book, no real brands. About earlier work the user said: "way too flat, not polished enough, like a rough 2D
game", "button size is too big", "too many display screens", "the UI is too gamy, embed it in the model". Avoid all of that.

**Rules**
- Silhouette first, then medium forms, then fine detail in clusters with calm areas between. Everything has thickness, contact,
  weight and small irregularity: nothing perfectly straight, repeated or centred. No random boxes, no bare primitives.
- Light is cold snow light from the window against warm candles. Do not change `light.py`; add small `lamp()`s only for real flames.
- The conversation floats in the window inside `TEXT` (`kit.py`). Nothing solid may stand in front of it, no strong detail behind it.
- Objects are life size. Desk things are small and precise. No written words on models: the browser writes labels. Rune-like marks are
  allowed if they are invented strokes and not a real or known fictional alphabet.
- Units are metres, +Y out of the window, +Z up. The eye is `EYE`, 86 degrees wide, 16:9. Leave out what the player cannot see.
- Everything by script: no downloads, no generated images. Materials from `kit.py` or new ones with its `N` helper (`edges`, `cavity`,
  `noise`, `bump`). The light is painted from the eye later, so any Cycles node is fine, but no volumes and no hair particles.
- Edit only your own file. `kit.py`: you may add, ask before changing what exists. Triangles after modifiers: room 250k, desk 250k,
  company 200k, valley 700k. Share meshes for repeats.

**Preview** (it waits for its turn; about 10 to 30 seconds each):

    /Users/hd/code/repl-agent/agent-skin/art/tower/render.sh /private/tmp/claude-501/s/856395707829/scratchpad/tower/look/<part>/01.png 48 only=<part> [cam=x,y,z,tx,ty,tz] [fov=30] [size=1280x720]

Look at every picture as a harsh art director would: would it pass for a frame of a big-budget game cinematic? Fix the worst thing
first, and render again. Expect 8 or more rounds. Check your part together with the others (leave out `only=`) at least twice.
Finish with: the absolute paths of your best picture from the player camera and one close-up, triangles, object names, and what is still weak.

## Who makes what, and where

Names are the contract with the browser. A moving part is its own object with its origin on its axis or resting place.
`flame_*` objects are flames. Every control must be visible from the eye and at least 26 px wide at 1440x810.

**room.py**: window wall with the arch (`arch()`: keep its line), slim side shafts at x about +-1.8 with carved capitals, light
tracery only at the crown, stone sill with snow blown in, icicles, two iron sconces (`flame_sconce_1/2` at the lights in `light.py`),
heavy beams, side walls with full bookshelves receding, a hanging iron lamp high at one side, a tapestry, a fur or cloak.

**desk.py**: x is left to right, y is depth on the desk (`DESK_Y`), all standing on `DESK_Z`.
| Object | Place | Stands for |
|---|---|---|
| `desk`: huge old oak desk, carved front edge, scars, wax drips, ink stains | whole width | |
| `book`: open spellbook, thick, uneven pages, metal corners, ribbon; right page is `page` (flat enough to write on, UV 0..1) | x -.31...31, y .72 to 1.14 | what you type |
| `quill` with its tip at the page and `flame_quill` on it | on the book | tokens per second |
| `candle`: great candle, 5 marks on its side, drips, iron dish, `flame_candle` | -.80, 1.18 | context left |
| `flask_large`, `flask_small`: blown glass with `mana_large`, `mana_small` inside, iron feet | .60, 1.26 and .76, 1.22 | usage limits |
| `scale`: small coin scale | -.60, 1.30 | cost |
| `seal_deny`, `seal_allow`: red and green wax seals, 5 cm | -.41, .80 and .41, .80 | permission |
| `btn_compact` `btn_rewind` `btn_diff` `btn_plan` `btn_tasks` `btn_usage` `btn_log`: engraved metal stamps in a wooden tray, two rows; each a different simple relief sign | .52 to .78, y .80 to .95 | commands |
| `btn_stop`: small silver hand bell | .44, 1.02 | interrupt |
| `parchment`: list held by two weights, UV 0..1 | -.52 to -.80, y .80 to 1.0 | task list |
| `glass_fast`: small brass hourglass | -.46, 1.12 | fast mode |
| `letters`: folded letters under a stone | -.42, 1.32 | waiting messages |

**company.py**
| Object | Place | Stands for |
|---|---|---|
| `minion_1` to `minion_6`: metal knights 7 to 8 cm tall, each a different character and pose, ember light inside the helmet (`eyes_n`) | far edge, x .08 to .46, y 1.38 | subagents |
| `staff` in an iron holder, carved wood gripping `gem` | .98, 1.40, top about 1.80 | model |
| `ring_mode`: heavy ring dial on a small stand, 5 notches | .90, 1.02 | permission mode |
| `brazier` with coals (`flame_brazier`) and `bellows` | .98, 1.16 | effort |
| `cat`: a real, believable sleeping cat, curled up on two books | -1.02, 1.32 | |
| `key_1` to `key_8` on an iron rack | right of the window, about 1.75, 2.75, 1.45 | connected tools |
| `duck`: a small carved stone duck idol; `bowl`: scrying bowl | room sill or shelf left; bowl -.98, 1.05 | easter egg; web search |

**valley.py**: everything outside: night sky with torn moonlit cloud, far and near mountains (Alpine, ridged, snowed, depth by haze),
a walled medieval city below with steep snowy roofs, lanes, towers, warm windows and torches, the great outer wall with a gate,
forest, a frozen river. Three other towers with one lit window each (`window_1..3`). `beast`: something huge, half hidden behind a
ridge, our own design, read by its silhouette and two dim eyes. Snow in the air is made by the browser. Keep behind `TEXT` calm: big soft shapes there; put the
detail in the lowest fifth of the window and at its sides. Every distant material needs haze by distance.
