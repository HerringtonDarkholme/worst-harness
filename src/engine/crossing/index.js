// What is seen while one theme makes room for another. The old picture is taken once and turns into the new one by the element of the theme that arrives (variants.js).
//   prepareCrossing({ name, title, colors })   in a quiet moment: the effect that is likely to come next is made ready, up to its first picture. Another name, or another size of the window, and it is made anew
//   const cross = await createCrossing({ name, title, scene, picture })   it stands before everything now, and the old theme may go. picture(): a canvas that was drawn this very moment
//   await cross.still()             nothing moves on the way at this moment: it covers everything and waits, or stands between two steps. The moment for what stops the chip
//   await cross.arrive(picture)     the new theme is ready and plays behind it. Comes back when the first of it can be seen. The effect opens onto the theme itself, never onto a picture of it
//   cross.look(canvas)              after every picture of the theme until then: some effects show it through glass or on paper, and it must not stand still there
// For the sound the worker says what is seen, at most once for each picture. Falling Blocks: { type: "beat", rows: 1 when all in the air went down a row, lies: [[x, number, row], ...] pieces that came to rest },
// { type: "coming", in: seconds until the long piece lies }, { type: "locked", x }: it lies.
//   cross.meets                     then: the moment (performance.now) in which the last piece will lie, for a music that wants to begin with it. Only Falling Blocks
//   await cross.over                nothing is left before the new theme
// The effect is a WebGPU one and runs in a worker, because building a theme keeps the page busy. It is an ornament: whatever goes wrong with it, the loading scene takes
// its place, and no step waits longer than its time. With less motion asked for, the old picture simply fades.
// It is large (a renderer of its own), so a page in several files reads it by itself, after the first theme is there, and only the one that is needed.
import { wayAhead, waySound } from "./sound.js";
import script from "ways:./variants.js"; // script(name): the code of the worker as text. In a page of several files each way has a file of its own (build.mjs)
const HEARD = new Set(["shown", "beat", "coming", "locked", "done"]); // what the sound of the way wants to know
const START = 1200, HOLD = 2500, LAST = 2600, LEAST = 900, FADE = 500, MOST = 8.6e6; // ms: until the first picture, until the new one begins to come, until it is all there | for the loading scene | the most points of a picture
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), within = (promise, ms) => Promise.race([promise, wait(ms).then(() => null)]), FULL = "position:fixed;inset:0;width:100%;height:100%;z-index:10;pointer-events:none;display:block";
let turn = Math.floor(Math.random() * 1000), broken = 0; // how often it failed on this page. After the second time it is left alone

/** The way into the world of blocks builds the very coast where the theme then begins, so the theme has to take the same number (themes/pixel/index.js) */
const seedOf = (name) => { const seed = 1 + Math.floor(Math.random() * 1e4); if (name !== "pixel") return seed; const seeds = (globalThis.pixelSeeds ??= []); if (!seeds.length) seeds.push(seed); return seeds[0]; };

/** Seconds from the first picture of the way until this world was ready, the last time on this computer: a way can keep pace with it (fall.js). Nothing when it is not known yet. */
const usualOf = (name) => { try { return +localStorage.getItem(`wait ${name}`) || undefined; } catch { return undefined; } }, learn = (name, seconds) => { try { localStorage.setItem(`wait ${name}`, seconds.toFixed(2)); } catch { /* no store: the first value stays */ } };

const less = () => matchMedia("(prefers-reduced-motion: reduce)").matches, able = () => !less() && !!navigator.gpu && !!globalThis.OffscreenCanvas && !!HTMLCanvasElement.prototype.transferControlToOffscreen;

/** The chip reads the effects once in a quiet moment, so that a change nobody expected does not wait for it either. What it learned is kept by the system, for later visits too. */
export const warmCrossing = async () => {
  for (const name of script.names) {
    if (!able() || document.hidden) return; const code = await script(name).catch(() => null); if (!code) return;
    const key = `crossing ${name}`, mark = `${code.length}${navigator.userAgent}`; try { if (localStorage.getItem(key) === mark) continue; } catch { return; }
    const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" })); await new Promise((done) => { let w = null; const end = () => { clearTimeout(late); w?.terminate(); URL.revokeObjectURL(url); done(); }, late = setTimeout(end, 20000); try { w = new Worker(url); } catch { return end(); } w.onerror = end; w.onmessage = ({ data }) => { if (data.type === "warm") localStorage.setItem(key, mark); end(); }; w.postMessage({ type: "warm" }); });
  }
};

/** The loading scene of the theme that arrives, as at the start. */
export const plain = (scene, since = performance.now()) => {
  const cover = scene.cloneNode(true); cover.classList.add("again", "wait"); document.getElementById("loading")?.remove(); document.body.append(cover);
  setTimeout(() => (globalThis.sceneReady ?? ((el) => el.classList.remove("wait")))(cover)); // by then the page has the name of the new theme, and with it the scene is chosen
  return { kind: "scene", over: Promise.resolve(), async arrive() { await wait(LEAST - (performance.now() - since)); cover.classList.add("leave"); setTimeout(() => cover.remove(), FADE + 100); } };
};
const calm = (picture) => {
  const from = picture(), still = document.createElement("canvas"); still.width = from.width; still.height = from.height; still.getContext("2d").drawImage(from, 0, 0); still.style.cssText = `${FULL};transition:opacity ${FADE}ms ease`; document.body.append(still); let done; const over = new Promise((r) => { done = r; });
  return { kind: "fade", over, async arrive() { still.style.opacity = 0; setTimeout(() => { still.remove(); done(); }, FADE + 50); } };
};

/** Enough for the colour of the light. */ const small = (from) => { const c = document.createElement("canvas"); c.width = 256; c.height = Math.max(1, Math.round(256 * from.height / from.width)); c.getContext("2d").drawImage(from, 0, 0, c.width, c.height); return c; };
const sizeOf = () => { const own = Math.min(devicePixelRatio, Math.sqrt(MOST / (innerWidth * innerHeight))); return [innerWidth, innerHeight].map((x) => Math.max(2, Math.round(x * own))); };
let ahead = null; const drop = () => { const a = ahead; ahead = null; if (!a) return; removeEventListener("resize", drop); a.worker?.terminate(); if (a.url) URL.revokeObjectURL(a.url); };
/** The chip has lost what it held: the way that waits there is made anew */ export const forgetCrossing = drop;
/** Everything of the effect for `name` that can be made before the press. It waits in its worker and costs no time there; the next press on the way to `name` takes it. */
export async function prepareCrossing({ name, title, colors }) {
  if (!able() || broken > 1 || document.hidden || (ahead?.name === name && ahead.title === title)) return; drop(); const mine = (ahead = { name, title, size: sizeOf(), seed: seedOf(name), turn: turn++, usual: usualOf(name), worker: null, url: "" }); addEventListener("resize", drop, { once: true });
  const code = await script(name).catch(() => null), off = () => { if (ahead === mine) drop(); }; if (ahead !== mine) return; if (!code) return off();
  try { mine.url = URL.createObjectURL(new Blob([code], { type: "text/javascript" })); const w = (mine.worker = new Worker(mine.url)); await new Promise((done) => { w.onmessage = ({ data }) => { if (data.type !== "prepared") off(); done(); }; w.onerror = (e) => { e.preventDefault(); off(); done(); }; const { size, seed, turn, usual } = mine; w.postMessage({ type: "prepare", name, title, colors, size, seed, turn, usual }); }); if (ahead === mine) wayAhead(name, mine.seed, mine.turn); } catch { off(); }
}

export async function createCrossing({ name, title, colors, scene, picture }) {
  const since = performance.now(); if (less()) return calm(picture); if (broken > 1 || document.hidden || !able()) return plain(scene);
  const size = sizeOf(), given = ahead?.worker && ahead.name === name && ahead.title === title && `${ahead.size}` === `${size}` ? ahead : null; if (given) { ahead = null; removeEventListener("resize", drop); } else drop(); const code = given ? "" : await within(script(name).catch(() => null), START); if (!given && !code) return plain(scene, since);
  const seed = given?.seed ?? seedOf(name), nth = given?.turn ?? turn++, usual = given ? given.usual : usualOf(name), sound = waySound(name, seed, nth); let meets, wants = "live", looking = false, seen = 0, canvas = null, worker = null, url = "", spare = null, lost = null; const heard = new Map(), hear = (type) => new Promise((r) => heard.set(type, r));
  const close = () => { sound.stop(); document.removeEventListener("visibilitychange", hidden); canvas?.remove(); canvas = null; if (worker) { const w = worker; worker = null; w.onmessage = ({ data }) => data.type === "closed" && w.terminate(); w.postMessage({ type: "close" }); setTimeout(() => w.terminate(), 400); } URL.revokeObjectURL(url); for (const r of heard.values()) r(null); lost?.(); lost = null; };
  const fail = (why) => { if (!worker) return; broken++; console.warn(`The change of themes goes on without its effect: ${why}.`); close(); }, hidden = () => { if (document.hidden) close(); }; // a hidden page draws nothing, and nobody looks
  try {
    const from = picture(), still = await createImageBitmap(from);
    canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true"); canvas.style.cssText = FULL; const off = canvas.transferControlToOffscreen(); url = given?.url ?? URL.createObjectURL(new Blob([code], { type: "text/javascript" })); worker = given?.worker ?? new Worker(url); const shown = hear("shown"), coming = hear("coming"), over = hear("done");
    worker.onmessage = ({ data }) => { if (data.type === "failed") return fail(data.message); if (HEARD.has(data.type)) sound[data.type](data); if (data.in !== undefined) meets = performance.now() + data.in * 1000; if (data.type === "done") { globalThis.skinCrossing = { name, frames: data.frames, begun: data.begun }; } if (data.type === "shown") { wants = data.wants; seen = performance.now(); } if (data.type === "coming") learn(name, (performance.now() - seen) / 1000); if (data.type === "looked") looking = false; heard.get(data.type)?.(true); if (data.type === "done") close(); }; worker.onerror = (e) => { e.preventDefault(); fail(e.message); };
    document.body.append(canvas); document.addEventListener("visibilitychange", hidden); worker.postMessage({ type: "open", canvas: off, name, title, colors, picture: still, size, seed, turn: nth, usual }, [off, still]);
    if (!(await within(shown, START))) { fail("it did not begin in time"); return plain(scene, since); } document.getElementById("loading")?.remove();
    // when it breaks off halfway the loading scene comes instead, for the rest of the time
    lost = () => { spare = plain(scene, since); };
    return { kind: name, get meets() { return meets; }, still() { if (!worker) return; const now = hear("still"); worker.postMessage({ type: "still" }); return within(now, HOLD); }, over: over.then(() => spare?.over), look(from) { if (wants !== "live" || looking || !worker) return; looking = true; createImageBitmap(from).then((b) => (worker ? worker.postMessage({ type: "look", picture: b }, [b]) : b.close()), () => { looking = false; }); }, async arrive(now) {
      lost = null; if (spare) return spare.arrive(); if (!worker) return; const next = wants === "nothing" ? null : await createImageBitmap(wants === "light" ? small(now()) : now()).catch(() => null); if ((!next && wants !== "nothing") || !worker) return close(); worker.postMessage({ type: "arrive", picture: next }, next ? [next] : []);
      if (!(await within(coming, HOLD))) return fail("the next picture did not come"); within(over, LAST).then((ok) => ok || fail("it did not end")); } };
  } catch (error) { if (worker) fail(error?.message ?? error); else { broken++; console.warn(error); } close(); return plain(scene, since); }
}
