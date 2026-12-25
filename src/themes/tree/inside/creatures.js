// The animals and what they stand for: robins are subagents (robins.js), the woodpecker knocks while tests run, the snail carries a shell command, a beetle is something that failed
// and leaves as a butterfly when the next tests pass. The birds far away in the sky mean nothing.
import { createBeetle, createSkyBirds, createSnail, createWoodpecker } from "../animals/index.js";
const TEST = /(^|[\s:/])(tests?|jest|vitest|pytest|mocha|rspec|playwright|cypress)\b/i, SHELL = /^(bash|shell|powershell)$/i, SLOW = 3, FAR = false; // FAR: wild birds in the sky. Off until their flight looks real
import { createHelpers } from "./robins.js";
/** stage: in front of the tree. far: behind it, before the clouds. labels: the few small words. things: the light of the things. sing: the sound of a robin. */
export function createCreatures({ THREE, light, reduced, stage, far, limb, things, sing }) {
  const kit = { THREE, light, reduced }, helpers = createHelpers({ kit, light: things, stage, sing }), snail = createSnail(kit), pecker = createWoodpecker(kit), beetle = createBeetle(kit), sky = createSkyBirds({ ...kit, words: limb, sky: { left: -0.04, top: 0.03, deep: 0.15 } }), all = [snail, pecker, beetle, ...(FAR ? [sky] : [])];
  stage.add(snail.group, pecker.group, beetle.group); if (FAR) far.add(sky.group);
  let now = 0, shells = new Map(), tests = new Map(), bug = false, trail = null; const newest = (m) => [...m.values()].at(-1);
  const first = (t = "") => t.split("\n")[0].slice(0, 34), knock = () => { if (tests.size) { if (pecker.state !== "knock") pecker.set("run"); } }, over = (ok) => { if (!tests.size) pecker.done(ok); if (ok && bug) { bug = false; beetle.done(true); } };
  const start = (e, background) => { const text = e.detail ?? e.name ?? ""; if (TEST.test(text)) { tests.set(e.id, { t: now, text }); knock(); return; } shells.set(e.id, { t: now, text, background }); if (background) snail.set("run", { background }); else if (snail.state === "away") snail.set("peek"); };
  const stop = (e, ok) => { if (tests.delete(e.id)) { over(ok); return; } const c = shells.get(e.id); if (!c) return; shells.delete(e.id); if (!shells.size && snail.state === "run") snail.done(ok); else if (!ok && !shells.size) snail.done(false); };
  return {
    ready: Promise.all([helpers.ready, ...all.map((a) => a.ready)]), sky, helpers, hot: () => [...helpers.hot(), ...(trail ? [{ name: "shells", over: "shells", cursor: "press", hint: "Background commands: the last output, or stop one", box: [trail[0] - 0.045, trail[1] - 0.022, trail[0] + 0.045, trail[1] + 0.07] }] : [])], get busy() { return { tests: tests.size, shells: shells.size, subagents: helpers.size }; },
    tool(e) { if (SHELL.test(e.name ?? "") && e.id) start(e, false); }, end: stop, shell(e) { start(e, true); }, shellEnd(e) { stop(e, e.ok !== false); },
    moved(id) { helpers.news(id); },
    failed(x, y) { bug = true; beetle.set("bug", { x, y }); }, clear() { shells.clear(); tests.clear(); if (pecker.state === "knock") pecker.done(false); if (snail.state === "run") snail.done(false); if (bug) { bug = false; beetle.set("away"); } }, season(name) { helpers.season(name); if (FAR) sky.set(name); },
    update(dt, { labels, waiting, at, state, quiet, gust }) {
      helpers.follow(dt, state, { quiet, gust });
      now += dt; trail = null; for (const c of shells.values()) if (!c.background && now - c.t > SLOW && snail.state !== "run") { snail.set("run"); break; } if (FAR) sky.calm(!waiting); for (const a of all) a.update(dt); if (!labels) return;
      const say = (id, text, p, rank) => { const [u, v] = at(p); labels.want(id, text, u, v, rank); }; /* light letters with a dark rim: they pass over bark as well as sky */ if (tests.size && pecker.state === "knock") say("tests", "Tests", pecker.points().label, 4);
      const c = newest(shells); if (c && snail.state === "run") { const p = snail.points().label; say("shell", first(c.text), p, 4); if (c.background) trail = at(p); }
    }, dispose() { for (const a of all) a.dispose(); },
  };
}
