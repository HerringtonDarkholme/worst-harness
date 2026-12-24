// The effort knob of the amplifier: a skirt and a bar of black plastic, reckoned as a body (a distance field, on a quad of 140 points). The photograph lies on it as it was taken, with its wear and its white line, and turns with it.
// What the turn changes is the light: each place gets the light of where it is now, divided by the light it had in the photograph. So shine and shadow stay with the lamps while the knob goes round.
// Measures: radius of the skirt = 1, z towards the viewer. The camera looks from above, by TILT.
import * as THREE from "three";
import { ROOM } from "../light.js";
const TILT = 0.27, REACH = 1.95, SKIRT = 0.20, MIDDLE = 0.545, HIGH = 261 / 107, WIDE = 220 / 107; // MIDDLE: where the axis is in the photograph; HIGH, WIDE: its size in radii
const BODY = `varying vec2 p; ${ROOM} uniform float u,up,turn,lit,ratio; uniform sampler2D map; uniform vec3 at; uniform vec2 look; uniform vec4 lampAt[3]; uniform vec3 lampOn[3];
  vec2 spin(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(v.x*c-v.y*s,v.x*s+v.y*c); }
  float body(vec3 b){ vec2 d=vec2(length(b.xy)-.95,abs(b.z-.07)-.11); float skirt=min(max(d.x,d.y),0.)+length(max(d,0.))-.03; float t=clamp((b.y+1.)/2.28,0.,1.),w=mix(.36,.085,pow(t,.80))-max(b.z-.2,0.)*mix(.30,.06,t),top=mix(.50,.42,t); float q=mix(.17,.06,smoothstep(.0,.55,t)); vec2 g=vec2(abs(b.x)-w,abs(b.y-.13)-1.13)+q; vec2 e=vec2(length(max(g,0.))+min(max(g.x,g.y),0.)-q,abs(b.z-top*.5)-top*.5)+.05; float bar=length(max(e,0.))+min(max(e.x,e.y),0.)-.05; return min(skirt,bar); }
  vec3 normal(vec3 b){ vec2 e=vec2(.012,-.012); return normalize(e.xyy*body(b+e.xyy)+e.yyx*body(b+e.yyx)+e.yxy*body(b+e.yxy)+e.xxx*body(b+e.xxx)); }
  float cast_(vec3 b,vec3 l){ float s=1.,t=.03; for(int i=0;i<16;i++){ float d=body(b+l*t); s=min(s,.5+1.15*d/(t+.05)); t+=clamp(d*.7,.035,.14); if(s<.0||t>1.4) break; } s=clamp(s,0.,1.); return s*s*(3.-2.*s); } // the wide lamp: a soft edge, and light that also comes in from beside
  float open(vec3 b,vec3 l){ float s=1.,t=.06; for(int i=0;i<9;i++){ float d=body(b+l*t); s=min(s,3.4*d/t); t+=clamp(d,.05,.22); } return clamp(s,0.,1.); } // how much of the lamp is seen from here
  const vec3 KEY=vec3(.27,.76,.59),HALL=vec3(-.34,.42,.84); // KEY: the lamp of the photograph, which is taken out again. HALL: the light of the room on this side (light.js)
  float light(vec3 b,vec3 n,vec3 l){ return .46+.20*n.z+.78*max(dot(n,l),0.)*mix(.25,1.,open(b+n*.03,l)); }
  vec4 ray(vec2 p){ vec2 s=vec2(p.x-at.x,at.y-p.y)/at.z; float ct=cos(${TILT}),st=sin(${TILT}); vec3 d=normalize(vec3(-look.x*.16,-st-look.y*.10,-ct)),o=vec3(s.x,s.y,${SKIRT.toFixed(2)}); o-=d*(.60/-d.z); vec3 D=vec3(spin(d.xy,turn),d.z),O=vec3(spin(o.xy,turn),o.z); // the place on the face of the skirt that lies here in the photograph; turn: clockwise
    float t=0.,close=1e3,pw=.5/(at.z*ratio); bool hit=false; for(int i=0;i<30;i++){ vec3 b=O+D*t; float g=body(b); if(g<.004){ hit=true; break; } if(b.z>-.02) close=min(close,g); t+=g*.86; if(b.z<-.03) break; }
    vec3 key=vec3(spin(HALL.xy,turn),HALL.z);
    if(!hit){ vec3 b=O+D*(-O.z/D.z); float dark=(1.-cast_(b+vec3(0.,0.,.01),normalize(vec3(spin(vec2(-.40,.52),turn),.76))))*.50*(1.-smoothstep(1.25,1.80,length(b.xy))),rim=clamp(1.-close/pw,0.,1.); return vec4(vec3(.040,.035,.031)*rim,rim+(1.-rim)*dark); } // on the panel: the shadow of the bar goes round too
    vec3 b=O+D*t,n=normal(b),eye=vec3(0.,st,ct); vec2 k=vec2(b.x/${WIDE.toFixed(4)}+.5,${MIDDLE}-(b.y-(b.z-${SKIRT.toFixed(2)})*st/ct)/${HIGH.toFixed(4)}); vec4 c=textureLod(map,vec2(k.x,1.-k.y),0.); { float top=max(c.r,c.g); c.rgb=mix(c.rgb,vec3(.060,.054,.050)*c.a,smoothstep(.88,.97,c.g/max(c.r,.001))*smoothstep(1.08,1.25,c.g/max(c.b,.001))*(1.-smoothstep(.40,.60,top))); } /* a green rim is left from the cutting out */ vec3 skin=mix(vec3(.060,.054,.050),c.rgb/max(c.a,.2),smoothstep(.02,.22,dot(n,eye))*smoothstep(.2,.7,c.a)); // what the photograph did not see is plain plastic
    vec3 view=-D; vec3 col=skin*roomOver(p/u,0.,vec3(0.,0.,1.))*1.35*clamp(light(b,n,key)/light(b,n,KEY),.35,2.2); float wear=.6+.8*dot(skin,vec3(.6)); col+=vec3(1.,.86,.68)*(pow(max(dot(n,normalize(key+view)),0.),38.)*.34*up-pow(max(dot(n,normalize(KEY+eye)),0.),38.)*.10)*wear;
    for(int i=0;i<3;i++){ vec3 l=normalize(vec3((lampAt[i].x-at.x/u)*.5,at.y/u-lampAt[i].y,260.)); l=vec3(spin(l.xy,turn),l.z); col+=lampOn[i]*pow(max(dot(n,normalize(l+view)),0.),30.)*.13; }
    col+=skin*lit*.35+vec3(1.,.85,.65)*lit*pow(1.-max(dot(n,view),0.),3.)*.22; return vec4(max(col,0.),1.); }
  void main(){ vec4 c=vec4(0.); for(int i=0;i<4;i++) c+=ray(p+(vec2(i==0||i==3?-.125:.125,0.)+vec2(i<2?-.25:.25,i==0||i==2?-.375:.125)+vec2(0.,.125))/ratio); gl_FragColor=c*.25; }`;

export function create(kit) {
  const quad = kit.shader(5.3, { map: { value: kit.maps.knob }, turn: { value: 0 }, lit: { value: 0 }, ratio: { value: 1 }, ...kit.room.u, at: { value: new THREE.Vector3() }, look: { value: new THREE.Vector2() }, lampAt: kit.air.u.lampAt, lampOn: kit.air.u.lampOn }, BODY), U = quad.u, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)); let at = null, v = 0, to = [0, 0], moving = false;
  return {
    quads: [quad], /** Where it is, in radians: 0 = up, clockwise. */ get turn() { return at ?? 0; }, get moving() { return moving; },
    lay(L) { const [x, y] = L.knobAt, r = 34.05 * L.u; U.at.value.set(x, y, r); U.ratio.value = kit.renderer.getPixelRatio(); quad.at([x - r * REACH, y - r * REACH, x + r * REACH, y + r * REACH]); },
    /** The hand is near: one sees a little more of the side it is on. */
    pointer(kind, x, y) { const c = U.at.value, f = (v) => Math.max(-1, Math.min(1, v / (c.z * 4))); to = kind === "leave" ? [0, 0] : [f(x - c.x), f(c.y - y)]; return false; },
    /** s: { turn, over, notches: how many values it has, span: angle from the first to the last }. It rests in its notches: between two of them it hangs back, then it falls into the next one and swings a little. */
    update(dt, { turn = 0, over = false, notches = 0, span = 0 } = {}) {
      let want = turn; if (notches > 1 && span) { const s = span / (notches - 1), k = (turn + span / 2) / s, f = k - Math.round(k); want = (Math.round(k) + f - Math.sin(f * Math.PI * 2) * 0.115) * s - span / 2; }
      if (at === null || kit.still) { at = want; v = 0; } else for (let t = Math.min(dt, 0.1); t > 1e-5; t -= 1 / 240) { const s = Math.min(t, 1 / 240); v += ((want - at) * 900 - v * 36) * s; at += v * s; }
      U.turn.value = at; U.lit.value = damp(U.lit.value, over ? 1 : 0, 12, dt); for (const [i, n] of ["x", "y"].entries()) U.look.value[n] = damp(U.look.value[n], kit.still ? 0 : to[i], 6, dt);
      return (moving = Math.abs(want - at) + Math.abs(v) > 0.002 || Math.abs(U.look.value.x - to[0]) + Math.abs(U.look.value.y - to[1]) > 0.01);
    },
    dispose() {},
  };
}
