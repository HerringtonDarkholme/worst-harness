// The neon plate on the back of a car: a thin smoked pane that follows the curve of the rear, held by four pins, and before it a name bent out of glass tubes (tubes.js).
//   const badge = createBadge(kind, rig, bend); car.body.add(badge.g); badge.set("Explore 2", "#45e0d0", style); badge.light(1); badge.off()
// One draw call for pane, tubes, their shadow and the light they throw on the paint; one more for the body of the pane. No lamps: the wet road mirrors it by itself.
import * as THREE from "three";
import { drawTubes, setName, spell } from "./tubes.js";
import { surface } from "./world/light.js";

// Told apart at night, and by eyes that confuse red and green. No red, which means braking, and no blue, which is our way ahead.
export const COLORS = ["#4fe3d2", "#ffc24a", "#c79bff", "#b9ec57", "#ff93c4", "#f4ead2", "#ff9a63", "#a7d4ff"];
const H = 0.15, WIDE = [0.62, 0.76], HALO = 0.07, DEEP = 0.012, AT = { gt: [0.512, 2.158], mid: [0.684, 2.153], fastback: [0.53, 2.418] }; // the pane is as large as a licence plate, a third of the rear, a long name gets four tenths; how far its light reaches; how far the tubes stand before it; the middle of the recess, and the end of the car
const plan = (x) => -(0.16 * x * x + 0.2 * x ** 4); // the plan of all three rears, within a centimetre
const FINE = 1400; // pixels for a metre: a few times what is seen from the seat, and blurred there by mipmaps, not by a second drawing

const made = [];
function shapes(W) {
  const bent = (g, z) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + plan(p.getX(i)) + z); g.computeVertexNormals(); return g; };
  const s = new THREE.Shape(), a = W / 2, b = H / 2, r = 0.014; s.moveTo(-a + r, -b); for (const [x, y, cx, cy] of [[a, -b, 1, 0], [a, b, 0, 1], [-a, b, -1, 0], [-a, -b, 0, -1]]) { const n = 24; if (cx) for (let i = 1; i < n; i++) s.lineTo(cx * (-a + r + ((2 * a - 2 * r) * i) / n), y); s.lineTo(cx ? x - cx * r : x, cx ? y : y - cy * r); s.quadraticCurveTo(x, y, cx ? x : x - Math.sign(x) * r, cx ? y - Math.sign(y) * r : y); }
  const body = bent(new THREE.ExtrudeGeometry(s, { depth: 0.007, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2, curveSegments: 5 }), -0.009), front = bent(new THREE.PlaneGeometry(W + 2 * HALO, H + 2 * HALO, 24, 1), 0.001);
  return { body, front };
}
const GLOW = {
  vert: `varying vec2 vAt; void main(){ vAt=position.xy; place(position,normal); }`,
  frag: `varying vec2 vAt; uniform sampler2D tTubes; uniform vec3 uTint; uniform float uPower,uFull; uniform vec2 uSize;
  float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  void main(){
    vec2 S=uSize; vec3 d=cameraPosition-vB; float dist=length(d); vec3 v=d/dist, n=normalize(vN); if(!gl_FrontFacing) discard;
    float e=box(vAt,S*.5-.0015,.0135), aa=fwidth(e)+1e-4, pane=smoothstep(aa,-aa,e);
    vec2 uv=vAt/S+.5, lean=v.xy/max(v.z,.25)*${DEEP.toFixed(3)}/S; vec3 hot=mix(uTint,vec3(1.),.62), tint=uTint;
    vec3 near=texture2D(tTubes,uv-lean).rgb, far=texture2D(tTubes,uv).rgb; float under=texture2D(tTubes,uv+vec2(.004,-.028)-lean*.2,1.).g; // the tubes nearer to us than the pane, their glow on it, and their shadow in that glow
    vec3 c=vec3(0.); if(pane>0.){ vec2 q=abs(vAt)-(S*.5-vec2(.012,.011)); float pin=smoothstep(.0042+aa,.0042-aa,length(q)), rim=smoothstep(.0014+aa,.0014-aa,abs(e+.0018));
      c=shade(vP,n,v,vec3(.004,.004,.005)+pin*.09,mix(.5,.34,pin),pin*.7,1.); c+=tint*(far.b*far.b*.24+far.b*.03)*(1.-.62*under*(1.-near.g))*uPower; c+=(rim*.05+pin*.14)*tint*uPower*(.4+far.b);
      c=mix(c,(tint*(1.5+near.g*.4)+hot*near.r*1.9)*uPower+vec3(.018)*(1.-uPower)*near.g,clamp(near.g*1.15,0.,1.)); }
    float spill=exp(-max(e,0.)*42.)*(1.-smoothstep(.02,HALO,e)); // what falls on the paint beside it
    gl_FragColor=vec4(air(c,dist)*pane+tint*spill*.16*uFull*uPower*exp(-dist*.0062)*(1.-pane),pane); }`.replace("HALO", HALO.toFixed(2)),
};

export function createBadge(kind, rig, bend) {
  const canvas = document.createElement("canvas"), TH = Math.round(H * FINE); canvas.width = canvas.height = TH; const g = canvas.getContext("2d"), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.NoColorSpace; map.anisotropy = 16;
  const uniforms = { tTubes: { value: map }, uTint: { value: new THREE.Color() }, uPower: { value: 0 }, uFull: { value: 0.5 }, uSize: { value: new THREE.Vector2(WIDE[0], H) } }, shell = bend(new THREE.MeshPhysicalMaterial({ color: 0x060608, roughness: 0.35, metalness: 0, specularIntensity: 0.6 }));
  const lit = surface(rig, { ...GLOW, uniforms, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const group = new THREE.Group(), shapeOf = (i) => (made[i] ??= shapes(WIDE[i])), face = new THREE.Mesh(shapeOf(0).front, lit), back = new THREE.Mesh(shapeOf(0).body, shell), [y, z] = AT[kind]; face.renderOrder = 2; group.add(back, face); group.position.set(0, y, z + 0.008); group.rotation.x = -0.03; group.visible = false; let now = "";
  return {
    g: group, body: back, color: null, style: 0,
    /** style: see tubes.js. dark: a letter that has gone out, or -1. Drawn once, until something of it changes. */
    set(name, color, style = 0, dark = -1) {
      group.visible = true; this.color = color; const c = uniforms.uTint.value.set(color), top = Math.max(c.r, c.g, c.b), low = Math.min(c.r, c.g, c.b); c.setRGB(...[c.r, c.g, c.b].map((v) => Math.max(0.004, v - low * 0.72) / (top - low * 0.72))); /* a gas has a purer colour than paint */
      const key = `${name}/${style}/${dark}`; if (key === now) return; now = key; this.style = style; const whole = spell(name, style), i = whole !== null && setName(name, style, WIDE[0] * FINE, TH).text === whole ? 0 : 1, w = Math.round(WIDE[i] * FINE); if (canvas.width !== w) { canvas.width = w; map.dispose(); } face.geometry = shapeOf(i).front; back.geometry = shapeOf(i).body; uniforms.uSize.value.x = WIDE[i]; drawTubes(g, name, style, w, TH, dark); map.needsUpdate = true;
    },
    light(v) { uniforms.uPower.value = v; }, off() { group.visible = false; this.color = null; this.light(0); },
  };
}

/** What a tube does when it is switched on: two short tries, then it holds. t: seconds since. */
export const strike = (t) => (t < 0 ? 0 : t > 0.95 ? 1 : t < 0.05 ? 0.9 : t < 0.17 ? 0.04 : t < 0.24 ? 0.75 : t < 0.46 ? 0.06 + 0.06 * Math.sin(t * 90) : t < 0.52 ? 0.95 : t < 0.58 ? 0.35 : 0.72 + 0.28 * ((t - 0.58) / 0.37));
