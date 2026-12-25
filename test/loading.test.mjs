// The loading scenes in src/index.html: every world has one, made of its own pictures, light enough, with the words that help, and nothing that promises progress.
import assert from "node:assert/strict"; import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"; import test from "node:test";
const root = new URL("../", import.meta.url), page = readFileSync(new URL("src/index.html", root), "utf8"), folder = new URL("assets/loading/", root), build = readFileSync(new URL("build.mjs", root), "utf8");
const WORLDS = { cockpit: "l-car", abyss: "l-sub", season: "l-anime", tower: "l-tower", tree: "l-tree", kitchen: "l-kitchen", town: "l-town", pixel: "l-pixel", encore: "l-encore", blocks: "l-blocks" };
const scene = (c) => new RegExp(`<section class="${c}">([\\s\\S]*?)</section>`).exec(page)?.[1], pictures = (html) => [...new Set([...html.matchAll(/%loading\/([\w-]+\.(?:webp|avif))%/g)].map((m) => m[1]))], css = /<style>([\s\S]*?)<\/style>/.exec(page)[1];

test("every world has a scene of pictures, and it is shown for that world only", () => {
  for (const [world, c] of Object.entries(WORLDS)) { const html = scene(c); assert.ok(html, `${world}: no section ${c}`); assert.ok(pictures(html).length >= 2, `${world}: too few pictures`); assert.ok(css.includes(`[data-theme=${world}] .${c}`), `${world}: never shown`); assert.ok(build.includes(`"${c}"`), `${world}: build.mjs does not know ${c}`); }
});
test("the pictures are there, none is left over, and a window loads little", () => {
  const used = pictures(page); for (const f of used) assert.ok(existsSync(new URL(f, folder)), `missing ${f}`); assert.deepEqual(readdirSync(folder).filter((f) => /\.(webp|avif)$/.test(f) && !used.includes(f)), [], "nobody shows these");
  const size = (list) => list.reduce((n, f) => n + statSync(new URL(f, folder)).size, 0) / 1024;
  // Some worlds have a picture for each shape of the window, of which only one is read
  for (const [world, c] of Object.entries(WORLDS)) { const all = pictures(scene(c)), shape = { kitchen: /-(tall|mid|wide)\b/, pixel: /-([abc])\b/, blocks: /-([1-4])\b/ }[world], sets = shape ? [...new Set(all.map((f) => shape.exec(f)?.[1]).filter(Boolean))].map((k) => all.filter((f) => !shape.test(f) || shape.exec(f)[1] === k)) : [all]; for (const list of sets) assert.ok(size(list) <= 260, `${world}: ${Math.round(size(list))} KB (${list.join(", ")})`); }
});
test("the words are pictures, and are there for those who hear the page", () => {
  for (const [world, c] of Object.entries(WORLDS)) { const html = scene(c), alt = [...html.matchAll(/alt="([^"]+)"/g)].map((m) => m[1]); assert.ok(alt.length && alt.every((t) => /\? shows all shortcuts, Option\+N \(Alt\+N\) changes the theme$/.test(t)), `${world}: ${alt.join(" | ")}`); assert.equal(html.replace(/<[^>]*>/g, "").trim(), "", `${world}: a text of its own, so a font that changes`); }
});
test("only whole elements move while the page is busy", () => {
  for (const [, name, body] of css.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) for (const [, rule] of body.matchAll(/\{([^{}]*)\}/g)) for (const p of rule.split(";").map((x) => x.split(":")[0].trim()).filter(Boolean)) assert.ok(["opacity", "transform"].includes(p), `${name} moves ${p}`);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ #loading \* \{ animation: none !important/);
});
test("the coast of Pixel Quest's scene is the first coast that comes", () => { const head = /<script>([\s\S]*?)<\/script>/.exec(page)[1]; assert.match(head, /theme === "pixel"\) globalThis\.pixelSeeds \?\?= \[11\]/); });
test("a public website that holds a world back looks for every picture of its loading scene, by content and by name", () => {
  const site = readFileSync(new URL("website/build.mjs", root), "utf8"), list = /for \(const \[h, own\] of (\[\[[\s\S]*?\]\])\) if \(HELD\.includes\(h\)\)/.exec(site)?.[1], names = /OWN = \{[^\n]*?season: \/((?:\\.|[^/\\])+)\/i/.exec(site)?.[1]; assert.ok(list && names, "website/build.mjs no longer says which pictures belong to a world that is held back");
  const own = Object.fromEntries([...list.matchAll(/\["(\w+)", \/((?:\\.|[^/\\])+)\/\]/g)].map(([, world, re]) => [world, new RegExp(re)]));
  for (const world of ["season", "abyss"]) for (const f of pictures(scene(WORLDS[world]))) assert.match(f, own[world], `${f} would be published although ${world} is held back`);
  for (const f of pictures(scene(WORLDS.season))) assert.match(`c/${f.replace(/\.(?=\w+$)/, "-AB12CD34EF.")}`, new RegExp(names, "i"), `${f} is not known by its name`);
  for (const [world, c] of Object.entries(WORLDS)) if (!own[world]) for (const f of pictures(scene(c))) assert.ok(!Object.values(own).some((re) => re.test(f)), `${f} belongs to ${world}, which is not held back`);
});
test("the Kitchen's signs have their words in the loading scene and in the live world from its first picture on", () => {
  assert.ok(pictures(scene("l-kitchen")).some((f) => /signs/.test(f)), "no signs in the loading scene"); const live = readFileSync(new URL("src/themes/kitchen-top/index.js", root), "utf8"); assert.match(live, /shown: Math\.max\(shown, ready \? 1 : 0\)/, "the live signs would be empty until the first Enter, and the words would vanish");
});
test("before the dark the pieces drop out of the well in Falling Blocks, for the live well begins empty", () => { assert.match(css, /#loading\.leave \.l-stack \{ transform: translate/); assert.match(scene("l-blocks"), /l-well"><b class="l-stack">/); });
test("the arms of the Kitchen come in over the edge when the loading scene is gone, and the climb goes on where the bark of its scene stands", () => {
  const work = readFileSync(new URL("src/themes/kitchen-top/work.js", root), "utf8"), climb = readFileSync(new URL("src/themes/tree/inside/climb.js", root), "utf8"); assert.match(work, /come = globalThis\.document\?\.getElementById\("loading"\) \? 0 : 1/); assert.match(climb, /#loading\.leave \.l-climb/); assert.match(css, /#loading\.leave :is\(\.l-climb, \.l-fly\) \{ animation-play-state: paused/);
});
