// The small red display in the foot of the amplifier: a frame of black steel, screwed on, and behind dark red glass the digits. The glass lies a little deeper than the frame, so the frame throws its shadow on it.
//   The digits shine: they light the glass around them and the lower edge of the frame. What is printed on the glass (the names) shines with nothing, it only takes the light of the room.
import { ROOM } from "../light.js";
import { flat } from "../words.js";
export const SIDE = 13, EDGE = 5; // points: how wide the frame is left and right (its screws sit there), above and below
const FACE = `varying vec2 p; ${ROOM} uniform vec4 box; uniform float u,fine,lit; uniform sampler2D words;
  float h2(vec2 a){ return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453); } float nz(vec2 a){ vec2 i=floor(a),f=fract(a); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
  float slab(vec2 v,vec2 half_,float r){ vec2 e=abs(v)-half_+r; return length(max(e,0.))+min(max(e.x,e.y),0.)-r; }
  vec4 at(vec2 k){ return texture2D(words,vec2(k.x,1.-k.y)); } float hot(vec2 k){ vec4 c=at(clamp(k,0.,1.)); return max(c.r-1.35*c.g,0.); }
  void main(){ vec2 P=p/u,S=(box.zw-box.xy)/u,f=(p-box.xy)/u,m=f-S*.5; float px=1./(fine*u); vec2 in_=vec2(${SIDE}.,${EDGE}.); float out_=slab(m,S*.5-2.,3.),hole=slab(m,S*.5-2.-in_+2.,2.2); vec2 W=S-2.*in_,k=(f-in_)/W; // out_, hole: how far from the edge of the frame and of the opening
    vec4 o=vec4(0.,0.,0.,.62*exp(-max(out_-.2,0.)/1.6)*step(0.,out_+1.)); // the crack between frame and leather
    { float rough=nz(f*vec2(2.1,2.3))*.5+nz(f*5.3)*.5,worn=smoothstep(1.5,.1,abs(out_+.5)+(nz(f*.13+7.)*.75+nz(f*.9)*.25-.33)*3.4); // crinkled paint, bare steel where hands and cases rubbed it
      vec3 N=normalize(vec3(0.,0.,1.)+vec3(nz(f*2.7)-.5,nz(f*2.7+40.)-.5,0.)*.50); float bevel=smoothstep(-1.9,-.3,out_)-smoothstep(1.6,.2,hole); vec2 way=abs(m.x)/S.x*S.y>abs(m.y)?vec2(sign(m.x),0.):vec2(0.,sign(m.y)); N=normalize(N+vec3(way*bevel*1.05,0.));
      vec3 c=mix(vec3(.128,.118,.108)*(.72+.56*rough),vec3(.42,.38,.33)*(.8+.4*rough),worn*.85),raw=c; roomShare=.35; c=roomLit(c,1.,P,-8.,N,.35+.4*worn); c=mix(c,raw*vec3(.94,.80,.66)*(.62+.5*dot(N,vec3(-.34,-.62,.71))),.55); 
      for(int i=0;i<2;i++){ vec2 v=f-vec2(i==0?6.6:S.x-6.6,S.y*.5); float r=length(v),cap=clamp((3.1-r)/px+.5,0.,1.); vec2 n=v/3.1; float light=.55+.65*dot(n,vec2(-.45,-.75))+.25*nz(f*4.); c*=1.-.55*exp(-pow(max(r-3.,0.)/1.1,2.)); float a_=i==0?.5:1.9,slot=abs(dot(v,vec2(sin(a_),cos(a_)))); c=mix(c,mix(vec3(.30,.265,.225)*light,vec3(.018),clamp((.62-slot)/px*.7+.5,0.,1.)*step(r,2.7)),cap); } // its two screws
      float a=clamp(-out_/px+.5,0.,1.); o=vec4(mix(o.rgb*o.a,c,a),mix(o.a,1.,a)); }
    float open_=clamp(-hole/px+.5,0.,1.);
    if(open_>0.){ vec2 one=1./W; float glow=0.,wide=0.; for(int i=0;i<8;i++){ float a=float(i)*.7854+.3; vec2 e=vec2(cos(a),sin(a))*one; glow+=hot(k+e*1.5)*.6+hot(k+e*2.9)*.4; wide+=hot(k+e*6.)*.6+hot(k+e*10.)*.4; } glow/=8.; wide/=8.;
      vec4 w=at(k); vec3 red=vec3(max(w.r-1.35*w.g,0.)); vec3 c=vec3(.047,.0125,.0105)*(1.15-.35*k.y); // dark red glass
      c+=vec3(1.,.13,.045)*(glow*.60+wide*.34)*lit; c=c*(1.-w.a)+w.rgb*mix(vec3(1.),vec3(lit),step(.02,red.r)); c+=vec3(1.,.62,.40)*pow(red.r,3.)*.16*lit; // the middle of a bar is lighter than its edge
      float deep=max(smoothstep(4.2,0.,f.y-in_.y)*.62,smoothstep(3.,0.,f.x-in_.x)*.45); c*=1.-deep*(1.-w.a*.8); // the shadow of the frame
      vec2 v=vec2(k.x*W.x/W.y,k.y); float slant=v.x+v.y*.55,sheen=smoothstep(.10,.55,slant)*(1.-smoothstep(1.15,1.75,slant)); c+=vec3(.082,.066,.054)*sheen*(1.-.75*k.y)*roomOver(P,-8.,vec3(-.2,-.3,.93)).r*1.5; // the bright door of the hall lies in it, as on the small sets
      float dust=smoothstep(.83,.93,nz(f*1.7+3.))*nz(f*.21)+smoothstep(.10,.0,1.-k.y)*nz(f*vec2(.6,2.))*.8; c+=vec3(.060,.050,.042)*dust*(1.-w.a); float line=abs(dot(f-vec2(W.x*.63,20.),vec2(.38,.925))); c+=vec3(.045,.037,.032)*smoothstep(.8,.1,line)*smoothstep(26.,6.,abs(f.x-W.x*.66))*nz(f*.5); // dust in the corners, one scratch
      o.rgb=mix(o.rgb,c,open_); o.a=mix(o.a,1.,open_); } 
    { float low=smoothstep(2.8,.0,abs(hole-1.0))*step(0.,m.y); float near=0.; vec2 kk=clamp(vec2(k.x,.80),0.,1.); near=hot(kk)*.4+hot(kk+vec2(.02,0.))*.3+hot(kk-vec2(.02,0.))*.3; o.rgb+=vec3(.42,.045,.02)*low*near*lit*(1.-open_)*o.a; } gl_FragColor=o; }`;
export function createDisplay(kit, order = 5.6) {
  const text = flat(), q = kit.shader(order, { ...kit.room.u, words: { value: null }, fine: { value: 1 }, lit: { value: 1 } }, FACE); q.show(false); let r = null;
  return {
    quad: q, /** The opening, in points of the window. */ get open() { return r; },
    lay(L, box) { const k = L.u; q.at(box); q.u.fine.value = kit.renderer.getPixelRatio(); r = [box[0] + SIDE * k, box[1] + EDGE * k, box[2] - SIDE * k, box[3] - EDGE * k]; },
    /** fn(g, w, h) writes on the glass in points; red digits shine. */ write(key, fn) { if (!r) return; q.u.words.value = text.draw(key, r[2] - r[0], r[3] - r[1], kit.renderer.getPixelRatio() * 1.5, fn); }, set lit(v) { q.u.lit.value = v; }, show(on) { q.show(on); }, dispose() { text.dispose(); },
  };
}
