// The sheet that says what is here: the help ("?") and the list of themes (/themes). It is a page of its own above the scene, not a drawing in it, so that it can be
// scrolled, clicked and read aloud. Which rows it has, and the keys, belong to keys.js. How it looks in each theme: guide.css.
//
//   const guide = createGuide(input);
//   guide.show(list, { at(i), take(i), close() })    list: { name, title, items, at, query, note }   the same list again only moves the light
//       items: [{ part, what, how, command, keys, use, mark }]   part: the heading above the first of its kind. use: false: it can only be read
//   A live list (`live: true`, the subagents) changes while it is open: its rows have a `key` and stay the same elements, so nothing flickers or loses its place. They may also have
//       doing: what is going on, side: short facts at the right, dim: it is over, stop: there is a button for that, armed: it was pressed once. hooks: stop(i), hold(on): a pointer is on the list
//   guide.hide()   guide.dispose()
import { picture } from "./cursor.js";

const el = (name, cls, text) => { const e = document.createElement(name); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const LINGER = 300; // ms: a click that was meant for the sheet must not fall through it onto something that asks

export function createGuide(input) {
  let last = null, cover = null, body = null, rows = [], shown = null, hooks = null, was = [NaN, NaN], on = false;
  const mouse = (kind, at, plain) => `url("data:image/svg+xml,${encodeURIComponent(picture(kind, document.documentElement.dataset.theme))}") ${at}, ${plain}`;
  const swallow = (e) => { e.stopPropagation(); if (e.type !== "wheel") e.preventDefault(); }; // the prompt keeps the keys
  const build = (list) => {
    cover = el("div", "guide"); cover.dataset.sheet = list.name; cover.style.setProperty("--point", mouse("point", "6 3", "default")); cover.style.setProperty("--press", mouse("press", "13 3", "pointer"));
    const sheet = el("section", "guide-sheet"), head = el("header"), find = el("p", "guide-find"), x = el("button", "guide-close", "Close"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", list.title); x.type = "button"; x.tabIndex = -1; x.title = "Escape"; head.append(el("h2", "", list.title), find, x);
    body = el("div", "guide-list"); body.id = "guide-list"; body.setAttribute("role", "listbox"); body.setAttribute("aria-label", list.title); sheet.append(head, body, el("footer")); cover.append(sheet);
    for (const n of ["pointerdown", "mousedown", "contextmenu"]) cover.addEventListener(n, swallow); cover.addEventListener("wheel", swallow, { passive: true });
    cover.addEventListener("click", (e) => { swallow(e); if (!hooks) return; const row = e.target.closest?.("[data-i]"); if (row && e.target.closest(".guide-stop")) hooks.stop?.(+row.dataset.i); else if (row) hooks.take(+row.dataset.i); else if (e.target === cover || e.target === x) hooks.close(); });
    cover.addEventListener("pointermove", (e) => { if (e.clientX === was[0] && e.clientY === was[1]) return; /* the list moved, not the pointer */ was = [e.clientX, e.clientY]; const row = e.target.closest?.("[data-i]"); if (row && hooks) hooks.at(+row.dataset.i); });
    const held = (e) => { const now = e.type !== "pointerleave" && !!e.target.closest?.(".guide-list"); if (now !== on) hooks?.hold?.((on = now)); }; for (const n of ["pointermove", "pointerdown", "pointerleave"]) cover.addEventListener(n, held);
    body.addEventListener("scroll", ends, { passive: true }); addEventListener("resize", ends); document.body.append(cover); input.setAttribute?.("aria-controls", "guide-list");
  };
  const fill = (list) => {
    let part = null; body.replaceChildren(); rows = list.items.map((item, i) => {
      if (item.part && item.part !== part) { part = item.part; const h = el("h3", "", part); h.setAttribute("role", "presentation"); body.append(h); }
      const row = el("div", `guide-row${item.use === false ? " only" : ""}`), words = el("div", "guide-words"), what = el("b", "", item.what); row.id = `guide-${i}`; row.dataset.i = i; row.setAttribute("role", "option"); if (item.mark) what.append(el("i", "", item.mark)); words.append(what); if (item.how) words.append(el("span", "", item.how)); row.append(words);
      if (item.command) row.append(el("code", "", item.command)); if (item.keys) row.append(el("kbd", "", item.keys)); body.append(row); return row;
    });
    if (!rows.length) body.append(el("p", "guide-none", (!list.query && list.none) || "Nothing matches"));
  };
  // ---- a live list: the same row for the same key, and only what is new in it is written
  const put = (e, text) => { if (e.textContent !== (text ?? "")) e.textContent = text ?? ""; }, live = new Map();
  const make = () => {
    const row = el("div", "guide-row agent"), words = el("div", "guide-words"), what = el("b"), name = el("span", "guide-name"), mark = el("i"), doing = el("span", "guide-doing"), how = el("span", "guide-how"), side = el("small"), stop = el("button", "guide-stop");
    row.setAttribute("role", "option"); stop.type = "button"; stop.tabIndex = -1; what.append(name, mark); words.append(what, doing, how); row.append(words, side, stop); return { row, name, mark, doing, how, side, stop };
  };
  const refill = (list) => {
    const seen = new Set(), old = body.scrollTop; body.querySelector(".guide-none")?.remove(); rows = list.items.map((x, i) => {
      seen.add(x.key); if (!live.has(x.key)) live.set(x.key, make()); const r = live.get(x.key), { row } = r; row.id = `guide-${i}`; row.dataset.i = i; row.dataset.state = x.state; row.classList.toggle("only", x.use === false); row.classList.toggle("dim", !!x.dim); row.classList.toggle("open", !!x.open);
      put(r.name, x.what); put(r.mark, x.mark); put(r.doing, x.doing); put(r.how, x.how); put(r.side, x.side); r.stop.hidden = !x.stop; put(r.stop, x.armed ? "Press again" : "Stop"); r.stop.classList.toggle("armed", !!x.armed); r.stop.setAttribute("aria-label", x.armed ? `Press again to stop ${x.what}` : `Stop ${x.what}`);
      if (body.children[i] !== row) body.insertBefore(row, body.children[i] ?? null); return row;
    });
    for (const [k, r] of live) if (!seen.has(k)) { r.row.remove(); live.delete(k); } if (!rows.length) body.append(el("p", "guide-none", list.query ? "Nothing matches" : list.none)); body.scrollTop = old;
  };
  const ends = () => { if (!body) return; const { scrollTop: y, clientHeight: h, scrollHeight: all } = body; body.classList.toggle("above", y > 4); body.classList.toggle("below", y + h < all - 4); };
  const hide = () => {
    if (!cover) return; removeEventListener("resize", ends); const old = cover; cover = body = null; rows = []; shown = hooks = null; on = false; live.clear(); old.classList.add("leave"); old.setAttribute("aria-hidden", "true"); setTimeout(() => old.remove(), LINGER); input.removeAttribute?.("aria-controls"); input.removeAttribute?.("aria-activedescendant");
  };
  return {
    show(list, to) {
      if (cover && cover.dataset.sheet !== list.name) hide(); if (!cover) build(list); hooks = to;
      const moved = shown !== list.items, chosen = list.items[list.at]; if (moved) { shown = list.items; if (list.live) refill(list); else { fill(list); body.scrollTop = 0; } ends(); } const title = cover.querySelector("h2"); if (title.textContent !== list.title) title.textContent = list.title;
      cover.querySelector(".guide-find").textContent = list.query || "Type to search"; cover.querySelector(".guide-find").classList.toggle("typed", !!list.query); cover.querySelector("footer").textContent = list.note ?? "";
      rows.forEach((r, i) => { const on = i === list.at; r.classList.toggle("on", on); r.setAttribute("aria-selected", String(on)); }); const now = rows[list.at]; if (!now) return void input.removeAttribute?.("aria-activedescendant"); input.setAttribute?.("aria-activedescendant", now.id);
      if (list.live && last === chosen?.key) return; last = chosen?.key; /* new facts do not scroll a list that is being read */ if (list.at === 0) body.scrollTop = 0; else now.scrollIntoView?.({ block: "nearest" });
    },
    hide, dispose() { hide(); document.querySelectorAll(".guide.leave").forEach((e) => e.remove()); },
  };
}
