// The letters of the neon plates, each bent out of one glass tube: strokes, not a font. Units: baseline 0, up is minus; script has an x-height of 46, capitals are 80 high.
//   drawTubes(g, name, style, w, h)   one drawing per name; the channels are read by plates.js: red the core, green the tube, blue the light that it throws on the plate behind
//   styles: 0 script, 1 slanted double tube, 2 single tube in a frame
import { LABEL } from "../../engine/fonts.js";

const SCRIPT = { // width, path; small letters begin and end at (0, -10) and (width, -10), so that they join
  a: [52, "M0,-10 C3,-13 4,-18 4,-24 M35,-38 C28,-54 4,-50 4,-24 C4,4 28,2 34,-22 L37,-47 L35,-14 C35,0 46,-2 52,-10"],
  b: [50, "M0,-10 C14,-22 29,-74 26,-98 C24,-110 13,-106 12,-86 L9,-16 C9,4 40,4 40,-22 C40,-42 22,-46 11,-28 M39,-28 C41,-18 45,-12 50,-10"],
  c: [40, "M0,-10 C3,-13 4,-18 4,-24 M33,-38 C26,-52 4,-50 4,-24 C4,2 26,2 40,-10"],
  d: [52, "M0,-10 C3,-13 4,-18 4,-24 M35,-36 C28,-54 4,-50 4,-24 C4,4 28,2 34,-22 M41,-102 L35,-14 C35,0 46,-2 52,-10"],
  e: [38, "M0,-10 C14,-14 30,-26 29,-38 C27,-52 8,-50 8,-25 C8,-1 25,2 38,-10"],
  f: [36, "M0,-10 C14,-22 32,-74 29,-98 C27,-110 15,-106 14,-86 L7,38 M1,-44 L30,-44 M10,-8 C18,0 28,-3 36,-10"],
  g: [52, "M0,-10 C3,-13 4,-18 4,-24 M35,-38 C28,-54 4,-50 4,-24 C4,2 28,0 34,-22 M37,-47 L31,22 C28,44 6,44 5,28 C5,14 34,4 52,-10"],
  h: [52, "M0,-10 C14,-22 29,-74 26,-98 C24,-110 13,-106 12,-86 L8,0 M10,-20 C16,-46 39,-56 38,-32 L36,-14 C36,0 46,-2 52,-10"],
  i: [28, "M0,-10 C6,-16 10,-30 13,-47 L11,-14 C11,0 21,-2 28,-10 M16,-68 L16,-66"],
  j: [28, "M0,-10 C6,-16 12,-30 15,-47 L9,22 C7,42 -13,42 -13,28 C-13,14 10,6 28,-10 M18,-68 L18,-66"],
  k: [48, "M0,-10 C14,-22 29,-74 26,-98 C24,-110 13,-106 12,-86 L8,0 M10,-20 C18,-42 38,-52 37,-38 C36,-26 20,-22 13,-22 C26,-23 27,0 38,-2 C43,-3 46,-6 48,-10"],
  l: [32, "M0,-10 C14,-22 30,-74 27,-98 C25,-110 12,-106 11,-86 L10,-20 C10,-2 22,-1 32,-10"],
  m: [76, "M0,-10 C4,-14 9,-30 12,-47 L9,0 M10,-20 C16,-46 36,-56 35,-32 L33,0 M34,-20 C40,-46 63,-56 62,-32 L60,-14 C60,0 70,-2 76,-10"],
  n: [52, "M0,-10 C4,-14 9,-30 12,-47 L9,0 M10,-20 C16,-46 39,-56 38,-32 L36,-14 C36,0 46,-2 52,-10"],
  o: [52, "M0,-10 C3,-13 4,-18 4,-24 C4,-54 42,-54 42,-24 C42,6 4,6 4,-24 M40,-12 C44,-7 48,-7 52,-10"],
  p: [54, "M0,-10 C4,-14 8,-30 12,-48 L8,40 M11,-26 C16,-52 42,-52 42,-24 C42,2 16,4 10,-12 M38,-6 C44,-3 50,-5 54,-10"],
  q: [52, "M0,-10 C3,-13 4,-18 4,-24 M35,-38 C28,-54 4,-50 4,-24 C4,2 28,0 34,-22 M37,-47 L31,38 C34,20 42,2 52,-10"],
  r: [44, "M0,-10 C8,-20 10,-40 13,-52 C15,-42 26,-45 33,-43 C28,-30 25,-14 29,-6 C33,2 40,-4 44,-10"],
  s: [40, "M0,-10 C10,-18 18,-34 22,-50 C22,-36 35,-26 33,-12 C31,4 10,3 5,-7 M32,-7 C35,-5 38,-7 40,-10"],
  t: [34, "M0,-10 C8,-20 16,-50 19,-84 L14,-16 C13,0 24,-2 34,-10 M3,-56 L33,-56"],
  u: [52, "M0,-10 C4,-14 8,-30 11,-47 L9,-18 C8,4 30,2 36,-24 L39,-47 L36,-14 C36,0 46,-2 52,-10"],
  v: [48, "M0,-10 C4,-30 8,-50 14,-44 C19,-38 17,-1 25,-1 C36,-1 46,-30 41,-47"],
  w: [68, "M0,-10 C4,-30 8,-50 14,-44 C18,-36 12,0 25,0 C36,0 38,-24 39,-45 C37,-20 39,0 49,0 C62,0 66,-30 61,-47"],
  x: [50, "M0,-10 C6,-30 14,-52 22,-42 C28,-30 28,-10 34,-3 C40,2 46,-4 50,-10 M46,-46 C36,-42 16,-8 4,0"],
  y: [50, "M0,-10 C4,-14 8,-30 11,-47 L9,-20 C8,2 30,0 36,-24 M39,-47 L32,22 C30,44 7,44 6,28 C6,14 34,4 50,-10"],
  z: [44, "M0,-10 C4,-30 8,-47 18,-46 C31,-45 32,-31 14,-22 C32,-23 34,-4 30,12 C26,36 4,40 4,26 C4,12 28,4 44,-10"],
  A: [72, "M0,-4 C14,8 28,-30 48,-98 L54,-14 C55,0 64,-2 72,-10 M16,-36 L60,-38"],
  B: [70, "M24,-96 L16,2 M0,-76 C4,-110 62,-116 62,-82 C62,-58 40,-52 22,-54 C46,-56 68,-46 64,-22 C60,4 22,6 8,-8"],
  C: [66, "M58,-82 C58,-104 30,-108 16,-78 C-2,-36 10,4 36,2 C50,0 58,-4 66,-10"],
  D: [76, "M26,-94 L18,0 M0,-80 C8,-108 70,-110 70,-54 C70,-8 36,6 6,-4"],
  E: [64, "M58,-90 C50,-108 14,-108 14,-82 C14,-62 34,-58 44,-60 C20,-60 4,-46 4,-24 C4,4 44,6 64,-10"],
  F: [56, "M30,-94 C27,-60 24,-30 20,-8 C16,6 4,4 2,-6 M0,-82 C10,-108 34,-90 62,-101 M12,-50 L48,-54"],
  G: [70, "M58,-84 C56,-106 28,-108 14,-76 C-2,-36 10,2 34,0 C48,-2 54,-22 56,-44 L51,10 C47,38 18,36 20,20 C22,8 52,4 70,-10 M38,-44 L64,-46"],
  H: [76, "M4,-80 C10,-102 23,-104 22,-88 L14,2 M62,-100 L54,-14 C54,0 66,-2 76,-10 M4,-44 C24,-54 44,-48 66,-54"],
  I: [48, "M2,-80 C12,-108 30,-92 48,-101 M27,-96 L21,-8 C18,4 7,3 4,-6 M20,-8 C28,0 40,-2 48,-10"],
  J: [56, "M4,-80 C14,-108 34,-92 56,-101 M38,-96 L28,20 C24,44 -2,40 2,22 C6,8 34,4 56,-10"],
  K: [72, "M4,-80 C10,-102 23,-104 22,-88 L14,2 M64,-98 C50,-74 34,-56 18,-48 C42,-49 42,0 60,-2 C66,-3 70,-6 72,-10"],
  L: [62, "M8,-72 C20,-76 46,-84 44,-100 C40,-112 25,-98 23,-70 C20,-36 18,-4 8,-2 C-2,-2 2,-17 14,-12 C28,-6 46,8 62,-10"],
  M: [92, "M0,-4 C10,6 14,-30 20,-96 L38,-22 L62,-98 L66,-16 C67,0 82,-2 92,-10"],
  N: [68, "M0,-4 C10,6 15,-40 20,-96 L50,-2 L62,-98"],
  O: [72, "M38,-98 C4,-98 2,0 32,0 C66,0 68,-94 36,-98 C24,-99 24,-82 40,-80 C52,-79 62,-84 70,-91"],
  P: [58, "M24,-96 L16,2 M0,-76 C4,-110 68,-116 68,-80 C68,-50 36,-44 20,-50"],
  Q: [74, "M38,-98 C4,-98 2,0 32,0 C66,0 68,-94 36,-98 M24,-20 C42,-28 48,10 74,-8"],
  R: [76, "M24,-96 L16,2 M0,-76 C4,-110 66,-116 66,-82 C66,-56 40,-50 22,-52 C44,-50 44,0 62,-2 C70,-2 74,-6 76,-10"],
  S: [60, "M54,-82 C54,-104 22,-106 20,-80 C18,-58 53,-52 51,-24 C49,6 8,6 2,-16"],
  T: [54, "M0,-82 C12,-110 36,-90 66,-101 M36,-95 L28,-8 C26,4 15,3 11,-6"],
  U: [76, "M2,-82 C10,-104 23,-104 20,-82 L14,-26 C12,8 46,6 52,-30 L60,-98 L54,-14 C54,0 66,-2 76,-10"],
  V: [58, "M2,-84 C8,-104 20,-104 20,-86 L24,0 C40,-20 52,-60 57,-98 C60,-91 64,-89 70,-91"],
  W: [82, "M2,-84 C8,-104 20,-104 20,-86 L20,0 C34,-26 44,-50 48,-74 L50,0 C68,-24 78,-60 82,-98"],
  X: [68, "M4,-82 C10,-106 22,-98 28,-72 L38,-20 C42,0 56,-2 68,-10 M62,-98 C44,-80 18,-20 2,0"],
  Y: [66, "M4,-82 C10,-104 23,-104 20,-82 C16,-44 44,-44 54,-70 M60,-98 L46,18 C42,42 14,40 18,22 C22,8 46,4 66,-10"],
  Z: [66, "M6,-82 C14,-108 34,-88 60,-98 C46,-70 20,-30 4,-4 C18,-16 40,12 66,-10"],
  0: [56, "M28,-94 C0,-94 0,0 26,0 C54,0 56,-94 28,-94 Z"], 1: [36, "M8,-72 L28,-94 L20,0"], 2: [56, "M8,-72 C10,-102 50,-100 46,-70 C42,-46 16,-26 2,-2 C16,-14 36,8 54,-8"], 3: [52, "M10,-80 C16,-102 50,-98 46,-72 C43,-56 30,-52 20,-52 C38,-52 52,-44 48,-22 C44,6 8,4 2,-16"],
  4: [54, "M32,-94 C25,-70 14,-48 4,-32 L52,-34 M43,-60 L36,0"], 5: [52, "M52,-92 L20,-90 L13,-52 C28,-62 50,-56 48,-30 C46,4 8,6 2,-14"], 6: [50, "M44,-92 C18,-84 4,-50 4,-24 C4,4 44,4 44,-26 C44,-52 10,-50 5,-24"], 7: [50, "M6,-90 L52,-92 C35,-60 25,-30 19,0"],
  8: [54, "M29,-52 C8,-60 8,-94 31,-94 C54,-94 50,-60 29,-52 C2,-44 0,0 25,0 C54,0 52,-44 29,-52 Z"], 9: [52, "M47,-68 C44,-44 8,-42 8,-68 C8,-98 50,-98 48,-68 C46,-40 36,-14 22,0"], "-": [38, "M8,-26 L31,-26"], " ": [28, ""],
};
const CAPITALS = {
  A: [60, "M4,0 L4,-54 C4,-90 56,-90 56,-54 L56,0 M4,-32 L56,-32"], B: [54, "M4,-43 L30,-43 C50,-43 50,-80 30,-80 L4,-80 L4,0 L31,0 C56,0 56,-43 30,-43"], C: [56, "M52,-64 C51,-75 45,-80 34,-80 L22,-80 C10,-80 4,-72 4,-62 L4,-18 C4,-6 10,0 22,0 L34,0 C45,0 51,-5 52,-16"],
  D: [58, "M4,-80 L26,-80 C46,-80 54,-66 54,-40 C54,-14 46,0 26,0 L4,0 Z"], E: [46, "M46,-80 L4,-80 L4,0 L46,0 M4,-41 L40,-41"], F: [44, "M46,-80 L4,-80 L4,0 M4,-41 L38,-41"], G: [60, "M55,-64 C54,-75 48,-80 36,-80 L22,-80 C10,-80 4,-72 4,-62 L4,-18 C4,-6 10,0 22,0 L38,0 C50,0 56,-6 56,-18 L56,-36 L35,-36"],
  H: [58, "M4,-80 L4,0 M54,-80 L54,0 M4,-41 L54,-41"], I: [12, "M6,-80 L6,0"], J: [46, "M42,-80 L42,-18 C42,-6 36,0 24,0 C12,0 5,-6 4,-18"], K: [54, "M4,-80 L4,0 M50,-80 L5,-36 M19,-49 L52,0"], L: [44, "M4,-80 L4,0 L42,0"], M: [70, "M4,0 L4,-80 L35,-30 L66,-80 L66,0"], N: [58, "M4,0 L4,-80 L52,0 L52,-80"],
  O: [60, "M20,-80 L38,-80 C50,-80 56,-72 56,-62 L56,-18 C56,-6 50,0 38,0 L20,0 C10,0 4,-6 4,-18 L4,-62 C4,-72 10,-80 20,-80 Z"], P: [50, "M4,0 L4,-80 L32,-80 C54,-80 54,-36 32,-36 L4,-36"], Q: [60, "M20,-80 L38,-80 C50,-80 56,-72 56,-62 L56,-18 C56,-6 50,0 38,0 L20,0 C10,0 4,-6 4,-18 L4,-62 C4,-72 10,-80 20,-80 Z M36,-20 L58,5"], R: [54, "M4,0 L4,-80 L32,-80 C54,-80 54,-38 32,-38 L4,-38 M28,-38 L50,0"],
  S: [54, "M50,-65 C48,-76 42,-80 32,-80 L22,-80 C-1,-80 0,-44 22,-43 L32,-42 C56,-41 56,0 32,0 L20,0 C10,0 5,-4 3,-15"], T: [56, "M4,-80 L52,-80 M28,-80 L28,0"], U: [58, "M4,-80 L4,-20 C4,-6 12,0 22,0 L36,0 C46,0 54,-6 54,-20 L54,-80"], V: [56, "M4,-80 L28,0 L52,-80"], W: [78, "M4,-80 L20,0 L39,-56 L58,0 L74,-80"], X: [56, "M4,-80 L52,0 M52,-80 L4,0"], Y: [56, "M4,-80 L28,-38 L52,-80 M28,-38 L28,0"], Z: [54, "M4,-80 L50,-80 L4,0 L50,0"],
  0: [56, "M20,-80 L36,-80 C46,-80 52,-72 52,-62 L52,-18 C52,-6 46,0 36,0 L20,0 C10,0 4,-6 4,-18 L4,-62 C4,-72 10,-80 20,-80 Z"], 1: [28, "M4,-64 L20,-80 L20,0"], 2: [52, "M4,-60 C4,-87 48,-88 48,-60 C48,-40 20,-24 4,0 L50,0"], 3: [52, "M4,-80 L46,-80 L24,-48 C56,-50 56,0 26,0 C14,0 6,-5 3,-16"], 4: [56, "M40,0 L40,-80 L4,-24 L53,-24"], 5: [52, "M46,-80 L8,-80 L6,-45 C24,-56 49,-50 48,-25 C47,2 14,6 3,-14"],
  6: [54, "M42,-80 C18,-70 4,-44 4,-24 C4,8 50,8 50,-24 C50,-54 8,-52 4,-24"], 7: [50, "M4,-80 L47,-80 L18,0"], 8: [54, "M27,-43 C4,-43 6,-80 27,-80 C48,-80 50,-43 27,-43 C-1,-43 0,0 27,0 C54,0 55,-43 27,-43 Z"], 9: [54, "M12,0 C36,-10 50,-36 50,-56 C50,-88 4,-88 4,-56 C4,-26 46,-28 50,-56"], "-": [40, "M8,-38 L33,-38"], " ": [26, ""],
};
// Handwriting is mostly loops above and below, and small letters between them. A plate is low: the loops are pressed together and the letters a little wider, so that the part one reads fills the height.
const low = (y) => (y < -46 ? -46 + (y + 46) * 0.72 : y > 0 ? y * 0.58 : y), PLATE = Object.fromEntries(Object.entries(SCRIPT).map(([c, [wide, path]]) => [c, [wide * 1.14, path.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${+(x * 1.14).toFixed(1)},${+low(+y).toFixed(1)}`)]]));
const STYLES = [{ set: PLATE, gap: 0, slant: 0.18, up: 90, down: 27, thick: 5.4 }, { set: CAPITALS, gap: 17, slant: 0.16, up: 86, down: 6, thick: 12.6, double: true }, { set: CAPITALS, gap: 14, slant: 0, up: 84, down: 4, thick: 5.4, frame: true }];
const BIG = 0.5; // a name may shrink to this share of the usual size, then it is written shorter

/** What stands on the plate: letters that the tubes know, or null for a name in another script. */
export const spell = (name, style) => { const t = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[_./:\s]+/g, " ").trim(), s = style ? t.toUpperCase() : t; return [...s].every((c) => STYLES[style].set[c]) ? s : null; };
/** Shorter and still itself: whole words first, and a number at the end stays. */
export const shorter = (name, fits) => {
  if (fits(name)) return name; const [, text, no] = name.match(/^(.*?)( \d+)?$/), tail = no ?? "", words = text.split(/(?<=[- ])/);
  while (words.length > 1) { words.pop(); const s = words.join("").replace(/[- ]+$/, "") + tail; if (s.length - tail.length >= 4 && fits(s)) return s; }
  let s = [...(words[0] ?? text).replace(/[- ]+$/, "")]; while (s.length > 1 && !fits(s.join("") + tail)) s.pop(); return s.join("") + tail;
};
export const widthOf = (text, style) => { const { set, gap } = STYLES[style]; return [...text].reduce((w, c) => w + set[c][0] + gap, -gap); };
/** How a name is set on a plate of this size: { text, k: scale, x, y: where its baseline begins }. */
export function setName(name, style, w, h) {
  const st = STYLES[style], word = spell(name, style), roomW = w * (st.frame ? 0.86 : 0.93), roomH = h * (st.frame ? 0.60 : style ? 0.66 : 0.86), most = roomH / (st.up + st.down); if (word === null) return null;
  const slant = (st.up + st.down) * st.slant, text = shorter(word, (t) => roomW / (widthOf(t, style) + slant) >= most * BIG), wide = widthOf(text, style), k = Math.min(most, roomW / (wide + slant));
  return { text, k, wide, x: (w - wide * k) / 2 - (st.up - st.down) * st.slant * k * 0.5, y: h / 2 + ((st.up - st.down) / 2) * k };
}

/** Light first, then glass. `dark`: the place of a letter whose tube has gone out, or -1. */
export function drawTubes(g, name, style, w, h, dark = -1) {
  const st = STYLES[style], set = setName(name, style, w, h), layer = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d"); q.lineCap = q.lineJoin = "round"; q.strokeStyle = "#fff"; return q; };
  const glass = layer(), core = layer(), dead = layer(); let k = set?.k ?? 1;
  const strokes = (q, thick, only) => { if (!set) return; let x = 0; q.save(); q.translate(set.x, set.y); q.scale(k, k); q.transform(1, 0, -st.slant, 1, 0, 0); q.lineWidth = thick; [...set.text].forEach((c, i) => { const [wide, path] = st.set[c]; if (path && only(i)) { q.save(); q.translate(x, 0); q.stroke(new Path2D(path)); q.restore(); } x += wide + st.gap; }); q.restore(); };
  const outline = (q, thick) => { let px = h * 0.6; do { q.font = `700 ${px}px ${LABEL}`; px -= 4; } while (px > h * 0.3 && q.measureText(name).width > w * 0.9); q.textAlign = "center"; q.textBaseline = "middle"; q.lineWidth = thick; q.strokeText(name, w / 2, h * 0.53, w * 0.94); };
  const frame = (q, thick) => { if (!st.frame || !set) return; const a = h * 0.085, r = h * 0.12, x0 = a, x1 = w - a, y0 = a, y1 = h - a; q.lineWidth = thick; q.beginPath(); q.moveTo(x0 + r * 1.9, y0); q.lineTo(x1 - r, y0); q.arcTo(x1, y0, x1, y1, r); q.arcTo(x1, y1, x0, y1, r); q.arcTo(x0, y1, x0, y0, r); q.arcTo(x0, y0, x1, y0, r); q.lineTo(x0 + r * 1.1, y0); q.stroke(); };
  const lit = (i) => i !== dark, out = (i) => i === dark, thin = Math.max(2.4, 2.7 * k);
  if (!set) { outline(glass, h * 0.05); outline(core, h * 0.018); }
  else if (st.double) { for (const [q, only] of [[glass, lit], [dead, out]]) { strokes(q, st.thick, only); q.globalCompositeOperation = "destination-out"; strokes(q, 5.4, only); q.globalCompositeOperation = "source-over"; } core.drawImage(glass.canvas, 0, 0); core.globalCompositeOperation = "destination-out"; /* the middle of a wall that is 3.6 wide */ strokes(core, 5.4 + 1.8, lit); core.globalCompositeOperation = "destination-in"; strokes(core, st.thick - 1.8, lit); core.globalCompositeOperation = "source-over"; }
  else { strokes(glass, st.thick, lit); strokes(core, thin / k, lit); strokes(dead, st.thick, out); frame(glass, st.thick * k * 0.9); frame(core, thin * 0.8); }
  // Three widths of glow add up in blue; a shadow is drawn beside its canvas, so that only the shadow lands on it.
  const paint = (q, tint) => { const c = layer(); c.drawImage(q.canvas, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = tint; c.fillRect(0, 0, w, h); return c.canvas; };
  g.save(); g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
  for (const [blur, a] of [[h * 0.42, 0.85], [h * 0.15, 0.5], [h * 0.05, 0.34]]) { g.save(); g.shadowColor = `rgba(0,0,255,${a})`; g.shadowBlur = blur; g.shadowOffsetX = w * 2; g.drawImage(glass.canvas, -w * 2, 0); g.drawImage(glass.canvas, -w * 2, 0); g.restore(); }
  g.drawImage(paint(glass, "#00ff00"), 0, 0); g.drawImage(paint(dead, "#002a00"), 0, 0); g.drawImage(paint(core, "#ff0000"), 0, 0); g.restore(); return set?.text ?? name;
}
