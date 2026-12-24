// What the rare wind carries (inside/mistral.js): autumn leaves in five colours, from gold over orange to a deep red. They come up from behind the bark and out of the crown, and for a
// moment they lie together in the open sky as a letter in five bands; then the gust takes it apart and out to the right. Whoever knows the letter knows the name of the wind.
//   const g = createGather({ THREE, light, load })   load(mesh, texture): brings both to the graphics card      await g.prepare()   long before it is needed
//   g.start({ x, y, big })   middle of the letter, big: 1 or less; start(null): leaves fly past, but no letter     g.update(dt)     g.hush(): it dissolves softly, at once     TIMES: when it is complete, is torn, is gone
// Every way is one curve without a stop: fast behind the bark, slower the nearer the place is, never quite still while the letter can be read, then away with the gust, the lee side first.
import { ease, picture } from "./common.js"; import { createLeaves } from "./gust.js"; import url from "../plates/leaves-autumn.webp";
export const BANDS = [["#e6bf2e", ".X...X."], ["#e0982a", ".XX.XX."], ["#d97528", ".XXXXX."], ["#c4501f", ".X.X.X."], ["#a5231a", "XXX.XXX"]], CELL = 0.224, WIDTH = 7 * CELL, HEIGHT = 5 * CELL;
export const TIMES = { together: 2.3, torn: 2.42, over: 4.5 };
const DRIFT = 0.32, HOLD = (TIMES.together + TIMES.torn) / 2, LOOSE = 22, LIGHT = [0.278, 0.168, 0.278, 0.094]; // LIGHT: how bright each of the four pictures is
const F = [0, 1, 2, 3].map((i) => [i / 4, 0, 0.25, 1]), linear = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), clamp = (x) => Math.min(1, Math.max(0, x));
/** Where they lie, in cells, with their turn and size: about two leaves in a cell, up and down in turn, each turned differently, so that their lobes stand out at the edge. */
const TURNS = [0.35, -0.75, 0.95, -0.2, 1.3, -1.15, 0.6, -0.45], lay = () => BANDS.flatMap(([, row], r) => [...row.matchAll(/X+/g)].flatMap(({ index: i, 0: { length: n } }) => { const m = n === 1 ? 3 : Math.round(n * 2.2) + 1, inset = 0.36; return Array.from({ length: m }, (_, j) => ({ c: i - 0.5 + inset + (n - 2 * inset) * (n === 1 ? [0.1, 0.9, 0.35][j] : j / (m - 1)), r, dy: n === 1 ? [0.24, 0.02, -0.24][j] : [0.21, -0.21][j % 2], turn: TURNS[(j * 3 + i + r * 5) % 8], size: n === 1 ? 0.26 : 0.30 })); }));
export function createGather({ THREE, light, load = () => {}, rand = Math.random }) {
  const places = lay(), N = places.length + LOOSE, sheet = createLeaves({ THREE, light, n: N, order: -5 }) /* behind the bark with the words (things/face.js), before the crown */, { mesh, u } = sheet, hues = BANDS.map(([h]) => linear(h)), between = (a, b) => a + rand() * (b - a), P = [0, 0], /* a few degrees of colour to either side */ turned = ([a, b, c]) => { const k = between(-0.1, 0.1); return [a * (1 - k * 0.25), b * (1 + k), c * (1 + k)]; };
  let list = [], time = -1, torn = TIMES.torn, soft = 0, waiting = null, dead = false, warm = 0;
  const make = ({ x: X = -1.2, y: Y = 3.5, big = 1 } = {}, letter = true) => { const at = { x: X, y: Y }, cell = CELL * big;
    const leaf = (r) => { const k = (rand() * 4) | 0; return { hue: turned(hues[r]), kind: 1 + 1 / LIGHT[k], rect: F[k], lit: between(0.88, 1.12), p: between(0, 6.3), q: between(0, 6.3), hz: between(0.8, 1.25) }; };
    const all = (letter ? places : []).map(({ c, r, dy, turn, size }) => { const x = at.x + (c - 3) * cell + between(-0.012, 0.012), y = at.y + (2 - r + dy) * cell + between(-0.01, 0.01), crown = rand() < 0.2, by = TIMES.together + 0.05 - between(0, 0.4), lasts = between(0.95, 1.3);
      const from = crown ? [at.x + between(0.9, 2.6), at.y + between(-3.6, -2.2)] : [at.x + between(-4.6, -1.7), at.y + between(-2.9, -2.0)], way = crown ? [from[0] + between(0.5, 1.1), from[1] + between(1.0, 1.6)] : [from[0] + between(0.2, 0.9), y + between(0.0, 0.8)], near = crown ? [x + between(0.8, 1.4), y + between(0.4, 0.9)] : [x - between(0.7, 1.4), y + between(-0.15, 0.5)];
      return { ...leaf(r), size: size * big * between(0.93, 1.07), x, y, from, way, near, crown, by, begins: by - lasts, lasts, turn: Math.PI / 2 + turn + between(-0.15, 0.15), spin: between(-5, 5), tilt: between(-0.45, 0.45), roll: between(-9, 9), soft: between(0, 0.25), late: (1 - c / 6) * 0.16 + between(0, 0.2), pace: between(8.5, 12.5), lift: between(-0.9, 1.0), drag: between(0.32, 0.5) }; });
    // others only fly past, through the whole crown, before, during and after
    const loose = Array.from({ length: LOOSE }, (_, i) => { const big = i % 6 === 0, size = big ? between(0.36, 0.5) : between(0.18, 0.32), when = 0.2 + ((i + rand()) / LOOSE) * 2.7; return { ...leaf((rand() * 5) | 0), loose: true, size, begins: when, x: at.x + between(-2.6, -1.0), y: at.y + between(-4.9, -2.2), rise: between(0.6, 3.2), pace: between(5.5, 8) * (0.75 + 0.6 * size), turn: between(0, 6.3), spin: between(-5, 5), tilt: between(0, 6.3), roll: between(-8, 8), soft: big ? between(0.6, 1.2) : between(0, 0.5) }; });
    for (let i = all.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [all[i], all[j]] = [all[j], all[i]]; } return [...loose, ...all];
  };
  /** Where a leaf is at a moment, into P; returns how far it is from lying still, 0..1. */
  const where = (q, t) => {
    if (q.loose) { const s = t - q.begins; P[0] = q.x + q.pace * s; P[1] = q.y + q.rise * (1 - Math.exp(-s * 1.5)) + 0.22 * Math.sin(s * 3.1 * q.hz + q.p); return 1; }
    const s = clamp((t - q.begins) / q.lasts), k = 1 - (1 - s) ** 2.4, m = 1 - k, far = m * m * (3 - 2 * m), flutter = 0.16 * far, [a, b, c] = [q.from, q.way, q.near];
    let x = m * m * m * a[0] + 3 * m * m * k * b[0] + 3 * m * k * k * c[0] + k * k * k * q.x, y = m * m * m * a[1] + 3 * m * m * k * b[1] + 3 * m * k * k * c[1] + k * k * k * q.y; x += flutter * Math.sin(t * 4.1 * q.hz + q.p); y += flutter * Math.sin(t * 5.3 * q.hz + q.q);
    // it is never quite still: the whole letter drifts on with the wind and gives way like a cloth, each leaf trembles
    x += DRIFT * (t - HOLD) + 0.014 * Math.sin(q.x * 3 - t * 7) + 0.010 * Math.sin(t * 15 * q.hz + q.p); y += 0.030 * Math.sin(q.x * 3.2 - t * 6) + 0.010 * Math.sin(t * 13 * q.hz + q.q);
    const g = Math.max(0, t - torn - q.late), run = g - q.drag * (1 - Math.exp(-g / q.drag)); /* it starts from rest and gathers speed */ x += (soft ? 0.24 : 1) * q.pace * run; y += (soft ? -0.7 : q.lift) * run + 0.9 * Math.min(run, 0.3) * Math.sin(g * 5.5 * q.hz + q.p);
    P[0] = x; P[1] = y; return Math.max(far, clamp(g * 2.5));
  };
  return { mesh, get on() { return time >= 0; }, get time() { return time; },
    prepare: () => (waiting ??= (async () => { const b = picture(THREE, url); await b.ready; if (dead) return b.dispose(); u.uLeaves.value = b; await load(mesh, b); if (dead) return b.dispose(); /* one leaf that nobody sees: the graphics card gets everything ready */ if (time < 0) { sheet.put(0, 0, -20, 0, 0, 0, 1, 0.01, F[0], hues[0], 2, 0, 0, 1); sheet.flush(); sheet.count(1); mesh.visible = true; warm = 3; } })().catch(() => { waiting = null; })),
    start(at) { if (!u.uLeaves.value) return; list = make(at ?? {}, !!at); time = 0; torn = TIMES.torn; soft = 0; sheet.count(list.length); mesh.visible = true; },
    hush() { if (time >= 0 && !soft) { soft = 1e-4; torn = Math.min(torn, time); } },
    update(dt) { if (time < 0) { if (warm && !--warm) mesh.visible = false; return; } time += dt; if (soft) soft += dt; const all = soft ? 1 - ease(clamp(soft / 0.9)) : 1, D = 0.004;
      list.forEach((q, i) => { const t = time, s = t - q.begins; if (s <= 0) { sheet.put(i, 0, -20, 0, 0, 0, 1, 0.01, q.rect, q.hue, q.kind, 0, 0, 1); return; }
        where(q, t - D); const x0 = P[0], y0 = P[1]; const far = where(q, t + D), x1 = P[0], y1 = P[1], shutter = 1 / (2 * D * 75), g = q.loose ? 0 : Math.max(0, t - torn - q.late), left = q.loose ? 0 : (1 - clamp(s / q.lasts)) ** 1.7, more = g - 0.25 * (1 - Math.exp(-g / 0.25));
        const turn = q.loose ? q.turn + q.spin * s : q.turn + q.spin * left * 1.3 + q.spin * 1.3 * more + 0.10 * Math.sin(t * 11 * q.hz + q.q) * (0.4 + 0.6 * clamp(t - 1.6)), tilt = q.loose ? q.tilt + q.roll * s : q.tilt + q.roll * left + q.roll * more + 0.22 * Math.sin(t * 9 * q.hz + q.p), f = Math.cos(tilt);
        const alpha = all * (q.crown ? clamp(s / 0.3) : 1); sheet.put(i, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * shutter, (y1 - y0) * shutter, turn, Math.sign(f || 1) * Math.max(0.16, Math.abs(f)), q.size * (q.crown ? 0.5 + 0.5 * clamp(s / 0.4) : 1), q.rect, q.hue, q.kind, q.soft + 0.6 * far, alpha, q.lit * (0.84 + 0.16 * Math.abs(f))); });
      sheet.flush(); if (time > TIMES.over || all <= 0) { time = -1; mesh.visible = false; list = []; } },
    dispose() { dead = true; sheet.dispose(); } };
}
