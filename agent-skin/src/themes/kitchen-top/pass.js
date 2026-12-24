// The pass: the free wood between the bells and the covered pot. What is done goes out over it, and what comes from outside is handed in over it. One arm does all of it, the fifth, from the right; one thing after another, and never in a hurry.
//   bowl     a longer piece of work is done: a small portion of what is on the fire is set down. It is one of the ways to say so (work.js), and waits there until you ask for the next thing
//   dish     the goal is reached: the covered dish is brought, and uncovered. The light of the table goes with it, and comes back by itself
//   cup      a tool of another server (MCP) is at work: the arm holds in what it was asked for, and takes the cup back when it has been used
//   tin      a commit: the tin is closed, two taps on its lid. A push, a pull request or a merge sends it out, after two knocks on the wood
//   probe    a skill is in use: the thermometer sits on the rim of the stock pot as long
//   strew    a pinch of chives into the stock pot, another way to say that something is done
// While an answer is awaited (go: 0) the arm stands still like the others. With reduced motion there is no arm: the things are there, or they are not.
//   const pass = createPass({ say, still })   finish(kind) goal() seal() send() next() clear()   update(dt, { go, skill, asked })   pose  what is where; arms.js, wares.js and hours.js draw it
export const COME = { down: 1.5, up: 1.9, gone: 3.4 }, TAKE = { down: 1.4, up: 1.75, gone: 3.3 }, GOAL = { down: 2.1, open: 3.5, off: 5.0, gone: 6.6, light: 13, dark: 21 }, STREW = { down: 1.3, from: 1.5, to: 3.0, gone: 4.4 };
const KEEP = { bowl: 150, tin: 60, dish: 180 }, LEAST = 1.2, LINGER = 3.5, smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, SEALS = [2.05, 2.45], KNOCKS = [1.3, 1.62];
export function createPass({ say = () => {}, still = false, random = Math.random } = {}) {
  let act = null, t = 0, queue = [], on = null, stood = 0, probe = false, want = false, shine = -1, herb = -1, seed = 0, free = 0, bowl = -1; // on: what stands there
  const begin = (name, more) => { act = { name, ...more }; t = 0; }, add = (name, more) => { if (queue.length < 6) queue.push({ name, ...more }); }, has = (name) => act?.name === name || queue.some((q) => q.name === name);
  const crossed = (was, at) => was < at && t >= at, away = () => { if (on && !has("take")) add("take"); };
  /** near: 1 at the place, 0 outside the window. lift: how high. */ const trip = (c, high = 54) => { const near = t < c.down ? smooth(t / c.down) : 1 - smooth((t - c.up) / (c.gone - c.up)); return { near, lift: high * (1 - near) }; };
  const api = {
    /** Something longer is done. */ finish(kind) { if (kind === "strew") { if (!still && !has("strew")) add("strew"); return; } away(); if (!has("bring")) { bowl = (bowl + 1 + Math.floor(random() * 2)) % 3; add("bring", { what: `bowl${bowl}` }); } },
    goal() { if (has("goal")) return; queue = queue.filter((q) => q.name !== "bring" && q.name !== "strew"); away(); add("goal"); }, seal() { if (on === "tin" && !act) return begin("seal"); if (queue.some((q) => q.what === "tin")) return; away(); add("bring", { what: "tin" }); }, send() { if (!has("send")) add("send"); },
    /** The next thing was asked for: what stands there is taken away. */ next() { away(); }, clear() { act = null; queue = []; on = null; probe = want = false; shine = herb = -1; t = 0; },
    get on() { return on; }, get busy() { return act !== null || queue.length > 0; }, get act() { return act?.name ?? null; }, get probe() { return probe; }, get glow() { return shine < 0 ? 0 : smooth((shine - 0.2) / 2.6) * (1 - smooth((shine - GOAL.light) / (GOAL.dark - GOAL.light))); }, get herb() { return { t: herb, seed }; }, get open() { return on === "dish" && !(act?.name === "goal" && t < GOAL.open); }, get since() { return act?.name === "goal" ? Math.max(0, t - GOAL.open) : 99; },
    /** thing: { what, near, lift } on the pass.   cover: the same for the cover.   probe: the same.   arm: { at: "pass" | "pot" | "knob", near, lift, rub } */
    get pose() {
      const rest = on ? { what: on, near: 1, lift: 0 } : null, p = { thing: rest, cover: null, probe: probe ? { near: 1, lift: 0 } : null, arm: null }; if (!act || still) return p; const n = act.name;
      if (n === "bring") { const q = trip(COME); p.thing = { what: act.what, near: t < COME.up ? q.near : 1, lift: t < COME.down ? q.lift : 0 }; const tap = act.what === "tin" && t < 2.8 ? Math.max(0, ...SEALS.map((at) => 1 - Math.abs(t - at) / 0.2)) : 1; p.arm = { at: "pass", near: act.what === "tin" ? (t < COME.down ? q.near : 1 - smooth((t - 2.8) / 1.5)) : q.near, lift: act.what === "tin" && t > COME.down ? 26 * smooth((t - COME.down) / 0.3) * (1 - smooth(tap)) * (t < 2.8 ? 1 : 0) + 54 * smooth((t - 2.8) / 1.5) : q.lift, tap: act.what === "tin" && t > COME.down ? smooth((t - COME.down) / 0.3) : 0, what: act.what }; }
      else if (n === "take" || n === "send") { const c = n === "send" ? { down: 1.2, up: 2.0, gone: 3.5 } : TAKE, q = trip(c, 60), knock = n === "send" && t > 1.05 && t < 1.9 ? Math.max(0, ...KNOCKS.map((at) => 1 - Math.abs(t - at) / 0.16)) : 1; if (rest) p.thing = { what: on, near: t < c.up ? 1 : q.near, lift: t < c.up ? 0 : 60 * smooth((t - c.up) / 0.8) }; p.arm = { at: "pass", near: q.near, lift: (t > c.up ? 60 * smooth((t - c.up) / 0.8) : q.lift) + (1 - smooth(knock)) * 22, what: on ?? "tin", knock: n === "send" ? 1 - smooth((t - 1.7) / 0.3) : 0 }; }
      else if (n === "seal") { const c = { down: 1.3, up: 2.7, gone: 4.2 }, q = trip(c), tap = Math.max(0, ...SEALS.map((at) => 1 - Math.abs(t - at) / 0.2)); p.arm = { at: "pass", near: q.near, lift: q.lift + (t > c.down && t < c.up ? 26 * (1 - smooth(tap)) : 0), tap: 1, what: "tin" }; }
      else if (n === "cup") { const near = t < COME.down ? smooth(t / COME.down) : act.back === undefined ? 1 : 1 - smooth((t - act.back - 0.2) / 1.4), lift = 54 * (1 - near) + (near > 0.99 ? 5 + 4 * Math.sin(t * 1.6) : 5 * near); p.thing = { what: "cup", near, lift }; p.arm = { at: "pass", near, lift, what: "cup" }; }
      else if (n === "clip" || n === "unclip") { const c = n === "clip" ? COME : TAKE, q = trip(c), held = n === "clip" ? t < c.up : t >= c.up; p.probe = { near: held ? q.near : 1, lift: held ? q.lift : 0 }; p.arm = { at: "pot", near: q.near, lift: q.lift, what: "probe" }; }
      else if (n === "strew") { const near = t < STREW.down ? smooth(t / STREW.down) : 1 - smooth((t - STREW.to) / (STREW.gone - STREW.to)); p.arm = { at: "pot", near, lift: 60 + 10 * (1 - near), what: "strew", rub: t > STREW.from && t < STREW.to ? Math.sin(t * 16) : 0 }; }
      else if (n === "goal") { const g = GOAL, near = t < g.down ? smooth(t / g.down) : 1, up = smooth((t - g.open) / (g.off - g.open)), out = smooth((t - g.off + 0.35) / (g.gone - g.off + 0.35)), lift = 54 * (1 - near); p.thing = { what: "dish", near, lift }; p.cover = t < g.gone ? { near: near * (1 - out), lift: lift + 92 * up } : null; p.arm = t < g.gone ? { at: "knob", near: near * (1 - out), lift: lift + 92 * up, what: "cloche" } : null; }
      return p;
    },
    update(dt, { go = 1, skill = false, asked = 0, clear = true } = {}) {
      want = skill; if (shine >= 0 && (shine += dt) > GOAL.dark) shine = -1; if (herb >= 0 && (herb += dt) > 48) herb = -1; stood = on && !act ? stood + dt * go : 0; free = asked > 0 ? 0 : free + dt; // asked: calls of other servers that run now
      if (still) { probe = want; if (act) act = null; for (const q of queue.splice(0)) { if (q.name === "bring") on = q.what; else if (q.name === "goal") { on = "dish"; shine = 0; } else on = null; } if (asked > 0 && !on) on = "cup"; else if (!asked && on === "cup") on = null; if (on && stood > (KEEP[on.replace(/\d/, "")] ?? 60)) on = null; return; }
      if (act) {
        const was = t, n = act.name; t += dt * go;
        if (n === "bring") { if (crossed(was, COME.down)) say("put"); if (act.what === "tin") for (const at of SEALS) if (crossed(was, at)) say("seal"); if (t >= COME.up) on = act.what; if (t >= (act.what === "tin" ? 4.3 : COME.gone)) act = null; }
        else if (n === "take") { if (t >= TAKE.gone) { act = null; on = null; } } else if (n === "send") { for (const at of KNOCKS) if (crossed(was, at)) say("knock"); if (t >= 3.5) { act = null; on = null; } }
        else if (n === "seal") { for (const at of SEALS) if (crossed(was, at)) say("seal"); if (t >= 4.2) act = null; }
        else if (n === "cup") { if (crossed(was, COME.down)) say("put"); if (act.back === undefined && t > COME.down + LEAST && (free > LINGER || queue.length)) act.back = t; if (act.back !== undefined && t > act.back + 1.6) act = null; }
        else if (n === "clip") { if (crossed(was, COME.down)) say("clip"); if (t >= COME.up) probe = true; if (t >= COME.gone) act = null; } else if (n === "unclip") { if (t >= TAKE.gone) { act = null; probe = false; } }
        else if (n === "strew") { if (crossed(was, STREW.from)) { herb = 0; seed = random() * 90; say("strew"); } if (t >= STREW.gone) act = null; }
        else if (n === "goal") { if (crossed(was, GOAL.down)) say("put"); if (crossed(was, GOAL.down - 0.4)) shine = 0; if (crossed(was, GOAL.open)) say("reveal"); if (t >= GOAL.down) on = "dish"; if (t >= GOAL.gone) act = null; }
        return;
      }
      if (go < 0.5 || !clear) return; if (queue.length) { const q = queue.shift(); if ((q.name === "take" && !on) || (q.name === "strew" && herb >= 0)) return; if (q.name === "bring" || q.name === "goal") on = null; begin(q.name, q); return; }
      if (want !== probe) return begin(want ? "clip" : "unclip"); if (asked > 0 && !on) return begin("cup"); if (on && stood > (KEEP[on.replace(/\d/, "")] ?? 60)) begin("take");
    },
  };
  return api;
}
