// The city on both sides: blocks with real window reveals and parallax rooms behind the glass, roof plant, shopfronts and signs.
// It is never the same twice: every 32 m are composed anew behind the car (engine/weave.js) from the recipes at the end of this file.
import * as THREE from "three";
import { LABEL } from "../../../engine/fonts.js";
import { weave } from "../../../engine/weave.js";
import { canvasTexture } from "../textures.js";
import { surface } from "./light.js";
import { halos } from "./roadside.js";

export const CITY_LOOP = 640, BASE = -1.2;
const LOOPED = `attribute vec4 aSeed; flat varying vec4 vS; flat varying vec3 vSize; varying vec3 vL; vec4 looped(vec3 pos,vec3 nor){ vSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vS=aSeed; vec4 w=instanceMatrix*vec4(pos,1.); vL=vec3(pos.xz*vSize.xz+instanceMatrix[3].xz,w.y-(${BASE.toFixed(1)})).xzy; w.z+=mod(aSeed.y+uScroll,${CITY_LOOP}.)-${CITY_LOOP - 60}.-aSeed.y; vO=pos; vN=normalize(mat3(instanceMatrix)*nor); vP=w.xyz; w.x+=uBend*w.z*w.z; vB=w.xyz; return w; }`;

const facade = () => ({
  vert: `${LOOPED} void main(){ vec4 w=looped(position,normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  frag: `flat varying vec4 vS; flat varying vec3 vSize; varying vec3 vL; uniform sampler2D tMap; uniform vec4 uRects[${SIGNS.length}]; // vS: seed + style*.9, base z, kind (0 facade, 1 plain, 2 beacon), back row + .4*how many are awake
  vec3 warmth(float k){ return k<.62?vec3(1.,.53,.22):k<.84?vec3(1.,.72,.44):vec3(.74,.87,1.); }
  // What shows through a pane at p (metres inside a w by h room) looking along r.
  vec3 room(vec2 p,vec3 r,float w,float h,vec2 id,float office){ float deep=mix(3.6,8.,office)*(.7+.6*hash(id+2.)); vec3 a=vec3((r.x>0.?w-p.x:-p.x)/r.x,(r.y>0.?h-p.y:-p.y)/r.y,deep/max(r.z,.02)); float k=min(min(a.x,a.y),a.z); vec3 q=vec3(p,0.)+r*k; float fall=1./(1.+.10*sq(q.z-deep*.45)+.25*sq(q.y-h)); vec3 wall=mix(vec3(.62,.56,.48),vec3(.42,.47,.50),hash(id+5.))*fall;
    float bulb=0.; { float zl=deep*(.25+.35*hash(id+6.)); vec2 b=p+r.xy*zl/max(r.z,.02)-vec2(w*(.25+.5*hash(id+8.)),mix(2.05,h-.25,office)); bulb=(.035/(dot(b,b)*vec2(1.,1.).x+.018))*step(.35,hash(id+11.)); } wall+=bulb*vec3(1.,.9,.75)*.55;
    if(k==a.y) return r.y>0.?wall*.9+1.5*smoothstep(.16,.12,abs(fract(q.x/mix(3.,1.8,office))-.5))*smoothstep(.36,.30,abs(fract(q.z/2.6)-.5)):wall*.30;
    if(k==a.z){ float stuff=step(q.y,.8+1.3*hash(vec2(floor(q.x*1.3),id.x+id.y*7.))); wall*=mix(1.,.30,stuff); wall*=1.-.55*step(abs(q.x-w*(.2+.6*hash(id+13.))),.42)*step(q.y,2.05); vec2 pic=abs(vec2(fract(q.x*.4)-.5,q.y-1.65)); wall*=1.-.5*step(pic.x,.14)*step(pic.y,.3); } return wall; }
  void main(){
    vec3 d=cameraPosition-vB; float dist=length(d); vec3 v=d/dist, n=normalize(vN); if(vS.z>1.5){ gl_FragColor=vec4(vec3(1.,.05,.02)*(.25+3.5*smoothstep(.55,.9,sin(uTime*1.9+vS.x))),1.); return; }
    float s=floor(vS.x), side=floor(vS.w+.01), awake=(vS.w-side)/.4, near=exp(-abs(vP.x-1.8)*.012), hush=mix(.34,1.,smoothstep(-24.,8.,vP.x)); bool fx=abs(n.x)>.5; vec2 q=vec2(fx?vL.z:vL.x,vL.y); vec3 rd=vec3(fx?-v.z:-v.x,-v.y,dot(v,n)); float kind=fract(vS.x)/.9;
    vec3 stone=mix(vec3(.115,.098,.082),vec3(.070,.074,.080),hash(vec2(s,4.)))*(.55+.8*hash(vec2(s,6.))); float grime=fbm(q*vec2(.9,.22)), streak=noise(vec2(q.x*2.7,q.y*.07)); stone*=.55+.55*grime+.25*streak;
    // street light washes up the lowest floors; the cloud base gives a faint fill above
    float facing=fx?step(n.x*vP.x,0.):.45; vec3 wash=SODIUM*(1.5*exp(-vL.y*.115)*facing*near*(.65+.35*cos((vP.z-uScroll)*.2094))+.11*exp(-vL.y*.03)*near)+vec3(.060,.046,.046); vec3 c=stone*(wash+blastLight(vP,n)*2.);
    if(vS.z<.5&&abs(n.y)<.5){
      float office=step(.42,kind), curtain=step(.80,kind), fh=mix(3.05,3.9,office*hash(vec2(s,7.))), bay=mix(mix(2.9,4.2,hash(vec2(s,8.))),mix(1.5,3.1,hash(vec2(s,8.))),office); vec2 op=mix(mix(vec2(.42,.46),vec2(.80,.50),step(.6,kind)),vec2(.95,.86),curtain), g=q/vec2(bay,fh), fw=fwidth(g); vec2 id=floor(g), f=(g-id); float lod=smoothstep(.22,.75,max(fw.x,fw.y));
      vec2 lo=vec2(.5-op.x*.5,mix(.27,.07,curtain)), hi=lo+op; vec2 aa=fw*.8+.001; float in_=smoothstep(lo.x-aa.x,lo.x+aa.x,f.x)*smoothstep(hi.x+aa.x,hi.x-aa.x,f.x)*smoothstep(lo.y-aa.y,lo.y+aa.y,f.y)*smoothstep(hi.y+aa.y,hi.y-aa.y,f.y);
      // structure: slab edges, piers, sills, joints
      float slab=smoothstep(.05,.03,abs(f.y-.02))*(1.-curtain), pier=step(.55,hash(vec2(s,9.)))*smoothstep(.10,.08,min(f.x,1.-f.x))*office; c*=1.+(.55*slab+.35*pier)*(1.-lod); float sill=smoothstep(.022,.010,abs(f.y-lo.y+.018))*step(lo.x-.02,f.x)*step(f.x,hi.x+.02); c*=1.+(sill*.9-smoothstep(.10,.0,lo.y-.03-f.y)*step(f.y,lo.y-.03)*step(lo.x,f.x)*step(f.x,hi.x)*.4)*(1.-lod);
      float balc=step(kind,.42)*step(.62,hash(vec2(s,10.)))*step(.5,hash(vec2(id.x,s))); 
      if(q.y>4.6&&in_>.001){
        float reveal=mix(.30,.10,curtain); vec2 p=f+rd.xy/max(rd.z,.08)*reveal/vec2(bay,fh); vec2 inside=step(lo,p)*step(p,hi); vec3 w;
        if(inside.x*inside.y<.5&&lod<.9) w=stone*wash*(p.y<lo.y?1.3:p.y>hi.y?.25:.6);
        else {
          float unit=office>.5?floor(id.x/4.):id.x, busy=hash(vec2(id.y+.5,s)), lit=office>.5?step(mix(.84,.38,step(.72,busy))+.24-.48*awake,hash(vec2(unit,id.y+s))):step(mix(.74,.60,step(0.,vP.x))+.24-.48*awake,hash(vec2(unit*1.3,id.y+s))); float k=hash(vec2(unit+4.,id.y*3.+s)), power=(office>.5?.34:.22)+.75*k*k*k; vec3 tone=office>.5?mix(vec3(1.,.74,.47),vec3(.80,.91,1.),step(.58,hash(vec2(s,12.)))):warmth(k); 
          vec2 pm=(p-(office>.5?vec2(0.):lo))*vec2(bay,fh); float rw=office>.5?bay*4.:bay*op.x+1.2; pm.x+=office>.5?(id.x-unit*4.)*bay:.6; vec3 far_=tone*power*.42*lit; vec3 det=far_;
          if(lod<.98){ det=lit>0.?tone*power*room(pm,normalize(rd*vec3(1.,1.,1.)),rw,fh,vec2(unit,id.y)+s,office):vec3(.004)+.012*hash(vec2(unit,id.y+s+3.));
            // curtains and blinds
            float cur=hash(vec2(id.x*2.,id.y+s+9.)), px=(p.x-lo.x)/op.x, py=(p.y-lo.y)/op.y; if(office<.5&&cur>.35){ float open=.08+.40*fract(cur*7.); float cloth=step(.5-open*step(cur,.8),abs(px-.5)); float fold=.55+.45*sin(px*bay*op.x*24.+3.*noise(vec2(px*9.,py*2.))); det=mix(det,tone*power*lit*(.08+.22*fold)*(.45+.55*py)+vec3(.006),max(cloth,step(.86,cur))); }
            if(office>.5&&cur>.5){ float drop=step(1.-.8*fract(cur*9.),py); float slat=mix(.35+.65*smoothstep(.3,.6,fract(py*fh*op.y/.09)),.7,smoothstep(.2,.6,fw.y*fh/.09)); det=mix(det,tone*power*lit*.17*slat+vec3(.004),drop); }
            float mull=mix(step(.5,hash(vec2(s,14.)))*smoothstep(.018,.010,abs(px-.5)),0.,curtain)+smoothstep(.016,.008,min(min(px,1.-px),min(py,1.-py))*.6)+(office<.5?smoothstep(.02,.012,abs(py-.72)):0.); det=mix(det,stone*wash*.5,clamp(mull,0.,1.)*(1.-smoothstep(.05,.2,fw.x))); }
          w=mix(det,far_,lod); float F=.05+.6*pow(1.-max(rd.z,0.),4.); w+=F*mix(vec3(.050,.032,.028),vec3(.012,.012,.016),clamp(reflect(-v,n).y*2.,0.,1.))*(1.+curtain); }
        c=mix(c,w*hush,in_); }
      if(balc>.5&&q.y>4.6&&lod<.9){ float b=step(f.y,.30)*step(.10,f.x)*step(f.x,.90), rail=smoothstep(.2,.5,fract(q.x*8.)); c=mix(c,stone*wash*1.5+vec3(.004),b*(1.-lod)*mix(1.,rail,step(.07,f.y)*(1.-step(.27,f.y)))*.85); }
      // shops at street level
      if(q.y<4.6&&side<.5&&fx&&facing>.5){ float b=q.x/6.4, i=floor(b), x=fract(b); float open=step(.34,hash(vec2(i,s))), hue=hash(vec2(i,s+2.)); vec3 tone=mix(vec3(1.,.74,.45),vec3(.92,.96,1.),step(.6,hue)); vec2 pane=vec2(fract(x*3.),q.y); float glass=step(.025,pane.x)*step(pane.x,.975)*step(.06,abs(q.y-2.55))*smoothstep(.04,.05,x)*smoothstep(.96,.95,x)*step(.7,q.y)*step(q.y,3.3); vec2 sp=vec2(x*6.4,q.y); vec3 rs=normalize(rd); vec3 in2=room(sp-vec2(0.,.2),rs,6.4,3.6,vec2(i,s),1.); { vec2 a=sp+rs.xy*2.2/max(rs.z,.05), b=sp+rs.xy*.7/max(rs.z,.05); float shelf=step(a.y,2.35)*step(.12,fract(a.y/.42)); vec3 goods=mix(vec3(.75,.55,.35),vec3(.35,.45,.55),hash(floor(a*vec2(7.,2.4))))*(.25+.9*hash(floor(a*vec2(9.,2.4))+3.)); in2=mix(in2,goods*mix(.12,.8,shelf),step(a.y,2.4)*step(.22,fract(a.x/2.1))*step(.35,hue)); vec2 man=vec2(fract(b.x/3.1+hash(vec2(i,3.)))*3.1-1.5,b.y); float body=step(abs(man.x),.20+.05*sin(man.y*4.))*step(man.y,1.45)+step(length(man-vec2(0.,1.62)),.12); in2*=1.-.85*min(body,1.)*step(.45,hash(vec2(floor(b.x/3.1),i))); float poster=step(abs(fract(x*3.)-.5),.3)*step(abs(q.y-1.9),.42)*step(.72,hash(vec2(floor(x*3.),i+s))); in2=mix(in2,mix(vec3(.5,.12,.07),vec3(.45,.42,.36),hash(vec2(i,floor(q.y*5.))))*.5,poster); } c=mix(c,open*tone*in2*(.22+.42*hue*hue)*mix(1.,.45,smoothstep(2.4,3.3,q.y))+vec3(.008),glass); float fascia=step(3.4,q.y)*step(q.y,4.2)*step(.03,x)*step(x,.97); vec3 box=hue<.3?vec3(.75,.10,.05):hue<.55?vec3(.85,.72,.55):hue<.8?vec3(.06,.32,.42):vec3(.60,.42,.08); vec4 rc=uRects[4+int(mod(i+s,6.))]; vec2 ft=vec2((x-.03)/.94,(q.y-3.4)/.8); if(n.x*1.<0.) ft.x=ft.x; else ft.x=1.-ft.x; vec2 wide=vec2(6.0/.8*(rc.w*2048.)/(rc.z*1024.),1.); vec2 tt=(ft-.5)*wide+.5; vec3 art=box*.10; if(tt.x>0.&&tt.x<1.) art=texture2D(tMap,rc.xy+tt*rc.zw).rgb; c=mix(c,art*(.05+1.0*open)+box*.02,fascia); c*=hush; }
    }
    gl_FragColor=vec4(mix(HAZE*(1.+.5*exp(-vP.y*.03))*(1.-.4*uClear),c*(1.+.7*uClear),exp(-dist*.0048*(1.-.5*uClear))),1.); }`,
});

// Sign artwork: [text, width, height, style, colour]. Every session has its own street of invented names.
const SIGNS = (() => {
  const d = weave.dice("signs"), left = (l) => { const rest = [...l]; return () => rest.splice(Math.floor(d() * rest.length), 1)[0]; };
  const name = left(["ORLO", "KAROLA", "VESPER", "MARLOW", "OKTO", "LUMEN", "SAFFRON", "CORVO", "TAMSIN", "HALDEN", "PIKO", "ESTRELA", "NORRIS", "JUNIPER", "OSTRAVA", "MIRA"]), tall = left(["HOTEL", "BAR", "CINEMA", "CAFE", "CLUB", "RADIO"]), trade = left(["NOODLES", "PARKING", "BATHS", "DUMPLINGS", "PHARMACY", "BAKERY", "BILLIARDS", "FLOWERS"]), hall = left(["MERIDIAN HALL", "LANTERN HOUSE", "NORTHLINE", "HARBOUR TRUST", "ATLAS WORKS", "THE ORRERY", "EASTGATE", "SILVER ARCADE", "GRAND TERMINUS"]), shop = left(["LAUNDRY 24H", "TYRES & GLASS", "DISPENSARY", "KEYS & LOCKS", "NIGHT MARKET", "RECORDS", "FISH & RICE", "REPAIRS", "TEA ROOM"]);
  const neon = left(["#ff5a38", "#58c8ff", "#ff3f6c", "#ffb45a", "#49f09a", "#b98cff", "#ffd23f"]), paint = left(["#d6281a", "#1c4fa8", "#e8e2d0", "#d9a514", "#1d7a4c", "#8a2338"]), glow = left(["#ffd9a0", "#dfe8ff", "#ff6a3a", "#9fe8d8", "#ffc4b0"]);
  const down = (t) => [t, 120, Math.max(330, t.length * 62 + 40)], over = (t) => [t, Math.min(740, t.length * 50 + 90), 118];
  return [...[0, 1, 2].map(() => [...down(`${tall()} ${name()}`), "tube", neon()]), [...down(trade()), "tube", neon()], ...[0, 1, 2].map(() => [...down(trade()), "box", paint()]), ...[0, 1, 2].map(() => [...over(hall()), "letters", glow()]), [...over(shop()), "letters", neon()], ...[0, 1].map(() => [...over(shop()), "box", paint()]), [name(), 300, 150, "tube", neon()]];
})();
const packed = SIGNS.map(() => null);
const atlas = () => canvasTexture(1024, 2048, (g, W) => {
  g.fillStyle = "#040404"; g.fillRect(0, 0, W, 2048); let x = 8, y = 8, row = 0; g.textAlign = "center"; g.textBaseline = "middle";
  SIGNS.map((s, i) => [i, s]).sort((a, b) => b[1][2] - a[1][2]).forEach(([i, [text, w, h, style, color]]) => {
    if (x + w > W - 8) { x = 8; y += row + 12; row = 0; } packed[i] = [x / W, 1 - (y + h) / 2048, w / W, h / 2048]; row = Math.max(row, h); const tall = h > w, n = text.length, box = style === "box", pale = color === "#e8e2d0" || color === "#d9a514";
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.fillStyle = box ? color : "#0b0a0a"; g.fillRect(0, 0, w, h);
    if (box) { const across = tall ? h : w; for (let k = 0; k < across; k += 60) { const q = tall ? g.createLinearGradient(0, k, 0, k + 60) : g.createLinearGradient(k, 0, k + 60, 0); q.addColorStop(0, "rgba(0,0,0,.42)"); q.addColorStop(0.5, `rgba(255,255,255,${k === 120 ? 0 : 0.12})`); q.addColorStop(1, "rgba(0,0,0,.42)"); g.fillStyle = q; tall ? g.fillRect(0, k, w, 60) : g.fillRect(k, 0, 60, h); } }
    const draw = (t, cx, cy, size) => { g.font = `600 ${size}px ${LABEL}`; if (box) { g.fillStyle = pale ? "#1a1412" : "#f6ecd8"; g.fillText(t, cx, cy); } else if (style === "tube") { g.lineJoin = "round"; g.shadowColor = color; g.shadowBlur = 26; g.strokeStyle = color; g.lineWidth = 7; g.strokeText(t, cx, cy); g.strokeText(t, cx, cy); g.shadowBlur = 0; g.strokeStyle = "rgba(255,240,225,.85)"; g.lineWidth = 2.2; g.strokeText(t, cx, cy); } else { g.shadowColor = color; g.shadowBlur = 16; g.fillStyle = color; g.fillText(t, cx, cy); g.shadowBlur = 0; g.fillStyle = "rgba(255,255,255,.30)"; g.fillText(t, cx, cy); } };
    if (tall) { const step = (h - 24) / n; [...text].forEach((c, k) => draw(c, w / 2, 14 + step * (k + 0.5), Math.min(step * 1.2, w * 1.05))); } else { let size = h * 0.98; do { g.font = `600 ${size}px ${LABEL}`; size *= 0.96; } while (g.measureText(text).width > w * 0.92); draw(text, w / 2, h * 0.55, size); }
    g.strokeStyle = "rgba(0,0,0,.8)"; g.lineWidth = 8; g.strokeRect(0, 0, w, h); g.restore(); x += w + 12;
  });
});


// ---- the recipes ----

const SIZE = 32, SLOTS = CITY_LOOP / SIZE, BEHIND = 60, CAP = { near: 74, mid: 20, far: 12 }, BOARDS = 6, GLOWS = 14; // most boxes, signs and glows in one piece, both sides together
const STYLE = { homes: [0, 0.41], office: [0.43, 0.78], glass: [0.82, 0.98] }; // where a wall's style number falls in the facade shader

// A building stands on a lot: { x: the middle, w: deep, z: the middle, d: along the road, h: high, side }. `b` puts boxes: b(dx outwards, y, dz, w, h, d, kind).
const cap = (b, l, y, dx = 0, w = l.w, d = l.d) => b(dx, y, 0, w + 0.5, 0.7, d + 0.5, 1);
const mast = (b, y, h, dx = 0, dz = 0) => { b(dx, y, dz, 0.25, h, 0.25, 1); if (y + h > 48) b(dx, y + h, dz, 0.5, 0.5, 0.5, 2); };
const plant = { // what stands on a roof
  boxes: (b, l, y, d) => { for (let i = d.int(1, 3); i--;) b(d.of(-0.3, 0.3) * l.w, y, d.of(-0.3, 0.3) * l.d, d.of(1.6, 5), d.of(1.2, 3.6), d.of(1.6, 6), 1); },
  tank: (b, l, y, d) => { const dx = d.of(-0.25, 0.1) * l.w, dz = d.of(-0.25, 0.25) * l.d; for (const p of [-1, 1]) for (const q of [-1, 1]) b(dx + p * 1.1, y, dz + q * 1.1, 0.18, 2.6, 0.18, 1); b(dx, y + 2.6, dz, 3.1, 3.2, 3.1, 1); b(dx, y + 5.8, dz, 2.0, 0.7, 2.0, 1); },
  masts: (b, l, y, d) => { for (let i = d.int(1, 3); i--;) mast(b, y, d.of(4, 13), d.of(-0.3, 0.3) * l.w, d.of(-0.3, 0.3) * l.d); },
  shed: (b, l, y, d) => { b(-l.w * 0.12, y, 0, l.w * 0.5, 2.7, l.d * d.of(0.4, 0.75), 0); b(-l.w * 0.12, y + 2.7, 0, l.w * 0.55, 0.3, l.d * 0.8, 1); },
  frame: (b, l, y, d) => { const n = 3, w = l.d * 0.8, h = d.of(3, 5.5); for (let i = 0; i <= n; i++) b(-l.w * 0.38, y, -w / 2 + (w * i) / n, 0.2, h, 0.2, 1); for (const k of [0.45, 0.98]) b(-l.w * 0.38, y + h * k, 0, 0.2, 0.2, w, 1); }, // an empty sign frame
  none: () => {},
};
const SHAPES = { // each returns [top of the front wall, roof height, plant width]
  slab: (b, l) => { b(0, 0, 0, l.w, l.h, l.d, 0); cap(b, l, l.h); return [l.h, l.h + 0.7]; },
  step: (b, l, d) => { const m = l.h * d.of(0.5, 0.75), w = l.w * 0.72, s = l.d * d.of(0.6, 0.85); b(0, 0, 0, l.w, m, l.d, 0); cap(b, l, m); b(1.5, m, 0, w, l.h - m, s, 0); cap(b, l, l.h, 1.5, w, s); return [m, l.h + 0.7]; },
  ziggurat: (b, l, d) => { let y = 0, w = l.w, s = l.d; const n = d.int(3, 4); for (let i = 0; i < n; i++) { const h = l.h * [0.46, 0.27, 0.17, 0.1][i]; b((l.w - w) / 3, y, 0, w, h, s, 0); y += h; b((l.w - w) / 3, y, 0, w + 0.4, 0.5, s + 0.4, 1); w *= 0.76; s *= 0.76; } mast(b, y, l.h * 0.12 + 3, (l.w - w) / 3); return [l.h * 0.46, y + 0.5]; },
  twins: (b, l, d) => { const s = l.d * 0.4, g = l.d * 0.3, k = d.of(0.8, 1), y = l.h * d.of(0.45, 0.7); b(0, 0, 0, l.w, 5.2, l.d, 0); cap(b, l, 5.2); b(1, 5.9, -g, l.w * 0.8, l.h - 5.9, s, 0); b(1, 5.9, g, l.w * 0.8, l.h * k - 5.9, s, 0); b(1, l.h, -g, l.w * 0.84, 0.6, s + 0.4, 1); b(1, l.h * k, g, l.w * 0.84, 0.6, s + 0.4, 1); b(1, y, 0, l.w * 0.4, 3.6, l.d * 0.3, 0); return [5.2, l.h + 0.6]; }, // two towers, a bridge between them
  notch: (b, l, d) => { const w = l.d * d.of(0.42, 0.58), low = l.h * d.of(0.35, 0.6), a = (l.d - w) / 2, f = d.odds(0.5) ? 1 : -1; b(0, 0, f * a, l.w, l.h, w, 0); b(0, l.h, f * a, l.w + 0.5, 0.7, w + 0.5, 1); b(1.2, 0, -f * (l.d / 2 - (l.d - w) / 2), l.w - 2.4, low, l.d - w, 0); b(1.2, low, -f * (w / 2), l.w - 2, 0.5, l.d - w + 0.3, 1); return [low, l.h + 0.7]; },
  gable: (b, l) => { const n = 5; b(0, 0, 0, l.w, l.h, l.d, 0); for (let i = 0; i < n; i++) b(0, l.h + i * 0.62, 0, l.w + 0.3, 0.64, (l.d + 0.4) * (1 - i / n), 1); b(l.w * 0.2, l.h, l.d * 0.3, 0.9, 4.2, 0.9, 1); return [l.h, null]; },
  hall: (b, l, d) => { const h = Math.min(l.h, 13), n = d.int(3, 5), w = l.d / n; b(0, 0, 0, l.w, h, l.d, 1); for (let i = 0; i < n; i++) { const z = -l.d / 2 + (i + 0.5) * w; b(0, h, z - w * 0.28, l.w, 2.6, w * 0.34, 0); b(0, h, z + w * 0.12, l.w, 1.3, w * 0.45, 1); } return [h, null]; }, // saw-tooth roof
  stacks: (b, l, d) => { const h = Math.min(l.h * 0.35, 11); b(0, 0, 0, l.w, h, l.d, 0); cap(b, l, h); const n = d.int(1, 3); for (let i = 0; i < n; i++) { const z = ((i + 0.5) / n - 0.5) * l.d * 0.8, y = l.h * d.of(0.85, 1.25); b(2, h, z, 2.1, y - h, 2.1, 1); b(2, y, z, 2.5, 0.8, 2.5, 1); if (y > 30) b(2, y + 0.8, z, 0.5, 0.5, 0.5, 2); } return [h, null]; },
  silos: (b, l, d) => { const n = d.int(3, 4), w = l.d / n, h = Math.min(l.h, 24); for (let i = 0; i < n; i++) { const z = (i + 0.5) * w - l.d / 2; b(0, 0, z, w * 0.82, h, w * 0.82, 1); b(0, h, z, w * 0.5, 1, w * 0.5, 1); } b(0, h + 1, 0, 1.6, 2.2, l.d * 0.92, 1); b(-3.4, 0, l.d * 0.32, 3, h + 6, 3, 0); return [h, null]; },
  site: (b, l, d) => { // a house going up: open floors, posts, and a crane above
    const n = Math.min(7, d.int(3, Math.max(4, Math.round(l.h / 4)))), h = 3.6; b(0, 0, 0, l.w, h * 1.2, l.d, 0); for (let i = 1; i <= n; i++) b(0, h * (i + 0.2), 0, l.w, 0.35, l.d, 1); for (const x of [-0.48, 0.1]) for (const z of [-0.47, -0.16, 0.16, 0.47]) b(x * l.w, 0, z * l.d, 0.4, h * (n + d.of(0.4, 1.1)), 0.4, 1);
    const y = h * n + d.of(12, 22), reach = d.of(16, 24), way = d.odds(0.5) ? 1 : -1; b(l.w * 0.3, 0, 0, 1, y, 1, 1); b(l.w * 0.3, y, way * reach * 0.32, 0.8, 0.9, reach * 1.35, 1); b(l.w * 0.3, y - 1.8, -way * reach * 0.3, 1.6, 1.8, 2, 1); b(l.w * 0.3, y, 0, 0.6, 4.5, 0.6, 1); b(l.w * 0.3, y + 4.5, 0, 0.5, 0.5, 0.5, 2); b(l.w * 0.3, y - 9, way * reach * 0.7, 0.08, 9, 0.08, 1); return [0, null]; },
  yard: (b, l, d) => { b(-l.w * 0.45, 0, 0, 0.3, 1.5, l.d, 1); for (let i = d.int(1, 3); i--;) { const k = d.int(1, 3); for (let j = 0; j < k; j++) b(d.of(0, 0.3) * l.w, j * 2.6, d.of(-0.3, 0.3) * l.d, 2.5, 2.55, 6, 1); } return [0, null]; }, // a gap with containers
};

// Districts. shapes and plant: [name, weight]; lots: houses in one piece of road; near, mid, far: heights; look: wall styles; signs: chance of one on a house.
const STREETS = {
  oldtown: { least: 3, most: 7, weight: (m) => 1 + 1.2 * m.hush, shapes: [["gable", 4], ["slab", 3], ["step", 2], ["notch", 2], ["yard", 0.5]], roofs: [["tank", 4], ["shed", 2], ["boxes", 1], ["none", 1]], lots: [2, 3], near: [8, 19], mid: [14, 34], far: [26, 70], look: [["homes", 1]], signs: 0.35, awake: 0.6 },
  lights: { least: 2, most: 5, weight: (m) => 1 + 2.4 * m.pace + 1.2 * m.web, shapes: [["step", 3], ["slab", 3], ["notch", 3], ["ziggurat", 1]], roofs: [["frame", 3], ["masts", 2], ["boxes", 2], ["tank", 1]], lots: [2, 3], near: [16, 38], mid: [30, 80], far: [50, 130], look: [["homes", 2], ["office", 1]], signs: 0.95, awake: 0.9 },
  towers: { least: 3, most: 6, weight: (m) => 1 + 2 * m.read + 1.6 * m.crew, shapes: [["step", 3], ["twins", 2], ["ziggurat", 3], ["slab", 2]], roofs: [["masts", 3], ["boxes", 3], ["none", 1]], lots: [1, 2], near: [28, 62], mid: [50, 115], far: [70, 165], look: [["office", 3], ["glass", 2]], signs: 0.35, awake: 0.75 },
  works: { least: 3, most: 6, weight: (m) => 0.8 + 2.6 * m.run, shapes: [["hall", 4], ["stacks", 3], ["silos", 2], ["yard", 1.5], ["slab", 1]], roofs: [["boxes", 2], ["masts", 1], ["none", 2]], lots: [1, 2], near: [10, 30], mid: [16, 44], far: [24, 80], look: [["office", 2], ["homes", 1]], signs: 0.2, awake: 0.45 },
  rising: { least: 2, most: 4, weight: (m) => 0.5 + 2.8 * m.edit, shapes: [["site", 4], ["slab", 2], ["step", 2], ["yard", 1]], roofs: [["boxes", 2], ["masts", 2], ["none", 1]], lots: [1, 2], near: [16, 40], mid: [24, 80], far: [40, 120], look: [["office", 2], ["glass", 1], ["homes", 1]], signs: 0.25, awake: 0.5 },
  open: { least: 1, most: 3, weight: (m) => 0.5 + 0.9 * m.hush + 0.8 * m.used, shapes: [["yard", 5], ["gable", 1]], roofs: [["none", 1]], lots: [1, 1], near: [6, 10], mid: [14, 40], far: [50, 150], look: [["homes", 1]], signs: 0.05, awake: 0.35 }, // the row breaks off and the far skyline shows
};

export function buildCity(rig) {
  const map = atlas(), rects = packed.map((r) => new THREE.Vector4(...r)), uniforms = () => ({ tMap: { value: map }, uRects: { value: rects } }), M = new THREE.Matrix4(), WAYS = { near: 27, mid: 58, far: 104 };
  const inst = (count, material) => { const g = new THREE.BoxGeometry(1, 1, 1), o = new THREE.InstancedMesh(g, material, count), a = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute("aSeed", a); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceMatrix.array.fill(0); o.frustumCulled = false; o.userData.put = (i, b) => { if (b) o.setMatrixAt(i, M.makeScale(b[3], b[4], b[5]).setPosition(b[0], b[1], b[2])), a.array.set(b.slice(6), i * 4); else o.instanceMatrix.array.fill(0, i * 16, i * 16 + 16); }; o.userData.send = (from, n) => { o.instanceMatrix.addUpdateRange(from * 16, n * 16); o.instanceMatrix.needsUpdate = true; a.addUpdateRange(from * 4, n * 4); a.needsUpdate = true; }; return o; };
  // Nearest rows first in memory, so that they are drawn first and hide the dear shaders behind them.
  const from = { near: 0, mid: CAP.near * SLOTS, far: (CAP.near + CAP.mid) * SLOTS }, total = (CAP.near + CAP.mid + CAP.far) * SLOTS;
  const city = inst(total, surface(rig, { ...facade(), uniforms: uniforms() }));
  const boards = inst(BOARDS * SLOTS, surface(rig, { uniforms: uniforms(), vert: `${LOOPED} void main(){ vec4 w=looped(position,normal); gl_Position=projectionMatrix*viewMatrix*w; }`, frag: `flat varying vec4 vS; flat varying vec3 vSize; varying vec3 vL; uniform sampler2D tMap; uniform vec4 uRects[${SIGNS.length}]; void main(){ vec3 d=cameraPosition-vB; float dist=length(d); vec3 c=vec3(.012); if(vN.z>.5){ vec4 r=uRects[int(vS.x+.5)]; vec3 t=texture2D(tMap,r.xy+(vO.xy+.5)*r.zw).rgb; float flick=(1.-max(.35*step(.86,hash(vec2(vS.y,1.)))*step(.5,noise(vec2(uTime*9.,vS.y))),vS.w*step(.42,noise(vec2(uTime*13.,vS.y)))))*(1.-uBuzz*.75*step(.45,noise(vec2(uTime*23.,vS.y)))); c=t*2.1*vS.z*flick+vec3(.006); } else c+=SODIUM*.012; gl_FragColor=vec4(mix(HAZE*(1.-.4*uClear),c*(1.+.5*uClear),exp(-dist*.0062*(1.-.5*uClear))),1.); }` }));
  const glow = halos(rig, Array.from({ length: GLOWS * SLOTS }, () => ({ p: [0, 0, 0], c: [0, 0, 0], r: 0, k: 0.1 }))), G = glow.geometry.attributes; for (const k of ["aAt", "aCol", "aFall", "aMove"]) G[k].setUsage(THREE.DynamicDrawUsage);

  const street = weave.chain("streets", STREETS), bags = { near: weave.bag(3), mid: weave.bag(1), far: weave.bag(1), roof: weave.bag(1), sign: weave.bag(7) }, edge = (n, side) => weave.dice("edge", n, side)() * 9; // the joint between two pieces is never on the same line
  /** One recipe: lists of boxes, signs and glows, with z measured from the piece's own start. */
  const compose = (n, d) => {
    const now = STREETS[street(n)], mood = weave.mood, out = { near: [], mid: [], far: [], signs: [], glows: [] }, hill = 0.72 + 0.56 * (0.5 + 0.5 * Math.sin(n * 0.37 + (weave.seed % 7)) * Math.sin(n * 0.113)); // the skyline rises and falls
    const awake = clamp(now.awake + 0.3 * mood.pace - 0.25 * mood.used - 0.35 * mood.hush - 0.3 * mood.trouble);
    for (const row of ["near", "mid", "far"]) for (const side of [1, -1]) {
      const start = edge(n, `${row}${side}`), end = SIZE + edge(n + 1, `${row}${side}`), back = row === "near" ? 0 : 1, lots = row === "near" ? d.int(...now.lots) : 1, cuts = Array.from({ length: lots }, () => 1 + d.of(-0.25, 0.25)), sum = cuts.reduce((a, b) => a + b); let z = start;
      for (const cut of cuts) {
        const room = ((end - start) * cut) / sum, gap = d.odds(row === "near" ? 0.25 : 0.4) ? d.of(2, 7) : 0.4, long = Math.max(7, room - gap), c = -(z + long / 2 + (room - long) * d()); z += room; if (row !== "near" && d.odds(row === "mid" ? 0.22 : 0.3)) continue;
        const [lo, hi] = now[row], h = (lo + d() ** 1.7 * (hi - lo)) * (back ? hill : 1), w = { near: 15, mid: 20, far: 30 }[row] * d.of(0.75, 1.2), l = { w, d: Math.min(long, row === "far" ? 34 : 40), h, side }, x = side * (WAYS[row] + w / 2 + d.of(0, back ? 7 : 2)) + 1.8;
        const shapes = back ? [["slab", 2], ["step", 3], ["ziggurat", row === "far" ? 2 : 1], ["twins", 1 + 2 * mood.crew], ["stacks", now === STREETS.works ? 3 : 0.2], ["site", row === "mid" ? 2.5 * mood.edit : 0]] : now.shapes, kind = bags[row](d, shapes), look = STYLE[weightedLook(d, now.look)], seed = d.int(1, 900) + 0.9 * d.of(...look), lit = back + 0.4 * clamp(awake + d.of(-0.18, 0.18)) * 0.99, list = out[row], boxes = [];
        const b = (dx, y, dz, bw, bh, bd, k) => { boxes.push([x + side * dx, BASE + y + bh / 2, c + dz, bw, bh, bd, seed, c, k, lit]); if (k === 2) out.glows.push({ p: [x + side * dx, BASE + y, c + dz], base: c, c: [0.5, 0.03, 0.01], r: 5, k: 0.02, blink: seed }); };
        const [wall, roof] = SHAPES[kind](b, l, d); if (roof !== null) { plant[row === "far" ? (h > 60 ? "masts" : "none") : bags.roof(d, now.roofs)](b, kind === "slab" || kind === "notch" ? l : { ...l, w: l.w * 0.5, d: l.d * 0.5 }, roof, d); if (h > 85) mast(b, roof, d.of(6, 15)); }
        if (list.length + boxes.length <= CAP[row]) list.push(...boxes); else list.push(...boxes.slice(0, CAP[row] - list.length));
        const right = side > 0; if (back || wall < 6 || out.signs.length >= BOARDS || !d.odds(now.signs * (right ? 1 : 0.4))) continue;
        for (let k = right && now === STREETS.lights && d.odds(0.5) ? 2 : 1; k-- && out.signs.length < BOARDS;) { // a tall one hangs over the pavement, a wide one stands on the roof
          const i = Number(bags.sign(d, SIGNS.map((s, j) => [String(j), right || s[3] !== "box" ? 1 : 0]))), [, sw, sh, , color] = SIGNS[i], tall = sh > sw, f = tall ? Math.min(wall * 0.62, d.of(7, 11)) / sh : d.of(5, 9.5) / sw, W = sw * f, H = sh * f, xe = side * WAYS.near + 1.8; const y = tall ? BASE + 5.2 + H / 2 + d() * Math.max(0, wall - H - 6) : BASE + wall + 1.6 + H / 2, sx = tall ? xe - side * (W / 2 + 0.5) : x - side * w * 0.2, sz = c + (k ? 0 : l.d / 2 - 0.4), sick = d.odds(mood.trouble * 0.6) ? 0.85 : 0;
          out.signs.push([sx, y, sz, W, H, 0.35, i, c, right ? 0.62 : 0.13, sick]); out.glows.push({ p: [sx, y, sz + 0.5], base: c, c: new THREE.Color(color).multiplyScalar((right ? 0.075 : 0.012) * (sick ? 0.4 : 1)).toArray(), r: Math.max(W, H) * 1.3, k: 0.12 });
        }
      }
    }
    return out;
  };
  const place = (slot, r) => {
    const z = -slot * SIZE, moved = (b) => { const q = [...b]; q[2] += z; q[7] += z; return q; };
    for (const row of ["near", "mid", "far"]) { const at = from[row] + slot * CAP[row]; for (let i = 0; i < CAP[row]; i++) city.userData.put(at + i, r[row][i] && moved(r[row][i])); city.userData.send(at, CAP[row]); }
    for (let i = 0; i < BOARDS; i++) boards.userData.put(slot * BOARDS + i, r.signs[i] && moved(r.signs[i])); boards.userData.send(slot * BOARDS, BOARDS);
    for (let i = 0; i < GLOWS; i++) { const at = slot * GLOWS + i, h = r.glows[i]; G.aAt.array.set(h ? [h.p[0], h.p[1], h.p[2] + z] : [0, 0, 0], at * 3); G.aCol.array.set(h ? h.c : [0, 0, 0], at * 3); G.aFall.array.set(h ? [h.r, h.k, 0, 0] : [0, 0.1, 0, 0], at * 4); G.aMove.array.set(h ? [CITY_LOOP, 0, h.base + z, h.blink ?? 0] : [CITY_LOOP, 0, 0, 0], at * 4); }
    for (const k in G) if (k[0] === "a") { const n = G[k].itemSize; G[k].addUpdateRange(slot * GLOWS * n, GLOWS * n); G[k].needsUpdate = true; }
  };
  const follow = weave.belt({ name: "city", loop: CITY_LOOP, size: SIZE, behind: BEHIND, clear: 24, compose, place }); follow(rig.uScroll.value);
  city.onBeforeRender = () => { follow(rig.uScroll.value, 13440); }; // the road starts again from 0 after this many metres
  city.add(glow); return { city, boards, glows: [], street };
}
const clamp = (x) => Math.min(1, Math.max(0, x)), weightedLook = (d, list) => { let r = d() * list.reduce((s, [, w]) => s + w, 0); for (const [k, w] of list) if ((r -= w) <= 0) return k; return list[0][0]; };
