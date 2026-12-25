// The words of a conversation glide to their new place when a line comes or goes; they never jump. For themes that draw the sheet themselves.
//   const glide = createGlide();   glide.update(dt, { text, top, high, line, still })   once per picture, after text.update: `text` is the sheet from text.js, it stands at `top` and is `high` pixels, a line is `line` pixels
//   glide.up, glide.low   how far the rows above and below `glide.at` still are from where they belong (all in pixels of the window; positive: further down)     glide.moving
//   glide.back(y)         where on the resting sheet the words belong that are drawn at y now: for clicks and marks
// A line at the end pushes all of them up. One that goes in the middle, such as an answered request, moves only what stands above it. Several in a row become one movement, and the words are never more than two lines behind.
// No glide: when the person scrolls, when the size or another sheet comes, at the start, and with reduced motion.
/** Rows of one entry that begin at the same letter (the lines of a tool call) are told apart by their order */
const named = (l) => { const seen = new Map(); return l.map(([of, n, y]) => { const m = seen.get(of) ?? seen.set(of, {}).get(of), i = (m[n] = (m[n] ?? 0) + 1); return [of, `${n} ${i}`, y]; }); };
const FAST = 21, LAG = 2, SMALL = 0.6; // FAST: 95 % of the way in 0.23 s

export function createGlide() {
  const S = { up: [0, 0], low: [0, 0] }; let old = null, at = 0, was = false;
  const stop = () => { S.up = [0, 0]; S.low = [0, 0]; }, ease = (s, dt) => { const [x, v] = s, e = Math.exp(-FAST * dt), j = (v + FAST * x) * dt; s[0] = (x + j) * e; s[1] = (v - FAST * j) * e; if (Math.abs(s[0]) < 0.05 && Math.abs(s[1]) < 1) s[0] = s[1] = 0; };
  return {
    get up() { return S.up[0]; }, get low() { return S.low[0]; }, get at() { return at; }, get moving() { return was; }, stop,
    back(y) { return !was ? y : y - S.low[0] >= at ? y - S.low[0] : Math.min(y - S.up[0], at - 0.01); },
    /** True while the picture has to be drawn, also for the one in which the words arrive */
    update(dt, { text, top, high, line, still = false }) {
      const k = high / text.sheet.height, key = `${Math.round(high)} ${Math.round(line * 4)}`, now = { text, key, scrolled: text.scrolled, rows: named(text.places).map(([of, n, y]) => [of, n, top + y * k]) };
      if (still || !old || old.text !== text || old.key !== key || old.scrolled !== now.scrolled) stop();
      else {
        const both = now.rows.map((q) => [q[2], old.rows.find((o) => o[0] === q[0] && o[1] === q[1])]).filter(([, o]) => o).map(([y, o]) => [o[2] - y, y]);
        if (both.length) {
          const a = both[0][0], b = both.at(-1)[0];
          if (Math.abs(a) > SMALL || Math.abs(b) > SMALL) {
            const i = both.findIndex(([d]) => Math.abs(d - a) > SMALL), far = (v) => Math.max(-LAG * line, Math.min(LAG * line, v));
            S.up[0] = far(S.up[0] + a); S.low[0] = far(S.low[0] + b); at = i >= 0 ? both[i][1] - line * 0.775 : Math.abs(S.up[0] - S.low[0]) > SMALL ? at - a : top - line;
          }
        }
      }
      old = now; ease(S.up, dt); ease(S.low, dt); const moving = S.up[0] !== 0 || S.low[0] !== 0, draw = moving || was; was = moving; return draw;
    },
  };
}
