// node build.mjs            everything in one standalone file, dist/index.html, which also opens from the disk
// node build.mjs --split    a small dist/index.html, with the code (c/) and the files (a/) of each theme beside it, read only when the theme is chosen. It needs a server.
//                           Their names carry a hash of what is in them, so they may be kept for ever. What belongs to which theme stands in the page (src/engine/files.js).
import { context, build } from "esbuild";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { packed } from "./src/engine/models.mjs";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, extname, relative, resolve } from "node:path";

const out_dir = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : process.env.OUT ?? "dist"; // set OUT, or say --out page, to build somewhere else without touching dist
const split = process.argv.includes("--split");

// ---- a world can be left out
// "worlds" in package.json names those that belong to the program. Take one out there, and nothing of it is in the page, the launcher, /themes, the change by chance or the README. The film
// (--film) plays in Falling Blocks, so it goes with it. What a world lends to others (the shapes and sounds that they share) stays.
const PLACES = { car: ["cockpit", "l-car", "Night Shift", "car"], abyss: ["abyss", "l-sub", "Abyss"], season: ["season", "l-anime", "Season One"], tower: ["tower", "l-tower", "The Tower"], tree: ["tree", "l-tree", "The Tree"], kitchen: ["kitchen", "l-kitchen", "The Kitchen", "kitchen", "kitchen-top"], town: ["town", "l-town", "Tiny Town"], pixel: ["pixel", "l-pixel", "Pixel Quest"], encore: ["encore", "l-encore", "Encore"], blocks: ["blocks", "l-blocks", "Falling Blocks"] }; // word for --theme: its name in src/main.js, its loading scene, its title, its file in engine/crossing/, its folder in themes/
const worlds = JSON.parse(await readFile("package.json", "utf8")).worlds ?? Object.keys(PLACES), gone = Object.keys(PLACES).filter((w) => !worlds.includes(w)), odd = worlds.filter((w) => !PLACES[w]);
if (odd.length || !worlds.length) throw new Error(odd.length ? `"worlds" in package.json names ${odd.join(", ")}, which is none of ${Object.keys(PLACES).join(", ")}.` : `"worlds" in package.json names none.`);
const source = async () => {
  let html = await readFile("src/index.html", "utf8");
  const cut = (what, by) => { const was = html; html = html.replace(what, by); if (html === was) throw new Error(`src/index.html has changed: ${what} was not found, so a world could not be left out.`); };
  for (const [name, scene] of gone.map((w) => PLACES[w])) { cut(new RegExp(`[ \\t]*<section class="${scene}">[^]*?</section>\\n?`), ""); if (name !== "cockpit") { cut(new RegExp(`( if|if) \\(theme === "${name}"\\) document\\.title = "[^"]*";`), ""); cut(new RegExp(`"${name}", `), ""); } }
  if (gone.includes("car")) { const [name, , title] = PLACES[worlds[0]]; cut('data-theme="cockpit"', `data-theme="${name}"`); cut(/<title>[^<]*<\/title>/, `<title>${title}: worst-harness</title>`); } // what comes when the address names none
  return split ? html.replace(', "rpg"]', "]") : html; // the first try of all, a game and not finished: only in the single page
};
const without = {
  name: "without",
  setup(b) {
    const places = gone.map((w) => PLACES[w]), themes = [...places.map(([name, , , , folder]) => folder ?? name), ...(split ? ["rpg"] : [])], ways = places.map(([name, , , way]) => way ?? name);
    b.onLoad({ filter: /[\\/]src[\\/]next\.js$/ }, async (a) => { // the list of /themes
      let contents = await readFile(a.path, "utf8"); for (const [name] of places) { const was = contents; contents = contents.replace(new RegExp(`^  ${name}: \\{ word: .*\\n`, "m"), ""); if (contents === was) throw new Error(`src/next.js has changed: the line of ${name} was not found, so it could not be left out.`); } return { contents, loader: "js" };
    });
    b.onResolve({ filter: /^\.\/themes\/[\w-]+\/index\.js$/ }, (a) => (themes.includes(a.path.split("/")[2]) ? { path: a.path, namespace: "gone" } : undefined));
    b.onResolve({ filter: /^\.\/[\w-]+\.js$/ }, (a) => (/engine[\\/]crossing[\\/]variants\.js$/.test(a.importer) && ways.includes(a.path.slice(2, -3)) ? { path: a.path, namespace: "gone" } : undefined));
    b.onLoad({ filter: /.*/, namespace: "gone" }, () => ({ contents: "module.exports = {};", loader: "js" }));
  },
};

const inline = {
  name: "inline-html",
  setup(b) {
    b.onEnd(async (result) => {
      if (result.errors.length) return;
      const out = (ext) => result.outputFiles.find((f) => f.path.endsWith(ext)).text;
      const html = await source();
      const js = out(".js").replaceAll("</script", "<\\/script");
      await mkdir(out_dir, { recursive: true });
      // Replacement functions, so "$&" in the bundle is not treated as a pattern.
      // Pictures of the loading scenes are part of the page's head, so that they show before anything else is read.
      const pictures = new Map(await Promise.all([...html.matchAll(/%(loading\/[\w-]+\.(webp|avif))%/g)].map(async ([mark, file, kind]) => [mark, `data:image/${kind};base64,${await readFile(`assets/${file}`, "base64").catch(() => { console.warn(`missing assets/${file}`); return ""; })}`])));
      const page = html.replace(/%loading\/[\w-]+\.(webp|avif)%/g, (mark) => pictures.get(mark));
      await cp("assets/fonts", `${out_dir}/fonts`, { recursive: true }); // large faces for other scripts, read by the page when they are needed
      await writeFile(`${out_dir}/index.html`, page.replace("/*CSS*/", () => out(".css")).replace("/*JS*/", () => js));
      console.log(`built ${out_dir}/index.html`);
    });
  },
};

// `import files from "recordings:season/voice"` gives every sound file of assets/season/voice by name, and nothing when the folder is empty.
// Each value is an address for fetch: `await (await fetch(files["start-1-ja"])).arrayBuffer()`. With --split it is only read then; in the single page it is a data address, which works from the disk too.
// Recorded music is large: in the single page the files of a folder called music ("recordings:tower/music") lie beside it in music/<theme>/ and are read one by one when they are needed.
const SOUNDS = { ".wav": "audio/wav", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".opus": "audio/ogg", ".m4a": "audio/mp4" };
const recordings = {
  name: "recordings",
  setup(b) {
    b.onResolve({ filter: /^recordings:/ }, (a) => ({ path: a.path.slice(11), namespace: "recordings" }));
    b.onLoad({ filter: /.*/, namespace: "recordings" }, async (a) => {
      const dir = resolve("assets", a.path), files = (await readdir(dir).catch(() => [])).filter((f) => SOUNDS[extname(f).toLowerCase()]).sort(), music = !split && /^([\w-]+)\/music$/.exec(a.path)?.[1];
      if (music && files.length) await cp(dir, `${out_dir}/music/${music}`, { recursive: true });
      const list = await Promise.all(files.map(async (f) => [f.replace(/\.\w+$/, ""), split ? await beside(resolve(dir, f)) : music ? `music/${music}/${f}` : `data:${SOUNDS[extname(f).toLowerCase()]};base64,${await readFile(resolve(dir, f), "base64")}`]));
      return { contents: JSON.stringify(Object.fromEntries(list)), loader: "json", watchDirs: [dir] };
    });
  },
};

// The photographs of a theme named here do not go into the page but into pictures/<theme>.js beside it, which is read only when that theme comes on (src/main.js).
const APART = ["tree", "encore"], apart = {
  name: "apart",
  setup(b) {
    let found; b.onStart(() => { found = Object.fromEntries(APART.map((n) => [n, {}])); });
    b.onLoad({ filter: /[\\/]themes[\\/][^\\/]+[\\/].*\.(webp|avif)$/ }, async (a) => {
      const [, theme, file] = /[\\/]themes[\\/]([^\\/]+)[\\/](.*)$/.exec(a.path); if (!APART.includes(theme)) return;
      found[theme][file] = `data:image/${extname(a.path).slice(1)};base64,${await readFile(a.path, "base64")}`; return { contents: `export default globalThis.skinPictures.${theme}[${JSON.stringify(file)}];`, loader: "js", watchFiles: [a.path] };
    });
    b.onEnd(async (result) => { if (result.errors.length) return; await mkdir(`${out_dir}/pictures`, { recursive: true }); for (const n of APART) await writeFile(`${out_dir}/pictures/${n}.js`, `(globalThis.skinPictures ??= {}).${n} = ${JSON.stringify(found[n])};`); });
  },
};

// `import code from "worker:./worker.js"` gives a script for a worker as text, with everything that it needs, because the page is a single file.
// `import script from "ways:./variants.js"` gives a function: script("tree") is the code of the worker beside that list, with this one way of it. In a page of several files each way is a file of its own,
// so a change reads 10 to 250 KB instead of all 670. In the single page there is one code with all of them, and script.names has one name for it.
const worker = {
  name: "worker",
  setup(b) {
    b.onResolve({ filter: /^worker:/ }, (a) => { const [path, way] = a.path.slice(7).split("#"); return { path: resolve(a.resolveDir, path), namespace: "worker", pluginData: way, suffix: way ? `#${way}` : "" }; });
    b.onResolve({ filter: /^ways:/ }, (a) => ({ path: resolve(a.resolveDir, a.path.slice(5)), namespace: "ways" }));
    const waysOf = async (path) => { const text = await readFile(path, "utf8"), from = Object.fromEntries([...text.matchAll(/^import \{ (\w+) \} from ("[^"]+");/gm)].map(([, n, f]) => [n, f])); return Object.fromEntries([.../VARIANTS = \{(.*)\}/s.exec(text)[1].matchAll(/"?([\w-]+)"?(?:: (\w+))?/g)].map(([, n, own = n]) => { if (!from[own]) throw new Error(`${path}: ${n} is not imported.`); return [n, `import { ${own} } from ${from[own]}; export const VARIANTS = { ${JSON.stringify(n)}: ${own} };`]; })); };
    b.onLoad({ filter: /.*/, namespace: "ways" }, async (a) => { const out = gone.map((w) => PLACES[w][3] ?? PLACES[w][0]), names = split ? Object.keys(await waysOf(a.path)).filter((n) => !out.includes(n)) : ["all"]; return { resolveDir: dirname(a.path), watchFiles: [a.path], contents: `const WAYS = { ${names.map((n) => `${JSON.stringify(n)}: () => import("worker:./worker.js${split ? `#${n}` : ""}")`).join(", ")} };\nexport default Object.assign((name) => (${split ? "WAYS[name] ?? WAYS.motes" : "WAYS.all"})().then((m) => m.default), { names: Object.keys(WAYS) });` }; });
    b.onLoad({ filter: /.*/, namespace: "worker" }, async (a) => {
      const way = a.pluginData, one = { name: "one", setup(b) { if (way) b.onLoad({ filter: /[\\/]variants\.js$/ }, async (v) => ({ contents: (await waysOf(v.path))[way], resolveDir: dirname(v.path) })); } };
      const { outputFiles, metafile } = await build({ entryPoints: [a.path], bundle: true, minify: true, format: "iife", write: false, metafile: true, loader: { ".webp": "binary", ".avif": "binary" }, plugins: [one, without] });
      return { contents: outputFiles[0].text, loader: "text", watchFiles: Object.keys(metafile.inputs).map((f) => resolve(f)) };
    });
  },
};

// The licences of everything that others made and that the page brings along, as they ask for it: found from what the build really used.
const MESHOPT = "Copyright (c) 2016-2026 Arseny Kapoulkine\n\nMIT License. The same terms as those of three.js above, with this name in the place of the copyright.";
const licences = async (inputs) => {
  const of = [...new Set(inputs.map((f) => /node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)/.exec(f)?.[1].replaceAll("\\", "/")).filter(Boolean))].sort(), parts = [], own = (await readdir("assets/fonts", { recursive: true })).filter((f) => /LICENSE.*\.txt$/.test(f)).sort();
  for (const name of of) { const dir = `node_modules/${name}`, file = (await readdir(dir)).find((f) => /^licen[sc]e/i.test(f)); if (!file) throw new Error(`${name} has no licence file.`); const { version, license } = JSON.parse(await readFile(`${dir}/package.json`, "utf8")); parts.push([`${name} ${version} (${license})`, await readFile(`${dir}/${file}`, "utf8")]); }
  if (of.includes("three")) parts.push(["meshoptimizer, as it comes with three (MIT)", MESHOPT]); for (const f of own) parts.push([`fonts/${f.replaceAll("\\", "/")}`, await readFile(`assets/fonts/${f}`, "utf8")]);
  return parts.map(([name, text]) => `${"=".repeat(78)}\n${name}\n${"=".repeat(78)}\n\n${text.trim()}\n`).join("\n");
};

// ---- the page in several files
// Not needed for the first picture of a theme: read by the theme itself, later or never. A name that is missing here only makes the start wait for it.
const LATER = [/(?:^|\/)assets\/season\/(?!cg-morning|sprite\.|wind\.|faces\.|chibi\.|street-(morning|mask|depth|behind)|shop-(mask|depth))/, // the season's own list: src/themes/season/assets.js. The website builds in a copy whose assets lie elsewhere, so the way may begin with anything
  /^src\/themes\/tree\/(plates\/(spring|autumn|winter)-|plates\/leaves-autumn|things\/pictures\/limb-|animals\/pictures\/((raven|nightingale|hummingbird|robin)-|owl-feet-(autumn|winter)))/, // the tree begins in summer, with the owl
  /^src\/themes\/encore\/pictures\/(liz-(head|tail|walk-[ab])|zip-open|fragile|sticker|note)\./]; // what comes by chance, or with the first tool
// Read by the theme with import(), and needed before its first picture all the same.
const SOON = [/cockpit\/world\/thin-worker\.js$/];
// Only needed in a window of this shape (src/themes/kitchen-top/stage.js and the loading scene in src/index.html).
const SHAPE = [[/kitchen-top\/tall/, "(max-aspect-ratio: 1660/1000)"], [/kitchen-top\/mid/, "(min-aspect-ratio: 1661/1000) and (max-aspect-ratio: 2042/1000)"], [/kitchen-top\/wide/, "(min-aspect-ratio: 2043/1000)"]];
const FOLDER = { "kitchen-top": "kitchen" }; // themes whose folder has another name than src/main.js gives them
const stored = new Map(); // address -> {source, bytes}
// Models are written packed, about half as big: hardly any file host packs them on its own. The page unpacks them itself (src/engine/files.js, pack.js).
const CARS = /(^|\/)vehicles\/(gt|mid|fastback)\.glb$/, model = async (raw, path) => [gzipSync(raw, { level: 9 }), gzipSync(await packed(new Uint8Array(raw), { lean: CARS.test(path.replaceAll("\\", "/")) }), { level: 9 })].sort((a, b) => a.length - b.length)[0];
const beside = async (path) => {
  const raw = await readFile(path), data = extname(path) === ".glb" ? await model(raw, path) : raw, ext = extname(path), url = `a/${basename(path, ext)}-${createHash("sha256").update(data).digest("base64url").replace(/[-_]/g, "").slice(0, 10)}${ext}`;
  if (!stored.has(url)) { stored.set(url, { source: relative(".", path).replaceAll("\\", "/"), bytes: data.length }); await mkdir(`${out_dir}/a`, { recursive: true }); await writeFile(`${out_dir}/${url}`, data); } return url;
};
const several = {
  name: "several",
  setup(b) {
    b.onStart(async () => { stored.clear(); for (const d of ["a", "c", "pictures", "music"]) await rm(`${out_dir}/${d}`, { recursive: true, force: true }); });
    b.onResolve({ filter: /\.(woff2|webp|avif|jpg)$/ }, async (a) => { if (a.kind !== "url-token" || a.pluginData === "again") return; const r = await b.resolve(a.path, { kind: a.kind, resolveDir: a.resolveDir, pluginData: "again" }); return r.errors.length ? r : { path: await beside(r.path), external: true }; });
    b.onLoad({ filter: /\.(webp|avif|jpg)$/ }, async (a) => ({ contents: `export default ${JSON.stringify(await beside(a.path))};`, loader: "js" }));
    b.onLoad({ filter: /\.glb$/ }, async (a) => ({ contents: `export default await skinBytes(${JSON.stringify(await beside(a.path))});`, loader: "js" }));
    b.onEnd(async (result) => {
      if (result.errors.length) return; const { outputs } = result.metafile, html = await source(), of = (path) => result.outputFiles.find((f) => f.path === resolve(path));
      await mkdir(`${out_dir}/c`, { recursive: true }); for (const f of result.outputFiles) if (f.path.endsWith(".js")) await writeFile(f.path, f.contents);
      const web = (path) => relative(out_dir, path).replaceAll("\\", "/"), reach = (path, all = false, seen = new Set()) => { if (seen.has(path)) return seen; seen.add(path); for (const i of outputs[path].imports) if ((all || i.kind === "import-statement") && outputs[i.path]) reach(i.path, all, seen); return seen; };
      const start = Object.keys(outputs).find((o) => outputs[o].entryPoint === "src/main.js"), first = reach(start), css = Object.keys(outputs).filter((o) => o.endsWith(".css")).sort((a, b) => (outputs[b].entryPoint === "src/main.js") - (outputs[a].entryPoint === "src/main.js"));
      // The address of each file stands in the code of the chunks that use it. more: what a theme itself reads with import(), after its first picture
      const files = {}; for (const o of Object.keys(outputs)) { const theme = /^src\/themes\/([\w-]+)\/index\.js$/.exec(outputs[o].entryPoint)?.[1]; if (!theme || !o.endsWith(".js")) continue; const mine = [...reach(o)].filter((c) => !first.has(c)), more = [...reach(o, true)].filter((c) => !first.has(c) && !mine.includes(c)), words = (l) => l.map((c) => of(c).text).join("\n"), text = words(mine), after = words(more); files[FOLDER[theme] ?? theme] = [...mine.map((c) => [web(c), outputs[c].bytes]), ...more.map((c) => [web(c), outputs[c].bytes, ...(Object.keys(outputs[c].inputs).some((i) => SOON.some((l) => l.test(i))) ? [] : ["later"])]), ...[...stored].sort(([a], [b]) => (a < b ? -1 : 1)).filter(([url]) => text.includes(url) || after.includes(url)).map(([url, { source, bytes }]) => [url, bytes, !text.includes(url) || SOUNDS[extname(url)] || LATER.some((l) => l.test(source)) ? "later" : SHAPE.find(([l]) => l.test(source))?.[1]].filter(Boolean)).sort((x, y) => (x[2] === "later") - (y[2] === "later"))]; }
      let page = html; for (const [mark, file] of html.matchAll(/%(loading\/[\w-]+\.(?:webp|avif))%/g)) page = page.replace(mark, await beside(resolve("assets", file)));
      // Only the pictures of the scene that is on are read: the others lie in sections that are not shown.
      page = page.replaceAll("<img ", '<img loading="lazy" ').replace("/*CSS*/", () => css.map((c) => of(c).text).join("\n")).replace('<script type="module">/*JS*/</script>', () => `<script type="application/json" id="files">${JSON.stringify(files)}</script>\n${[...first].filter((c) => c !== start).map((c) => `<link rel="modulepreload" href="${web(c)}">\n`).join("")}<script type="module" src="${web(start)}"></script>`);
      // A picture whose import was never used was written all the same: it is taken away again.
      const said = [page, ...result.outputFiles.map((f) => f.text)].join("\n"); for (const url of [...stored.keys()]) if (!said.includes(url)) { stored.delete(url); await rm(`${out_dir}/${url}`); }
      await cp("assets/fonts", `${out_dir}/fonts`, { recursive: true }); await writeFile(`${out_dir}/licences.txt`, await licences([...Object.keys(result.metafile.inputs), ...[...stored.values()].map((f) => f.source)])); await writeFile(`${out_dir}/index.html`, page); await writeFile(`${out_dir}/files.json`, JSON.stringify({ start: [...first].map((c) => [web(c), outputs[c].bytes]), themes: files, stored: Object.fromEntries([...stored].sort(([a], [b]) => (a < b ? -1 : 1))) }, null, 1)); console.log(`built ${out_dir}/index.html and ${stored.size + Object.keys(outputs).length} files beside it`);
    });
  },
};

const options = {
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: true,
  format: "esm",
  write: false,
  outdir: out_dir,
  ...(split ? { splitting: true, metafile: true, define: { "globalThis.SKIN_SPLIT": "true" }, entryNames: "c/[name]-[hash]", chunkNames: "c/[name]-[hash]", plugins: [without, recordings, worker, several] }
    : { loader: { ".woff2": "dataurl", ".glb": "binary", ".webp": "dataurl", ".avif": "dataurl", ".jpg": "dataurl" }, plugins: [without, recordings, apart, worker, inline] }), // models and textures are embedded too
};

if (process.argv.includes("--watch")) await (await context(options)).watch();
else await build(options);
