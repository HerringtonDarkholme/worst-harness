// The switch for the sound fades everything out and in, also when it is pressed again on the way.   node --test test/fade.test.mjs
import assert from "node:assert/strict"; import test from "node:test"; import { fakeContext } from "./fake-audio.mjs"; import { createSound, FADE, loudness } from "../src/engine/sound.js";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** A context whose gains remember their plan, so that their value can be asked for at any time */
const withPlans = () => {
  const ctx = fakeContext(), make = ctx.createGain, gains = []; ctx.createGain = () => { const n = make(), plan = []; Object.assign(n.gain, { setValueAtTime(x, t) { plan.push({ x, t }); }, linearRampToValueAtTime(x, t) { plan.push({ x, t, ramp: true }); }, cancelScheduledValues(t) { for (let i = plan.length - 1; i >= 0; i--) if (plan[i].t >= t) plan.splice(i, 1); } }); n.at = (t) => { let last = { x: n.gain.value, t: 0 }; for (const p of plan) { if (p.t > t) return p.ramp ? last.x + ((p.x - last.x) * (t - last.t)) / (p.t - last.t) : last.x; last = p; } return last.x; }; const to = n.connect; n.connect = (x) => { if (x === ctx.destination) gains.push(n); return to(x); }; return n; };
  return { ctx, get out() { return gains[0]; } };
};
test("off fades out while the music plays on, then the clock stops; on fades in; a second press turns round where it is", async (t) => {
  const made = withPlans(), { ctx } = made; globalThis.AudioContext = class { constructor() { return ctx; } }; let steps = 0, off = 0; loudness.set({ on: true, level: 1 });
  const sound = createSound({ bpm: 120, tick() { steps++; }, off() { off++; } }), vol = () => made.out.at(ctx.currentTime), go = (s) => { ctx.currentTime += s; }; t.after(() => { sound.dispose(); loudness.set({ on: true, level: 1 }); });
  sound.start(() => ({ act: "calm" })); go(1); assert.equal(vol(), 1, "it begins as it is set");
  loudness.set({ on: false }); assert.equal(vol(), 1, "no jump"); go(FADE.out / 2); const half = vol(); assert.ok(half > 0.2 && half < 0.3, `half way: ${half}`); const n = steps; sound.advance(); assert.ok(steps > n, "the music plays on"); assert.equal(off, 0);
  loudness.set({ on: true }); assert.ok(Math.abs(vol() - half) < 0.01, "no jump on the way back"); go(FADE.in / 2); assert.ok(vol() > half && vol() < 1); await wait(FADE.out * 1000 + 260); assert.equal(ctx.state, "running", "the old switch-off is forgotten"); assert.equal(off, 0); go(FADE.in); assert.equal(vol(), 1);
  loudness.set({ level: 0.5 }); go(0.2); assert.equal(vol(), 0.25, "another volume comes at once"); loudness.set({ on: false }); loudness.set({ level: 0.6 }); go(FADE.out); assert.equal(vol(), 0); await wait(FADE.out * 1000 + 260); assert.equal(ctx.state, "suspended"); assert.equal(off, 1);
  loudness.set({ on: true }); assert.equal(ctx.state, "running"); assert.equal(vol(), 0, "it begins in silence"); go(FADE.in); assert.ok(Math.abs(vol() - 0.36) < 1e-9);
});
test("switched off from the beginning nothing is made at all; switched on it begins in silence and fades in", async (t) => {
  const made = withPlans(), { ctx } = made; let n = 0, plays = 0; globalThis.AudioContext = class { constructor() { n++; return ctx; } }; loudness.set({ on: false }); const sound = createSound({ bpm: 120, tick() { plays++; }, sfx: { tap() {} } }); t.after(() => { sound.dispose(); loudness.set({ on: true }); });
  sound.start(() => ({ act: "calm" })); sound.event({ type: "tap" }); sound.update(1); sound.advance(); assert.equal(n, 0, "no context"); assert.equal(sound.on, true); loudness.set({ level: 0.7 }); assert.equal(n, 0); loudness.set({ on: true, level: 1 }); assert.equal(n, 1); assert.equal(made.out.at(ctx.currentTime), 0); ctx.currentTime += FADE.in; assert.equal(made.out.at(ctx.currentTime), 1); sound.advance(); assert.ok(plays > 0, "and the music begins"); loudness.set({ on: false }); loudness.set({ on: true }); assert.equal(n, 1, "one kit for the whole visit");
});
