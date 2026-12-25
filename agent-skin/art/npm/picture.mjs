// The picture of the npm page: the same short moment in nine places.   node art/npm/picture.mjs <folder with index.html of build.mjs --split> [other place for picture.jpg]
// It needs Chrome, and ImageMagick (montage) to put them together.
import { execFileSync } from "node:child_process"; import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, resolve } from "node:path"; import { fileURLToPath } from "node:url"; import { open } from "../../test/chrome.mjs"; import { serve } from "../../server/web.js";
const [page, to = fileURLToPath(new URL("./picture.jpg", import.meta.url))] = process.argv.slice(2), NINE = ["cockpit", "abyss", "tower", "tree", "kitchen", "town", "pixel", "season", "blocks"], dir = mkdtempSync(join(tmpdir(), "picture-")), since = Date.now();
const web = await serve({ root: resolve(page), port: 0, onConnect() {}, onAct() {} }), origin = new URL(web.url).origin, cookie = (await fetch(web.url)).headers.get("set-cookie").split(";")[0];
try {
  for (const name of NINE) {
    const p = await open(`${origin}/?seed=3#${name === "cockpit" ? "" : name}`, { width: 1280, height: 800, cookie });
    try {
      await p.run(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 400 && !(window.skin?.theme && !document.getElementById("loading")); i++) await wait(100); skin.game.act = () => {}; (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })); await wait(3500); skin.paused = true;
        const go = async (s) => { for (let t = 0; t < s; t += 0.5) { skin.advance(0.5, 1 / 30); skin.render(); await wait(20); } }, tell = (e) => skin.game.send(e), tool = async (id, name, detail, end = {}) => { tell({ type: "tool", id, name, detail }); await go(1); tell({ type: "tool.end", id, name, detail, ...end }); await go(0.5); };
        for (const e of [{ type: "reset" }, { type: "connection", state: "live" }, { type: "session", folder: "/work/shop", branch: "fix/timer", started: Date.now() }, { type: "loadout", model: "Opus", modelId: "claude-opus-5-6", effort: "high", mode: "Manual" }, { type: "usage", health: 0.62, mana: 0.8, week: 0.9, tokens: 76000, window: 200000 }]) tell(e); await go(8);
        tell({ type: "prompt", text: "Why does the retry fail?" }); await go(1); await tool("1", "Read", "retry.ts"); await tool("2", "Grep", "setTimeout"); tell({ type: "tool", id: "3", name: "Edit", detail: "retry.ts" }); await go(0.5); tell({ type: "diff", id: "3", name: "Edit", detail: "retry.ts", file: "retry.ts", lines: ["- clear(timer)", "+ clear(own)"], added: 9, removed: 3 }); await go(1); await tool("4", "Bash", "npm test", { note: "214 passed" });
        tell({ type: "text", id: "a", final: true, text: "The timer is shared by all tries, so the second one stops the first. Each try has its own timer now, and all tests pass." }); await go(7);
      });
      writeFileSync(join(dir, `${name}.png`), Buffer.from((await p.ask("Page.captureScreenshot", { format: "png" })).data, "base64")); console.log(name, p.errors.join(" / ").slice(0, 200) || "ok");
    } finally { await p.close(); }
  }
  try { execFileSync("montage", [...NINE.map((n) => join(dir, `${n}.png`)), "-resize", "640x", "-tile", "3x3", "-geometry", "+6+6", "-background", "#0d0f12", "-quality", "88", resolve(to)], { stdio: "ignore" }); } catch (error) { if (!existsSync(to) || statSync(to).mtimeMs < since) throw error; } // it complains about a font that is not needed here, and writes the picture all the same
} finally { rmSync(dir, { recursive: true, force: true }); web.close(); }
process.exit(0);
