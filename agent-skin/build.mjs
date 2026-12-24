// Bundles everything into one standalone file, dist/index.html.
import { context, build } from "esbuild";
import { cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { extname, resolve } from "node:path";

const out_dir = process.env.OUT ?? "dist"; // set OUT to build somewhere else without touching dist
const inline = {
  name: "inline-html",
  setup(b) {
    b.onEnd(async (result) => {
      if (result.errors.length) return;
      const out = (ext) => result.outputFiles.find((f) => f.path.endsWith(ext)).text;
      const html = await readFile("src/index.html", "utf8");
      const js = out(".js").replaceAll("</script", "<\\/script");
      await mkdir(out_dir, { recursive: true });
      // Replacement functions, so "$&" in the bundle is not treated as a pattern.
      // Pictures of the loading scenes are part of the page's head, so that they show before anything else is read.
      const pictures = new Map(await Promise.all([...html.matchAll(/%(loading\/[\w-]+\.webp)%/g)].map(async ([mark, file]) => [mark, `data:image/webp;base64,${await readFile(`assets/${file}`, "base64").catch(() => { console.warn(`missing assets/${file}`); return ""; })}`])));
      const page = html.replace(/%loading\/[\w-]+\.webp%/g, (mark) => pictures.get(mark));
      await cp("assets/fonts", `${out_dir}/fonts`, { recursive: true }); // large faces for other scripts, read by the page when they are needed
      await writeFile(`${out_dir}/index.html`, page.replace("/*CSS*/", () => out(".css")).replace("/*JS*/", () => js));
      console.log(`built ${out_dir}/index.html`);
    });
  },
};

// `import files from "recordings:season/voice"` gives every sound file of assets/season/voice by name, and nothing when the folder is empty. Each value is an address for fetch.
// Recorded music is large: the files of a folder called music ("recordings:tower/music") lie beside the page in music/<theme>/ and are read one by one when they are needed.
const SOUNDS = { ".wav": "audio/wav", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".opus": "audio/ogg", ".m4a": "audio/mp4" };
const recordings = {
  name: "recordings",
  setup(b) {
    b.onResolve({ filter: /^recordings:/ }, (a) => ({ path: a.path.slice(11), namespace: "recordings" }));
    b.onLoad({ filter: /.*/, namespace: "recordings" }, async (a) => {
      const dir = resolve("assets", a.path), files = (await readdir(dir).catch(() => [])).filter((f) => SOUNDS[extname(f).toLowerCase()]).sort(), music = /^([\w-]+)\/music$/.exec(a.path)?.[1];
      if (music && files.length) await cp(dir, `${out_dir}/music/${music}`, { recursive: true });
      const list = await Promise.all(files.map(async (f) => [f.replace(/\.\w+$/, ""), music ? `music/${music}/${f}` : `data:${SOUNDS[extname(f).toLowerCase()]};base64,${await readFile(resolve(dir, f), "base64")}`]));
      return { contents: JSON.stringify(Object.fromEntries(list)), loader: "json", watchDirs: [dir] };
    });
  },
};

// The photographs of a theme named here do not go into the page but into pictures/<theme>.js beside it, which is read only when that theme comes on (src/main.js).
const APART = ["tree", "encore"], apart = {
  name: "apart",
  setup(b) {
    let found; b.onStart(() => { found = Object.fromEntries(APART.map((n) => [n, {}])); });
    b.onLoad({ filter: /[\\/]themes[\\/][^\\/]+[\\/].*\.webp$/ }, async (a) => {
      const [, theme, file] = /[\\/]themes[\\/]([^\\/]+)[\\/](.*)$/.exec(a.path); if (!APART.includes(theme)) return;
      found[theme][file] = `data:image/webp;base64,${await readFile(a.path, "base64")}`; return { contents: `export default globalThis.skinPictures.${theme}[${JSON.stringify(file)}];`, loader: "js", watchFiles: [a.path] };
    });
    b.onEnd(async (result) => { if (result.errors.length) return; await mkdir(`${out_dir}/pictures`, { recursive: true }); for (const n of APART) await writeFile(`${out_dir}/pictures/${n}.js`, `(globalThis.skinPictures ??= {}).${n} = ${JSON.stringify(found[n])};`); });
  },
};

// `import code from "worker:./worker.js"` gives a script for a worker as text, with everything that it needs, because the page is a single file.
const worker = {
  name: "worker",
  setup(b) {
    b.onResolve({ filter: /^worker:/ }, (a) => ({ path: resolve(a.resolveDir, a.path.slice(7)), namespace: "worker" }));
    b.onLoad({ filter: /.*/, namespace: "worker" }, async (a) => {
      const { outputFiles, metafile } = await build({ entryPoints: [a.path], bundle: true, minify: true, format: "iife", write: false, metafile: true, loader: { ".webp": "binary" } });
      return { contents: outputFiles[0].text, loader: "text", watchFiles: Object.keys(metafile.inputs).map((f) => resolve(f)) };
    });
  },
};

const options = {
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: true,
  format: "esm",
  write: false,
  outdir: "dist",
  loader: { ".woff2": "dataurl", ".glb": "binary", ".webp": "dataurl", ".jpg": "dataurl" }, // models and textures are embedded too
  plugins: [recordings, apart, worker, inline],
};

if (process.argv.includes("--watch")) await (await context(options)).watch();
else await build(options);
