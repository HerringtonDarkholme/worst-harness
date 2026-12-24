// The two foot switches, Allow and Deny. The box is the photograph; its metal cap goes down into the nut under the foot and comes back by its spring, the box gives a little on its rubber feet, and the lens throws its light on the lacquer round it.
//   Quiet at rest: without a request nothing here is lit and nothing moves.
import * as THREE from "three";
import { ROOM } from "../light.js";
const W = 180, H = 278, DEEP = 10, GIVE = 0.011, PAD = 8; // the photograph in its own pixels. DEEP: how far the cap goes down in them. GIVE: how far the near edge of the box goes down, as a share of its height
const SPOTS = [{ cap: [92.5, 117.3], lens: [93.5, 89.8], tone: [0.4, 1, 0.42] }, { cap: [92.5, 115.6], lens: [89.7, 88.5], tone: [1, 0.16, 0.08] }];
const BOX = `varying vec2 p; ${ROOM} uniform float u; uniform sampler2D map,form; uniform vec2 from,cap,lens; uniform float size,down,on,up; uniform vec3 tone;
  vec4 at(vec2 P){ vec2 k=P/vec2(${W}.,${H}.); vec4 c=texture2D(map,vec2(k.x,1.-k.y)); return k.x<0.||k.y<0.||k.x>1.||k.y>1.?vec4(0.):c; } /* read first, then throw away: else the chip picks a wrong level of the picture at the edge */
  void main(){ vec2 P=(p-from)/size; float px=1./size; P.y-=down*${(GIVE * H).toFixed(2)}*clamp((P.y-60.)/200.,0.,1.1); vec4 c=at(P); float d=down*${DEEP.toFixed(1)};
    vec2 v=P-cap; float x=v.x/14.6,s=sqrt(max(0.,1.-x*x)),side=clamp((14.6-abs(v.x))/px+.5,0.,1.),low=17.2+10.8*s; // low: where the cap goes into the nut
    float was=side*clamp((v.y+11.6*s+.6)/px+.5,0.,1.)*step(v.y,8.); vec4 k=at(P-vec2(0.,d)),bare=at(P+vec2(38.+2.*sin(P.y*.7),2.)); if(d>.02){ c=mix(c,bare,smoothstep(18.5,16.2,abs(v.x))*step(-15.,v.y)*step(v.y,d+2.-11.*s)); // what the cap hid: the lacquer behind it
      float is=side*clamp((v.y-d+11.4*s)/px+.5,0.,1.)*clamp((low-v.y)/px+.5,0.,1.); k.rgb*=1.-.16*down; float sh=side*smoothstep(low-4.5,low-.5,v.y); k.rgb*=1.-.6*sh; c=mix(c,k,is); }
    { vec2 n=textureLod(form,vec2(P.x/180.,1.-P.y/278.),0.).rg*255./127.-128./127.; roomShare=P.y<62.?.12:.55; roomSwing=.3; c.rgb=roomLit(c.rgb*.70*(1.-.05*down),c.a,p/u,40.,vec3(n,sqrt(max(0.,1.-dot(n,n)))),.35); float v=dot(c.rgb,vec3(.3,.59,.11))/max(c.a,.02),top=.16+.07*(1.-exp(-max(v-.16,0.)/.07)); if(v>.16) c.rgb*=mix(1.,top/v,smoothstep(130.,185.,P.y)); }
    vec2 g=(P-lens)/vec2(7.2,5.6); float r=length(g),glass_=1.-smoothstep(1.-px/6.,1.,r); // the lens: dark glass, or lit from below
    vec3 lit=tone*(.42+.75*exp(-dot(g-vec2(0.,.25),g-vec2(0.,.25))*2.2))+vec3(1.,.95,.85)*exp(-dot(g-vec2(-.05,.2),g-vec2(-.05,.2))*9.)*.55; c.rgb=mix(c.rgb,lit*(.75+.25*r),glass_*min(1.,on*1.25)*c.a); c.rgb+=vec3(.9)*exp(-dot(g-vec2(-.35,-.45),g-vec2(-.35,-.45))*40.)*.16*c.a*glass_;
    float far=length((P-lens)*vec2(1.,1.25)); c.rgb+=tone*(c.rgb*3.2+.045*c.a)*(exp(-far*far/330.)*1.15+exp(-far/26.)*.42)*on*(1.-glass_); // its light on the lacquer, the nut and the cap
    float halo=exp(-far*far/170.)*.10*on; gl_FragColor=vec4(c.rgb+tone*halo,c.a); }`;

/** s: { press: { allow, deny }, lamp: { allow: 0..1, deny: 0..1 } } */
export function create(kit) {
  const { maps, still } = kit, feet = ["allow", "deny"].map((name, i) => ({ name, at: 0, v: 0, box: null, quad: kit.shader(5.4, { ...kit.room.u, form: { value: maps["form-pedal-a"] }, map: { value: maps[i ? "pedal-b" : "pedal-a"] }, from: { value: new THREE.Vector2() }, cap: { value: new THREE.Vector2(...SPOTS[i].cap) }, lens: { value: new THREE.Vector2(...SPOTS[i].lens) }, tone: { value: new THREE.Vector3(...SPOTS[i].tone) }, size: { value: 1 }, down: { value: 0 }, on: { value: 0 } }, BOX) }));
  let moving = false; const of = (name) => feet.find((f) => f.name === name);
  return {
    quads: feet.map((f) => f.quad), get moving() { return moving; }, /** How far the box has gone down where its word stands, in window pixels. */ shift: (name) => { const f = of(name); return f?.box ? f.at * GIVE * 0.75 * (f.box[3] - f.box[1]) : 0; }, /** How far a cap is down, 0 to 1. */ down: (name) => of(name)?.at ?? 0,
    lay(L) { for (const [i, f] of feet.entries()) { const r = (f.box = L.pedals[i]), k = (r[2] - r[0]) / W, m = PAD * k; f.quad.u.from.value.set(r[0], r[1]); f.quad.u.size.value = k; f.quad.at([r[0] - m, r[1] - m, r[2] + m, r[3] + m]); } },
    update(dt, { press = {}, lamp = {} } = {}) {
      moving = false; for (const f of feet) { const goal = press[f.name] ? 1 : 0; if (still) f.at = goal; else for (let t = Math.min(dt, 0.1); t > 1e-5; t -= 1 / 240) { const s = Math.min(t, 1 / 240); f.v += ((goal - f.at) * (goal ? 1300 : 700) - f.v * (goal ? 60 : 34)) * s; f.at += f.v * s; if (f.at > 1.02) { f.at = 1.02; f.v *= -0.15; } } f.quad.u.down.value = Math.max(0, f.at); f.quad.u.on.value = lamp[f.name] ?? 0; moving ||= Math.abs(f.at - goal) > 0.004 || Math.abs(f.v) > 0.05; } return moving;
    },
    dispose() {},
  };
}
