// The picture of the town. The words come from outside as sharp letters without a ground (view.js); here they are written in chalk on the two slates and printed on the cards of the tool call.
// plate.webp      the whole room as it was rendered, with the empty slate and a blank card in each of the 56 places of the tool call (art/town)
// CHALK           how rough the writing is: 0 a clean font, 1 a dry, old piece of chalk
import * as THREE from "three";
import { breath } from "../../engine/breath.js";
import lanternFile from "./lantern.webp";
import handsFile from "./hands.webp";
import { HANDS, SHEET } from "./hands.js";
import plateFile from "./plate.webp";
import { PLACES, PLATE } from "./places.js";
import { createTrain } from "./train.js"; // the trains that run through the picture

const K = 16 / 9, WIDE = 3456, HIGH = 1944, TOP = 148; // the numbers below are points of the picture, as in art/town/places.py
const MOST = 64, FAR = 32, EYE = [1728, -86], DM = 137; // drums at most; depth of the board from the eye, the point straight in front of it, points for one unit
export const CHALK = 0.6;
const SLOT = [501, 1240, 2955, 1343], MID = 1291, TALL = 46.5; // the slot of the cards, their middle and half their height
const DRUMS = { left: 504, top: 1240, wide: 2448, high: 102, n: PLACES.tool.cells };
// The mouth of a box: outside it is still, its inner edge follows the pointer a little, and at the depth of the slate it is still again. So the side walls show their depth and the words never move.
const MOUTHS = [{ x: [432, 450, 471, 2985, 3006, 3024], y: [205, 221, 236, 1180, 1190, 1196] }, { x: [3070, 3078, 3085, 3416, 3424, 3430], y: [174, 181, 188, 708, 719, 725] }];

const LIB = `
  uniform sampler2D plate; uniform vec4 plateAt; // left, top, width, height of the plate, in points
  vec3 shot(vec2 p){ return texture2D(plate,vec2((p.x-plateAt.x)/plateAt.z,1.-(p.y-plateAt.y)/plateAt.w)).rgb; }
  vec3 shotAt(vec2 p,vec2 dx,vec2 dy){ vec2 k=vec2(1./plateAt.z,-1./plateAt.w); return textureGrad(plate,vec2((p.x-plateAt.x)/plateAt.z,1.-(p.y-plateAt.y)/plateAt.w),dx*k,dy*k).rgb; }
  vec3 code(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
  float lum(vec3 c){ c=clamp(c,0.,1.); return dot(mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)),vec3(.2126,.7152,.0722)); }
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float grain(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y); }
  uniform float pointsWide;
  vec3 real(vec3 c){ return mix(c/12.92,pow((max(c,0.)+.055)/1.055,vec3(2.4)),step(.04045,c)); }`;
// Writing in chalk. The slate has teeth that stand still (tooth: four pictures of grain, each drawn out in one direction), and the chalk follows the stroke: around every point it is asked in which
// of four directions the letter goes on, and the grain of that direction is taken. The line wavers a little, differently in every place, so that no two letters are quite the same.
const WRITING = `
  uniform sampler2D tooth; uniform float chalk;
  vec3 written(vec3 slate,sampler2D ink,vec2 uv,vec2 per,vec2 p,float size,float come){ // per: one point in uv. size: height of a line against the usual one. come: 0..1 how far the writing is there
    float q=size*chalk; vec2 o=(vec2(grain(p*.040/size+3.1),grain(p*.040/size+41.7))-.5)*2.6*q+(vec2(grain(p*.55/size+9.),grain(p*.55/size+70.))-.5)*1.7*q; vec2 u=uv+o*per; vec4 t=texture2D(ink,u);
    vec4 near=texture2D(ink,u+vec2(1.1,0.)*size*per)+texture2D(ink,u-vec2(1.1,0.)*size*per)+texture2D(ink,u+vec2(0.,1.1)*size*per)+texture2D(ink,u-vec2(0.,1.1)*size*per); vec4 way,far=vec4(0.); vec2 d[4]; d[0]=vec2(1.,0.); d[1]=vec2(.707,.707); d[2]=vec2(0.,1.); d[3]=vec2(.707,-.707);
    for(int k=0;k<4;k++){ vec2 e=d[k]*size*per; vec4 a=texture2D(ink,u+e*3.2)+texture2D(ink,u-e*3.2),b=texture2D(ink,u+e*6.)+texture2D(ink,u-e*6.); way[k]=a.a+b.a*.7; far+=a+b; }
    float all=t.a+near.a+far.a; if(all<.01) return slate; float most=max(way.x,max(way.y,max(way.z,way.w))); vec4 w=pow(way/max(most,.01),vec4(5.)); w/=max(.001,w.x+w.y+w.z+w.w);
    vec4 g4=texture2D(tooth,p/(size*512.*.62)); float g=mix(.5,dot(g4,w),step(.01,most)),dust=texture2D(tooth,p/(size*512.*.9)+.37).b, fat=smoothstep(.45,.95,far.a/16.);
    vec4 mean=t+near*.5; vec3 c=code(mean.a>.05?(t.a>.3?t.rgb/t.a:mean.rgb/mean.a):(near.rgb+far.rgb)/max(.01,near.a+far.a)); float light=smoothstep(.09,.24,lum(c)),here=clamp(pow(lum(slate)/.021,.35),.80,1.04),top=max(c.r,max(c.g,c.b)); c*=max(top,.90)/max(top,.02); // chalk is always light: what is dark on a light plate stays bare slate
    float cover=mix(t.a,near.a*.25,.35*chalk+.1),e=mix(.30,.36,chalk); float line=smoothstep(.5-e,.5+e,cover+(g-.50)*.85*chalk),press=grain(p*.035/size+17.),gap=(.10+.26*fat+.30*(press-.4))*chalk,body=mix(1.,smoothstep(gap-.12,gap+.42*chalk+.05,g),min(1.,chalk*1.5)); float a=line*mix(1.,.34+.66*body,min(1.,chalk*1.3))*light*(1.-.10*chalk*(1.-dust));
    a=max(a,(near.a*.06+far.a/16.*.42)*chalk*smoothstep(.40,1.,dust)*light); a*=smoothstep(g*.55,g*.55+.45,come); return mix(slate,c*here,a); }`;
const flat = { depthTest: false, depthWrite: false, toneMapped: false };

export function createStage({ renderer, still }) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1), size = [1, 1], origin = [0, 0], hand = { x: 0, y: 0, tx: 0, ty: 0 }; let scale = 1, view = null, took = -1, sponge = 0, wiping = -1, trace = 0, halt = 0;
  const map = (file) => { const t = new THREE.Texture(); t.colorSpace = THREE.NoColorSpace; const done = new Promise((yes, no) => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; yes(); }; i.onerror = no; i.src = file; }); return [t, done]; };
  const [plate, plateDone] = map(plateFile), [tooth, toothDone] = teeth(); plate.anisotropy = 4;
  const place = { value: new THREE.Vector3(1, 0, 0) }, shared = { pointsWide: { value: 1 }, plate: { value: plate }, // pointsWide: so many points of the picture lie on one pixel of the screen
     plateAt: { value: new THREE.Vector4(PLATE.u0 * WIDE, PLATE.v0 * HIGH + TOP, (PLATE.u1 - PLATE.u0) * WIDE, (PLATE.v1 - PLATE.v0) * HIGH) }, place };
  const SEEN = "uniform vec3 place; vec4 seen(vec2 p){ return projectionMatrix*viewMatrix*vec4(p*place.x+place.yz,0.,1.); }"; // points of the picture to pixels of the window

  // ---- the room
  const room = (() => {
    const xs = [shared.plateAt.value.x, ...MOUTHS.flatMap((m) => m.x), shared.plateAt.value.x + shared.plateAt.value.z], ys = [...new Set([shared.plateAt.value.y, ...MOUTHS.flatMap((m) => m.y), shared.plateAt.value.y + shared.plateAt.value.w])].sort((a, b) => a - b), at = [], follow = [], index = [];
    for (const y of ys) for (const x of xs) { at.push(x, y, 0); follow.push(MOUTHS.some((m) => ((x === m.x[1] || x === m.x[4]) && y >= m.y[1] && y <= m.y[4]) || (y === m.y[1] && x >= m.x[1] && x <= m.x[4])) ? 1 : 0); }
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + xs.length; index.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("follow", new THREE.Float32BufferAttribute(follow, 1)); g.setIndex(index);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...flat, side: THREE.DoubleSide, uniforms: { ...shared, hand: { value: new THREE.Vector2() } }, vertexShader: `${SEEN} attribute float follow; uniform vec2 hand; varying vec2 p; void main(){ p=position.xy; gl_Position=seen(p+hand*follow); }`, fragmentShader: `${LIB} varying vec2 p; void main(){ gl_FragColor=vec4(shot(p),1.); }` })); m.frustumCulled = false; m.renderOrder = 0; scene.add(m); return m;
  })();

  // ---- the main train, with its shadow and its steam. It lies under all that carries words
  const train = createTrain({ renderer, shared, seen: SEEN, lib: LIB, still, order: 0.2 }); scene.add(train.group);

  // ---- the signal at the right end of the line: one of its two lamps is lit, and lights its hood and the air a little
  const LAMPS = [3201, 1500.5, 14.2, 9.2], lamp = { ...shared, red: { value: 0 } }, signal = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...flat, side: THREE.DoubleSide, uniforms: lamp, vertexShader: `${SEEN} varying vec2 p; void main(){ p=vec2(${LAMPS[0]}.,${LAMPS[1]})+vec2(position.x,-position.y)*130.; gl_Position=seen(p); }`, fragmentShader: `${LIB} varying vec2 p; uniform float red;
    vec4 glass(vec4 c,vec2 q,vec3 on,vec3 off,float lit){ float d=length(q),px=max(.7,fwidth(p.x)),in_=1.-smoothstep(${LAMPS[3]}-px,${LAMPS[3]}+px*.5,d); vec3 g=mix(off,on,lit); g*=mix(1.,.62,smoothstep(3.,-7.,q.y)*(1.-lit*.6)); g+=lit*vec3(1.,.95,.85)*.55*exp(-d*d/16.)+(1.-lit)*.16*exp(-dot(q-vec2(-3.,2.),q-vec2(-3.,2.))/5.); return vec4(mix(c.rgb+on*lit*(.34*exp(-d*d/190.)+.10*exp(-d/22.))*smoothstep(64.,44.,d),g,in_),max(c.a,in_)); }
    void main(){ vec4 c=vec4(0.); vec2 q=p-vec2(${LAMPS[0]}.,${LAMPS[1]}); c=glass(c,q+vec2(0.,${LAMPS[2]}),vec3(1.,.20,.12),vec3(.17,.05,.045),red); c=glass(c,q-vec2(0.,${LAMPS[2]}),vec3(.16,.93,.42),vec3(.04,.13,.08),1.-red); gl_FragColor=c; }`, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); signal.frustumCulled = false; signal.renderOrder = 0.5; scene.add(signal);

  // ---- the left tunnel is a way out (view.door). When the pointer is on it, a lamp comes up inside. lantern.webp: the same place with a real lamp on the wall of the vault, so one side is lit, course by course, and the back stays dark
  const [glow, glowDone] = map(lanternFile), GLOW = [30, 1190, 480, 360], tunnel = { ...shared, heat: { value: 0 }, glow: { value: glow } }, lantern = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...flat, side: THREE.DoubleSide, uniforms: tunnel, vertexShader: `${SEEN} varying vec2 p,e; void main(){ e=position.xy+.5; p=vec2(${GLOW[0]}.,${GLOW[1]}.)+vec2(e.x,1.-e.y)*vec2(${GLOW[2]}.,${GLOW[3]}.); gl_Position=seen(p); }`, fragmentShader: `${LIB} varying vec2 p,e; uniform float heat; uniform sampler2D glow; void main(){ vec3 c=shot(p); vec2 a=smoothstep(vec2(0.),vec2(.12),e)*smoothstep(vec2(0.),vec2(.12),1.-e); gl_FragColor=vec4(code(mix(real(c),real(texture2D(glow,e).rgb),heat*a.x*a.y)),1.); }` })); lantern.frustumCulled = false; lantern.renderOrder = 0.1; lantern.visible = false; scene.add(lantern);

  // ---- what the hand moves: the knob, the switch, the brake handle, the key, the two levers. hands.webp has every pose of each, rendered in its place, so light and shadow always fit; between two poses the pictures melt together
  const [hands, handsDone] = map(handsFile), held = Object.fromEntries(Object.entries(HANDS).map(([name, [x, y, w, h, n, row]]) => {
    const own = { ...shared, hands: { value: hands }, pose: { value: 0 }, look: { value: new THREE.Vector2(1, 0) } }, mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...flat, side: THREE.DoubleSide, uniforms: own, vertexShader: `${SEEN} varying vec2 q; void main(){ q=vec2(position.x+.5,.5-position.y); gl_Position=seen(vec2(${x}.,${y}.)+q*vec2(${w}.,${h}.)); }`, fragmentShader: `${LIB} varying vec2 q; uniform sampler2D hands; uniform float pose; uniform vec2 look;
      vec3 one(float k){ vec2 t=clamp(q*vec2(${w}.,${h}.),vec2(.5),vec2(${w - 0.5},${h - 0.5}))+vec2(k*${w}.,${row}.); return texture2D(hands,vec2(t.x/${SHEET[0]}.,1.-t.y/${SHEET[1]}.)).rgb; }
      void main(){ float k=clamp(pose,0.,1.)*${n - 1}.,a=min(floor(k),${n - 2}.); vec3 c=mix(real(one(a)),real(one(a+1.)),smoothstep(0.,1.,k-a)); float grey=dot(c,vec3(.2126,.7152,.0722)),paint=smoothstep(.10,.45,(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/max(.004,max(c.r,max(c.g,c.b)))); c=mix(c,mix(vec3(grey),c,.75)*.62,(1.-look.x)*paint*smoothstep(.07,.15,max(c.r,max(c.g,c.b)))*${name === "deny" || name === "allow" ? "1." : "0."}); c*=1.+.22*look.y;
        vec2 e=min(q,1.-q)*vec2(${w}.,${h}.); gl_FragColor=vec4(code(mix(real(shot(vec2(${x}.,${y}.)+q*vec2(${w}.,${h}.))),c,smoothstep(0.,7.,min(e.x,e.y)))),1.); }` }));
    mesh.frustumCulled = false; mesh.renderOrder = 0.6; scene.add(mesh); return [name, { own, to: 0, mesh }];
  }));

  // ---- the clock of the five hours: a green arc for what is left, and its hand
  const DIAL = PLACES.spots.clock, dial = { ...shared, left: { value: 1 }, known: { value: 0 } }, clock = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...flat, side: THREE.DoubleSide, uniforms: dial, vertexShader: `${SEEN} varying vec2 q; void main(){ q=vec2(position.x,-position.y)*170.; gl_Position=seen(q+vec2(207.,300.)); }`, fragmentShader: `${LIB} varying vec2 q; uniform float left,known; const float R=86.8;
    float bar(vec2 q,vec2 d,float a,float b,float w){ float u=dot(q,d),v=abs(dot(q,vec2(-d.y,d.x))); return max(v-w*mix(1.,.62,clamp((u-a)/(b-a),0.,1.)),max(a-u,u-b)); }
    void main(){ vec3 c=shot(q+vec2(207.,300.)); float d=length(q),px=max(.75,fwidth(q.x)); if(d>R*.96||known<.01){ gl_FragColor=vec4(c,1.); return; } vec3 l=real(c),light=clamp(l/vec3(.86,.83,.75),0.,1.4); float at=atan(q.x,-q.y); if(at<0.) at+=6.2831853; float end=left*6.2831853;
      float ring=abs(d-R*.65)-R*.05,gap=max(ring,at<end?-min(at,end-at)*d:min(at-end,6.2831853-at)*d); vec3 paint=mix(vec3(.55,.105,.045),vec3(.070,.250,.110),smoothstep(.12,.18,left)); l=mix(l,l*.86,(1.-smoothstep(-1.,3.2,gap))*.5*known); l=mix(l,light*paint*(1.+.10*smoothstep(-4.,0.,ring)),(1.-smoothstep(-px*.5,px*.5,gap))*known);
      vec2 h=vec2(sin(end),-cos(end)); float s=bar(q-vec2(7.5,5.),h,-R*.20,R*.80,2.9),b=bar(q,h,-R*.20,R*.80,2.9),nut=d-7.6; l*=1.-known*.52*(1.-smoothstep(-3.,4.5,min(s,length(q-vec2(5.,3.6))-8.))); float side=dot(q,vec2(-h.y,h.x))*sign(-h.y-h.x*.6+.001); l=mix(l,light*(vec3(.016,.018,.022)+vec3(.05,.048,.042)*smoothstep(-.4,2.4,side)),(1.-smoothstep(-px*.5,px*.5,b))*known);
      l=mix(l,light*vec3(.62,.36,.085)*(.62+.75*smoothstep(6.,-7.,q.x+q.y))+.30*exp(-dot(q+2.4,q+2.4)/5.),1.-smoothstep(-px*.5,px*.5,nut)); gl_FragColor=vec4(code(l),1.); }` })); clock.frustumCulled = false; clock.renderOrder = 0.6; scene.add(clock); let hour = null;

  // ---- the slate. A new line is there within a moment, its grain a little later. What belongs together as an answer has a thin line around it; the one that is lit gets a rub of chalk, and its frame from chalk.js
  const BANDS = { answer: 1, always: 1, head: 2, line: 1 }, cards = Array.from({ length: MOST }, () => new THREE.Vector4(1, 0, 0, 0)), drums = Array.from({ length: MOST }, () => 1), none = new THREE.Texture(), chalk = { value: CHALK };
  const common = { ...shared, tooth: { value: tooth }, chalk, rect: { value: new THREE.Vector4(...PLACES.board.words) }, count: { value: 13 }, shown: { value: 0 }, whole: { value: 0 }, ink: { value: none }, old: { value: none }, cards: { value: cards }, wipe: { value: new THREE.Vector2(-1, 0) } }; // wipe: how far the sponge is (-1: it lies on the ledge), and how fresh its trace. cards: how far, what (+8 lit, +16 chosen), first and last line of what belongs together
  const quad = new THREE.PlaneGeometry(1, 1), many = (n) => { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.instanceCount = n; g.setAttribute("n", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1)); return g; };
  const make = (geometry, order, uniforms, vertexShader, fragmentShader) => { const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ ...flat, side: THREE.DoubleSide, uniforms, vertexShader, fragmentShader })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
  const slate = make(quad, 1, common, `${SEEN} uniform vec4 rect; varying vec2 p; void main(){ p=mix(vec2(474.,rect.y),vec2(2982.,min(rect.w,1202.)),vec2(position.x+.5,.5-position.y)); gl_Position=seen(p); }`, `${LIB} ${WRITING} varying vec2 p; uniform vec4 rect; uniform float count,shown,whole; uniform sampler2D ink,old; uniform vec4 cards[${MOST}]; uniform vec2 wipe;
    void main(){ vec3 c=shot(p); float go=(p.x-474.)/2508.+.10*sin(p.y*.0052+.6)+.03*sin(p.y*.021);
      if(wipe.y>.002){ vec2 a=p-vec2(1500.+340.*sin(p.y*.0031+.8),3300.); float r=length(a)+7.*sin(a.x*.004),s=grain(vec2(r*.085,a.x*.0012))*.6+grain(vec2(r*.26,a.x*.002))*.4; c+=vec3(.95,.92,.85)*(.008+.030*smoothstep(.45,.85,s))*(.5+.8*grain(p*.004))*wipe.y*(wipe.x<0.?1.:smoothstep(wipe.x*1.25-.02,wipe.x*1.25-.10,go)); } float pitch=(rect.w-rect.y)/count,y=clamp((p.y-rect.y)/pitch,0.,count-.0001),size=clamp(pitch/74.,.45,1.4); vec4 b=cards[int(y)]; vec2 uv=vec2((p.x-rect.x)/(rect.z-rect.x),1.-(p.y-rect.y)/(rect.w-rect.y)),per=vec2(1./(rect.z-rect.x),-1./(rect.w-rect.y));
      float what=mod(b.y,8.); bool lit=mod(floor(b.y/8.),2.)>.5,chosen=b.y>15.5; if(what>.5&&what<1.5){ vec2 lo=vec2(rect.x-6.,rect.y+b.z*pitch+3.),hi=vec2(rect.z+2.,rect.y+b.w*pitch-3.),m=(lo+hi)*.5,h=(hi-lo)*.5; vec2 v=p+(vec2(grain(p*.02),grain(p*.02+50.))-.5)*5.*chalk,q=abs(v-m)-h+9.; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-9.,g=texture2D(tooth,p/590.).r;
        vec3 tone=chosen?vec3(.72,.90,.62):lit?vec3(.98,.84,.46):vec3(.80,.77,.70); c=mix(c,tone,(1.-smoothstep(-1.,0.,d))*(lit||chosen?.075*(.6+.8*texture2D(tooth,p/900.).r):0.)*shown); c=mix(c,tone,lit||chosen?0.:(1.-smoothstep(.4,1.8,abs(d+1.)))*smoothstep(.16,.5,g)*.42*shown); }
      if(uv.x>=0.&&uv.x<=1.){ float t=clamp(b.x,0.,1.); if(wipe.x>=0.){ float at=wipe.x*1.25; c=go>at?written(c,old,uv,per,p,size,shown*smoothstep(at,at+.05,go)):written(c,ink,uv,per,p,size,shown*smoothstep(at-.08,at-.28,go)); gl_FragColor=vec4(c,1.); return; } if(t<1.&&whole>.5) c=written(c,old,uv,per,p,size,shown*(1.-t)); if(b.x>0.) c=written(c,ink,uv,per,p,size,shown*t); } gl_FragColor=vec4(c,1.); }`);

  // ---- the small slate: the same chalk with a finer point
  const small = { ...shared, tooth: { value: tooth }, chalk, rect: { value: new THREE.Vector4(...PLACES.tasks.words) }, count: { value: 8 }, shown: { value: 0 }, ink: { value: none }, lit: { value: new THREE.Vector2(-1, -1) } };
  const little = make(quad, 1, small, `${SEEN} uniform vec4 rect; varying vec2 p; void main(){ p=mix(vec2(3086.,rect.y-4.),vec2(3416.,rect.w+2.),vec2(position.x+.5,.5-position.y)); gl_Position=seen(p); }`, `${LIB} ${WRITING} varying vec2 p; uniform vec4 rect; uniform vec2 lit; uniform float count,shown; uniform sampler2D ink;
    void main(){ vec3 c=shot(p); float y=(p.y-rect.y)/(rect.w-rect.y)*count; if(y>lit.x&&y<lit.y) c=mix(c,vec3(.98,.84,.46),.10*(.6+.8*texture2D(tooth,p/900.).r)*shown); vec2 uv=vec2((p.x-rect.x)/(rect.z-rect.x),1.-(p.y-rect.y)/(rect.w-rect.y)); if(uv.x>=0.&&uv.x<=1.&&uv.y>=0.&&uv.y<=1.) c=written(c,ink,uv,vec2(1./(rect.z-rect.x),-1./(rect.w-rect.y)),p,.58,shown); gl_FragColor=vec4(c,1.); }`);

  // ---- the tool call: a card for every letter. The upper half falls over the pin, throws its shadow on the lower half, lands there and settles. The cards themselves belong to the picture and are always there: a place without a letter is a blank card, and to blank or from blank is a turn like any other
  const CARD = `
    uniform vec4 rect; uniform float count, shown, lit; uniform sampler2D ink, old; uniform float turns[${MOST}], lifts[${MOST}], lifted[${MOST}];
    const float MID=${MID.toFixed(1)},TALL=${TALL.toFixed(1)},CELL=${(DRUMS.wide / DRUMS.n).toFixed(5)};
    // One card with all its light: the rendered picture, the sun from the upper left that falls off along the row, the dark band under the joint, and its own tooth, scratches and worn places. All of that belongs to the card and stays when the letter changes
    float cellOf(vec2 p){ return clamp(floor((p.x-rect.x)/(rect.z-rect.x)*count),0.,count-1.); }
    float worn(vec2 p,float i){ vec2 q=p+vec2(i*37.,i*91.); float y=abs(p.y-MID)/TALL; return smoothstep(.60,.80,grain(q*.30)*.45+grain(q*.85)*.40+.20*smoothstep(.75,1.,y)+.20*smoothstep(.10,.0,y)); }
    float scratch(vec2 p,float i){ float s=0.; for(int k=0;k<3;k++){ float h=hash(vec2(i,float(k)+7.)),a=mix(-1.1,.5,hash(vec2(i,float(k)+3.))); vec2 d=vec2(cos(a),sin(a)),q=p-vec2(rect.x+(i+.2+.6*h)*(rect.z-rect.x)/count,MID+(h*1.7-.85)*TALL); float along=dot(q,d),across=dot(q,vec2(-d.y,d.x))+.0009*along*along; s=max(s,(1.-smoothstep(.25,.95,abs(across)))*smoothstep(0.,6.,along)*(1.-smoothstep(9.,24.,along))*step(.35,hash(vec2(i,float(k)+11.)))); } return s; }
    vec3 card(vec2 p){ float w=(rect.z-rect.x)/count,i=cellOf(p),f=clamp((p.x-rect.x)/w-i,0.,1.),y=(p.y-MID)/TALL,far=(p.x-rect.x)/(rect.z-rect.x); float n=count>${DRUMS.n}.5||count<${DRUMS.n - 1}.5?mod(i,${DRUMS.n}.):i; vec3 c=shotAt(vec2(${DRUMS.left.toFixed(1)}+(n+f)*CELL,p.y),vec2(pointsWide,0.),vec2(0.,pointsWide));
      float light=y<0.?mix(1.26,.90,smoothstep(-.80,.0,y))*mix(.66,1.,smoothstep(-1.04,-.80,y)):mix(.60,1.02,smoothstep(.02,.34,y))*mix(1.,.84,smoothstep(.45,1.,y)); light*=mix(1.07,.93,smoothstep(0.,1.,far))*(1.05-.10*f)*(.95+.10*hash(vec2(i,3.)));
      light*=1.+(.20*(grain(p*vec2(.55,.95)+i*7.)-.5)+.16*(grain(p*vec2(.12,.34)+i*13.)-.5))/max(1.,pointsWide*.7); return code(real(c)*light*vec3(.50,.52,.54)*(1.+lit*.5)); }
    // Where the varnish shines: a soft light from the upper left, a little different on every card. It lies over card and ink alike
    vec3 shine(vec2 p){ float w=(rect.z-rect.x)/count,i=cellOf(p),f=(p.x-rect.x)/w-i,y=(p.y-MID)/TALL,h=hash(vec2(i,5.)); return vec3(1.,.93,.80)*(.016*exp(-pow((f*.55+y*.9+.62+.16*h)/.22,2.))+.006*exp(-pow((f*.5+y-.42+.2*h)/.20,2.))+.012*scratch(p,i)); }
    // Matt ink, printed on the two leaves. It has only the light that its card has there: the picture of the card, divided by its paint. In worn places the card shows through. up: how much higher this sign stands, so that the joint never hides its bar
    vec3 printed(vec3 c,sampler2D ink,vec2 p,float up){ float w=(rect.z-rect.x)/count,i=cellOf(p),k=min(rect.w-rect.y,w*2.304)/100.6; vec2 q=vec2(p.x,p.y+(5.9+up)*k),per=vec2(1./(rect.z-rect.x),-1./(rect.w-rect.y)),uv=vec2((q.x-rect.x)*per.x,1.+(q.y-rect.y)*per.y); if(uv.y<0.||uv.y>1.) return c;
      vec4 t=texture2D(ink,uv)*.4+(texture2D(ink,uv+per*vec2(.5,.25))+texture2D(ink,uv-per*vec2(.5,.25))+texture2D(ink,uv+per*vec2(-.25,.5))+texture2D(ink,uv-per*vec2(-.25,.5)))*.15; if(t.a<.004) return c;
      vec3 light=clamp(real(c)/vec3(.0277,.0247,.0205),.0,1.5); float y=p.y-MID,cover=1.-.42*worn(p,i)-.32*scratch(p,i)-.06*grain(p*.9+i*5.); cover*=smoothstep(.95,1.35,abs(y)); return mix(c,code(min(real(code(t.rgb/t.a))*1.02*mix(vec3(dot(light,vec3(.2126,.7152,.0722))),light,.5),.97)),t.a*cover*shown); }
    float turned(float t){ float k=clamp(t/.78,0.,1.),b=clamp((t-.78)/.22,0.,1.); return 3.14159265*pow(k,1.65)-.24*sin(b*3.14159265)*(1.-b); }`;
  const lifts = Array.from({ length: MOST }, () => 0), lifted = lifts.slice(), rowed = { ...shared, rect: { value: new THREE.Vector4(DRUMS.left, DRUMS.top, DRUMS.left + DRUMS.wide, DRUMS.top + DRUMS.high) }, count: { value: DRUMS.n }, shown: { value: 0 }, lit: { value: 0 }, ink: { value: none }, old: { value: none }, turns: { value: drums }, lifts: { value: lifts }, lifted: { value: lifted } };
  const row = make(quad, 3, rowed, `${SEEN} uniform vec4 rect; varying vec2 p; void main(){ p=mix(vec2(${SLOT[0]}.,${SLOT[1]}.),vec2(${SLOT[2]}.,${SLOT[3]}.),vec2(position.x+.5,.5-position.y)); gl_Position=seen(p); }`, `${LIB} ${CARD} varying vec2 p;
    void main(){ if(p.x<rect.x||p.x>=rect.z){ gl_FragColor=vec4(shot(p),1.); return; } int i=int(cellOf(p)); float t=turns[i]; vec3 k=card(p); bool low=p.y>MID; if(t>=.78||(t>0.&&!low)) k=printed(k,ink,p,lifts[i]); else k=printed(k,old,p,lifted[i]);
      bool turns_=t>0.&&t<1.&&low; if(turns_){ float a=turned(t),y=(p.y-MID)/TALL,edge=max(0.,-cos(a)); k*=1.-.70*smoothstep(.10,1.3,a)*(1.-smoothstep(edge*1.02,edge+.55,y)*(a<1.6?.65:1.)); } gl_FragColor=vec4(code(real(k)+shine(p)*(turns_?.2:1.)),1.); }`);
  const halves = make(many(MOST), 4, rowed, `${SEEN} uniform vec4 rect; uniform float count,turns[${MOST}]; attribute float n; varying vec2 p; varying float a,v; float turned(float t){ float k=clamp(t/.78,0.,1.),b=clamp((t-.78)/.22,0.,1.); return 3.14159265*pow(k,1.65)-.24*sin(b*3.14159265)*(1.-b); }
    void main(){ float t=n<count?turns[int(n)]:1.; if(t>=1.||t<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; } a=turned(t); vec2 e=vec2(position.x+.5,.5-position.y); float w=(rect.z-rect.x)/count,far=e.y*${TALL.toFixed(1)},s=a<1.5708?-1.:1.,m=rect.x+(n+.5)*w,x=m+(e.x-.5)*(w-3.2); p=vec2(x,${MID.toFixed(1)}+s*far); v=e.y;
      float k=1./(1.-far*sin(a)/${DM}./5.); vec2 q=vec2(m+(x-m)*k,${MID.toFixed(1)}-far*cos(a)*k+s*3.2*sin(a)*e.y); gl_Position=seen(q); }`, // seen straight from the front: the leaf gets shorter, and a little wider at its free edge
    `${LIB} ${CARD} varying vec2 p; varying float a,v; void main(){ float w=(rect.z-rect.x)/count,x=abs(fract((p.x-rect.x)/w)-.5)*w,far=abs(p.y-MID); vec2 q=vec2(x-(w*.5-1.7-5.5),far-(TALL-.3-5.5)); float d=length(max(q,0.))-5.5+min(max(q.x,q.y),0.),on=1.-smoothstep(-.5,.5,d/max(.6,fwidth(d))*.6); on*=smoothstep(.6,1.4,far); if(on<.01) discard;
      vec3 c=card(p),plain=c; int i=int(cellOf(p)); c=a<1.5708?printed(c,old,p,lifted[i]):printed(c,ink,p,lifts[i]); c=code(real(c)*(a<1.5708?mix(1.,.30,sin(a)):mix(1.,1.45,sin(a)*sin(a)))+shine(p)*abs(cos(a))+vec3(1.,.93,.80)*.075*exp(-pow((a-2.25+.5*far/TALL)/.24,2.))); float rim=3.2*sin(a)/(TALL*abs(cos(a))+3.2*sin(a)+.01); c=mix(c,code(real(plain)*2.2),step(1.-rim,v)); gl_FragColor=vec4(c,on); }`); halves.material.transparent = true;
  // The joint lies 12 points above the foot of the letters: there it meets no bar of any letter or number, only stems. These signs would still touch it, so they stand a little higher, in points
  const LIFT = { "-": 4, "−": 4, "–": 4, "—": 4, "+": 4, "=": 5.5, "~": 4.5, "→": 3, "·": 4, "#": 5.5, "≈": 5 };
  const lift = (cells, was) => { for (let i = 0; i < cells.length; i++) { lifts[i] = LIFT[cells[i]?.letter] ?? 0; lifted[i] = LIFT[was?.[i]?.letter] ?? 0; } };

  // ---- the ruler of the context: a thin red line of enamel lies in it as far as the context is used
  const [RX0, RY0, RX1, RY1] = [120, 1858, 3336, 1896], ruled = { ...shared, used: { value: 0 } }, ruler = make(quad, 1, ruled, `${SEEN} varying vec2 p; void main(){ p=mix(vec2(${RX0}.,${RY1 - 13}.),vec2(${RX1}.,${RY1 - 6}.),vec2(position.x+.5,.5-position.y)); gl_Position=seen(p); }`, `${LIB} varying vec2 p; uniform float used; void main(){ vec3 c=shot(p); float s=max(.6,fwidth(p.y)),d=abs(p.y-${RY1 - 9.5}),a=(1.-smoothstep(2.-s*.5,2.+s*.5,d))*step(p.x,${RX0}.+${RX1 - RX0}.*used); c=mix(c,vec3(.60,.13,.09)*(1.+.25*step(p.y,${RY1 - 9.5}-.6)),a); gl_FragColor=vec4(c,1.); }`);

  const onMove = (e) => { hand.tx = e.clientX / size[0] - 0.5; hand.ty = e.clientY / size[1] - 0.5; }, onLeave = () => { hand.tx = hand.ty = 0; }; if (!still) { addEventListener("pointermove", onMove, { passive: true }); document.documentElement.addEventListener("pointerleave", onLeave); }
  const points = ([a, b, c, d], to) => to.set((a - origin[0]) / scale, (b - origin[1]) / scale, (c - origin[0]) / scale, (d - origin[1]) / scale);
  return {
    ready: Promise.all([plateDone, glowDone, handsDone, toothDone, train.ready]), scene, camera, chalk, train, row: "cells", props: {
      context(x) { ruled.used.value = Math.min(1, Math.max(0, x || 0)); }, clock(x) { hour = x; }, knob(x) { held.knob.to = x; held.knob.own.pose.value = x; }, fast(on) { held.fast.to = on ? 1 : 0; }, stop(on) { held.stop.to = on ? 1 : 0; }, mode(i, of) { held.mode.to = of > 1 ? i / (of - 1) : 0; },
      lever(n, x, lit, asked) { const h = held[n]; h.to = x; h.own.pose.value = x; h.asked = asked ? 1 : 0; h.lit = lit ? 1 : 0; } }, pick: () => null,
    tell(e) { if (e.type === "clear" || (e.type === "pack" && e.state === "end" && e.ok !== false)) sponge = 0.5; train.tell(e); if (e.type === "signal") halt = e.red ? 1 : 0; }, // seconds in which the words that go are wiped off, not faded
    resize(W, H) { size[0] = W; size[1] = H; const a = W / H, high = a > 2.444 ? W / 2.444 : a < 1.4545 ? H / 1.2225 : a > K ? H : W / K, spare = H - high; scale = high / HIGH; origin[0] = (W - high * K) / 2; origin[1] = (spare > 0 ? spare / 2 : spare) - TOP * scale; place.value.set(scale, origin[0], origin[1]); shared.pointsWide.value = 1 / (scale * renderer.getPixelRatio()); camera.right = W; camera.bottom = H; camera.updateProjectionMatrix(); },
    update(dt, now) {
      view = now; const k = 1 - Math.exp(-5 * dt); hand.x += (hand.tx - hand.x) * k; hand.y += (hand.ty - hand.y) * k; room.material.uniforms.hand.value.set(-hand.x * 3.4 / scale, -hand.y * 2.4 / scale);
      const b = view.board, r = view.row, l = view.tasks; slate.visible = !!b; if (!r) { rowed.shown.value = 0; drums.fill(1); halves.visible = false; } little.visible = !!l?.map; // without a call the cards are blank
      if (b) { const n = Math.min(b.count, MOST), u = common; points(b.rect, u.rect.value); u.count.value = n; u.shown.value = view.shown; u.whole.value = b.whole ? 1 : 0;
        sponge = Math.max(0, sponge - dt); if (b.whole && sponge && wiping < 0 && !still) { wiping = 0; sponge = 0; trace = 1; } if (wiping >= 0) { wiping += dt / 0.6; if (wiping >= 1) wiping = -1; } else trace = Math.max(0, trace - dt / 24); u.wipe.value.set(wiping, trace); u.ink.value = b.map ?? none; u.old.value = b.old ?? none; for (let i = 0; i < n; i++) cards[i].set(b.turns[i] ?? 1, 0, 0, 0); for (const x of b.bands ?? []) for (let i = x.from; i < Math.min(x.to, n); i++) { cards[i].y = (BANDS[x.kind] ?? 1) + (x.lit ? 8 : 0) + (x.chosen ? 16 : 0); cards[i].z = x.from; cards[i].w = x.to; } }
      if (r) { const n = Math.min(r.count, MOST), u = rowed; points(r.rect, u.rect.value); u.count.value = n; u.shown.value = view.shown; u.lit.value = r.lit ? 1 : 0; u.ink.value = r.map ?? none; u.old.value = r.old ?? none; for (let i = 0; i < n; i++) drums[i] = r.turns[i] ?? 1; lift(r.cells, r.was); halves.visible = r.turns.some((t) => t < 1 && t >= 0); }
      if (l?.map) { const u = small, on = l.bands?.find((x) => x.lit); points(l.rect, u.rect.value); u.count.value = l.count; u.shown.value = view.shown; u.ink.value = l.map; u.lit.value.set(on ? on.from : -1, on ? on.to : -1); }
      const ease = still ? 1 : 1 - Math.exp(-13 * dt); for (const h of Object.values(held)) { h.own.pose.value += (h.to - h.own.pose.value) * ease; h.own.look.value.x += ((h.asked ?? 1) - h.own.look.value.x) * ease; h.own.look.value.y += ((h.lit ?? 0) - h.own.look.value.y) * ease; }
      dial.known.value += ((hour === null ? 0 : 1) - dial.known.value) * ease; if (hour !== null) dial.left.value = dial.known.value < 0.05 || still ? hour : dial.left.value + (hour - dial.left.value) * (1 - Math.exp(-4 * dt)); train.update(dt); lamp.red.value += (halt - lamp.red.value) * (still ? 1 : 1 - Math.exp(-14 * dt)); const heat = view.door?.heat ?? 0; tunnel.heat.value = heat; train.lamp = heat; lantern.visible = heat > 0.002;
      took = view.frame;
    },
    render() { train.shadow(); renderer.render(scene, camera); if (view) { view.drawn = took; for (const n of ["form", "ruler", "clock", "knob", "levers", ...(little.visible ? ["tasks"] : [])]) view.made[n] = took; } },
    dispose() { removeEventListener("pointermove", onMove); document.documentElement.removeEventListener("pointerleave", onLeave); plate.dispose(); glow.dispose(); hands.dispose(); tooth.dispose(); none.dispose(); quad.dispose(); train.dispose(); for (const m of [room, signal, lantern, slate, little, row, halves, ruler]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}

/** The teeth of the slate: one tile with four pictures of the same grain, drawn out along 0, 45, 90 and 135 degrees. The same on every start. Worked out in pieces, a tenth of a second in all. */
function teeth(n = 512, long = 7) {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), raw = new Float32Array(n * n), d = new Uint8Array(n * n * 4), m = n - 1, ways = [[1, 0], [1, -1], [0, 1], [1, 1]]; for (let i = 0; i < raw.length; i++) raw[i] = rnd();
  const soft = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) soft[y * n + x] = raw[y * n + x] * 0.4 + (raw[y * n + ((x + 1) & m)] + raw[y * n + ((x - 1) & m)] + raw[((y + 1) & m) * n + x] + raw[((y - 1) & m) * n + x]) * 0.15;
  const work = async () => { await breath(); for (const [k, [a, b]] of ways.entries()) { const out = new Float32Array(n * n), reach = a && b ? Math.round(long * 0.72) : long; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let i = -reach; i <= reach; i++) s += soft[((y + i * b) & m) * n + ((x + i * a) & m)] * (1 - Math.abs(i) / (reach + 1)); out[y * n + x] = s; } const all = Float32Array.from(out).sort(), at = (v) => { let lo = 0, hi = all.length - 1; while (lo < hi) { const c = (lo + hi) >> 1; if (all[c] < v) lo = c + 1; else hi = c; } return lo / all.length; }; const min = all[0], span = all.at(-1) - min, table = Float32Array.from({ length: 1024 }, (_, i) => at(min + (span * i) / 1023)); for (let i = 0; i < out.length; i++) d[i * 4 + k] = 255 * table[Math.round(((out[i] - min) / span) * 1023)]; await breath(); } t.needsUpdate = true; }; // every value is as common as every other
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return [t, work()];
}
