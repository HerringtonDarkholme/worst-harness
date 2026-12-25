// Synthesised sound for any theme: a mixer, a few instruments and a bar-aware sequencer. No samples, no downloads.
//
// HOW TO WRITE A SCORE. A theme passes createSound() an object with:
//   level      decibels added to the whole theme, so that all themes are about equally loud: test/perf/loud.mjs measures it.
//   bpm        tempo. A step is a sixteenth note and a bar is 16 steps.
//   setup(kit) runs once. Build strips and bake drums here; the result is passed to tick as `band`.
//   tick(kit, t, band)  plays one step. Schedule every note at `t.at`. `t` holds
//                act, from   the section playing now and the one before it. It changes on a bar line, never mid-phrase.
//                pos, s, bar steps since the section began, the step in the bar (0..15), and the bar number
//                next, togo  the section that is coming (or null) and the steps left. Play fills and risers here.
//                fresh       true on the first step that knows about `next`
//                beat, state length of a step in seconds, and the live game state
//   enter      {act: {grid, lead}} when a section may start: on a multiple of `grid` steps (16), at least `lead` away (4).
//   levels     {act: gain} music level for each act. The engine glides between them.
//   gaps       {event: seconds} the least time between two effects of the same kind. Effects are also muted for 0.3 s after "reset".
//   sfx        {event: (kit, event, state) => ...} one-shot effects by event name.
//   ambience(kit) returns update(live) for sounds that never stop.
//
// The kit: osc, noise, fm and play make one sound each; route it with `bus` (a strip, or the effects bus by default),
// `send` (room, effects bus only) and `pan`. strip() makes a mixer channel, bake() computes a buffer, pump() is the kick's sidechain,
// duck() dips the music under a cue, space() puts everything in a tunnel, rand() is a seeded random number,
// and `mem` is yours to keep things in. Voices free themselves.
import { breath } from "./breath.js";
export const hz = (n) => 440 * 2 ** ((n - 69) / 12);

const side = (pan) => Math.max(-1, Math.min(1, pan)); // the panner takes nothing beyond left and right
const MAX_VOICES = 150, CEILING = 0.86;

// memo: a rehearsal before there is any sound. The buffers are computed in it, a few ms at a time, and the kit that is heard takes them over, bit for bit what it would have computed itself (rehearse, below).
export function createKit(ctx, { bpm = 104, seed: SEED = 7, silent = false, level = 0, memo = null } = {}) {
  const rate = ctx.sampleRate, now = () => ctx.currentTime;
  const dice = memo?.dice ?? { s: 0 }; dice.s = SEED; let bakes = 0; const rand = () => { const seed = (dice.s = (dice.s + 0x6d2b79f5) | 0); let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const biquad = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

  // `make(channel)` returns a function of (seconds, index). The ends are faded, so a baked sound cannot click.
  const bake = (seconds, make, { channels = 1, loop = false } = {}) => {
    const n = Math.floor(seconds * rate), head = rate * 0.0004, tail = rate * 0.012;
    if (memo) { // it goes on where it had to stop, or is there already
      const b = (memo.bakes[bakes++] ??= { data: Array.from({ length: channels }, () => new Float32Array(n)), c: 0, i: 0, f: null, s: dice.s, done: false }); dice.s = b.s;
      while (!b.done) { b.f ??= make(b.c); const d = b.data[b.c], to = Math.min(n, b.i + 512); for (let i = b.i; i < to; i++) d[i] = b.f(i / rate, i) * (loop ? 1 : Math.min(1, i / head, (n - 1 - i) / tail)); b.i = to; if (to === n) { b.i = 0; b.f = null; if (++b.c === channels) b.done = true; } b.s = dice.s; if (performance.now() > memo.until) throw LATER; }
      if (!memo.done) return { numberOfChannels: channels, length: n, duration: n / rate, sampleRate: rate, getChannelData: (c) => b.data[c] }; const buffer = ctx.createBuffer(channels, n, rate); b.data.forEach((x, c) => buffer.getChannelData(c).set(x)); return buffer;
    }
    const buffer = ctx.createBuffer(channels, n, rate);
    for (let c = 0; c < channels; c++) { const d = buffer.getChannelData(c), f = make(c); for (let i = 0; i < n; i++) d[i] = f(i / rate, i) * (loop ? 1 : Math.min(1, i / head, (n - 1 - i) / tail)); }
    return buffer;
  };
  const room = (seconds, bright, dark) => bake(seconds, () => { let y = 0, soft = 0, loud = 0; return (t, i) => { if (!(i & 63)) { const k = t / seconds; soft = 1 - Math.exp((-6.283 * bright * (dark / bright) ** k) / rate); loud = Math.exp(-6 * k) * (1 + 2 * k); } y += soft * (rand() * 2 - 1 - y); return t < 0.012 ? 0 : y * loud; }; }, { channels: 2 });
  const hiss = bake(4, () => () => rand() * 2 - 1, { loop: true });

  // ---------------------------------------------------------------- mixer
  // The last stage is a soft ceiling, so nothing can clip. The two compressors before it make that rare.
  const squash = (threshold, ratio, attack, release, knee) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = threshold; c.ratio.value = ratio; c.attack.value = attack; c.release.value = release; c.knee.value = knee; return c; };
  const ceiling = ctx.createWaveShaper(), curve = new Float32Array(4097);
  for (let i = 0; i < 4097; i++) { const x = i / 2048 - 1, a = Math.abs(x), k = 0.62; curve[i] = Math.sign(x) * (a < k ? a : k + (CEILING - k) * Math.tanh((a - k) / (CEILING - k))); }
  ceiling.curve = curve;
  let way = { from: silent ? 0 : 1, to: silent ? 0 : 1, at: 0, len: 1 }; const fader = gain(silent ? 0 : 1), master = gain(0.62 * 10 ** (level / 20)), rumble = biquad("highpass", 28), limit = squash(-7, 20, 0.002, 0.14, 2), trim = gain(0.66);
  master.connect(rumble).connect(limit).connect(trim).connect(ceiling).connect(fader).connect(ctx.destination);

  const music = gain(0.5), air = biquad("highshelf", 2200), tone = biquad("lowpass", 18000, 0.5), dip = gain(1), glue = squash(-20, 2.5, 0.012, 0.2, 12), pumped = gain(1, music);
  air.gain.value = 4.5; music.connect(air).connect(tone).connect(glue).connect(dip).connect(master);
  const sfx = gain(1, master), world = gain(1, master);

  const hall = ctx.createConvolver(), hallIn = gain(1), hallOut = gain(0.55, pumped); hall.buffer = room(2.6, 7000, 900); hallIn.connect(hall).connect(hallOut);
  const cave = ctx.createConvolver(), caveIn = gain(1), caveOut = gain(0.6, master); cave.buffer = room(3.4, 4200, 420); caveIn.connect(cave).connect(caveOut);
  const musicCave = gain(0, caveIn), worldCave = gain(0, caveIn); dip.connect(musicCave); world.connect(worldCave);

  // Echo on dotted eighths that crosses from side to side.
  const echoIn = gain(1), split = ctx.createChannelMerger(2), time = (60 / bpm) * 0.75;
  { const a = ctx.createDelay(2), b = ctx.createDelay(2), soft = biquad("lowpass", 3200), thin = biquad("highpass", 260), back = gain(0.42), level = gain(0.5, pumped); a.delayTime.value = b.delayTime.value = time; echoIn.connect(thin).connect(soft).connect(a); a.connect(split, 0, 0); a.connect(b); b.connect(split, 0, 1); b.connect(back).connect(soft); split.connect(level); }

  const strip = ({ level = 1, pan = 0, hall: h = 0, echo = 0, pump = true, filter } = {}) => {
    const input = gain(1), f = filter ? biquad(filter.type ?? "lowpass", filter.freq, filter.q) : null, p = ctx.createStereoPanner(), g = gain(level); p.pan.value = side(pan);
    (f ? input.connect(f) : input).connect(g).connect(p).connect(pump ? pumped : music); if (h) p.connect(gain(h, hallIn)); if (echo) p.connect(gain(echo, echoIn));
    return { input, filter: f, level: g.gain, music: true };
  };

  // ---------------------------------------------------------------- voices
  // Percussive by default: rise, then fall for `len`. With `sustain` it holds for `len` and then lets go over `release`.
  const envelope = (g, { at, len, gain: peak, attack = 0.005, sustain, decay = 0.15, release = 0.08 }) => {
    g.setValueAtTime(0, at); g.linearRampToValueAtTime(peak, at + attack); let end = at + Math.max(len, attack + 0.01), v = peak;
    if (sustain !== undefined) { v = peak * (sustain + (1 - sustain) * Math.exp(-(end - at - attack) / decay)); g.setTargetAtTime(peak * sustain, at + attack, decay); g.setValueAtTime(v, end); end += release; }
    g.exponentialRampToValueAtTime(peak * 0.001, end); g.linearRampToValueAtTime(0, end + 0.012); return end + 0.014;
  };
  const voice = (sources, amp, tail, end, { bus, send = 0, pan = 0 }) => {
    const nodes = [...sources, amp, ...tail]; let out = amp, left = sources.length;
    if (!bus?.music && (pan || pan === 0)) { const p = ctx.createStereoPanner(), sweep = Array.isArray(pan); if (sweep) { p.pan.setValueAtTime(side(pan[0]), now()); p.pan.linearRampToValueAtTime(side(pan[1]), end); } else p.pan.value = side(pan); amp.connect(p); out = p; nodes.push(p); if (send) { const g = gain(send, caveIn); p.connect(g); nodes.push(g); } }
    out.connect(bus ? bus.input ?? bus : sfx); kit.voices++;
    for (const s of sources) { s.stop(end); s.onended = () => { if (--left) return; for (const n of nodes) n.disconnect(); kit.voices--; }; }
    return { stop(fade = 0.06) { const t = now(); if (t >= end) return; const v = amp.gain.value; if (amp.gain.cancelAndHoldAtTime) amp.gain.cancelAndHoldAtTime(t); else { amp.gain.cancelScheduledValues(t); amp.gain.setValueAtTime(v, t); } amp.gain.setTargetAtTime(0, t, fade); for (const s of sources) s.stop(Math.min(end, t + fade * 8)); } };
  };
  const sweep = (f, at, len) => { const b = biquad(f.type ?? "lowpass", f.from, f.q); b.frequency.setValueAtTime(f.from, at); if (f.peak) b.frequency.exponentialRampToValueAtTime(f.peak, at + (f.rise ?? 0.05)); if (f.to) b.frequency.exponentialRampToValueAtTime(f.to, at + (f.len ?? len)); return b; };
  const full = (o) => o.bus?.music && kit.voices > MAX_VOICES, quiet = { stop() {} };

  const kit = {
    ctx, music, sfx, world, tone, master, /** All that is played, before the volume that the person has set: a recording (src/record.js) joins here */ tail: ceiling, hiss, rand, bake, strip, gain, biquad, voices: 0, mem: {}, now,
    pick: (list) => list[Math.floor(rand() * list.length)],
    // freq slides to `to` over the note; `from` and `glide` slide into it instead. `wave` takes a PeriodicWave.
    osc(o) {
      if (full(o)) return quiet;
      const { type = "sine", wave, freq, to, from, glide = 0.05, at = now(), len = 0.3, spread = 0, filter, vibrato } = o, amp = gain(0), f = filter && sweep(filter, at, len), into = f ?? amp, end = envelope(amp.gain, { gain: 0.2, ...o, at, len }), tail = f ? [f] : []; if (f) f.connect(amp);
      const list = (spread ? [-spread, spread] : [0]).map((cents) => { const s = ctx.createOscillator(); if (wave) s.setPeriodicWave(wave); else s.type = type; s.detune.value = cents; s.frequency.setValueAtTime(from ?? freq, at); if (from) s.frequency.exponentialRampToValueAtTime(freq, at + glide); if (to) s.frequency.exponentialRampToValueAtTime(to, at + len); s.connect(into); s.start(at); return s; });
      if (vibrato) { const v = ctx.createOscillator(), d = gain(0); v.frequency.value = vibrato.hz ?? 5.4; d.gain.setValueAtTime(0, at + (vibrato.delay ?? 0.25)); d.gain.linearRampToValueAtTime(vibrato.cents, at + (vibrato.delay ?? 0.25) + 0.3); v.connect(d); for (const s of list) d.connect(s.detune); v.start(at); list.push(v); tail.push(d); }
      return voice(list, amp, tail, end, o);
    },
    // Two sines, one bending the other: bells, electric piano, struck metal.
    fm(o) {
      if (full(o)) return quiet;
      const { freq, ratio = 2, index = 2, at = now(), len = 0.8, bite = 0.35 } = o, amp = gain(0), a = ctx.createOscillator(), b = ctx.createOscillator(), depth = gain(0), end = envelope(amp.gain, { gain: 0.2, ...o, at, len });
      a.frequency.value = freq; b.frequency.value = freq * ratio; depth.gain.setValueAtTime(freq * index, at); depth.gain.exponentialRampToValueAtTime(freq * index * 0.01, at + len * bite); b.connect(depth).connect(a.frequency); a.connect(amp); a.start(at); b.start(at); return voice([a, b], amp, [depth], end, o);
    },
    noise(o) {
      if (full(o)) return quiet;
      const { at = now(), len = 0.2, filter = { from: 6000 } } = o, s = ctx.createBufferSource(), amp = gain(0), f = sweep(filter, at, len), end = envelope(amp.gain, { gain: 0.2, attack: 0.003, ...o, at, len });
      s.buffer = hiss; s.loop = true; s.connect(f).connect(amp); s.start(at, rand() * 3.9); return voice([s], amp, [f], end, o);
    },
    play(buffer, o = {}) {
      if (full(o)) return quiet;
      const { at = now(), gain: g = 1, speed = 1 } = o, s = ctx.createBufferSource(), amp = gain(g); s.buffer = buffer; s.playbackRate.value = speed; s.connect(amp); s.start(at); return voice([s], amp, [], at + buffer.duration / speed + 0.01, o);
    },
    loop(buffer, to) { const s = ctx.createBufferSource(), g = gain(0, to); s.buffer = buffer; s.loop = true; s.connect(g); s.start(0, rand() * buffer.duration); return Object.assign(g, { source: s }); },
    lfo(param, freq, depth) { const o = ctx.createOscillator(), g = gain(depth, param); o.frequency.value = freq; o.connect(g); o.start(); return { freq: o.frequency, depth: g.gain }; },
    // Ignores a value it already has, so calling it every frame does not pile up automation.
    glide(param, value, tau = 0.1, at = now()) { if (Math.abs((param.aim ?? NaN) - value) <= Math.abs(value) * 0.004) return; param.aim = value; param.setTargetAtTime(value, at, tau); },
    pump(at, depth = 0.6) { pumped.gain.setTargetAtTime(1 - depth, at, 0.007); pumped.gain.setTargetAtTime(1, at + 0.075, 0.085); },
    duck(amount = 0.5, hold = 0.5) { const t = now(), m = kit.mem, level = Math.min(1 - amount, t < (m.duckEnd ?? 0) ? m.duckTo : 1); m.duckEnd = Math.max(t + hold, m.duckEnd ?? 0); m.duckTo = level; dip.gain.cancelScheduledValues(t); dip.gain.setTargetAtTime(level, t, 0.025); dip.gain.setTargetAtTime(1, m.duckEnd, 0.3); },
    level(v, at = now(), tau = 0.35) { kit.glide(music.gain, v, tau, at); },
    space(amount, hush = 0) { kit.glide(tone.frequency, 18000 * (650 / 18000) ** Math.max(amount, hush), 0.35); kit.glide(musicCave.gain, amount * 0.9, 0.4); kit.glide(worldCave.gain, amount * 0.8, 0.25); },
    // Even for the ear: steps of loudness are heard by their ratio, so the root of the strength moves evenly. A new fade begins where the last one is, in the middle of it too.
    fade(v, len = 0.05) {
      const t = now(), g = fader.gain, k = Math.min(1, Math.max(0, (t - way.at) / way.len)), a = way.from + (way.to - way.from) * k, b = Math.sqrt(v); way = { from: a, to: b, at: t, len };
      g.cancelScheduledValues(t); g.setValueAtTime(a * a, t); for (let i = 1; i <= 16; i++) g.linearRampToValueAtTime((a + ((b - a) * i) / 16) ** 2, t + (len * i) / 16);
    },
  };
  return kit;
}

// How loud it is, the same in every theme and kept for the next visit. Off is silence and no work: the clock of the sound stands still.
//   loudness.on, loudness.level (0..1)     loudness.set({ on, level })
/** Seconds in which everything fades in and out when the sound is switched */ export const FADE = { in: 1.6, out: 1.2 };
const LOUD = "night-shift.sound", loud = { on: true, level: 1 }, ears = new Set();
try { const k = JSON.parse(globalThis.localStorage?.getItem(LOUD) ?? "{}"); if (k.on === false) loud.on = false; if (k.level > 0 && k.level <= 1) loud.level = k.level; if (k.rate > 0) loud.rate = k.rate; /* of the loudspeaker, the last time */ } catch { /* no memory in this browser */ }
export const loudness = {
  get on() { return loud.on; }, get level() { return loud.level; },
  /** f is called after every change. Gives a function that ends it */ listen(f) { ears.add(f); return () => ears.delete(f); },
  set({ on = loud.on, level = loud.level }) { loud.on = !!on; if (Number.isFinite(level)) loud.level = Math.min(1, Math.max(0.05, level)); try { localStorage.setItem(LOUD, JSON.stringify(loud)); } catch { /* only for this visit */ } for (const f of ears) f(); },
};

// Behind a curtain: a theme that begins while something still stands before it is not heard yet. Its kit is made meanwhile, and with the first picture of it that is seen comes what it says at its beginning (the starter of Night Shift), and its music. const rise = curtain(); ... rise();
// rise(meets): a moment (performance.now) with which the music may want to begin; a score finds it as k.meets, on the clock of the kit. curtain(leave): the music that is on goes within so many seconds when its world is disposed of
const RISE = 1.2, STARTS = 0.12, LEAVE = 1.1; /* seconds: a music grows out of silence, a world that begins with a sound of its own is there at once, the old music goes */ let behind = null, meets = 0;
/** For a score that wants to read something meanwhile */ export const covered = () => !!behind;
export const curtain = (leave = LEAVE) => { const list = Object.assign((behind = []), { leave }); return (when = 0) => { if (behind === list) behind = null; meets = when; for (const f of list.splice(0)) f(); }; };

// A world that is being prepared gets its kit then, and not in the moment when it appears: await soundAhead(). Only for the sound created last, and only when the page has been heard before; a browser gives no sound without a press.
const LATER = Symbol("later"), SLICE = 4, REST = 30, SETTLED = 1200, LATE = 1200; // ms: of a rehearsal in one go, between two of them while nobody has pressed anything, before the first one, and how old a sound may be that waited for the kit
const line = globalThis.MessageChannel ? new MessageChannel() : null, turns = []; if (line) { line.port1.onmessage = () => turns.shift()?.(); line.port1.unref?.(); }
/** Keys, wheel and picture come first. No timer: those wait for a second in a hidden tab */ const turn = () => new Promise((r) => { if (!line) return setTimeout(r); turns.push(r); line.port2.postMessage(0); });
/** The letter that was pressed is on the screen */ const letter = () => new Promise((r) => { if (!globalThis.requestAnimationFrame) return turn().then(r); const t = setTimeout(r, 120); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); });
/** A sound output that is none: everything can be asked of it, and nothing happens */ const nowhere = (rate) => { const any = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : any), set: () => true, apply: () => any, construct: () => any }); const own = { sampleRate: rate, currentTime: 0, state: "suspended", createBuffer: (c, n, r) => { const d = Array.from({ length: c }, () => new Float32Array(n)); return { numberOfChannels: c, length: n, duration: n / r, sampleRate: r, getChannelData: (i) => d[i], copyToChannel: (x, i) => d[i].set(x) }; } }; return new Proxy(own, { get: (_, k) => own[k] ?? any }); };
/** asked: false as long as somebody still has to say whether there may be a sound (the website): then none is opened, not even a silent one. ahead: false where nobody knows before the press whether there will be a sound at all (the website): then the output is opened in the press */ export const output = { ahead: true, asked: true };
let newest = null, begun = false; export const soundAhead = () => newest?.();

export function createSound(score) {
  const { bpm, level = 0, setup, tick, off, sfx = {}, ambience, enter = {}, levels = {}, gaps = {} } = score, /* off(kit): the sound was switched off and has faded out, and in a moment its clock stands still with everything that is planned */ beat = 60 / bpm / 4;
  let kit = null, band = null, on = false, next = 0, state = null, live = null, timer = 0, sleep = 0, act = null, from = null, pos = 0, coming = null, togo = 0, mute = -1;
  const heard = {};

  const step = () => {
    const want = state().act ?? "calm"; let fresh = false;
    if (act === null) { act = want; kit.level(levels[act] ?? 0.5, next, 0.05); }
    if (want === act) coming = null;
    else if (want !== coming) { const { grid = 16, lead = 4 } = enter[want] ?? {}; coming = want; fresh = true; togo = grid - (pos % grid); if (togo % grid === 0) togo = 0; while (togo < lead && pos > 0) togo += grid; }
    if (coming && togo <= 0) { from = act; act = coming; coming = null; pos = 0; fresh = false; kit.level(levels[act] ?? 0.5, next, act === "finale" || act === "triumph" ? 0.03 : 0.35); }
    tick(kit, { act, from, next: coming, togo, fresh, pos, s: pos % 16, bar: Math.floor(pos / 16), at: next, beat, state: state() }, band);
    pos++; togo--; next += beat;
  };
  // Browsers slow timers down in a hidden tab, so look further ahead there.
  const advance = (ahead = globalThis.document?.hidden ? 1.6 : 0.24) => { if (!on || !kit) return; const t = kit.ctx.currentTime; if (next < t) next = t + 0.05; while (next < t + ahead) step(); };

  // The ear hears steps of loudness by their ratio, so the middle of the scale is a quarter of the strength. own: written to a file, not heard.
  let own = false, heardLast = null; // null: not started yet, and then it begins as it is set, without a fade
  // With the sound off nothing is made at all. With it a kit takes the page 100 to 300 ms, nearly all of it for computing its buffers, and no letter waits for that: they are computed in a rehearsal, a few ms at a time,
  // when the first world has settled, or before a world appears. The output is opened under the loading scene and stands still; the press itself only lets it run, which a browser allows nowhere else, and the kit is put together after the letter has been drawn.
  let held = false, gone = false, context = null, memo = null, making = null, quietly = 0, runs = false, missed = [], pending = null; /* begun behind a curtain: { state, says: its first sounds, told } */ // held: made ahead, silent and with its clock standing, until start()
  const hold = () => { if (held && context.state === "running") context.suspend(); }, need = () => !gone && !kit && loud.on;
  const rehearse = async (rate, rest) => { if (memo?.rate !== rate) memo = { rate, bakes: [], dice: { s: 0 }, until: 0, done: false }; const m = memo, desk = nowhere(rate); while (!m.done) { if (!need() || m !== memo) return; m.until = performance.now() + SLICE; try { const k = createKit(desk, { bpm, silent: true, level, memo: m }); setup?.(k); ambience?.(k); m.done = true; } catch (error) { if (error !== LATER) { console.warn(error); memo = null; return; } await rest(); } } };
  const make = (steps) => { let k; steps.push(() => { k = createKit(context, { bpm, silent: heardLast === false || held, level, memo: memo?.done && memo.rate === context.sampleRate ? memo : null }); memo = null; }, () => { band = setup?.(k); }, () => { live = ambience?.(k); }, () => { kit = k; }); return steps; };
  /** The first opening of the output takes a browser 100 to 160 ms, so it happens under the loading scene; the press only lets it run */ const open = () => { context ??= new AudioContext(); if (loud.rate !== context.sampleRate) loud.rate = context.sampleRate; };
  const build = () => (making ??= (async () => {
    clearTimeout(quietly); open(); if (held) { hold(); context.onstatechange = hold; } else { context.resume?.(); await letter(); }
    await rehearse(context.sampleRate, turn); if (!gone && !loud.on) { context.close?.(); context = making = null; return false; } /* switched off meanwhile */ for (const step of make([])) { if (gone) break; step(); await turn(); } if (gone) context.close?.(); return !gone;
  })());
  const run = (clock) => { runs = true; if (meets) { kit.meets = kit.ctx.currentTime + Math.max(0, (meets - performance.now()) / 1000); meets = 0; } next = kit.ctx.currentTime + 0.1; if (clock) { begun = true; timer = setInterval(() => advance(), 60); globalThis.document?.addEventListener("visibilitychange", wake); } };
  /** The kit is there, and somebody wants to hear it */ const arrive = (ahead, soft) => { if (gone || !on || !kit) return; if (!runs) run(true); tune(ahead, soft); const list = missed; missed = []; for (const [t, e] of list) if (performance.now() - t < LATE) sound.event(e); };
  const quiet = () => { clearTimeout(quietly); quietly = setTimeout(() => { if (need() && !making) rehearse(context?.sampleRate ?? loud.rate ?? 48000, () => new Promise((r) => { quietly = setTimeout(r, REST); })); }, SETTLED); }; let resting = false;
  newest = async () => { if (!need() || making || on) return; if (!begun) { resting = true; if (output.ahead) try { open(); } catch { /* the press tries again */ } quiet(); return; } held = true; await build(); };
  const tune = (ahead = false, soft = 0) => {
    if (context && !kit && !on && !making && !loud.on) { context.close?.(); context = null; } /* opened ahead, and now nobody wants to hear it */ if (resting && !on && loud.on && !making && !memo?.done) quiet(); if (held) return; // not begun yet: start() asks how loud it is
    if (!kit && on && loud.on && !making) { heardLast = false; build().then(() => arrive(false)); } if (!kit || !runs) return; const v = own ? 1 : on && loud.on ? loud.level ** 2 : 0, len = own || heardLast === null ? soft || (ahead ? 0.002 : 0.05) : !v ? FADE.out : heardLast ? 0.12 : FADE.in; if (heardLast === false && !v) return; // it is fading out already, or silent
    clearTimeout(sleep); heardLast = v > 0; kit.fade(v, len); if (own) return; if (v) return kit.ctx.resume();
    sleep = setTimeout(() => { off?.(kit); sleep = setTimeout(() => kit.ctx.suspend(), 160); }, len * 1000); // the music plays on until nobody hears it
  }; ears.add(tune);

  const sound = {
    get on() { return on || !!pending; }, get kit() { return kit; }, get act() { return act; }, advance,
    // Pass an OfflineAudioContext to render to a file. Then call advance() yourself from ctx.suspend(time).
    start(getState, ctx = null, soft = 0) {
      if (!ctx && behind) {
        clearTimeout(quietly); if (pending) { pending.state = getState; return; } const mine = (pending = { state: getState, says: [], told: false }); queueMicrotask(() => { mine.told = true; }); if (need() && !making) { held = true; build(); }
        behind.push(() => { if (pending !== mine) return; pending = null; if (gone) return; sound.start(mine.state, null, score.rise ?? (mine.says.length ? STARTS : RISE)); for (const e of mine.says) sound.event(e); }); return;
      }
      clearTimeout(sleep); clearTimeout(quietly); const ahead = held; state = getState; if (ctx) { context = ctx; memo = null; for (const step of make([])) step(); on = own = true; run(false); return tune(); }
      held = false; if (context) context.onstatechange = null; on = true; own = false; if (kit) return arrive(ahead, soft); if (!loud.on) return; if (making) context?.resume?.(); build().then(() => arrive(ahead, soft));
    },
    toggle(getState) { if (pending) { pending = null; return false; } if (on) { on = false; tune(); } else this.start(getState); return on; },
    event(e) {
      if (pending) { if (e.type === "reset") pending.told = true; if (!pending.told) pending.says.push(e); return; } // only what the theme says while it begins, nothing of what is told to it afterwards
      if (on && !kit && making && loud.on) { missed = e.type === "reset" ? [] : [...missed.slice(-7), [performance.now(), e]]; return; } if (!on || !kit || !(own || loud.on)) return; const t = kit.ctx.currentTime, replay = t < mute; if (e.type === "reset") mute = t + 0.3; // an adapter may replay a whole session after a reset
      if (replay || !sfx[e.type] || t - (heard[e.type] ?? -9) < (gaps[e.type] ?? 0.012)) return;
      heard[e.type] = t; sfx[e.type](kit, e, state());
    },
    update(now) { if (pending) pending.told = true; if (on) live?.(now); },
    dispose() {
      // between two worlds the old music goes on for a moment while the next one is built: what it plays until then is planned in one go, because the page has no time for it soon
      const len = behind?.leave, last = len && on && !own && loud.on && kit?.ctx.state === "running"; if (last) { try { advance(len + 0.1); } catch { /* the world behind it has gone already */ } kit.fade(0, len); const { ctx } = kit; setTimeout(() => ctx.close?.(), (len + 0.15) * 1000); }
      on = false; gone = true; pending = null; held = false; ears.delete(tune); clearInterval(timer); clearTimeout(sleep); globalThis.document?.removeEventListener("visibilitychange", wake); clearTimeout(quietly); memo = null; if (!last) (kit ? kit.ctx : making ? null : context)?.close?.();
    },
  };
  function wake() { advance(); }
  return sound;
}
