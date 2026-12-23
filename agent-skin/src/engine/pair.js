// Two conversations in one place: the main one, and that of a subagent while you visit it (visit.js). Both are kept, one is seen. For themes whose words are a plane in their scene.
//   const glass = createPair({ own: createText(...), guest: () => createText(...), add(mesh) { scene.add(mesh); } });   from then on it is used like the text itself
//   glass.turn(on)  the other one comes     glass.fill(tell)  writes it anew     glass.hear(e)  whose event the next words come from; null when it is over     glass.guest  the second text, or null
// What needs an answer from you is written in both, so nothing waits unseen. The rest of the main conversation goes on in its own place.
const PERSONAL = /^(gate\.ask|gate\.answer|plan\.show|plan\.end|ask|ask\.answer|form|form\.end|link|withdraw|notice|connection|files|mcp|draft|editor|queue\.back|keys|history)$/;
const BOTH = new Set(["write", "menu", "note", "compose", "redraw"]), TALK = new Set(["add", "drop", "stream", "call", "settle"]), OWN = new Set(["keep", "restore", "clear", "quiet", "latest"]);

export function createPair({ own, guest: make, add }) {
  let guest = null, front = own, event = null, said = null, noted = null; add(own.mesh); const here = () => front !== own && (!event || PERSONAL.test(event.type));
  const pair = {
    get own() { return own; }, get guest() { return guest; }, get visiting() { return front !== own; }, hear(e) { event = e; },
    turn(on) {
      if (on && !guest) { guest = make(); add(guest.mesh); if (said) guest.menu(...said); if (noted !== null) guest.note(noted); } const to = on ? guest : own; if (to === front) return; const [at, from] = front.caret; to.write(front.prompt, from, at); const a = front.mesh, b = to.mesh; b.position.copy(a.position); b.quaternion.copy(a.quaternion); a.visible = false; b.visible = true; front = to;
    },
    /** The whole story at once: it is there, and is not typed out. */ fill(tell) { guest.clear(); tell(); guest.typed = 1e9; },
    update(...a) { front.update(...a); }, /* a method of its own, so that the guard sees it (guard.js) */ dispose() { own.dispose(); guest?.dispose(); },
  };
  return new Proxy(pair, {
    get(p, k) {
      if (k in p) return p[k]; const t = OWN.has(k) ? own : front, v = t[k]; if (typeof v !== "function") return v;
      if (BOTH.has(k)) return (...a) => { if (k === "menu") said = a; if (k === "note") noted = a[0]; guest?.[k](...a); return own[k](...a); }; if (TALK.has(k)) return (...a) => { if (here()) front[k](...a); return own[k](...a); }; return v.bind(t);
    },
    set(p, k, v) { front[k] = v; return true; },
  });
}
