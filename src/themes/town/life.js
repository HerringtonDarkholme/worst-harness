// Small life in the town: a few people who walk, stand and go home again, one flag, a pennant, smoke from some chimneys. One wind moves all of it. Nothing here loops: who comes, when, where to and for how long
// is thrown anew each time, and most of the time little happens. It means nothing for the work, so it must never ask for attention: no fast movement, nothing near the words.
//   back    behind all trains (platform, street, flag)        front   before them (meadow, farm lane, smoke)
import * as THREE from "three";
import { FOLK, WAYS } from "./folk.js";
import { FREE, pix } from "./train.js";

const MOST = 8, PUFFS = 40, FLAGS = [{ foot: [-3.05, 0.127, 1.62], high: 100, long: 38, wide: 23, shade: 1 }, { at: [2107, 1502, 30.4], high: 17, long: 17, wide: 9, shade: 0 }]; // sizes in points of the picture
// where smoke may rise: x, y, distance, how far it may go before it is gone (a sign or the board is above it)
const CHIMNEYS = [[167, 1523, 29.05, 78], [320, 1599, 28.05, 86], [659, 1462, 30.3, 62], [164, 958, 34.1, 62]];
// where people come from. `alone`: seconds between two of them; `stay`: how long somebody stands
const PLACES = [{ way: "platform", most: 3, alone: [8, 60], stay: [12, 70] }, { way: "street", most: 1, alone: [25, 120], stay: [0, 0] }, { way: "meadow", most: 1, alone: [40, 150], stay: [15, 50] }, { way: "farm", most: 1, alone: [40, 160], stay: [8, 30] }];
const any = (a, b) => a + (b - a) * Math.random(), pick = (l) => l[Math.floor(Math.random() * l.length)];

export function createLife({ shared, seen, lib, still, folk, free, order = 0.12, over = 0.45 }) {
  const back = new THREE.Group(), front = new THREE.Group(), flat = { depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const clear = "float clear(vec2 p,float far){ return p.x<rect.x||p.x>rect.z||p.y>rect.w-1.?1.:open(p,far); }", many = (n) => { const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute("position", q.attributes.position); for (const k of ["a", "b"]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.instanceCount = 0; return g; };
  const mesh = (group, g, uniforms, vertexShader, fragmentShader, at) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...flat, uniforms: { ...shared, ...free, ...uniforms }, vertexShader: `${seen} ${vertexShader}`, fragmentShader: `${lib} ${FREE} ${clear} ${fragmentShader}` })); m.frustumCulled = false; m.renderOrder = at; group.add(m); return m; };

  // ---- people: pictures of eight steps, two neighbours melted together. a: x, y, size, distance. b: row, column, next column, cover (and how far between the two)
  const [SW, SH] = FOLK.sheet, crowd = (group, at) => mesh(group, many(MOST), { folk: { value: folk } }, `attribute vec4 a,b; varying vec2 q,p; varying vec4 w; varying float far; void main(){ q=vec2(position.x+.5,.5-position.y)*vec2(72.,${FOLK.row}.); p=a.xy+(q-vec2(20.,${FOLK.foot}.))*a.z; w=b; far=a.w; gl_Position=seen(p); }`,
    `uniform sampler2D folk; varying vec2 q,p; varying vec4 w; varying float far; vec4 cell(float k){ return texture2D(folk,vec2((${FOLK.first.toFixed(2)}+k*${FOLK.gap}-20.+q.x)/${SW}.,1.-(w.x*${FOLK.row}.+clamp(q.y,.5,${FOLK.row - 0.5}))/${SH}.)); }
     void main(){ float f=fract(w.w),on=floor(w.w)/100.; vec4 c=mix(cell(w.y),cell(w.z),f); c*=on*clear(p,far-.04); if(c.a<.004) discard; gl_FragColor=c; }`, at);
  const groups = { back: crowd(back, order), front: crowd(front, over) }, people = [], next = PLACES.map((p) => any(0, p.alone[1] * 0.4)); let wind = 0.5, gust = 0.5, turn = any(4, 14), time = Math.random() * 900;
  const length = (l) => l.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - l[i - 1][0], p[2] - l[i - 1][2]) : 0), 0), along = (l, s) => { for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][2] - l[i - 1][2]); if (s <= d || i === l.length - 1) { const f = Math.min(1, Math.max(0, d ? s / d : 0)); return [0, 1, 2].map((k) => l[i - 1][k] + (l[i][k] - l[i - 1][k]) * f); } s -= d; } return l[0]; };
  const sub = (l, a, b) => { const n = Math.max(2, Math.round(Math.abs(b - a) / 0.2) + 1), L = length(l); return Array.from({ length: n }, (_, i) => along(l, (a + ((b - a) * i) / (n - 1)) * L)); }, nearest = (l, p) => { let k = 0, d = 9e9; const n = 60, L = length(l); for (let i = 0; i <= n; i++) { const q = along(l, (i / n) * L), e = Math.hypot(q[0] - p[0], q[2] - p[2]); if (e < d) { d = e; k = i / n; } } return k; };
  /** The whole errand of one person: ways to walk with pauses between them. */
  const errand = (place) => {
    const { line, doors } = WAYS[place.way], acts = [], stand = () => ({ wait: any(...place.stay), face: Math.random() < 0.72 ? 1 : 0 });
    if (doors) { const from = pick(doors), to = pick(doors); let u = nearest(line, from.at(-1)); acts.push({ way: from }); for (let i = Math.random() < 0.35 ? 2 : 1; i--; ) { let v; do v = any(0.03, 0.97); while (Math.abs(v - u) < 0.12 || people.some((x) => Math.abs((x.spot ?? 9) - v) < 0.05)); acts.push({ way: sub(line, u, v), spot: v }, stand()); u = v; } acts.push({ way: sub(line, u, nearest(line, to.at(-1))) }, { way: [...to].reverse() }); }
    else if (place.stay[1]) { const v = any(0, 0.12); acts.push({ way: sub(line, 1, v) }, stand(), { way: sub(line, v, 1) }); } else acts.push({ way: Math.random() < 0.5 ? line : [...line].reverse() });
    return acts;
  };
  const come = (i) => { const place = PLACES[i], rows = [...Array(FOLK.rows).keys()].filter((r) => !people.some((p) => p.row === r)); if (!rows.length) return; const row = pick(rows); people.push({ place: i, row, small: row === 5 ? 0.66 : 1, group: WAYS[place.way].back ? "back" : "front", acts: errand(place), s: 0, step: Math.random(), pace: any(0.15, 0.19), cover: 0, face: 0, pos: null }); };
  const walk = (p, dt) => { // false: gone
    const a = p.acts[0]; if (!a) { p.cover -= dt / 0.7; return p.cover > 0; } p.cover = Math.min(1, p.cover + dt / 0.7);
    if (a.wait !== undefined) { p.stood = true; p.face = a.face; a.wait -= dt; if (a.wait <= 0) { p.acts.shift(); p.spot = undefined; } return true; }
    if (a.spot !== undefined) p.spot = a.spot; const L = (a.L ??= length(a.way)), v = p.pace * (0.75 + 0.25 * p.small); p.stood = false; p.s += v * dt; p.step = (p.step + (v * dt) / (0.205 * p.small)) % 1; const q = along(a.way, p.s), r = along(a.way, p.s + 0.06), dx = r[0] - q[0], dz = r[2] - q[2]; p.pos = q;
    if (Math.hypot(dx, dz) > 0.01) p.way = Math.abs(dx) > Math.abs(dz) * (p.way < 2 ? 0.7 : 1.3) ? (dx > 0 ? 0 : 1) : dz > 0 ? 2 : 3; if (p.s >= L) { p.s = 0; p.acts.shift(); } return true;
  };
  const show = () => { const n = { back: 0, front: 0 }; people.sort((x, y) => (x.pos?.[2] ?? 0) - (y.pos?.[2] ?? 0)); for (const p of people) { if (!p.pos) continue; const g = groups[p.group].geometry, i = n[p.group]++, [x, y, d] = pix(p.pos[0], -p.pos[2], p.pos[1]), at = (p.step * FOLK.steps) % FOLK.steps, k = Math.floor(at), base = (p.way ?? 0) * FOLK.steps, c = p.stood ? FOLK.steps * 4 + p.face : base + k; g.attributes.a.setXYZW(i, x, y, FOLK.far / d, d); g.attributes.b.setXYZW(i, p.row, c, p.stood ? c : base + ((k + 1) % FOLK.steps), Math.round(Math.max(0, p.cover) * 100) + (p.stood ? 0.5 : Math.min(0.99, Math.max(0.01, at - k)))); }
    for (const k of ["back", "front"]) { const g = groups[k].geometry; g.instanceCount = n[k]; g.attributes.a.needsUpdate = g.attributes.b.needsUpdate = true; } };

  // ---- flags: the cloth hangs from its pole and lifts with the wind; two waves that never meet again in the same way run through it
  const cloth = FLAGS.map((f) => { const [x, y, d] = f.at ?? pix(f.foot[0], -f.foot[2], f.foot[1]), own = { foot: { value: new THREE.Vector4(x, y, d, f.high) }, size: { value: new THREE.Vector3(f.long, f.wide, f.shade) }, blow: { value: 0.5 }, run: { value: new THREE.Vector2(Math.random() * 6, Math.random() * 6) } };
    mesh(back, new THREE.PlaneGeometry(1, 1), own, `uniform vec4 foot; uniform vec3 size; varying vec2 q,p; void main(){ vec2 lo=vec2(-6.,-8.),hi=vec2(max(size.x+8.,foot.w*1.35*size.z),foot.w+8.); q=mix(lo,hi,position.xy+.5); p=foot.xy+vec2(q.x,-q.y); gl_Position=seen(p); }`, `uniform vec4 foot; uniform vec3 size; uniform float blow; uniform vec2 run; varying vec2 q,p;
      float wave(float u){ return (sin(u*5.2-run.x)*.62+sin(u*8.7-run.y)*.38)*u*size.y*(.05+.15*blow); }
      float cloth(vec2 q,float px,out float u,out float v){ float reach=size.x*mix(.44,.97,blow); u=(q.x-1.)/reach; float drop=(1.-blow)*size.x*.62*pow(max(u,0.),1.35)+wave(u); v=(foot.w-2.-drop-q.y)/size.y; float cut=size.z<.5?abs(v-.5)*2.-1.+max(u,0.):max(-v,v-1.); return smoothstep(-px,px,min(min(u*reach,(1.-u)*reach),-cut*size.y*(size.z<.5?.5:1.))); }
      void main(){ float px=max(.6,fwidth(q.x)*.7),u,v; vec4 o=vec4(0.); float w=foot.w>50.?1.5:.8;
        if(size.z>.5){ vec2 s=vec2(q.x/1.26,q.y+0.); float t=clamp(q.x/(foot.w*1.26),0.,1.),d=abs(q.y-q.x*.165); float dark=(1.-smoothstep(.6,2.4+t*1.5,d))*step(0.,q.x)*(1.-smoothstep(.96,1.,t)); vec2 g=vec2((q.x/1.26-foot.w*.80)/(foot.w*.17),(q.y-q.x*.165)/6.); dark=max(dark,(1.-smoothstep(.5,1.3,length(g)))*.8*blow); o=vec4(0.,0.,0.,dark*.36); }
        float pole=(1.-smoothstep(w-px,w+px*.4,abs(q.x)))*step(0.,q.y)*step(q.y,foot.w); vec3 wood=mix(vec3(.93,.90,.83),vec3(.56,.53,.50),smoothstep(-w,w,q.x)); o=mix(o,vec4(wood,1.),pole);
        float c=cloth(q,px,u,v); if(c>0.){ float slope=(wave(u+.03)-wave(u-.03))/.06/size.x,light=clamp(1.-slope*1.5-(1.-blow)*.10,.55,1.16); float half_=size.z<.5?0.:smoothstep(-.05,.05,v-.5),side_=size.z<.5?0.:smoothstep(-.03,.03,u-.48); vec3 k=size.z<.5?vec3(.700,.205,.155):mix(vec3(.145,.315,.225),vec3(.925,.880,.775),abs(half_-side_)); k*=light*(.96+.05*grain(q*1.7)); k*=1.-.22*(1.-smoothstep(0.,.10,u)); o=mix(o,vec4(k,1.),c); }
        float knob=1.-smoothstep(w*1.5-px,w*1.5+px*.4,length(q-vec2(0.,foot.w))); o=mix(o,vec4(mix(vec3(.96,.80,.42),vec3(.60,.40,.14),smoothstep(-w,w*1.5,q.x-q.y+foot.w)),1.),knob); o*=clear(p,foot.z-.05); if(o.a<.004) discard; gl_FragColor=o; }`, order - 0.02); return own; });

  // ---- smoke: a fire burns for some minutes, then it goes out. Never more than two at a time
  const haze = mesh(front, many(PUFFS), {}, `attribute vec4 a,b; varying vec2 e,p; varying vec4 l; varying float r,far; void main(){ e=position.xy*2.; l=b; r=a.z; far=a.w; p=a.xy+vec2(e.x,-e.y)*r; gl_Position=seen(p); }`,
    `varying vec2 e,p; varying vec4 l; varying float r,far; void main(){ float d=length(e); if(d>1.) discard; vec2 q=e*1.4+l.y*31.; float n=grain(q*1.5+l.z*.30)*.6+grain(q*3.6-l.z*.45)*.4,body=1.-smoothstep(.10,.98,d+(n-.5)*.80),lit=clamp(.55+.5*dot(e,vec2(-.62,.66))+.3*(n-.5),0.,1.); vec3 c=mix(vec3(.62,.615,.63),vec3(.93,.92,.90),lit); float o=body*l.x*clear(p,far-.1); gl_FragColor=vec4(c*o,o); }`, over + 0.02);
  const fires = CHIMNEYS.map(([x, y, far, high]) => ({ x, y, far, high, on: false, heat: 0, left: any(0, 90), beat: 0 })), puffs = []; for (const f of [fires[Math.floor(Math.random() * fires.length)]]) { f.on = true; f.left = any(60, 200); f.heat = 1; }
  const smoke = (dt) => { for (const f of fires) { if ((f.left -= dt) < 0) { f.on = !f.on && fires.filter((x) => x.on).length < 2; f.left = f.on ? any(60, 220) : any(50, 260); } f.heat += ((f.on ? 1 : 0) - f.heat) * (1 - Math.exp(-dt / 6)); if (f.heat > 0.04 && (f.beat -= dt) < 0 && puffs.length < PUFFS) { f.beat = any(0.42, 0.75); puffs.push({ f, x: f.x + any(-0.6, 0.6), y: f.y, t: 0, long: any(4.2, 5.6), up: any(0.85, 1.1), seed: Math.random() * 40, thick: f.heat * any(0.7, 1) }); } }
    const g = haze.geometry; let n = 0; for (let i = puffs.length; i--; ) { const p = puffs[i]; p.t += dt; if (p.t > p.long) { puffs.splice(i, 1); continue; } const u = p.t / p.long; p.y -= ((p.f.high * 1.32 * p.up) / p.long) * (1 - 0.5 * u) * dt; p.x += (3 + 15 * wind) * Math.min(1, p.t * 0.7) * dt; g.attributes.a.setXYZW(n, p.x, p.y, 3.4 + 12 * Math.pow(u, 0.8), p.f.far); g.attributes.b.setXYZW(n, Math.min(1, p.t * 3) * Math.pow(1 - u, 1.25) * 0.85 * p.thick, p.seed, p.t, 0); n++; } g.instanceCount = n; g.attributes.a.needsUpdate = g.attributes.b.needsUpdate = true; };

  // ---- the animals of the near meadow: they graze, now and then one lifts its head. Pose 0 is in the grass. `tall` has more poses than the others behind the one with its head up
  const UP = 9 / 13, rare = { odds: 0 }, flock = { tall: { top: UP }, ewe: { top: 1 }, wether: { top: 1 } }; for (const a of Object.values(flock)) Object.assign(a, { up: Math.random() < 0.3, left: any(2, 30), pose: 0, from: 0, to: 0, t: 1, long: 1 });
  const go = (a, to, long) => { a.from = a.pose; a.to = to; a.t = 0; a.long = long; }, graze = (dt) => { for (const [n, a] of Object.entries(flock)) { if ((a.left -= dt) < 0) {
    if (n === "tall" && a.to === UP && !a.met && Math.random() < (rare.odds += 0.0002)) { a.met = true; rare.odds = 0; a.left = any(2.6, 4.2); go(a, 1, 0.9); } else if (a.to === 1 && n === "tall") { a.left = any(3, 7); go(a, UP, 1.1); } else { a.met = false; a.up = !a.up; a.left = a.up ? any(4, 16) : any(9, 45); go(a, a.up ? a.top : any(0, 0.10) * a.top, any(1.3, 2.1)); } }
    if (a.t < 1) { a.t = Math.min(1, a.t + dt / a.long); a.pose = a.from + (a.to - a.from) * a.t * a.t * (3 - 2 * a.t); } } };

  const live = (dt) => {
    time += dt; if ((turn -= dt) < 0) { turn = any(5, 18); gust = any(0.18, 0.95); } wind += (gust - wind) * (1 - Math.exp(-dt / 2.6));
    cloth.forEach((c, i) => { const w = Math.min(1, Math.max(0.06, wind + 0.10 * Math.sin(time * 0.83 + i) * Math.sin(time * 0.37))); c.blow.value = w; c.run.value.x += dt * (1.5 + 4.2 * w); c.run.value.y += dt * (2.1 + 5.3 * w); });
    PLACES.forEach((p, i) => { if ((next[i] -= dt) < 0) { next[i] = any(...p.alone); if (people.filter((x) => x.place === i).length < p.most) come(i); } }); for (let i = people.length; i--; ) if (!walk(people[i], dt)) people.splice(i, 1); graze(dt);
  };
  if (still) { flock.tall.pose = UP; flock.wether.pose = 1; cloth.forEach((c) => (c.blow.value = 0.72)); for (const [v, row, face] of [[0.16, 1, 0], [0.63, 4, 1]]) people.push({ row, group: "back", pos: along(WAYS.platform.line, v * length(WAYS.platform.line)), stood: true, face, cover: 1, step: 0, way: 0 }); }
  else { let k = Math.round(any(500, 900)); while (k--) live(0.2); for (k = 60; k--; ) smoke(0.1); } // the town was there before we looked
  show();
  return { back, front, people, fires, flock, get wind() { return wind; }, update(dt) { if (still || dt <= 0) return; live(Math.min(dt, 0.1)); smoke(Math.min(dt, 0.1)); show(); }, dispose() { for (const g of [back, front]) for (const m of g.children) { m.geometry.dispose(); m.material.dispose(); } } };
}
