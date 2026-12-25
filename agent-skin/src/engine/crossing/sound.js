// What is heard while one world makes room for another. The sound follows the picture: it begins with `shown`, lasts for as long as the new world takes, and closes with `coming`.
//   wayAhead(name, seed, turn)      in a quiet moment, with the numbers the picture gets: a worker computes the sound of the way that is likely to come next. One at a time, a few hundred ms there, nothing here
//   const way = waySound(name, seed, turn)     in the press. way.shown(), way.coming(), way.done(); way.stop() whenever it breaks off: it ends softly, and does nothing after done()
// On the way itself the page only starts two finished recordings. One clock for as long as the page lives, which stands still while nothing is on its way.
// With the sound switched off nothing is computed, loaded or opened. The volume and the switch are obeyed at any moment, also halfway.
import { loudness } from "../sound.js";
const RATE = 48000, LATE = 0.03, SOFT = 0.35, WAIT = 20000; // seconds: a sound that is late comes in so quickly, one that breaks off goes so slowly
let ctx = null, ahead = null, code = null, playing = 0;

/** Computes in a worker that lives only for this. Gives { way, end, from, to, fade } with two AudioBuffers, or null */
const compute = (name, seed, turn) => {
  let end = () => {}; const made = (async () => {
    code ??= import("worker:./tones-worker.js"); const { default: text } = await code.catch(() => { code = null; return {}; }); if (!text) return null;
    const url = URL.createObjectURL(new Blob([text], { type: "text/javascript" })); try {
      return await new Promise((done) => { const w = new Worker(url), late = setTimeout(() => end(), WAIT); end = () => { clearTimeout(late); w.terminate(); done(null); }; w.onerror = (e) => { e.preventDefault(); end(); }; w.onmessage = ({ data }) => { if (data) for (const k of ["way", "end"]) { const b = new AudioBuffer({ numberOfChannels: 2, length: data[k][0].length, sampleRate: RATE }); data[k].forEach((x, c) => b.copyToChannel(x, c)); data[k] = b; } done(data); end(); }; w.postMessage({ name, seed, turn, rate: RATE }); });
    } finally { URL.revokeObjectURL(url); }
  })().catch(() => null); return { name, seed, turn, made, drop: () => end() };
};
const clock = () => { if (!ctx) { ctx = new AudioContext(); ctx.out = ctx.createGain(); ctx.out.gain.value = 0; ctx.out.connect(ctx.destination); const rest = () => { if (!playing && ctx.state === "running") ctx.suspend().catch(() => {}); }; ctx.onstatechange = rest; rest(); } return ctx; };
/** It opens the way to the loudspeakers in a quiet moment too, but only when the page may be heard: a browser wants a press first */
export function wayAhead(name, seed, turn) {
  if (ahead && ahead.name === name && ahead.seed === seed && ahead.turn === turn) return; ahead?.drop(); ahead = null; if (!loudness.on || !globalThis.AudioContext) return;
  ahead = compute(name, seed, turn); if (navigator.userActivation?.hasBeenActive) ahead.made.then(() => clock());
}

export const SILENT = { shown() {}, coming() {}, done() {}, stop() {} };
export function waySound(name, seed, turn) {
  const given = ahead?.name === name && ahead.seed === seed && ahead.turn === turn ? ahead : null; if (!given) ahead?.drop(); ahead = null; if (!loudness.on || !globalThis.AudioContext) { given?.drop(); return SILENT; }
  try { clock(); } catch { return SILENT; } playing++; const mine = given ?? compute(name, seed, turn), out = ctx.createGain(), way = {}, end = {}; let sound = null, begun = 0, opened = 0, over = false, late = 0; out.connect(ctx.out); ctx.resume().catch(() => {});
  const strong = () => (loudness.on ? loudness.level ** 2 : 0), set = (len) => { const g = ctx.out.gain, t = ctx.currentTime; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); } g.linearRampToValueAtTime(strong(), t + len); }, deaf = loudness.listen(() => set(loudness.on ? 0.15 : 0.6)); set(0.005);
  // What the loudspeaker plays now was sent a little earlier, so a sound begins that much further on (a headset without a wire can take a quarter of a second)
  const play = (part, buffer, since) => { const lag = Math.min(0.25, ctx.outputLatency || ctx.baseLatency || 0), from = (performance.now() - since) / 1000 + lag, t = ctx.currentTime; if (from >= buffer.duration && !(part === way)) return; const s = (part.source = ctx.createBufferSource()), g = (part.gain = ctx.createGain()); s.buffer = buffer; let at = from; if (part === way) { s.loop = true; s.loopStart = sound.from; s.loopEnd = sound.to; if (at > sound.to) at = sound.from + ((at - sound.from) % (sound.to - sound.from)); } s.connect(g).connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (from > lag + 0.06 ? LATE : 0.004)); s.start(t, at); };
  const fade = (part, len) => { if (!part.source) return; const t = ctx.currentTime, g = part.gain.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); } g.linearRampToValueAtTime(0, t + len); part.source.stop(t + len + 0.02); };
  const go = () => { if (over || !sound) return; if (opened) { if (!end.source) { play(end, sound.end, opened); fade(way, sound.fade); if (end.source) end.source.onended = finish; else finish(); } } else if (begun && !way.source) play(way, sound.way, begun); };
  const finish = () => { if (over === "gone") return; over = "gone"; clearTimeout(late); deaf(); out.disconnect(); mine.drop(); if (!--playing) setTimeout(() => { if (!playing) ctx.suspend().catch(() => {}); }, 60); };
  const stop = () => { if (over) return; over = true; fade(way, SOFT); fade(end, SOFT); setTimeout(finish, SOFT * 1000 + 80); }; let through = false;
  mine.made.then((s) => { if (!s) return stop(); sound = s; go(); });
  return {
    shown() { begun ||= performance.now(); go(); }, coming() { if (!begun) return; opened ||= performance.now(); go(); },
    done() { through = true; late = setTimeout(finish, 5000); }, stop() { if (!through) stop(); },
  };
}
