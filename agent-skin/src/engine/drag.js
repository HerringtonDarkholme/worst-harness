// Controls that are moved by hand: a lever is pulled, a dial is turned. A theme's pick() adds a `grip` to such a control:
//   { name: "effort", hint, over, grip: { kind: "slide", from: [x, y], to: [x, y], values: [{ value, label }], at: 2 } }
//   { name: "mode",   hint, over, grip: { kind: "turn", center: [x, y], step: radians, values, at } }
// from / to: where the grip is on the screen, in client pixels, at the first and at the last notch. step: the turn between two
// notches, clockwise on the screen when positive. at: the notch it is on now.
// While it is held the part follows the hand, and nothing is set yet: only letting go sets the notch it is on. So a dial can be
// turned past "Auto" without ever switching to it. Escape, or losing the pointer, puts it back. A press without a move is a tap and
// does what a click did before, so nothing that worked stops working.
// tap(e, on): `on` is what lay under the pointer when the button went down (undefined when no button went down, null when nothing lay there). That is what counts, not
// what lies there at the release: the view may have moved in between. A hand that slid off before letting go wanted nothing.
const NEAR = 5, OFF = 24, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function createDrag({ root, pick, act, tap, move = () => {}, notch = () => {}, scroll }) {
  let held = null, kept = null, skip = false, down_ = null;
  const angle = (g, x, y) => Math.atan2(y - g.center[1], x - g.center[0]);
  const place = (h, x, y) => {
    const g = h.grip, last = g.values.length - 1;
    if (g.kind === "slide") { const dx = g.to[0] - g.from[0], dy = g.to[1] - g.from[1]; return clamp(g.at + (((x - h.x) * dx + (y - h.y) * dy) / Math.max(1, dx * dx + dy * dy)) * last, 0, last); }
    // Turned bit by bit, so that it can go round past the half turn; too close to the middle there is no angle to read.
    if (Math.hypot(x - g.center[0], y - g.center[1]) > 6) { const a = angle(g, x, y); if (h.angle !== null) h.turned += Math.atan2(Math.sin(a - h.angle), Math.cos(a - h.angle)); h.angle = a; }
    return clamp(g.at + h.turned / g.step, 0, last);
  };
  const report = (h) => { const i = Math.round(h.pos); if (i !== h.notch) { h.notch = i; notch(h.name, i); } move({ name: h.name, over: h.over, pos: h.pos, notch: i, label: h.grip.values[i].label }); };
  const drop = () => { if (!held) return; const h = held; held = null; if (h.moved) move({ name: h.name, over: h.over, pos: null }); };
  const down = (e) => {
    if (held || (e.button ?? 0) !== 0) return; skip = false; const c = pick(e) ?? null, g = c?.grip; down_ = { on: c, x: e.clientX, y: e.clientY };
    if (g?.values.length > 1) { kept = null; held = { ...c, id: e.pointerId, x: e.clientX, y: e.clientY, pos: g.at, notch: g.at, angle: g.kind === "turn" && Math.hypot(e.clientX - g.center[0], e.clientY - g.center[1]) > 6 ? angle(g, e.clientX, e.clientY) : null, turned: 0, moved: false }; }
    else if (!c && scroll && e.pointerType !== "mouse") held = { id: e.pointerId, x: e.clientX, y: e.clientY, words: true, moved: false };
    if (held) root.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    const h = held; if (!h || e.pointerId !== h.id) return;
    if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < NEAR) return; h.moved = true;
    if (h.words) { scroll(e.clientY - h.y); h.y = e.clientY; return; }
    h.pos = place(h, e.clientX, e.clientY); report(h);
  };
  const up = (e) => {
    const h = held; if (!h || e.pointerId !== h.id) return; if (!h.moved) { held = null; return; } // a tap: the click that follows does it
    skip = true; held = null; if (h.words) return; const i = h.notch;
    if (i === h.grip.at) return move({ name: h.name, over: h.over, pos: null });
    // It stays on its notch until the agent says what is set now. If nothing comes it goes back, which is the truth.
    kept = { name: h.name, over: h.over, left: 4 }; move({ name: h.name, over: h.over, pos: i, notch: i, label: h.grip.values[i].label }); act(h.name, { value: h.grip.values[i].value });
  };
  const cancel = (e) => { if (held && e.pointerId === held.id) drop(); };
  // Allow, Always and Deny are pressed and let go on the same one. Nothing is allowed by a hand that slid onto it, or off it.
  const sameAnswer = (on, e) => { if (on?.name !== "answer") return true; const to = pick(e); return to?.name === "answer" && to.payload?.choice === on.payload?.choice; };
  const click = (e) => { const d = down_; down_ = null; if (skip) { skip = false; return; } tap(e, !d || !e.detail ? undefined : Math.hypot(e.clientX - d.x, e.clientY - d.y) > OFF || !sameAnswer(d.on, e) ? null : d.on); };
  const key = (e) => { if (e.key === "Escape" && held?.moved && !held.words) { skip = true; drop(); e.preventDefault(); e.stopImmediatePropagation(); } }; // not the agent's Escape
  const on = [["pointerdown", down], ["pointermove", onMove], ["pointerup", up], ["pointercancel", cancel], ["lostpointercapture", cancel], ["click", click]];
  for (const [n, f] of on) root.addEventListener(n, f); globalThis.addEventListener?.("keydown", key, true); if (root.style) root.style.touchAction = "none";
  return {
    /** What is under a pointer; test/controls.mjs asks every place of the page */ pick,
    get held() { return held?.moved && !held.words ? held.name : null; },
    settled(name) { if (kept?.name === name) { move({ name, over: kept.over, pos: null }); kept = null; } }, // the agent reported this control's value
    update(dt) { if (kept && (kept.left -= dt) < 0) { const k = kept; kept = null; move({ name: k.name, over: k.over, pos: null }); } },
    dispose() { for (const [n, f] of on) root.removeEventListener(n, f); globalThis.removeEventListener?.("keydown", key, true); },
  };
}
