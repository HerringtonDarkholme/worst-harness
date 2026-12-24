// How loud each world is while its demo works, in LUFS. node loud.mjs <address of the demo> <seconds> theme...
import { open } from "../chrome.mjs"; import { writeFileSync } from "node:fs"; import { spawnSync } from "node:child_process";
const [url, secs, ...themes] = process.argv.slice(2), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const patch = `(() => { const c = AudioNode.prototype.connect; window.took = []; window.taking = false; AudioNode.prototype.connect = function (to, ...r) { if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) { const x = this.context, p = x.createScriptProcessor(4096, 2, 2); window.rate = x.sampleRate; p.onaudioprocess = (e) => { if (!taking) return; const a = e.inputBuffer.getChannelData(0), b = e.inputBuffer.numberOfChannels > 1 ? e.inputBuffer.getChannelData(1) : a, o = new Int16Array(8192); for (let i = 0; i < 4096; i++) { o[i * 2] = Math.max(-1, Math.min(1, a[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, b[i])) * 32767; } took.push(o); }; c.call(this, p); c.call(p, to); } return c.call(this, to, ...r); }; })()`;
for (const theme of themes) {
  const page = await open(url.replace("THEME", theme), { width: 900, height: 600, before: (x) => (x.ask ?? x)("Page.addScriptToEvaluateOnNewDocument", { source: patch }) });
  try {
    await wait(4000); for (const type of ["mousePressed", "mouseReleased"]) await page.ask("Input.dispatchMouseEvent", { type, x: 450, y: 180, button: "left", clickCount: 1 });
    await wait(14000); await page.run(() => { window.taking = true; }); await wait(Number(secs) * 1000); await page.run(() => { window.taking = false; });
    const n = await page.run(() => took.length), rate = await page.run(() => window.rate); const out = [];
    for (let i = 0; i < n; i += 40) out.push(Buffer.from(await page.run((i) => { const l = took.slice(i, i + 40), b = new Uint8Array(l.length * 16384); l.forEach((o, k) => b.set(new Uint8Array(o.buffer), k * 16384)); let s = ""; for (let j = 0; j < b.length; j += 8192) s += String.fromCharCode(...b.subarray(j, j + 8192)); return btoa(s); }, i), "base64"));
    const file = `${import.meta.dirname}/loud-${theme}.raw`; writeFileSync(file, Buffer.concat(out));
    const r = spawnSync("ffmpeg", ["-hide_banner", "-f", "s16le", "-ar", String(rate), "-ac", "2", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" }).stderr, last = r.slice(r.lastIndexOf("Summary"));
    console.log(theme.padEnd(9), /I:\s+(-?[\d.]+|-inf) LUFS/.exec(last)?.[1], "LUFS, peak", /Peak:\s+(-?[\d.]+|-inf)/.exec(last)?.[1], "dB,", (n * 4096 / rate).toFixed(0), "s, theme", await page.run(() => location.hash));
  } catch (e) { console.log(theme, "failed", e.message.slice(0, 200)); } finally { await page.close(); }
}
