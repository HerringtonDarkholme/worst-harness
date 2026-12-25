import { createRequire } from "node:module"; const puppeteer = (await import(createRequire("/private/tmp/claude-501/s/856395707829/scratchpad/shot/x.mjs").resolve("puppeteer-core"))).default;
setTimeout(() => process.exit(3), 85000);
const D = "/private/tmp/claude-501/s/856395707829/scratchpad/cyberpunk/"; const [page, out, query = ""] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--mute-audio", "--allow-file-access-from-files", "--disable-gpu"] });
try { const p = await b.newPage(); p.on("pageerror", (e) => console.log("ERROR", e.message)); await p.setViewport({ width: 1728, height: 1117, deviceScaleFactor: 2 }); await p.goto(`file://${D}${page}.html${query}`); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
await p.screenshot({ path: `${D}out/${out}.png` });
await (await import("node:fs/promises")).writeFile(`${D}out/${out}.json`, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll("[data-m]")].map((e) => { const r = e.getBoundingClientRect(); return [e.dataset.m || e.textContent.slice(0, 40), r.left * 2, r.top * 2, r.right * 2, r.bottom * 2]; })))); console.log("ok"); } catch (e) { console.log("FAILED", e.message); }
await b.close(); process.exit(0);
