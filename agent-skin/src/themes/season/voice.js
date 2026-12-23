// Her spoken lines (concepts/season/voice-lines.md). The recordings are the user's own and Japanese: assets/season/voice/<name>-ja.mp3 or .wav. The words
// are shown in English, or not at all. A line without a recording is only written. /voice on, off, low, full; /subtitles on, off.
import { SOUNDS, during, timeline } from "./lips.js";
import files from "recordings:season/voice"; // { "start-1-ja": "data:audio/..." }, made by build.mjs from what is there

// What she says when she is touched, by the reaction she shows (tap.js). Only recordings: without one she just looks.
export const TAPS = { head: "tap-hair", cheek: "tap-cheek", her: "tap-yes", flower: "tap-yes", glasses: "tap-yes", busy: "tap-work", choose: "tap-wait", glad: "tap-done", night: "tap-night", wake: "tap-wake", many: "tap-many" };
export const LINES = {
  "start-1": "Good morning! The shop is open.", "start-2": "There you are. What are we fixing today?", "start-3": "Welcome back. I kept your seat warm.",
  "done-1": "Got you, little one!", "done-2": "All done. Come and see!", "done-3": "That's that. Tea?",
  "fail-1": "Mm... that did not go as planned.", "fail-2": "Don't look at me like that. One more try!", "fail-3": "It's only rain. We'll find it.",
  "rest-1": "Just resting my eyes... I wrote down the important parts.", "rest-2": "What a long day. To be continued...", "wake-1": "Mm... good morning. Where were we?",
  "goal-1": "It's a promise, then. See you at the festival!", "finale-1": "We did it. We really did it!", "finale-2": "Take my hand. Let's watch together.",
  "ask-1": "May I?", "ask-2": "Your call. I'll wait.", "pick-1": "Which one do you like?",
  "tap-hair-1": "Hehe, that tickles.", "tap-hair-2": "A pat for me? Thank you.", "tap-cheek-1": "Eek! You surprised me.", "tap-cheek-2": "Oh, don't look at me like that.",
  "tap-yes-1": "Yes? What is it?", "tap-work-1": "Shh. I'm concentrating.", "tap-wait-1": "I'm waiting for your answer.", "tap-many-1": "Mmph. That's too much poking!", "tap-many-2": "Hehe, what am I to do with you.",
  "tap-done-1": "We did it!", "tap-night-1": "Yawn. You're still up?", "tap-wake-1": "Mm, oh, welcome back.",
};
const KEY = "season one: her voice", STEP = 1 / 60, WAIT = { ask: 25, pick: 25 }; // seconds in which a question does not speak again: many permissions in a row must not tire
/** How far the mouth is open at every sixtieth of a second: the loudness of the recording, against its own loudest part. */
const curve = (buffer) => { const d = buffer.getChannelData(0), n = Math.round(buffer.sampleRate * STEP), out = new Float32Array(Math.ceil(d.length / n)); let top = 1e-4; for (let i = 0; i < out.length; i++) { let sum = 0, c = 0; for (let j = i * n; j < Math.min(d.length, (i + 1) * n); j += 3) { sum += d[j] * d[j]; c++; } out[i] = Math.sqrt(sum / Math.max(1, c)); top = Math.max(top, out[i]); } return out.map((v) => Math.min(1, Math.max(0, (v / top - 0.09) * 1.9))); };
export function createVoice({ sound }) {
  const set = { on: true, sub: true, volume: 0.9 }; try { Object.assign(set, JSON.parse(localStorage.getItem(KEY) ?? "{}")); set.sub = set.sub !== false && set.sub !== "off"; } catch { /* a private window forgets */ }
  const ready = new Map(), last = {}, said = {}; let left = 0, text = "", node = null, turn = 0, latest = "", now = 0, closed = false, heard = false;
  // Reading and decoding happen off the main path; one recording is asked for once.
  const load = (file, kit) => { if (!ready.has(file)) ready.set(file, fetch(files[file]).then((r) => r.arrayBuffer()).then((b) => kit.ctx.decodeAudioData(b)).then((buffer) => { const loud = curve(buffer); return { buffer, loud, lips: timeline(loud, SOUNDS[file.replace(/-ja$/, "")]) }; })); return ready.get(file); };
  const stop = () => { turn++; left = 0; text = ""; if (!node) return; const { s, g, kit } = node, t = kit.ctx.currentTime; g.gain.setTargetAtTime(0, t, 0.02); s.stop(t + 0.12); node = null; kit.mem.duckEnd = 0; kit.duck(0, 0.01); }; // the music comes back at once
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch { /* same */ } };
  const voice = {
    set, get text() { return text; }, get speaking() { return !!node; }, /** A line that is only written: the mouth then moves by itself. */ get silent() { return !!text && !heard; }, get line() { return latest; }, /** Something is said or about to be. */ get busy() { return !!node || left > 0; }, /** It is only an answer to a touch: nothing waits for it. */ get light() { return latest.startsWith("tap-"); }, stop,
    /** Her mouth while a recording plays: see lips.js. */ shape(still) { return node ? during(node.lips, node.kit.ctx.currentTime - node.from, still) : null; },
    /** 0 to 1 while a recording plays, null when none does. */
    get level() { return node ? node.loud[Math.floor((node.kit.ctx.currentTime - node.from) / STEP)] ?? 0 : null; },
    /** Decodes the recordings one after another, with pauses, so that none has to wait when its moment comes. */
    async prepare() { for (const n of Object.keys(LINES)) { const file = `${n}-ja`; if (closed || !sound.kit) return; if (files[file] && !ready.has(file)) { await load(file, sound.kit).catch(() => {}); await new Promise((r) => setTimeout(r, 50)); } } },
    /** One of the lines that start with `kind`, never the one that was said last. A new line takes the place of one that is still going on. */
    async say(kind, { only } = {}) {
      if (WAIT[kind] && now - (said[kind] ?? -1e9) < WAIT[kind]) return; const list = Object.keys(LINES).filter((n) => n.startsWith(`${kind}-`) && (!only || only.includes(n)) && n !== latest), other = list.filter((n) => n !== last[kind]), pick = other.length ? other : list, line = pick[Math.floor(Math.random() * pick.length)]; if (!line) return;
      stop(); heard = false; last[kind] = latest = line; said[kind] = now; const mine = turn; text = set.sub ? LINES[line] : ""; left = 1.6 + LINES[line].length * 0.055; const file = `${line}-ja`, kit = sound.on && sound.kit; if (!set.on || !files[file] || !kit) return;
      try {
        const { buffer, loud, lips } = await load(file, kit); if (mine !== turn || closed) return; const s = kit.ctx.createBufferSource(), g = kit.ctx.createGain(); g.gain.value = set.volume; s.buffer = buffer; s.connect(g).connect(kit.master); s.start(); node = { s, g, kit, loud, lips, from: kit.ctx.currentTime + Math.min(0.3, kit.ctx.outputLatency || kit.ctx.baseLatency || 0) }; /* when it is heard */ heard = true; left = Math.max(left, buffer.duration + 0.4); kit.duck(/feast|cheer/.test(kit.mem.mood) ? 0.78 : 0.65, buffer.duration); s.onended = () => { g.disconnect(); if (node?.s === s) node = null; };
      } catch (error) { ready.delete(file); console.warn(`voice ${file} cannot be played: ${error.message}`); }
    },
    /** She is touched: a recorded line for this reaction, never over another line and never the one before again. True when she says something. */
    tap(kind, only) { const start = TAPS[kind]; if (!start || !set.on || !sound.on || !sound.kit || voice.busy) return false; const fits = Object.keys(LINES).filter((n) => n.startsWith(`${start}-`) && files[`${n}-ja`] && n !== latest && (!only || n === only)); if (!fits.length) return false; voice.say(start, { only: fits }); return true; },
    update(dt) { now += dt; if (left > 0 && (left -= dt) <= 0) text = ""; },
    dispose() { closed = true; stop(); },
    /** Words after /voice and /subtitles. Returns what to tell the person. */
    command(word) { if (word === "on" || word === "off") set.on = word === "on"; else if (word === "low" || word === "full") set.volume = word === "low" ? 0.45 : 0.9; else set.on = !set.on; if (!set.on && node) stop(); save(); return `Voice ${set.on ? "on" : "off"}, ${set.volume < 0.6 ? "low" : "full"}${Object.keys(files).length ? "" : ". No recordings yet, so the lines are only written"}. Subtitles ${set.sub ? "on" : "off"}. (/voice on, off, low, full; /subtitles on, off)`; },
    subtitles(word) { set.sub = word ? word === "on" : !set.sub; if (!set.sub) text = ""; save(); return `Subtitles ${set.sub ? "on" : "off"}.`; },
  };
  return voice;
}
