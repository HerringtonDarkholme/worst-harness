// The way out: one small thing of the theme's own world that leads to another theme. The theme draws it and lights it up by `heat`; this is the part that can be
// clicked, focused and read aloud: a real button without a look of its own, laid over the drawn thing, and a small plate with plain words.
//
//   const door = createDoor((name) => harness.act(name));
//   door.place([x0, y0, x1, y1])   where the thing is, in window pixels; null: not now. Cheap: call it on every frame. A second word, "over" or "under", says where the plate goes, a third one which of the theme's things it is (`data-look` of the light)
//   door.update(dt)                door.heat goes 0..1 while the pointer or the focus is on it      door.dispose()
//
// Click, Enter, Space: any other theme, as Option+N. Right click, Shift+click, long press: the list of themes. It never takes the focus from the prompt by a click.
import { picture } from "./cursor.js";

export const LONG = 520, WORDS = "Change theme", HINT = "Click: a random theme. Right click: choose one";

/** The rectangle around a round thing in space: its middle, its radius across, and how high it looks (1: as high as wide). At least `least` pixels, so that it can be hit. */
export const around = (camera, p, r, W, H, tall = 1, least = 28) => {
  const a = p.clone().project(camera), b = p.clone(); b.x += r * camera.matrixWorld.elements[0]; b.y += r * camera.matrixWorld.elements[1]; b.z += r * camera.matrixWorld.elements[2]; b.project(camera); if (a.z > 1 || a.z < -1) return null;
  const x = (a.x + 1) / 2 * W, y = (1 - a.y) / 2 * H, w = Math.max(least / 2, Math.abs(b.x - a.x) / 2 * W), h = Math.max(least / 2, w * tall); return [x - w, y - h, x + w, y + h];
};

/** Lets the way out ask to be seen without a pointer, 0..1: hint(0.4). It lights up as under the pointer (`door.heat`). Where that is too faint to be noticed from the corner of the eye, the theme adds light by `door.hint`. A pointer or the focus always wins: then it looks as it always does. */
let asked = 0; export const hint = (k) => { asked = k; };

export function createDoor(act) {
  const b = document.createElement("button"), plate = document.createElement("span"); b.type = "button"; b.className = "door"; b.setAttribute("aria-label", WORDS); b.setAttribute("aria-description", HINT); b.hidden = true;
  plate.className = "door-plate"; plate.setAttribute("aria-hidden", "true"); plate.append(WORDS); b.append(plate); b.style.cursor = `url("data:image/svg+xml,${encodeURIComponent(picture("press", document.documentElement.dataset.theme))}") 13 3, pointer`; document.body.append(b);
  const light = document.createElement("i"); light.className = "door-light"; light.setAttribute("aria-hidden", "true"); light.hidden = true; document.body.append(light); // light over a thing that is painted: guide.css has it for the themes that need it
  const spill = light.cloneNode(); spill.className = "door-spill"; document.body.append(spill); // what the hint lights around a painted thing: the picture itself becomes brighter there, so dark stays dark (guide.css)
  let over = false, focus = false, heat = 0, more = 0, was = "", timer = 0, held = false, shown = 0;
  let middle = 0; const aim = () => { const half = plate.offsetWidth / 2 + 4; plate.style.setProperty("--shift", `${Math.max(half - middle, Math.min(0, innerWidth - half - middle))}px`); }; // the plate is whole, also at the edge of the window
  const stop = (e) => { e.stopPropagation(); }, rest = () => { clearTimeout(timer); timer = 0; }, list = () => { rest(); held = true; act("themes"); };
  const on = {
    pointerenter: () => { over = true; aim(); }, pointerleave: () => { over = false; rest(); }, pointercancel: rest, focus: () => { focus = b.matches(":focus-visible"); aim(); }, blur: () => { focus = false; },
    pointerdown: (e) => { stop(e); held = false; if (e.button === 0) timer = setTimeout(list, LONG); }, mousedown: (e) => { stop(e); e.preventDefault(); }, pointerup: (e) => { stop(e); rest(); },
    contextmenu: (e) => { stop(e); e.preventDefault(); if (!held) list(); }, keydown: (e) => { if (e.key === "Enter" || e.key === " ") stop(e); },
    click: (e) => { stop(e); rest(); if (held) return void (held = false); act(e.shiftKey ? "themes" : "theme"); },
  };
  for (const [n, f] of Object.entries(on)) b.addEventListener(n, f);
  return {
    get heat() { return heat; }, get hint() { return more; }, get over() { return over || focus; },
    place(r, side, look = "") {
      if (light.dataset.look !== look) light.dataset.look = spill.dataset.look = look;
      if (r && (r[2] < 8 || r[3] < 8 || r[0] > innerWidth - 8 || r[1] > innerHeight - 8)) r = null; const key = r ? r.map(Math.round).join() : ""; if (key === was) return; was = key; b.hidden = !r; if (!r) { over = focus = false; rest(); return; } r = key.split(",").map(Number);
      const [x0, y0, x1, y1] = r; for (const e of [b, light, spill]) Object.assign(e.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
      plate.dataset.side = side ?? (y0 > Math.max(60, innerHeight * 0.22) ? "over" : "under"); /* what hangs near the top keeps its plate below */ middle = (x0 + x1) / 2; if (over || focus) aim();
    },
    update(dt) { const to = over || focus ? 1 : asked, extra = over || focus ? 0 : asked; if (more !== extra) { more += (extra - more) * Math.min(1, dt * 9); if (Math.abs(extra - more) < 0.004) more = extra; spill.hidden = !more; spill.style.opacity = more; } heat += (to - heat) * Math.min(1, dt * 9); if (Math.abs(to - heat) < 0.004) heat = to; if (light.hidden !== !heat) light.hidden = !heat; if (heat !== shown) light.style.opacity = shown = heat; },
    dispose() { rest(); b.remove(); light.remove(); spill.remove(); },
  };
}
