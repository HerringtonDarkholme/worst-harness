// The water: its light, colour and haze, and the one material everything under it is made of. All lamps are uniforms, so nothing
// is ever recompiled. Positions are metres in the frame of the submarine; uDrop moves the world up as the submarine sinks.
import * as THREE from "three";
import rockTile from "../../../../assets/abyss/ocean-rock.webp";
import siltTile from "../../../../assets/abyss/ocean-silt.webp";
import steelColor from "../../../../assets/abyss/ocean-steel-c.webp";
import steelNormal from "../../../../assets/abyss/ocean-steel-n.webp";

export const HEIGHT = 270, DRONES = 8, GLOWS = 16, COLUMNS = 16; // from the bottom frame to the surface; lamps; soft round lights; columns of bubbles
export const picture = (url, { color = false, tile = true } = {}) => { const t = new THREE.TextureLoader().load(url); t.wrapS = t.wrapT = tile ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };

const U = (value) => ({ value }), list = (n, make) => Array.from({ length: n }, make), v3 = () => new THREE.Vector3();
export const W = {
  uTime: U(0), uDrop: U(0), uDeep: U(0), uDawn: U(0), uSpeed: U(0), uSun: U(new THREE.Color()), uHaze: U(new THREE.Color()), uAbove: U(new THREE.Color()), uBelow: U(new THREE.Color()), uExt: U(v3()), uShafts: U(1), uCaust: U(1), uBio: U(0), uUnder: U(0), uFlood: U(new THREE.Vector4(0, 0, -1, 0)), uHit: U(0), uSurf: U(1e3),
  uLampP: U(v3()), uLampD: U(new THREE.Vector3(0, 0, -1)), uLamp: U(1), uDroneP: U(list(DRONES, () => new THREE.Vector4())), uDroneD: U(list(DRONES, v3)), uGlowP: U(list(GLOWS, () => new THREE.Vector4())), uGlowC: U(list(GLOWS, () => new THREE.Color())), uSonar: U(new THREE.Vector4(0, 0, 0, 0)), uPing: U(0), uFlip: U(1), uCol: U(list(COLUMNS, () => new THREE.Vector4())), // -1: the seabed is laid out the other way round; the foot of every column and how much rises there
  uGather: U(0), uFlee: U(0), uCrew: U(0), uOpen: U(0), uVent: U(0), uGlitter: U(0), // the mood of the sea, see ocean.js
  uCheer: U(new THREE.Vector2()), // the ring of light when a task is done: radius, strength
 
  tNoise: U(null), tCaustic: U(null), tRock: U(picture(rockTile)), tSilt: U(picture(siltTile)), tSteelC: U(picture(steelColor, { color: true })), tSteelN: U(picture(steelNormal)),
};
export const SUN = new THREE.Vector3(0.27, 0.285, -0.90).normalize(), LIGHT = new THREE.Vector3(0.14, 0.86, -0.30).normalize(); // where the sun stands in the picture; how its light falls on things

// Two small tiles drawn once on the GPU: smooth noise (four channels) and a caustic net.
const TILE = `varying vec2 vUv; uniform float uKind; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p,float w,float s){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h(mod(i,w)+s),h(mod(i+vec2(1.,0.),w)+s),f.x),mix(h(mod(i+vec2(0.,1.),w)+s),h(mod(i+1.,w)+s),f.x),f.y); }
float f(vec2 u,float w,float s){ float v=0.,a=.5; for(int i=0;i<6;i++){ v+=a*n(u*w,w,s); w*=2.; a*=.5; s+=7.; } return v; }
void main(){ if(uKind<.5){ gl_FragColor=vec4(f(vUv,4.,0.),f(vUv,4.,31.),f(vUv,8.,63.),n(vUv*32.,32.,9.)); return; }
  vec2 q=vUv*12.5663706; vec2 p=q-250.,i=p; float c=1.; for(int k=0;k<5;k++){ float t=3.7*(1.-3.5/float(k+1)); i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005))); }
  c=1.17-pow(c/5.,1.4); gl_FragColor=vec4(vec3(pow(abs(c),8.)),1.); }`;
export function drawTiles(renderer) {
  const scene = new THREE.Scene(), cam = new THREE.Camera(), m = new THREE.ShaderMaterial({ uniforms: { uKind: U(0) }, vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: TILE, depthTest: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; scene.add(q);
  const was = renderer.getRenderTarget();
  for (const [i, name] of ["tNoise", "tCaustic"].entries()) { const rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false }); m.uniforms.uKind.value = i; renderer.setRenderTarget(rt); renderer.render(scene, cam); W[name].value = rt.texture; }
  renderer.setRenderTarget(was); q.geometry.dispose(); m.dispose();
}

export const HEAD = /* glsl */ `
uniform float uFlip,uSurf,uTime,uDrop,uDeep,uDawn,uShafts,uCaust,uBio,uHit,uLamp,uPing; uniform vec3 uSun,uHaze,uAbove,uBelow,uExt,uLampP,uLampD; uniform vec2 uCheer; uniform float uUnder; uniform vec4 uFlood; uniform vec4 uDroneP[${DRONES}],uGlowP[${GLOWS}],uSonar; uniform vec3 uDroneD[${DRONES}],uGlowC[${GLOWS}];
uniform sampler2D tNoise,tCaustic,tRock,tSilt; const vec3 LIGHT=vec3(${LIGHT.toArray().map((x) => x.toFixed(4))}),SUN=vec3(${SUN.toArray().map((x) => x.toFixed(4))});
// Light that the water itself sends along direction d. The middle and left stay smooth, for the text.
// The sun through the water: a blazing core, a halo that bleaches the water round it, and shafts that sweep slowly.
vec3 sunlight(vec3 d){ if(uShafts<.004) return vec3(0.); float s=max(dot(d,SUN),0.); vec3 c=vec3(.03,.80,1.)*.11*pow(s,9.)+vec3(.40,1.,1.)*.22*pow(s,60.)+vec3(1.,1.15,1.05)*.42*pow(s,230.)+vec3(1.25,1.2,1.05)*2.6*pow(s,1000.); c*=1.-.93*uDeep*uDeep*uDeep;
  vec3 u=normalize(cross(SUN,vec3(1.,0.,0.))),v=cross(SUN,u); float a=atan(dot(d,u),dot(d,v)); float w1=textureLod(tNoise,vec2(a*.62+uTime*.0042,uTime*.0035),0.).r,w2=textureLod(tNoise,vec2(a*1.9-uTime*.006,.4+uTime*.003),0.).g,w3=textureLod(tNoise,vec2(a*4.6+uTime*.004,.8),0.).r;
  float far=smoothstep(.52,.985,s),e=.13*(1.-far)*(1.-far)+.012; // edges go soft with the way down
  float w4=textureLod(tNoise,vec2(a*.31-uTime*.003,.63),0.).g,wide=smoothstep(.44-e,.68+e,w1),thin=smoothstep(.54-e,.60+e,w2)*smoothstep(.36,.60,w1+.08)*(.35+1.5*smoothstep(.36,.62,w4)),hair=smoothstep(.56-e*.6,.62+e*.6,w3)*smoothstep(.40,.60,w4);
  c+=vec3(.16,.92,1.)*(wide*.10+thin*.25+hair*.20)*(.08+.92*far*far)*mix(1.,smoothstep(1.,.90,s),uDeep)*smoothstep(-.42,.30,d.y); return c*uSun*uShafts; }
// Light that the water itself sends along direction d. The middle and left stay smooth, for the text.
vec3 haze(vec3 d){ float up=d.y+.02; vec3 c=mix(uHaze,uAbove,smoothstep(.0,.40,up)); c=mix(c,uBelow,smoothstep(.21,-.06,up)); float side=d.x/max(.2,-d.z+.2); c*=1.-.55*smoothstep(.34,1.1,abs(side)); c+=sunlight(d);
  if(uUnder>.002){ float w=side-.50-.06*sin(uTime*.13),coil=.12*sin(side*3.4-uTime*.22)+.05*sin(side*7.+uTime*.3)-.13,band=smoothstep(.075,.02,abs(d.y-coil*.9))*smoothstep(1.1,.2,abs(w)); float deep=exp(min(0.,-(d.y+.24))*7.5); c=mix(c,vec3(.004,.24,.30),.8*deep*exp(-w*w*1.4)*min(1.,uUnder)); c+=(vec3(1.15,.86,.34)*exp(-w*w*9.)*.62*deep+vec3(.03,.42,.34)*exp(-w*w*1.6)*.55)*deep*uUnder*(1.-.62*band); } // a goal: light far below, and coils that move across it
  if(uFlood.w>.002){ float q=max(dot(d,uFlood.xyz),0.); c=mix(c,vec3(.004,.085,.150),uFlood.w*(.45+.30*q*q)); c+=(vec3(1.15,.72,.26)*(.07*pow(q,9.)+.22*pow(q,60.))+vec3(.0,.13,.12)*q*q)*uFlood.w; }
  c+=uHaze*smoothstep(.72,1.,uDeep)*vec3(.4,1.1,1.)*1.0*exp(-pow((side*uFlip-.6)*1.6,2.)-pow((d.y+.03)*5.5,2.)); // glow behind the wreck
  if(uDeep>.78){ float x=side*uFlip-.23-d.y*.10,b=texture2D(tNoise,vec2(side*.9+uTime*.004,uTime*.004)).g; c+=vec3(.010,.105,.19)*smoothstep(.78,1.,uDeep)*exp(-x*x*22.)*smoothstep(-.12,.10,d.y)*(.40+.95*smoothstep(.34,.70,b)); } // a last pale shaft stands on it
  return c; }
vec3 clear(float dist){ return exp(-uExt*dist); }
vec3 through(vec3 c,vec3 p,vec3 eye){ vec3 r=p-eye; float l=length(r); return c*clear(l)+haze(r/l)*(1.-exp(-l*mix(.0150,.0115,uDeep))); }
float caustic(vec3 p){ vec2 q=(p.xz-LIGHT.xz/LIGHT.y*(p.y-uDrop))*.085; float a=texture2D(tCaustic,q+uTime*vec2(.013,.009)).r,b=texture2D(tCaustic,q*1.31+vec2(.37)-uTime*vec2(.011,-.012)).r; float k=min(a,b); return k*k*9.; }
// Warm and cold lamps, soft lights and the sonar ring, without the surface colour.
vec3 lamps(vec3 p,vec3 n,float wrap,out vec3 shine,vec3 v,float gloss){ vec3 sum=vec3(0.); shine=vec3(0.); vec3 l; float d,k,h;
  l=uLampP-p; d=length(l); l/=d; k=uLamp*smoothstep(.88,.985,dot(-l,uLampD))*smoothstep(5.,19.,d)/(1.+d*d*.0035); if(k>.001){ vec3 c=vec3(.78,.95,1.)*k*clear(d)*1.7; sum+=c*max((dot(n,l)+wrap)/(1.+wrap),0.); h=max(dot(n,normalize(l+v)),0.); shine+=c*pow(h,gloss); }
  for(int i=0;i<${DRONES};i++){ vec4 q=uDroneP[i]; if(q.w<.002) continue; l=q.xyz-p; d=length(l); if(d>34.) continue; l/=d; k=q.w*(smoothstep(.72,.95,dot(-l,uDroneD[i]))+.05)/(.10+d*d*.045); vec3 c=vec3(1.,.60,.26)*k*exp(-d*vec3(.05,.045,.06)); sum+=c*max((dot(n,l)+wrap)/(1.+wrap),0.); h=max(dot(n,normalize(l+v)),0.); shine+=c*pow(h,gloss); }
  for(int i=0;i<${GLOWS};i++){ vec4 q=uGlowP[i]; if(q.w<.002) continue; l=q.xyz-p; d=length(l); if(d>22.) continue; sum+=uGlowC[i]*q.w*(max(dot(n,l/d),0.)*.8+.2)/(.3+d*d)*exp(-d*.06); }
  if(uPing>.003){ d=distance(p,uSonar.xyz); float f=uSonar.w-d; k=uPing*(exp(-f*f*.9)*1.6+exp(-max(f,0.)*.32)*step(0.,f)*.25); sum+=vec3(.08,.62,1.)*k*(.35+.65*max(dot(n,normalize(uSonar.xyz-p)),0.)); }
  if(uCheer.y>.003){ d=distance(p,vec3(0.,-1.,-3.)); float f=uCheer.x-d,h=texture2D(tNoise,p.xz*.05+p.y*.03).r; k=uCheer.y*mix(.5,5.,smoothstep(8.,28.,d))*(exp(-f*f*.10)*1.5+exp(-max(f,0.)*.16)*step(0.,f)*.45)*smoothstep(3.,9.,d); sum+=mix(vec3(.04,.85,.72),vec3(.20,.50,1.),smoothstep(.4,.6,h))*k*(.45+.75*max(dot(n,normalize(vec3(0.,-1.,-3.)-p)),0.)); }
  return sum; }
vec3 lit(vec3 p,vec3 eye,vec3 n,vec3 alb,float sky,float occ,float gloss,float spec,float wrap){ vec3 v=normalize(eye-p),shine,near=exp(uExt*clamp(p.y,-20.,30.)); float s=max((dot(n,LIGHT)+wrap)/(1.+wrap),0.)*smoothstep(.10,.6,sky);
  vec3 c=uSun*near*(sky*.85+.06*occ+(uCaust>.01?s*uCaust*(.45+caustic(p)*3.2):0.))+uHaze*occ*(.18+.63*uDeep); vec3 q=lamps(p,n,wrap,shine,v,gloss); float rim=pow(1.-max(dot(n,v),0.),4.);
  if(uDeep>.78){ vec2 g=(p.xz-vec2(14.*uFlip,-60.))/vec2(21.,17.); float net=caustic(p*.55+vec3(0.,uDrop*.45,0.)); c+=vec3(.05,.42,.60)*smoothstep(.78,1.,uDeep)*(exp(-dot(g,g))*1.7+.10)*sky*(.55+net*.9); } // the pool of light below that shaft
  vec3 edge=uSun*near*vec3(.45,1.,1.)*pow(1.-max(dot(n,v),0.),2.5)*smoothstep(.05,.75,n.y)*smoothstep(.2,.7,sky)*(1.-uDeep*.75)*.30; return edge+alb*(c+q*mix(.45,1.,occ))+shine*spec+spec*occ*(uAbove*.7+uSun*.3)*(rim*.8+.05)*smoothstep(-.5,.7,n.y); }
`;
const VERT = (o) => /* glsl */ `
${o.light ? "attribute vec2 _light;" : ""} ${o.uv ? "varying vec2 vUv;" : ""} varying vec3 vP,vN,vO; varying vec2 vL; uniform float uTime,uDrop,uDeep,uSpeed; ${o.head ?? ""}
void shape(inout vec3 p,inout vec3 n){ ${o.shape ?? ""} }
void main(){ vec3 p=position,n=normal; vL=${o.light ? "_light" : "vec2(1.)"}; ${o.uv ? "vUv=uv;" : ""} shape(p,n); mat4 M=modelMatrix;
#ifdef USE_INSTANCING
  M=M*instanceMatrix;
#endif
  vec4 q=M*vec4(p,1.); mat3 R=mat3(M); vec3 s=vec3(dot(R[0],R[0]),dot(R[1],R[1]),dot(R[2],R[2])); ${o.place ?? ""} vP=q.xyz; vO=${o.fixed ?? "q.xyz-vec3(0.,uDrop,0.)"}; vN=R*(n/s); gl_Position=projectionMatrix*viewMatrix*q; }`;
const FRAG = (o) => /* glsl */ `
varying vec3 vP,vN,vO; varying vec2 vL; ${o.uv ? "varying vec2 vUv;" : ""} ${HEAD} ${o.fhead ?? ""}
float tri(sampler2D t,vec3 p,inout vec3 n,float k){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; vec3 x=texture2D(t,p.zy).rgb,y=texture2D(t,p.xz).rgb,z=texture2D(t,p.xy).rgb; vec2 a=(x.xy*2.-1.)*k,b=(y.xy*2.-1.)*k,c=(z.xy*2.-1.)*k; n=normalize(n+w.x*vec3(0.,a.y,a.x)+w.y*vec3(b.x,0.,-b.y)+w.z*vec3(c.xy,0.)); return x.z*w.x+y.z*w.y+z.z*w.z; }
vec3 bump(sampler2D t,vec2 uv,vec3 n,float k){ vec3 dp=dFdx(vP),dq=dFdy(vP); vec2 a=dFdx(uv),b=dFdy(uv); vec3 px=cross(dq,n),py=cross(n,dp),T=px*a.x+py*b.x,B=px*a.y+py*b.y; float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); vec2 q=(texture2D(t,uv).xy*2.-1.)*k; return normalize(n+(T*q.x+B*q.y)*m); }
void main(){ vec3 n=normalize(vN); ${o.side === THREE.DoubleSide ? "if(!gl_FrontFacing) n=-n;" : ""} vec3 alb=vec3(.3),emi=vec3(0.),n0=n; float sky=vL.x,occ=vL.y,gloss=24.,spec=.12,wrap=0.,alpha=1.; ${o.frag ?? ""}
  vec3 e=normalize(cameraPosition-vP); sky*=clamp(1.+1.25*(n.y-n0.y)+.35*dot(n-n0,LIGHT),.12,2.2); occ*=clamp(1.+1.1*dot(n-n0,normalize(e+vec3(.3,.35,0.))),.15,1.9); // the baked light answers to the fine relief as well
  gl_FragColor=vec4(through(lit(vP,cameraPosition,n,alb,sky,occ,gloss,spec,wrap)+emi,vP,cameraPosition),alpha); ${o.post ?? ""}
  if(uDawn>.004&&vP.y>uSurf&&cameraPosition.y+(vP.y-cameraPosition.y)*4.6/max(4.6,cameraPosition.z-vP.z)>uSurf){ ${o.air ? "vec3 r=vP-cameraPosition; float l=length(r); if(vP.x>-6.) discard; float up=max(r.y/l,0.); vec3 air=mix(vec3(.105,.20,.32),vec3(.014,.066,.165),smoothstep(.0,.22,up)); gl_FragColor.rgb=mix(alb*(.10+.90*max(n.y,0.))*vec3(.05,.10,.20)*(.3+.7*occ)+vec3(1.3,.52,.20)*dot(alb,vec3(.33))*pow(max(dot(n,normalize(vec3(.80,.16,-.30))),0.),1.5)*1.6*(.3+.7*sky),air,1.-exp(-l*.0085));" : "discard;"} } // out of the water: rock stands in the dusk, nothing else does\n }`;

/** Everything solid in the water. o: { air (stays above the surface), light, uv, head, shape, place, fixed, fhead, frag, post, uniforms, side, transparent } */
export function wet(o = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...W, ...o.uniforms }, vertexShader: VERT(o), fragmentShader: FRAG(o), side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, depthWrite: !o.transparent });
}

const lerpColor = (out, stops, t) => { const x = Math.min(Math.max(t, 0), 0.9999) * (stops.length - 1), i = Math.floor(x), f = x - i, a = stops[i], b = stops[i + 1]; return out.setRGB(...a.map((q, k) => q + (b[k] - q) * f)); };
// Nine stops from just below the surface to the seabed: sunlit water, twilight from the third, midnight from the fifth, darkest at the seventh,
// and a little light again where the bottom has its own.
const SUNS = [[1.05, 1.75, 1.90], [0.76, 1.44, 1.62], [0.46, 1.08, 1.34], [0.23, 0.70, 1.00], [0.105, 0.38, 0.68], [0.050, 0.20, 0.42], [0.026, 0.115, 0.27], [0.030, 0.125, 0.28], [0.070, 0.285, 0.53]];
const HAZES = [[0.0060, 0.150, 0.420], [0.0075, 0.147, 0.408], [0.0090, 0.141, 0.385], [0.0100, 0.115, 0.322], [0.0095, 0.083, 0.240], [0.0080, 0.054, 0.165], [0.0065, 0.038, 0.122], [0.0070, 0.039, 0.120], [0.0098, 0.055, 0.148]];
const ABOVES = [[0.0020, 0.270, 0.640], [0.0035, 0.252, 0.602], [0.0065, 0.224, 0.540], [0.0090, 0.165, 0.412], [0.0095, 0.110, 0.288], [0.0085, 0.066, 0.186], [0.0065, 0.043, 0.128], [0.0070, 0.045, 0.130], [0.010, 0.067, 0.187]];
const BELOWS = [[0.0060, 0.022, 0.078], [0.0060, 0.021, 0.074], [0.0065, 0.020, 0.068], [0.0070, 0.019, 0.060], [0.0070, 0.017, 0.050], [0.0060, 0.013, 0.038], [0.0055, 0.012, 0.034], [0.0065, 0.016, 0.042], [0.0080, 0.022, 0.053]];
/** Colours for the present depth, 0 just below the surface to 1 at the bottom. */
export function tint(v, dawn) {
  lerpColor(W.uSun.value, SUNS, v); lerpColor(W.uHaze.value, HAZES, v); lerpColor(W.uAbove.value, ABOVES, v); lerpColor(W.uBelow.value, BELOWS, v);
  if (dawn > 0) { const k = dawn * (1 - v); W.uSun.value.lerp(new THREE.Color(0.62, 0.80, 0.86), 0.6 * k); W.uAbove.value.lerp(new THREE.Color(0.012, 0.16, 0.30), 0.7 * k); W.uHaze.value.lerp(new THREE.Color(0.006, 0.105, 0.20), 0.7 * k); }
  const s = THREE.MathUtils.smoothstep; W.uExt.value.set(0.046, 0.0235, 0.0165).multiplyScalar(1.05 - 0.45 * v); W.uShafts.value = (1 - 0.30 * v) * (1 - 0.97 * s(v, 0.28, 0.66)) + 0.17 * s(v, 0.86, 1); W.uCaust.value = 1 - s(v, 0.12, 0.52); W.uBio.value = s(v, 0.30, 0.68) * (1.35 - 0.35 * s(v, 0.86, 1)); W.uDeep.value = v; W.uDawn.value = dawn;
}
/** Mean light of the sea in front of the glass, linear. */
export function meanLight(out) { const q = (k) => W.uHaze.value[k] * 0.45 + W.uAbove.value[k] * 0.35 + W.uBelow.value[k] * 0.2 + W.uSun.value[k] * W.uShafts.value * 0.07 + W.uFlood.value.w * { r: 0.045, g: 0.05, b: 0.04 }[k]; out.setRGB(q("r"), q("g"), q("b")); const up = THREE.MathUtils.smoothstep(W.uDawn.value, 0.7, 1) * (1 - W.uDeep.value); return up ? out.lerp(new THREE.Color(0.060, 0.155, 0.27), up) : out; }
