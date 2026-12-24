// The letterforms of worst-harness. All drawn here by hand as centre lines with a width; no font is used.
// Units: x-height 100, y up. A stroke = {p: [[x,y]...], w: [half width at each point], n: [normal at each point]}
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// path: ["M",x,y,"L",x,y,"C",x1,y1,x2,y2,x,y ...] -> dense points
export function dense(d) {
  const out = []; let i = 0, x = 0, y = 0;
  while (i < d.length) { const c = d[i++];
    if (c === "M") { x = d[i++]; y = d[i++]; out.push([x, y]); }
    else if (c === "L") { const X = d[i++], Y = d[i++], n = 60; for (let k = 1; k <= n; k++) out.push([lerp(x, X, k / n), lerp(y, Y, k / n)]); x = X; y = Y; }
    else if (c === "C") { const [a, b, e, f, X, Y] = d.slice(i, i += 6), n = 90; for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; out.push([u*u*u*x + 3*u*u*t*a + 3*u*t*t*e + t*t*t*X, u*u*u*y + 3*u*u*t*b + 3*u*t*t*f + t*t*t*Y]); } x = X; y = Y; } }
  return out;
}
export function even(pts, n) { // n points at equal distance
  const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = l.at(-1), out = []; let j = 0; for (let k = 0; k < n; k++) { const s = L * k / (n - 1); while (j < l.length - 2 && l[j + 1] < s) j++; const f = (s - l[j]) / (l[j + 1] - l[j] || 1); out.push([lerp(pts[j][0], pts[j + 1][0], f), lerp(pts[j][1], pts[j + 1][1], f)]); }
  out.length_ = L; return out;
}
export function stroke(d, { V = 13.5, H = 11.5, taper = [0, 0], tl = 30, side = 0, cut = [0, 0], closed = false, n = 220, width } = {}) {
  const p = even(dense(d), n), L = p.length_, nn = [], w = []; // w: [left, right] half width. side: 1 only the left one is tapered, -1 only the right one
  for (let i = 0; i < n; i++) { const a = p[closed ? (i - 1 + n - 1) % (n - 1) : Math.max(0, i - 1)], b = p[closed ? (i + 1) % (n - 1) : Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; nn.push([-ty / l, tx / l]);
    const vert = Math.abs(ty / l), s = i / (n - 1); let h = lerp(H, V, smooth(0, 1, vert)), k = 1; if (width) h = width(s, h, vert);
    if (taper[0]) k *= lerp(taper[0], 1, smooth(0, tl, s * L)); if (taper[1]) k *= lerp(taper[1], 1, smooth(0, tl, (1 - s) * L)); w.push([h * (side < 0 ? 1 : k), h * (side > 0 ? 1 : k)]); }
  // the inner side of a bend is never wider than the bend is round: no folds
  const cur = p.map((_, i) => { const m = 3, a = nn[Math.max(0, i - m)], b = nn[Math.min(n - 1, i + m)], x = a[0] * b[1] - a[1] * b[0]; return x / (L * (Math.min(n - 1, i + m) - Math.max(0, i - m)) / (n - 1)); });
  for (const q of [0, 1]) { const lim = w.map((v, i) => { const c = q ? -cur[i] : cur[i]; return c > .001 ? Math.min(v[q], .93 / c) : v[q]; }); for (let r = 0; r < 60; r++) for (let i = 1; i < n - 1; i++) lim[i] = Math.min(w[i][q], (lim[i - 1] + lim[i] * 2 + lim[i + 1]) / 4); lim.forEach((v, i) => { w[i][q] = v; }); }
  return { p, w, n: nn, L, closed, cut };
}
export function edge(s, i, u) { // the point across the stroke, u -1..1, with the slanted cuts
  const q = i / (s.p.length - 1) * s.L, [x, y] = s.p[i], [nx, ny] = s.n[i], tx = ny, ty = -nx, h = u > 0 ? s.w[i][0] : s.w[i][1]; let sh = 0; const R = 26;
  if (s.cut[0] && q < R) sh += s.cut[0] * u * h * (1 - q / R); if (s.cut[1] && s.L - q < R) sh += s.cut[1] * u * h * (1 - (s.L - q) / R);
  return [x + nx * u * h + tx * sh, y + ny * u * h + ty * sh];
}
export const outline = (s) => { const n = s.p.length, a = [], b = []; for (let i = 0; i < n; i++) { a.push(edge(s, i, 1)); b.push(edge(s, i, -1)); } return s.closed ? [a, b.reverse()] : [[...a, ...b.reverse()]]; };
// ---- 1. THE WORST ONE: heavy bands, narrow slits inside, the tall tops cut like the end of a strap
const K = 0.6, V0 = 17.5, H0 = 15.5, T = 100 - H0, B = H0; // quarter arcs of an ellipse, a little squarer than round
const q1 = (x, y, X, Y) => ["C", x, y + (Y - y) * K, X + (x - X) * K, Y, X, Y], q2 = (x, y, X, Y) => ["C", x + (X - x) * K, y, X, Y + (y - Y) * K, X, Y]; // q1 leaves upright, q2 leaves level
const O = { V: V0, H: H0 }, J = { ...O, tl: 46 };
export const strapFace = {
  w: { adv: 118, s: [["M",0,100,"L",0,46,...q1(0,46,29.5,B-1),...q2(29.5,B-1,59,46)], { ...O }, ["M",59,88,"L",59,46,...q1(59,46,88.5,B-1),...q2(88.5,B-1,118,46),"L",118,100], O] },
  o: { adv: 72, s: [["M",36,T+1.5,...q2(36,T+1.5,0,50),...q1(0,50,36,B-1.5),...q2(36,B-1.5,72,50),...q1(72,50,36,T+1.5)], { ...O, closed: true }] },
  r: { adv: 46, s: [["M",0,100,"L",0,0], O, ["M",7,46,"C",7,80,12,T,33,T,"L",49,T], { ...J, tl: 40, side: -1, taper: [.1, 0] }, ["M",0,94.5,"L",30,94.5], { V: 5.5, H: 5.5 }] },
  s: { adv: 64, s: [["M",61,86.5,"L",32,86.5,"C",12,86.5,2.5,82,2.5,71,"C",2.5,58,15,54.5,32,50,"C",50,45.5,62,42,62,29,"C",62,18,52,13.5,32,13.5,"L",1,13.5], { V: 16, H: 13.5, width: (s, h) => h - 1.2 * Math.max(0, 1 - Math.abs(s - .5) / .12) }] },
  t: { adv: 46, s: [["M",12,136,"L",12,44,...q1(12,44,40,B),"L",50,B], { ...O, cut: [.5, 0] }, ["M",-19,T,"L",46,T], O] },
  h: { adv: 65, s: [["M",0,146,"L",0,0], { ...O, cut: [.5, 0] }, ["M",7,46,"C",7,80,12,T,33,T,...q2(33,T,65,50),"L",65,0], { ...J, tl: 62, side: -1, taper: [.1, 0] }, ["M",0,94.5,"L",30,94.5], { V: 5.5, H: 5.5 }] },
  a: { adv: 64, s: [["M",5,87.5,"L",32,87.5,...q2(32,87.5,64,54),"L",64,0], { ...O, H: 12.5 }, ["M",64,51.5,"L",28,51.5,"C",13,51.5,1,44,1,31,"C",1,18,13,10.5,28,10.5,"L",64,10.5], { V: 14.5, H: 10.5 }] },
  n: { adv: 65, s: [["M",0,100,"L",0,0], O, ["M",7,46,"C",7,80,12,T,33,T,...q2(33,T,65,50),"L",65,0], { ...J, tl: 62, side: -1, taper: [.1, 0] }, ["M",0,94.5,"L",30,94.5], { V: 5.5, H: 5.5 }] },
  e: { adv: 70, s: [["M",4,46,"L",87.5,46], { ...O, H: 10 }, ["M",70,36,"L",70,52,...q1(70,52,35.5,T+1.5),...q2(35.5,T+1.5,0,50),"C",0,24,11,12.5,37,12.5,"L",68,12.5], { V: V0, H: 13.5 }] },
};
export const make = (face, ch, dx = 0, dy = 0, rot = 0, c = [0, 0]) => { const g = face[ch], out = []; for (let i = 0; i < g.s.length; i += 2) { const s = stroke(g.s[i], g.s[i + 1]); const R = (x, y) => { x -= c[0]; y -= c[1]; return [x * Math.cos(rot) - y * Math.sin(rot) + c[0] + dx, x * Math.sin(rot) + y * Math.cos(rot) + c[1] + dy]; }; s.p = s.p.map(([x, y]) => R(x, y)); s.n = s.n.map(([x, y]) => [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]); out.push(s); } return out; };
const GAP = 41, rot = 0.24, seq = "worst-harness", KERN = { wo: 1, or: -1, rs: -13, st: 0, ha: 0, ar: 0, rn: -9, ne: -2, es: -3, ss: -3 };
export const tilt = rot, PIN = [60, T]; // the t hangs at the right end of its bar
export function strapLayout(loose = 1) { // loose 0: all is well; 1: the t hangs at the strap
  const L = []; let x = 0; for (let i = 0; i < seq.length; i++) { const ch = seq[i]; if (ch === "-") { L.push({ ch }); x += 84; continue; } const g = strapFace[ch];
    L.push(ch === "t" ? { ch, x: x + 7 - 3 * loose, y: -13 * loose, rot: rot * loose, c: PIN } : { ch, x, y: 0, rot: 0 }); x += g.adv + GAP + (KERN[ch + seq[i + 1]] ?? 0) + (ch === "t" ? 11 : 0); }
  const t = L[4], h = L[6]; Object.assign(L[5], { a: [t.x + PIN[0], t.y + PIN[1]], b: [h.x, 97] }); return L; }
export const poly = (loops) => loops.map((l) => "M" + l.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join("L") + "Z").join("");

// ---- 3. WEIGHT IN ALL THE WRONG PLACES: level strokes heavy, upright ones thin (the old reversed contrast, once called a monstrosity)
const h3 = 17.5, v3 = 5, t3 = 100 - h3, b3 = h3, W3 = { V: v3, H: h3 }, pw = (k) => ({ V: v3, H: h3, width: (s, h, vert) => lerp(h3, v3, Math.pow(vert, k)) });
const foot = (x, l = 21, r = 21) => [["M",x-l,b3,"L",x+r,b3], W3], head = (x, l = 21, r = 21, y = t3) => [["M",x-l,y,"L",x+r,y], W3], arch3 = (x, X) => [["M",x-21,t3,"L",X-34,t3,"C",X-12,t3,X,t3-8,X,48,"L",X,10], pw(1)];
const f3 = (...a) => a.flat(1);
export const wrongFace = {
  w: { adv: 128, l: 21, r: 21, s: f3(head(0,21,17), head(64,17,17), head(128,17,21), [["M",0,90,"L",0,52,"C",0,b3+8,10,b3,32,b3,"C",54,b3,64,b3+8,64,52,"L",64,90], pw(1)], [["M",64,90,"L",64,52,"C",64,b3+8,74,b3,96,b3,"C",118,b3,128,b3+8,128,52,"L",128,90], pw(1)]) },
  o: { adv: 104, l: 5, r: 5, s: f3([["M",52,t3+1,"C",20,t3+1,0,72,0,50,"C",0,28,20,b3-1,52,b3-1,"C",84,b3-1,104,28,104,50,"C",104,72,84,t3+1,52,t3+1], { ...pw(1.3), closed: true }]) },
  r: { adv: 66, l: 21, r: 10, s: f3(foot(0,21,25), [["M",0,10,"L",0,90], W3], [["M",-21,t3,"L",36,t3,"C",54,t3,59,76,59,55], { V: 17, H: h3 }]) },
  s: { adv: 90, l: 5, r: 5, s: f3([["M",85,t3,"L",44,t3,"C",16,t3,0,78,0,66,"C",0,54,14,52,45,50,"C",76,48,90,46,90,34,"C",90,22,74,b3,46,b3,"L",3,b3], { width: (s, h, vert) => { const m = Math.exp(-Math.pow((s - .5) / .19, 4)); return lerp(lerp(h3, v3, Math.pow(vert, 1.1)), v3, m); } }]) },
  t: { adv: 66, l: 24, r: 8, s: f3([["M",0,138,"L",0,44,"C",0,b3+4,10,b3,34,b3,"L",70,b3], pw(1)], [["M",-24,t3,"L",62,t3], W3]) },
  h: { adv: 96, l: 21, r: 21, s: f3(foot(0,21,17), foot(96,17,21), head(0,21,5,146-h3), [["M",0,10,"L",0,140], W3], arch3(0,96)) },
  n: { adv: 96, l: 21, r: 21, s: f3(foot(0,21,17), foot(96,17,21), [["M",0,10,"L",0,90], W3], arch3(0,96)) },
  a: { adv: 88, l: 5, r: 21, s: f3([["M",4,t3,"L",44,t3,"C",74,t3,88,76,88,54,"L",88,10], pw(1)], [["M",88,54,"L",46,54,"C",14,54,0,48,0,34,"C",0,24,14,b3,42,b3,"L",109,b3], { width: (s, h, vert) => { const m = 1 - smooth(.25, .55, s); return lerp(lerp(h3, v3, Math.pow(vert, 1.1)), v3, m); } }]) },
  e: { adv: 104, l: 5, r: 5, s: f3([["M",0,50,"L",109,50], { V: v3, H: v3 }], [["M",104,45,"C",104,72,84,t3+1,52,t3+1,"C",20,t3+1,0,72,0,50,"C",0,28,20,b3,52,b3,"L",102,b3], pw(1.3)]) },
};
