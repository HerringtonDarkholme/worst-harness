// Text on a canvas that has only so much room. A length is found by halving: measuring a long text again for each letter less can stop the picture for minutes.
import { breakLines, graphemes, head, langOf, plain } from "./script.js";
export const FAR = 600; // no row holds more letters

/** The largest n from 1 to `end` for which fits(n) holds; 1 when none does. */
export const longest = (end, fits) => { let a = 1, b = Math.max(1, end); while (a < b) { const m = (a + b + 1) >> 1; if (fits(m)) a = m; else b = m - 1; } return a; };
/** The text in the font that is set, no wider than w. What is cut ends in three dots, never in half a letter. */
export function fitted(g, text, w) {
  const whole = String(text ?? ""), t = head(whole, FAR); if (t === whole && g.measureText(t).width <= w) return t;
  const list = plain(t) ? t : graphemes(t), first = (n) => `${(plain(t) ? list.slice(0, n) : list.slice(0, n).join("")).trimEnd()}…`; return first(longest(list.length, (n) => g.measureText(first(n)).width <= w));
}

/** What follows an order that is offered. Where there is no room for it, only the key is named. */
export const USE = "   (Tab or right arrow to use)", KEY = "  (Tab)";
/** The quiet words of an empty prompt, in rows no wider than w. most: how many rows there is room for. What does not fit ends after a whole word, in three dots. */
export function quietRows(g, text, w, most = 1) {
  const given = String(text ?? ""), offer = given.endsWith(USE), order = offer ? given.slice(0, -USE.length) : given, said = head(order, FAR), end = offer ? KEY : "", lang = langOf(said), over = (s) => g.measureText(s.trimEnd()).width > w, all = breakLines(said, over, lang);
  if (said === order) { // whole, or with only the key where that saves a row
    if (!offer) { if (all.length <= most) return all; } else { const rows = breakLines(given, over, lang), brief = [...all.slice(0, -1), `${all.at(-1)}${end}`]; if (brief.length <= most && brief.length < rows.length && !over(brief.at(-1))) return brief; if (rows.length <= most) return rows; }
  }
  let from = 0; for (const r of all.slice(0, most - 1)) from = said.indexOf(r, from) + r.length; const rest = said.slice(from).trimStart(), dots = (s) => `${s.trimEnd().replace(/[,;:.–—-]+$/, "")}…${end}`;
  return [...all.slice(0, most - 1), dots(breakLines(rest, (s) => over(dots(s)), lang)[0] ?? "")];
}
