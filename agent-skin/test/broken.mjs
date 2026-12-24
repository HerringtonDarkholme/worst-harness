// What a page in several files does when some of them are missing, damaged or never come. A real Chrome, the real server, the demo and no agent.
//   node test/broken.mjs                      builds the page first     --page path/index.html   a build that is there     --shots folder   pictures of each case
//   node test/broken.mjs start damaged        only these: start (a file of the theme), script (the first script), cut (half of it), damaged (once), never (in the middle of a change), music and silent (the recorded music of the Tower, all there and all missing), encore and mute (the same in Encore), blocks and still (in Falling Blocks)
import assert from "node:assert/strict"; import { execFileSync } from "node:child_process"; import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { dirname, join, resolve } from "node:path"; import { fileURLToPath } from "node:url";
import { serve } from "../server/web.js"; import { open } from "./chrome.mjs";
const args = process.argv.slice(2), take = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; }, shots = take("--shots"), given = take("--page"), made = given ? null : mkdtempSync(join(tmpdir(), "night-shift-")), root = given ? dirname(resolve(given)) : made;
if (made) execFileSync(process.execPath, ["build.mjs", "--split"], { cwd: fileURLToPath(new URL("..", import.meta.url)), env: { ...process.env, OUT: made }, stdio: "ignore" });
const web = await serve({ root, port: 0, onConnect() {}, onAct() {} }), cookie = (await fetch(web.url)).headers.get("set-cookie").split(";")[0], origin = new URL(web.url).origin, wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** rule(path, how often it was asked for before): "404", "cut", "never" or nothing. */
const page = async (theme, rule) => {
  const seen = new Map(), log = [], b = { rule, log, asked: [] }; b.page = await open(`${origin}/?seed=3#${theme}`, { cookie, width: 900, height: 600, before: async (p) => {
    p.on("Fetch.requestPaused", async ({ requestId, request: { url } }) => {
      const path = new URL(url).pathname.slice(1), n = seen.get(path) ?? 0, does = b.rule(path, n); seen.set(path, n + 1); b.asked.push(path); if (does) log.push(path); if (does === "never") return;
      const data = does === "cut" && readFileSync(join(root, path)), type = path.endsWith(".js") ? "text/javascript" : "application/octet-stream"; (does ? p.ask("Fetch.fulfillRequest", { requestId, responseCode: does === "cut" ? 200 : 404, responseHeaders: [{ name: "content-type", value: type }, { name: "cache-control", value: "private, max-age=31536000, immutable" }], body: data ? data.subarray(0, data.length >> 1).toString("base64") : "" }) : p.ask("Fetch.continueRequest", { requestId })).catch(() => {});
    }); await p.ask("Fetch.enable", { patterns: [{ urlPattern: "*/a/*" }, { urlPattern: "*/c/*" }] });
  } }); b.shot = async (name) => shots && writeFileSync(join(shots, `${name}.png`), Buffer.from((await b.page.ask("Page.captureScreenshot", { format: "png" })).data, "base64"));
  b.sees = () => b.page.run(() => { const f = document.getElementById("fallback"); if (!f) return { text: "", button: false, loading: true, theme: "" }; return { text: f.hidden ? "" : f.querySelector("p").textContent, button: !!f.querySelector("button")?.getClientRects().length, loading: !!document.getElementById("loading"), theme: window.skin?.theme ? document.documentElement.dataset.theme : "" }; }); b.until = async (is, s) => { let v; for (const end = Date.now() + s * 1000; Date.now() < end; await wait(100)) { v = await b.sees(); if (is(v)) break; } return v; }; return b;
};
const again = async (b) => { b.rule = () => null; await b.page.run(() => document.querySelector("#fallback button").click()); await wait(500); assert.ok((await b.until((v) => v.theme && !v.loading, 30)).theme, "Load again brings the theme"); };
const music = (b) => b.asked.filter((p) => /\.ogg$/.test(p)), key = (b, type, key, code) => b.page.ask("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: code, ...(type === "keyDown" && { text: "\r" }) });
const tower = async (rule, name = "tower") => {
  const b = await page(name, rule); assert.equal((await b.until((x) => x.theme && !x.loading, 40)).theme, name); await wait(2500); assert.deepEqual(music(b), [], "no music before the sound is on");
  await key(b, "keyDown", "Enter", 13); await key(b, "keyUp", "Enter", 13); for (const t = Date.now(); Date.now() - t < 40_000 && !music(b).length; ) await wait(200); return b;
};
const cases = {
  async start() { const b = await page("abyss", (p) => /^a\/shell/.test(p) && "404"), v = await b.until((x) => x.text, 25); await b.shot("start"); assert.match(v.text, /shell\.glb could not be read \(404\)/); assert.ok(v.button && !v.loading); await again(b); return b; },
  async script() { const b = await page("pixel", (p) => /^c\/main/.test(p) && "404"), v = await b.until((x) => x.text, 10); await b.shot("script"); assert.match(v.text, /main\.js could not be read/); assert.ok(v.button && !v.loading); await again(b); return b; },
  async cut() { const b = await page("pixel", (p) => /^c\/main/.test(p) && "cut"), v = await b.until((x) => x.text, 10); assert.match(v.text, /main\.js is damaged/); assert.ok(v.button && !v.loading); return b; },
  async damaged() { const b = await page("abyss", (p, n) => /^a\/(shell|ocean-rock)|^c\/abyss/.test(p) && n < 1 && "cut"), v = await b.until((x) => x.text || (x.theme && !x.loading), 40); assert.equal(v.text, ""); assert.equal(v.theme, "abyss"); assert.ok(b.log.length > 1, `damaged: ${b.log}`); assert.deepEqual(b.page.errors, []); return b; },
  async never() {
    const b = await page("cockpit", () => null); await b.until((x) => x.theme && !x.loading, 30); await wait(1500); b.rule = (p, n) => n > 0 && "never"; await b.page.run(() => { window.said = []; const e = console.error; console.error = (...a) => { said.push(String(a[0]?.message ?? a[0])); e(...a); }; skin.game.harness.act("theme", { name: "tree" }); }); await wait(1500); const t = Date.now(); let v; for (; Date.now() - t < 45_000; await wait(200)) { v = await b.page.run(() => ({ theme: document.documentElement.dataset.theme, changing: skin.changing })); if (!v.changing) break; }
    await wait(500); await b.shot("never"); assert.ok(b.log.length, "something never came"); assert.deepEqual(v, { theme: "cockpit", changing: false }); assert.ok(Date.now() - t < 32_000); assert.match((await b.page.run(() => said)).join(), /tree was not ready after 20 seconds/); return b;
  },
  // Recorded music is large: nothing of it before the first picture, nor before the sound is on, and nothing any more when its theme is gone.
  async music(name = "tower") {
    const b = await tower(() => null, name), some = music(b).length; assert.ok(some > 0, "it is read when the sound is on"); await wait(6000); assert.equal((await b.sees()).theme, name);
    await b.page.run(() => { skin.game.harness.act("theme", { name: "pixel" }); }); await wait(1000); let v; for (const t = Date.now(); Date.now() - t < 30_000; await wait(200)) if (!(v = await b.page.run(() => skin.changing))) break; assert.equal((await b.sees()).theme, "pixel"); const gone = music(b).length; await wait(6000); assert.equal(music(b).length, gone, "no more of it after the change"); assert.equal(new Set(music(b)).size, music(b).length, "each file once"); assert.deepEqual(b.page.errors, []); return b;
  },
  async silent(name = "tower") {
    const b = await tower((p) => /\.ogg$/.test(p) && "404", name); await wait(15_000); assert.ok(music(b).length > 0); assert.ok(music(b).length < 90, `asked ${music(b).length} times`); const frames = await b.page.run(async () => { let n = 0; const draw = skin.theme.render; skin.theme.render = (...a) => { n++; return draw(...a); }; await new Promise((r) => setTimeout(r, 1500)); skin.theme.render = draw; return n; }); assert.ok(frames > 10, `${frames} pictures`); assert.deepEqual(b.page.errors, []); assert.equal((await b.sees()).text, ""); return b;
  },
  encore: () => cases.music("encore"), mute: () => cases.silent("encore"),
  blocks: () => cases.music("blocks"), still: () => cases.silent("blocks"),
};
let bad = 0; try { for (const name of args.length ? args : Object.keys(cases)) { const t = Date.now(); let b; try { b = await cases[name](); console.log(`${name}: fine (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (error) { bad++; console.log(`${name}: ${error.message}`); } await b?.page.close(); } }
finally { web.close(); if (made) rmSync(made, { recursive: true, force: true }); } process.exit(bad ? 1 : 0);
