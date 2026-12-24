// The files of a page that is not a single one (build.mjs --split): what a theme needs is read when the theme is chosen, with the bytes counted, so that the
// loading scene can say how far it is. In the single page this is null and every import brings its own content.
//   await files.need("tree")          all that the theme needs before its first picture. Tried three times; an error says what could not be read
//   await files.bytes("a/x-1f.glb")   one of these, for the module that the build puts in the place of a model
//   files.show(el)                    where the way so far is drawn: an element with the property --done, 0 to 1
//   files.ahead("tree", () => "abyss")later, in a quiet moment and only on a good line: what this theme needs later, then what the one needs that may come next
const TRIES = [0, 600, 2000], QUIET = 12000, FAST = 1.2e6, SILENT = 20000; // ms before each try, ms before anything is read ahead, bytes a second below which it is not, ms without a single byte after which a try is given up
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function createFiles(LIST, { get = (...a) => globalThis.fetch(...a), fits = (q) => matchMedia(q).matches, silent = SILENT } = {}) { // LIST: { theme: [[address, bytes, when], ...] }. when: "later", or the shape of the window that needs it, or nothing: before the first picture
  const sizes = new Map(Object.values(LIST).flat().map(([u, size]) => [u, size])), kept = new Map(), have = new Set(), coming = new Map(), shown = new Set(); let speed = 0, asked = 0;
  const first = (theme) => (LIST[theme] ?? []).filter(([, , when]) => !when || (when !== "later" && fits(when)));
  // A model is kept until its module takes it. Everything else then lies in the store of the browser.
  // A file that is shorter or longer than it should be is damaged. The next try goes past the store of the browser, which may hold the damaged one.
  const read = async (url, size, count, more) => {
    for (const [i, ms] of TRIES.entries()) {
      await wait(ms); let n = 0, clock; const parts = [], stop = new AbortController(), off = () => stop.abort(more.signal.reason), alive = () => { clearTimeout(clock); clock = setTimeout(() => stop.abort(new Error("no answer")), silent); }; more?.signal?.addEventListener("abort", off, { once: true }); alive();
      try {
        const res = await get(url, { ...more, signal: stop.signal, ...(i && { cache: "reload" }) }); if (!res.ok) throw new Error(`${res.status}`); const r = res.body.getReader(), keep = url.endsWith(".glb");
        for (;;) { const { done, value } = await r.read(); if (done) break; alive(); n += value.length; count(value.length); if (keep) parts.push(value); }
        if (size && n !== size) throw new Error(`${n} of ${size} bytes`);
        if (keep) { const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } kept.set(url, all); } have.add(url); return;
      } catch (error) { count(-n); if (more?.signal?.aborted) throw error; if (i === TRIES.length - 1) throw new Error(`${url.replace(/^.*\/|-\w+(?=\.)/g, "")} could not be read (${error.message}).`, { cause: error }); } finally { clearTimeout(clock); more?.signal?.removeEventListener("abort", off); }
    }
  };
  const draw = (v) => { for (const el of shown) el.style.setProperty("--done", v.toFixed(4)); };
  const files = {
    list: LIST, sizes, /** Bytes that are still to be read. */ left: (theme) => first(theme).reduce((n, [u, size]) => n + (have.has(u) ? 0 : size), 0),
    show(el) { if (el) { shown.add(el); el.style.setProperty("--done", 0); } return () => shown.delete(el); },
    need(theme, told = () => {}) {
      asked++; if (!coming.has(theme)) {
        const list = first(theme).filter(([u]) => !have.has(u)), all = list.reduce((n, [, s]) => n + s, 0), hear = new Set(), since = performance.now(); let n = 0; if (!list.length) return Promise.resolve();
        const count = (d) => { n += d; const v = Math.max(0, Math.min(1, n / all)); draw(v); for (const f of hear) f(v); }, work = Promise.all(list.map(([u, s]) => read(u, s, count))).then(() => { if (all > 5e5) speed = all / Math.max(0.001, (performance.now() - since) / 1000); });
        coming.set(theme, { hear, work }); work.catch(() => {}).then(() => coming.delete(theme));
      }
      const c = coming.get(theme); c.hear.add(told); return c.work;
    },
    async bytes(url) { if (!kept.has(url)) await read(url, sizes.get(url), () => {}); const b = kept.get(url); kept.delete(url); return b; },
    /** A line that is paid by the megabyte or slow is left alone, and so is the server on this computer, which has everything at once. */
    get quick() { const c = globalThis.navigator?.connection; return !/^(127\.|localhost$|\[::1)/.test(globalThis.location?.hostname ?? "") && !c?.saveData && !/cellular|2g|3g/.test(`${c?.type} ${c?.effectiveType}`) && speed >= FAST; },
    async ahead(now, which) {
      const turn = ++asked; await wait(QUIET); await new Promise((r) => (globalThis.requestIdleCallback ?? setTimeout)(r)); if (turn !== asked || !files.quick) return; const stop = new AbortController(), over = () => { if (turn !== asked) stop.abort(); };
      for (const [u, s] of [...(LIST[now] ?? []).filter(([, , when]) => when === "later"), ...first(which())]) { while (globalThis.document?.hidden) await wait(2000); if (have.has(u) || turn !== asked) continue; await read(u, s, over, { priority: "low", signal: stop.signal }).catch(() => {}); }
    },
  };
  return files;
}
export const files = globalThis.SKIN_SPLIT ? createFiles(JSON.parse(document.getElementById("files").textContent)) : null;
globalThis.skinBytes = files?.bytes;
// A theme also reads some of its files itself, long after its first picture. A short break of the line must not leave it without them for good.
if (files) { const plain = globalThis.fetch.bind(globalThis); globalThis.fetch = async (url, more) => { if (typeof url !== "string" || !/^a\//.test(url) || more) return plain(url, more); for (const [i, ms] of TRIES.slice(1).entries()) { try { const res = await plain(url, i ? { cache: "reload" } : {}); if (res.ok) { const data = await res.arrayBuffer(), size = files.sizes.get(url); if (!size || data.byteLength === size) return new Response(data, { headers: res.headers }); } } catch { /* once more */ } await wait(ms); } return plain(url, { cache: "reload" }); }; }
