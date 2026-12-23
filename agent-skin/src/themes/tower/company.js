// Who keeps the mage company. The cat lies there always: a click strokes it, and now and then it does something of its own, it lifts its head, stretches or purrs.
// The old idol lies under the snow of the window sill. When it comes up nobody can tell (engine/chance.js); it stands there for a while, listens to whom it is told something, and sinks back.
// Neither says anything about the agent, and neither moves while something waits for an answer. The idol is never mentioned where people read what there is.
//   const company = createCompany({ study, speak, met, say })   company.update(dt, { quiet, over })   company.turn()   company.stroke()   company.listen()
import { createChance } from "../../engine/chance.js";
import { weave } from "../../engine/weave.js";
export const IDOL = { still: 240, start: 0.006, grow: 0.0022, most: 0.1, round: 0.03 }, ACTS = [["look", 3], ["stretch", 2], ["purr", 2]], LONG = { look: 4.2, stretch: 3.4, purr: 3 };
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, arc = (t, long, up, down) => smooth(t / up) * smooth((long - t) / down);
export function createCompany({ study, speak = () => {}, met = () => {}, say = () => {}, still = false, random = Math.random }) {
  const luck = createChance("tower.idol", IDOL, random), bag = weave.bag(1); let up = false, stay = 0, act = null, t = 0, next = 30 + random() * 60, now = 0;
  const begin = (name) => { act = name; t = 0; if (name === "purr") speak("purr"); }, rise = () => { luck.reset(); up = true; stay = 70 + random() * 110; study.set.idol(1, still); if (!still) speak("idol"); };
  return {
    get idol() { return up; }, get act() { return act; }, rise, begin, turn: luck.turn,
    stroke() { met("The cat let itself be stroked."); speak("purr"); act = "stroke"; t = 0; study.set.heat("cat", [0.5, 0.26, 0.10], 0.25); setTimeout(() => study.set.heat("cat", null), 900); },
    listen() { if (!up) return; stay = Math.max(stay, 25); speak("idol"); met("The idol listened gravely."); study.set.swing("hanging_lamp", 0.3); say("The idol listens gravely. Say it out loud, slowly."); },
    update(dt, { quiet = true, over = null } = {}) {
      now += dt; if (!up) { if (luck.update(dt, quiet)) rise(); } else if (quiet && over !== "duck" && (stay -= dt) <= 0) { up = false; study.set.idol(0, still); }
      if (!act && quiet && (next -= dt) <= 0) { next = 45 + random() * 130; if (!still) begin(bag(random, ACTS)); } if (!act) return;
      t += dt; const long = LONG[act] ?? 2.4, a = still ? 0 : act === "look" ? arc(t, long, 0.9, 1.3) : 0, b = still ? 0 : act === "stretch" ? arc(t, long, 1.2, 1.2) : 0, purr = !still && /purr|stroke/.test(act) ? arc(t, long, 0.4, 0.7) : 0;
      study.set.stir(act === "stroke" ? Math.max(a, purr * 0.55) : a, b, purr * Math.sin(now * 46)); if (t >= long) { act = null; study.set.stir(0, 0, 0); }
    },
  };
}
