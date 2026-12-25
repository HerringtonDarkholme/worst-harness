// A few words at the thing they speak about: a small label like the others of that world, for some seconds. It takes no click, and it is quiet: at first glance one sees the world and the conversation, at the second the label.
//   notes.show(kind, text)   notes.hide(kind)   notes.clear()   notes.now   notes.where the rectangle of the label, for tests
// It never lies on the conversation or on anything that can be pressed. Where there is no free place beside the thing, there is no label.
// The light of the switch of the worlds ("place") comes and goes while its label stands there: src/breath.js.
// Where a thing is, the theme says itself: its own `pick` is asked, point by point, with a little time in each picture (seek). A thing that a theme does not show gets no sentence there.
import * as THREE from "three"; const el = (name, cls) => Object.assign(document.createElement(name), { className: cls }), ray = new THREE.Raycaster(), spot = new THREE.Vector2(), BUDGET = 2.5, STEP = 26; // ms in a picture; px between two points
const IS = { // which answer of `pick` belongs to a kind
  effort: (c) => c.name === "effort", model: (c) => c.name === "model", fast: (c) => c.name === "haste", ask: (c) => c.name === "answer" && c.payload?.choice === "allow", crew: (c) => c.name === "visit" && !!c.payload?.id, back: (c) => c.name === "home" || (c.name === "visit" && c.payload && c.payload.id === null),
  full: (c) => c.name === "rest" || c.over === "context" || c.over === "well", goal: (c) => c.over === "goal" || c.name === "goal" || c.payload?.from === "goal", question: (c) => c.name === "pick" && c.payload?.index !== undefined, shell: (c) => c.name === "shells", queue: (c) => c.name === "unqueue", undo: (c) => c.name === "rewind", plan: (c) => c.name === "answer" && c.payload?.choice === "allow" };
const FIRST = { tower: ([, b, c]) => [c + 5, b - 14], cockpit: ([, b, c, d], w, h) => [c + 9, (b + d - h) / 2], kitchen: ([a, , c, d], w, h) => [Math.max(8, (a + c - w) / 2), d - h * 0.3] }; // where the label at the switch lies best: here the list of tasks begins right under the bowl; in the car the words fade out below the mirror, and beside the pod there never are any; in the kitchen the book lies close under the lamp
const OPEN = { tree: ["tree"], season: ["next", "her"], cockpit: ["words"] }; // what a label may lie on although it can be pressed: the open air and the trunk of the tree, and the picture where a press anywhere turns the page. "words": the edge of the sheet reaches up to the switch, its lines do not
/** What a theme says lies at a point of the window. */
export const at = (x, y) => {
  const T = window.skin?.theme, P = T?.parts; try { if (T?.probe) return T.probe({ clientX: x, clientY: y }); if (!P?.car?.pick) return null; ray.setFromCamera(spot.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), T.camera); const near = P.car.pick(ray, T.camera, [innerWidth, innerHeight]); if (near) return near.name === "screen" ? null : near; if (P.heading.pick(ray)) return { name: "home" }; return P.glass.pick(ray); } catch { return null; }
};
const corners = () => { const T = window.skin?.theme, c = T?.parts?.car?.seen?.("centre", T.camera, [innerWidth, innerHeight])?.corners; return c ? [Math.min(...c.map((p) => p[0])), Math.min(...c.map((p) => p[1])), Math.max(...c.map((p) => p[0])), Math.max(...c.map((p) => p[1]))] : null; }; // in the car the subagents drive on their screen
export const known = () => { const all = {}; for (let y = 6; y < innerHeight; y += 14) for (let x = 6; x < innerWidth; x += 14) { const c = at(x, y); if (!c) continue; for (const k in IS) if (IS[k](c)) (all[k] ??= [x, y, x, y]).splice(0, 4, Math.min(all[k][0], x), Math.min(all[k][1], y), Math.max(all[k][2], x), Math.max(all[k][3], y)); } return all; }; // for tests

/** In a world whose picture has depth the thing itself moves with the head, and the label goes with it. Where it stands now, in window pixels; elsewhere null: a label that trembles with the car could not be read. */
const drift = () => document.documentElement.dataset.theme === "season" ? window.skin?.theme?.parts?.world?.thing?.() ?? null : null;
const STAY = 5.2; // s; the label at the switch stays until it is taken away (src/agent.js)
/** The switch of the worlds: every theme has one of its own, and lays a real button over it (engine/door.js). */
export const doorway = () => { const d = [...document.querySelectorAll("button.door")].find((b) => !b.hidden); if (!d) return null; const r = d.getBoundingClientRect(); return r.width ? [r.left, r.top, r.right, r.bottom] : null; };

/** Looks for a kind, a few points at a time; go() gives its rectangle, null when it is nowhere, undefined while it still looks. */
export const seek = (kind) => { const page = sheet(), within = ([x, y]) => !!page && x > page[0] && x < page[2] && y > page[1] && y < page[3]; // what stands in the conversation says itself what it is
  const hit = (x, y) => { const c = at(x, y); return !!c && IS[kind](c); }, points = []; for (let y = STEP / 2, j = 0; y < innerHeight; y += STEP, j++) for (let x = STEP / 2 + (j % 2) * STEP / 2; x < innerWidth; x += STEP) points.push([x, y]); let i = 0;
  const edges = (x, y) => { const c = at(x, y); if (c?.at?.length === 4) return c.at; const far = (dx, dy) => { let n = 0; while (n < 160 && hit(x + dx * (n + 1) * 5, y + dy * (n + 1) * 5)) n++; return n * 5; }; return [x - far(-1, 0), y - far(0, -1), x + far(1, 0), y + far(0, 1)]; };
  return () => { if (kind === "place") return doorway(); if (kind === "crew") { const c = corners(); if (c) return c; } for (const end = performance.now() + BUDGET; i < points.length && performance.now() < end; i++) if (!within(points[i]) && hit(...points[i])) return edges(...points[i]); return i < points.length ? undefined : null; };
};

/** The rectangle of the conversation. The painted worlds know it in the window; in the others the sheet of the words is seen by the camera. */
const sheet = () => { try { const T = window.skin?.theme, g = T?.parts?.glass; if (!g) return null; if (T.box?.x1) return [T.box.x0, T.box.y0, T.box.x1, T.box.y1]; if (Array.isArray(g.area)) return g.area; const m = g.mesh, [a, b] = [[-0.5, 0.5], [0.5, -0.5]].map(([u, v]) => new THREE.Vector3(u, v, 0).applyMatrix4(m.matrixWorld).project(T.camera)); return [(a.x + 1) / 2 * innerWidth, (1 - a.y) / 2 * innerHeight, (b.x + 1) / 2 * innerWidth, (1 - b.y) / 2 * innerHeight]; } catch { return null; } };

export function createNotes() {
  const box = el("div", "note"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches; box.setAttribute("role", "status"); let now = null, rect = null, look = null, age = 0, stood = 0, again = 0, put = null, from = null, by = [0, 0], crossed = 0;
  const pressed = (x, y) => { const c = at(x, y); return (c?.name && c.name !== "chat" && !OPEN[document.documentElement.dataset.theme]?.includes(c.name)) || !!document.elementFromPoint(x, y)?.closest("button:not(.door), input, textarea, a"); };
  const free = (x, y, w, h, page) => { if (x < 8 || y < 8 || x + w > innerWidth - 8 || y + h > innerHeight - 8 || (page && x < page[2] + 6 && x + w > page[0] - 6 && y < page[3] + 6 && y + h > page[1] - 6)) return false; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 2; j++) if (pressed(x + w * i / 6, y + h * j / 2)) return false; return true; };
  /** Beside the thing: under it, over it, at its sides, then a little farther away. */
  const place = () => { const [a, b, c, d] = rect, w = box.offsetWidth, h = box.offsetHeight, mx = (a + c) / 2 - w / 2, my = (b + d) / 2 - h / 2, page = sheet(), side = (v) => Math.max(8, Math.min(innerWidth - w - 8, v)); const first = now === "place" && FIRST[document.documentElement.dataset.theme]?.(rect, w, h), open = !!OPEN[document.documentElement.dataset.theme]?.includes("words"); if (first && free(...first, w, h, open ? null : page)) return { x: first[0], y: first[1], open }; for (const gap of [7, 3, 16, 30, 48, 70]) for (const [x, y] of [[side(mx), d + gap], [side(mx), b - h - gap], [side(c - w), d + gap], [side(c - w), b - h - gap], [c + gap, my], [a - w - gap, my], [c + gap, d - h + 3], [a - w - gap, d - h + 3], [c + gap, d], [a - w - gap, d], [c + gap, b - h], [a - w - gap, b - h]]) if (free(x, y, w, h, page)) return { x, y }; if (d - b > h * 2.4) for (const up of [2, 14, 28]) for (const x of [mx, a, c - w]) if (free(side(x), d - h - up, w, h, page)) return { x: side(x), y: d - h - up }; /* a large thing: at its own foot */ return null; };
  return {
    get now() { return now; }, get where() { return put && now ? [put.x + by[0], put.y + by[1], put.x + by[0] + box.offsetWidth, put.y + by[1] + box.offsetHeight] : null; }, show(kind, text) { now = kind; rect = put = null; age = stood = 0; look = seek(kind); box.textContent = text; box.dataset.kind = kind; if (!box.isConnected) document.body.append(box); box.dataset.on = "no"; }, hide(kind) { if (now === kind) this.clear(); }, /** Another world: what was said belongs to the last one. */ moved() { this.clear(); }, clear() { now = look = null; box.dataset.on = "no"; },
    update(dt) {
      if (!now) return; age += dt; if (look) { const found = look(); if (found === undefined) return; look = null; if (!found) return void (now === "place" || age > 6 ? this.clear() : (look = seek(now))); rect = found; put = place(); from = now === "place" ? drift() : null; by = [0, 0]; again = 0.3; crossed = 0; if (!put && now !== "place") return void this.clear(); }
      stood += dt; if (stood > STAY && now !== "place") { box.dataset.on = "no"; if (stood > STAY + 0.8) this.clear(); return; }
      if (from) { const to = drift(), fine = window.devicePixelRatio || 1; if (to) by = [0, 1].map((i) => Math.round((to[i] - from[i]) * fine) / fine); }
      if ((again -= dt) < 0) { again = 0.3; if (now === "place") rect = doorway() ?? rect; const clear = put && free(put.x + by[0], put.y + by[1], box.offsetWidth, box.offsetHeight, put.open ? null : sheet());
        // Something lies there now. A sentence goes away for good. The label at the switch lets it pass, an arm in the kitchen for example; what stays longer sends it away, and it looks for another place
        if (clear) crossed = 0; else if (now !== "place") put = null; else if (put) { if ((crossed += 0.3) > 1.4) { put = null; crossed = 0; again = 0.9; } } else { put = place(); from = drift(); by = [0, 0]; } }
      if (put) box.style.transform = `translate(${Math.round(put.x) + by[0]}px, ${Math.round(put.y) + by[1]}px)`; box.dataset.on = put ? "yes" : "no";
    },
  };
}
