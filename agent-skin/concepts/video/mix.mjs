// Puts the places together: their pictures one after the other, their sounds over each other at every change, the film's own sounds on top.
//   node mix.mjs [--to rough-cut.mp4] [--rate 16M]     Environment: WORK, as for record.mjs. Every place and "notes" must have been rendered.
import { execFileSync, spawnSync } from "node:child_process"; import { existsSync, writeFileSync } from "node:fs"; import { dirname, resolve } from "node:path"; import { fileURLToPath } from "node:url"; import { tmpdir } from "node:os";
import { ALL, END, FPS, HOLD, ROLL, SCENES, SLOT, WIND, windOf } from "./film.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)), { WORK = resolve(tmpdir(), "agent-skin-film") } = process.env, args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, out = resolve(HERE, opt("to", "rough-cut.mp4"));
const run = (list, more) => execFileSync("nice", ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", ...list], { maxBuffer: 1 << 28, ...more }), RATE = 48000, seconds = END.to + .2, missing = ALL.filter((s) => !existsSync(`${WORK}/${s.name}.mp4`)); if (missing.length) { console.error("not rendered:", missing.map((s) => s.name).join(" ")); process.exit(1); }
const wav = (name) => { const b = run(["-i", `${WORK}/${name}.wav`, "-f", "f32le", "-ac", "2", "-ar", String(RATE), "-"]); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return Math.sin(k * Math.PI / 2); };
/** Loudness as the ear takes it. */
const lufs = (file, from = 0, to = 999) => { const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(from), "-t", String(to - from), "-i", file, "-af", "ebur128=framelog=quiet:peak=true", "-f", "null", "-"], { encoding: "utf8" }).stderr, n = (k) => +(r.match(new RegExp(`${k}:\\s+(-?[\\d.]+|-inf)`)) ?? [])[1]; return { I: n("I"), peak: n("Peak"), range: n("LRA") }; };
const all = new Float32Array(Math.ceil(seconds * RATE) * 2), add = (a, at, gain) => { const s = Math.round(at * RATE); for (let i = 0; i < a.length / 2; i++) { const k = s + i; if (k < 0 || k >= all.length / 2) continue; const g = gain(i / RATE); all[2 * k] += a[2 * i] * g; all[2 * k + 1] += a[2 * i + 1] * g; } };
const LEVEL = -21, places = [...SCENES, END], fall = 1.5; // each place is brought to the same loudness; it comes in while its world is let through and goes out under the next one
for (const s of places) {
  const quiet = s.name === "terminal", m = lufs(`${WORK}/${s.name}.wav`, s.name === "terminal" ? 0 : HOLD, s.long), db = quiet ? 6 : Math.max(-9, Math.min(20, LEVEL - m.I)), k = 10 ** (db / 20), first = s === SCENES[0], end = s === END;
  add(wav(s.name), s.from, (t) => k * (first ? 1 : smooth((t - (end ? 0 : HOLD - .35)) / .8)) * (end ? smooth((s.long + .15 - t) / 1.2) : smooth((s.long + fall - t) / fall)) * (end ? .75 : 1)); console.log(s.name.padEnd(9), "own loudness", m.I, "moved by", db.toFixed(1), "dB");
}
const own = wav("notes"), cut = (from, long) => own.subarray(Math.round(from * RATE) * 2, Math.round((from + long) * RATE) * 2);
for (const s of SCENES.slice(1)) { const i = windOf(s); if (i < 0) throw new Error(`no sound for the change into ${s.name}`); add(cut(i * SLOT, 2.6), s.from + .05, (t) => 1.5 * smooth((2.6 - t) / .5)); }
add(cut(WIND.length * SLOT, 8), ROLL[0].from, () => 1.5);
writeFileSync(`${WORK}/all.f32`, Buffer.from(all.buffer)); writeFileSync(`${WORK}/list.txt`, ALL.map((s) => `file '${s.name}.mp4'`).join("\n"));
const raw = ["-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", `${WORK}/all.f32`]; run([...raw, "-c:a", "pcm_f32le", `${WORK}/all.wav`]); const m = lufs(`${WORK}/all.wav`), gain = -16 - m.I;
run([...raw, "-af", `volume=${gain.toFixed(2)}dB,alimiter=limit=0.8:attack=2:release=60:level=false`, "-c:a", "pcm_s24le", `${WORK}/mix.wav`]);
run(["-f", "concat", "-safe", "0", "-i", `${WORK}/list.txt`, "-i", `${WORK}/mix.wav`, "-map", "0:v", "-map", "1:a", "-threads", "4", "-c:v", "libx264", "-preset", "slow", "-crf", opt("crf", "19"), "-pix_fmt", "yuv420p", "-r", String(FPS), "-c:a", "aac", "-b:a", "256k", "-t", String(END.to), "-movflags", "+faststart", "-map_metadata", "-1", out]);
console.log("all", m, "raised by", gain.toFixed(1), "dB, now", lufs(out)); console.log(out);
