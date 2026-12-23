// Brings her clothes: reads the pictures of what she is going to wear, hands them over at the right moment, and lets go of the old ones. wardrobe.js says what it is.
import { accessoryOf, glassesOn } from "./wardrobe.js";

const picturesOf = (outfit) => (outfit === "dress" ? ["sprite", "wind"] : [`sprite-${outfit}`, `wind-${outfit}`]);
export function createCloset({ pictures, her, renderer, wardrobe, tell = () => {} }) {
  let worn = "dress", next = null, ready = null, ahead = null, gone = false, thing = null, asked = null, glass = null, first = true, calm = 0, rang = 0; const drop = (list) => { for (const n of list) pictures.drop(n); };
  const bring = (outfit) => Promise.all(picturesOf(outfit).map((n) => pictures.bring(n, renderer)));
  const tidy = () => { for (const n of pictures.names) { const of = /^(?:sprite|wind)(?:-(\w+))?$/.exec(n); if (of && ![worn, next, ahead].includes(of[1] ?? "dress")) pictures.drop(n); } };
  return {
    get worn() { return worn; }, get thing() { return thing; }, get busy() { return !!next || her.changing; },
    /** Reads an outfit that will be needed soon. */ ahead(outfit) { ahead = outfit; if (outfit) bring(outfit).catch(() => {}); },
    /** hidden: nobody sees her now, so she only has it on afterwards. hold: not in this moment. */
    update(dt, { model, outfit, effort, hidden, hold }) { // outfit: not hers but a subagent's, who is visited
      if (hidden && her.changing) her.finish(); calm = Math.max(0, calm - dt); rang = Math.max(0, rang - dt);
      const want = outfit ?? wardrobe.wears(model); if (want !== worn && want !== next && !her.changing) { next = want; calm = 0.25; /* several changes one after another: only the last one is shown */ const on = accessoryOf(effort, want); if (on) pictures.bring(`wear-${on}`, renderer).catch(() => {}); const have = picturesOf(want).map((n) => pictures.get(n)); ready = have.every(Boolean) ? have : null; if (!ready) bring(want).then((l) => { if (!gone && next === want && l.every(Boolean)) ready = l; }, () => { if (next === want) next = null; }); }
      if (next && want === worn && !her.changing) { next = ready = null; tidy(); } // back again before it had begun
      if (ready && !her.changing && (hidden || (!hold && !calm))) { const l = ready; worn = next; next = ready = null; if (ahead === worn) ahead = null; if (hidden) her.dress(l, "now", tidy); else { tell("outfit"); her.dress(l, "light", () => { tidy(); tell("outfit.end"); rang = 0.6; }); } }
      // What lies on her head goes with the clothes: it changes when the light has come to the collar.
      const soon = her.changing || (next && !hidden), it = accessoryOf(effort, worn), key = `wear-${it}`; if (it !== asked && !soon) { asked = it; const now = hidden || first; const ring = () => { if (!now && !rang) tell("ornament"); }; if (!it) { ring(); her.wear(null, null, now); thing = null; } else pictures.bring(key, renderer).then((t) => { if (gone || !t || asked !== it) return; const old = thing; thing = it; ring(); her.wear(it, t, now); if (old && old !== it) setTimeout(() => { if (!gone && thing !== old && her.thing !== old) pictures.drop(`wear-${old}`); }, 1500); }, () => { asked = undefined; }); }
      const on = glassesOn(wardrobe.glasses, effort); if (on !== glass && !soon) { glass = on; const now = hidden || first; if (on) pictures.bring("wear-fringe", renderer).then((t) => { if (!gone && t && glass) her.spectacles(true, t, now); }, () => {}); else her.spectacles(false, null, now); }
      first = false;
    },
    dispose() { gone = true; },
  };
}
