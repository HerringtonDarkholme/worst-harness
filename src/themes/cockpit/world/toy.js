// A car as the small pictures see it: the road's reflection, which is blurred, and the screen in the dash. One mesh and one plain shader where the real one has 26 of each.
//   const toys = createToys(files, rig), t = toys.car("gt"); body.add(t.mesh); t.paint(hex, glow); t.brake(0..1)
import * as THREE from "three";
import { surface } from "./light.js";

/** The layers: only the windscreen and the mirror see the real cars, only the small pictures see these. */
export const REAL = 3, TOY = 4;
const KIND = { paint: 0, glass: 1, metal: 2, metal_plain: 2, chrome: 2, lamp_glow: 3, rubber: 4, rubber_plain: 4, trim: 4, trim_plain: 4, carbon: 4, lamp_housing: 4 }; // the rest is inside or behind something

/** One geometry out of all the parts. Points nearer than `cell` that look the same way become one: at this size nobody can tell. */
export function merge(scene, cells = { paint: 0.016, other: 0.03 }) {
  scene.updateMatrixWorld(true); const root = scene.matrixWorld.clone().invert(), pos = [], nor = [], kind = [], index = [], p = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Matrix3();
  scene.traverse((o) => {
    if (!o.isMesh) return; const role = o.material.name.replace(/\.\d+$/, ""), k = KIND[role]; if (k === undefined) return; const g = o.geometry.userData.far ?? o.geometry, P = g.attributes.position, N = g.attributes.normal, cell = role === "paint" || role === "lamp_glow" ? cells.paint : cells.other, seen = new Map(), R = Math.round, to = new Uint32Array(P.count); m.multiplyMatrices(root, o.matrixWorld); q.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(q).normalize(); const key = (((R(p.x / cell) + 4096) * 8192 + R(p.y / cell) + 4096) * 8192 + R(p.z / cell) + 4096) * 27 + (R(n.x * 1.4) + 1) * 9 + (R(n.y * 1.4) + 1) * 3 + R(n.z * 1.4) + 1; /* one whole number for place and direction: up to 65 m either way */ let at = seen.get(key); if (at === undefined) { at = kind.length; seen.set(key, at); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); kind.push(k); } to[i] = at; }
    const I = g.index, count = I ? I.count : P.count; for (let i = 0; i < count; i += 3) { const a = to[I ? I.getX(i) : i], b = to[I ? I.getX(i + 1) : i + 1], c = to[I ? I.getX(i + 2) : i + 2]; if (a !== b && b !== c && a !== c) index.push(a, b, c); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(index); return g;
}

export function createToys(files, rig) {
  const shapes = {}, shape = (kind) => (shapes[kind] ??= merge(files[kind]));
  return { shape, car(kind) {
    const uniforms = { uPaint: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uStop: { value: 0.6 }, uMark: { value: 0 }, uAmber: { value: 0 } };
    const mesh = new THREE.Mesh(shape(kind), surface(rig, { uniforms, vert: `attribute float aKind; varying float vK; void main(){ vK=aKind; place(position,normal); }`, frag: `varying float vK; uniform vec3 uPaint,uGlow; uniform float uMark,uStop,uAmber;
      void main(){ vec3 d=cameraPosition-vB; float dist=length(d); vec3 v=d/dist, n=normalize(vN); if(!gl_FrontFacing) n=-n; float t=tube(vP.z), fr=pow(1.-max(dot(n,v),0.),5.);
        vec3 c; if(vK>2.5&&vK<3.5) c=mix(vec3(1.,.014,.006)*uStop*3.,vec3(9.,3.7,.30),smoothstep(.50,.56,abs(vO.x))*uAmber); else {
          bool paint=vK<.5, glass=vK<1.5&&!paint, metal=vK<2.5&&!paint&&!glass; vec3 alb=paint?uPaint:glass?vec3(.003):metal?vec3(.05):vec3(.010); float low=smoothstep(.08,.5,vO.y);
          vec3 li=lampLight(vP,n)*(1.-t)+ambient(n,t)+tailLight(vP,n)+ownLight(vP,n)+blastLight(vP,n)+vec3(.05,.045,.04)*(.6+.4*n.y); if(uMark>.5&&paint){ float L=dot(li,vec3(.2126,.7152,.0722)); li=vec3(L/(1.+1.6*L)); } /* the colour says who it is: light makes it brighter, never white */ c=alb*li*(.35+.65*low); if(paint) c+=uGlow*(.55+.45*max(n.y,0.));
          c+=night(vP,reflect(-v,n),paint?.16:.24)*(paint||glass?.05+.95*fr:metal?.25:.02)*low*(paint?1.-.7*uMark:1.); }
        gl_FragColor=vec4(air(c,dist),1.); }` }));
    mesh.layers.set(TOY); mesh.frustumCulled = false;
    return { mesh, uniforms, paint(color, glow, mark = 0) { uniforms.uPaint.value.copy(color); uniforms.uGlow.value.copy(glow); uniforms.uMark.value = mark; }, brake(k) { uniforms.uStop.value = 0.72 + 1.8 * k; } };
  } };
}
