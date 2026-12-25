// Every world of an installed package in Chrome, each started by the launcher with --demo: does it come up, does it draw, does any part of it fail? Then from each world to the next in one page.   node test/release-worlds.mjs <path of the program> [pictures into this folder]
// release-package.mjs calls it. SKIN_TRY: { cwd, env, box } for the program that is started.
import { spawn } from "node:child_process"; import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { open } from "./chrome.mjs";
const [bin, shots] = process.argv.slice(2), { cwd, env, box = [] } = JSON.parse(process.env.SKIN_TRY ?? "{}"), about = JSON.parse(readFileSync(join(dirname(realpathSync(bin)), "../package.json"), "utf8")), wait = (ms) => new Promise((r) => setTimeout(r, ms)); let bad = 0;
for (const world of about.worlds) {
  const l = [...box, process.execPath, bin, "--demo", "--no-open", "--theme", world], c = spawn(l[0], l.slice(1), { cwd, env, detached: true, stdio: ["ignore", "pipe", "pipe"] }); let out = "", page = null; for (const s of [c.stdout, c.stderr]) s.on("data", (d) => { out += d; }); const kill = () => { try { process.kill(-c.pid, "SIGINT"); } catch { /* gone */ } }; process.once("exit", kill);
  try {
    for (let i = 0; i < 100 && !/http:\S+/.test(out); i++) await wait(50); page = await open(/http:\S+/.exec(out)[0], { width: 1280, height: 800 }); page.limit = 60;
    const r = await page.run(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 450 && !(window.skin?.theme && !document.getElementById("loading")); i++) await wait(100); const ready = Math.round(performance.now()); if (!window.skin?.theme) return { ready, wrong: "it did not begin" };
      const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = 64; c.height = 40; (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })); await wait(4000);
      skin.render(); g.drawImage(document.querySelector("#game canvas"), 0, 0, 64, 40); const d = g.getImageData(0, 0, 64, 40).data, seen = new Set(); for (let i = 0; i < d.length; i += 4) seen.add(`${d[i] >> 4} ${d[i + 1] >> 4} ${d[i + 2] >> 4}`); return { ready, colors: seen.size, faults: [...(skin.guard?.faults ?? [])].map(([k]) => k), names: skin.game.theme?.list().map((t) => t.word).sort().join() };
    });
    if (shots) { mkdirSync(shots, { recursive: true }); writeFileSync(join(shots, `${world}.jpg`), Buffer.from((await page.ask("Page.captureScreenshot", { format: "jpeg", quality: 85 })).data, "base64")); }
    const wrong = [r.wrong, r.colors < 12 && `only ${r.colors} colours`, ...(r.faults ?? []), ...page.errors, r.names && r.names !== [...about.worlds].sort().join() && `/themes has ${r.names}`].filter(Boolean); if (wrong.length) bad++; console.log(`${wrong.length ? "WRONG " : "ok    "} ${world.padEnd(8)} in Chrome, there after ${r.ready} ms${wrong.length ? `\n         ${wrong.join("\n         ").slice(0, 900)}` : ""}`);
  } catch (error) { bad++; console.log(`WRONG  ${world}: ${error.message.slice(0, 300)} ${out.slice(-200)}`); } finally { await page?.close(); kill(); await wait(150); }
}
// ---- the change of theme: from the first world through all the others and back, in one page
if (about.worlds.length > 1) {
  const l = [...box, process.execPath, bin, "--demo", "--no-open", "--theme", about.worlds[0]], c = spawn(l[0], l.slice(1), { cwd, env, detached: true, stdio: ["ignore", "pipe", "pipe"] }); let out = "", page = null; c.stdout.on("data", (d) => { out += d; }); const kill = () => { try { process.kill(-c.pid, "SIGINT"); } catch { /* gone */ } }; process.once("exit", kill);
  try {
    for (let i = 0; i < 100 && !/http:\S+/.test(out); i++) await wait(50); page = await open(/http:\S+/.exec(out)[0], { width: 1280, height: 800 }); page.limit = 200;
    const r = await page.run(async (way) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)), at = () => skin.game.theme.list().find((t) => t.now).word, wrong = [], times = []; for (let i = 0; i < 450 && !(window.skin?.theme && !document.getElementById("loading")); i++) await wait(100); await wait(1500);
      for (const word of way) { const since = performance.now(), old = skin.theme, says = skin.game.theme.next(word); for (let i = 0; i < 300 && (at() !== word || skin.theme === old || skin.changing); i++) await wait(50); if (at() !== word || skin.theme === old) { wrong.push(`${word} did not come${says ? `: ${says}` : ""}`); break; } times.push(`${word} ${((performance.now() - since) / 1000).toFixed(1)}`); await wait(1200); }
      for (const [k] of skin.guard?.faults ?? []) wrong.push(k); return { wrong, times };
    }, [...about.worlds.slice(1), about.worlds[0]]);
    const wrong = [...r.wrong, ...page.errors]; if (wrong.length) bad++; console.log(`${wrong.length ? "WRONG " : "ok    "} from each world to the next, seconds: ${r.times.join(", ")}${wrong.length ? `\n         ${wrong.join("\n         ").slice(0, 900)}` : ""}`);
  } catch (error) { bad++; console.log(`WRONG  the change of theme: ${error.message.slice(0, 300)}`); } finally { await page?.close(); kill(); await wait(150); }
}
process.exit(bad ? 1 : 0);
