// What our headlamps draw on the wet road while a tool runs, as matrix lamps can: one drawing per kind of call, kept by call id.
// The road's shader draws them (CASTS below), so they lie in the asphalt and catch on its grain, its paint and its water.
// A cast lives as long as its call. It then closes well, or it breaks. Even the shortest call gets one whole drawing.
import * as THREE from "three";
import { LABEL } from "../../engine/fonts.js";
import { canvasTexture } from "./textures.js";

const SLOTS = 8, BIG = 4;
const KIND = { read: 0, run: 1, edit: 2, web: 3, tool: 4, agent: 4, skill: 5, denied: 6, line: 7 }, LEAST = { read: 1.1, run: 1, edit: 1.2, web: 1.2, tool: 1.1, agent: 1.1, skill: 2.1, denied: 1.5, line: 0 };
// Half width and length on the road, in metres. Seen from the driver's seat a metre of road ahead is a tenth of a metre across.
const SIZE = { read: [2.1, 13], run: [1.9, 30], edit: [1.8, 17], web: [3.8, 38], tool: [1.9, 15], agent: [1.9, 15], skill: [2.9, 9], denied: [2.4, 9], line: [0.5, 30] };
const TINT = { read: [1, 0.86, 0.66], run: [1, 0.55, 0.17], edit: [0.7, 0.8, 0.5], web: [0.72, 0.88, 1], tool: [1, 0.5, 0.2], agent: [1, 0.5, 0.2], skill: [1, 0.62, 0.22], denied: [1, 0.2, 0.1], line: [1, 0.8, 0.5] };

export const CASTS = /* glsl */ `
uniform vec4 uCastA[${SLOTS}],uCastB[${SLOTS}],uCastC[${SLOTS}]; uniform sampler2D tCast; uniform float uAura; // A: centre, near edge, half width, length; B: kind, age, seconds since its end, strength; C: seed, output so far, broken, turns
float soft(float x,float w,float e){ return smoothstep(w+e,w-e,abs(x)); }
vec3 casts(vec2 q,vec2 px){ vec3 sum=vec3(0.);
  for(int i=0;i<${SLOTS};i++){ vec4 a=uCastA[i],b=uCastB[i],c=uCastC[i]; if(b.w<=0.) continue; vec2 p=vec2((q.x-a.x)/a.z,(q.y-a.y)/a.w),e=px/a.zw+vec2(.02,.008); if(abs(p.x)>1.6||p.y<-.3||p.y>1.35) continue;
    float t=b.y,o=max(b.z,0.),ended=step(.0001,b.z),k=0.,gone=smoothstep(.8,.12,o); vec3 col=vec3(1.,.86,.66);
    if(c.z>.5&&ended>.5){ vec2 g=p*vec2(3.2,4.6)+c.x,id=floor(g+vec2(.35*noise(g*1.7),.35*noise(g*1.7+9.))),h=vec2(hash(id),hash(id+7.))-.5; p-=h*o*vec2(1.7,.8); p.x+=(p.y-.5)*h.y*o*2.2; gone=step(o*1.05,hash(id+3.)+.22)*smoothstep(.95,.5,o)*1.7; }
    if(b.x<.5){ // read: a bar of light runs up the road and leaves lines of writing behind it
      float n=floor(t/1.5),s=fract(t/1.5)*1.4-.12,y=p.y*8.,r=floor(y),len=.42+.56*hash(vec2(r,n+c.x)),word=step(.17,hash(vec2(floor((p.x+1.)*8.+hash(vec2(r,c.x))*5.),r+c.x))); if(ended>.5) s=1.3;
      float line=soft(fract(y)-.5,.19,e.y*8.)*soft(p.x+1.-len,len,e.x)*word*step(0.,p.y)*step(p.y,1.); k=line*mix(smoothstep(0.,.05,s-p.y)*exp(-max(s-p.y,0.)*1.7),1.,ended)*.8+(1.-ended)*(exp(-sq((p.y-s)/(.022+e.y)))*1.5+exp(-sq((p.y-s)/.12))*.22)*soft(p.x,1.02,.06); }
    else if(b.x<1.5){ // run: chevrons race up the road, faster while output comes, and leave as one
      float y=p.y+abs(p.x)*.20,h=y*5.-t*(1.7+c.y*2.4),v=soft(fract(h)-.5,.15,e.y*5.+.03)*(.55+.45*hash(vec2(floor(h),c.x))); k=v*soft(p.x,.9,e.x*2.+.03)*smoothstep(0.,.10,p.y)*smoothstep(1.1,.35,p.y)*(1.-ended)*(.8+c.y*.7); k+=ended*(exp(-sq((y-.05-o*2.)/(.05+e.y)))*2.4+exp(-max(o*2.-y,0.)*5.)*step(y,o*2.)*.5)*soft(p.x,.9,e.x*2.+.03)*step(-.02,p.y); col=mix(vec3(1.,.50,.13),vec3(1.,.80,.52),clamp(v*.35+ended*.5,0.,1.)); }
    else if(b.x<2.5){ // edit: the old line is burnt off in red, the new one laid in green, like a lane painted again
      float s=ended>.5?1.3:fract(t/1.7)*1.45-.12,u=s-.16,full=smoothstep(1.32,1.2,s)+ended,in_=soft(p.y-.5,.5,e.y+.01),old=soft(p.x+.50,.17,e.x)*step(s,p.y)*(.55+.45*step(.35,fract(p.y*9.+p.x*1.5))),new_=soft(p.x-.50,.17,e.x)*step(p.y,u)*full;
      col=vec3(1.,.13,.06)*old*.95*(1.-ended)+vec3(.22,1.,.36)*new_*(.62+ended*.8); col*=in_; float hot=exp(-sq((p.y-s)/(.02+e.y)))*soft(p.x+.50,.22,e.x*2.)+exp(-sq((p.y-u)/(.02+e.y)))*soft(p.x-.50,.22,e.x*2.); col+=vec3(1.,.88,.66)*hot*2.4*(1.-ended)*step(0.,p.y); k=1.; }
    else if(b.x<3.5){ // web: rings go out over the road, and the answer comes back as one
      vec2 m=vec2(q.x-a.x,(q.y-a.y)*.30); float r=length(m),er=(px.x*abs(m.x)+px.y*.30*abs(m.y))/max(r,.1),w=r/1.55-t*1.25; k=soft(fract(w)-.5,.075,er/1.55+.03)*exp(-r*.20)*step(r,t*3.2)*(1.-ended); float back=(1.-o/.55)*7.; k+=ended*exp(-sq((r-back)/(.20+er)))*2.*step(0.,back); k*=smoothstep(9.,5.,r); col=vec3(.70,.88,1.); }
    else if(b.x<4.5){ // any other tool: the light of the dash runs out along the road, cell by cell
      vec2 g=vec2((p.x+1.)*3.,p.y*8.),id=floor(g),f=fract(g)-.5; float s=fract(t/1.25)*1.5-.1; if(ended>.5) s=o*2.2; float mid=(id.y+.5)/8.,on=smoothstep(-.02,.06,s-mid)*exp(-max(s-mid,0.)*4.); k=soft(abs(f.x)+abs(f.y),.34,e.x*3.+e.y*4.)*(on*(.5+.5*hash(id+c.x))*1.5+.10)*soft(p.x,1.,.01)*step(0.,p.y)*step(p.y,1.); k+=soft(abs(p.x)-1.14,.035,e.x)*(exp(-sq((p.y-s)/.16))*1.3+.12)*soft(p.y-.5,.5,.03); col=vec3(1.,.47,.17); }
    else if(b.x<5.5){ // a skill: its name, thrown on the road between two runway lights
      vec2 uv=vec2(p.x*.5+.5,p.y); float in_=step(abs(p.x),1.)*step(abs(p.y-.5),.5),lod=log2(max(e.x*512.,e.y*160.)+.01),w=in_*textureLod(tCast,uv,max(lod-1.,0.)).r,s=t*1.5-.1; k=w*smoothstep(0.,.10,s-uv.x)*(1.15+1.6*exp(-sq((s-uv.x)/.10))+.5*exp(-sq((fract(t*.55)*1.6-.3-uv.x)/.06))); float rail=soft(abs(p.x)-1.16,.03,e.x),run=fract(p.y*1.7-t*2.2); k+=rail*(.25+1.3*pow(run,5.))*soft(p.y-.45,.75,.05)*smoothstep(0.,.3,t); col=mix(vec3(1.,.60,.20),vec3(1.,.86,.62),clamp(w,0.,1.)); }
    else if(b.x<6.5){ // denied: a barrier, painted across the lane
      float in_=soft(p.y-.5,.17,e.y)*soft(p.x,1.,e.x),s=step(.5,fract(p.x*2.2+p.y*1.1)),beat=mix(1.,.35+.65*step(.5,fract(t*2.)),step(t,1.4)); col=mix(vec3(1.,.90,.78),vec3(1.,.10,.04),s); k=in_*beat*1.15+soft(abs(p.y-.5)-.24,.012,e.y)*soft(p.x,1.,e.x)*.5; }
    else { // the conversation, folded into one line of light that runs ahead of us
      k=exp(-sq(p.x*5.))*(.45+1.4*pow(fract(p.y*2.-t*1.6),6.))*smoothstep(-.1,.1,p.y)*smoothstep(1.2,.8,p.y)+exp(-sq(p.x*1.3))*.10*smoothstep(-.1,.2,p.y); col=vec3(1.,.80,.52); }
    vec3 pool=(b.x>.5&&b.x<1.5?vec3(1.,.5,.15):b.x>1.5&&b.x<2.5?vec3(.7,.6,.4):b.x>2.5&&b.x<3.5?vec3(.5,.7,1.):vec3(1.,.68,.40))*exp(-sq(p.x*1.05))*smoothstep(-.12,.12,p.y)*smoothstep(1.05,.35,p.y)*(b.x>5.5?0.:.085);
    sum+=(col*max(k,0.)+pool)*gone*b.w*smoothstep(0.,.16,t)*(c.z>.5&&ended>.5?vec3(1.2,.22,.12):vec3(1.)); }
  if(uAura>.01){ float d=abs(q.x-uCar)-1.62; sum+=vec3(1.,.52,.18)*uAura*(exp(-sq(d/.075))*.75+exp(-sq(d/.5))*.10)*smoothstep(6.,9.,q.y)*exp(-max(q.y-9.,0.)*.13)*(.85+.15*sin(uTime*1.7-q.y*.35)); }
  return sum; }`;

// They belong to the shared light rig, so that the road's shader has them from the start.
export const castUniforms = () => {
  const map = canvasTexture(1024, 160, () => {}, false), vec = () => ({ value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) }); map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 8;
  return { uCastA: vec(), uCastB: vec(), uCastC: vec(), tCast: { value: map }, uAura: { value: 0 } };
};

export function createCasts({ rig, traffic }) {
  const letter = (name) => rig.tCast.value.redraw((g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.letterSpacing = "10px"; let size = 150; do { g.font = `600 ${size}px ${LABEL}`; size -= 5; } while (g.measureText(name).width > w - 40 && size > 40); g.fillText(name, w / 2, h * 0.55); });
  const slots = Array(SLOTS).fill(null), dark = new THREE.Color(0, 0, 0); let lastX = 0, aura = 0;

  // A place in front of the lamps, where no other car is in the light, and not where the last one was.
  const place = (kind) => { const me = traffic.me, spots = kind === "skill" || kind === "denied" || kind === "line" ? [0.25] : kind === "web" ? [0.4, 1.6, -0.8] : [0.2, 1.5, 2.9, -1.7, 3.8, -2.8]; const free = spots.filter((x) => !traffic.near(me.x + x, -9, -17)), list = (free.length ? free : spots).filter((x) => x !== lastX || spots.length === 1); return (lastX = list[Math.floor(Math.random() * list.length)]); };
  const take = () => { let i = slots.indexOf(null); if (i < 0) i = slots.findIndex((c) => c.over); if (i < 0) i = slots.findIndex((c) => c.small); return i < 0 ? 0 : i; };
  return {
    // car: the subagent's car that casts it, small, around itself
    start(id, kind, { car = null, small = false, name } = {}) {
      const mine = slots.findIndex((c) => c && c.id === id && id !== undefined); if (mine >= 0) return; const little = small || !!car || slots.filter((c) => c && !c.over && !c.small).length >= BIG, [w, l] = SIZE[kind] ?? SIZE.tool, k = car ? 0.62 : little ? 0.6 : 0.88 + Math.random() * 0.26; if (kind === "skill") letter(name.toUpperCase());
      slots[take()] = { id, kind: KIND[kind] === undefined ? "tool" : kind, car, small: little, dx: car ? 0 : place(kind), near: (kind === "skill" ? 8.6 : 7.4) + (kind === "skill" || kind === "denied" ? 0 : Math.random() * 2.2), w: w * k, l: l * (car ? 0.55 : k), age: 0, end: -1, over: id === undefined, ok: true, least: LEAST[kind] ?? 1.1, seed: Math.floor(Math.random() * 90), push: 0, k: 0 };
    },
    end(id, ok = true) { const c = slots.find((x) => x && x.id === id && !x.over); if (c) { c.over = true; c.ok = ok; if (!ok) c.least = Math.min(c.least, 0.35); } return c ?? null; },
    push(id) { const c = slots.find((x) => x?.id === id); if (c) c.push = 1; },
    // Whatever still runs goes out, neither well nor badly.
    drop(keep = () => false) { for (const c of slots) if (c && c.end < 0.5 && !keep(c)) Object.assign(c, { over: true, least: 0, end: 0.5 }); },
    // skills: how many are in use; dim: 0..1, how much the words need the road to stay quiet
    update(dt, { skills = 0, dim = 0, power = 1 }) {
      const spill = rig.uSpill.value.copy(dark), me = traffic.me; aura += ((skills ? 1 : 0) - aura) * (1 - Math.exp(-1.4 * dt)); 
      slots.forEach((c, i) => {
        const B = rig.uCastB.value[i]; if (!c) { B.w = 0; return; } c.age += dt; c.push = Math.max(0, c.push - dt * 1.1); if (c.over && c.age >= c.least) c.end = Math.max(c.end, 0) + dt; if (c.end > 1 || (c.car && c.car.gone)) { slots[i] = null; B.w = 0; return; }
        const long = c.over ? 0 : Math.min(1, Math.max(0, (c.age - 5) / 4)), k = (c.kind === "line" ? 1 : 1 - long * 0.6 + c.push * 0.35) * (c.car ? 0.8 : c.small ? 0.7 : 1) * (1 - dim * 0.45) * power; c.k = k; // a long call settles down, and wakes a little with each line of output
        const x = c.car ? c.car.x : me.x + c.dx, near = c.car ? -c.car.z - c.l * 0.45 : c.near; rig.uCastA.value[i].set(x, near, c.w, c.l); B.set(KIND[c.kind], c.age, c.end, k); rig.uCastC.value[i].set(c.seed, c.push, c.ok ? 0 : 1, 0);
        if (!c.car) { const s = k * (c.small ? 0.4 : 1) * Math.min(1, c.age * 6) * (c.end > 0 ? Math.max(0, 1 - c.end * 1.5) : 0.75 + 0.25 * Math.sin(c.age * 5)), [r, g, b] = c.ok ? TINT[c.kind] : [1, 0.12, 0.05]; spill.r += r * s; spill.g += g * s; spill.b += b * s; }
      });
      rig.uAura.value = aura * (1 - dim * 0.4) * power; 
    },
  };
}
