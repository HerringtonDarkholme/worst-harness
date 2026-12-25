// The picture of the worktop. Three steps, and the first two are only done when something in them has changed:
//   table   the still picture with everything cold and empty, and over it the places that are different now, cut from a second picture where everything cooks (art/kitchen-top/sheet.py)
//   print   the words. They come as sharp letters without a ground (`ink`, window pixels); here they become ink: they take away light from the paper, the card, the cloth or the enamel they are on, so they have
//           its shine, its shadow and its grain. On the baking paper they also follow its folds (relief: how high the sheet lies; art/kitchen-top/table.py)
//   last    what lives: steam, what simmers and is stirred, small lamps. Then the arms with their shadows (arms.js)
// There are three pictures, one for each shape of window, each with a margin of wood for the windows between them.
import * as THREE from "three";
import tallPlate from "./tall.avif";
import tallParts from "./tall-parts.avif";
import tallRelief from "./tall-relief.webp";
import midPlate from "./mid.avif";
import midParts from "./mid-parts.webp";
import midRelief from "./mid-relief.webp";
import widePlate from "./wide.avif";
import wideParts from "./wide-parts.avif";
import wideRelief from "./wide-relief.webp";
import tallNear from "./tall-near.avif";
import midNear from "./mid-near.avif";
import wideNear from "./wide-near.avif";
import allParts from "./all-parts.avif";
import carryParts from "./carry-parts.avif";
import berryParts from "./berry.avif";
import wareParts from "./wares.avif";
import { createBerry } from "./berry.js";
import { createWares } from "./wares.js";
import { createNear } from "./near.js";
import { createHours } from "./hours.js";
import { createTraces } from "./traces.js";
import { createArms } from "./arms.js";
import { createLate } from "./late.js";
import { SHAPES, SHEETS, MARGIN } from "./places.js";

const FILES = { tall: [tallPlate, tallParts, tallRelief], mid: [midPlate, midParts, midRelief], wide: [widePlate, wideParts, wideRelief] }, [BX, BY] = MARGIN, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const map = (file, flat) => { const t = new THREE.Texture(); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = !flat; t.minFilter = flat ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; const done = new Promise((yes, no) => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; yes(); }; i.onerror = () => no(new Error("A picture of the kitchen could not be read")); i.src = file; }); return [t, done]; };
const GL = `
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float grain(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y); }
    vec3 real(vec3 c){ return mix(c/12.92,pow((max(c,0.)+.055)/1.055,vec3(2.4)),step(.04045,c)); } vec3 code(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
    // steam: it rises from the pot, so from here it drifts up the picture, leans to the right and tears into wisps. pot: where the food is seen, its radius, how much
    float steam(vec2 p,vec4 pot,float n){ vec2 q=(p-pot.xy)/pot.z; q.y+=.75; q.x-=.10-.10*q.y; float d=length(q*vec2(1.25,.80)); if(d>1.7) return 0.; float a=(1.-smoothstep(.10,1.45,d))*pot.w; vec2 w=q*vec2(2.1,1.15)+vec2(n,n*1.7)+vec2(-.03,.11)*now; w+=vec2(grain(w*1.2+now*.05),grain(w*1.2+31.-now*.04))*1.5; float f=grain(w*1.1)*.55+grain(w*2.6+5.)*.30+grain(w*5.7+11.)*.15; return a*smoothstep(.47,.84,f); }
`;
const FULL = "varying vec2 v; void main(){ v=vec2(uv.x,1.-uv.y); gl_Position=vec4(position.xy*2.,0.,1.); }", flat = { depthTest: false, depthWrite: false, toneMapped: false };
const POT = 21, KNOB = 25, FEATHER = 12; // pictures of the pot from empty to full, of the knob from left to right; points in which the edge of a cut place is lost

export function createStage({ renderer, still, ink }) {
  const v2 = () => ({ value: new THREE.Vector2() }), v4 = () => ({ value: new THREE.Vector4() }), camera = new THREE.Camera(), quad = new THREE.PlaneGeometry(1, 1);
  const buffer = () => { const t = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); t.texture.colorSpace = THREE.LinearSRGBColorSpace; return t; }, inked = buffer(), laid = buffer(), printed = buffer();
  const u = { plate: { value: null }, relief: { value: null }, table: { value: laid.texture }, ink: { value: inked.texture }, print: { value: printed.texture }, view: v4(), size: v2(), eye: v2(), paper: v4(), beyond: { value: 0 }, now: { value: 0 }, pots: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, food: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, boil: { value: [0, 0, 0, 0] }, spin: { value: 0 }, rim: v4(), lamps: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, tint: { value: [new THREE.Vector3(1, 0.16, 0.03), new THREE.Vector3(0.22, 0.95, 0.3), new THREE.Vector3(1, 0.13, 0.07)] } };
  const pass = (fragmentShader, scene, order = 0) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...flat, uniforms: u, vertexShader: FULL, fragmentShader })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
  const table = new THREE.Scene(), print = new THREE.Scene(), last = new THREE.Scene(), NOW = "varying vec2 v; uniform sampler2D plate,relief,table,ink,print; uniform vec4 view,paper,rim,pots[4],food[4],lamps[3]; uniform vec3 tint[3]; uniform float boil[4]; uniform vec2 size,eye; uniform float now,beyond,spin; const vec2 M=vec2(" + `${BX}.,${BY}.);`;
  pass(`${NOW} void main(){ vec2 p=view.xy+v*view.zw,s=(p+M)/(size+2.*M); gl_FragColor=vec4(texture2D(plate,vec2(s.x,1.-s.y)).rgb,1.); }`, table);
  pass(`${NOW} ${GL}
    void main(){ vec2 p=view.xy+v*view.zw; vec3 c=texture2D(table,vec2(v.x,1.-v.y)).rgb; vec2 at=v,q=(p-paper.xy)/(paper.zw-paper.xy);
      if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ float z=(texture2D(relief,vec2(q.x,1.-q.y)).r-.208)*.08; at+=(p-eye)*(-z/9.)/view.zw; } // where this spot of the sheet would lie if the sheet were flat, at its middle height (.208): with the whole height all words stood 5 px above the place that takes the press
      vec2 px=1./vec2(textureSize(ink,0)),wob=(vec2(grain(p*.42),grain(p*.42+37.))-.5)*.5*px; vec2 k=vec2(at.x,1.-at.y)+wob; vec4 t=texture2D(ink,k); if(t.a>.003){
        float fib=grain(p*vec2(.22,1.1))*.5+grain(p*vec2(1.2,.25)+9.)*.5,press=grain(p*.018+3.),rim=(texture2D(ink,k+vec2(px.x*1.3,0.)).a+texture2D(ink,k-vec2(px.x*1.3,0.)).a+texture2D(ink,k+vec2(0.,px.y*1.3)).a+texture2D(ink,k-vec2(0.,px.y*1.3)).a)*.25;
        float a=smoothstep(.10,.90,t.a)*(1.-.075*smoothstep(.55,.95,fib)-.025*(1.-press)-.02*smoothstep(.7,1.,rim)); vec3 tint=t.rgb/t.a; c=code(real(c)*mix(vec3(1.),tint,clamp(a,0.,1.))); } // more ink gathers at the edge of a letter, a little less in its middle and on the ridges of the fibres
      gl_FragColor=vec4(c,1.); }`, print);
  pass(`${NOW} ${GL}
    void main(){ vec2 p=view.xy+v*view.zw,o=vec2(0.); // o: from where in the picture this spot takes its food, in points
      for(int i=0;i<4;i++){ if(boil[i]<.004&&(i<3||spin==0.)) continue; vec2 q=(p-food[i].xy)/food[i].zw; float d=length(q); if(d>1.) continue; float e=1.-smoothstep(.72,1.,d); if(i==0) e*=1.-smoothstep(.90,.99,length((p-rim.xy)/rim.zw)); vec2 w=(vec2(grain(q*3.2+now*.55),grain(q*3.2+19.-now*.50))-.5)*.075*boil[i]; if(i==3){ float a=spin*(1.-.35*d); w+=mat2(cos(a),sin(a),-sin(a),cos(a))*q-q; } o=w*food[i].zw*e; }
      vec2 s=v+o/view.zw; vec3 c=texture2D(print,vec2(s.x,1.-s.y)).rgb;
      float s0=0.; for(int i=0;i<4;i++) if(pots[i].w>.004) s0+=steam(p,pots[i],float(i)*3.7); if(s0>.002) c=code(mix(real(c),vec3(.86,.77,.66),min(.42,s0*.40)));
      for(int i=0;i<3;i++) if(lamps[i].w>.003){ float d=length((p-lamps[i].xy)*vec2(1.,1.12))/lamps[i].z; if(d<9.) c=code(real(c)+lamps[i].w*(tint[i]*.85*exp(-d*d*2.2)+mix(tint[i],vec3(1.,.8,.55),.45)*.70*exp(-d*d*14.)+tint[i]*.10*exp(-d*.55)*(1.-smoothstep(6.,9.,d)))); } // the lamp beside the tap: something runs. The bells: somebody waits for you
      if(beyond>0.){ vec2 z=max(-M-p,p-size-M); float n=smoothstep(-270.,0.,max(z.x,z.y)); c=mix(c,vec3(.115,.050,.022),n); } // a window longer than any picture: the worktop runs out into the dark
      gl_FragColor=vec4(c,1.); }`, last);
  const late = createLate(renderer), arms = createArms({ view: u.view, late }); last.add(arms.group);
  // ---- the places that change
  const parts = new Map(), CUT = { vertexShader: "uniform vec4 box,view; varying vec2 q; varying vec2 p; void main(){ q=vec2(uv.x,1.-uv.y); p=mix(box.xy,box.zw,q); vec2 s=(p-view.xy)/view.zw; gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.); }",
    fragmentShader: `varying vec2 q; varying vec2 p; uniform sampler2D sheet; uniform vec4 src,box,ring,spare[2]; uniform float on; void main(){ vec2 e=min(p-box.xy,box.zw-p); float a=smoothstep(0.,ring.z>0.?4.:${FEATHER}.,min(e.x,e.y)); if(ring.z>0.) a*=1.-smoothstep(.985,1.03,length((p-ring.xy)/ring.zw)); for(int i=0;i<2;i++) if(spare[i].z>0.) a*=smoothstep(1.02,1.12,length((p-spare[i].xy)/spare[i].zw)); vec2 s=src.xy+q*src.zw; gl_FragColor=vec4(texture2D(sheet,vec2(s.x,1.-s.y)).rgb,a*on); }` };
  const traces = createTraces({ view: u.view, vertexShader: CUT.vertexShader, flat, still }); let traced = null; table.add(traces.mesh); // what the work leaves on the wood
  const near = createNear({ scene: table, over: print, view: u.view, vertexShader: CUT.vertexShader, quad, flat, still, late, files: { tall: tallNear, mid: midNear, wide: wideNear } }); // what the pointer is on
  const part = (name, order = 1) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...CUT, ...flat, transparent: true, uniforms: { sheet: { value: null }, src: v4(), box: v4(), ring: v4(), spare: { value: [new THREE.Vector4(), new THREE.Vector4()] }, on: { value: 0 }, view: u.view } })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; table.add(m); const o = { m, u: m.material.uniforms, on: 0, to: 0, fast: 5 }; parts.set(name, o); return o; };
  const from = (o, sheet, key, box, ring = null) => { const S = SHEETS[sheet], [x, y, w, h] = S.at[key], [W, H] = S.size; o.u.sheet.value = sheet === "all" ? both : cuts; o.u.src.value.set(x / W, y / H, w / W, h / H); o.u.box.value.set(...box); if (ring) o.u.ring.value.set(...ring); wake = true; };
  const NAMES = ["fire", "sauce0", "sauce1", "pan", "bowl0", "bowl1", "bowl2", "bowl3", "bowl4", "tap", "switch", "wait0", "wait1"]; for (const n of NAMES) part(n); for (let i = 0; i < 7; i++) part(`cup${i}`); const potA = part("potA", 3), potB = part("potB", 4), knob = part("knob", 3); potA.fast = potB.fast = 0;
  // ---- the board. The bunch gets shorter: what lies beyond the line of the knife is not there any more, and the rest moves up to the blade. The bunch is a picture of its own, its shadow and the pile are the difference between two pictures of the board
  const HEAP = 6, plank = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...flat, transparent: true, uniforms: { sheet: { value: null }, alone: { value: null }, only: v4(), box: v4(), none: v4(), whole: v4(), a: v4(), b: v4(), view: u.view, bunch: v4(), cut: { value: 0 }, slide: { value: 0 }, there: { value: 1 }, heap: { value: 0 } }, vertexShader: CUT.vertexShader, fragmentShader: `varying vec2 q; varying vec2 p; uniform sampler2D sheet,alone; uniform vec4 only,box,none,whole,a,b,bunch; uniform float cut,slide,there,heap;
    float hash(float n){ return fract(sin(n*127.1)*43758.5453); } vec3 look(vec4 s,vec2 k){ k=s.xy+clamp(k,.002,.998)*s.zw; return texture2D(sheet,vec2(k.x,1.-k.y)).rgb; }
    void main(){ vec2 e=min(p-box.xy,box.zw-p); vec3 wood=look(none,q),c=wood; vec2 ax=normalize(bunch.zw-bunch.xy);
      if(there>0.){ vec2 o=p+ax*slide,k=(o-box.xy)/(box.zw-box.xy); float rim=min(min(k.x,k.y),min(1.-k.x,1.-k.y)); if(rim>0.){ float s=dot(o-bunch.xy,ax),n=dot(o-bunch.xy,vec2(-ax.y,ax.x)),l=s-cut-(hash(floor(n/3.4))-.5)*5.; float keep=(cut<.01?1.:smoothstep(-1.,1.2,l))*there; vec2 z=only.xy+clamp(k,.004,.996)*only.zw; vec4 g=texture2D(alone,vec2(z.x,1.-z.y)); if(cut>.01) g.rgb=mix(g.rgb,vec3(.62,.72,.36)*g.a,.75*(1.-smoothstep(1.6,3.4,l))); vec3 dark=clamp(look(whole,k)/max(look(none,k),.02),0.,1.); c*=mix(vec3(1.),dark,keep*(1.-g.a)*smoothstep(.01,.06,rim)); c=mix(c,g.rgb/max(g.a,.01),g.a*keep); } } // the fresh ends are lighter
      c+=mix(look(a,q),look(b,q),heap)-wood; gl_FragColor=vec4(c,smoothstep(0.,8.,min(e.x,e.y))); }` })); plank.frustumCulled = false; plank.renderOrder = 1; table.add(plank);
  // What an arm carries: the same bunch or pile, cut out, and its shadow
  const [load, loaded] = map(carryParts); load.premultiplyAlpha = true; const cargo = new THREE.Group(), held = { map: { value: load }, src: v4(), box: v4(), off: v2(), lift: { value: 0 }, view: u.view, on: { value: 1 } };
  for (const dark of [true, false]) { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...flat, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: held, vertexShader: `uniform vec4 box,view; uniform vec2 off; uniform float lift; varying vec2 q; void main(){ q=vec2(uv.x,1.-uv.y); vec2 s=(mix(box.xy,box.zw,q)+off+${dark ? "vec2(.7,1.05)*lift" : "vec2(0.,-.5)*lift"}-view.xy)/view.zw; gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.); }`,
    fragmentShader: `varying vec2 q; uniform sampler2D map; uniform vec4 src; uniform float lift,on; vec4 at(vec2 k,float l){ k=clamp(k,.004,.996); k=src.xy+k*src.zw; return textureLod(map,vec2(k.x,1.-k.y),l); } void main(){ ${dark ? "float a=0.; for(int i=0;i<9;i++){ float t=float(i)*2.4,r=sqrt(float(i)/8.); a+=at(q+vec2(cos(t),sin(t))*r*(4.+lift*.25)/320.,1.5).a; } gl_FragColor=vec4(vec3(.05,.02,.01),1.)*a/9.*.62*on;" : "gl_FragColor=at(q,0.)*on;"} }` })); m.frustumCulled = false; m.renderOrder = dark ? 2.2 : 2.6; cargo.add(m); } cargo.visible = false; last.add(cargo);
  const berry = createBerry({ view: u.view, flat, still, sheet: late.picture(berryParts) }); last.add(berry.group); // it lies there by chance: guest.js
  const dishes = late.picture(wareParts), wares = createWares({ view: u.view, flat, still, sheet: dishes }), hours = createHours({ view: u.view, flat, still }); last.add(wares.group, hours.mesh); // what comes and goes over the pass: pass.js. The hour of the day: hours.js
  const cropOf = (v, sheet, key) => { const S = SHEETS[sheet], [x, y, w, h] = S.at[key], [a, b] = S.size; v.set(x / a, y / b, w / a, h / b); };
  let wake = true, was = "", now = "", kept = [], cuts = null, W = 1, H = 1, ratio = 1, L = null, level = -1, coming = 0, was_ = -1, turned = -1, seal = 0, heaped = -1; const [both, sheeted] = map(allParts); both.anisotropy = 2;
  const place = () => {
    const P = SHAPES[now], F = P.LABELS; for (const n of NAMES) from(parts.get(n), now, n, P.PARTS[n]); for (let i = 0; i < 7; i++) from(parts.get(`cup${i}`), now, "dabba", P.PARTS.dabba, F[`cup${i}`]);
    [F.food0, F.food1].forEach((e, i) => parts.get("fire").u.spare.value[i].set(...e)); // the flames of the big pot reach behind the two small pans, which may be cold
    level = turned = -1; { const b = plank.material.uniforms; b.sheet.value = cuts; b.alone.value = load; cropOf(b.only.value, "carry", "b"); b.box.value.set(...P.BOARDBOX); held.box.value.set(...P.BOARDBOX); b.bunch.value.set(...F.bunch); cropOf(b.none.value, now, "board0"); cropOf(b.whole.value, now, "boardb"); heaped = -1; } u.size.value.set(P.PW, P.PH); u.eye.value.set(P.EYE[0], P.EYE[1]); u.paper.value.set(P.PAPER[0], F.relief[0], P.PAPER[2], P.PAPER[3]); u.rim.value.set(...F.potrim); [F.stock1, F.food0, F.food1, F.soup].forEach((e, i) => u.food.value[i].set(...e));
    u.lamps.value[0].set(F.pilot[0], F.pilot[1], 13, 0); u.lamps.value[1].set(...F.allowdome.slice(0, 2), 46, 0); u.lamps.value[2].set(...F.denydome.slice(0, 2), 46, 0); [F.stock1, F.food0, F.food1, F.soup].forEach(([x, y, r], i) => u.pots.value[i].set(x, y, r, 0));
  };
  /** Brings the picture for a shape. The one that is there stays until the new one can be seen. */
  const bring = async (shape) => { const n = ++seal, made = FILES[shape].map((f, i) => map(f, i === 2)); await Promise.all([...made.map((m) => m[1]), sheeted, loaded]); const [plate, sheet, relief] = made.map((m) => m[0]); if (n !== seal) return void [plate, sheet, relief].forEach((t) => t.dispose()); plate.anisotropy = 4; sheet.anisotropy = 2; kept.forEach((t) => t.dispose()); kept = [plate, sheet, relief]; u.plate.value = plate; u.relief.value = relief; cuts = sheet; now = shape; place(); near.lay(shape); L = null; wake = true; };
  renderer.setRenderTarget(null); renderer.compile(last, camera); renderer.compile(table, camera); renderer.compile(print, camera); // also what is still hidden: it is compiled beside the loading, and the first dish does not wait for it
  let asked = ""; const stage = {
    arms: arms.arms, near, traces, uniforms: u, parts, late, ready: null, get wake() { return wake; }, passes: { table: 0, print: 0 },
    /** Where everything is in this window. */ get layout() { return (L ??= layout(W, H, now || undefined)); },
    resize(w, h) { W = w; H = h; ratio = renderer.getPixelRatio(); L = null; wake = true; const best = layout(W, H).shape; if (best !== asked) { asked = best; const p = bring(best); stage.ready ??= Promise.all([p, arms.ready]); if (stage.ready !== p) p.catch((e) => console.error(e)); } for (const t of [inked, laid, printed]) t.setSize(Math.round(w * ratio), Math.round(h * ratio)); },
    /** on: 0..1 how much of the other picture shows here. */ set(name, on, soon = false) { const o = parts.get(name); if (o) { o.to = on; if (soon) o.on = on; } },
    /** The board. cut: how much of the bunch is cut off, slide: how far it has moved up to the knife (points), there: is there a bunch, heap: 0..1 how much lies cut on the board. */
    board({ cut = 0, slide = 0, there = 1, heap = 0 }) { if (!now) return; const b = plank.material.uniforms, h = clamp(heap) * HEAP, i = Math.min(HEAP - 1, Math.floor(h)); if (heaped !== i) { heaped = i; for (const [v, n] of [[b.a.value, i], [b.b.value, i + 1]]) cropOf(v, now, `board${n}`); wake = true; } for (const [n, v] of [["cut", cut], ["slide", slide], ["there", there], ["heap", h - i]]) if (Math.abs(b[n].value - v) > 0.002) { b[n].value = v; wake = true; } },
    /** what: "b" the bunch, "p" the pile, null nothing. x, y: how far from the place where it lies on the board. */
    carry(what, x = 0, y = 0, lift = 0) { cargo.visible = !!what; if (!what) return; cropOf(held.src.value, "carry", what); held.off.value.set(x, y); held.lift.value = lift; },
    /** What the arm brings by chance (guest.js), or nothing. x, y: its place; far, drop: how far from there it is outside the window. */ berry(pose, x, y, far, drop) { berry.set(now ? pose : null, x, y, far, drop); }, berrySpot: (at) => berry.spot(SHAPES[now || "tall"], at), /** Is this point of the window on what the arm brought? */ onBerry(x, y, at) { const { x0, y0, k } = stage.layout; return berry.hit((x - x0) / k, (y - y0) / k, ...stage.berrySpot(at)); }, wares, hours,
    /** level: how full the pot is, knob: 0..1 how far it is turned, boil: [pot, pan 1, pan 2, pan 3] how much it simmers, spin: how far the soup has turned, steam: the same four, lamps: [run, allow, deny]. All 0..1. */
    update(dt, { level: to = 0.3, knob: k = 0.5, boil = [0, 0, 0, 0], spin = 0, steam = [0, 0, 0, 0], lamps = [0, 0, 0], arms: move } = {}, quiet = false) {
      u.now.value += dt; const P = stage.layout.P; berry.update(dt); wares.update(dt); hours.update(dt, P); u.view.value.set(-L.x0 / L.k, -L.y0 / L.k, W / L.k, H / L.k); u.beyond.value = L.beyond ? 1 : 0; if (!now) return;
      if (traced !== L) { traced = L; traces.lay(L, ratio); } if (traces.update(dt)) wake = true; if (near.update(dt)) wake = true;
      for (const o of parts.values()) { if (o.fast === 0 || o.on === o.to) continue; o.on = still ? o.to : o.on + clamp(o.to - o.on, -dt * o.fast, dt * o.fast); o.u.on.value = o.on * o.on * (3 - 2 * o.on); o.m.visible = o.on > 0; wake = true; }
      // The pot: two neighbours of its pictures lie over each other. While it moves one fades into the next, and at rest only the nearer one is seen, so that it is sharp
      const q = clamp(to) * (POT - 1), base = Math.min(POT - 2, Math.floor(q)), part_ = q - base, ring = P.LABELS.potrim, runs = Math.abs(q - was_) > 1e-5; was_ = q; if (base !== level) { level = base; from(potA, "all", `pot${base}`, P.POTBOX, ring); from(potB, "all", `pot${base + 1}`, P.POTBOX, ring); potA.u.on.value = 1; potA.m.visible = true; coming = part_; }
      const want = runs && !still ? part_ : Math.round(part_), more = want === coming || still ? want : coming + clamp(want - coming, -dt * (runs ? 30 : 1.5), dt * (runs ? 30 : 1.5)); if (more !== coming || potB.u.on.value !== more) { coming = more; potB.u.on.value = coming; potB.m.visible = coming > 0; wake = true; }
      const s0 = P.LABELS.stock0, s1 = P.LABELS.stock1, m = clamp(to); u.food.value[0].set(...s0.map((v, i) => v + (s1[i] - v) * m)); const turnTo = Math.round(clamp(k) * (KNOB - 1)); if (turnTo !== turned) { turned = turnTo; from(knob, "all", `knob${turnTo}`, P.KNOBBOX, [P.LABELS.knob[0], P.LABELS.knob[1] - 8 * P.K, P.LABELS.knob[2] * 1.02, P.LABELS.knob[3] * 1.2]); knob.u.on.value = 1; knob.m.visible = true; }
      boil.forEach((v, i) => { u.boil.value[i] = still ? 0 : v; }); u.spin.value = spin; steam.forEach((v, i) => { u.pots.value[i].w = v; }); lamps.forEach((v, i) => { u.lamps.value[i].w = i ? v * 0.3 : v; }); move?.(L); late.update(quiet);
    },
    /** The goal is reached: the festive dish and the arm that brings it are needed next. */ hurry() { dishes.want(); arms.arms.give.want(); },
    /** Everything is drawn anew */ again() { wake = true; was = ""; }, render() {
      const before = renderer.autoClear; renderer.autoClear = false; let sum = 0; for (const m of ink.scene.children) if (m.visible) { const p = m.position, s = m.scale; sum = (sum * 31 + (m.material.map?.id ?? 0) * 7 + (m.material.map?.version ?? 0) + (m.userData.drawn ?? 0) * 13 + p.x * 3.1 + p.y * 5.3 + s.x * 1.7 + s.y * 2.9 + m.material.opacity * 11.3 + m.id) % 1e9; } const sign = `${sum}`, wet = sign !== was; was = sign;
      const go = (scene, cam, into) => { renderer.setRenderTarget(into); renderer.render(scene, cam); };
      if (wet) { renderer.setRenderTarget(inked); renderer.setClearColor(0, 0); renderer.clear(); go(ink.scene, ink.camera, inked); renderer.setClearColor(0, 1); } if (wake && now) { go(table, camera, laid); stage.passes.table++; } if ((wet || wake) && now) { go(print, camera, printed); stage.passes.print++; } wake = false;
      renderer.setRenderTarget(null); if (now) { renderer.clear(false, true, false); renderer.render(last, camera); } renderer.autoClear = before;
    },
    dispose() { late.dispose(); seal++; traces.dispose(); berry.dispose(); wares.dispose(); hours.dispose(); kept.forEach((t) => t.dispose()); both.dispose(); load.dispose(); arms.dispose(); for (const t of [inked, laid, printed]) t.dispose(); for (const s of [table, print, last]) s.traverse((m) => m.material?.dispose()); quad.dispose(); },
  };
  return stage;
}
/** Which picture fits this window best, and where it lies. The whole heart of the picture is always seen; what is left over shows its margin. k: window pixels for one point of the picture. */
export function layout(W, H, only) {
  const all = (only ? [only] : Object.keys(SHAPES)).map((shape) => { const P = SHAPES[shape], k = Math.min(W / P.PW, H / P.PH); return { shape, P, k, need: Math.max((W / k - P.PW) / 2 / BX, (H / k - P.PH) / 2 / BY) }; }), { shape, P, k, need } = all.sort((a, b) => a.need - b.need)[0], x0 = (W - P.PW * k) / 2, y0 = (H - P.PH * k) / 2;
  const rect = ([a, b, c, d]) => [x0 + a * k, y0 + b * k, x0 + c * k, y0 + d * k]; return { W, H, k, x0, y0, shape, P, beyond: need > 1, rect, paper: rect(P.PAPER), tag: ([x, y, w, h]) => /* middle and size */ [x0 + (x - w / 2) * k, y0 + (y - h / 2) * k, x0 + (x + w / 2) * k, y0 + (y + h / 2) * k] };
}
