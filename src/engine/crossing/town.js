// The way into Tiny Town. The whole picture is a wall of split-flap cards, as in an old station. A wave runs over it, every card falls with its own weight and springs
// back a little, for a moment the wall is a board of departures, and the next wave turns the cards to the town. Four moments of each fall go into one picture, one for
// each sample of a pixel, so that a falling card is soft like in a film.
import { COMMON } from "./gpu.js";
const LETTERS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.,-'&", PLACES = ["HILL", "LAKE", "MILL LANE", "OLD BRIDGE", "GARDEN", "HARBOUR", "MARKET", "WOODS", "MEADOW", "STATION", "CLOCK TOWER", "ORCHARD", "RIVER", "NORTH END", "SUNNY SIDE", "FARM"];
const OLD = 0, NEW = 1, FIRST = 2, INKS = 4; // what a card can show: the old picture, the new one, or a letter in one of the inks

const WORLD = `${COMMON}
// k0: columns, rows (of the whole wall), columns and rows that the screen shows | k1: first wave: way x, way y, middle x, middle y | k2: the second | k3: how far, how wild, time since the new world came, holding since
// k4: camera: back, turn, nod, roll | k5: letters, atlas columns, atlas rows, - | k6: -, going, how much it is a wall, seconds that a card takes to turn
struct Card { a: u32, b: u32, angle: f32, was: f32, time: f32, open: f32, step: u32, rest: u32 }
const OLD = ${OLD}u; const NEW = ${NEW}u; const FIRST = ${FIRST}u;
fn spot(i: u32) -> vec2f { let n = vec2u(u.k[0].xy); let c = vec2f(f32(i % n.x), f32(i / n.x)) - (u.k[0].xy - 1.) * .5; return vec2f(c.x / u.k[0].z * u.aspect, -c.y / u.k[0].w); }
fn later(p: vec2f, w: vec4f, i: u32) -> f32 { let q = p * vec2f(1. / u.aspect, 1.); let line = dot(q, w.xy) + .5; let ring = length((q - w.zw) * vec2f(1.2, 1.)); return clamp(select(line, ring, dot(w.xy, w.xy) < .01) + (noise(vec3f(p * 4., u.seed)) - .5) * .22, 0., 1.1) * u.k[3].x + hash1(i * 13u + 5u) * u.k[3].y; }
`;
// A card has `time` while it turns. It starts gently, is quickest in the middle, comes to rest softly and springs back once, only just.
const TURN = `${WORLD}
@group(0) @binding(1) var<storage, read_write> cards: array<Card>; @group(0) @binding(2) var<storage, read> words: array<u32>;
fn letter(n: u32) -> u32 { return FIRST + 1u + u32(hash1(n) * 35.99); }
fn fall(x: f32) -> f32 { let k = clamp(x / .8, 0., 1.); let turn = k * k * k * (k * (k * 6. - 15.) + 10.); let rest = clamp((x - .8) / .2, 0., 1.); return PI * mix(turn, k, .06) - .085 * sin(rest * PI) * (1. - rest); }
@compute @workgroup_size(64) fn turn(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (i >= arrayLength(&cards)) { return; } var c = cards[i]; let p = spot(i); let first = later(p, u.k[1], i); let second = later(p, u.k[2], i + 7u); let came = u.k[3].z; let text = words[i]; let whole = u.k[6].w * (.9 + .2 * hash1(i + 3u));
  let near = smoothstep(first - .16, first + .04, u.t); let shut = c.a == NEW && c.time == 0.; c.open += (select(near, 0., shut) - c.open) * (1. - exp(-u.dt * select(13., 9., shut))); c.was = c.angle;
  if (c.time == 0.) { var start = false; let plain = f32(text) < f32(FIRST) + 3. * u.k[5].x; let other = plain && (c.rest & 1u) == 1u; // a few cards show one other letter on their way to the board, a few on their way to the town
    if (c.a != NEW) { let way = plain && (c.rest & 2u) == 2u && c.a == text && second > whole * .7; if (came >= second - select(0., whole, way)) { c.b = select(NEW, letter(i * 31u + 5u), way); if (way) { c.rest = c.rest & 1u; } start = true; }
      else if (c.a == OLD && u.t > first - select(0., whole * .15, other)) { c.b = select(text, letter(i * 17u + 3u), other); start = true; } else if (c.a != OLD && c.a != text) { c.b = text; start = true; }
      else if (u.k[3].w > .25 && u.r == 0. && plain && c.a == text && hash1(i * 7u + u32(u.t * 6.) * 131u) < u.dt * .03) { c.b = letter(i + u32(u.t * 60.)); start = true; } } // while the board waits, one card here and there turns and comes back
    if (start) { c.time = .0001; c.was = 0.; } }
  if (c.time > 0.) { c.time += u.dt; let x = c.time / whole; if (x >= 1.) { c.a = c.b; c.time = 0.; c.angle = 0.; c.was = 0.; } else { c.angle = fall(x); } }
  cards[i] = c; }
`;
const DRAW = `${WORLD}
@group(0) @binding(1) var<storage, read> cards: array<Card>; @group(0) @binding(2) var s: sampler; @group(0) @binding(3) var old: texture_2d<f32>; @group(0) @binding(4) var next: texture_2d<f32>; @group(0) @binding(5) var glyphs: texture_2d<f32>;
struct V { @builtin(position) at: vec4f, @location(0) @interpolate(perspective, centroid) q: vec2f, @location(1) @interpolate(flat) n: u32, @location(2) @interpolate(flat) kind: u32, @location(3) @interpolate(flat) angle: f32, @location(4) @interpolate(perspective, centroid) world: vec3f, @location(5) @interpolate(flat) sample: u32 }
const D = 1.55;
fn view(p: vec3f) -> vec4f { let k = u.k[4]; var q = p; q = vec3f(q.x * cos(k.y) + q.z * sin(k.y), q.y, q.z * cos(k.y) - q.x * sin(k.y)); q = vec3f(q.x, q.y * cos(k.z) - q.z * sin(k.z), q.z * cos(k.z) + q.y * sin(k.z)); q = vec3f(q.x * cos(k.w) - q.y * sin(k.w), q.x * sin(k.w) + q.y * cos(k.w), q.z); let w = D + k.x - q.z; return vec4f(q.x / u.aspect * 2. * D, q.y * 2. * D, (.35 - q.z) / 1.1 * w, w); }
@vertex fn card(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V { let c = cards[n / 7u]; let part = n % 7u; let corner = array(vec2f(0, 0), vec2f(1, 0), vec2f(0, 1), vec2f(0, 1), vec2f(1, 0), vec2f(1, 1))[i]; let m = spot(n / 7u); let size = vec2f(u.aspect / u.k[0].z, 1. / u.k[0].w); let gap = size.x * vec2f(.032, .03) * c.open; var o: V; o.n = n / 7u; o.kind = part;
  if (part >= 3u && c.time == 0.) { o.at = vec4f(2, 2, 0, 1); return o; } var p = vec3f((corner - .5) * size, -.0012); // part 0 is the case, 1 the upper half, 2 the lower one, 3 to 6 the falling one at four moments
  if (part > 0u) { let half = size.y * .5 - gap.y; let x = (corner.x - .5) * (size.x - 2. * gap.x); if (part == 1u) { p = vec3f(x, corner.y * half, 0.); } else if (part == 2u) { p = vec3f(x, -corner.y * half, 0.); } else { let a = mix(c.was, c.angle, (f32(part - 3u) + .5) / 4.); if (a < 0.) { o.at = vec4f(2, 2, 0, 1); return o; } o.angle = a; p = vec3f(x, corner.y * half * cos(a), corner.y * half * sin(a) + .0004); o.sample = 1u << (part - 3u); } }
  o.q = vec2f(corner.x, select(corner.y, .5 + .5 * corner.y, part > 0u)); if (part == 2u) { o.q.y = .5 - .5 * corner.y; } p += vec3f(m, 0.); o.world = p; o.at = view(p); return o; }
// what stands on card n at q: 0..1 from its lower left corner
fn face(id: u32, n: u32, q: vec2f, lod: f32) -> vec3f { if (id <= NEW) { let size = vec2f(1. / u.k[0].z, 1. / u.k[0].w); let p = spot(n) * vec2f(1. / u.aspect, 1.) + (q - .5) * size; let uv = vec2f(p.x + .5, .5 - p.y); if (id == OLD) { let beyond = smoothstep(.499, .501, max(abs(p.x), abs(p.y))); return textureSampleLevel(old, s, uv, lod + 5. * beyond).rgb * (1. - .5 * beyond); } let beyond = smoothstep(.499, .501, max(abs(p.x), abs(p.y))); return textureSampleLevel(next, s, uv, lod + 5. * beyond).rgb * (1. - .5 * beyond); }
  let k = (id - FIRST) % u32(u.k[5].x); let ink = (id - FIRST) / u32(u.k[5].x); let grid = u.k[5].yz; let at = (vec2f(f32(k % u32(grid.x)), f32(k / u32(grid.x))) + vec2f(q.x, 1. - q.y)) / grid; let a = textureSampleLevel(glyphs, s, at, lod + .5).r; let grain = .9 + .2 * hash1(id * 7u + n);
  let paper = array(vec3f(.0135, .0125, .0115), vec3f(.0135, .0125, .0115), vec3f(.012, .062, .040), vec3f(.33, .035, .02))[ink]; let paint = array(vec3f(.83, .78, .66), vec3f(.92, .58, .13), vec3f(.86, .82, .7), vec3f(.92, .86, .74))[ink]; return mix(paper * grain, paint, a); }
struct Out { @location(0) color: vec4f, @builtin(sample_mask) mask: u32 }
@fragment fn paint(v: V) -> Out { let c = cards[v.n]; let size = vec2f(u.aspect / u.k[0].z, 1. / u.k[0].w); let open = c.open; let sun = normalize(vec3f(-.42, .8, .95)); let eye = normalize(vec3f(0, 0, D) - v.world); var o: Out; o.mask = 15u; var col: vec3f; var normal = vec3f(0, 0, 1);
  if (v.kind == 0u) { let whole = face(c.a, v.n, v.q, 0.); let hole = vec3f(.006, .0062, .006) * (1. - .6 * smoothstep(.4, 1., v.q.y)); col = mix(whole, hole, smoothstep(0., .25, open)); o.color = vec4f(encode(col), 1.); return o; }
  var q = v.q; let falling = v.kind >= 3u; var id = c.a; var lod = 0.; let upper = v.kind == 1u; if (upper && c.time != 0.) { id = c.b; }
  if (falling) { let ca = cos(v.angle); let sa = sin(v.angle); lod = clamp(-log2(max(.06, abs(ca))), 0., 3.); if (ca < 0.) { id = c.b; q.y = 1. - q.y; normal = vec3f(0, sa, -ca); } else { normal = vec3f(0, -sa, ca); } o.mask = v.sample; }
  // corners are a little round
  let px = vec2f(size.x, size.y) * u.size.y; let e = abs(q - .5) * px; let r = px.x * .055 * open; let d = length(max(e - (px * .5 - r) + px.x * .032 * open, vec2f(0))) - r; if (open > .01) { if (d > .5) { discard; } if (!falling) { o.mask = array(1u, 1u, 9u, 13u, 15u)[u32(round(clamp(.5 - d, 0., 1.) * 4.))]; } } // the edge covers as many of the four samples as it covers of the pixel
  col = face(id, v.n, q, lod); let y = (q.y - .5) * 2.; // -1 at the lower edge, 0 at the hinge, 1 at the upper one
  let lit = max(0., dot(normal, sun)) / dot(vec3f(0, 0, 1), sun); let gloss = pow(max(0., dot(normalize(sun + eye), normal)), 60.); var shade = mix(1., .30 + .70 * lit, open * select(.0, 1., falling)); var shine = gloss * select(.05, .045, falling) * (.35 + .65 * v.q.y);
  if (!falling && c.time != 0.) { let a = mix(c.was, c.angle, .5); if (a > 0.) { let k = sun.y / sun.z; let end = cos(a) - sin(a) * k; let rise = sin(a); let soft = .05 + .34 * rise; let in = select(smoothstep(end - soft, end + soft * .4, y) * smoothstep(.02, -.04, y), smoothstep(end + soft, end - soft * .4, y) * smoothstep(-.02, .04, y), end > 0.); let side = smoothstep(-.02, .10 + rise * .2, q.x - rise * .05); shade *= 1. - .72 * in * mix(1., side, .7); } }
  let hinge = exp(-sq(y / .035)) ; let ao = 1. - .72 * hinge - .18 * smoothstep(.75, 1., y) * f32(upper); shade *= mix(1., ao, open * select(1., .35, falling)); let rim = exp(-sq((abs(y) - .965) / .02)) * select(.02, .13, falling) + exp(-sq((y - .055) / .02)) * .03; col = col * shade + vec3f(1., .93, .8) * (shine + rim * max(.2, lit)) * open;
  let far = length(v.world.xy * vec2f(1. / u.aspect, 1.)); col *= mix(1., 1.06 - .55 * far * far, open * u.k[6].z); let out = 1. - u.k[6].y; o.color = vec4f(encode(col), 1.); return o; }
`;
const LAST = `${COMMON} struct F { @builtin(position) at: vec4f } @vertex fn full(@builtin(vertex_index) i: u32) -> F { return F(vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2. - 1., 0, 1)); } @group(0) @binding(1) var t: texture_2d<f32>; @fragment fn last(@builtin(position) at: vec4f) -> @location(0) vec4f { let c = textureLoad(t, vec2i(at.xy), 0).rgb; let a = 1. - u.k[6].y; return vec4f(c * a, a); }`;

// one letter on each card. The faces of the page are not here, so it is the one that every station had
const drawType = () => { const W = 144, H = 196, across = 11, down = Math.ceil(LETTERS.length / across), c = new OffscreenCanvas(W * across, H * down), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#fff"; g.font = "600 158px 'Avenir Next Condensed','Helvetica Neue','Arial Narrow',sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic"; [...LETTERS].forEach((l, i) => g.fillText(l, (i % across + 0.5) * W, (Math.floor(i / across) + 0.5) * H + 56, W * 0.86)); return { picture: c.transferToImageBitmap(), across, down }; };
// the board between the two pictures: when, where, which platform
const write = ({ columns, rows, wide, high, rand, title }) => {
  const list = new Uint32Array(columns * rows).fill(FIRST), left = Math.round((columns - wide) / 2), top = Math.round((rows - high) / 2), put = (text, x, y, ink = 0) => [...text].forEach((l, i) => { const k = LETTERS.indexOf(l), at = x + i; if (k > 0 && at >= 0 && at < columns) list[y * columns + at] = FIRST + ink * LETTERS.length + k; });
  const places = [...PLACES].sort(() => rand() - 0.5), middle = Math.floor(high / 2), x = left + Math.max(1, Math.round(wide * 0.08)), end = left + wide - (x - left), status = wide >= 38; let time = 360 + Math.floor(rand() * 700), n = 0;
  for (let y = 1; y < rows - 1; y++) { // every other row, none beside the name
    if (Math.abs(y - top - middle) === 0 || (y - top - middle) % 2) continue; time += 2 + Math.floor(rand() * 14); put(`${String(Math.floor(time / 60) % 24).padStart(2, "0")}:${String(time % 60).padStart(2, "0")}`, x, y, 1); put(places[n++ % places.length].slice(0, Math.max(0, end - x - 9)), x + 7, y); put(String(1 + Math.floor(rand() * 6)), status ? end - 11 : end - 1, y, 2); if (status) put(rand() < 0.7 ? "ON TIME" : rand() < 0.5 ? "SOON" : "BOARDING", end - 8, y);
  }
  const name = ` ${title.toUpperCase().replace(/[^A-Z0-9 ]/g, "")} `, at = Math.round((columns - name.length) / 2), y = top + middle; [...name].forEach((l, i) => { list[y * columns + at + i] = FIRST + 3 * LETTERS.length + Math.max(0, LETTERS.indexOf(l)); }); return list;
};

export async function town({ hand, device, format, size, aspect, uniform, rand, turn: count = 0, title = "Tiny Town" }) {
  const high = 20, wide = Math.max(8, Math.round((high * aspect) / 0.735)), columns = wide + 8, rows = high + 6, N = columns * rows, T = GPUTextureUsage, samples = 4;
  const cards = hand.buffer(N * 32), words = hand.buffer(N * 4), first = new Uint32Array(N * 8); for (let i = 0; i < N; i++) { const x = i % columns, y = Math.floor(i / columns), out = x < 4 || x >= columns - 4 || y < 3 || y >= rows - 3; if (out) { first[i * 8] = OLD; } first[i * 8 + 7] = (rand() < 0.035 ? 1 : 0) | (rand() < 0.03 ? 2 : 0); }
  device.queue.writeBuffer(cards, 0, first); device.queue.writeBuffer(words, 0, write({ columns, rows, wide, high, rand, title })); const letters = drawType(), type = await hand.picture(letters.picture);
  const color = hand.texture(...size, format, 0, { sampleCount: samples, usage: T.RENDER_ATTACHMENT }), deep = hand.texture(...size, "depth24plus", 0, { sampleCount: samples, usage: T.RENDER_ATTACHMENT }), flat = hand.texture(...size, format);
  const [turn, paint, last] = await Promise.all([hand.compute(TURN, "turn"), hand.draw(DRAW, { vertex: "card", fragment: "paint", format, depth: true, samples }), hand.draw(LAST, { fragment: "last", format })]), bind = { turn: hand.bind(turn, { 0: uniform, 1: cards, 2: words }), last: hand.bind(last, { 0: uniform, 1: flat }) };
  // the ways of the wave: along a line, or out from a point
  const way = () => { if (rand() < 0.3) return [0, 0, (rand() - 0.5) * 0.7, (rand() - 0.5) * 0.5]; const a = (count++ * 2.4 + rand() * 0.9) % (Math.PI * 2), x = Math.cos(a), y = Math.sin(a), l = Math.abs(x) + Math.abs(y); return [x / l, y / l, (rand() - 0.5) * 0.6, (rand() - 0.5) * 0.4]; }, w1 = way(), w2 = way(), yaw = (rand() < 0.5 ? -1 : 1) * (0.075 + 0.035 * rand()), nod = (rand() - 0.5) * 0.06, smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * k * (k * (k * 6 - 15) + 10); };
  return {
    cover: 1.0, reveal: 1.1, early: 0.86,
    pictures(old, next) { bind.paint = hand.bind(paint, { 0: uniform, 1: cards, 2: hand.linear, 3: old, 4: next, 5: type }); },
    clock(s, k) { // the camera steps back while the wall is a wall
      const step = smooth(s.t / 0.75) * (1 - smooth((s.r - 0.22) / 0.58)), wait = Math.max(0, s.t - this.cover); k.set([columns, rows, wide, high, ...w1, ...w2, 0.4, 0.045, s.since < 0 ? -1 : s.since, s.since < 0 ? wait : 0, 0.2 * step, yaw * step + 0.012 * Math.sin(s.t * 0.7) * step, nod * step, 0, LETTERS.length, letters.across, letters.down, 0, 0, smooth((s.r - 0.88) / 0.12), step, 0.46]); },
    frame(enc, view) {
      const c = enc.beginComputePass(); c.setPipeline(turn); c.setBindGroup(0, bind.turn); c.dispatchWorkgroups(Math.ceil(N / 64)); c.end();
      const p = enc.beginRenderPass({ colorAttachments: [{ view: color.createView(), resolveTarget: flat.createView(), loadOp: "clear", storeOp: "discard", clearValue: [0.03, 0.03, 0.03, 1] }], depthStencilAttachment: { view: deep.createView(), depthLoadOp: "clear", depthStoreOp: "discard", depthClearValue: 1 } }); p.setPipeline(paint); p.setBindGroup(0, bind.paint); p.draw(6, N * 7); p.end(); hand.pass(enc, view, last, bind.last);
    },
  };
}
