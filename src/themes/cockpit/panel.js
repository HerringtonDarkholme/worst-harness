// The instruments in the closed lid of the subagents' bay: what the session came to so far, for the passenger's side of the dash, where there is nothing to read while no subagent works.
//   a stop-watch   the time on this prompt. It stands while the agent waits for an answer, and when the turn is over. A press asks for the usage
//   files changed  a counter, the lines added and removed, and two hands for them. A press shows the changes
//   tool calls     a counter, and how they divide into Read, Edit, Run and Web. The hand points to what runs now. Nothing to press
//   three lamps    Tests (opens that run), MCP sign-in (opens the servers), No answer
// Real parts in the hide: turned rings, hands on a hub under a domed glass, digits on drums. What is printed or lit comes from one sheet, laid over the lid; it is drawn again only when it says something else.
//   const panel = createPanel(parts, control);   panel.power(0..1);   panel.update(dt, state, { hover, still });   panel.press(name);   panel.live(name), panel.hint(name)   can it be pressed now, and what the hint says
import * as THREE from "three";
import { LABEL, fontVersion } from "../../engine/fonts.js";
import { createDrum, createHand, hintOf, newestOf, readingsOf, scaleOf } from "./readings.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), { PI, sin, cos } = Math;
// The lid in metres, and how many pixels of the page it is wide in a window of 1728. Everything on it is placed in such pixels.
const X0 = -0.0800, X1 = 0.4300, Y0 = 0.8980, Y1 = 1.0140, LINE = 0.9640, CSS = 690, H = CSS * (Y1 - Y0) / (X1 - X0), SHARP = 4, M = (X1 - X0) / CSS, xOf = (x) => X0 + x * M, yOf = (y) => Y1 - y * M;
const INK = "#fff3e2", SOFT = "#dcc7ab", AMBER = "#ffa04e", GOOD = "#a8ecb4", BAD = "#ff8a72", FAINT = "rgba(255,225,190,.55)";
const RAIL = (Y1 - LINE) / (Y1 - Y0) * H, READ = 87, ROW = 131, R = 47, MID = 65, FACE = R - 6.5; // rows: the line of light, the counters, the lamps. A dial: its radius, its middle, the radius of its scale
const X = [68, 292, 516], TEXT = [60, 60, 74]; // the middle of each dial, and how far from it its words begin
const NAMES = ["Read", "Edit", "Run", "Web"], LAMPS = [["tests", "Tests", [1, 0.075, 0.03], BAD], ["servers", "MCP sign-in", [1, 0.36, 0.06], AMBER], ["silent", "No answer", [1, 0.36, 0.06], AMBER]], PASSED = [0.12, 0.8, 0.25];
const DIGIT = 14.4, GAP = 1.2, TALL = 25, wideOf = (n) => n * DIGIT + (n - 1) * GAP, corner = (i) => (i / 4 + 1 / 8 - 0.5) * 2 * PI; // corner: Read, Edit, Run and Web each have a quarter of the ring, and their word stands outside at its middle
const ofScale = (n) => (scaleOf(n) * 1.5 - 0.75) * PI, HOLD = 0.8; // s that the hand stays with one kind, so that a row of short calls does not make it jump

// ---------------------------------------------------------------- the sheet
function draw(g, r, wide) {
  const put = (t, x, y, px, color = INK, align = "left") => { g.font = `600 ${px}px ${LABEL}`; g.letterSpacing = "0.2px"; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = color; g.fillText(t, x, y); return g.measureText(t).width; };
  const tick = (cx, a, r0, w, color) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = "butt"; g.beginPath(); g.moveTo(cx + sin(a) * r0, MID - cos(a) * r0); g.lineTo(cx + sin(a) * FACE, MID - cos(a) * FACE); g.stroke(); }, arc = (cx, a, b, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = "butt"; g.beginPath(); g.arc(cx, MID, FACE - w / 2, a - PI / 2, b - PI / 2); g.stroke(); };
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  for (const cx of X) { const l = g.createRadialGradient(cx, MID, 0, cx, MID, R - 4); for (const [at, c] of [[0, "#14110f"], [0.62, "#1d1713"], [0.9, "#33251a"], [1, "#573a24"]]) l.addColorStop(at, c); g.fillStyle = l; g.beginPath(); g.arc(cx, MID, R - 3, 0, 7); g.fill(); g.lineWidth = 0.35; for (let q = 4, i = 0; q < R - 4; q += 1.3, i++) { g.strokeStyle = `rgba(255,210,160,${0.025 + 0.003 * ((i * 7) % 10)})`; g.beginPath(); g.arc(cx, MID, q, 0, 7); g.stroke(); } }
  { g.strokeStyle = "rgba(255,150,70,.66)"; g.lineWidth = 1.2; let from = 5; for (const cx of [...X, CSS]) { const to = cx === CSS ? CSS - 6 : cx - R - 6; g.beginPath(); g.moveTo(from, RAIL); g.lineTo(to, RAIL); g.stroke(); from = cx + R + 6; } }
  const cap = (i, t) => put(t, X[i] + TEXT[i], RAIL - 13, 16); /** Words outside at the ring, in the four corners around a dial: lower left, upper left, upper right, lower right */ const around = (cx, words, px, color) => words.forEach((t, i) => put(t, cx + (i < 2 ? -33 : 33), i % 3 ? 27 : 113, px, color(i), i < 2 ? "right" : "left"));

  for (let i = 0; i < 60; i++) tick(X[0], (i / 60) * 2 * PI, FACE - (i % 5 ? 3 : 7), i % 5 ? 0.7 : 1.7, i % 5 ? FAINT : INK); cap(0, r.over ? "It took" : "This prompt"); put(r.clock.sign, X[0] + TEXT[0] + 35.2, READ + 7, r.clock.sign === "h" ? 15 : 22, INK, "center");
  for (let d = 0; d < 3; d++) for (let k = 1; k < 10; k++) tick(X[1], ofScale(k * 10 ** d), FACE - (k === 1 ? 7 : 3), k === 1 ? 1.7 : 0.7, k === 1 ? INK : FAINT); tick(X[1], ofScale(1000), FACE - 7, 1.7, INK); around(X[1], ["1", "10", "100", "1k"], 14.5, () => SOFT); put("lines", X[1], MID + 34, 13, SOFT, "center");
  cap(1, r.files === 1 ? "File changed" : "Files changed"); if (r.lines) { // in one row where there is room for it, else one below the other
    const [a, b] = r.lines, x = X[1] + TEXT[1] + wide[1] + 9, room = X[2] - R - 5 - x; g.font = `600 17.5px ${LABEL}`; const first = g.measureText(a).width; if (first + 6 + g.measureText(b).width <= room) { put(a, x, READ + 6.4, 17.5, AMBER); put(b, x + first + 6, READ + 6.4, 17.5, SOFT); } else { put(a, x, READ - 1.4, 14.5, AMBER); put(b, x, READ + 12.6, 14.5, SOFT); } }
  const most = Math.max(1, ...r.shares); for (let i = 0; i < 4; i++) { const a = corner(i) - PI / 4 + 0.06, b = corner(i) + PI / 4 - 0.06; arc(X[2], a, b, "rgba(255,215,170,.20)", 4.4); if (r.shares[i]) arc(X[2], a, a + (b - a) * (r.shares[i] / most), AMBER, 4.4); tick(X[2], a - 0.06, FACE - 7, 1.2, FAINT); } around(X[2], NAMES, 16, (i) => (r.lit === i ? INK : "rgba(236,212,178,.84)")); cap(2, "Tool calls");
  LAMPS.forEach(([key, name, , red], i) => { const on = key === "tests" ? r.tests : key === "servers" ? r.login.length : r.silent, old = !!on?.old, x = X[i] + TEXT[i] + 3, y = ROW - 4.6, color = on?.ok ? GOOD : red; if (on && !old) { const l = g.createRadialGradient(x, y, 1, x, y, 15); l.addColorStop(0, color); l.addColorStop(0.3, `${color}55`); l.addColorStop(1, `${color}00`); g.fillStyle = l; g.fillRect(x - 16, y - 16, 32, 32); } put(on?.text ?? name, x + 9, ROW, 14.5, !on ? "rgba(200,170,135,.78)" : old ? "rgba(222,194,160,.88)" : INK); });
}

// ---------------------------------------------------------------- the hide: grain, the light behind the letters, and the openings for the instruments
const HEAD = /* glsl */ `varying vec3 vLid; uniform float uPower,uTop; uniform vec4 uHole[3]; uniform vec4 uSlot[3]; uniform sampler2D tLight; vec3 lidGlow, lidLit;
  float lh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float ln(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y); }`;
const AT = `vec2((p.x+${(-X0).toFixed(4)})/${(X1 - X0).toFixed(4)},(p.y-${Y0.toFixed(4)})/${(Y1 - Y0).toFixed(4)})`;
const COLOUR = /* glsl */ `{ vec2 p=vLid.xy, m=${AT}; float edge=1.; for(int i=0;i<3;i++){ float d=length(p-uHole[i].xy)-uHole[i].z; if(d<0.) discard; edge*=.45+.55*smoothstep(.0,.0075,d-.0012); vec2 q=abs(p-uSlot[i].xy)-uSlot[i].zw; float e=max(q.x,q.y); if(e<0.) discard; edge*=.6+.4*smoothstep(.0,.004,e); }
  vec3 t=texture2D(tLight,m).rgb, wide=textureLod(tLight,m,5.).rgb*.7+textureLod(tLight,m,6.6).rgb*.8; diffuseColor.rgb*=edge; lidLit=wide*.62; lidGlow=t*1.02*(.90+.10*ln(p*900.)); }`;
const NORMAL = /* glsl */ `{ vec3 ty=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); float d=vLid.y-${LINE.toFixed(4)}, a=abs(d); normal=normalize(normal+ty*sign(d)*-.5*smoothstep(.0060,.0032,a)*smoothstep(.0008,.0030,a)); }`;
const GLOW = /* glsl */ `lidLit+=vec3(1.,.66,.40)*.24*(.35+.65*smoothstep(uTop-.095,uTop,vLid.y)); totalEmissiveRadiance+=(lidGlow+lidLit*diffuseColor.rgb*(.25+1.9*clamp(normal.y*1.7+.42,0.,1.6)))*uPower;`;
const after = (text, chunk, more) => text.replace(`#include <${chunk}>`, `#include <${chunk}>\n${more}`);

export function createPanel(parts, control) {
  const { node, material } = parts, lid = node.lid, group = new THREE.Group(), powered = [], slots = X.map(() => new THREE.Vector4());
  const u = { uPower: { value: 0 }, uTop: { value: 1 }, tLight: { value: null }, uHole: { value: X.map((x) => new THREE.Vector4(xOf(x), yOf(MID), (R - 1) * M, 0)) }, uSlot: { value: slots } };
  lid.updateMatrixWorld(true); let skin = null; const inv = lid.matrixWorld.clone().invert(), old = material.lid;
  lid.traverse((o) => { if (!o.isMesh) return; if (o.material !== old) { o.visible = false; return; } /* the plain lid had a line of light in it, and what lies behind the openings now */ skin = o; const P = o.geometry.attributes.position, m = inv.clone().multiply(o.matrixWorld), at = new Float32Array(P.count * 3), v = V(); let top = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(at, i * 3); if (v.x > 0.05 && v.x < 0.3) top = Math.max(top, v.y); } o.geometry.setAttribute("aLid", new THREE.BufferAttribute(at, 3)); u.uTop.value = top; });
  const hide = old.clone(); hide.lightMap = null; hide.aoMapIntensity = 0.2; hide.color.copy(old.color).multiplyScalar(1.25); hide.normalScale.copy(old.normalScale).multiplyScalar(1.7); skin.material = hide;
  hide.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("void main() {", "attribute vec3 aLid; varying vec3 vLid;\nvoid main() { vLid = aLid;"); s.fragmentShader = after(after(after(s.fragmentShader.replace("void main() {", `${HEAD}\nvoid main() {`), "color_fragment", COLOUR), "normal_fragment_maps", NORMAL), "emissivemap_fragment", GLOW); }; hide.customProgramCacheKey = () => "lid";
  const sheet = document.createElement("canvas"); sheet.width = Math.round(CSS * SHARP); sheet.height = Math.round(H * SHARP); const pen = sheet.getContext("2d"), light = new THREE.CanvasTexture(sheet); light.colorSpace = THREE.SRGBColorSpace; light.anisotropy = 16; u.tLight.value = light;
  const rays = new Map(), deep = (x, y) => { const k = `${x.toFixed(4)},${y.toFixed(4)}`; if (!rays.has(k)) rays.set(k, new THREE.Raycaster(V(x, y, 0), V(0, 0, -1)).intersectObject(skin)[0]?.point.z ?? -0.456); return rays.get(k); }; // how far away the hide is there

  // ---- materials, from those of the car. A dial stands in the shade of the wing, so its metal has the light of the cabin in it, from above
  const own = (name, color, more) => { const m = material[name].clone(); m.lightMap = m.aoMap = null; m.color.setRGB(...color); return Object.assign(m, more); };
  const roomy = (m, k) => { m.onBeforeCompile = (s) => { s.uniforms.uPower = u.uPower; s.fragmentShader = after(s.fragmentShader.replace("void main() {", "uniform float uPower;\nvoid main() {"), "emissivemap_fragment", `totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.70,.45)*uPower*${k.toFixed(3)}*(.16+1.5*pow(clamp(normal.y*.75+.40,0.,1.),1.6));`); }; m.customProgramCacheKey = () => `lid-metal-${k}`; m.side = THREE.DoubleSide; return m; };
  const chrome = roomy(own("chrome", [0.62, 0.60, 0.57], { roughness: 0.32, envMapIntensity: 1.6 }), 0.30), steel = roomy(own("satin", [0.60, 0.56, 0.50], { roughness: 0.38, envMapIntensity: 1.6 }), 0.25), pit = new THREE.MeshBasicMaterial({ color: 0x020201, side: THREE.DoubleSide }); // black, and behind the glass: no light needs to be reckoned for it
  const lit = (color, more, glow, k) => { const m = new THREE.MeshStandardMaterial({ color, emissive: glow, emissiveIntensity: 0, ...more }); powered.push((v) => { m.emissiveIntensity = k * v; }); return m; };
  const face = new THREE.MeshBasicMaterial({ map: light, color: 0 }), amber = lit(0x5a2c10, { roughness: 0.45 }, 0xff7a2c, 1.05), cream = lit(0x8a7a66, { roughness: 0.4 }, 0xffe6c4, 0.62), shadow = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.42, depthWrite: false });
  const printed = (geo, x = 0, y = 0) => { const P = geo.attributes.position, t = geo.attributes.uv; for (let i = 0; i < P.count; i++) t.setXY(i, (P.getX(i) + x - X0) / (X1 - X0), (P.getY(i) + y - Y0) / (Y1 - Y0)); return geo; }; // its print comes from the sheet
  const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); parent.add(o); return o; };
  const plate = (x, y, w, h, r) => { const s = new THREE.Shape(), q = r * M, [a, b, t, f] = [x * M, (x + w) * M, -y * M, -(y + h) * M]; s.moveTo(a + q, f); s.lineTo(b - q, f); s.quadraticCurveTo(b, f, b, f + q); s.lineTo(b, t - q); s.quadraticCurveTo(b, t, b - q, t); s.lineTo(a + q, t); s.quadraticCurveTo(a, t, a, t - q); s.lineTo(a, f + q); s.quadraticCurveTo(a, f, a + q, f); return s; };

  // ---- digits on drums, of which a strip bent like a drum is enough; all of them are one mesh
  const CELL = [128, 220], strip = document.createElement("canvas"); strip.width = CELL[0]; strip.height = CELL[1] * 12; const drum = new THREE.CanvasTexture(strip); drum.colorSpace = THREE.SRGBColorSpace; drum.anisotropy = 16;
  const number = () => { const d = strip.getContext("2d"); d.fillStyle = "#33271d"; d.fillRect(0, 0, strip.width, strip.height); d.fillStyle = "#fff6ea"; d.textAlign = "center"; d.font = `600 204px ${LABEL}`; for (let i = 0; i < 12; i++) d.fillText(String((i + 9) % 10), CELL[0] / 2, CELL[1] * i + 182); drum.needsUpdate = true; };
  const digits = new THREE.MeshBasicMaterial({ map: drum, vertexColors: true }), BENT = 10; powered.push((v) => { digits.color.setScalar(0.9 * v); face.color.setScalar(1.02 * v); });
  /** n digits, the left edge of the first at x, around the middle of their window */ const row = (parent, starts, z) => {
    const pos = [], col = [], uv = [], idx = [], list = starts.map(() => createDrum()); for (const x of starts) for (let i = 0; i <= BENT; i++) { const t = i / BENT - 0.5, a = t * 1.5, shade = cos(a * 1.55) ** 1.4; for (const s of [0, 1]) { pos.push((x + s * DIGIT) * M, (sin(a) / sin(0.75)) * 0.5 * TALL * M, (cos(a) - 1) * TALL * M * 0.8); col.push(shade, shade, shade); uv.push(s, 0); } if (i < BENT) { const k = pos.length / 3 - 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const geo = new THREE.BufferGeometry(); for (const [n, a, size] of [["position", pos, 3], ["color", col, 3], ["uv", uv, 2]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, size)); geo.setIndex(idx); mesh(parent, geo, digits, 0, 0, z); const T = geo.attributes.uv, lay = () => { list.forEach((d, k) => { const at = ((d.at % 10) + 10) % 10; for (let i = 0; i <= BENT; i++) for (const s of [0, 1]) T.setY((k * (BENT + 1) + i) * 2 + s, 1 - (at + 1.5 - (i / BENT - 0.5) * 1.12) / 12); }); T.needsUpdate = true; }; lay();
    let last = -1; return { /** text: its digits. count: what it counts, which says the way it turns */ show(text, count, now) { if (count === last) return; const up = count > last; last = count; list.forEach((d, i) => d.set(+text[i], up, now)); if (now) lay(); }, turn(dt) { let any = false; for (const d of list) any = d.turn(dt) || any; if (any) lay(); return any; } };
  };
  const wide = [70, wideOf(2), wideOf(4)], counters = [], windows = []; /** The window of a counter: of n digits, or of the four of the clock with their sign between them */
  const counter = (i, n) => {
    if (windows[i]) { windows[i].removeFromParent(); windows[i].traverse((o) => o.geometry?.dispose()); } const w = (wide[i] = i ? wideOf(n) : 70), mid = X[i] + TEXT[i] + w / 2, x = xOf(mid), y = yOf(READ), o = (windows[i] = new THREE.Group()); slots[i].set(x, y, (w / 2 + 1) * M, 13 * M); o.position.set(x, y, Math.max(deep(x - (w / 2 + 3) * M, y), deep(x + (w / 2 + 3) * M, y))); group.add(o);
    const frame = plate(-w / 2 - 3, -15.2, w + 6, 30.4, 4); frame.holes.push(plate(-w / 2 - 0.4, -12.6, w + 0.8, 25.2, 2)); mesh(o, new THREE.ExtrudeGeometry(frame, { depth: 0.0014, bevelEnabled: true, bevelSize: 0.0003, bevelThickness: 0.0003, bevelSegments: 2 }), steel, 0, 0, -0.0006);
    mesh(o, new THREE.PlaneGeometry((w + 4) * M, 29 * M), pit, 0, 0, -0.0075); if (!i) mesh(o, printed(new THREE.PlaneGeometry(6.4 * M, 25.4 * M), x, y), face, 0, 0, -0.0012); counters[i] = row(o, (i ? Array.from({ length: n }, (_, k) => k * (DIGIT + GAP)) : [1, 1 + DIGIT + GAP, 39, 39 + DIGIT + GAP]).map((k) => k - w / 2), -0.0022); o.traverse((q) => { q.receiveShadow = true; });
  };

  // ---- the dials: a turned ring, a face, hands on a hub under a domed glass. Two of them give way under a finger, and have a ring of light around them for it
  const handOf = (parent, mat, long, w, z, round) => {
    const h = new THREE.Group(), q = new THREE.Shape(); q.moveTo(-w * 0.5 * M, -9 * M); q.lineTo(w * 0.5 * M, -9 * M); q.lineTo(w * 0.22 * M, long * M); q.lineTo(-w * 0.22 * M, long * M); q.closePath(); const { geometry } = mesh(h, new THREE.ExtrudeGeometry(q, { depth: 0.0005, bevelEnabled: true, bevelSize: 0.00015, bevelThickness: 0.00015, bevelSegments: 1 }), mat), shade = mesh(h, geometry, shadow); shade.scale.set(1.5, 1, 0.01); h.position.z = z; parent.add(h);
    const move = createHand(-0.8 * PI, { round }), lay = () => { const a = -move.at; h.rotation.z = a; shade.position.set(0.0009 * cos(a) - 0.0016 * sin(a), -0.0009 * sin(a) - 0.0016 * cos(a), -0.0013); }; lay(); return { set(a, now) { move.set(a, now); if (now) lay(); }, turn(dt) { if (!move.turn(dt)) return false; lay(); return true; } };
  };
  const turned = (parent, points, mat, n = 144) => { const o = mesh(parent, new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)).reverse(), n), mat); o.rotation.x = PI / 2; return o; }, F = R * M, dome = Math.asin((F - 0.0032) / 0.16);
  const pane = material.glass.clone(); pane.envMapIntensity = 1.2; pane.roughness = 0.06;
  const dials = X.map((px, i) => {
    const cx = xOf(px), cy = yOf(MID), d = new THREE.Group(); d.position.set(cx, cy, Math.max(...[[0, 0], [0, F], [0, -F], [F, 0], [-F, 0]].map(([a, b]) => deep(cx + a, cy + b)))); group.add(d);
    turned(d, [[F + 0.0016, -0.0045], [F + 0.0016, 0.0010], [F + 0.0012, 0.0016], [F + 0.0002, 0.0020], [F - 0.0004, 0.0020]], steel); turned(d, [[F - 0.0004, 0.0020], [F - 0.0010, 0.0017], [F - 0.0030, 0.0002], [F - 0.0033, -0.0004]], chrome); turned(d, [[F - 0.0033, -0.0004], [F - 0.0036, -0.0050]], pit); mesh(d, printed(new THREE.CircleGeometry(F - 0.0032, 90), cx, cy), face, 0, 0, -0.0046);
    const hands = i === 0 ? [handOf(d, amber, 37, 3.0, -0.0030, true)] : i === 1 ? [handOf(d, cream, 26, 3.4, -0.0034), handOf(d, amber, 35, 3.4, -0.0024)] : [handOf(d, amber, 34, 3.4, -0.0030, true)]; turned(d, [[0.00001, -0.0008], [0.0024, -0.0009], [0.0032, -0.0016], [0.0033, -0.0045]], steel, 48);
    const glass = mesh(d, new THREE.SphereGeometry(0.16, 64, 20, 0, 2 * PI, 0, dome), pane, 0, 0, 0.0006 - 0.16 * cos(dome)); glass.rotation.x = PI / 2; glass.renderOrder = 6; return { d, z: d.position.z, hands };
  });
  dials[0].hands[0].set(0, true); dials[2].hands[0].set(PI, true); // before the first call it points down, between the ends of the ring
  { const mat = material.stitch.clone(), spots = []; mat.emissive.setRGB(0.42, 0.136, 0.031); powered.push((v) => { mat.emissiveIntensity = 0.42 * v; }); for (const y of [LINE - 0.0046, LINE + 0.0046]) for (let x = X0 + 0.004; x < X1 - 0.003; x += 0.0034) if (X.every((c, i) => Math.hypot(xOf(c) - x, yOf(MID) - y) > (R + 5) * M && !(y < LINE && x > xOf(c + TEXT[i] - 6) && x < xOf(c + TEXT[i] + wide[i] + 6)))) spots.push([x, y]);
    const o = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.00034, 0.0019, 2, 6), mat, spots.length), m = new THREE.Matrix4(), lie = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, PI / 2 + 0.1)); spots.forEach(([x, y], i) => o.setMatrixAt(i, m.compose(V(x, y, deep(x, y) + 0.0002), lie, V(1, 1, 1)))); group.add(o); }
  counter(0, 4); counter(1, 2); counter(2, 4);

  // ---- the lamps
  const jewels = LAMPS.map(([key, , color], i) => { const o = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: new THREE.Color(...color).multiplyScalar(0.10), roughness: 0.16, emissive: new THREE.Color(...color), emissiveIntensity: 0 }), lens = mesh(o, new THREE.SphereGeometry(0.0042, 32, 12, 0, 2 * PI, 0, 0.72), m, 0, 0, -0.0029); lens.rotation.x = PI / 2; mesh(o, new THREE.TorusGeometry(0.0031, 0.00055, 12, 48), steel); const x = xOf(X[i] + TEXT[i] + 3), y = yOf(ROW - 4.6); o.position.set(x, y, deep(x, y) + 0.0004); group.add(o); return { key, o, z: o.position.z, m }; });
  lid.add(group); group.traverse((o) => { o.castShadow = false; o.receiveShadow = !!o.isMesh && o.material !== pane; });

  // ---- what can be pressed: a place around each, the part that gives way, and a light that says so
  const nothing = new THREE.MeshBasicMaterial({ visible: false }), COPPER = [1, 0.36, 0.09], keys = {};
  const key = (name, [x, y, w, h], part, depth, ring, at) => { const o = mesh(group, new THREE.BoxGeometry(w * M, h * M, 0.004), nothing, xOf(x + w / 2), yOf(y + h / 2), deep(xOf(x + w / 2), yOf(y + h / 2)) + 0.003), m = new THREE.MeshBasicMaterial({ color: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, visible: false }); mesh(at, ring, m, 0, 0, 0.0005).renderOrder = 5; control(o, name, () => panel.hint(name), () => panel.payload(name)); keys[name] = { part, depth, m, down: 0, at: 0, light: 0 }; };
  const halo = () => new THREE.RingGeometry(F + 0.0017, F + 0.0027, 144), around = new THREE.RingGeometry(0.0037, 0.0047, 48), hold = (d) => { const o = new THREE.Group(); o.position.copy(d.d.position); o.position.z -= 0.0002; group.add(o); return o; }; // the light lies in the hide around the ring, and does not go down with it
  key("usage", [X[0] - R - 3, MID - R - 1, 147 + R, 97], dials[0], 0.0017, halo(), hold(dials[0])); key("diff", [X[1] - R - 3, MID - R - 1, 151 + R, 97], dials[1], 0.0017, halo(), hold(dials[1]));
  key("tests", [X[0] + 50, ROW - 15, 120, 21], jewels[0], 0.0011, around, jewels[0].o); key("servers", [X[1] + 50, ROW - 15, 120, 21], jewels[1], 0.0011, around, jewels[1].o);

  let r = null, power = 0, shown = "", kind = -1, kindFor = 0, fresh = true, before = [0, 0, 0, 0]; const damp = (a, b, k, dt) => (Math.abs(b - a) < 0.002 ? b : a + (b - a) * (1 - Math.exp(-k * dt)));
  const shine = () => jewels.forEach((j) => { const on = j.key === "tests" ? r?.tests : j.key === "servers" ? r?.login.length : r?.silent, good = on?.ok; if (j.key === "tests") j.m.emissive.setRGB(...(good ? PASSED : LAMPS[0][2])); j.m.emissiveIntensity = on ? (good ? 0.9 : 1.5) * (on.old ? 0.07 : 1) * power : 0; });
  const panel = {
    get readings() { return r; }, sheet,
    /** Can it be pressed now? Not while the lid is down, and a lamp only while it says something. */ live: (name) => !!r && lid.position.y > -0.001 && !!hintOf(name, r), hint: (name) => (r && hintOf(name, r)) || "", payload: (name) => (name === "tests" ? { id: r?.tests?.id } : undefined),
    press(name) { if (keys[name]) keys[name].down = 0.13; },
    power(v) { if (v === power) return; power = v; u.uPower.value = v; for (const f of powered) f(v); shine(); },
    /** still: values without movement */
    update(dt, state, { hover = null, still = false } = {}) {
      r = readingsOf(state); const away = lid.position.y < -0.11, now = still || fresh || away; fresh = false; if (group.visible === away) group.visible = !away; // nobody sees it: it stands right when the lid comes up again
      const newest = r.kind >= 0 ? r.kind : newestOf(before, r.shares); if ((kindFor -= dt) < 0) { before = r.shares; if (newest >= 0 && newest !== kind) { kind = newest; kindFor = HOLD; } }
      if (!r.calls) kind = -1; r.lit = r.works ? kind : -1;
      for (const [i, n] of [[1, Math.max(2, String(r.files).length)], [2, Math.max(4, String(r.calls).length)]]) if (wideOf(n) !== wide[i]) counter(i, n);
      const count = (i, v) => counters[i].show(String(v).padStart(i === 1 ? 2 : 4, "0"), v, now); counters[0].show(r.clock.text, Math.floor(r.seconds), now); count(1, r.files); count(2, r.calls);
      dials[0].hands[0].set((Math.floor(r.seconds) / 60) * 2 * PI, now); const lines = r.lines ? [r.removed, r.added] : [0, 0]; lines.forEach((v, i) => dials[1].hands[i].set(ofScale(v), now)); dials[2].hands[0].set(kind < 0 ? PI : corner(kind), now);
      for (const c of counters) c.turn(dt); for (const d of dials) for (const h of d.hands) h.turn(dt);
      for (const [name, k] of Object.entries(keys)) { const lit = hover === name && panel.live(name) ? 1 : 0; k.down -= dt; const at = damp(k.at, k.down > 0 ? 1 : 0, k.down > 0 ? 40 : 16, dt), glow = damp(k.light, lit || (k.down > 0 ? 1 : 0), 12, dt); if (at !== k.at) { k.at = at; (k.part.d ?? k.part.o).position.z = k.part.z - k.depth * at; } if (glow !== k.light || k.of !== power) { k.light = glow; k.of = power; k.m.color.setRGB(...COPPER).multiplyScalar(glow * 1.1 * power); k.m.visible = glow * power > 0; } }
      const says = [r.over, r.clock.sign, r.files === 1, r.lines, r.shares, r.lit, r.tests?.text, r.tests?.old, r.login.length > 0, r.silent, wide, fontVersion()].join("|"); if (says === shown) return; if (shown.split("|").at(-1) !== says.split("|").at(-1)) number(); shown = says; draw(pen, r, wide); light.needsUpdate = true; shine();
    },
  };
  return panel;
}
