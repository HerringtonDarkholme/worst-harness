// The window of the terminal: it can be moved by its title bar and made larger, and on Enter it grows until it fills the page. The world lies in it the whole time, as large as the page and drawn smaller, so it only has to come nearer.
//   const w = createWindow({ box, inner, bar, world, calm })     w.lay()  where it belongs     w.zoom()  larger, and back     w.roll()  up into its title bar, and down     w.shake()     await w.grow()     w.on(f)  its size has changed
import { LOOK } from "./look.js";
const BAR = LOOK.window.bar, SHARE = 0.68, LARGE = 0.94, GROW = 1.25, ZOOM = 0.38, cubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
export function createWindow({ box, inner, bar, world, calm}) {
  let now = null, large = false, rolled = false, open = false, put = null, run = 0, heard = () => {}; // put: where the hand has left it, as a part of the room there is
  const page = () => [document.documentElement.clientWidth, innerHeight], put01 = (v) => Math.max(0, Math.min(1, v));
  const home = () => { const [W, H] = page(); if (open) return { x: 0, y: -BAR, w: W, h: H, s: 1, r: 0 }; let w, h, s; s = Math.min(large ? LARGE : SHARE, (H - BAR - 24) / H); w = Math.round(W * s); h = Math.round(H * s); // the inside has the shape of the page, so that the picture of the terminal fits the world exactly
    const room = [W - w, H - h - BAR], [a, b] = (!large && put) || [0.5, 0.5]; return { x: Math.round(room[0] * a), y: Math.round(room[1] * b), w, h: rolled ? 0 : h, s, r: LOOK.window.radius }; };
  const set = (v) => { now = v; const [W, H] = page(); box.style.transform = `translate(${v.x}px, ${v.y}px)`; box.style.width = `${v.w}px`; box.style.setProperty("--r", `${v.r}px`); box.style.setProperty("--edge", v.r / LOOK.window.radius); inner.style.height = `${v.h}px`; box.toggleAttribute("data-rolled", v.h < 1); for (const e of world) { e.style.width = `${W}px`; e.style.height = `${H}px`; e.style.transform = `scale(${v.s})`; } if (!open) heard(); };
  const move = (seconds, to = home()) => { const from = { ...now }, mine = ++run; if (calm || !seconds) return Promise.resolve(set(to)); return new Promise((done) => { const t0 = performance.now(); const step = () => { if (mine !== run) return done(); const t = Math.min(1, (performance.now() - t0) / 1000 / seconds), e = cubic(t), v = {}; for (const k in to) v[k] = from[k] + (to[k] - from[k]) * e; set(v); if (t < 1) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); }); };
  const api = {
    on(f) { heard = f; }, get rolled() { return rolled; }, get at() { return now; }, lay() { run++; set(home()); },
    zoom() { if (open) return; rolled = false; large = !large; return move(ZOOM); }, roll(to = !rolled) { if (open || to === rolled) return; rolled = to; return move(0.3); },
    shake() { if (calm || open) return; box.animate([0, -11, 10, -8, 6, -3, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 420, easing: "ease-out" }); },
    async grow() { rolled = false; open = true; await move(GROW); },
  };
  // ---- a hand on the title bar
  let grip = null; bar.addEventListener("pointerdown", (e) => { if (open || e.button || e.target.closest("button")) return; e.preventDefault(); run++; grip = [e.clientX - now.x, e.clientY - now.y]; bar.setPointerCapture(e.pointerId); });
  bar.addEventListener("pointermove", (e) => { if (!grip || open) return; const [W, H] = page(), x = Math.max(90 - now.w, Math.min(W - 90, e.clientX - grip[0])), y = Math.max(0, Math.min(H - BAR, e.clientY - grip[1])); put = [W - now.w ? x / (W - now.w) : 0.5, H - now.h - BAR ? y / (H - now.h - BAR) : 0.5]; large = false; set({ ...now, x, y }); });
  for (const n of ["pointerup", "pointercancel"]) bar.addEventListener(n, () => { grip = null; }); bar.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) api.zoom(); }); addEventListener("resize", () => api.lay());
  return api;
}
