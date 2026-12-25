// Two conversations on the one face of the limb: the main one, and that of a subagent while you visit it. Both are kept, one is seen. A list of all subagents can lie there for a moment too.
// What needs an answer from you is written in both, so nothing waits unseen. The rest of the main conversation goes on in its own place.
//   turn(on)  the other one comes    fill(tell)  writes it anew    hear(e)  whose event the next words come from    show(list)  a list instead, null: the words again
const PERSONAL = /^(gate\.ask|gate\.answer|plan\.show|plan\.end|ask|ask\.answer|form|form\.end|link|withdraw|notice|connection|files|mcp|draft|editor|queue\.back|keys|history)$/;
const FRONT = new Set(["mesh", "area", "row", "scrolled", "cell", "typing", "pick", "scroll", "unfold", "leap", "bring", "hold", "plain", "sheet"]), BOTH = new Set(["write", "menu", "note", "compose", "redraw"]), TALK = new Set(["add", "drop", "stream", "call", "settle"]);
/** make() gives a new sheet of words, see engine/text.js. leaf: where they lie. */
export function createPair({ make, leaf }) {
  const sheet = () => { const t = make(), map = t.mesh.material.map; t.mesh.children[0].visible = false; t.away = true; leaf.add(t.mesh); return { t, map }; }, own = sheet(); let guest = null, front = own, list = null, event = null, page = null, high = 0, shape = null, said = null;
  const sheets = () => [own, guest].filter(Boolean), see = () => { for (const s of sheets()) s.t.mesh.visible = s === front && !list; if (list) list.mesh.visible = true; page.map(list ? list.map : front.map); }, tall = (s) => { s.t.sheet.height = high; s.map.dispose(); s.t.redraw(); }, dress = (s) => { if (page.dress && s.t.mesh.material !== page.dress) { s.t.mesh.material.dispose(); s.t.mesh.material = page.dress; } };
  const here = () => front !== own && (!event || PERSONAL.test(event.type));
  const pair = {
    /** The face they are cut into, once it is there. */ on(p) { page = p; dress(own); see(); }, get map() { return front.map; }, get own() { return own.t; }, get guest() { return guest?.t ?? null; }, get visiting() { return front !== own; }, get list() { return list; }, hear(e) { event = e; },
    turn(on) { if (on && !guest) { guest = sheet(); dress(guest); if (high) tall(guest); if (shape) pair.lay(...shape); if (said) guest.t.menu(...said); } const to = on ? guest : own; if (to === front) return; const [from, at] = front.t.caret; to.t.write(front.t.prompt, at, from); front = to; see(); page.set({ turn: true }); },
    fill(tell) { guest.t.clear(); tell(); guest.t.typed = 1e9; },
    show(next) { if (list === next) return; if (list) { list.mesh.visible = false; list.mesh.removeFromParent(); } list = next; if (list) { list.mesh.material = page.dress; leaf.add(list.mesh); if (high) list.tall(high); if (shape) pair.lay(...shape); } see(); page.set({ turn: true }); },
    /** All of them get the same height in pixels, size and place. */ get high() { return high; }, tall(n) { high = n; sheets().forEach(tall); list?.tall(n); page.map(list ? list.map : front.map); }, lay(w, h, x, y) { shape = [w, h, x, y]; for (const m of [...sheets().map((s) => s.t.mesh), list?.mesh]) if (m) { m.scale.set(w, h, 1); m.position.set(x, y, 0); } },
    set away(on) { for (const s of sheets()) s.t.away = on; }, pick: (ray) => (list ? null : front.t.pick(ray)), update(dt, read, idle, zoom, small) { if (list) list.update(zoom); else front.t.update(dt, read, idle, zoom, small); },
    dispose() { for (const s of sheets()) { s.t.mesh.geometry.dispose(); s.t.dispose(); s.map.dispose(); s.t.mesh.material.dispose(); } },
  };
  return new Proxy(pair, {
    get(p, k) { if (k in p) return p[k]; const t = FRONT.has(k) ? front.t : own.t, v = t[k]; if (typeof v !== "function") return v; if (BOTH.has(k)) return (...a) => { if (k === "menu") said = a; guest?.t[k](...a); return own.t[k](...a); }; if (TALK.has(k)) return (...a) => { if (here()) front.t[k](...a); return own.t[k](...a); }; return v.bind(t); },
    set(p, k, v) { if (k in p) p[k] = v; else for (const s of sheets()) s.t[k] = v; return true; },
  });
}
