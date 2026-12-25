// The knobs of the televisions: the two of the portable set turn on by a notch with each click, the three buttons in the frame of the big set go in. Each covers the one in the photograph.
//   The light stays where it is, from above and the left: what turns is the body, so its shine wanders along the grip.
import * as THREE from "three";
import { ROOM } from "../light.js";
const NOTCH = 0.63, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const HEAD = `varying vec2 p; ${ROOM} uniform vec3 at; uniform float turn,lit,up,ratio,u; float h2(vec2 a){ return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453); } float nz(vec2 a){ vec2 i=floor(a),f=fract(a); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); } void over(inout vec4 c,vec3 k,float a){ c=vec4(k*a,a)+c*(1.-a); }`;
const KNOB = `${HEAD}
  void main(){ vec2 q=(p-at.xy)/at.z; float px=1./(at.z*ratio),r=length(q); vec4 o=vec4(0.,0.,0.,.42*(1.-smoothstep(.72,1.30,length((q-vec2(.05,.17))*vec2(1.,.97))))); vec3 lamp=max(roomOver(p/u,-20.,vec3(0.,0.,1.))*1.45,vec3(.54,.48,.42)); // its grip must be seen to turn, also in a small window
    float g=nz(q*9.)*.6+nz(q*23.)*.4; vec3 k=mix(vec3(.150,.122,.100),vec3(.032,.029,.026),smoothstep(-.75,.55,q.y+.35*q.x))*(.8+.4*g); k+=vec3(.20,.16,.13)*exp(-pow((r-.95)/.035,2.))*smoothstep(-.1,-.9,q.y); over(o,k*lamp*1.35,clamp((1.-r)/px+.5,0.,1.)); // its side
    vec2 f=q-vec2(.03,.085); float R=length(f); k=vec3(.074,.069,.061)*(.80+.35*g)*(1.-.25*f.y); k+=vec3(.34,.29,.24)*exp(-pow((R-.82)/.030,2.))*smoothstep(.25,-.8,f.y+.25*f.x)*(.5+.7*g);
    float c=cos(turn),s=sin(turn); vec2 b=vec2(f.x*c+f.y*s,-f.x*s+f.y*c); float along=clamp(b.y/.76,-1.,1.),w=mix(.125,.105,along*.5+.5),d=max(abs(b.x)-w,abs(b.y)-.76); // the grip, in its own directions
    vec2 l=normalize(vec2(-.36,-.93)),L=vec2(l.x*c+l.y*s,-l.x*s+l.y*c); float slope=clamp(b.x/w,-1.,1.),side=slope*L.x,end=smoothstep(.45,.80,abs(b.y))*sign(b.y)*L.y; k*=1.-.62*smoothstep(.26,.0,d)*smoothstep(.1,-.5,dot(f,l)*.6+side*.7); // it throws a shadow on the side away from the lamp
    vec3 grip=vec3(.215,.192,.165)*(.62+.60*max(side,-.6)+.35*max(end,-.5))+vec3(.62,.56,.48)*(exp(-pow((slope-L.x*.55)/.40,2.))*(.20+.42*smoothstep(.2,-.8,f.y))+.35*max(end,0.)*(1.-slope*slope)); grip*=.82+.3*g; float mark=clamp((.062-abs(b.x))/(px*1.6)+.5,0.,1.)*smoothstep(-.20,-.26,b.y)*smoothstep(-.70,-.64,b.y); grip=mix(grip,vec3(.80,.73,.58)*(.62+.35*smoothstep(.6,-.8,f.y)),mark*.92); // the worn line that shows where it stands
    k=mix(k,grip,clamp(-d/px+.5,0.,1.)); k+=vec3(.10,.085,.07)*lit*(.4+1.2*exp(-pow((R-.80)/.06,2.))); over(o,k*lamp*1.18,clamp((.84-R)/px+.5,0.,1.)); o.rgb*=.72+.28*up; gl_FragColor=o; }`;
const PUSH = `${HEAD}
  void main(){ vec2 q=(p-at.xy)/at.z; float px=1./(at.z*ratio),r=length(q),in_=turn; vec4 o=vec4(0.,0.,0.,.55*(1.-smoothstep(.80,1.28,length(q-vec2(.03,.16))))); float g=nz(q*7.+at.y)*.6+nz(q*19.)*.4; vec2 n=q/max(r,.01); float face=dot(n,vec2(-.36,-.93));
    vec3 k=vec3(.300,.262,.215)*(.42+.10*face+.95*exp(-pow((r-.86)/.07,2.))*smoothstep(-.5,.9,dot(n,vec2(-.2,-.98))))*(.85+.25*g); k*=roomOver(p/u,0.,vec3(0.,0.,1.))*2.15; over(o,k,clamp((1.-r)/px+.5,0.,1.)); over(o,vec3(.050,.040,.034),clamp((.745-r)/px+.5,0.,1.)); // the ring and the gap
    vec2 c=q-vec2(0.,.035*in_); float s=length(c),R=.635-.022*in_; vec2 m=c/max(s,.01); float lean=dot(m,vec2(-.36,-.93)); k=vec3(.470,.425,.350)*(1.-.36*in_)*(.86+.24*g-.14*c.y); k*=1.+(.32*lean)*smoothstep(R-.16,R,s); k+=vec3(.42,.38,.32)*exp(-pow((s-R+.055)/.05,2.))*smoothstep(.15,.85,dot(m,vec2(-.12,-.99)))*(1.-.75*in_)*(.8+.4*g); k*=1.-.72*in_*smoothstep(R*.35,-R,c.y+.12)*.8; k+=vec3(.11,.095,.075)*lit*(1.-in_); k*=roomOver(p/u,0.,vec3(0.,0.,1.))*2.15; // pressed, it lies in the shadow of its ring
    over(o,k,clamp((R-s)/px+.5,0.,1.)); o.rgb*=.72+.28*up; gl_FragColor=o; }`;

export function create(kit) {
  const { still } = kit, make = (code) => { const m = kit.shader(code === KNOB ? 5.16 : 7.35, { ...kit.room.u, ...(code === KNOB ? {} : { roomOwn: { value: 0.16 } }), at: { value: new THREE.Vector3() }, turn: { value: 0 }, lit: { value: 0 }, ratio: { value: 1 } }, code); return { m, to: 0, a: 0, v: 0, held: false }; };
  const knobs = { port1: make(KNOB), port2: make(KNOB) }, pushes = { up: make(PUSH), down: make(PUSH), last: make(PUSH) }, all = [...Object.values(knobs), ...Object.values(pushes)]; knobs.port1.a = knobs.port1.to = 0.03; knobs.port2.a = knobs.port2.to = 0.22; let moving = false;
  const put = (k, x, y, r) => { const U = k.m.u; U.at.value.set(x, y, r); U.ratio.value = kit.renderer.getPixelRatio(); k.m.at([x - r * 1.45, y - r * 1.35, x + r * 1.45, y + r * 1.6]); };
  return {
    /** Where the buttons are in the window, with room for the hand: up, down, last, port1, port2. The frame grows with the window and they wander with it, so take the places for a click from here. */ box(n) { const k = pushes[n] ?? knobs[n], { x, y, z } = k.m.u.at.value, r = z * (pushes[n] ? 1.7 : 1.35); return [x - r, y - r, x + r, y + r]; },
    quads: all.map((k) => k.m), get moving() { return moving; },
    lay(L) { const b = L.portable, w = b[2] - b[0], h = b[3] - b[1], u = L.u; put(knobs.port1, b[0] + w * 0.8524, b[1] + h * 0.3354, w * 0.0592); put(knobs.port2, b[0] + w * 0.8524, b[1] + h * 0.5235, w * 0.0592); [pushes.up, pushes.down, pushes.last].forEach((k, i) => put(k, L.frame[2] - 55.3 * u, L.frame[1] + (324.1 + ((L.frame[3] - L.frame[1]) / u - 758) * (400 / 680) + i * 51.1) * u, 9.4 * u)); },
    /** s: { over: the name of the thing under the hand, press: { port1, port2, up, down, last }, runs: does a command run in the background? } */
    update(dt, { over, press = {}, runs = true } = {}) {
      const d = Math.min(dt, 0.1); moving = false;
      for (const [set, turns] of [[knobs, true], [pushes, false]]) for (const [n, k] of Object.entries(set)) {
        const held = !!press[n], hot = over === n && (runs || !turns), U = k.m.u; if (turns) { if (!held && k.held && runs) k.to += NOTCH; } const goal = turns ? k.to + (held && runs ? 0.16 : 0) : held ? 1 : 0; k.held = held; // it gives a little under the hand, then falls into the next notch
        if (still) { k.a = goal; k.v = 0; U.lit.value = hot ? 1 : 0; } else { const [f, c] = turns ? [620, 31] : [2100, 74]; for (let t = d; t > 1e-5; t -= 1 / 240) { const s = Math.min(t, 1 / 240); k.v += ((goal - k.a) * f - k.v * c) * s; k.a += k.v * s; } U.lit.value = damp(U.lit.value, hot ? 1 : 0, 12, d); if (Math.abs(goal - k.a) + Math.abs(k.v) * 0.02 > 0.002) moving = true; }
        U.turn.value = turns ? k.a : Math.max(-0.05, Math.min(1.1, k.a));
      }
      return moving;
    },
    dispose() {},
  };
}
