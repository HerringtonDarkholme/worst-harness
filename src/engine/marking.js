// The mouse on the words of the conversation, the same in every theme: draw over words to mark them, press twice for a word, three times for a paragraph. The words themselves are in text.js, the copying in marks.js.
//   const marking = createMarking({ root, scroll(rows), focus() });   marking.text   what is marked, as it was written, or ""     marking.clear()     marking.take(what)   the text behind a "Copy" that was pressed
// A press without a move stays what it was: links, tool calls and Season's click to go on work as before. What stands in front of the words (a lever, a dial) goes first. A finger scrolls, it marks nothing.
import { pointed } from "./pointed.js";
import { sheets } from "./marks.js";
const FAR = 4, ON_WORDS = new Set([undefined, null, "unfold", "follow", "copy.text", "newest", "first", "next", "on", "press"]);
export function createMarking({ root, scroll = () => {}, focus = () => {} }) {
  if (!root?.getBoundingClientRect || !globalThis.addEventListener) return { text: "", clear() {}, copied: () => false, take: () => "", update() {}, dispose() {} };
  let from = null, sheet = null, busy = false, skip = false, last = null, looked = 0, step = 0; const box = () => root.getBoundingClientRect();
  const free = () => { const c = pointed.control; return !c || ((c.line || ON_WORDS.has(c.name)) && !c.grip); }, here = (e) => e.target instanceof Element && root.contains(e.target) && !e.target.closest("button, a, input, select, dialog, [role=dialog], .guide");
  const find = (x, y) => { const b = box(); for (const s of sheets) { const p = s.at(x, y, b); if (p?.on) return [s, p]; } return null; };
  let gone = 0; const clear = () => { sheet?.mark(null); sheet = null; gone = 0; }; // gone: copied with Ctrl+C, the mark is still to be seen this long, but counts no more
  const down = (e) => {
    skip = false; if (busy) return; from = null; if (e.button !== 0 || e.pointerType === "touch" || !here(e)) return; const got = free() && !["copy.text", "newest", "first"].includes(pointed.control?.name) ? find(e.clientX, e.clientY) : null; if (e.detail < 2 && !twice(e)) clear(); if (got) from = { sheet: got[0], at: got[1], x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  let past = null; const twice = (e) => { const again = !!past && e.timeStamp - past.t < 500 && Math.hypot(e.clientX - past.x, e.clientY - past.y) < 6; past = { t: e.timeStamp, x: e.clientX, y: e.clientY }; return again; };
  const move = (e) => {
    last = { x: e.clientX, y: e.clientY, touch: e.pointerType === "touch", in: here(e) }; looked = 0; if (!busy) { const got = last.in && !last.touch && !e.buttons && free() ? find(last.x, last.y) : null; pointed.words = !!got && !got[0].brief; }
    if (!from || e.pointerId !== from.id) return; if (!busy) { if (!(e.buttons & 1)) return void (from = null); if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < FAR) return; if (sheet && sheet !== from.sheet) clear(); busy = true; gone = 0; sheet = from.sheet; focus(); } draw();
  };
  const draw = () => { const p = sheet?.at(last.x, last.y, box()); if (p) sheet.mark(from.at, p, true); return p; };
  const up = (e) => { if (!busy || e.pointerId !== from?.id) return; const p = e.type === "pointerup" ? sheet.at(e.clientX, e.clientY, box()) : null; if (p) sheet.mark(from.at, p); else sheet.rest(); busy = false; from = null; if (!sheet.marked) clear(); skip = true; setTimeout(() => (skip = false), 60); };
  // The second and third press of the same hand. The first one did what it does; a line that opens or a link is not a place for it.
  const press = (e) => { if (e.detail < 2 || e.button !== 0 || !from || from.at.call || pointed.control?.name || from.sheet.brief) return; const got = from.sheet.around(from.at, e.detail > 2); if (!got) return; if (sheet && sheet !== from.sheet) clear(); gone = 0; sheet = from.sheet; sheet.mark(...got); focus(); };
  const click = (e) => { if (skip || (e.detail > 1 && sheet && here(e))) { skip = false; e.stopImmediatePropagation(); e.preventDefault(); } };
  const on = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["mousedown", press], ["click", click]]; for (const [n, f] of on) addEventListener(n, f, true); // before the theme hears of it
  return {
    get text() { return gone ? "" : sheet?.marked ?? ""; }, get busy() { return busy; }, sheets, clear, /** "Copied" stands at the mark for a moment. False when nothing is marked. */ copied(once) { if (!sheet) return false; if (once) gone = 1.4; sheet.copy("mark"); return true; }, take(what) { for (const s of sheets) { const t = s.copy(what); if (t) return t; } return ""; },
    update(dt) {
      if (gone && (gone -= dt) <= 0) clear();
      if (busy) { step += dt; if (step > 0.05) { step = 0; const p = draw(); if (p?.past) { scroll(p.past); } } return; }
      if (last && (looked -= dt) <= 0) { looked = 0.25; const over = last.in && !last.touch && free(), b = box(); for (const s of sheets) s.point(over ? last.x : null, last.y, b); }
    },
    dispose() { for (const [n, f] of on) removeEventListener(n, f, true); pointed.words = false; clear(); },
  };
}
