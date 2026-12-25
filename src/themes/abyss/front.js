// Light and bubbles in the water just outside the window. They are drawn with the bridge, after the calmed pane and before the
// letters, so they stay crisp in the open water, dim by themselves behind the words, and the cabin hides what is behind it.
// Everything but the particles is set anew in each frame:
//   front.begin(dt)  ...  front.flush()
//   front.emit({ n, at, spread, vel, speed, color, size, life, kind, rise, drag, delay })   kind: "glow" "bubble" "ember" "mote"
//   front.disc(at, size, color, power, { ring, normal, torn })   a soft light, or a ring as thick as `ring` (0..1) facing `normal`
//   front.beam(from, way, { length, spread, color, power })      front.sweep(i, { from, side, on, at, power })  motes a lamp has passed
//   front.cut(i, { from, to, head, cool, power })                the cutting torch on the rim of the window
//   front.light(at, color, power, near)                          lights bubbles, motes, rock, the frame and the console; near: only what is close
import * as THREE from "three";
import { WORDS, words } from "./pane.js";
import { GLOWS, W } from "./world/water.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MANY = 4200, DISCS = 72, BEAMS = 4, LAMPS = 4, CUTS = 3, SWEEPS = 3, KIND = { glow: 0, bubble: 1, ember: 2, mote: 3 };
export const GLASS = -4.49; // the plane of the window
// The opening of the window, from its right end over the top to the left and back along the console (measured on the model).
const RIM = [[3.47, 1.25], [3.41, 1.52], [3.30, 1.78], [3.14, 2.03], [2.90, 2.26], [2.58, 2.46], [2.19, 2.62], [1.75, 2.73], [1.29, 2.79], [0.84, 2.82], [0, 2.83], [-0.84, 2.82], [-1.29, 2.79], [-1.75, 2.73], [-2.19, 2.62], [-2.58, 2.46], [-2.90, 2.26], [-3.14, 2.03], [-3.30, 1.78], [-3.41, 1.52], [-3.47, 1.25], [-3.49, 0.96], [-3.45, 0.64], [-3.15, 0.40], [-2.30, 0.375], [-1.17, 0.374], [0, 0.374], [1.17, 0.374], [2.30, 0.375], [3.15, 0.40], [3.45, 0.64], [3.49, 0.96]];
const rim = new THREE.CatmullRomCurve3(RIM.map(([x, y]) => V(x * 0.988, 0.02 + (y - 1.27) * 0.985 + 1.27, GLASS - 0.03)), true, "centripetal"); rim.arcLengthDivisions = 600;
/** A place on the rim, 0..1. 0.63 is the lower left corner, 0.97 the lower right one. */
export const rimAt = (s, out = V()) => rim.getPointAt(((s % 1) + 1) % 1, out);

const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }, QUAD = new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3);
const FAR = "uniform vec3 uExt; uniform float uAir; vec3 far(float d){ return exp(-uExt*d*.8*(1.-uAir)); }";

export function buildFront(scene) {
  const u = { ...words, uExt: W.uExt, uTime: { value: 0 }, uAir: { value: 0 }, tNoise: W.tNoise }, add = (o, order) => { o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; }, quads = (n, attrs) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", QUAD); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; const out = {}; for (const [name, size] of Object.entries(attrs)) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); out[name] = a; } return [g, out]; };

  // ---- particles: born here, moved on the graphics card
  const [pg, p] = quads(MANY, { aP: 4, aV: 4, aC: 4, aK: 4 }); p.aP.array.fill(-99); p.aV.array.fill(1); let next = 0, born = 0;
  add(new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: u, ...ADD, vertexShader: `attribute vec4 aP,aV,aC,aK; uniform float uTime; varying vec2 vQ; varying vec4 vC; varying vec2 vK; ${WORDS} ${FAR}
    void main(){ float age=uTime-aP.w,t=age/aV.w; if(t<0.||t>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; } float D=aK.z,q=exp(-D*age),e=(1.-q)/D; vec3 p=aP.xyz+aV.xyz*e+vec3(0.,aK.y*(age-e),0.),w=aV.xyz*q+vec3(0.,aK.y*(1.-q),0.); float s=aK.w*40.,k=min(age,1.)*(aK.x>.5&&aK.x<1.5?.07:.03); p+=vec3(sin(age*3.1+s),sin(age*2.3+s*1.7)*.6,cos(age*2.7+s))*k; p.z=min(p.z,${(GLASS - 0.05).toFixed(2)});
      vec4 v=viewMatrix*vec4(p,1.); float d=length(v.xyz),R=aC.w,on=smoothstep(0.,.07,t)*pow(1.-t,1.4); vec3 c=aC.rgb;
      if(aK.x>1.5&&aK.x<2.5){ c=mix(mix(vec3(1.,.09,.015),vec3(1.,.36,.06),smoothstep(.75,.30,t)),vec3(1.4,1.05,.55),smoothstep(.30,.0,t))*dot(aC.rgb,vec3(.6)); R*=1.-.45*t; } else if(aK.x>2.5) on*=.45+.55*sin(uTime*(2.+3.*aK.w)+s); else if(aK.x>.5) on=smoothstep(0.,.05,t)*smoothstep(1.,.8,t);
      R=max(R,d*.0011); vC=vec4(c*on*far(d),aK.x); vK=vec2(aK.w,R/d); vec2 m=(viewMatrix*vec4(w,0.)).xy; float sp=length(m),st=aK.x>.5&&aK.x<1.5?0.:min(sp*.022,R*5.); vec2 ax=sp>.01?m/sp:vec2(1.,0.),o=position.xy; vQ=o; v.xy+=ax*o.x*(R+st)+vec2(-ax.y,ax.x)*o.y*R; gl_Position=projectionMatrix*v; vC.rgb=hush(vC.rgb,gl_Position); }`,
    fragmentShader: "varying vec2 vQ; varying vec4 vC; varying vec2 vK; void main(){ float r=dot(vQ,vQ); if(r>1.) discard; float k; if(vC.w>.5&&vC.w<1.5){ float q=sqrt(r),tiny=smoothstep(.012,.003,vK.y); k=smoothstep(.55,.95,q)*smoothstep(1.,.94,q)*(.55+.45*vQ.y)+smoothstep(.30,.04,distance(vQ,vec2(-.3,.42)))*1.7+tiny*.35*(1.-r)+.05; } else k=(1.-r)*(exp(-r*7.)*.55+exp(-r*46.)*1.6); gl_FragColor=vec4(vC.rgb*k,1.); }" })), 2);

  // ---- soft lights and rings
  const [dg, d] = quads(DISCS, { aA: 4, aC: 4, aX: 4, aY: 4 }); let discs = 0; const X = V(), Y = V(), N = V(), UP = V(0, 1, 0);
  add(new THREE.Mesh(dg, new THREE.ShaderMaterial({ uniforms: u, ...ADD, side: THREE.DoubleSide, vertexShader: `attribute vec4 aA,aC,aX,aY; varying vec2 vQ; varying vec3 vC; varying vec3 vR; varying vec4 vS; ${FAR} void main(){ vQ=position.xy; vR=vec3(aC.w,aX.w,aY.w); vec4 v; if(aC.w>0.) v=viewMatrix*vec4(aA.xyz+(aX.xyz*vQ.x+aY.xyz*vQ.y)*aA.w,1.); else { v=viewMatrix*vec4(aA.xyz,1.); v.xy+=vQ*aA.w; } vC=aC.rgb*far(length(v.xyz)); vS=gl_Position=projectionMatrix*v; }`,
    fragmentShader: `varying vec2 vQ; varying vec3 vC,vR; varying vec4 vS; uniform sampler2D tNoise; uniform float uTime; ${WORDS} void main(){ float r=length(vQ),k; if(r>1.) discard;
      if(vR.x>0.){ float a=atan(vQ.y,vQ.x)*.159155,n=texture2D(tNoise,vec2(a*2.,r*.25+vR.z)).r*.6+texture2D(tNoise,vec2(a*7.,r*.7-uTime*.05+vR.z)).g*.4,w=max(vR.x,fwidth(r)*1.5),x=(.93-r)/w; k=(x<0.?exp(-x*x*9.):exp(-x*1.7)*.75+exp(-x*x*5.)*.35)*mix(1.,smoothstep(.34,.62,n)*1.5,vR.y)*smoothstep(1.,.97,r); }
      else { float q=1.-r; k=q*q*q*.30+exp(-r*r*60.)*1.0+exp(-r*r*12.)*.22; } gl_FragColor=vec4(hush(vC*k,vS),1.); /* for every pixel: a ring is larger than the gap beside the words */ }` })), 3);

  // ---- cones of lamps
  const cones = Array.from({ length: BEAMS }, () => { const s = { uP: { value: 0 }, uC: { value: new THREE.Color() }, uS: { value: new THREE.Vector2(1, 1) } }, m = add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 1, 1, 32, 16, true).translate(0, -0.5, 0).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...u, ...s }, side: THREE.DoubleSide, ...ADD, vertexShader: `uniform vec2 uS; varying vec3 vP,vN; varying float vZ; varying vec4 vS; void main(){ vZ=-position.z; vec4 q=modelMatrix*vec4(position.xy*uS.x*uS.y,-vZ*uS.x,1.); vP=q.xyz; vN=mat3(modelMatrix)*vec3(normal.xy,uS.y); gl_Position=projectionMatrix*viewMatrix*q; vS=gl_Position; }`,
    fragmentShader: `varying vec3 vP,vN; varying float vZ; varying vec4 vS; uniform float uP,uTime; uniform vec3 uC; uniform sampler2D tNoise; ${WORDS} ${FAR} void main(){ float f=abs(dot(normalize(vN),normalize(cameraPosition-vP))),n=texture2D(tNoise,vP.xz*.10+vec2(vP.y*.09,-uTime*.03)).r,k=pow(f,2.4)*(1.-smoothstep(.30,1.,vZ))/(.12+vZ*2.)*(.35+1.3*n)*smoothstep(0.,.03,vZ); gl_FragColor=vec4(hush(uC*k*uP*far(distance(vP,cameraPosition)*.6),vS),1.); }` })), 1); m.visible = false; return { m, ...s }; }); let beams = 0;

  // ---- motes that hang in the water and light up when a lamp has passed them
  const M = 1500, [mg, m] = quads(M, { aS: 4 }), sweeps = { uFrom: { value: Array.from({ length: SWEEPS }, () => new THREE.Vector4()) }, uPass: { value: Array.from({ length: SWEEPS }, () => new THREE.Vector4()) } }; for (let i = 0; i < M; i++) { const z = 5.6 + 17 * Math.random() ** 0.8; m.aS.setXYZW(i, (Math.random() * 1.7 - 0.85) * z, 1.2 + (Math.random() * 0.62 - 0.2) * z, -z, Math.random()); }
  // uFrom: the lamp and the power; uPass: azimuth and height of its aim, speed of the sweep (signed), half width of the cone
  const motes = add(new THREE.Mesh(mg, new THREE.ShaderMaterial({ uniforms: { ...u, ...sweeps }, ...ADD, vertexShader: `attribute vec4 aS; uniform vec4 uFrom[${SWEEPS}],uPass[${SWEEPS}]; uniform float uTime; varying vec2 vQ; varying vec3 vC; ${WORDS} ${FAR} void main(){ vec3 p=aS.xyz+vec3(sin(uTime*.31+aS.w*40.),sin(uTime*.23+aS.w*70.),cos(uTime*.27+aS.w*90.))*.25; float on=0.; for(int i=0;i<${SWEEPS};i++){ if(uFrom[i].w<.004) continue; vec3 r=p-uFrom[i].xyz; float a=atan(r.x,-r.z),el=r.y/length(r.xz),past=(uPass[i].x-a)*sign(uPass[i].z),late=past/max(abs(uPass[i].z),.05); on+=uFrom[i].w*exp(-pow((el-uPass[i].y)/(uPass[i].w*1.5),2.))*(past>0.||abs(uPass[i].z)<.4?exp(-abs(late)*1.15):exp(-past*past/(uPass[i].w*uPass[i].w)*2.)); }
      vec4 v=viewMatrix*vec4(p,1.); float d=length(v.xyz),R=max((.024+.06*pow(aS.w,6.)),d*.0014); on*=.55+.45*sin(uTime*(2.+4.*aS.w)+aS.w*90.); vC=mix(vec3(.25,.95,1.),mix(vec3(1.,.82,.45),vec3(.45,1.,.55),step(.8,fract(aS.w*13.))),step(.62,fract(aS.w*7.)))*on*far(d*.6)*4.2; vQ=position.xy; v.xy+=vQ*R*2.4; gl_Position=on<.003?vec4(2.,2.,2.,1.):projectionMatrix*v; vC=hush(vC,gl_Position); }`,
    fragmentShader: "varying vec2 vQ; varying vec3 vC; void main(){ float r=dot(vQ,vQ); if(r>1.) discard; gl_FragColor=vec4(vC*(1.-r)*(exp(-r*8.)*.5+exp(-r*40.)*1.8),1.); }" })), 2); m.aS.needsUpdate = true;

  // ---- the seam a cutting torch leaves on the rim: white hot at the flame, then orange, red, dark
  const steps = 420, P = [], S = [], I = [], a = V(), b = V(); for (let i = 0; i <= steps; i++) { rimAt(i / steps, a); rimAt((i + 0.5) / steps, b); b.sub(a).normalize(); for (const k of [-1, 1]) { P.push(a.x - b.y * k * 0.07, a.y + b.x * k * 0.07, a.z); S.push(i / steps, k); } if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute("aS", new THREE.Float32BufferAttribute(S, 2)); cg.setIndex(I); const cuts = { uCut: { value: Array.from({ length: CUTS }, () => new THREE.Vector4()) }, uHeat: { value: Array.from({ length: CUTS }, () => new THREE.Vector4()) } };
  const seam = add(new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: { ...u, ...cuts }, side: THREE.DoubleSide, ...ADD, vertexShader: "attribute vec2 aS; varying vec2 vS; void main(){ vS=aS; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }", fragmentShader: `varying vec2 vS; uniform vec4 uCut[${CUTS}],uHeat[${CUTS}]; uniform float uTime; uniform sampler2D tNoise; void main(){ vec3 c=vec3(0.); float n=texture2D(tNoise,vec2(vS.x*19.,vS.y*.05)).r-.5; for(int i=0;i<${CUTS};i++){ vec4 q=uCut[i],h=uHeat[i]; if(h.x<.004) continue; float s=(vS.x-q.x)*q.z,head=(q.y-q.x)*q.z; if(s<0.||s>head+.004) continue; float age=max(0.,(head-s))/q.w+h.y,T=exp(-age*.62)*h.x,y=vS.y+n*.35,w=mix(.12,.24,T),k=exp(-y*y/(w*w))*smoothstep(0.,.012,s)*smoothstep(head+.004,head-.002,s); vec3 hot=mix(vec3(.75,.035,.004),vec3(1.7,.42,.05),smoothstep(.12,.5,T)); hot=mix(hot,vec3(3.2,2.3,1.3),smoothstep(.62,1.,T)); c+=hot*T*(k*1.6+exp(-abs(y)*3.4)*.20*(1.-abs(vS.y))*smoothstep(0.,.02,s)); } gl_FragColor=vec4(c,1.); }` })), 2);

  const lamps = [], gleam = { uGleamP: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, uGleamC: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) } }, spin = (n) => (Math.random() * 2 - 1) * n, zero = V(), quat = new THREE.Quaternion(), FORE = V(0, 0, -1);
  return {
    gleam, air: u.uAir, power: 0,
    begin(dt) { u.uTime.value += dt; discs = beams = lamps.length = 0; for (const s of sweeps.uFrom.value) s.w = 0; for (const h of cuts.uHeat.value) h.x = 0; born = 0; },
    emit({ n = 1, at, spread = 0, vel = zero, speed = 0, color = [1, 1, 1], power = 1, size = 0.05, life = 1, kind = "glow", rise = 0, drag = 1.4, delay = 0 }) {
      n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < n && born < 1400; i++, born++) {
        const o = next++ % MANY, th = Math.random() * 6.2832, z = spin(1), q = Math.sqrt(1 - z * z), s = speed * (0.35 + 0.65 * Math.random()); p.aP.setXYZW(o, at.x + spin(spread.x ?? spread), at.y + spin(spread.y ?? spread), at.z + spin(spread.z ?? spread), u.uTime.value + Math.random() * delay); p.aV.setXYZW(o, vel.x + Math.cos(th) * q * s, vel.y + z * s, vel.z + Math.sin(th) * q * s, life * (0.55 + 0.45 * Math.random()));
        const k = power * (0.7 + 0.6 * Math.random()); p.aC.setXYZW(o, color[0] * k, color[1] * k, color[2] * k, size * (0.5 + 0.9 * Math.random() ** 2)); p.aK.setXYZW(o, KIND[kind], rise * (0.6 + 0.8 * Math.random()), drag, Math.random());
        for (const a of Object.values(p)) a.addUpdateRange(o * 4, 4);
      } if (n) for (const a of Object.values(p)) a.needsUpdate = true;
    },
    disc(at, size, c, power = 1, { ring = 0, normal, torn = 0, seed = 0 } = {}) {
      if (discs >= DISCS || power < 0.002) return; const i = discs++; d.aA.setXYZW(i, at.x, at.y, at.z, size); d.aC.setXYZW(i, c[0] * power, c[1] * power, c[2] * power, ring);
      if (ring) { N.copy(normal ?? at).normalize(); X.crossVectors(UP, N).normalize(); Y.crossVectors(N, X); d.aX.setXYZW(i, X.x, X.y, X.z, torn); d.aY.setXYZW(i, Y.x, Y.y, Y.z, seed); }
    },
    beam(from, way, { length = 22, spread = 0.16, color = [0.6, 0.95, 1], power = 1 }) { const c = cones[beams++]; if (!c) return; c.m.position.copy(from); c.m.quaternion.copy(quat.setFromUnitVectors(FORE, way)); c.uS.value.set(length, spread); c.uC.value.setRGB(...color); c.uP.value = power; },
    sweep(i, { from, az, el, speed, wide = 0.16, power }) { sweeps.uFrom.value[i].set(from.x, from.y, from.z, power); sweeps.uPass.value[i].set(az, el, speed, wide); },
    cut(i, { from, head, speed, cool, power }) { cuts.uCut.value[i].set(from, head, Math.sign(speed), Math.abs(speed)); cuts.uHeat.value[i].set(power, cool, 0, 0); },
    light(at, color, power, near = 0) { if (power > 0.01) lamps.push({ at: at.clone(), color, power, near }); },
    flush() {
      lamps.sort((x, y) => y.power - x.power); this.power = Math.min(1, lamps.reduce((s, l) => s + l.power, 0) / 8);
      for (let i = 0; i < LAMPS; i++) { const l = lamps[i], g = W.uGlowP.value[GLOWS - LAMPS + i], c = W.uGlowC.value[GLOWS - LAMPS + i], h = gleam.uGleamP.value[i]; if (!l) { g.w = h.w = 0; continue; } g.set(l.at.x, l.at.y, l.at.z, l.power * 1.5); c.setRGB(...l.color); h.set(l.at.x, l.at.y, l.at.z, l.power); gleam.uGleamC.value[i].set(...l.color, l.near ? 0.9 : 0.045); }
      cones.forEach((c, i) => { c.m.visible = i < beams; }); motes.visible = sweeps.uFrom.value.some((s) => s.w > 0.004); seam.visible = cuts.uHeat.value.some((h) => h.x > 0.004); dg.instanceCount = discs; for (const a of Object.values(d)) a.needsUpdate = true;
    },
  };
}
