// What the living things share: a body that bends along the way it has swum, and skin with sharp eyes.
import * as THREE from "three";
import { wet } from "./water.js";

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), JOINTS = 12;
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The body lies along z in its own space, head at uBody.x, uBody.y long. uSpine are points in the water from head to tail.
export const SPINE = /* glsl */ `uniform vec3 uSpine[${JOINTS}]; uniform vec3 uBody; uniform vec3 uRoll; // leans over by x at the head to x + y at the tail; z only turns the tail
void bend(vec3 b,vec3 m,out vec3 q,out vec3 k){ float f=clamp((b.z-uBody.x)/uBody.y,0.,1.)*${JOINTS - 1}.,over=b.z-uBody.x-f/${JOINTS - 1}.*uBody.y; float rf=f/${JOINTS - 1}.,ra=uRoll.x+uRoll.y*rf+uRoll.z*rf*rf*rf*rf,rs=sin(ra),rc=cos(ra); b.xy=vec2(b.x*rc-b.y*rs,b.x*rs+b.y*rc); m.xy=vec2(m.x*rc-m.y*rs,m.x*rs+m.y*rc); int i=min(int(f),${JOINTS - 2}); f-=float(i); vec3 a=uSpine[max(i-1,0)],c=uSpine[i],d=uSpine[i+1],e=uSpine[min(i+2,${JOINTS - 1})]; if(i==0) a=c*2.-d; if(i==${JOINTS - 2}) e=d*2.-c;
  vec3 p=.5*(2.*c+(d-a)*f+(2.*a-5.*c+4.*d-e)*f*f+(3.*c-a-3.*d+e)*f*f*f),t=-normalize(.5*((d-a)+2.*(2.*a-5.*c+4.*d-e)*f+3.*(3.*c-a-3.*d+e)*f*f)); vec3 r=normalize(cross(t,vec3(0.,1.,0.))),u=cross(r,t); q=p+(r*b.x+u*b.y-t*over)*uBody.z; k=r*m.x+u*m.y-t*m.z; SIDE }`.replace("SIDE", "\n#ifdef HIDE\n  vR=r; vU=u; vM=m;\n#endif\n");
// Fine skin is laid on in the body's own space and turned into the water with the body's frame.
export const HIDE = { vert: "\n#define HIDE\nvarying vec3 vR,vU,vM;\n", frag: "varying vec3 vR,vU,vM; vec3 hide(sampler2D t,vec3 p,vec3 n,float k,out float tone){ vec3 m=normalize(vM),b=m; tone=tri(t,p,m,k); m-=b; return normalize(n+vR*m.x+vU*m.y-cross(vU,vR)*m.z); }" };
export const spineUniforms = (head, length, scale) => ({ uSpine: { value: Array.from({ length: JOINTS }, () => V()) }, uBody: { value: V(head, length, scale) }, uRoll: { value: V() } });
export const BENT = "vec3 qq,kk; bend(p,n,qq,kk); q=vec4(qq,1.); R=mat3(1.); s=vec3(1.); n=kk;";

/** Eyes are drawn by formula, so they stay sharp. uEye: place and radius, uIris colour, uPupil: size, look x, look y */
export const EYE = "uniform vec4 uEye; uniform vec3 uIris,uPupil; uniform float uShine;";
export const DRAW_EYE = `vec3 eq=vec3(abs(vB.x),vB.yz)-uEye.xyz; if(length(eq)<uEye.w*1.05&&eq.x>-uEye.w*.35){ vec2 ey=eq.yz/uEye.w-uPupil.yz; float er=length(ey),fib=texture2D(tNoise,vec2(atan(ey.x,ey.y)*.16,er*.10)).a; alb=mix(uIris*(.45+1.1*fib),uIris*.16,smoothstep(.55,.95,er)); alb=mix(vec3(.003),alb,smoothstep(uPupil.x-.06,uPupil.x+.03,er)); gloss=180.; spec=.9*smoothstep(1.,.72,er); alb*=smoothstep(1.12,.92,er); occ=max(occ,.75); emi=uIris*uShine*(.25+.75*fib)*smoothstep(uPupil.x-.03,uPupil.x+.12,er)*smoothstep(1.05,.55,er)+uIris*uShine*.35*smoothstep(uPupil.x,0.,er); }`;
export const eye = (x, y, z, r, iris, pupil = 0.45) => ({ uEye: { value: new THREE.Vector4(x, y, z, r) }, uIris: { value: new THREE.Color(...iris) }, uPupil: { value: V(pupil, 0, 0) }, uShine: { value: 0 } });

// Skin of the small ones, colour per vertex. uShow 0 hides them in the haze.
export const flesh = ({ shape = "", bent = false, uniforms = {}, frag = "" }) => wet({ light: true, head: `attribute vec4 _skin; varying vec4 vSkin; varying vec3 vB; uniform float uBeat; ${bent ? SPINE : ""}`, shape: `vSkin=_skin; vB=p; ${shape}`, place: bent ? BENT : "", fhead: `varying vec4 vSkin; varying vec3 vB; uniform float uShow,uGlowK; uniform vec3 uGlowTint; ${EYE}`,
  frag: `alb=vSkin.rgb*vSkin.rgb*(.8+.4*texture2D(tNoise,vB.xy*.9+vB.z*.7).g); sky=.45+.55*n.y; sky=max(sky,.08); occ=vL.y; wrap=.35; gloss=38.; spec=.14; emi=uGlowTint*vSkin.a*uGlowK; ${frag} ${DRAW_EYE}`, post: "gl_FragColor.rgb=mix(haze(normalize(vP-cameraPosition)),gl_FragColor.rgb,uShow);", uniforms: { uShow: { value: 1 }, uGlowK: { value: 1 }, uGlowTint: { value: new THREE.Color(0.2, 0.7, 1) }, uBeat: { value: 0 }, ...uniforms } });

/** Swims along a drawn path at an even speed; fills a spine with the way behind the head. */
export class Rail {
  constructor(points, length, start = 0) { this.curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, "centripetal"); this.curve.arcLengthDivisions = 400; this.whole = this.curve.getLength(); this.length = length; this.start = start; }
  at(s, out) { return this.curve.getPointAt(Math.min(1, Math.max(0, s / this.whole)), out); }
  spine(s, out, sway) { for (let i = 0; i < JOINTS; i++) { const t = i / (JOINTS - 1), d = s - t * this.length; this.at(d, out[i]); if (d < 0) out[i].addScaledVector(this.curve.getTangentAt(0), d); sway?.(t, out[i]); } }
}
/** Swims after a goal with a limited turn; the body follows where the head has been. */
export class Swimmer {
  constructor(length) { this.length = length; this.gap = length / 44; this.head = V(); this.way = V(0, 0, -1); this.trail = []; this.left = 0; this.level = 1; this.floor = -1e3; } // level: how steep it may swim; floor: how low
  start(at, way) { this.head.copy(at); this.way.copy(way).normalize(); this.trail = Array.from({ length: 48 }, (_, i) => at.clone().addScaledVector(this.way, -i * this.gap)); this.left = 0; }
  step(dt, goal, speed, turn) {
    const to = goal.clone().sub(this.head).normalize(), a = this.way.angleTo(to); if (a > 1e-4) { const ax = this.way.clone().cross(to); if (ax.lengthSq() < 1e-8) ax.set(0, 1, 0); this.way.applyAxisAngle(ax.normalize(), Math.min(a, turn * dt)); } this.way.y = Math.min(this.level, Math.max(-this.level, this.way.y * 0.998)); this.way.normalize();
    this.head.addScaledVector(this.way, speed * dt); if (this.head.y < this.floor) this.head.y += (this.floor - this.head.y) * Math.min(1, dt * 2.5); this.left += speed * dt; while (this.left >= this.gap) { this.left -= this.gap; const p = this.trail.pop(); p.copy(this.head).addScaledVector(this.way, -this.left); this.trail.unshift(p); }
  }
  spine(out, sway) { for (let i = 0; i < JOINTS; i++) { const t = i / (JOINTS - 1), d = t * this.length, k = (d - this.left) / this.gap; if (k <= 0) out[i].copy(this.head).lerp(this.trail[0], this.left ? d / this.left : 0); else { const j = Math.min(46, Math.floor(k)); out[i].copy(this.trail[j]).lerp(this.trail[j + 1], k - j); } sway?.(t, out[i], i); } }
}
/** Shape of a packed model with its true size in the numbers, for shaders that bend it. */
export const shapeOf = (mesh) => { const g = mesh.geometry.clone(), a = g.attributes.position, p = new Float32Array(a.count * 3), v = V(); for (let i = 0; i < a.count; i++) v.fromBufferAttribute(a, i).applyMatrix4(mesh.matrixWorld).toArray(p, i * 3); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
