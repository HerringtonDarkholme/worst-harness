// The great blue whale with stars on its side, and the maid who rides it. She is a drawing, and stays one.
import * as THREE from "three";
import file from "../../../../assets/abyss/ocean-whale.glb";
import colors from "../../../../assets/abyss/ocean-whale-c.webp";
import relief from "../../../../assets/abyss/ocean-whale-n.webp";
import maidPicture from "../../../../assets/abyss/ocean-maid.webp";
import { skin } from "./beast.js";
import { BENT, DRAW_EYE, EYE, eye, HIDE, Rail, shapeOf, smooth, SPINE, spineUniforms, V } from "./life.js";
import { parts } from "./rock.js";
import { HEAD, picture, W, wet } from "./water.js";

const shell = shapeOf((await parts(file)).whale), SIZE = 1.18, LONG = 26 * SIZE, SEAT = 0.30, TALL = 3.9;
// Figures of real constellations: where on the flank (metres from the middle, degrees above it), size, stars, lines.
const SKY = [
  [-4.6, 2, 5.6, [[0, .7], [.12, .95], [.24, .78], [.14, .55], [.32, .48], [.5, .34], [.68, .46], [.86, .24], [1, .42], [.62, .12]], [0, 1, 1, 2, 2, 3, 3, 0, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 5, 9, 9, 7]],   // the whale
  [1.6, 22, 4.0, [[0, .6], [.18, .72], [.33, .6], [.5, .5], [.55, .24], [.86, .18], [.9, .5]], [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 3]],                                                                    // the great bear
  [2.2, -26, 2.9, [[.1, 1], [.72, .95], [.3, .55], [.42, .52], [.54, .49], [.15, .05], [.78, 0]], [0, 2, 1, 4, 2, 3, 3, 4, 2, 5, 4, 6, 0, 1, 5, 6]],                                                          // the hunter
  [6.4, 6, 2.5, [[0, .2], [.24, .75], [.48, .35], [.74, .85], [1, .3]], [0, 1, 1, 2, 2, 3, 3, 4]],                                                                                                         // the queen
  [-10.4, 8, 3.2, [[0, .5], [.35, .5], [.7, .52], [1, .55], [.62, 1], [.72, .05]], [0, 1, 1, 2, 2, 3, 2, 4, 2, 5]],                                                                                        // the swan
];
// Where a ray to the whale's spine at length z meets its skin first. The triangles are sorted into slices along the body, since each ray stays in one.
function flank(shape, SLICE = 0.1) {
  const at = shape.attributes.position, index = shape.index, n = (index ?? at).count, p = Array.from({ length: at.count }, (_, i) => V().fromBufferAttribute(at, i)), slices = new Map(), ray = new THREE.Ray(), hit = V();
  for (let t = 0; t < n; t += 3) { const q = [0, 1, 2].map((k) => p[index ? index.getX(t + k) : t + k]), z = q.map((v) => v.z); for (let i = Math.floor(Math.min(...z) / SLICE); i <= Math.floor(Math.max(...z) / SLICE); i++) { const list = slices.get(i); if (list) list.push(q); else slices.set(i, [q]); } }
  return (from, to) => { ray.origin.copy(from); ray.direction.copy(to); let near = Infinity, face = null; const point = V(); for (const q of slices.get(Math.floor(from.z / SLICE)) ?? []) { if (!ray.intersectTriangle(q[0], q[1], q[2], false, hit)) continue; const d = hit.distanceTo(from); if (d < near) { near = d; face = q; point.copy(hit); } } return face && { point, normal: THREE.Triangle.getNormal(face[0], face[1], face[2], V()) }; };
}
const starFrag = `varying vec4 vC; varying vec2 vQ; varying float vK; uniform float uStars; void main(){ if(vC.w>.5){ gl_FragColor=vec4(vec3(.22,.62,.95)*vC.z*vK*uStars*(1.-vC.x*vC.x*.6),1.); return; } float r=length(vQ); if(r>1.) discard; float k=1.-r; gl_FragColor=vec4((vec3(.75,.95,1.)*exp(-r*r*70.)*2.6+vec3(.16,.55,.95)*(k*k*k*.55+.25*exp(-r*r*10.)))*vC.z*vK*uStars,1.); }`;
function stars(shape, uniforms) {
  const meet = flank(shape); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const on = (side, z, deg) => { const a = (deg * Math.PI) / 180, d = V(side * Math.cos(a), Math.sin(a), 0); const h = meet(d.clone().multiplyScalar(8).setZ(z), d.clone().negate()); return h ? { p: h.point.addScaledVector(h.normal, 0.025), n: h.normal } : null; };
  const P = [], N = [], C = [], Q = [], I = [], add = (s, size, k, kind) => { const b = P.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...s.p); N.push(...s.n); C.push(x * size, y * size, k, kind); Q.push(x, y); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const line = (a, b, side) => { const n = 10, q = []; for (let i = 0; i <= n; i++) { const t = 0.07 + (0.86 * i) / n, s = on(side, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); if (!s) return; q.push(s); } q.forEach((s, i) => { const d = q[Math.min(n, i + 1)].p.clone().sub(q[Math.max(0, i - 1)].p).normalize().cross(s.n).multiplyScalar(0.016), j = P.length / 3; for (const k of [-1, 1]) { P.push(...s.p.clone().addScaledVector(d, k)); N.push(...s.n); C.push(k, 0, 0.30, 1); Q.push(0, 0); } if (i) I.push(j - 2, j - 1, j, j - 1, j + 1, j); }); };
  for (const side of [-1, 1]) { for (const [z, deg, size, pts, links] of SKY) { const at = pts.map(([x, y]) => [z + x * size, deg + y * size * 11]); at.forEach((q) => { const s = on(side, ...q); if (s) add(s, 0.17 + 0.16 * rnd() ** 2, 1.2, 0); }); for (let i = 0; i < links.length; i += 2) line(at[links[i]], at[links[i + 1]], side); }
    for (let i = 0; i < 210; i++) { const z = -11 + 21 * rnd(), s = on(side, z, 14 + 5 * Math.sin(z * 0.5) + (rnd() + rnd() + rnd() - 1.5) * 52); if (s) add(s, 0.035 + 0.085 * rnd() ** 3, 0.35 + 0.5 * rnd(), 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aC", new THREE.Float32BufferAttribute(C, 4)); g.setAttribute("aQ", new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...W, ...uniforms }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, vertexShader: `attribute vec4 aC; attribute vec2 aQ; varying vec2 vQ; varying vec4 vC; varying float vK; ${HEAD} ${SPINE} void main(){ vC=aC; vQ=aQ; vec3 q,k; bend(position,normal,q,k); vec4 v=viewMatrix*vec4(q,1.); float d=length(v.xyz); vec3 e=normalize(cameraPosition-q); vK=smoothstep(-.02,.35,dot(k,e))*exp(-d*.022); if(aC.w<.5){ v.xy+=aC.xy*${SIZE.toFixed(1)}*(1.+d*.012); vK*=.72+.28*sin(uTime*(.7+fract(position.z*7.)*1.4)+position.z*9.); } v.xyz*=1.-.45/max(d,1.); gl_Position=projectionMatrix*v; }`,
    fragmentShader: starFrag })); return o;
}
function maid() {
  const X = [], Y = []; for (let x = 0; x < 96; x += 24) X.push(x); for (let x = 96; x < 340; x += 7) X.push(x); for (let x = 340; x < 1024; x += 24) X.push(x); X.push(1024); for (let y = 0; y < 1536; y += 16) Y.push(y); Y.push(1536);
  const p = [], uv = [], ix = []; Y.forEach((y, j) => X.forEach((x, i) => { p.push(x, y, 0); uv.push(x / 1024, 1 - y / 1536); if (i && j) { const a = j * X.length + i; ix.push(a, a - 1, a - X.length, a - 1, a - X.length - 1, a - X.length); } }));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const u = { tMaid: { value: picture(maidPicture, { color: true, tile: false }) }, uNear: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: { ...W, ...u }, transparent: true, side: THREE.DoubleSide, vertexShader: `varying vec2 vUv; varying vec3 vP; uniform float uTime;
    vec2 turn(vec2 p,vec2 c,float a){ p-=c; float s=sin(a),k=cos(a); return c+vec2(p.x*k-p.y*s,p.x*s+p.y*k); }
    void main(){ vUv=uv; vec2 q=position.xy,o=q; float T=uTime; // picture coordinates, y down
      float hello=.55+.45*smoothstep(-.3,.5,sin(T*.42)); float gap=242.+smoothstep(420.,520.,o.y)*48.; float arm=smoothstep(gap+3.,gap-6.-smoothstep(430.,560.,o.y)*70.,o.x)*smoothstep(655.,560.,o.y); q=mix(q,turn(turn(q,vec2(208.,470.),.10*sin(T*3.1-.7)*hello*smoothstep(480.,430.,o.y)),vec2(238.,628.),(.115*sin(T*3.1)-.03)*hello),arm);
      float hair=smoothstep(560.,960.,o.x)*smoothstep(270.,330.,o.y)*smoothstep(668.,585.,o.y); q.y+=hair*(26.*sin(T*1.05-o.x*.011)+9.*sin(T*1.9-o.x*.023+o.y*.01)); q.x+=hair*10.*sin(T*.8+o.y*.012);
      float back=smoothstep(345.,270.,o.x)*smoothstep(400.,470.,o.y)*smoothstep(690.,600.,o.y)*(1.-arm); q.x+=back*7.*sin(T*1.1+o.y*.015);
      float tail=smoothstep(690.,760.,o.x)*smoothstep(585.,650.,o.y+(o.x-860.)*.0)*smoothstep(1010.,900.,o.y); tail=max(tail,smoothstep(872.,905.,o.x)*smoothstep(515.,560.,o.y)*smoothstep(1010.,900.,o.y)); q=mix(q,turn(q,vec2(760.,960.),.075*sin(T*.9)+.05*sin(T*.9-1.1)*smoothstep(800.,600.,o.y)),tail);
      q.x+=smoothstep(95.,10.,o.y)*9.*sin(T*1.6); float ear=smoothstep(590.,680.,o.x)*smoothstep(170.,210.,o.y)*smoothstep(330.,300.,o.y)*(1.-hair); q.y+=ear*7.*sin(T*1.3+.6);
      float hd=smoothstep(430.,330.,o.y)*(1.-arm); q=mix(q,turn(q,vec2(480.,390.),.022*sin(T*.7)),hd); float hem=smoothstep(1050.,1420.,o.y); q.x+=hem*8.*sin(T*.85+o.y*.004+o.x*.006); q.y+=hem*4.*sin(T*1.1+o.x*.012); q.y+=1.6*sin(T*1.5)*smoothstep(700.,420.,o.y);
      vec3 w=vec3((q.x-500.)/1536.,(985.-q.y)/1536.,0.)*${TALL.toFixed(2)}; vec4 P=modelMatrix*vec4(w,1.); vP=P.xyz; vec4 v=viewMatrix*P,a=projectionMatrix*v; float d=length(v.xyz); v.xyz*=max(.2,1.-5.5/d); vec4 b=projectionMatrix*v; gl_Position=vec4(a.xy,b.z/b.w*a.w,a.w); }`, // drawn a little nearer than she is, so the round flank never cuts her
    fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform sampler2D tMaid; uniform float uNear; ${HEAD} void main(){ vec4 c=texture2D(tMaid,vUv,-.5); if(c.a<.02) discard; vec3 k=c.rgb/max(c.a,.001); k=min(k,vec3(1.)); float soft=textureLod(tMaid,vUv,4.6).a,edge=smoothstep(.97,.45,soft); float d=distance(vP,cameraPosition); vec3 ink=k*.60; ink=mix(ink,ink*vec3(.55,.80,1.)*.9,.42); ink+=vec3(.10,.42,.62)*edge*.38; ink*=1.-.25*smoothstep(.62,.95,1.-vUv.y); vec3 far=ink*clear(d)+haze(normalize(vP-cameraPosition))*(1.-exp(-d*.0115)); gl_FragColor=vec4(mix(far,ink,uNear*.50),c.a); }` });
  m.premultipliedAlpha = false; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; return { o, u };
}

export function buildWhale(scene, halos, slot) {
  const bend = spineUniforms(-13, 26, SIZE), u = { ...bend, ...eye(1.77, -0.24, -7.45, 0.17, [0.34, 0.26, 0.17], 0.42), tC: { value: picture(colors, { color: true, tile: false }) }, tN: { value: picture(relief, { tile: false }) }, tSkin: skin, uShow: { value: 0 }, uFlap: { value: 0 }, uStars: { value: 0 } };
  const m = wet({ light: true, uv: true, head: `varying vec3 vB; uniform float uFlap; ${HIDE.vert} ${SPINE}`, shape: "vB=p; float fl=vL.x; p.y+=fl*fl*(1.3*sin(uFlap)+.5); p.z+=fl*(2.4+.5*cos(uFlap)); p.x*=1.-.30*fl;", place: BENT, fhead: `varying vec3 vB; uniform sampler2D tC,tN,tSkin; uniform float uShow; float tri(sampler2D t,vec3 p,inout vec3 n,float k); ${HIDE.frag} ${EYE}`, uniforms: u,
    frag: `vec2 uv=vec2(vUv.x,1.-vUv.y); vec3 c=texture2D(tC,uv).rgb; n=bump(tN,uv,n,1.5); float t,t2; n=hide(tSkin,vB*.42,n,.22,t); t2=texture2D(tSkin,vB.zy*1.3).b; vec3 fw=pow(abs(normalize(vM)),vec3(3.)); float mo=((texture2D(tNoise,vB.zy*.37).r*.55+texture2D(tNoise,vB.zy*vec2(.093,.13)+.4).g*.45)*fw.x+(texture2D(tNoise,vB.xz*.37).r*.55+texture2D(tNoise,vB.xz*.093).g*.45)*(fw.y+fw.z))/(fw.x+fw.y+fw.z),mf=(texture2D(tNoise,vB.zy*2.1+.3).g*fw.x+texture2D(tNoise,vB.xz*2.1+.3).g*(fw.y+fw.z))/(fw.x+fw.y+fw.z); float spot=smoothstep(.47,.62,mo*.40+mf*.60); alb=c*(.5+t*.7+t2*.3)*mix(.80,1.75,spot*(.25+.75*smoothstep(.40,.60,mo)))*1.25; float up=n.y*.5+.5; sky=.07+1.9*pow(up,2.4); occ=.16+.75*up*up; gloss=30.; spec=.16; wrap=.30;
      float seat=length((vB-vec3(-.75,1.05,${(-13 + SEAT * 26).toFixed(2)}))*vec3(.75,.62,.62)); sky*=mix(.06,1.,smoothstep(.35,1.25,seat)); occ*=mix(.16,1.,smoothstep(.35,1.25,seat)); vec3 ev=normalize(cameraPosition-vP); emi=uSun*(.25+.75*spot)*pow(1.-max(dot(n,ev),0.),2.6)*smoothstep(.0,.85,n.y)*.95*smoothstep(.35,1.25,seat); ${DRAW_EYE}`, post: "gl_FragColor.rgb=mix(haze(normalize(vP-cameraPosition)),gl_FragColor.rgb,uShow);" });
  const o = new THREE.Mesh(shell, m), sky = stars(shell, bend), girl = maid(), all = new THREE.Group(); o.frustumCulled = sky.frustumCulled = false; sky.renderOrder = 5;
  sky.material.uniforms.uStars = u.uStars; all.add(o, sky, girl.o); all.visible = false; scene.add(all);
  const rail = new Rail([[4, 14, -140], [8, 12, -104], [13, 9.5, -72], [17, 6.5, -46], [15.5, 3.6, -29], [8.5, 1.85, -18.8], [-1, 0.85, -13.2], [-13, 0.9, -11.8], [-34, 3.5, -12], [-80, 8, -18]], LONG), FROM = 60, SPEED = 2.7, last = rail.whole - 8;
  bend.uRoll.value.set(0.10, 0.42, 0); const seconds = (last - FROM) / SPEED, fish = Array.from({ length: 13 }, (_, i) => ({ a: i * 2.4, r: 1.7 + (i % 5) * 0.6, h: -0.5 + ((i * 7) % 10) * 0.36, v: 0.25 + (i % 4) * 0.09, gold: i % 5 === 0 }));
  const seat = V(), ahead = V(), look = new THREE.Object3D(), tmp = V();
  return {
    seconds, object: all, maid: girl.o,
    play() { all.visible = true; }, stop() { all.visible = false; fish.forEach((_, i) => halos.off(slot + i)); },
    update(t, eyeAt) {
      const s = FROM + t * SPEED, beat = t * 0.95; bend.uRoll.value.z = 0.95 * smooth(30.5, 34, t) * (1 - smooth(38.5, 43, t)); /* the flukes turn their upper side to us once */ rail.spine(s, bend.uSpine.value, (k, p) => { p.y += Math.sin(beat - k * 3.1) * (0.10 + 1.75 * k ** 2.2); }); u.uFlap.value = Math.sin(t * 0.33) * 0.9; u.uShow.value = smooth(0, 9, t); u.uShine.value = 0.10; u.uStars.value = smooth(3, 16, t) * (0.85 + 0.15 * Math.sin(t * 0.8));
      const f = SEAT * 11, i = Math.floor(f); seat.lerpVectors(bend.uSpine.value[i], bend.uSpine.value[i + 1], f - i); ahead.subVectors(bend.uSpine.value[i], bend.uSpine.value[i + 1]).normalize(); seat.y += 1.30 * SIZE;
      const g = girl.o; g.position.copy(seat); look.position.copy(seat); tmp.copy(eyeAt).setY(seat.y + (eyeAt.y - seat.y) * 0.25); look.lookAt(tmp); g.quaternion.copy(look.quaternion); g.rotateZ(Math.max(-0.12, Math.min(0.12, -ahead.y * 0.35))); girl.u.uNear.value = u.uShow.value * smooth(48, 20, g.position.distanceTo(eyeAt));
      fish.forEach((q, j) => { const a = q.a + t * q.v; tmp.set(Math.cos(a) * q.r * 1.5, 1.2 + q.h + Math.sin(a * 2.3 + j) * 0.3, Math.sin(a) * q.r).add(seat); const k = u.uStars.value * (0.7 + 0.3 * Math.sin(t * 2 + j)); halos.set(slot + j, tmp, 0.09 + 0.22 * ((j * 5) % 13 / 13) ** 2, ...(q.gold ? [0.9 * k, 0.5 * k, 0.2 * k] : [0.14 * k, 0.6 * k, 0.8 * k])); });
    },
  };
}
