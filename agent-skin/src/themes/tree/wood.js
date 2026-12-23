// Trunk, branches and twigs in one piece of geometry, with bark that has depth, moss on the shaded side, and snow on top in winter.
//   const wood = createWood(tree, { bark, moss })    { mesh, caster, dispose }
import * as THREE from "three";
import { AIR, casting, LIGHT, NOISE, U } from "./light.js";
const V = () => new THREE.Vector3();
/** A tube along points that turns as little as possible. rings: how often each part is divided. */
export function tube(out, { pts, r, sides, rings = 1, tile, flare = null, tip = false, skin = 0, shade }) {
  const n = (pts.length - 1) * rings, curve = [], rad = [], c = pts.length - 1; for (let i = 0; i <= n; i++) { const x = i / rings, k = Math.min(c - 1, Math.floor(x)), t = x - k, a = pts[Math.max(0, k - 1)], b = pts[k], d = pts[k + 1], e = pts[Math.min(c, k + 2)]; curve.push(rings === 1 ? pts[i].clone() : V().set(...["x", "y", "z"].map((q) => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t)))); rad.push(r[k] + (r[k + 1] - r[k]) * t); }
  const base = out.pos.length / 3, dir = V(), a = V(), b = V(), was = V(), p = V(), q = new THREE.Quaternion(); let long = 0; const around = Math.max(1, Math.round((Math.PI * 2 * r[0]) / tile));
  for (let i = 0; i <= n; i++) {
    dir.copy(curve[Math.min(n, i + 1)]).sub(curve[Math.max(0, i - 1)]).normalize(); if (!i) { a.set(Math.abs(dir.x) > 0.9 ? 0 : 1, 0, Math.abs(dir.x) > 0.9 ? 1 : 0).cross(dir).normalize(); } else { a.applyQuaternion(q.setFromUnitVectors(was, dir)).addScaledVector(dir, -a.dot(dir)).normalize(); long += curve[i].distanceTo(curve[i - 1]); } was.copy(dir); b.crossVectors(dir, a); const sky = shade?.(curve[i]) ?? 1;
    for (let j = 0; j <= sides; j++) { const w = (j / sides) * Math.PI * 2, x = Math.cos(w), y = Math.sin(w), f = flare ? flare(curve[i].y, w) : 1, R = (tip && i === n ? 0.15 : 1) * rad[i] * f; p.copy(a).multiplyScalar(x).addScaledVector(b, y); out.nor.push(p.x, p.y, p.z); p.multiplyScalar(R).add(curve[i]); out.pos.push(p.x, p.y, p.z); out.uv.push((j / sides) * around, long / tile); out.more.push(sky, skin * Math.min(1, rad[i] * 4), Math.min(1, rad[i] / 0.12)); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const o = base + i * (sides + 1) + j, s = sides + 1; out.idx.push(o, o + 1, o + s, o + 1, o + s + 1, o + s); }
}
export const pack = (o) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(o.nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(o.uv, 2)); if (o.more) g.setAttribute("more", new THREE.Float32BufferAttribute(o.more, 3)); g.setIndex(o.idx); return g; };
export const fresh = () => ({ pos: [], nor: [], uv: [], more: [], idx: [] });
export const flareOf = (seed) => { const p = Array.from({ length: 4 }, (_, i) => ((seed >>> (i * 5)) % 100) / 16); return (y, w) => { const k = Math.exp(-Math.max(0, y + 0.1) / 0.5), lobe = Math.max(0, Math.sin(w * 3 + p[0]) * 0.55 + Math.sin(w * 5 + p[1]) * 0.45) ** 1.3; return (1 + k * (0.28 + 1.15 * lobe)) * (1 + 0.07 * Math.sin(w * 2 + p[2] + y * 0.7) + 0.045 * Math.sin(w * 3 - y * 1.1 + p[3])); }; };

export function createWood(tree, { bark, moss, tint }) {
  const o = fresh(), shade = (p) => tree.sky(p.x, p.y, p.z), foot = tree.trunk.pts[0].clone(); foot.y = -0.7; const all = tree.branches;
  tube(o, { pts: [foot, ...tree.trunk.pts], r: [tree.trunk.r[0] * 1.05, ...tree.trunk.r], sides: 128, rings: 6, tile: 1.15, flare: flareOf(tree.seed), skin: 1, shade });
  for (const b of all) if (b !== tree.trunk) { const r = [...b.r], sides = r[0] > 0.12 ? 28 : r[0] > 0.05 ? 14 : r[0] > 0.025 ? 8 : 5; r[0] *= 1.35; if (r.length > 3) r[1] *= 1.08; tube(o, { pts: b.pts, r, sides, rings: r[0] > 0.05 ? 3 : 1, tile: Math.max(0.34, Math.min(0.9, b.r[0] * 4.4)), skin: r[0] > 0.12 ? 0.5 : 0, shade }); }
  for (const t of tree.twigs) { const r = 0.0125; tube(o, { pts: t.pts, r: [r, r * 0.8, r * 0.6, r * 0.4], sides: 3, tile: 0.34, shade }); }
  const geometry = pack(o), vertex = (rest) => `${AIR} attribute vec3 more; uniform sampler2D tBark; void main(){ vec3 p=position; float h=more.y>0.?textureLod(tBark,uv,1.5).a:0.; p+=normal*(h-.55)*.11*more.y; ${rest} }`;
  const uniforms = { ...U, tBark: { value: bark }, tMoss: { value: moss }, uTint: { value: tint }, uSap: { value: 0 }, uSapN: { value: 0 }, uWalk: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex("vUv=uv; vMore=more; vN=normal; vO=p; p+=sway(p); vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);").replace("void main", "varying vec2 vUv; varying vec3 vMore,vN,vP,vO; void main"),
    fragmentShader: `${LIGHT} ${NOISE} uniform sampler2D tBark,tMoss; uniform vec3 uTint; uniform float uSap,uSapN,uTime; uniform vec4 uWalk; varying vec2 vUv; varying vec3 vMore,vN,vP,vO;
    void main(){ vec4 b=texture2D(tBark,vUv); vec3 n=normalize(vN); vec2 e=vec2(1./512.,0.); float hx=texture2D(tBark,vUv+e.xy).a-b.a, hy=texture2D(tBark,vUv+e.yx).a-b.a;
      vec3 q1=dFdx(vP),q2=dFdy(vP); vec2 s1=dFdx(vUv),s2=dFdy(vUv); vec3 T=normalize(q1*s2.y-q2*s1.y+1e-6), B=normalize(q2*s1.x-q1*s2.x+1e-6); float rough=mix(.5,2.6,vMore.z); n=normalize(n-(T*hx+B*hy)*rough);
      vec3 c=pow(b.rgb,vec3(1.25))*vec3(1.62,1.2,.86)*uTint; float big=fbm(vO.xz*1.3+vO.y*vec2(.9,.6)); c*=(.72+.6*big)*mix(.42,1.38,smoothstep(.15,.8,b.a)); float thin=1.-smoothstep(.2,.8,vMore.z); c=mix(c,vec3(.2,.165,.13)*(.7+b.a*.6),thin*.6);
      float ao=vMore.x*mix(.28,1.,smoothstep(.1,.75,b.a));
      float side=dot(normalize(vN),normalize(vec3(.55,.75,.45))); float m=smoothstep(.62,.95,side*.55+fbm(vO.xy*1.9+vO.z)*.75+(1.-smoothstep(0.,2.4,vO.y))*.2)*smoothstep(.12,.5,vMore.z)*(1.-.3*b.a)*(1.-uSnow); vec3 g=texture2D(tMoss,vUv*2.3).rgb; c=mix(c,g*g*vec3(.8,.72,.5)*1.25,m*.88);
      float snow=uSnow*smoothstep(.25,.7,n.y*.75+normalize(vN).y*.35+b.a*.15); c=mix(c,vec3(.86,.89,.93),snow); ao=mix(ao,1.,snow*.7);
      vec3 o=solid(c,n,vP,ao*(.62+.38*smoothstep(-.4,.6,vO.y)),.04+m*.02,1.3); o+=c*(uSkyC*.62+uSunC*.05)*ao*max(0.,dot(n,normalize(vec3(-.8,.3,.45))));
      float run=fract(vO.y*.16-uSapN); float w=vUv.x*3.; float line=smoothstep(.75,1.,vn(vec2(w*2.,vO.y*.7))); o+=vec3(1.,.72,.26)*uSap*smoothstep(.80,.93,run)*smoothstep(1.,.93,run)*line*(1.-b.a)*1.8;
      float walk=uWalk.w*smoothstep(.30,.42,vMore.z); if(walk>0.){ float near=exp(-dot(vP.xy-uWalk.xy,vP.xy-uWalk.xy)*.07); o*=1.+walk*near*.9; o+=c*vec3(1.5,1.2,.7)*walk*near*smoothstep(-.1,.9,normalize(vN).y)*.9; } gl_FragColor=vec4(mist(o,vP),1.); }` });
  const cast = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex("p+=sway(p); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);"), fragmentShader: "void main(){ gl_FragColor=vec4(1.); }", colorWrite: false });
  const mesh = new THREE.Mesh(geometry, mat), caster = new THREE.Mesh(geometry, cast); mesh.frustumCulled = caster.frustumCulled = false; return { mesh, caster, uniforms, dispose() { geometry.dispose(); mat.dispose(); cast.dispose(); } };
}
