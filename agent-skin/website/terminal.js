// What stands in the window of the terminal (window.js). Sharp letters on almost black, as in the opening of the film: comments white and strong, the command green.
//   const t = createTerminal(canvas)   t.show(rows, play, done)  every row has its place from the first picture on. play: the first one stands at once, the others up to the choice are typed in about two seconds, and what the command prints comes line by line. done: all of it stands
//   t.busy   t.skip()   t.marked   t.mark(i)  the mark before a line of the choice   t.places()  where these lines are   t.take()  the marked one is chosen
//   t.say(words)  other words in the small row   t.type(key)  what the person types   t.fit()  the window has another size   t.picture()  the screen as a canvas, for the change   t.stop()
// It paints when something changes on it: a letter, a row, the cursor.
import { LOOK } from "./look.js";
const COLS = 40, SMALL = 0.62, BLINK = 0.53, FIRST = 0.35, PAUSE = 0.17, LETTER = { "#": 0.0125, $: 0.034 }, PRINT = { "=": 0.33, "!": 0.75 }; /* seconds before such a line is printed, whole */

export function createTerminal(canvas) {
  const g = canvas.getContext("2d", { alpha: false }); let rows = [], keys = [], count = Infinity, over = null, run = 0, clock = 0, lit = true, px = 24, wide = 14, high = 36, left = 40, top = 60, k = 1, here = [0, 0, 0, 0], own = "", marked = 0, taken = false, lines = [];
  const face = (weight, size = px) => `${weight} ${size}px ${LOOK.face}`, kind = (l) => l[0], shown = (i) => { if (count === Infinity) return Infinity; let n = 0; for (let j = 0; j < count; j++) if (keys[j][1] === i) n++; return keys.some((x) => x[1] === i) ? (n && PRINT[kind(rows[i])] ? Infinity : n) : Infinity; };
  const size = () => { k = devicePixelRatio; const E = canvas.parentElement, W = Math.round(E.clientWidth * k), H = Math.round(E.clientHeight * k); if (W < 40 || H < 40) return; if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } left = Math.round(W * 0.036); px = Math.min((W - left * 2) / COLS / 0.602, (H - left) / (rows.length + 0.4) / LOOK.high, 44 * k); g.font = face(LOOK.weight); wide = Math.max(4, Math.round(g.measureText("M").width)); high = Math.round(px * LOOK.high); top = Math.round((H - rows.length * high) / 2 + high * 0.72); };
  const write = (row, col, words, color, weight = LOOK.weight) => { g.fillStyle = color; g.font = face(weight); [...words].forEach((c, i) => c !== " " && g.fillText(c, left + (col + i + 0.5) * wide, top + row * high)); }; // every letter stands on a whole point of the screen
  /** The mark of the choice, and the tick once it is taken: drawn, because not every even face has these signs */
  const sign = (row) => { const x = left + wide * 0.34, y = top + row * high - px * 0.33, s = px * 0.23; g.beginPath(); if (taken) { g.moveTo(x - s * 0.7, y + s * 0.1); g.lineTo(x + s * 0.05, y + s * 0.85); g.lineTo(x + s * 1.4, y - s * 0.95); } else { g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); } g.strokeStyle = LOOK.green; g.lineWidth = px * 0.12; g.lineCap = g.lineJoin = "round"; g.stroke(); };
  const paint = () => {
    g.fillStyle = LOOK.paper; g.fillRect(0, 0, canvas.width, canvas.height); g.textAlign = "center"; g.textBaseline = "alphabetic"; let at = null, one = -1; lines = [];
    rows.forEach((l, i) => { const n = shown(i), words = l.slice(2), some = [...words].slice(0, n).join("");
      if (kind(l) === "#") { if (n) { write(i, 0, "#", LOOK.grey, LOOK.strong); write(i, 2, some, LOOK.white, LOOK.strong); } if (n && n !== Infinity) at = [i, 2 + some.length]; if (over && !at && i === 0) at = [0, 2 + words.length]; }
      else if (kind(l) === "$") { if (n) { write(i, 0, LOOK.prompt, LOOK.grey); write(i, LOOK.prompt.length, some, LOOK.green); if (n !== Infinity) at = [i, LOOK.prompt.length + some.length]; } }
      else if (PRINT[kind(l)]) { if (n) { const fun = kind(l) === "!"; write(i, 0, words, fun ? LOOK.green : LOOK.white, fun ? LOOK.strong : LOOK.weight); if (over) at = [i + 1, 0]; } }
      else if (kind(l) === ">") { const on = ++one === marked; lines.push(i); if (on) sign(i); write(i, 2, words + (on && own ? ` ${own}` : ""), on ? LOOK.white : LOOK.grey); if (on && !over) at = [i, 2 + words.length + (own ? own.length + 1 : 0) + 1]; }
      else if (kind(l) === "-") { g.font = face(LOOK.weight, px * SMALL); g.fillStyle = LOOK.grey; g.textAlign = "left"; g.fillText(l.slice(1), left, top + i * high); g.textAlign = "center"; } });
    at ??= [0, 0]; here = [left + at[1] * wide, top + at[0] * high - Math.round(px * 0.94), wide, Math.round(px * 1.2)]; if (lit) cursor();
  }, cursor = () => { g.fillStyle = lit ? LOOK.white : LOOK.paper; g.fillRect(...here); }; // it blinks by itself, nothing else is painted for it
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, tick = () => { clearInterval(clock); lit = true; paint(); if (!still && !over) clock = setInterval(() => { lit = !lit; if (!document.hidden) cursor(); }, BLINK * 1000); }, all = () => { run++; count = Infinity; const f = over; over = null; tick(); f?.(); };
  return {
    show(list, play, done) { rows = list; over = done; size(); keys = []; if (!play) return all(); let s = 11, t = FIRST; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; list.forEach((l, i) => { const step = LETTER[kind(l)]; if (PRINT[kind(l)]) return void keys.push([t += PRINT[kind(l)], i]); if (!i || !step) return; for (const c of l.slice(2)) { keys.push([t, i]); t += step * (0.7 + 0.6 * r()) * (c === " " ? 1.3 : 1); } t += PAUSE; });
      count = 0; tick(); const mine = ++run, t0 = performance.now(), step = () => { if (mine !== run) return; const now = (performance.now() - t0) / 1000; let n = count; while (n < keys.length && keys[n][0] <= now) n++; if (n !== count) { count = n; if (n === keys.length) return all(); paint(); } requestAnimationFrame(step); }; requestAnimationFrame(step); },
    fit() { size(); paint(); }, get grid() { return [Math.max(1, Math.floor((canvas.width - left * 2) / wide)), Math.max(1, Math.floor(canvas.height / high))]; }, get busy() { return !!over; }, skip: () => over && all(),
    get marked() { return marked; }, mark(i) { if (i === marked || taken) return; marked = i; own = ""; over ? paint() : tick(); }, take() { taken = true; own = ""; over ? all() : tick(); }, /** In points of the window: [left, top, width, height] */ places: () => lines.map((i) => [left / k, (top + i * high - px * 1.04) / k, (canvas.width - left * 2) / k, high / k]),
    /** It goes nowhere, as the row says */ type(key) { if (over || taken) return; own = key === "Backspace" ? own.slice(0, -1) : (own + key).slice(0, Math.max(0, this.grid[0] - (rows[lines[marked]]?.length ?? 0) - 3)); tick(); },
    say(words) { const l = `-${words}`; if (rows.at(-1) === l) return; rows = [...rows.slice(0, -1), l]; if (!over) tick(); },
    picture() { all(); lit = true; paint(); const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height; c.getContext("2d").drawImage(canvas, 0, 0); return c; }, stop() { clearInterval(clock); run++; },
  };
}
