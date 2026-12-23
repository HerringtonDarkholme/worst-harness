// Text on a canvas that has only so much room. A length is found by halving: measuring a long text again for each letter less can stop the picture for minutes.
import { graphemes, head, plain } from "./script.js";
export const FAR = 600; // no row holds more letters

/** The largest n from 1 to `end` for which fits(n) holds; 1 when none does. */
export const longest = (end, fits) => { let a = 1, b = Math.max(1, end); while (a < b) { const m = (a + b + 1) >> 1; if (fits(m)) a = m; else b = m - 1; } return a; };
/** The text in the font that is set, no wider than w. What is cut ends in three dots, never in half a letter. */
export function fitted(g, text, w) {
  const whole = String(text ?? ""), t = head(whole, FAR); if (t === whole && g.measureText(t).width <= w) return t;
  const list = plain(t) ? t : graphemes(t), first = (n) => `${(plain(t) ? list.slice(0, n) : list.slice(0, n).join("")).trimEnd()}…`; return first(longest(list.length, (n) => g.measureText(first(n)).width <= w));
}
