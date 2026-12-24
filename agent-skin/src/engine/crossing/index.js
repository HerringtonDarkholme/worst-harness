// What is seen while one theme makes room for another. The old picture is taken once and turns into the new one by the element of the theme that arrives (variants.js).
//   const cross = await createCrossing({ name, title, scene, picture })   it stands before everything now, and the old theme may go. picture(): a canvas that was drawn this very moment
//   await cross.arrive(picture)     the new theme is ready behind it. Comes back when the first of it can be seen, so that it may live again
//   await cross.over                nothing is left before the new theme
// The effect is a WebGPU one and runs in a worker, because building a theme keeps the page busy. It is an ornament: whatever goes wrong with it, the loading scene takes
// its place, and no step waits longer than its time. With less motion asked for, the old picture simply fades.
// It is large (a renderer of its own), so a page in several files reads it by itself, after the first theme is there.
const script = () => import("./script.js").then((m) => m.default);
const START = 1200, HOLD = 2500, LAST = 2600, LEAST = 900, FADE = 500, MOST = 8.6e6; // ms: until the first picture, until the new one begins to come, until it is all there | for the loading scene | the most points of a picture
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), within = (promise, ms) => Promise.race([promise, wait(ms).then(() => null)]), FULL = "position:fixed;inset:0;width:100%;height:100%;z-index:10;pointer-events:none;display:block";
let turn = Math.floor(Math.random() * 1000), broken = 0; // how often it failed on this page. After the second time it is left alone

/** The way into the world of blocks builds the very coast where the theme then begins, so the theme has to take the same number (themes/pixel/index.js) */
const seedOf = (name) => { const seed = 1 + Math.floor(Math.random() * 1e4); if (name !== "pixel") return seed; const seeds = (globalThis.pixelSeeds ??= []); if (!seeds.length) seeds.push(seed); return seeds[0]; };

const less = () => matchMedia("(prefers-reduced-motion: reduce)").matches, able = () => !less() && !!navigator.gpu && !!globalThis.OffscreenCanvas && !!HTMLCanvasElement.prototype.transferControlToOffscreen;

/** The chip reads the effects once in a quiet moment, so that the first change does not wait for it. What it learned is kept by the system, for later visits too. */
export const warmCrossing = async () => {
  if (!able() || document.hidden) return; const code = await script().catch(() => null); if (!code) return;
  const key = "crossing", mark = `${code.length}${navigator.userAgent}`; try { if (localStorage.getItem(key) === mark) return; } catch { return; }
  const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" })); let w = null; try { w = new Worker(url); } catch { return URL.revokeObjectURL(url); } const end = () => { w.terminate(); URL.revokeObjectURL(url); }, late = setTimeout(end, 20000); w.onerror = end; w.onmessage = ({ data }) => { clearTimeout(late); if (data.type === "warm") localStorage.setItem(key, mark); end(); }; w.postMessage({ type: "warm" });
};

/** The loading scene of the theme that arrives, as at the start. */
const plain = (scene, since = performance.now()) => {
  const cover = scene.cloneNode(true); cover.classList.add("again"); document.getElementById("loading")?.remove(); document.body.append(cover);
  return { kind: "scene", over: Promise.resolve(), async arrive() { await wait(LEAST - (performance.now() - since)); cover.classList.add("leave"); setTimeout(() => cover.remove(), FADE + 100); } };
};
const calm = (picture) => {
  const from = picture(), still = document.createElement("canvas"); still.width = from.width; still.height = from.height; still.getContext("2d").drawImage(from, 0, 0); still.style.cssText = `${FULL};transition:opacity ${FADE}ms ease`; document.body.append(still); let done; const over = new Promise((r) => { done = r; });
  return { kind: "fade", over, async arrive() { still.style.opacity = 0; setTimeout(() => { still.remove(); done(); }, FADE + 50); } };
};

export async function createCrossing({ name, title, colors, scene, picture }) {
  const since = performance.now(); if (less()) return calm(picture); if (broken > 1 || document.hidden || !able()) return plain(scene);
  const code = await within(script().catch(() => null), START); if (!code) return plain(scene, since);
  let canvas = null, worker = null, url = "", spare = null, lost = null; const heard = new Map(), hear = (type) => new Promise((r) => heard.set(type, r));
  const close = () => { document.removeEventListener("visibilitychange", hidden); canvas?.remove(); canvas = null; if (worker) { const w = worker; worker = null; w.onmessage = ({ data }) => data.type === "closed" && w.terminate(); w.postMessage({ type: "close" }); setTimeout(() => w.terminate(), 400); } URL.revokeObjectURL(url); for (const r of heard.values()) r(null); lost?.(); lost = null; };
  const fail = (why) => { if (!worker) return; broken++; console.warn(`The change of themes goes on without its effect: ${why}.`); close(); }, hidden = () => { if (document.hidden) close(); }; // a hidden page draws nothing, and nobody looks
  try {
    const from = picture(), still = await createImageBitmap(from), own = Math.min(devicePixelRatio, Math.sqrt(MOST / (innerWidth * innerHeight))), size = [innerWidth, innerHeight].map((x) => Math.max(2, Math.round(x * own)));
    canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true"); canvas.style.cssText = FULL; const off = canvas.transferControlToOffscreen(); url = URL.createObjectURL(new Blob([code], { type: "text/javascript" })); worker = new Worker(url); const shown = hear("shown"), coming = hear("coming"), over = hear("done");
    worker.onmessage = ({ data }) => { if (data.type === "failed") return fail(data.message); if (data.type === "done") { globalThis.skinCrossing = { name, frames: data.frames, begun: data.begun }; } heard.get(data.type)?.(true); if (data.type === "done") close(); }; worker.onerror = (e) => { e.preventDefault(); fail(e.message); };
    document.body.append(canvas); document.addEventListener("visibilitychange", hidden); worker.postMessage({ type: "open", canvas: off, name, title, colors, picture: still, size, seed: seedOf(name), turn: turn++ }, [off, still]);
    if (!(await within(shown, START))) { fail("it did not begin in time"); return plain(scene, since); } document.getElementById("loading")?.remove();
    // when it breaks off halfway the loading scene comes instead, for the rest of the time
    lost = () => { spare = plain(scene, since); };
    return { kind: name, over: over.then(() => spare?.over), async arrive(now) {
      lost = null; if (spare) return spare.arrive(); if (!worker) return; const next = await createImageBitmap(now()).catch(() => null); if (!next || !worker) return close(); worker.postMessage({ type: "arrive", picture: next }, [next]);
      if (!(await within(coming, HOLD))) return fail("the next picture did not come"); within(over, LAST).then((ok) => ok || fail("it did not end")); } };
  } catch (error) { if (worker) fail(error?.message ?? error); else { broken++; console.warn(error); } close(); return plain(scene, since); }
}
