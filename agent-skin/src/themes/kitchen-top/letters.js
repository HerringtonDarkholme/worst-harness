// How the words are made that belong to the things: fired into enamel, written by hand on tags, stitched into the hat, printed on the cloth. All of them are dark on a light ground (or, on enamel, a dark ground round letters that are left free),
// because stage.js multiplies them into the picture: they get its shine, its folds and its grain by themselves. Here is only what the maker's hand does.
//   write(kind, g, text, { a, b, z, color, k })   the origin is the middle of the plate, a and b half its width and height in points, z the size of the letters, k: pixels for one point

const SERIF = "'Alegreya', 'National Park', serif", HAND = "'Kitchen Hand', 'National Park', sans-serif";
/** The face of each kind: weight, family, how much larger it must be written to look as large as before, how far under the middle it stands. */
export const FACES = { enamel: ["800", SERIF, 1.15, 0.30], tag: ["700", HAND, 1.10, 0.33], stitch: ["italic 800", SERIF, 1.12, 0.29], cloth: ["800", SERIF, 1.14, 0.29], stamp: ["700", SERIF, 1.16, 0.30] };
const CAP = 0.65, TAIL = 0.22; // of Alegreya: how high its capitals stand and how deep a tail hangs, in parts of the size
let there = 0;
/** The faces are read when the theme begins; what was drawn before is drawn anew. */
export const loadLetters = () => Promise.all([`800 40px 'Alegreya'`, `700 40px 'Alegreya'`, `italic 800 40px 'Alegreya'`, `700 40px 'Kitchen Hand'`, `600 40px 'Alegreya'`, `italic 600 40px 'Alegreya'`].map((f) => document.fonts.load(f))).then(() => { there++; }, () => {});
export const lettersThere = () => there;
const seeded = (text) => { let h = 7; for (const c of text) h = (h * 31 + c.codePointAt(0)) >>> 0; return () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296); };

const KINDS = {
  // A small sign of coloured enamel: the colour is ink, the letters and the thin line are left free, so there the white enamel of the plate shows
  enamel(g, text, { a, b, y, z, color, k, nails = true }, r) {
    const shape = (d, w = 0) => { g.beginPath(); g.roundRect(-a + d, -b + d * 0.9, 2 * (a - d), 2 * (b - d * 0.9), Math.max(2, b * 0.8 - d)); };
    const run = g.createLinearGradient(0, -b, 0, b); run.addColorStop(0, "rgba(0,0,10,.10)"); run.addColorStop(0.35, "rgba(0,0,10,0)"); run.addColorStop(1, "rgba(0,0,10,.28)"); shape(3.2); g.fillStyle = color; g.fill(); g.fillStyle = run; g.fill();
    g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; const half = b - 3.6, tail = /[gjpqy]/.test(text) && y + z * TAIL > half; // on a low plate in a small window a word with a tail is pressed a little flat: "Deny" would lose the end of its y
    if (tail) { const q = Math.max(0.78, Math.min(1, (2 * half) / (z * (CAP + TAIL)))); g.save(); g.translate(0, half - z * TAIL * q); g.scale(1, q); g.fillText(text, 0, 0); g.restore(); } else g.fillText(text, 0, y);
    if (k > 0.36) { g.strokeStyle = "rgba(0,0,0,.72)"; g.lineWidth = 1.7; shape(7.2); g.stroke(); for (let i = 0; i < 5; i++) { const s = r() < 0.5 ? -1 : 1; g.globalAlpha = 0.7; g.beginPath(); g.ellipse((r() * 2 - 1) * (a - b), s * (b - 3.5 - r() * 1.5), 1 + r() * 2.6, 0.7 + r() * 1.0, r() * 0.6, 0, 7); g.fill(); } for (const s of nails ? [-1, 1] : []) { g.globalAlpha = 1; g.beginPath(); g.arc(s * (a - b * 0.60), 0, 4.2, 0, 7); g.fill(); } } g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; // chips at the edge, and the two nails
  },
  /** The back of a tag that belongs to nobody now: brown card, nothing on it, not even a place for a name. end: at which side its eyelet is */
  back(g, text, { a, b, end }) { const w = a / 0.84, x0 = -w + end * a * 0.17, x1 = w + end * a * 0.17, c = b * 0.6, L = end < 0 ? c : 0, R = end > 0 ? c : 0; g.fillStyle = "#a9794a"; g.beginPath(); g.moveTo(x0 + L, -b); g.lineTo(x1 - R, -b); g.lineTo(x1, -b + R); g.lineTo(x1, b - R); g.lineTo(x1 - R, b); g.lineTo(x0 + L, b); g.lineTo(x0, b - L); g.lineTo(x0, -b + L); g.fill(); },
  /** Written by hand: never quite level. */
  tag(g, text, { y, color }, r) { g.save(); g.rotate((r() - 0.62) * 0.030); g.fillStyle = color; g.fillText(text, 0, y); g.restore(); },
  // Satin stitch: threads across the stroke of the letters, side by side, a little uneven, and a thin shadow on the linen
  stitch(g, text, { a, b, y, z, color, k }, r) {
    g.lineJoin = "round"; g.lineWidth = z * 0.035; g.strokeStyle = g.fillStyle = color; g.strokeText(text, 0, y); g.fillText(text, 0, y);
    if (k > 0.34) { g.globalCompositeOperation = "source-atop"; const step = 3.1; for (let x = -a - b; x < a + b; x += step) { const n = r(); g.strokeStyle = n < 0.5 ? "rgba(255,150,120,.42)" : "rgba(30,0,0,.42)"; g.lineWidth = step * 0.42; g.beginPath(); g.moveTo(x, b); g.lineTo(x + b * 0.9, -b); g.stroke(); } }
    g.globalCompositeOperation = "destination-over"; g.fillStyle = "rgba(60,40,30,.45)"; g.fillText(text, 1.4, y + 2.4); g.globalCompositeOperation = "source-over";
  },
  // Printed with a block: the colour sits on the threads and leaves the gaps of the weave
  cloth(g, text, { a, b, y, color, k }) {
    g.fillStyle = color; g.fillText(text, 0, y); if (k < 0.4) return; g.globalCompositeOperation = "destination-out"; g.globalAlpha = 0.34; g.lineWidth = 0.8; g.strokeStyle = "#000"; g.beginPath(); for (let x = -a; x < a; x += 3.6) { g.moveTo(x, -b); g.lineTo(x, b); } for (let q = -b; q < b; q += 3.6) { g.moveTo(-a, q); g.lineTo(a, q); } g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  },
  stamp(g, text, { y, color }) { g.fillStyle = color; g.fillText(text, 0, y); },
};
export function write(kind, g, text, o) { g.textAlign = "center"; KINDS[kind](g, text, { ...o, y: o.z * (FACES[kind]?.[3] ?? 0) }, seeded(text)); }
