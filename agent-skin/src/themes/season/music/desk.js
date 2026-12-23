// The mixing desk: it turns sections (program.js, arrange.js) into sound. It computes the instruments ahead of time in small slices, starts every note a
// moment before it is due, and changes the mood at a bar line: what was plucked rings on, what is held fades out, and the new music comes in.
//   const desk = createDesk(kit, { beat, recorded }); desk.step(t, mood)   once for every sixteenth
// `recorded` is the place for real instruments: { piano: async (n) => ({ buffer, n }) } gives the AudioBuffer nearest to a note and the note it holds. A
// player found there is used instead of the computed one, and its held lines are then played note by note. Nothing is recorded yet.
import { play } from "./arrange.js";
import { LINE, NOTE, STEP } from "./instruments.js";
import { MOODS } from "./program.js";

// Where each player sits and how loud: strip (level, pan, hall), how touch turns into loudness and colour, how fast a note is let go.
export const BUS = {
  piano: { level: 0.62, hall: 0.30, gain: 0.72, touch: 1.35, release: 0.16, cut: (n, v) => 900 + 5200 * v ** 1.3 + n * 10 },
  guitar: { level: 0.50, hall: 0.22, pan: -0.28, gain: 1.05, touch: 1.3, release: 0.11, cut: (n, v) => 1500 + 6000 * v },
  harp: { level: 0.42, hall: 0.42, pan: 0.32, gain: 0.6, touch: 1.2, release: 0.5, cut: (n, v) => 2200 + 5000 * v },
  bass: { level: 0.62, hall: 0.06, gain: 0.6, touch: 1.2, release: 0.09, cut: (n, v) => 420 + 900 * v },
  glock: { level: 0.42, hall: 0.55, pan: 0.24, gain: 0.85, touch: 1.1, release: 0 },
  box: { level: 0.46, hall: 0.5, pan: 0.1, gain: 0.95, touch: 1.1, release: 0 },
  drum: { level: 0.40, hall: 0.12, pan: 0.05, gain: 1.3, touch: 1.1, release: 0 },
  flute: { level: 0.34, hall: 0.42, pan: 0.16, gain: 0.40 },
  clarinet: { level: 0.34, hall: 0.36, pan: -0.14, gain: 0.40 },
  violins: { level: 0.40, hall: 0.40, pan: -0.1, gain: 0.16 },
  strings: { level: 0.40, hall: 0.46, gain: 0.06 },
};
const ROOMY = 2.36; // the browser turns the hall down by itself; this brings it to the size the music was mixed with
const ROOM = 64e6; // bytes of computed notes that are kept; past it go those that no section on the desk needs, the ones not heard for longest first

/** Computes and keeps the sounds. `now` true: at once, for a recording. Otherwise a little at a time, more when something is due soon. */
function createShelf(ctx, rand, now, recorded) {
  const notes = new Map(), queue = []; let timer = 0, held = 0;
  const seeded = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pack = ({ rate, ch }) => { const b = ctx.createBuffer(ch.length, ch[0].length, rate); ch.forEach((d, c) => b.copyToChannel(d, c)); return b; }, bytes = (b) => b.length * b.numberOfChannels * 4;
  const tidy = () => { if (held < ROOM) return; for (const [key, x] of [...notes].filter(([, x]) => x.buffer && x.used < ctx.currentTime - 4).sort((a, b) => a[1].used - b[1].used)) { if (held < ROOM * 0.85) break; held -= bytes(x.buffer); notes.delete(key); } };
  // One slice. The page draws sixty times a second, so a slice stays short; behind another tab nobody sees it, and timers are rare there.
  const slice = () => {
    timer = 0; if (ctx.state === "closed") { queue.length = 0; return; } const hidden = globalThis.document?.hidden, end = performance.now() + (hidden ? 40 : 2.5);
    while (queue.length && performance.now() < end) { const job = queue[0], r = job.go.next(); if (r.done) { queue.splice(queue.indexOf(job), 1); job.done(pack(r.value)); } } wake();
  };
  const wake = () => { if (!timer && queue.length) timer = setTimeout(slice, queue[0].due < ctx.currentTime + 3 ? 7 : 60); };
  const add = (go, due, done) => { if (now) { let r; while (!(r = go.next()).done); done(pack(r.value)); return null; } const job = { go, due, done }, i = queue.findIndex((x) => x.due > due); if (i < 0) queue.push(job); else queue.splice(i, 0, job); wake(); return job; };
  const step = (i) => (recorded[i] ? (i === "drum" ? 1 : 2) : STEP[i]), place = (i, n) => Math.round(n / step(i)) * step(i);
  return {
    get waiting() { return queue.length; }, get bytes() { return held; }, get notes() { return notes.size; },
    /** Asks for a note that is due at `due`. */
    note(i, n, due) { const k = place(i, n), key = `${i}${k}`, x = notes.get(key); if (x) { x.used = Math.max(x.used, due); if (x.job && due < x.job.due - 0.5) { const j = x.job; queue.splice(queue.indexOf(j), 1); j.due = due; const at = queue.findIndex((q) => q.due > due); if (at < 0) queue.push(j); else queue.splice(at, 0, j); } return; } const y = { used: due, at: k }; notes.set(key, y); if (recorded[i]) { recorded[i](k).then(({ buffer, n: at }) => { y.buffer = buffer; y.at = at; held += bytes(buffer); }, () => notes.delete(key)); return; } y.job = add(NOTE[i](k, seeded(k * 31 + i.length)), due, (b) => { y.buffer = b; y.job = null; held += bytes(b); tidy(); }); },
    /** The buffer for a note and how fast it has to run: its own, or a neighbour's while its own is not there yet. */
    get(i, n) { const k = place(i, n); for (const d of [0, 1, -1, 2, -2, 3, -3]) { const x = notes.get(`${i}${k + d * step(i)}`); if (x?.buffer && (d === 0 || i !== "drum")) return { buffer: x.buffer, speed: i === "drum" ? 1 : 2 ** ((n - x.at) / 12) }; } return null; },
    line(l, due) { l.job = add(LINE[l.i](l.notes ?? l.lines, l.sec, seeded(Math.floor(rand() * 1e9))), due, (b) => { l.buffer = b; l.job = null; }); },
    drop(l) { if (l.job) { const at = queue.indexOf(l.job); if (at >= 0) queue.splice(at, 1); l.job = null; } l.buffer = null; },
  };
}

export function createDesk(kit, { beat, recorded = {} }) {
  const { ctx } = kit, offline = !!globalThis.OfflineAudioContext && ctx instanceof OfflineAudioContext, shelf = createShelf(ctx, kit.rand, offline, recorded), strips = Object.fromEntries(Object.entries(BUS).map(([i, { level, pan, hall }]) => [i, kit.strip({ level, pan, hall: hall * ROOMY, pump: false })]));
  const place = {}, ready = {}; let take = null, mood = null, expect = 0, live = 0, missed = 0;

  // ---- sounds
  const even = (b) => (b.numberOfChannels === 1 ? Math.SQRT2 : 1); // a panner lets one channel through at 0.7 and two at full strength
  const note = (e, at, loud) => {
    const s = shelf.get(e.i, e.n), B = BUS[e.i]; if (!s || live > 72) { missed++; return; } const src = ctx.createBufferSource(), g = ctx.createGain(), nodes = [src, g]; src.buffer = s.buffer; src.playbackRate.value = s.speed; g.gain.value = e.v ** (B.touch ?? 1) * B.gain * loud * even(s.buffer); let from = src;
    if (B.cut) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.Q.value = -4; f.frequency.value = Math.min(15000, B.cut(e.n, e.v) * 1.6); src.connect(f); from = f; nodes.push(f); }
    from.connect(g).connect(strips[e.i].input); src.start(at); const release = B.release ?? 0.18; if (release) { g.gain.setTargetAtTime(0, at + e.len, release); src.stop(at + e.len + release * 7); } live++; src.onended = () => { live--; for (const x of nodes) x.disconnect(); };
  };
  /** A held line starts when it is computed: on time, or a little late with a soft entry. */
  const sing = (l, t0, at, loud) => { const due = t0 + l.at, late = Math.max(0, at - due); if (late > l.sec - 0.3) { l.over = true; return; } const src = ctx.createBufferSource(), g = ctx.createGain(), v = BUS[l.i].gain * loud * even(l.buffer), from = Math.max(due, at); src.buffer = l.buffer; if (late > 0.02) { g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(v, from + 0.35); } else g.gain.value = v; src.connect(g).connect(strips[l.i].input); src.start(from, late); l.voice = { src, g }; const mine = l.voice; src.onended = () => { src.disconnect(); g.disconnect(); if (l.voice === mine) { l.voice = null; l.over = true; l.buffer = null; } }; };
  const hush = (l, at, tau = 0.45) => { if (l.voice) { const { src, g } = l.voice; g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0, at, tau); try { src.stop(at + tau * 7); } catch { /* it had ended */ } l.voice = null; } l.over = true; shelf.drop(l); };

  // ---- sections
  /** Writes out a section and asks for its sounds. `due` is when it will be heard, as far as anybody knows. */
  const make = (name, index, due, lines = true) => { const M = MOODS[name], x = M.list[index % M.list.length], s = play(x.song, x.setting, { rand: kit.rand, beat }); if (s.lines.some((l) => recorded[l.i])) { for (const l of s.lines) if (recorded[l.i]) for (const e of (l.lines ?? [l.notes]).flat()) s.notes.push({ ...e, i: l.i, at: l.at + e.at }); s.lines = s.lines.filter((l) => !recorded[l.i]); s.notes.sort((a, b) => a.at - b.at); } for (const e of s.notes) shelf.note(e.i, e.n, due + e.at); const made = { ...s, name: x.name, mood: name, index, loud: M.gain, asked: false }; if (lines) ask(made, due); return made; };
  const ask = (x, due) => { if (x.asked) return; x.asked = true; for (const l of x.lines) shelf.line(l, due + l.at - 1); };
  const follow = (name, index) => { const M = MOODS[name]; return M.then && index + 1 >= M.list.length ? [M.then, place[M.then]?.index ?? 0] : [name, (index + 1) % M.list.length]; };
  const begin = (x, at, bar = 0) => {
    take = { ...x, t0: at - bar * 16 * beat, bar, k: 0 }; ask(take, at); const skip = bar * 16 * beat - 0.02; if (bar) while (take.k < take.notes.length && take.notes[take.k].at < skip) take.k++;
    const [name, index] = follow(take.mood, take.index); take.next = make(name, index, take.t0 + take.bars * 16 * beat);
  };
  // What may be wanted at any moment waits ready, so that a change is not late: work while nothing happens, the question while work goes on.
  const guess = (at) => { for (const name of take.mood === "day" || take.mood === "night" || take.mood === "cheer" ? ["work"] : ["wait", "cheer", "day"]) if (!ready[name] && MOODS[name] && name !== take.mood) ready[name] = make(name, place[name]?.index ?? 0, at + 60, false); };
  // A change waits for one bar at most when the first notes of the new music are still being computed; the first music of all waits as long as it needs.
  let wanted = null; const set = (name, at) => { if (ready[name]?.index !== (place[name]?.index ?? 0)) ready[name] = make(name, place[name]?.index ?? 0, at + 2, false); const x = ready[name], from = (MOODS[name].keep ? place[name]?.bar ?? 0 : 0) * 16 * beat, able = x.notes.every((e) => e.at < from - 0.02 || e.at > from + 8 * beat || shelf.get(e.i, e.n)); if (able || (take && wanted === name)) { wanted = null; return true; } wanted = name; return false; };
  const change = (name, at) => {
    if (take) { const left = Math.min(take.bars, take.step / 16); if (MOODS[take.mood].keep) { const four = Math.floor(left / 4) * 4, over = four >= take.bars; place[take.mood] = { index: over ? take.index + 1 : take.index, bar: over ? 0 : four }; } for (const l of take.lines) hush(l, at); for (const l of take.next.lines) hush(l, at); }
    const x = ready[name]; ready[name] = null; begin(x, at, MOODS[name].keep ? place[name]?.bar ?? 0 : 0);
  };

  return {
    shelf, get take() { return take; }, get mood() { return mood; }, get voices() { return live; }, /** Notes that were not computed in time, or were too many at once. */ get missed() { return missed; },
    step(t, want) {
      const at = t.at;
      if (take && Math.abs(at - expect) > 0.02) { const by = at - expect; take.t0 += by; for (const l of take.lines) if (l.voice) { const { src, g } = l.voice; g.gain.setTargetAtTime(0, at, 0.05); try { src.stop(at + 0.4); } catch { /* it had ended */ } l.voice = null; if (!l.over && l.buffer) sing(l, take.t0, at, take.loud); } } // the clock jumped, as behind a sleeping tab
      expect = at + beat;
      if (t.s === 0 && want !== mood && (want === take?.mood || set(want, at))) { if (want !== take?.mood) change(want, at); mood = want; }
      else if (take && at >= take.t0 + take.bars * 16 * beat - 0.02) { const old = take; if (MOODS[old.mood].keep) place[old.mood] = { index: old.next.index, bar: 0 }; begin(old.next, old.t0 + old.bars * 16 * beat); }
      if (!take) return; const now = at - take.t0, loud = take.loud; take.step = Math.round(now / beat);
      while (take.k < take.notes.length && take.notes[take.k].at < now + beat) { const e = take.notes[take.k++]; note(e, Math.max(at, take.t0 + e.at), loud); }
      for (const l of take.lines) if (!l.over && !l.voice && l.buffer && l.at < now + beat) sing(l, take.t0, at, loud);
      if (t.s === 8 && !shelf.waiting) guess(at);
    },
  };
}
