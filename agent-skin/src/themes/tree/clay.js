// Things made of wood, iron, clay and fur. A thing is one mesh; every corner knows its colour and what it is made of, and the material draws the grain.
//   shape().box(...).can(...).ball(...).turned(...).tube(...).mesh(mat)      thing(): the one material      furry(length): fur, in thin layers
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { material, U } from "./light.js";
import { fresh, pack, tube } from "./wood.js";
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MATTE = 0, WOOD = 1, IRON = 2, CLAY = 3, WET = 4, SOFT = 5, E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4();
export const shape = () => {
  const list = [], add = (g, color, kind, at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1]) => {
    const h = g.index ? g : mergeGeometries([g]), n = h.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 4), loc = new Float32Array(n * 3), p = h.attributes.position; h.computeBoundingBox(); const s = h.boundingBox.getSize(V()), long = s.x > s.y && s.x > s.z ? "x" : s.z > s.y ? "z" : "y", k = list.length * 1.73;
    for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b, kind], i * 4); const a = [p.getX(i) * scale[0], p.getY(i) * scale[1], p.getZ(i) * scale[2]]; loc.set(long === "x" ? [a[1] + k, a[0], a[2]] : long === "z" ? [a[0] + k, a[2], a[1]] : [a[0] + k, a[1], a[2]], i * 3); }
    h.setAttribute("aColor", new THREE.BufferAttribute(col, 4)); h.setAttribute("aLocal", new THREE.BufferAttribute(loc, 3)); if (!h.attributes.uv) h.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2)); h.applyMatrix4(M.compose(V(...at), Q.setFromEuler(E.set(...turn)), V(...scale))); list.push(h); return api;
  };
  const api = {
    add, box: (w, h, d, c, at, turn, kind = WOOD) => { const g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / 0.25)), Math.max(1, Math.round(h / 0.25)), 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const e = Math.sin(p.getX(i) * 13 + p.getY(i) * 7 + w * 31 + list.length) * 0.006; p.setXYZ(i, p.getX(i) + e, p.getY(i) + e * 0.8, p.getZ(i) + e); } g.computeVertexNormals(); return add(g, c, kind, at, turn); },
    can: (a, b, h, c, at, turn, kind = WOOD, sides = 20) => add(new THREE.CylinderGeometry(a, b, h, sides, 2), c, kind, at, turn), ball: (r, c, at, scale, kind = MATTE, turn) => add(new THREE.SphereGeometry(r, 22, 16), c, kind, at, turn, scale), ring: (r, t, c, at, turn, kind = IRON) => add(new THREE.TorusGeometry(r, t, 8, 26), c, kind, at, turn), turned: (pts, c, at, kind = CLAY, turn) => add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28), c, kind, at, turn), cone: (r, h, c, at, turn, kind = MATTE) => add(new THREE.ConeGeometry(r, h, 12), c, kind, at, turn),
    tube: (pts, r, c, kind = MATTE, sides = 10) => { const o = fresh(); tube(o, { pts: pts.map((p) => V(...p)), r, sides, rings: 4, tile: 1 }); const g = pack(o); g.deleteAttribute("more"); return add(g, c, kind); },
    geometry() { return mergeGeometries(list); }, mesh(mat) { const m = new THREE.Mesh(mergeGeometries(list), mat); for (const g of list) g.dispose(); return m; },
  };
  return api;
};
const ATTR = "attribute vec4 aColor; attribute vec3 aLocal;", VARY = "varying vec4 vC; varying vec3 vL;";
export const thing = (more = {}) => material({ move: "vC=aColor; vL=aLocal;", vertex: ATTR, varyings: VARY, side: THREE.DoubleSide, wide: 2.2, body: `if(!gl_FrontFacing) n=-n; c=vC.rgb; float k=vC.a; gloss=.05;
  if(k>.5&&k<1.5){ float w=fbm(vL.xy*vec2(6.,1.6)+vL.z*5.); float g=fbm(vec2(vL.x*34.+vL.z*29.+w*3.,vL.y*2.4)); float line=vn(vec2(vL.x*95.+vL.z*80.+w*5.,vL.y*3.)); float crack=smoothstep(.66,.74,vn(vec2(vL.x*52.+vL.z*47.+w*2.,vL.y*1.5))); c*=.42+.85*g+.35*line; c=mix(c,c*.22,crack*.85); float green=smoothstep(.5,.78,fbm(vP.xy*5.+vP.z*3.))*smoothstep(-.1,.8,n.y+.3); c=mix(c,vec3(.10,.13,.035),green*.55*(1.-uSnow)); n=normalize(n+vec3((g-.5)*.5,0.,(line-.5)*.3)); }
  else if(k>1.5&&k<2.5){ float r=fbm(vL.xy*23.+vL.z*17.); c=mix(c*(.6+.7*r),vec3(.23,.09,.035),smoothstep(.52,.72,r)*.6); gloss=.55*(1.-smoothstep(.5,.7,r)); n=normalize(n+(vec3(r,fbm(vL.zx*21.),r)-.5)*.35); }
  else if(k>2.5&&k<3.5){ float r=fbm(vL.xy*9.+vL.z*8.); c*=.72+.55*r; c=mix(c,vec3(.52,.47,.40),smoothstep(.56,.8,fbm(vL.xy*vec2(5.,14.)))*.4); gloss=.05; }
  else if(k>3.5&&k<4.5){ gloss=.95; } else if(k>4.5){ gloss=.02; c*=.85+.3*vn(vL.xy*60.); }
  float base=smoothstep(-.02,.22,vP.y+.62); ao*=mix(.4,1.,base); c=mix(c,vec3(.84,.88,.94),uSnow*smoothstep(.35,.75,n.y));`, ...more });

/** Fur: the same skin drawn in several layers, each a little further out and with fewer hairs. */
export const furry = (geometry, { fur, layers = 11, light = null }) => {
  const g = new THREE.InstancedBufferGeometry(); g.index = geometry.index; for (const k of Object.keys(geometry.attributes)) g.setAttribute(k, geometry.attributes[k]); g.setAttribute("aLayer", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: layers }, (_, i) => i / (layers - 1))), 1)); g.instanceCount = layers;
  const m = material({ side: THREE.DoubleSide, wide: 2.5, uniforms: { tFur: { value: fur }, uGlow: light ?? { value: 0 } }, vertex: "attribute vec4 aColor; attribute vec3 aLocal; attribute float aLayer;", varyings: "varying vec4 vC; varying vec3 vL; varying float vLayer;", alphaToCoverage: true,
    move: "vC=aColor; vL=aLocal; vLayer=aLayer; float len=aColor.a-floor(aColor.a); len=len*.22; p+=vN*len*aLayer+vec3(0.,-1.,0.)*len*aLayer*aLayer*.35;", head: "uniform sampler2D tFur; uniform float uGlow;",
    body: `float h=h21(floor(vec2(atan(vL.z,vL.x)*46.,vL.y*150.))); float h2=vn(vec2(atan(vL.z,vL.x)*60.,vL.y*170.)); if(vLayer>.01){ alpha=smoothstep(vLayer*.95,vLayer*.95+.18,mix(h,h2,.6)*1.25); if(alpha<.1) discard; } vec3 t=texture2D(tFur,vL.xy*4.+vL.z*3.).rgb; c=vC.rgb*(.55+t.r*1.5)*mix(.42,1.25,vLayer); ao=mix(.5,1.,vLayer); gloss=.03; c+=c*uGlow; vec3 vv=normalize(uEye-vP); ao+=pow(1.-max(0.,dot(n,vv)),2.)*.8*vLayer;` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
};
