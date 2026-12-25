// Things of the club that each have a real job. One file each, all of the same shape, so that one can be taken out or changed for another by its line here:
//   create(kit) gives { lay(L), update(dt, s, view), pick(x, y, s) }     kit: what stage.js can put into the picture (thing, shadow, shader, maps), sheets to write on (sheet, strip) and small helpers
//   view: { shown, over, used, rest, rate, round, now, glass, warn }     pick: like a control: { name, payload, over, at, hint } or null
// No covers, names or marks of anybody: only objects that somebody who knows will smile at.
import { bag } from "./bag.js";
import { bolt } from "./bolt.js";
import { digits } from "./digits.js";
import { fragile } from "./fragile.js";
import { lizard } from "./lizard.js";
import { meter } from "./meter.js";
import { note } from "./note.js";
import { plate } from "./plate.js";
import { scope } from "./scope.js";
import { sessions } from "./sessions.js";
import { sticker } from "./sticker.js";
import { transformer } from "./transformer.js";
export const THINGS = { scope, transformer, bag, sticker, meter, digits, note, fragile, bolt, sessions, plate, lizard };
