// The menu of Chez Claude: a folded card in green boards. It is laid on the worktop with its cover up, stays so for a moment and opens. Two parts that know nothing of each other's inside:
//   printed   what stands on it: heads, groups, rows with dots and the value at the right, the pencil mark of the line that is pointed at
//   createCard  the thing itself: its pictures (art/kitchen-top/card.py, cover.py), its shadow, how it unfolds. A booklet instead of a card would only be another createCard
// All measures are points of the open card, from its middle; s says how large a point is in the window.
import * as THREE from "three";
import { onFonts, polyglot } from "../../engine/fonts.js";
import picture from "./card.avif";
import cover from "./cover.avif";
import { lettersThere } from "./letters.js";
import { clamp, ease, fit, inside, seeded } from "./words.js";

const CW = 1440, CH = 1100, IN = 92, FOLD = 62, PIC = [-744, -616, 744, 604]; // the card; from the border to the words; from the fold to the words; where the edges of its picture lie, moved so that the paper itself is in the middle
const SERIF = "'Alegreya', 'National Park', serif", INK = "#2a1710", SOFT = "#4b3021", PALE = "#6e5442", RED = "#86201b";
/** Seconds: it lands, one sees the cover, it opens, it shuts, it is taken away. */ export const TIMES = { land: 0.13, stay: 0.3, open: 0.31, shut: 0.22, leave: 0.12 };

/** How far the card has come: on 0..1 it lies there, open 0..1 it is unfolded. A click on the cover does not wait for the rest of the moment (hurry). */
export const createWay = () => { let on = 0, unfolded = 0, seen = 0; return { get on() { return on; }, get unfolded() { return unfolded; }, hurry() { seen = TIMES.stay; },
  step(dt, wanted, still = false) { if (still) { on = unfolded = wanted ? 1 : 0; return; } if (wanted) { if (unfolded > 0) seen = TIMES.stay; const land = Math.min(dt, (1 - on) * TIMES.land), stay = Math.min(dt - land, TIMES.stay - seen); on = Math.min(1, on + land / TIMES.land); if (on > 0.9999) on = 1; if (on === 1) seen += stay; unfolded = clamp(unfolded + (dt - land - stay) / TIMES.open, 0, 1); return; }
    const shut = Math.min(dt, unfolded * TIMES.shut); unfolded = Math.max(0, unfolded - shut / TIMES.shut); if (unfolded < 1e-4) unfolded = 0; on = Math.max(0, on - (dt - shut) / TIMES.leave); if (!on) seen = 0; } }; };

// ---------------------------------------------------------------- what is printed
const flourish = (g, x, y, sx, sy) => { // the small ornament in a corner: two leaves and a curl
  g.save(); g.translate(x, y); g.scale(sx, sy); g.beginPath(); g.moveTo(4, 46); g.bezierCurveTo(4, 20, 20, 4, 46, 4); g.moveTo(13, 40); g.bezierCurveTo(12, 24, 24, 12, 40, 13); g.bezierCurveTo(47, 14, 46, 24, 39, 23); g.moveTo(13, 40); g.bezierCurveTo(14, 47, 24, 46, 23, 39); g.lineWidth = 2; g.stroke();
  for (const t of [0, 1]) { g.save(); if (t) g.transform(0, 1, 1, 0, 0, 0); g.beginPath(); g.moveTo(48, 6); g.bezierCurveTo(58, -2, 68, 2, 74, 8); g.bezierCurveTo(66, 14, 56, 14, 48, 6); g.fill(); g.restore(); } g.beginPath(); g.arc(27, 27, 3.4, 0, 7); g.fill(); g.restore();
};
const border = (g) => { // two red lines round each page, and the ornaments
  g.strokeStyle = g.fillStyle = RED; for (const d of [-1, 1]) { const x0 = d < 0 ? -CW / 2 + 36 : 26, x1 = d < 0 ? -26 : CW / 2 - 36, y0 = -CH / 2 + 36, y1 = CH / 2 - 36; g.lineWidth = 3; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.lineWidth = 1.2; const q = 8; g.beginPath(); for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) { g.moveTo(x + sx * q, y + sy * 88); g.lineTo(x + sx * q, sy > 0 ? 0 : 0); g.moveTo(x + sx * 88, y + sy * q); g.lineTo((x0 + x1) / 2, y + sy * q); } g.stroke(); for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) flourish(g, x + sx * 6, y + sy * 6, sx, sy); }
};
const worn = (g) => { // handled for years: the edge and the fold are a little darker, the corners were bent once
  const wash = (x0, y0, x1, y1, a, box) => { const c = g.createLinearGradient(x0, y0, x1, y1); c.addColorStop(0, `rgba(120,78,40,${a})`); c.addColorStop(1, "rgba(120,78,40,0)"); g.fillStyle = c; g.fillRect(...box); }, X = CW / 2 + 12, Y = CH / 2 + 60;
  wash(-X, 0, -X + 74, 0, 0.30, [-X, -Y, 74, 2 * Y]); wash(X, 0, X - 74, 0, 0.30, [X - 74, -Y, 74, 2 * Y]); wash(0, -CH / 2 - 26, 0, -CH / 2 + 46, 0.24, [-X, -Y, 2 * X, Y - CH / 2 + 46]); wash(0, CH / 2 + 8, 0, CH / 2 - 60, 0.30, [-X, CH / 2 - 60, 2 * X, 120]); wash(0, 0, -96, 0, 0.30, [-96, -Y, 96, 2 * Y]); wash(0, 0, 54, 0, 0.16, [0, -Y, 54, 2 * Y]);
  for (const [sx, sy, d] of [[-1, 1, 62], [1, -1, 48], [1, 1, 76]]) { const x = (sx * CW) / 2, y = (sy * CH) / 2; g.strokeStyle = "rgba(110,72,38,.42)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - sx * d, y); g.quadraticCurveTo(x - sx * d * 0.46, y - sy * d * 0.42, x, y - sy * d * 0.86); g.stroke(); }
};
const wide = (g, text, x, y, gap) => { const w = [...text].reduce((n, c) => n + g.measureText(c).width + gap, -gap); let at = x - w / 2; const align = g.textAlign; g.textAlign = "left"; for (const c of text) { g.fillText(c, at, y); at += g.measureText(c).width + gap; } g.textAlign = align; return w; };

/** Where everything stands: rows [{ box, at, item }], heads, and the size of the letters. page: one long list without groups. */
const setting = (groups, foot) => {
  const X = [[-CW / 2 + IN, -FOLD], [FOLD, CW / 2 - IN]], top = -CH / 2 + 84, low = CH / 2 - 84, head = 172, cols = [[], []]; let px = 37, row = 56, room = 66;
  const count = groups.reduce((n, g) => n + g.items.length, 0), tall = (list, r, m) => list.reduce((n, g) => n + (g.name ? m : 0) + g.items.length * r, 0);
  if (groups.length > 1) { let n = 0; for (const g of groups) cols[n + g.items.length / 2 <= count / 2 && !cols[1].length ? 0 : 1].push(g), (n += g.items.length); } else { const all = groups[0]?.items ?? [], most = Math.max(9, Math.ceil(all.length / 2)); cols[0] = [{ items: all.slice(0, most) }]; cols[1] = [{ items: all.slice(most) }]; px = 35; }
  const space = [low - top - head, low - top - (foot ? 74 : 0)]; for (const i of [0, 1]) while (tall(cols[i], row, room) > space[i] && row > 41) { row -= 1; room = Math.max(50, room - 1); if (row < 47) px = Math.max(33, px - 0.5); } // the gaps give way before the letters
  const rows = [], heads = []; for (const i of [0, 1]) { let y = i ? top : top + head; const more = Math.min(34, Math.max(0, (space[i] - tall(cols[i], row, room)) / 4)); for (const [n, g] of cols[i].entries()) { if (n) y += more; if (g.name) { heads.push({ text: g.name, x: (X[i][0] + X[i][1]) / 2, y: y + room * 0.62, w: X[i][1] - X[i][0] }); y += room; } for (const item of g.items) { rows.push({ item, x0: X[i][0], x1: X[i][1], y, h: row }); y += row; } } }
  return { rows, heads, px, X, top, low };
};

const printed = (g, set, { title, sub, foot, hot }) => {
  worn(g); border(g); const { px, X, top, low } = set, mid = (X[0][0] + X[0][1]) / 2; g.textBaseline = "alphabetic"; g.textAlign = "center";
  { // the head, as over the door of a bistro: a line inside the letters, a shade behind them
    let z = 104; const set_ = () => (g.font = `italic 800 ${z}px ${SERIF}`); set_(); while (g.measureText(title).width > X[0][1] - X[0][0] - 120 && z > 50) { z -= 4; set_(); } const y = top + 78; g.fillStyle = "rgba(134,32,27,.34)"; g.fillText(title, mid + 5, y + 5); g.globalCompositeOperation = "destination-out"; g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = "#000"; g.strokeText(title, mid, y); g.globalCompositeOperation = "source-over"; g.fillStyle = RED; g.fillText(title, mid, y);
    const w = g.measureText(title).width / 2 + 30; g.strokeStyle = g.fillStyle = RED; g.lineWidth = 2.2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(mid + s * w, y - z * 0.24); g.bezierCurveTo(mid + s * (w + 26), y - z * 0.44, mid + s * (w + 44), y - z * 0.02, mid + s * (w + 78), y - z * 0.24); g.stroke(); g.beginPath(); g.arc(mid + s * (w + 84), y - z * 0.25, 3.6, 0, 7); g.fill(); }
    if (sub) { g.font = `italic 600 ${px * 0.86}px ${SERIF}`; g.fillStyle = SOFT; g.fillText(fit(g, sub, X[0][1] - X[0][0]), mid, y + 52); }
  }
  for (const h of set.heads) { g.font = `800 ${px * 0.74}px ${SERIF}`; g.fillStyle = RED; const w = wide(g, h.text.toUpperCase(), h.x, h.y, px * 0.13) / 2 + 20; g.strokeStyle = RED; g.lineWidth = 1.5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(h.x + s * w, h.y - px * 0.24); g.lineTo(h.x + s * Math.min(h.w / 2, w + 120), h.y - px * 0.24); g.stroke(); } }
  for (const [i, { item: it, x0, x1, y, h }] of set.rows.entries()) {
    const base = y + h * 0.5 + px * 0.29, on = !!it.name; g.textAlign = "right"; g.font = `italic 600 ${px * 0.9}px ${SERIF}`; let right = x1; if (it.detail) { const t = fit(g, it.detail, (x1 - x0) * (it.long ? 0.34 : 0.52)); g.fillStyle = SOFT; g.fillText(t, x1, base); right = x1 - g.measureText(t).width - 14; }
    g.textAlign = "left"; g.font = `600 ${px}px ${SERIF}`; g.fillStyle = on ? INK : PALE; const name = fit(g, it.label, right - x0 - (it.detail ? 26 : 0)); g.fillText(name, x0, base); const left = x0 + g.measureText(name).width;
    if (it.detail) { g.fillStyle = on ? "rgba(60,36,24,.72)" : "rgba(60,36,24,.45)"; for (let x = Math.ceil((left + 14) / 10) * 10; x < right; x += 10) { g.beginPath(); g.arc(x, base - 1.5, 1.45, 0, 7); g.fill(); } }
    if (hot === `menu ${i}` && on) pencil(g, x0, left, base, i, px);
  }
  g.textAlign = "center"; if (foot) { g.font = `italic 600 ${px * 0.8}px ${SERIF}`; g.fillStyle = SOFT; const c = (X[1][0] + X[1][1]) / 2; let lines = [foot]; if (g.measureText(foot).width > X[1][1] - X[1][0]) { const parts = foot.split("  ·  "), n = Math.ceil(parts.length / 2); lines = [parts.slice(0, n).join("  ·  "), parts.slice(n).join("  ·  ")]; } lines.forEach((t, i) => g.fillText(fit(g, t, X[1][1] - X[1][0]), c, low + 8 - (lines.length - 1 - i) * px)); }
};
const pencil = (g, x0, x1, base, seed, px) => { // a tick before the line and a stroke under the name, by hand
  const r = seeded(seed * 977 + 5); g.save(); g.strokeStyle = "rgba(52,50,56,.86)"; g.lineCap = g.lineJoin = "round"; for (const k of [0, 1]) { g.lineWidth = 3.1 - k * 1.5; g.globalAlpha = 1 - k * 0.45; g.beginPath(); g.moveTo(x0 - 38 + r() * 2, base - px * 0.30); g.lineTo(x0 - 28 + r() * 2, base - px * 0.02); g.lineTo(x0 - 12 + r() * 2, base - px * 0.62); g.stroke(); g.beginPath(); g.moveTo(x0 - 3, base + 8 + r() * 2); g.bezierCurveTo(x0 + (x1 - x0) * 0.3, base + 6 + r() * 5, x0 + (x1 - x0) * 0.7, base + 7 + r() * 4, x1 + 5, base + 6 + r() * 4); g.stroke(); } g.restore();
};

// ---------------------------------------------------------------- the card
function createCard({ paper, order }) {
  const canvas = document.createElement("canvas"), g = polyglot(canvas.getContext("2d")), flat = { depthTest: false, depthWrite: false, toneMapped: false, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const fresh = [], fetched = (url) => { const t = new THREE.Texture(), image = new Image(); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4; image.onload = async () => { await image.decode?.().catch(() => {}); t.image = image; t.needsUpdate = true; fresh.push(t); }; image.src = url; return t; }, load = fetched(picture), front = fetched(cover); let text = new THREE.CanvasTexture(canvas), key = "";
  const u = { page: { value: load }, cover: { value: front }, print: { value: text }, mid: { value: new THREE.Vector2() }, win: { value: new THREE.Vector2(1, 1) }, s: { value: 1 }, turn: { value: 0 }, lift: { value: 0 }, on: { value: 1 }, span: { value: new THREE.Vector4() }, pic: { value: new THREE.Vector4(...PIC) } }, grid = new THREE.PlaneGeometry(1, 1, 12, 12), group = new THREE.Group();
  const PUT = "gl_Position=vec4(o.x/win.x*2.-1.,1.-o.y/win.y*2.,0.,1.);";
  // side -1: the left page, which turns over the fold. side 1: the right one, which lies still
  const half = (side, z) => { const m = new THREE.Mesh(grid, new THREE.ShaderMaterial({ ...flat, uniforms: u, side: THREE.DoubleSide, vertexShader: `uniform vec2 mid,win; uniform float s,turn,lift; uniform vec4 pic; varying vec2 k; varying float back,shade; void main(){ vec2 q=vec2(uv.x,1.-uv.y); float d=q.x*${side < 0 ? "-pic.x" : "pic.z"},y=mix(pic.y,pic.w,q.y),x=${side}.*d,h=0.; k=vec2(${side}.*d,y); back=0.; shade=0.;
      ${side < 0 ? "x=-d*cos(turn); h=d*sin(turn); back=step(1.5708,turn); shade=sin(turn);" : ""} float e=1.+(h+lift)*.00028; vec2 o=mid+s*(vec2(x,y)*e-vec2(0.,(h+lift)*.5)); ${PUT} }`,
    fragmentShader: `uniform sampler2D page,print,cover; uniform vec4 pic; uniform float on,turn; varying vec2 k; varying float back,shade; void main(){ vec2 q=(k-pic.xy)/(pic.zw-pic.xy); q.y=1.-q.y; vec4 c=${side < 0 ? "back>.5?texture2D(cover,vec2(k.x/pic.x,q.y)):" : ""}texture2D(page,q),t=texture2D(print,q); ${side > 0 ? "t*=1.-smoothstep(3.02,3.12,turn); /* nothing shines through the closed cover while the card comes and goes */" : ""} if(back<.5) c.rgb*=1.-t.a+t.rgb; ${side < 0 ? "c.rgb*=mix(1.,back>.5?.80:.72,shade);" : "float over=smoothstep(.0,1.,sin(turn))*exp(-k.x/420.); c.rgb*=1.-.35*over;"} gl_FragColor=c*on; }` })); m.frustumCulled = false; m.renderOrder = z; group.add(m); };
  { const m = new THREE.Mesh(grid, new THREE.ShaderMaterial({ ...flat, uniforms: u, vertexShader: `uniform vec2 mid,win; uniform float s; uniform vec4 span; varying vec2 p; void main(){ p=mix(span.xy-110.,span.zw+130.,vec2(uv.x,1.-uv.y)); vec2 o=mid+s*p; ${PUT} }`,
    fragmentShader: "uniform vec4 span; uniform float on,lift; varying vec2 p; float box(vec2 o,float r){ vec2 c=(span.xy+span.zw)*.5+o,b=(span.zw-span.xy)*.5-r,d=abs(p-c)-b; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; } void main(){ float a=.42*(1.-smoothstep(-34.,52.+lift*.5,box(vec2(14.,26.+lift*.6),30.)))+.40*(1.-smoothstep(-6.,13.,box(vec2(3.,6.),12.))); gl_FragColor=vec4(vec3(.07,.03,.015)*a,a)*on; }" })); m.frustumCulled = false; m.renderOrder = order; group.add(m); }
  half(1, order + 0.1); half(-1, order + 0.2); group.visible = false; paper.scene.add(group);
  return { fresh,
    /** The print: drawn again only when the key, the size or the sharpness is another one. */
    print(name, s, ratio, fn) { const w = Math.round((PIC[2] - PIC[0]) * s * ratio), h = Math.round((PIC[3] - PIC[1]) * s * ratio), id = `${w} ${h} ${name}`; if (id === key) return; key = id; if (canvas.width !== w || canvas.height !== h || !text) { canvas.width = w; canvas.height = h; text?.dispose(); text = new THREE.CanvasTexture(canvas); u.print.value = text; } text.colorSpace = THREE.NoColorSpace; text.premultiplyAlpha = true; text.generateMipmaps = false; text.minFilter = THREE.LinearFilter; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const k = s * ratio; g.setTransform(k, 0, 0, k, -PIC[0] * k, -PIC[1] * k); fn(g); text.needsUpdate = true; },
    /** open: 0 folded .. 1 open, on: how much of it is there */
    pose([x, y], s, [W, H], open, on) { group.visible = on > 0.004; if (!group.visible) return; const a = ease(open), c = Math.cos(Math.PI * (1 - a)); u.mid.value.set(x, y); u.win.value.set(W, H); u.s.value = s; u.turn.value = Math.PI * (1 - a); u.lift.value = (1 - on) * 60; u.on.value = on; u.span.value.set(c > 0 ? (-CW / 2) * c : 0, -CH / 2, CW / 2, CH / 2); },
    stale() { key = ""; }, dispose() { paper.scene.remove(group); group.children.forEach((m) => m.material.dispose()); grid.dispose(); load.dispose(); front.dispose(); text?.dispose(); },
  };
}

// ---------------------------------------------------------------- the menu, for the theme
export function createMenu({ paper, still, say = () => {}, renderer = null }) {
  const card = createCard({ paper, order: 20 }), off = onFonts(() => card.stale()), css = document.documentElement.style; css.setProperty("--card", `url("${picture}")`); /* for card.css */ const way = createWay(); let open = false, page = "", zones = [], box = null, last = null, idle = 0;
  return {
    get open() { return open; }, get page() { return page; }, set page(p) { page = p; }, toggle(on = !open, to = "") { open = on; page = to; if (!on) zones = []; }, /** The cover was clicked: no more waiting. */ hurry: way.hurry,
    pick(x, y) { if (!open) return null; const z = zones.find((z) => inside(z.box, x, y)); return z ? { name: z.name, payload: z.payload, over: `menu ${z.key}`, hint: "", cursor: z.name ? undefined : "point" } : inside(box, x, y) ? { name: "menu.stay", over: "menu", hint: "", cursor: "point" } : { name: "menu", hint: "" }; },
    /** groups: [{ name, items: [{ label, detail, name, payload }] }]. title, sub: the head. foot: the last line. */
    update(dt, L, { title, sub, foot, groups, over, shown }) {
      const { on: lay, unfolded: was } = way; way.step(dt, open, still); if (open && !still) { if (lay < 1 && way.on === 1) say("menu.land"); if (!was && way.unfolded) say("menu.turn"); }
      if (!way.on && card.fresh.length && renderer && (idle += dt) > 0.4) { idle = 0; renderer.initTexture(card.fresh.shift()); } // its pictures are on the graphics card before it is asked for, one at a time
      if (open) last = { title, sub, foot, groups }; if (!last || (!open && !way.on)) return void card.pose([0, 0], 1, [1, 1], 0, 0); const count = last.groups.reduce((n, g) => n + g.items.length, 0);
      const s = Math.min((L.W - 20) / (CW + 48), (L.H - 20) / (CH + 60), Math.max(L.k, 13.2 / 37)), mid = [clamp((L.paper[0] + L.paper[2]) / 2, (CW / 2) * s + 12, L.W - (CW / 2) * s - 12), clamp((L.paper[1] + L.paper[3]) / 2, (CH / 2 + 40) * s + 6, Math.max((CH / 2 + 40) * s + 6, L.H - (CH / 2 + 14) * s - 6))], set = setting(last.groups, last.foot), hot = open ? over : null;
      box = [mid[0] - (CW / 2) * s, mid[1] - (CH / 2) * s, mid[0] + (CW / 2) * s, mid[1] + (CH / 2) * s]; zones = open && way.unfolded > 0.94 ? set.rows.map((r, i) => ({ ...r.item, key: i, box: [mid[0] + (r.x0 - 40) * s, mid[1] + r.y * s, mid[0] + (r.x1 + 10) * s, mid[1] + (r.y + r.h) * s] })) : [];
      if (way.unfolded || way.on === 1) /* not while it lands: the letters are hidden under the cover until it opens */ card.print(`${JSON.stringify(last)}|${count}|${/^menu \d/.test(hot ?? "") ? hot : ""}|${lettersThere()}`, s, paper.ratio, (g) => printed(g, set, { ...last, hot })); card.pose(mid, s, [L.W, L.H], way.unfolded, shown * ease(way.on));
    },
    dispose() { css.removeProperty("--card"); off(); card.dispose(); },
  };
}
