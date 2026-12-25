// The memory of the graphics process and of the page over many changes of worlds, in the size of a window: the highest while two worlds are there, and what is left in the quiet after each.
//   node test/perf/mem.mjs <folder> [changes, 20] [worlds, by comma]        macOS only (footprint)
import { execFile } from "node:child_process"; import { launch } from "./browser.mjs"; import { serve } from "./server.mjs"; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [folder, changes = "20", list = "season,tower,tree,kitchen,blocks,cockpit,encore,pixel,abyss,town"] = process.argv.slice(2), { W = 1728, H = 1000, SCALE = 2 } = process.env, worlds = list.split(",");
const h = await serve(folder), b = await launch({ flags: h.flags }), p = await b.page({ width: +W, height: +H, scale: +SCALE }); if (process.env.INIT) await p.ask("Page.addScriptToEvaluateOnNewDocument", { source: process.env.INIT }); await p.go(`${h.url}/?seed=7#${worlds.at(-1)}`); await p.until("!!window.skin?.theme && !document.getElementById('loading')", 60000); await p.run("skin.theme.begin()"); await wait(5000);
const { processInfo } = await b.ask("SystemInfo.getProcessInfo"), gpu = processInfo.find((x) => x.type === "GPU").id, page = processInfo.filter((x) => x.type === "renderer").sort((a, z) => z.cpuTime - a.cpuTime)[0].id;
const size = (pid) => new Promise((r) => execFile("/usr/bin/footprint", ["-f", "bytes", `${pid}`], (e, out) => r(+(/Footprint: (\d+)/.exec(out ?? "")?.[1] ?? 0) / 1e6))), mb = (x) => Math.round(x);
console.log(`start: chip ${mb(await size(gpu))} MB, page ${mb(await size(page))} MB`); let top = 0;
for (let i = 0; i < +changes; i++) {
  const to = worlds[i % worlds.length]; let peak = 0, on = true, n = 0; const watch = (async () => { while (on) { peak = Math.max(peak, await size(gpu)); n++; await wait(30); } })();
  await p.run(`skin.game.theme.next(${JSON.stringify(to === "cockpit" ? "car" : to)})`); await wait(400); await p.until("!skin.changing && !skin.game.theme.busy", 30000); await wait(300); on = false; await watch; await wait(2500); if (i % 5 === 4) { await p.ask("HeapProfiler.collectGarbage"); await wait(300); }
  top = Math.max(top, peak); console.log(`${`${i + 1}`.padStart(3)} ${to.padEnd(8)} highest ${mb(peak)} (${n} looks)  afterwards: chip ${mb(await size(gpu))}  page ${mb(await size(page))}`);
}
console.log(`HIGHEST ${mb(top)} MB`); if (p.errors.length) console.log("errors", p.errors.slice(0, 4)); await b.close(); process.exit(0);
