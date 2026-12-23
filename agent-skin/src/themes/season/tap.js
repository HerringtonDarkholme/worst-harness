// Touching her. Only here on the page: nothing goes to the agent, nothing is written into the conversation, and no question is answered by it. She answers with her eyes first,
// then with her mouth, her head and her hair. heroine.js knows where her places are and moves the picture; here is what she does and when.
//
// A reaction is a list of [seconds, eyes, mouth], with the faces of heroine.js. The last ones of a list behind `rare` come seldom. Never the same one twice in a row.
const rare = (...list) => list.map((steps) => Object.assign(steps, { rare: true }));
export const REACTIONS = {
  head: [[[1.0, "closed", "closed"]], [[0.95, "closed", "ask"], [0.5, "ask", "ask"]], [[0.3, "ask", "closed"], [0.95, "closed", "closed"]], ...rare([[0.9, "closed", "closed"], [0.9, "shy", "shy"]])],
  flower: [[[0.45, "think", "ask"], [0.6, "ask", "ask"]], [[0.8, "closed", "ask"]], [[0.5, "think", "closed"], [0.6, "closed", "ask"]], ...rare([[1.0, "joy", "joy"]])],
  glasses: [[[0.55, "closed", "closed"], [0.6, "focus", "focus"]], [[0.5, "down", "down"], [0.6, "ask", "closed"]], ...rare([[0.5, "closed", "closed"], [0.8, "wink", "wink"]])],
  cheek: [[[0.5, "oh", "oh"], [0.9, "shy", "shy"], [0.35, "ask", "ask"]], [[0.35, "oh", "oh"], [0.25, "closed", "closed"], [0.9, "shy", "shy"]], [[0.35, "oh", "ask"], [0.6, "side", "shy"], [0.5, "ask", "ask"]], ...rare([[0.45, "oh", "oh"], [1.0, "pout", "pout"], [0.6, "ask", "ask"]])],
  her: [[[0.9, "ask", "closed"]], [[0.25, "closed", "closed"], [0.8, "ask", "ask"]], [[0.35, "side", "closed"], [0.7, "ask", "closed"]], ...rare([[0.9, "wink", "wink"]])], // "yes?"
  // what goes on counts more than where she was touched
  busy: [[[0.3, "side", "closed"], [0.75, "wink", "wink"]], [[0.65, "ask", "closed"]], [[0.5, "side", "side"], [0.35, "ask", "closed"]]], // one moment
  choose: [[[1.2, "down", "down"]], [[0.35, "ask", "ask"], [1.0, "down", "ask"]], [[0.5, "down", "closed"], [0.4, "ask", "closed"], [0.6, "down", "down"]]], // the choice is there
  glad: [[[1.1, "joy", "joy"]], [[0.9, "closed", "ask"], [0.5, "ask", "ask"]], [[0.9, "wink", "ask"]]], sorry: [[[1.4, "soft", "soft"]], [[0.45, "down", "soft"], [1.1, "soft", "soft"]]],
  night: [[[1.5, "yawn", "yawn"], [0.9, "sleepy", "sleepy"]], [[0.6, "sleepy", "sleepy"], [1.3, "yawn", "yawn"], [0.5, "ask", "closed"]]], wake: [[[1.1, "sleepy", "sleepy"], [0.2, "closed", "closed"], [0.8, "ask", "ask"]], [[0.8, "sleepy", "sleepy"], [0.5, "oh", "oh"], [0.7, "shy", "shy"]]],
  many: [[[1.5, "pout", "pout"], [1.5, "joy", "joy"]]],
};
const MANY = 5, WITHIN = 4, CALM = 25, YAWN = 45, HOLD = 0.3, SETTLE = 0.35; // so many taps in so many seconds are too many; then she is calm for a while. SETTLE: she speaks when the hand has stopped tapping

/** her: the figure. say(kind, line): one of the spoken lines, true when there is one. talking(): whether any line is going on. speak(type, more): a small sound. */
export function createTap({ her, still, say, talking, speak, roll = Math.random }) {
  let now = 0, steps = null, i = 0, left = 0, lean = 0, times = [], calm = 0, yawned = -99, quiet = 2, soon = null, held = null, last = {}; const mine = {};
  const choose = (kind) => { const all = REACTIONS[kind], seldom = all.filter((s) => s.rare), list = seldom.length && roll() < 0.12 && last[kind] !== seldom[0] ? seldom : all.filter((s) => !s.rare && (s !== last[kind] || all.length === 1)); return (last[kind] = list[Math.floor(roll() * list.length)]); };
  const play = (kind) => { mine.kind = kind; steps = choose(kind); i = 0; left = steps[0][0]; };
  const tap = {
    get held() { return !!held; }, get kind() { return steps ? mine.kind : null; }, /** For tests: which reaction it is. */ get steps() { return steps; },
    /** at: { place, x, y } from her.locate(). mood: what goes on: choose, busy, glad, sorry, night, wake or "". */
    down(at, mood) {
      if (her.changing) return; times = [...times.filter((t) => now - t < WITHIN), now]; const again = steps && mine.kind === "many", tired = now < calm; held = { ...at, since: now, mood };
      if (again) return; // let her finish
      if (mood === "choose") { play("choose"); quiet--; soon = { kind: "choose", at: now + SETTLE }; return; } if (times.length >= MANY && !tired) { calm = now + CALM; times = []; play("many"); speak("tap", { place: "many" }); soon = null; mine.said = say("many", "tap-many-1"); if (mine.said) quiet = 4; return; }
      const kind = mood === "night" ? (now - yawned > YAWN && at.place !== "glasses" ? "night" : at.place) : mood === "busy" && at.place === "head" ? "busy" : mood && mood !== "night" ? (at.place === "her" || mood !== "glad" ? mood : at.place) : at.place; if (kind === "night") yawned = now; play(tired && !mood ? "her" : kind);
      const side = Math.sign(at.x - 497) || 1; lean = still ? 0 : (at.place === "cheek" ? -0.6 : at.place === "her" ? 0.25 : 1) * side * -0.024; speak("tap", { place: at.place });
      if (!still) { if (at.place === "head") her.stir(at.x, at.y, side); if (at.place === "flower") her.sparkle(2); if (at.place === "glasses") her.adjust(); } quiet--; if (!tired || mood) soon = { kind: tired && !mood ? "her" : kind, at: now + SETTLE };
    },
    /** The hand goes on over her hair while it is pressed. */ move(at, dx) { if (!held || held.place !== "head" || held.mood === "choose") return; if (!at || at.place !== "head") return; held.x = at.x; if (!still) { her.stroke(at.x, at.y, dx); lean = Math.sign(at.x - 497) * -0.020; } },
    up() { if (held && steps && held.long) { left = 0.35; i = 0; steps = [[0.35, "closed", "closed"], [0.7, "ask", "ask"]]; } held = null; },
    /** The face she makes now, or null. */
    update(dt) {
      now += dt; if (soon && now >= soon.at) { const { kind } = soon; soon = null; if (quiet <= 0 && say(kind)) quiet = roll() < 0.5 ? 3 : 4; } // at most at every third or fourth touch
      if (held && held.place === "head" && held.mood !== "choose" && now - held.since > HOLD && mine.kind !== "many") { held.long = true; return { eyes: "closed", lips: "ask", tilt: lean }; }
      if (!steps) return null; if ((left -= dt) <= 0 && !(mine.kind === "many" && mine.said && talking())) { if (mine.kind === "many" && i === 0 && mine.said) mine.said = say("many", "tap-many-2"); if (++i >= steps.length) { steps = null; lean = 0; return null; } left = steps[i][0]; } return { eyes: steps[i][1], lips: steps[i][2], tilt: lean };
    }, stop() { steps = held = soon = null; lean = 0; },
  };
  return tap;
}
