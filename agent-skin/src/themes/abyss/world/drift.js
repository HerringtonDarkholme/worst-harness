// Jellyfish. They hang in a tall box of water that wraps round the boat and stands still in the world, so they rise past as we sink.
// Pale glass in the upper water, lamps in the dark. Near ones keep to the sides; behind the words there are only small ones, far off.
import * as THREE from "three";
import { weave } from "../../../engine/weave.js";
import { HEAD, W } from "./water.js";

const MANY = 54, BOX = 34, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// uv: x how far out on the bell or along a thread, y the angle. aKind 0 bell, 1 frilled arms under it, 2 threads
const jelly = () => {
  const p = [], uv = [], kind = [], ix = [], put = (x, y, z, u, v, k) => { p.push(x, y, z); uv.push(u, v); kind.push(k); return p.length / 3 - 1; }, R = 20, H = 9;
  for (let j = 0; j <= H; j++) for (let i = 0; i <= R; i++) { const u = j / H, a = (i / R) * 6.28319, r = 0.5 * Math.sin(u * 1.95) * (1 + 0.03 * Math.cos(a * 8) * u), y = 0.34 * Math.cos(u * 1.75); const k = put(Math.cos(a) * r, y, Math.sin(a) * r, u, i / R, 0); if (j && i) ix.push(k, k - 1, k - R - 2, k, k - R - 2, k - R - 1); }
  const strip = (a, r, len, wide, n, k) => { for (let j = 0; j <= n; j++) { const v = j / n, w = wide * (1 - v * 0.85), x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.02 - v * len, b = put(x - Math.sin(a) * w, y, z + Math.cos(a) * w, v, a / 6.28319, k); put(x + Math.sin(a) * w, y, z - Math.cos(a) * w, v, a / 6.28319, k); if (j) ix.push(b - 2, b - 1, b, b, b - 1, b + 1); } };
  for (let i = 0; i < 5; i++) strip(i * 1.2566 + 0.3, 0.09, 1.15, 0.07, 9, 1); for (let i = 0; i < 14; i++) strip(i * 0.4488, 0.44, 1.5 + 0.9 * ((i * 7) % 5) / 5, 0.0075, 10, 2);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(ix); return g;
};
export function buildDrift(scene) {
  const g = jelly(), at = new Float32Array(MANY * 4), look = new Float32Array(MANY * 4), d = weave.dice("jellies"); g.instanceCount = MANY;
  for (let i = 0; i < MANY; i++) { const far = i % 2 === 0, s = i % 4 === 1 ? 1 : -1, z = far ? -d.of(28, 46) : -d.of(12, 26), x = far ? d.of(-0.85, 0.85) * -z : s * d.of(0.62, 0.92) * -z; at.set([x, d(), z, far ? d.of(1.0, 1.9) : d.of(0.8, 1.7)], i * 4); look.set([d(), d(), d(), (i + d()) / MANY], i * 4); }
  g.setAttribute("aAt", new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute("aLook", new THREE.InstancedBufferAttribute(look, 4));
  const u = { ...W, uMany: { value: 0 }, uGlow: { value: 0 } }, mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute float aKind; attribute vec4 aAt,aLook; uniform float uTime,uDrop,uMany,uSurf; varying vec3 vP,vN; varying vec2 vU; varying float vK,vB,vS,vH; void main(){ float T=uTime*(.75+.35*aLook.y)+aLook.x*30.,beat=pow(.5+.5*sin(T),2.),b0=pow(.5+.5*sin(T-.9),2.); vec3 p=position; float in0=uv.x;
      if(aKind<.5){ float k=1.-.24*beat*in0*in0; p.xz*=k; p.y=p.y*(1.+.16*beat)-.05*beat*in0; } else { float v=uv.x,t=uTime*.8+aLook.x*20.; p.xz*=(aKind>1.5?1.-.24*beat:1.)*(1.-.35*v*(aKind>1.5?1.:.2)); p.y*=1.+.10*b0; p.x+=sin(t+v*(aKind>1.5?4.2:6.5)+uv.y*3.)*.16*v+sin(t*.6+v*2.)*.25*v*v; p.z+=cos(t*.9+v*4.6+uv.y*5.)*.13*v; if(aKind<1.5) p.x+=sin(v*26.+uv.y*20.+t)*.022; }
      float a=aLook.z*6.283+uTime*.05,lean=.28*sin(uTime*.13+aLook.x*9.); p.yz=mat2(cos(lean),sin(lean),-sin(lean),cos(lean))*p.yz; p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz; float y=mod(aAt.y*${BOX.toFixed(1)}+uDrop+uTime*.10*(.6+aLook.y)+.06*sin(T-.6),${BOX.toFixed(1)})-${(BOX / 2).toFixed(1)}; vec3 c=vec3(aAt.x+sin(uTime*.05+aLook.x*20.)*1.1,y+2.,aAt.z); vP=c+p*aAt.w;
      vec3 r=aKind<.5?normalize(vec3(position.x,position.y*1.3+.05,position.z)):vec3(0.,0.,1.); r.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*r.xz; vN=r; vU=uv; vK=aKind; vB=beat; vH=aLook.x; vS=smoothstep(0.,.10,uMany-aLook.w)*smoothstep(${(BOX / 2).toFixed(1)},${(BOX / 2 - 6).toFixed(1)},abs(y))*step(c.y+1.2,uSurf); gl_Position=vS<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `varying vec3 vP,vN; varying vec2 vU; varying float vK,vB,vS,vH; uniform float uGlow; ${HEAD} void main(){ vec3 e=normalize(cameraPosition-vP),hue=vH<.42?vec3(.10,.78,.95):vH<.70?vec3(.52,.34,1.05):vH<.9?vec3(1.05,.42,.58):vec3(1.1,.72,.30); float l=length(cameraPosition-vP),glow=0.,body=0.;
      if(vK<.5){ float f=1.-abs(dot(normalize(vN),e)),rib=.5+.5*cos(vU.y*6.283*16.),rim=smoothstep(.86,1.,vU.x); glow=.16+.95*f*f*f+rim*(.5+.9*step(.62,rib))+.55*exp(-pow((vU.x-.30)*6.,2.))*(.6+.4*cos(vU.y*6.283*4.)); glow*=.8+.4*vB; body=.10+.32*f*f+.10*rim; } else if(vK<1.5){ glow=.50*(1.-vU.x)*(1.-.5*vU.x); body=.16*(1.-vU.x); } else { glow=(.42+1.5*step(.93,fract(vU.x*7.-uTime*.25+vU.y*3.)))*(1.-vU.x); body=.10*(1.-vU.x); }
      vec3 c=hue*glow*uGlow+(uSun*.10+uAbove*.55+uHaze*.5)*body*2.6; float t=exp(-l*.026); gl_FragColor=vec4(c*mix(vec3(1.),clear(l),.6)*t,body*t)*vS; }` })); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
  let many = 0; return { mesh, /** hush: nobody works. Then more of them come. */ update(dt, hush = 0, make = false) { // make: way for the dragon
     const v = W.uDeep.value, dark = THREE.MathUtils.smoothstep(v, 0.42, 0.68) * (1 - 0.65 * THREE.MathUtils.smoothstep(v, 0.86, 0.97)); many = damp(many, (0.10 + 0.55 * dark + 0.35 * hush) * (1 - W.uDawn.value) * (make ? 0 : 1), make ? 1.6 : 0.35, dt); u.uMany.value = many; u.uGlow.value = 0.05 + 1.15 * Math.min(1.35, W.uBio.value); mesh.visible = many > 0.02 && W.uDawn.value < 0.6; } };
}
