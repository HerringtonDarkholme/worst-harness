// The arms of the octopus. Each is one painted picture, arm and tool together (art/kitchen-top/arms), bent softly along its middle line: the tool stays stiff and goes where it is told, the arm follows,
// and the root stays where it comes in at the edge of the window. A shadow of the same shape lies under it: the higher the arm, the further away and the softer.
//   a: the way along the arm in its picture, 0 at the root;  n: across it.  All places are points of the picture of the worktop.
import * as THREE from "three";
import chop from "./arm-chop.webp";
import stir from "./arm-stir.webp";
import ladle from "./arm-ladle.webp";
import jar from "./arm-jar.webp";
import take from "./arm-take.webp";
import LINES from "./arms.json";

// grip: from here on it is tool and stiff. hold: the spot of the tool that goes to its place. size: points for one pixel of the picture. grow: how much thicker the root is than painted. sink: how the tool goes into the soup
const KIND = {
  chop: { file: chop, grip: 780, hold: [1330, 430], size: 0.6, grow: 1.35, high: 46 },
  stir: { file: stir, grip: 830, hold: [1527, 556], size: 0.54, grow: 1.6, high: 60, sink: [1360, 1450] },
  ladle: { file: ladle, grip: 860, hold: [1514, 625], size: 0.44, grow: 1.7, high: 60, sink: [1400, 1560] },
  take: { file: take, grip: 1000, hold: [1270, 520], size: 0.60, grow: 1.35, high: 50 },
  give: { file: take, line: "take", mirror: true, grip: 1000, hold: [1270, 520], size: 0.60, grow: 1.35, high: 50 }, // the same arm from the other side: the light comes from above in both
  pat1: { file: take, line: "take", grip: 1000, hold: [1390, 540], size: 0.56, grow: 1.35, high: 40 }, pat2: { file: take, line: "take", grip: 1000, hold: [1390, 540], size: 0.56, grow: 1.35, high: 40 }, // two empty arms that clap, once, when the goal is reached
  jar: { file: jar, grip: 1150, hold: [465, 1427], size: 0.53, grow: 1.5, high: 60, tall: [1300, 1.3] },
};
const STEP = 20, N = 28, ROWS = 19 /* points across the skin: with only two, every bend tore the painted skin into steps */, BASIS = { left: [1, 0, 0, 1], right: [-1, 0, 0, 1], top: [0, 1, 1, 0] };
const VERT = "attribute vec2 at; attribute float up; uniform vec4 view; uniform vec2 slant; uniform float layer; varying vec2 v; varying float h; void main(){ v=uv; h=up; vec2 q=(at+slant*up-view.xy)/view.zw; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,layer,1.); }";

const LATE = new Set([take, ladle]); // these two are not on the worktop when it appears
export function createArms({ view, late }) {
  const group = new THREE.Group(), arms = {}, waits = [], pics = new Map(); // one picture serves several arms
  for (const [name, K] of Object.entries(KIND)) {
    const { w, h, line } = LINES[K.line ?? name], root = K.mirror ? "right" : LINES[K.line ?? name].root, long = root === "top" ? h : w, wide = root === "top" ? w : h, cols = Math.ceil(long / STEP) + 1, rows = ROWS, B = BASIS[root];
    const known = pics.get(K.file), pic = known ?? (LATE.has(K.file) ? late.picture(K.file, { anisotropy: 4 }) : { map: new THREE.Texture(), there: true }), { map } = pic; if (!known) pics.set(K.file, pic); if (!known && pic.there) { map.colorSpace = THREE.NoColorSpace; map.premultiplyAlpha = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 4;
    waits.push(new Promise((yes, no) => { const i = new Image(); i.onload = () => { map.image = i; map.needsUpdate = true; yes(); }; i.onerror = no; i.src = K.file; })); }
    const geo = new THREE.BufferGeometry(), at = new Float32Array(cols * rows * 2), up = new Float32Array(cols * rows), uv = new Float32Array(cols * rows * 2), index = [];
    for (let i = 0; i < cols; i++) { const a = Math.min(long, i * STEP); for (let j = 0; j < rows; j++) { const k = i * rows + j, f = j / (rows - 1), s = (root === "right") !== !!K.mirror ? 1 - a / long : a / long; uv.set(root === "top" ? [f, 1 - s] : [s, 1 - f], k * 2); if (i && j) index.push(k - rows - 1, k - rows, k - 1, k - rows, k, k - 1); } }
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(cols * rows * 3), 3)); geo.setAttribute("at", new THREE.BufferAttribute(at, 2)); geo.setAttribute("up", new THREE.BufferAttribute(up, 1)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(index);
    const along = root === "top" ? "1.-v.y" : (root === "right") !== !!K.mirror ? "1.-v.x" : "v.x", u = { map: { value: map }, view, slant: { value: new THREE.Vector2() }, layer: { value: 0 }, sink: { value: new THREE.Vector2(...(K.sink ?? [1e5, 1e5])) }, under: { value: 0 }, light: { value: new THREE.Vector3(0.95, 0.88, 0.87) } };
    const skin = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fragmentShader: `varying vec2 v; varying float h; uniform sampler2D map; uniform vec2 sink; uniform float under; uniform vec3 light;
      void main(){ vec4 c=texture2D(map,v); if(c.a<.004) discard; float a=(${along})*${long.toFixed(1)}; float d=smoothstep(sink.x,sink.y,a+sin(v.y*41.)*6.)*under; c.rgb*=light*(1.-.35*smoothstep(0.,.35,d)); c*=1.-.93*d; gl_FragColor=c; }` })); // what is under the soup is hardly seen
    const shade = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...u, slant: { value: new THREE.Vector2(0.7, 1.05) }, layer: { value: 0.8 - Object.keys(arms).length * 0.08 }, deep: { value: 0.8 } }, vertexShader: VERT, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, depthTest: true, depthFunc: THREE.LessDepth, depthWrite: true, /* where the arm is bent sharply its skin lies double, but the shadow must not */ side: THREE.DoubleSide, fragmentShader: `varying vec2 v; varying float h; uniform sampler2D map; uniform vec2 sink; uniform float deep,under;
      void main(){ vec2 px=(5.+h*.30)/vec2(textureSize(map,0)); float l=clamp(log2(3.+h*.22),1.,6.),a=0.; for(int i=0;i<9;i++){ float t=float(i)*2.4,r=sqrt(float(i)/8.); a+=texture2D(map,v+vec2(cos(t),sin(t))*r*px,l).a; } a/=9.; a*=1.-.8*smoothstep(sink.x,sink.y,(${along})*${long.toFixed(1)})*under; if(a<.006) discard;
        gl_FragColor=vec4(mix(vec3(1.),vec3(.20,.12,.10),a*deep),1.); }` }));
    shade.renderOrder = 2; skin.renderOrder = 3; skin.visible = shade.visible = pic.there; skin.frustumCulled = shade.frustumCulled = false; group.add(shade, skin);
    const mid = (a) => { const i = Math.min(line.length - 2, Math.floor(a / 20)), f = a / 20 - i; return line[i] + (line[i + 1] - line[i]) * f; };
    const X = new Float32Array(cols), Y = new Float32Array(cols), T = new Float32Array(cols), g = Math.round(K.grip / STEP), P = new Float32Array(2 * (N + 2)), G = new Float32Array(2 * (N + 2)), D = new Float32Array(N + 2), way_ = new Float32Array(g + 1);
    // The painted arm is not straight. slope: how steep its middle line runs there, against the picture; way_: how long the painted way is from the grip to each spot
    const slope = (i) => Math.atan2(mid(Math.min(cols - 1, i + 1) * STEP) - mid(Math.max(0, i - 1) * STEP), (Math.min(cols - 1, i + 1) - Math.max(0, i - 1)) * STEP); for (let i = g - 1; i >= 0; i--) way_[i] = way_[i + 1] + Math.hypot(STEP, mid((i + 1) * STEP) - mid(i * STEP));
    let wide_ = 1; arms[name] = {
      root, skin, shade, uniforms: u, seen: 1, kind: K, stretch: 1,
      /** at: where the tool goes. turn: its angle. lift: how high it is. edge: the point at the border of the window where the arm comes in. out: the direction in which it goes on out there. It is one soft curve from the grip to the edge and
          runs on straight outside, so it cannot fold and its end is never seen, however large the window is. An arm that comes from far is thicker at its root and swings more, or it would look like a rope. */
      lay({ at: [x, y], turn = 0, lift = 0, scale = 1, edge, out: [ox, oy], wave = 0, beat = 0, under = 0 }) {
        wide_ = scale; const S = K.size * scale, [hx, hy] = K.hold, ha = root === "top" ? hy : hx, hn = root === "top" ? hx : hy, c = Math.cos(turn), s = Math.sin(turn); u.under.value = under;
        const way = (a) => (K.tall && a > K.tall[0] ? K.tall[0] + (a - K.tall[0]) * K.tall[1] : a); // a lid seen a little more from above than it was painted
        for (let i = g; i < cols; i++) { const a = Math.min(long, i * STEP), da = (way(a) - way(ha)) * S, dn = (mid(a) - hn) * S, ax = B[0] * da + B[2] * dn, ay = B[1] * da + B[3] * dn; X[i] = x + c * ax - s * ay; Y[i] = y - lift * 0.5 + s * ax + c * ay; T[i] = turn; }
        // ---- the curve: from the grip, in the direction in which the painted arm leaves it, to the edge
        const gs = slope(g), bx = -(B[0] * Math.cos(gs) + B[2] * Math.sin(gs)), by = -(B[1] * Math.cos(gs) + B[3] * Math.sin(gs)), dx = c * bx - s * by, dy = s * bx + c * by, x0 = X[g], y0 = Y[g], n0 = Math.hypot(ox, oy); ox /= n0; oy /= n0;
        let [ex, ey] = edge; const short = 110 * scale - ((ex - x0) * -B[0] + (ey - y0) * -B[1]); if (short > 0) { const f = short / Math.max(0.3, -B[0] * ox - B[1] * oy); ex += ox * f; ey += oy * f; } // the grip is close to the edge or beyond it: the curve ends as much further out
        const far = Math.hypot(ex - x0, ey - y0), h = far * 0.42, swing = wave * far * 0.5, nx = -oy, ny = ox, w1 = Math.sin(beat) * swing * 0.5, w2 = Math.sin(beat * 0.83 + 2) * swing, x1 = x0 + dx * h + nx * w1, y1 = y0 + dy * h + ny * w1, x2 = ex - ox * h + nx * w2, y2 = ey - oy * h + ny * w2;
        D[0] = 0; for (let n = 0; n <= N; n++) { const t = n / N, q = 1 - t, a = q * q * q, b = 3 * q * q * t, d = 3 * q * t * t, e = t * t * t; P[n * 2] = a * x0 + b * x1 + d * x2 + e * ex; P[n * 2 + 1] = a * y0 + b * y1 + d * y2 + e * ey; if (n) D[n] = D[n - 1] + Math.hypot(P[n * 2] - P[n * 2 - 2], P[n * 2 + 1] - P[n * 2 - 1]); const u0 = q * q, u1 = 2 * q * t, u2 = t * t, gx = u0 * (x1 - x0) + u1 * (x2 - x1) + u2 * (ex - x2), gy = u0 * (y1 - y0) + u1 * (y2 - y1) + u2 * (ey - y2), gl = Math.hypot(gx, gy) || 1; G[n * 2] = gx / gl; G[n * 2 + 1] = gy / gl; } G[N * 2 + 2] = ox; G[N * 2 + 3] = oy;
        const plain = way_[0] * S, over = Math.max(0, D[N] / plain - 1), thick = K.grow * (1 + 0.42 * Math.min(1.6, over)), half = Math.max(mid(0), wide - mid(0)) * S * thick, whole = Math.max(plain, D[N] + 60 * scale + half), run = whole - D[N]; P[N * 2 + 2] = ex + ox * run; P[N * 2 + 3] = ey + oy * run; D[N + 1] = whole; arms[name].stretch = whole / plain;
        for (let i = g - 1, n = 1; i >= 0; i--) { const d = (way_[i] / way_[0]) * whole; while (n < N + 1 && D[n] < d) n++; const f = Math.min(1, (d - D[n - 1]) / Math.max(1e-6, D[n] - D[n - 1])), sx = P[n * 2] - P[n * 2 - 2], sy = P[n * 2 + 1] - P[n * 2 - 1]; X[i] = P[n * 2 - 2] + sx * f; Y[i] = P[n * 2 - 1] + sy * f; const ux = G[n * 2 - 2] + (G[n * 2] - G[n * 2 - 2]) * f, uy = G[n * 2 - 1] + (G[n * 2 + 1] - G[n * 2 - 1]) * f; /* the direction turns evenly between two points: with one for each piece the skin had steps in a sharp bend */ const m = slope(i), px = -(B[0] * Math.cos(m) + B[2] * Math.sin(m)), py = -(B[1] * Math.cos(m) + B[3] * Math.sin(m)); T[i] = Math.atan2(px * uy - py * ux, px * ux + py * uy); }
        for (let r = 0; r < 2; r++) for (let i = 1; i < g; i++) T[i] = T[i] * 0.5 + (T[i - 1] + T[i + 1]) * 0.25; // the painted line has small steps
        for (let i = 0; i < cols; i++) { const a = Math.min(long, i * STEP), t = Math.max(0, (g - i) / g), m = mid(a), th = T[i], cs = Math.cos(th), sn = Math.sin(th), k = S * (1 + (thick - 1) * t); for (let j = 0; j < rows; j++) { const n = ((j / (rows - 1)) * wide - m) * k, ax = B[2] * n, ay = B[3] * n, q = i * rows + j; at[q * 2] = X[i] + cs * ax - sn * ay; at[q * 2 + 1] = Y[i] + sn * ax + cs * ay; up[q] = lift + K.high * scale * t * (0.6 + 0.4 * t) + 5; } }
        geo.attributes.at.needsUpdate = geo.attributes.up.needsUpdate = true;
      },
      end: () => [X[0], Y[0]], show(on) { if (on && !pic.there) pic.want(); skin.visible = shade.visible = on && pic.there; }, /** Its picture is needed soon. */ want() { pic.want?.(); }, /** Is this point of the picture on the arm or its tool? Coarse: the band along its middle. */
      hit(px, py) { if (!skin.visible) return false; for (let i = 0; i < cols; i++) { const t = Math.max(0, (g - i) / g), r = 62 * K.size * wide_ * (1 + 1.6 * t); if (Math.hypot(px - X[i], py - Y[i]) < r) return true; } return false; },
      dispose() { geo.dispose(); map.dispose(); skin.material.dispose(); shade.material.dispose(); },
    };
  }
  return { group, arms, ready: Promise.all(waits), dispose() { for (const a of Object.values(arms)) a.dispose(); } };
}
