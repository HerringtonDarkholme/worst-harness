// Where everything stands, for a window of any size. One unit is a step of the room; a window shows as many of them as keep every label at 13 pixels or more. The picture is seen from straight ahead, 34 units away.
//   plan(W, H, film)   numbers only, in the room: view, well, rack, sheet, prompt, stop, ledge. film: nothing can be pressed there, so the picture ends above the ledge, the well is as high as the window, and in place of the prompt there is room for what was counted (P.count)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
/** So many rows are a full context: above them there is still room for what falls */
export const TALL = 16.5;
export const ROWS = 18, COLS = 8, SMALL = 8; // the board, and the board of a subagent
const D = 34, EYE = 12, BOTTOM = -3.36, LY = -0.96, LZ = 4.42, TE = 3.3, NEED = 48;
/** The plate of the goal, on the roof of the cabinet beside the way out. Not wider than a part of the picture that is lit at once (stage.js) */
const goalAt = (X, top, t, Bx, w, big, area) => { const x = X + 0.34 + 3 * Math.min(0.34, (t - top - 0.42) / 2.2) + 0.42, most = w * (area * 4 > 5e6 ? 0.25 : 0.333) / 1.26, h = mix(0.8, 1.12, big); return { x, w: Math.min(Bx - 0.12 - x, most), y: top + mix(0.13, 0.2, big), h }; };
export function plan(W, H, film = false) {
  const u = film ? Math.min(H / 19.6, W / 21) : Math.min(Math.max(H / 21.2, NEED), W / 18.6, H / 11.4), w = W / u, h = H / u, big = film ? 1 : clamp((h - 12.5) / 8.5, 0, 1), l = -w / 2, r = w / 2, b = film ? -1 : BOTTOM, t = b + h;
  const slim = clamp((w - 18.7) / 9, 0, 1), side = mix(0.62, 1.02, slim), rw = mix(2.32, 3.06, slim), gap = 0.54, sheetMost = film ? 19 : 26.5;
  const roof = t - mix(1.3, 2.0, big), Y = 0.95, s = Math.min(film ? 1 : 0.8, (roof - 0.24 - Y) / ROWS, w * (h > w ? (film ? 0.33 : 0.2) : 0.25) / COLS), ww = COLS * s, all = 0.16 + ww + 0.39 + rw + 0.14 + gap, off = Math.max(0, (w - 2 * side - all - sheetMost) / 2);
  const X = l + off + side + 0.16, Z = 0.6, FZ = Z + 0.5, BZ = Z - 0.66, PX = X + ww + 0.21, A = PX + 0.18, Bx = A + rw, RX = Bx + 0.07, top = Y + ROWS * s + 0.24;
  // the rack: what waits, what is put aside, and a small well for every subagent; as many of each as the height gives room for
  const q = Math.min(0.47, rw * 0.152), SLOT = q * 3 + 0.25, HEAD = 0.52, c = Math.min(0.345, (rw - 0.34) / SMALL), CAB = HEAD + SMALL * c + 0.34, room = top - 0.1 - 0.06, high = ([n, k, a]) => HEAD - 0.06 + n * SLOT + (k ? 0.46 + SLOT : 0) + a * CAB;
  const fit = [[4, 1, 3], [3, 1, 3], [3, 1, 2], [2, 1, 2], [2, 1, 1], [2, 0, 3], [2, 0, 2], [2, 0, 1], [1, 0, 1], [1, 0, 0]].filter((x) => !film || !x[1]).find((x) => high(x) <= room + 0.01) ?? [1, 0, 0], [N, HOLD, AG] = fit;
  const T = top - 0.1, y1 = T - 0.46, next = { head: T - 0.22, top: y1, slots: Array.from({ length: N }, (_, i) => y1 - (i + 1) * SLOT) }, y2 = y1 - N * SLOT - 0.24, hold = HOLD ? { head: y2, top: y2 - 0.22, slots: [y2 - 0.22 - SLOT] } : null, yh = HOLD ? y2 - 0.22 - SLOT : y1 - N * SLOT;
  const each = AG ? Math.min((yh - 0.06) / AG, CAB + 1.1) : 0, cabs = Array.from({ length: AG }, (_, i) => { const y0 = yh - (i + 1) * each, x = (A + Bx) / 2 - (SMALL * c) / 2; return { x, y: y0 + HEAD, z: Z - 0.25, s: c, W: SMALL, H: SMALL, y0, y1: y0 + each - 0.08, head: y0 + 0.22, most: SMALL }; });
  // the sheet, the one for the prompt before it, and Stop
  const SX0 = RX + gap, SX1 = Math.min(r - side, SX0 + sheetMost), SY0 = 0.42, SY1 = t - mix(0.82, 1.0, big), stop = mix(1.42, 2.0, big), PH = film ? 4.1 : mix(1.72, 2.35, big), edge = mix(0.45, 1.02, slim), away = film ? 60 : 0, PX0 = SX0 + 0.31 + away, PX1 = SX1 - edge - stop - mix(0.32, 0.45, slim) + away;
  const m = mix(0.72, 1.38, slim), words = { x0: SX0 + m, x1: SX1 - m * 0.8, y0: 0.2 + PH + 0.42, y1: SY1 - mix(0.62, 0.95, big) };
  // the ledge: what belongs together stands together, and between the groups there is air
  const kz = D / (D - LZ), lo = X - 0.16, hi = SX1, L0 = lo / kz, L1 = hi / kz, tight = L1 - L0 < 21.5, g1 = tight ? 0.2 : 0.3, W1 = { model: tight ? 2.2 : 2.95, effort: tight ? 0.86 : 1.0, mode: tight ? 1.42 : 1.72, tasks: tight ? 1.92 : 2.62, key: 0.86, tube: tight ? 0 : 0.42, limit: tight ? 0.84 : 1.0, menu: tight ? 1.15 : 1.36, help: tight ? 1.55 : 1.78 };
  const groups = [[["model", W1.model], ["effort", W1.effort], ["mode", W1.mode]], [["tasks", W1.tasks]], [["allow", W1.key], ["deny", W1.key]], [["five", W1.tube + (W1.tube ? 0.16 : 0) + W1.limit], ["seven", W1.tube + (W1.tube ? 0.16 : 0) + W1.limit]], [["menu", W1.menu], ["help", W1.help]]], inner = [g1, 0, 0.46, tight ? 0.14 : 0.34, tight ? 0.16 : 0.26];
  const wide = groups.map((g, i) => g.reduce((a, x) => a + x[1], 0) + (g.length - 1) * inner[i]), free = (L1 - L0 - wide.reduce((a, x) => a + x, 0)) / 4, at = {}; let x = L0; groups.forEach((g, i) => { for (const [n, wd] of g) { at[n] = { x: x + wd / 2, w: wd }; x += wd + inner[i]; } x += free - inner[i]; });
  const P = { W, H, u, w, h, big, slim, tight, view: { x: 0, y: EYE, d: D, l, r, b, t }, side,
    well: { x: X, y: Y, z: Z, s, W: COLS, H: ROWS }, FZ, BZ, PX, A, Bx, RX, rw, top, q, SLOT, next, hold, cabs, c, each,
    sheet: { x0: SX0, x1: SX1, y0: SY0, y1: SY1, z: 1.1, r: 0.16 }, words, count: film && { x0: words.x0, x1: words.x1, y0: SY0 + 0.55, y1: words.y0 - 0.5 }, prompt: { x0: PX0, x1: PX1, y0: 0.2, y1: 0.2 + PH, z: 2.5 }, stop: { x: PX1 + mix(0.32, 0.45, slim) + stop / 2, y: 0.3 + stop / 2, z: 2.9, s: stop }, ledge: { y: LY, z: LZ, edge: TE, at, tube: W1.tube }, gate: { x: X + 0.34, y: top + 0.115, z: FZ - 0.3, s: Math.min(0.34, (t - top - 0.42) / 2.2) }, goal: goalAt(X, top, t, Bx, w, big, W * H) } /* it stands on a foot on the bar of the roof */;
  /** A point of the room in pixels of the window */ P.spot = (x, y, z) => { const k = D / (D - z); return [((x * k - l) / w) * W, ((t - (EYE + (y - EYE) * k)) / h) * H]; };
  /** and back: the place in the plane z */ P.place = (px, py, z) => { const k = (D - z) / D, X = l + (px / W) * w, Y = t - (py / H) * h; return [X * k, EYE + (Y - EYE) * k]; };
  P.rect = (x0, y0, x1, y1, z) => { const a = P.spot(x0, y1, z), c = P.spot(x1, y0, z); return [a[0], a[1], c[0], c[1]]; };
  return P;
}

/** The rows of the prompt on its sheet. high: the sheet, low: the letters of the small words under it, size: the letters it would like, n: how many rows. All of them stand between the upper edge and the thin line over the small words, so in a low window they come closer together. */
export function plateRows({ high, low, size, n }) {
  const edge = high * 0.055, floor = high - low * 2.41 - 3; if (n > 1) size = Math.min(size, (floor - edge) / (1.2 + (n - 1) * 1.12));
  const lh = n > 1 ? Math.min(size * 1.32, (floor - edge - size * 1.2) / (n - 1)) : size * 1.32; return { size, lh, top: Math.min((high - low * 1.75 - n * lh) / 2 + high * 0.02, floor - size * 1.25 - (n - 1) * lh) };
}
