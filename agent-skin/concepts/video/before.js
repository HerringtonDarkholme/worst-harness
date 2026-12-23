// Put into the page before any of its own code: chance that repeats, a clock that only the recorder moves, and sound that is computed instead of played.
(() => {
  let n = window.filmSeed ?? 7; Math.random = () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clock = window.clock = { on: false, now: 0 }, real = performance.now.bind(performance), date = Date.now.bind(Date); let base = 0, day = 0, was = false;
  const start = () => { if (clock.on && !was) { was = true; base = real(); day = date(); } return was; };
  performance.now = () => (start() ? base + clock.now : real()); Date.now = () => (start() ? day + clock.now : date());
  try { localStorage.setItem("night-shift.sound", JSON.stringify({ on: true, level: 1 })); if (!window.filmVoice) localStorage.setItem("season one: her voice", JSON.stringify({ on: false, sub: false })); } catch { /* no memory: the defaults hold */ }
  // The sequencer of the music asks every 60 ms whether notes are due. It is asked by the recorder's clock instead (page.js, tick).
  const every = window.setInterval.bind(window), tuned = new Map(); let id = 1e6; window.setInterval = (f, ms, ...a) => { if (ms !== 60) return every(f, ms, ...a); tuned.set(++id, f); return id; };
  const clear = window.clearInterval.bind(window); window.clearInterval = (i) => { if (!tuned.delete(i)) clear(i); }; window.beat = () => { for (const f of tuned.values()) f(); };
  // The first AudioContext of a theme becomes an offline one. It stands still until it is told how far to go, so a sound falls on the picture that caused it.
  const RATE = 48000, kept = []; let done = null, at = 0;
  window.AudioContext = function () {
    const c = new OfflineAudioContext(2, Math.ceil((window.filmSeconds ?? 60) * RATE), RATE); c.go = OfflineAudioContext.prototype.resume.bind(c); c.halt = OfflineAudioContext.prototype.suspend.bind(c);
    c.resume = () => Promise.resolve(); c.suspend = () => Promise.resolve(); c.close = () => Promise.resolve(); kept.push(c); return c;
  };
  window.sound = {
    get contexts() { return kept.length; },
    async to(t) { const c = kept[0]; if (!c || t <= at + .003 || t >= c.length / RATE - .01) return; at = t; const stop = c.halt(t); if (!done) done = c.startRendering(); else c.go(); await stop; },
    async end() { const c = kept[0]; if (!c) return null; if (!done) done = c.startRendering(); else c.go(); return done; },
  };
})();
