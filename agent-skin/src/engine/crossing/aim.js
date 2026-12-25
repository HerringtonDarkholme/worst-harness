// The long piece on the way into Falling Blocks: an unseen hand moves it over the open column for as long as the cabinet is not ready. The picture (blocks.js) and the sound follow the same list.
//   IN                       seconds of the way until the long piece begins to come in, for ENTERS seconds
//   aims(seed, turn, until)  [{ at, kind: "step" | "turn", by: 1 | -1 }]: what it does until so many seconds of the way. A step is a column to the right or left, a turn a quarter; each takes TAKES[kind]
//   aimed(list, t)           { x, angle }: columns beside the open one, quarters it is turned. Even quarters stand
//   LANDS, QUICK             seconds from "coming" until it lies; so much faster than before everything goes that follows it
export const IN = 0.8, ENTERS = 0.2, TAKES = { step: 0.07, turn: 0.11 }, STRAIGHT = 0.12, LANDS = 0.29, QUICK = 1.28;
const dice = (n) => () => { n = (Math.imul(n | 0, 1664525) + 1013904223) | 0; return (n >>> 0) / 4294967296; };
export function aims(seed, turn = 0, until = 20) {
  const rnd = dice(seed * 6151 + turn * 97 + 5), list = []; rnd(); rnd(); let t = IN + ENTERS + 0.08, x = 0, side = rnd() < 0.5 ? -1 : 1, lies = 0; const go = (kind, by) => { list.push({ at: +t.toFixed(3), kind, by }); t += 0.13 + rnd() * 0.06; };
  while (t < until) { // away and back again, now and then with a turn, and a short rest before each: it always comes back over the gap
    if (rnd() < 0.7) side = -side; const far = rnd() < 0.35 ? 2 : 1, spin = rnd() < 0.4, by = rnd() < 0.5 ? -1 : 1; if (spin && rnd() < 0.5) { go("turn", by); lies = by; }
    for (let i = 0; i < far; i++) { go("step", side); x += side; } if (spin && !lies) { go("turn", by); lies = by; } t += 0.10 + rnd() * 0.16;
    if (lies) { go("turn", rnd() < 0.5 ? lies : -lies); lies = 0; } while (x) { go("step", -side); x -= side; } t += 0.16 + rnd() * 0.26;
  }
  return list.filter((m) => m.at < until);
}
export function aimed(list, t) {
  let x = 0, angle = 0; for (const { at, kind, by } of list) { if (at > t) break; const k = Math.min(1, (t - at) / TAKES[kind]), v = by * (1 - (1 - k) ** 3); if (kind === "step") x += v; else angle += v; } return { x, angle };
}
