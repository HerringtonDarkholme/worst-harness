// What answers the pointer in the Tower when it can be clicked: things that hang or hold a liquid move a little, the others take the light of a candle that comes near. The paint of a thing stays as it is, it only gets warmer.
// Buttons and seals have their own answer (desk.js). A thing that does nothing keeps still.
const SWINGS = { lamp: ["hanging_lamp", 0.16], large: ["large", 0.22], small: ["small", 0.22], ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((i) => [`key_${i}`, [`key_${i}`, 0.22]])) };
const WARMS = { hourglass: ["glass_fast"], ring_mode: ["ring_mode"], staff: ["staff"], gem: ["staff"], effort: ["bellows", "bellows_lung", "bellows_top", "brazier"], letters: ["letters_stone", "letter_1", "letter_2", "letter_3", "letter_4"], parchment: ["parchment"], page_left: ["page_left"], cat: ["cat"] }, NEAR = [0.4, 0.22, 0.085]; // what a candle at arm's length adds, in linear light

/** set: what study.js can move and warm. */
export function createTouch(set) {
  let was = null;
  return { /** over: what pick() gave, or null; still: less motion is asked for, so nothing swings. */ update(over, still = false) {
    const now = over?.name && (SWINGS[over.thing] || WARMS[over.thing]) ? over.thing : null; if (now === was) return; for (const n of WARMS[was] ?? []) set.heat(n, null); was = now; if (!now) return;
    if (SWINGS[now]) { if (!still) set.swing(...SWINGS[now]); } else for (const n of WARMS[now]) set.heat(n, NEAR);
  } };
}
