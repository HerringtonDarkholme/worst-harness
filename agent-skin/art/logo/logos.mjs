// The three canonical logos as vector drawings: body(ink, ground) gives SVG content; box is its frame
import * as F from "./forms.js";
const R = (x, y) => `${x.toFixed(2)} ${(-y).toFixed(2)}`;
export function strapDraw({ loose = 1 } = {}) {
  const L = F.strapLayout(loose); let d = ""; for (const l of L) if (l.ch !== "-") for (const s of F.make(F.strapFace, l.ch, l.x, l.y, l.rot, l.c)) d += F.poly(F.outline(s));
  const { a, b } = L[5], an = Math.atan2(b[1] - a[1], b[0] - a[0]), u = [Math.cos(an), Math.sin(an)], n = [-u[1], u[0]], P = (s, t) => [a[0] + u[0] * s + n[0] * t, a[1] + u[1] * s + n[1] * t], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const q = (s0, s1, w, e0 = 0, e1 = 0) => "M" + [P(s0 + e0, w), P(s1 + e1, w), P(s1 - e1, -w), P(s0 - e0, -w)].map((p) => R(...p)).join("L") + "Z";
  const rr = (cx, w, h, r) => { const c = P(cx, 0); return `<rect x="${(c[0] - w / 2).toFixed(2)}" y="${(-c[1] - h / 2).toFixed(2)}" width="${w}" height="${h}" rx="${r}" transform="rotate(${(-an * 180 / Math.PI).toFixed(2)} ${R(...c)})"/>`; };
  const dot = (s, r) => { const c = P(s, 0); return `<circle cx="${c[0].toFixed(2)}" cy="${(-c[1]).toFixed(2)}" r="${r}"/>`; };
  return { letters: d, q, rr, dot, len, P, an, sl: Math.sin(an) / Math.cos(an) };
}
export const box1 = [-18, -156, 1344, 180];
export const logo1 = (ink, ground) => { const s = strapDraw(), S = 12.5, m = s.len * .56, g = 5.5, e = s.sl * S, e2 = s.sl * (S + g);
  return `<path fill="${ink}" d="${s.letters}"/><path fill="${ground}" d="${s.q(-22, 6, S + g)}${s.q(s.len - 17.7, s.len + 17.4, S + g, e2, e2)}"/><path fill="${ink}" d="${s.q(-16, s.len + 18, S, 0, e)}"/>`
  + `<g fill="${ground}">${s.dot(2, 3.6)}${s.dot(15, 3.6)}${s.rr(m, 43 + 2 * g, 52 + 2 * g, 15)}</g><g fill="${ink}">${s.rr(m, 43, 52, 10)}</g><g fill="${ground}">${s.rr(m + 1.5, 23, 31, 3)}</g><g fill="${ink}">${s.rr(m - 3, 36, 7.5, 3.75)}</g>`; };
// 2. ONE CELL EACH: every letter is a full block cursor, opened by slits. Two rows of seven; the hyphen is the cursor, two cells wide
const U = 100, G = 11, X = U + G, r = 40;
const rc = (x, y, w, h, [tl, tr, br, bl] = [0, 0, 0, 0]) => { const k = .45, y1 = -(y + h), y0 = -y; return `M${x + tl} ${y1}H${x + w - tr}C${x + w - tr * k} ${y1} ${x + w} ${y1 + tr * k} ${x + w} ${y1 + tr}V${y0 - br}C${x + w} ${y0 - br * k} ${x + w - br * k} ${y0} ${x + w - br} ${y0}H${x + bl}C${x + bl * k} ${y0} ${x} ${y0 - bl * k} ${x} ${y0 - bl}V${y1 + tl}C${x} ${y1 + tl * k} ${x + tl * k} ${y1} ${x + tl} ${y1}Z`; };
const cells = { // [solid parts], [slits]
  w: [[rc(0, 0, 100, 100, [0, 0, r, r])], [rc(27.5, 36, G, 70), rc(61.5, 36, G, 70)]],
  o: [[rc(0, 0, 100, 100, [r, r, r, r])], [rc(44.5, 29, G, 42)]],
  r: [[rc(0, 0, 44, 100), rc(0, 36, 100, 64, [0, r, 0, 0])], [rc(44, 24, 22, 28)]],
  s: [[rc(0, 0, 100, 100, [r, r * .5, r, r * .5])], [rc(38, 61, 70, G), rc(-8, 28, 70, G)]],
  t: [[rc(14, 0, 86, 60, [0, 0, 0, r]), rc(14, 50, 44, 84), rc(0, 56, 100, 44)], [rc(58, 38, 50, 18)]],
  h: [[rc(0, 0, 44, 134), rc(0, 0, 100, 100, [0, r, 0, 0])], [rc(44.5, -6, G, 66)]],
  n: [[rc(0, 0, 100, 100, [0, r, 0, 0])], [rc(44.5, -6, G, 66)]],
  a: [[rc(0, 0, 100, 100, [r * .5, r, 0, r])], [rc(-6, 61, 66, G), rc(36, 28, 26, G)]],
  e: [[rc(0, 0, 100, 100, [r, r, r * .5, r])], [rc(36, 61, 30, G), rc(38, 28, 70, G)]],
};
export const box2 = [0, -134, 7 * X - G, 134 + 145], ROW = 145;
export const logo2 = (ink, ground) => { let o = ""; const put = (ch, c, y) => { const [a, b] = cells[ch]; o += `<g transform="translate(${c * X} ${y})"><path fill="${ink}" d="${a.join("")}"/><path fill="${ground}" d="${b.join("") || "M0 0"}"/></g>`; };
  [..."worst"].forEach((c, i) => put(c, i, 0)); [..."harness"].forEach((c, i) => put(c, i, ROW)); return o + `<path fill="${ink}" d="${rc(5 * X, 28, 2 * U + G, 39)}"/>`; };
// 3. WEIGHT IN ALL THE WRONG PLACES
export let box3 = [0, 0, 0, 0];
export const logo3 = (ink) => { let x = 0, d = ""; for (const ch of "worst-harness") { if (ch === "-") { d += F.poly([[[x + 2, 67], [x + 62, 67], [x + 62, 33], [x + 2, 33]]]); x += 72; continue; } const g = F.wrongFace[ch]; for (const s of F.make(F.wrongFace, ch, x + g.l, 0)) d += F.poly(F.outline(s)); x += g.l + g.adv + g.r + 8; } box3 = [0, -146, x - 8, 146]; return `<path fill="${ink}" d="${d}"/>`; };
// ---------- the small signs, drawn on a field of 32 x 32
const sq = (ink, r) => `<rect width="32" height="32" rx="${r}" fill="${ink}"/>`;
export const sign1 = (ink, ground) => { // the t that has come loose, hanging at the strap
  const s = F.make(F.strapFace, "t", 0, 0, F.tilt, F.PIN).map((q) => F.poly(F.outline(q))).join(""), k = .176, a = -.13;
  return `<defs><clipPath id="s1"><rect width="32" height="32" rx="7"/></clipPath></defs>` + sq(ink, 7) + `<g clip-path="url(#s1)"><g transform="translate(5.8 27.6) scale(.172)"><path fill="${ground}" d="${s}"/></g><g transform="translate(15 13) rotate(-14)"><rect x="-3" y="-2.6" width="26" height="5.2" fill="${ground}"/><rect x="4.4" y="-5.6" width="8" height="11.2" rx="2.2" fill="${ground}"/><rect x="6.4" y="-3.5" width="4" height="2.6" rx=".5" fill="${ink}"/><rect x="6.4" y=".9" width="4" height="2.6" rx=".5" fill="${ink}"/></g></g>`; };
export const sign2 = (ink, ground) => { const [a, b] = cells.w; return `<g transform="translate(2 30) scale(.28)"><path fill="${ink}" d="${a.join("")}"/><path fill="${ground}" d="${b.join("")}"/></g>`; };
export const sign3 = (ink, ground) => { const d = F.make(F.wrongFace, "w", 21, 0).map((q) => F.poly(F.outline(q))).join(""); return `<g transform="translate(0.6 26.6) scale(.181 .212)"><path fill="${ink}" d="${d}"/></g>`; };
