// The models of rock and wreck, their skins, and the seabed. Models: art/abyss/ocean/. storeys.js puts the walls together from them.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import floorFile from "../../../../assets/abyss/ocean-floor.glb";
import cliffFile from "../../../../assets/abyss/ocean-cliffs.glb";
import { W, wet } from "./water.js";

export const parts = async (bytes) => { const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength), ""), out = {}; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) out[o.name] = o; }); return out; };
const [floor, cliffs] = await Promise.all([parts(floorFile), parts(cliffFile)]);

const ROCK = /* glsl */ `vec3 q=vO*.2,m=n; float t=tri(tRock,q,n,1.9),spots=smoothstep(.70,.95,t); t=min(t,.62); vec3 q2=vO*.047; float far=tri(tRock,q2+.3,n,.9); vec4 big=texture2D(tNoise,vO.xz*.013+vO.y*.011);
  alb=mix(vec3(.085,.088,.080),vec3(.27,.255,.215),t*1.15)*(.55+far*1.1); alb=mix(alb,vec3(.15,.17,.10),smoothstep(.45,.62,big.r)*(1.-uDeep)*.75); alb=mix(alb,vec3(.30,.13,.12),smoothstep(.56,.66,big.g)*smoothstep(.3,.6,t)*.6); // turf and pink crust
  alb*=uTone; float dust=smoothstep(.45,.85,m.y+(t-.35)*.7)*smoothstep(.25,.6,occ); alb=mix(alb,vec3(.33,.32,.27)*(.75+.5*t),dust*.8); occ*=smoothstep(-.05,.42,t); spec=.05; float col=big.b; vec3 life=mix(vec3(.03,.55,.60),mix(vec3(.10,.30,.85),vec3(.32,.75,.28),step(.56,col)),step(.47,col));
  emi=life*spots*uBio*(.35+.65*sin(uTime*.6+vO.x*1.3+vO.y*1.7)*.5+.33)*1.5*smoothstep(.38,.56,big.a*.4+big.r*.6);`;
const SILT = /* glsl */ `vec3 a=texture2D(tSilt,vO.xz*.2).rgb,b=texture2D(tSilt,vO.zx*vec2(-.053,.053)).rgb; vec2 k=(a.xy*2.-1.)*.75+(b.yx*2.-1.)*.55; n=normalize(n+vec3(k.x,0.,-k.y)); vec4 big=texture2D(tNoise,vO.xz*.011); alb=vec3(.36,.345,.29)*(.35+a.z*1.25)*(.62+.76*b.z)*(.7+.6*big.r)*mix(1.,.62,uDeep); spec=.03; wrap=.12; float w=big.g*26.+dot(vO.xz,vec2(1.1,3.1)),near=smoothstep(.9,.2,fwidth(w)),rp=cos(w)+.35*cos(w*2.+1.); n=normalize(n+vec3(.35,0.,1.)*rp*.20*near*smoothstep(.35,.6,big.a*.3+big.b*.7)); alb*=1.+.16*sin(w)*near; emi=vec3(.02,.40,.46)*uBio*smoothstep(.80,.95,texture2D(tNoise,vO.xz*.9).a)*smoothstep(.52,.62,big.b)*.35;`;
const STEEL = /* glsl */ `vec3 w=abs(vN); vec2 uv=w.y>.72?vO.xz:(w.x>w.z?vO.zy:vO.xy); uv/=6.; vec3 m=n,c=texture2D(tSteelC,uv).rgb,k=texture2D(tSteelN,uv).rgb; n=bump(tSteelN,uv,n,.55); float big=texture2D(tNoise,vO.xy*.02+vO.z*.013).r; alb=c*(.55+.9*big)*1.7; gloss=mix(34.,9.,k.z); spec=.10*(1.-k.z*.6);
  float dust=smoothstep(.35,.8,m.y+(big-.5)*.7)*smoothstep(.12,.5,sky); alb=mix(alb,vec3(.31,.30,.25)*(.7+.6*c.g*4.),dust*.85); float fur=smoothstep(.52,.70,texture2D(tNoise,uv*1.3+.2).g*.6+big*.45); alb=mix(alb,vec3(.20,.17,.10)+c*.4,fur*.55); emi=vec3(.02,.42,.46)*uBio*smoothstep(.80,.93,texture2D(tRock,uv*1.7).b)*smoothstep(.5,.62,big)*.30;`;

export function buildRock(world) {
  const rockSkin = (tone) => wet({ air: true, light: true, frag: ROCK, uniforms: { uTone: { value: tone } }, fhead: "uniform vec3 uTone;" }), rockM = rockSkin(new THREE.Color(1, 1, 1)), siltM = wet({ light: true, frag: SILT }), steelM = wet({ light: true, frag: STEEL, side: THREE.DoubleSide, uniforms: { tSteelC: W.tSteelC, tSteelN: W.tSteelN }, fhead: "uniform sampler2D tSteelC,tSteelN;" });
  const bottom = new THREE.Group(); world.add(bottom); const put = (name, m) => { const o = floor[name].clone(); o.material = m; o.frustumCulled = false; bottom.add(o); return o; };
  const solid = { seabed: put("seabed", siltM), ridge: put("ridge", rockM), rocks: put("rocks", rockM), wreck: put("wreck", steelM), debris: put("debris", steelM) };

  return { bottom, solid, cliffs, rockM, steelM, skin: rockSkin };
}
/** The wreck of an earlier dive: the old hull once more, smaller, alone in open water. `userData.light` throws a lamp on it. */
export function hulk() {
  const glow = { uFound: { value: 0 } }, m = wet({ light: true, frag: STEEL + " emi+=alb*vec3(1.1,1.25,1.05)*uFound*max(dot(n,normalize(vec3(.25,.55,.8))),0.);", side: THREE.DoubleSide, uniforms: { tSteelC: W.tSteelC, tSteelN: W.tSteelN, ...glow }, fhead: "uniform sampler2D tSteelC,tSteelN; uniform float uFound;", post: "gl_FragColor.rgb=mix(haze(normalize(vP-cameraPosition)),gl_FragColor.rgb,.92);" }), o = floor.wreck.clone(), g = new THREE.Group(); o.material = m; o.frustumCulled = false; const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()); o.position.sub(c); g.add(o); g.scale.setScalar(26 / Math.max(size.x, size.y, size.z)); g.userData.light = (v) => { glow.uFound.value = v; }; return g;
}
/** A point on the seabed under x, z, in the bottom's own frame. */
// Thousands of plants ask for it, so the triangles are sorted into squares of a grid once instead of being tried one by one.
let ground = null;
const CELL = 0.5;
const sortGround = () => {
  const { geometry, matrixWorld } = floor.seabed, at = geometry.attributes.position, index = geometry.index, n = (index ?? at).count, p = new Float32Array(at.count * 3), v = new THREE.Vector3(), cells = new Map();
  for (let i = 0; i < at.count; i++) v.fromBufferAttribute(at, i).applyMatrix4(matrixWorld).toArray(p, i * 3);
  const tri = new Uint32Array(n); for (let i = 0; i < n; i++) tri[i] = 3 * (index ? index.getX(i) : i);
  for (let t = 0; t < n; t += 3) {
    const a = tri[t], b = tri[t + 1], c = tri[t + 2]; if ((p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]) <= 0) continue; // faces down
    const lo = (k) => Math.floor(Math.min(p[a + k], p[b + k], p[c + k]) / CELL), hi = (k) => Math.floor(Math.max(p[a + k], p[b + k], p[c + k]) / CELL);
    for (let x = lo(0); x <= hi(0); x++) for (let z = lo(2); z <= hi(2); z++) { const key = x * 65536 + z, list = cells.get(key); if (list) list.push(t); else cells.set(key, [t]); }
  }
  return { p, tri, cells };
};
export const groundAt = (x, z) => {
  const { p, tri, cells } = ground ??= sortGround(); let top = -Infinity;
  for (const t of cells.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)) ?? []) {
    const a = tri[t], b = tri[t + 1], c = tri[t + 2], ax = p[a] - x, az = p[a + 2] - z, bx = p[b] - x, bz = p[b + 2] - z, cx = p[c] - x, cz = p[c + 2] - z;
    const u = bz * cx - bx * cz, w = cz * ax - cx * az, q = az * bx - ax * bz, sum = u + w + q; if (u < 0 || w < 0 || q < 0 || !sum) continue;
    top = Math.max(top, (u * p[a + 1] + w * p[b + 1] + q * p[c + 1]) / sum);
  }
  return top > -Infinity && top <= 40 ? top : -7;
};
