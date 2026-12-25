// The driver's hands: what the pointer is on, what it can do there, and how a part follows it while it is held.
//   const hands = createHands({ root, find, act, hold, detent, swipe, words, note, begin });   find(e): the control under e, or null
// The knob turns, the panes slide, the mirror is pulled up and down. The agent hears of a new value only when the hand lets go;
// the wheel turns the knob too, and lets go by resting.
import { createCursor } from "../../engine/cursor.js";
import { createDrag } from "../../engine/drag.js";

const ROW = 26, REST = 0.25, LOOK_AGAIN = 0.2; // px of pull for one session; seconds the wheel must rest; seconds between looks at a still pointer
const BEGIN = { name: "begin" }, LOOSE = { cursor: "grab" };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function createHands({ root, find, act, hold, detent, swipe, words, note, begin }) {
  const cursor = createCursor(root); let on = false, over = null, last = null, wheel = 0, dial = null, pull = null, stirred = 0, wait = 0, moved = -1e9;
  const follow = (m) => { hold(m); if (m.pos === null) stir(); else note({ hint: `${m.name === "effort" ? "Turn" : "Slide"} to set ${m.name}: ${m.label}` }); };
  // Something may have changed under a pointer that stands still: look there again for a while, since parts take time to arrive.
  const stir = (seconds = 3) => { stirred = Math.max(stirred, seconds); };
  const look = (e) => { last = e; over = on ? find(e) : null; if (on && !dial) note(over); };
  const down = (e) => { if (!on) return null; if (!over?.moving || e.clientX !== last?.clientX || e.clientY !== last?.clientY) look(e); /* what is lit under a resting pointer is what opens, also when another car has just come closer */ if (over?.grip && dial?.name === over.name) dial = null; pull = over?.over === "mirror" ? { y: e.clientY, far: over.cursor === "grab", moved: false, held: true } : null; return over; };
  const drag = createDrag({ root, act, move: follow, notch: detent, pick: down, scroll: words, tap(e, first) { if (!on) return begin(); if (pull?.moved) { pull = null; return; } look(e); const c = first === undefined ? over : first; /* what was under the pointer when the button went down counts: cars drive on, and the view moves */ act(c?.name, c?.payload); stir(); } });

  const onMove = (e) => {
    moved = performance.now(); if (drag.held) { last = e; return; } if (!pull?.held) { look(e); stir(0.6); return; }
    last = e; if (Math.abs(pull.y - e.clientY) > 5) pull.far = pull.moved = true; const by = Math.trunc((pull.y - e.clientY) / ROW); if (by) { swipe(by); pull.y -= by * ROW; }
  };
  const onUp = () => { if (pull) pull.held = false; stir(); }, onLeave = () => { if (drag.held || pull?.held) return; last = over = null; if (on) note(null); };
  const step = (dy) => { wheel += dy; if (Math.abs(wheel) < 60) return 0; const s = Math.sign(wheel); wheel = 0; return s; };
  const onWheel = (e) => {
    stir(); if (over?.over === "mirror") { const s = step(e.deltaY); if (s) swipe(s); return; } if (over?.name !== "effort" || !over.grip) return words(-e.deltaY / 2);
    const s = step(e.deltaY), v = over.grip.values; if (!s || drag.held) return; const was = dial ? dial.pos : over.grip.at, pos = clamp(was - s, 0, v.length - 1);
    dial = { name: over.name, at: !dial ? over.grip.at : dial.sent ? dial.pos : dial.at, pos, value: v[pos].value, left: REST }; follow({ name: over.name, pos, notch: pos, label: v[pos].label }); if (pos !== was) detent();
  };
  const letGo = () => { const { name } = dial; dial = null; follow({ name, pos: null }); };
  const events = [["pointermove", onMove], ["pointerup", onUp], ["pointercancel", onUp], ["pointerleave", onLeave]]; for (const [n, f] of events) root.addEventListener(n, f); root.addEventListener("wheel", onWheel, { passive: true });

  return {
    /** What is under a pointer; test/controls.mjs asks every place of the page */ find, get over() { return over; }, /** Somebody is moving the pointer, it does not just lie there. */ get alive() { return performance.now() - moved < 2500; }, get on() { return drag.held ?? over?.over ?? null; }, stir, start() { on = true; stir(); },
    settled(name) { drag.settled(name); if (dial?.sent && dial.name === name) letGo(); },
    update(dt) {
      drag.update(dt);
      if (dial && (dial.left -= dt) <= 0) { if (dial.sent || dial.pos === dial.at) letGo(); else { dial.sent = true; dial.left = 4; act(dial.name, { value: dial.value }); } }
      const held = !!drag.held || !!(pull?.held && pull.far); stirred -= dt; if (last && stirred > 0 && !held && (wait -= dt) < 0) { wait = LOOK_AGAIN; look(last); }
      cursor.show(!on ? BEGIN : pull?.held && pull.far ? LOOSE : over, held);
    },
    dispose() { drag.dispose(); for (const [n, f] of events) root.removeEventListener(n, f); root.removeEventListener("wheel", onWheel); },
  };
}
