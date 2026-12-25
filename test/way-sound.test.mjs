// The sounds of the ways into a world.   node --test test/way-sound.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { render, stepOf, WAYS } from "../src/engine/crossing/tones.js";
const RATE = 24000, most = (x, a = 0, b = x.length) => { let m = 0; for (let i = a; i < b; i++) m = Math.max(m, Math.abs(x[i])); return m; };
const fine = (name, x, top = 0.6) => { assert.ok(x.every(Number.isFinite), name); const m = most(x); assert.ok(m > 0.005 && m < top, `${name}: ${m}`); assert.ok(most(x, x.length - 8) < 0.002, `${name} ends in silence`); };
test("every way begins and ends in silence, never clips, goes round without a jump, and is another one each time", () => {
  for (const name of Object.keys(WAYS).filter((n) => n !== "blocks")) { let was = null; for (const seed of [3, 4, 977]) {
    const { way, end, from, to, fade } = render(name, { seed, turn: seed, rate: RATE }); assert.ok(from > 0.9 && to - from > 5, "it lasts for as long as it must"); assert.ok(fade > 0 && fade < 0.6);
    for (const x of way) { assert.ok(x.every(Number.isFinite), name); const m = most(x); assert.ok(m > 0.02 && m < 0.6, `${name}: ${m}`); assert.ok(most(x, 0, 4) < 0.02); const a = Math.round(from * RATE), b = Math.round(to * RATE); assert.ok(b <= x.length); const step = Math.abs(x[b - 1] - x[a]), near = Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(x[a + i + 1] - x[a + i]))); assert.ok(step < Math.max(near * 2.5, 0.004), `${name}: ${step}`); }
    for (const x of end) fine(name, x); if (was) assert.ok(way[0].some((v, i) => Math.abs(v - was[i]) > 0.01), "not the same again"); was = way[0];
  } } assert.equal(render("nowhere"), null);
});
test("every way is soft: beside the music of the worlds, never above it, and never gone while one waits", () => {
  const level = (t, a, b) => { let e = 0, n = 0; for (const x of t) for (let i = Math.round(a * RATE); i < Math.min(x.length, Math.round(b * RATE)); i++) { e += x[i] ** 2; n++; } return 10 * Math.log10(e / n + 1e-12); };
  for (const name of Object.keys(WAYS).filter((n) => n !== "blocks")) for (const seed of [5, 61]) {
    const { way, end, from, to } = render(name, { seed, turn: seed, rate: RATE }); for (const [what, l] of [["begin", level(way, 0, 1)], ["wait", level(way, from, to)], ["end", level(end, 0, 1.2)]]) assert.ok(l > -46 && l < -25, `${name}, ${what}: ${l.toFixed(1)} dB`); assert.ok(level(way, 0, 0.4) > -50, `${name} is heard at once`); assert.ok(end[0].length / RATE < 3.3, `${name}: its end is over soon`);
  }
});
test("Falling Blocks: short sounds that the picture plays, higher as the wall grows, and never the same step twice in a row", () => {
  let was = null; for (const seed of [3, 4, 977]) { const { open, steps, drop, end } = render("blocks", { seed, turn: seed, rate: RATE }); for (const x of [...open, ...drop, ...end, ...steps.flat()]) fine("blocks", x); assert.ok(steps[0][0].length < RATE); if (was) assert.ok(steps[3][0].some((v, i) => Math.abs(v - was[i]) > 0.001), "not the same again"); was = steps[3][0]; for (let y = 0; y < 9; y++) for (let n = 0; n < 40; n++) { assert.ok(steps[stepOf(n, y)]); assert.notEqual(stepOf(n, y), stepOf(n + 1, y)); } }
});

// ---- the page's part, with an output that only writes down what it is told
const page = async (made) => {
  const { fakeContext } = await import("./fake-audio.mjs"), ctxs = [], played = []; let sent = 0;
  globalThis.AudioContext = class { constructor() { const c = fakeContext(), make = c.createBufferSource.bind(c); c.createBufferSource = () => { const s = make(), start = s.start.bind(s), stop = s.stop.bind(s); s.start = (...a) => { played.push(s); return start(...a); }; s.stop = (...a) => { s.stopped = a[0] ?? 0; return stop(...a); }; return s; }; for (const [k, to] of [["resume", "running"], ["suspend", "suspended"], ["close", "closed"]]) c[k] = async () => { c.state = to; }; ctxs.push(c); return c; } };
  globalThis.AudioBuffer = class { constructor(o) { Object.assign(this, o); this.duration = o.length / o.sampleRate; } copyToChannel() {} getChannelData() { return new Float32Array(this.length); } }; globalThis.URL.createObjectURL = () => "blob:x"; globalThis.URL.revokeObjectURL = () => {}; globalThis.Worker = class { terminate() {} postMessage(m) { sent++; setTimeout(() => this.onmessage?.({ data: made(m) })); } };
  return { ctxs, played, get sent() { return sent; } };
};
test("with the sound off nothing is computed or opened; quick changes do not pile up; one that breaks off goes softly; the steps come when the picture says so", async (t) => {
  const { registerHooks } = await import("node:module"); registerHooks({ resolve: (s, c, next) => (s.startsWith("worker:") ? { url: "data:text/javascript,export default 'x'", shortCircuit: true } : next(s, c)) });
  const { wayAhead, waySound, SILENT } = await import("../src/engine/crossing/sound.js"), { loudness } = await import("../src/engine/sound.js"), p = await page((m) => render(m.name, { ...m, rate: 48000 })), wait = (ms) => new Promise((r) => setTimeout(r, ms)); t.after(() => loudness.set({ on: true }));
  loudness.set({ on: false }); wayAhead("tree", 1, 1); assert.equal(waySound("tree", 1, 1), SILENT); await wait(20); assert.equal(p.sent + p.ctxs.length, 0); loudness.set({ on: true }); assert.equal(waySound("nowhere", 1, 1), SILENT); assert.equal(p.sent + p.ctxs.length, 0);
  const until = async (f) => { for (let i = 0; i < 400 && !f(); i++) await wait(20); assert.ok(f()); };
  const one = waySound("tree", 1, 2); one.shown(); await until(() => p.played.length === 1); assert.equal(p.ctxs.length, 1); one.coming({}); assert.equal(p.played.length, 2); one.done(); one.stop(); assert.equal(p.played[1].stopped, undefined, "done: the end dies away by itself");
  const two = waySound("tree", 1, 3); two.shown(); await wait(600); assert.equal(p.ctxs.length, 1, "one output for all ways"); two.stop(); two.coming({}); const n = p.played.length; await wait(500); assert.equal(p.played.length, n, "nothing after it broke off");
  const at = p.played.length, b = waySound("blocks", 1, 4); await until(() => p.sent === 3); await wait(700); b.shown(); await wait(5); b.beat({ rows: 1, lies: [[-0.5, 0, 0], [0.5, 1, 0]] }); b.beat({ rows: 1, lies: [] }); const steps = p.played.length - at; assert.ok(steps === 3, `the well and two pieces: ${steps}`); b.coming({ in: 0.2 }); assert.equal(p.played.length - at, 4); b.locked(); b.locked(); assert.equal(p.played.length - at, 5); b.done(); b.stop();
});
