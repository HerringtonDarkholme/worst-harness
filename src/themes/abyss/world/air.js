// The world above the water, seen only when the submarine is up: the last stars, the first sun, a heavy blue swell, and the line where
// the water meets the window. Everything here follows uDawn, 0 below and 1 up.
import * as THREE from "three";
import { W } from "./water.js";

export const RISING = new THREE.Vector3(0.585, 0.052, -1).normalize(), GLASS_Z = -4.5; // where the sun comes up; the plane of the window
const n3 = (v) => `vec3(${v.toArray().map((x) => x.toFixed(5))})`;
// Height of the waves. Flat enough to forget from below; half a metre and more when we lie in them.
export const SWELL = /* glsl */ `float swell(vec2 p,float t,float k){ vec2 q=p+vec2(sin(p.y*.31+t*.4),cos(p.x*.27-t*.33))*.9; float a=sin(q.x*.42+t*.8),b=sin(q.y*.63-q.x*.21+t*1.07); return .10*a+.07*b+.035*sin(p.x*1.7+p.y*1.1+t*1.9)+k*(.17*sin(q.y*.52+q.x*.17+t*1.02)+.12*sin(q.x*.81+q.y*.34-t*1.21)+.075*(1.-abs(sin(q.x*.63-q.y*.95+t*1.1)))+.040*sin(q.y*2.3+q.x*.9+t*2.3)+.022*sin(q.x*3.9-q.y*2.1-t*2.9)); }`;
export const SKY = /* glsl */ `uniform float uSea; const vec3 RISING=${n3(RISING)};
float star(vec2 p,float s){ vec2 g=floor(p*s),f=fract(p*s)-.5; float a=fract(sin(dot(g,vec2(127.1,311.7)))*43758.5),b=fract(a*57.3),c=fract(a*91.7); vec2 o=(vec2(b,c)-.5)*.7; float big=pow(fract(a*173.3),7.); return step(.80,a)*(.18+2.4*big)*smoothstep(.07+.09*big,.0,length(f-o))*(.72+.28*sin(uTime*(1.5+3.*b)+a*90.)); }
vec3 sky(vec3 d,float stars){ float y=max(d.y,0.),g=max(dot(d,RISING),0.),az=max(dot(normalize(d.xz),normalize(RISING.xz)),0.),near=pow(az,11.); vec2 p=vec2(atan(d.x,-d.z),y);
  vec3 c=mix(vec3(.030,.165,.300),vec3(.010,.058,.165),smoothstep(.0,.13,y)); c=mix(c,vec3(.0035,.014,.055),smoothstep(.10,.42,y)); // night above, teal towards the sea
  c+=vec3(.90,.30,.13)*exp(-y*11.)*(.07+.62*near)+vec3(.26,.10,.15)*exp(-y*5.5)*(.05+.62*near); c+=vec3(1.5,.74,.28)*(pow(g,26.)*.20+pow(g,140.)*.42+pow(g,900.)*2.0)+vec3(16.,9.5,4.6)*smoothstep(.99952,.99976,g);
  if(stars>.01){ float dark=smoothstep(.055,.24,y)*(1.-.92*pow(az,7.)),band=exp(-pow((p.x*.62+y*1.5-.02)*3.0,2.)),dust=texture2D(tNoise,p*vec2(.45,.9)+.3).r,fine=texture2D(tNoise,p*vec2(1.9,3.1)).g; c+=dark*stars*(vec3(.80,.92,1.10)*(star(p,34.)+star(p+3.1,61.)*.8+star(p+7.7,120.)*(.35+band*1.3))*1.5+vec3(.075,.105,.19)*band*smoothstep(.30,.68,dust*.7+fine*.3)*1.25+vec3(.10,.045,.10)*band*smoothstep(.45,.72,fine)*.6); }
  // two decks of cloud: long feathers high up that have caught the sun, and a dark bank with a burning edge on the horizon
  vec2 q=vec2(p.x*.55+y*.4,y*2.6)+uTime*vec2(.0011,0.); float f=texture2D(tNoise,q*vec2(.9,1.6)).r*.6+texture2D(tNoise,q*vec2(3.1,7.)+.2).g*.4,wisp=smoothstep(.50,.74,f)*smoothstep(.045,.12,y)*smoothstep(.55,.2,y); c=mix(c,mix(vec3(.050,.085,.17),vec3(1.05,.44,.26),near*.85+.10*exp(-y*6.)),wisp*(.30+.45*near));
  float r=texture2D(tNoise,vec2(p.x*.75+uTime*.0009,.31)).r*.62+texture2D(tNoise,vec2(p.x*3.1,y*2.2+.7)).g*.26+texture2D(tNoise,vec2(p.x*9.,y*7.)).b*.12,top=(r-.36)*.27,bank=smoothstep(top,top-.016,y)*smoothstep(-.02,.012,y),edge=smoothstep(.022,.0,abs(y-top+.006)); c=mix(c,vec3(.030,.072,.125)+vec3(.42,.15,.08)*near*exp(-y*22.),bank*.86)+vec3(1.7,.72,.26)*edge*bank*(near*near*1.1+.02); return c; }
${SWELL}
float waves(vec2 p){ return swell(p,uTime,uDawn); }
vec3 glass(vec3 e,vec3 d){ return e+d*((${GLASS_Z.toFixed(2)}-e.z)/min(d.z,-.12)); }
bool above(vec3 e,vec3 d){ vec3 g=glass(e,d); return uDawn>.004&&g.y>uSea+waves(g.xz); }
// The sea from above: blue glass that holds the sky, green light in the thin crests, a road of sparks to the sun.
vec3 topside(vec3 p,vec3 d,float l){ float e=.02+l*.006,h=waves(p.xz); vec2 s=vec2(waves(p.xz+vec2(e,0.))-h,waves(p.xz+vec2(0.,e))-h)/e*(1.-smoothstep(50.,170.,l)); vec2 q=p.xz; float a=.20/(1.+l*.045); for(int i=0;i<4;i++){ vec2 u=q*.045+uTime*vec2(.011,-.008)*(1.+float(i)*.5); float k=.0045,o=texture2D(tNoise,u).r; s+=a*vec2(texture2D(tNoise,u+vec2(k,0.)).r-o,texture2D(tNoise,u+vec2(0.,k)).r-o)/k*.55; q=mat2(1.7,1.5,-1.5,1.7)*q; a*=.50; }
  vec3 n=normalize(vec3(-s.x,1.,-s.y)),f=reflect(d,n); f.y=abs(f.y)+.012; float fr=.022+.978*pow(1.-max(dot(-d,n),0.),5.); fr*=1.-.35*smoothstep(4.,60.,l); vec3 body=vec3(.0022,.030,.062)+vec3(.012,.23,.26)*smoothstep(.02,.52,h+.10)*(.30+.9*pow(max(dot(normalize(d.xz),normalize(RISING.xz)),0.),3.))*exp(-l*.03);
  vec3 c=mix(body,min(sky(normalize(f),0.),vec3(2.6)),fr); vec3 hv=normalize(RISING-d); float gl=pow(max(dot(n,hv),0.),420.)*smoothstep(1.5,9.,l); c+=vec3(7.,3.9,1.7)*gl*(.5+.9*texture2D(tNoise,p.xz*.9+uTime*.11).a);
  float foam=smoothstep(.60,.80,texture2D(tNoise,p.xz*.11+uTime*.006).g*.62+texture2D(tNoise,p.xz*.62-uTime*.012).b*.45)*smoothstep(.16,.42,h); c+=vec3(.20,.30,.38)*foam*exp(-l*.035)*.8; return mix(c,sky(normalize(vec3(d.x,.012,d.z)),0.),1.-exp(-l*.0065)); }`;

/** Sea birds over the swell. */
export function buildBirds(scene) {
  const n = 7, g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.13, 0, 0, 0.16, 0.5, 0, 0.02, 1.15, 0, 0.12, 0, 0, -0.13, 0, 0, 0.16, -0.5, 0, 0.02, -1.15, 0, 0.12], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 4, 6, 5, 6, 7, 5]); g.instanceCount = n; const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(s, 4));
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: W, side: THREE.DoubleSide, transparent: true, vertexShader: `attribute vec4 aSeed; uniform float uTime; varying float vD; void main(){ float t=uTime*(.045+.02*aSeed.x)+aSeed.y*6.283,b=uTime*(5.5+2.*aSeed.z)+aSeed.w*9.,glide=smoothstep(-.2,.6,sin(uTime*.7+aSeed.x*30.)); vec3 p=position; float f=sin(b)*.55*(1.-.8*glide)+.16; p.y+=abs(p.x)*f-step(.9,abs(p.x))*.10; vec3 c=vec3(sin(t)*19.+2.,4.2+aSeed.z*4.5+sin(t*2.7)*.8,-27.-aSeed.w*16.+cos(t)*7.); float w=atan(-sin(t)*7.,cos(t)*19.); vec2 r=vec2(cos(w+1.571),sin(w+1.571)); p.xz=mat2(r.x,r.y,-r.y,r.x)*p.xz; p.y+=p.x*.25; vD=1.; gl_Position=projectionMatrix*viewMatrix*vec4(c+p*.62,1.); }`, fragmentShader: "uniform float uDawn; void main(){ gl_FragColor=vec4(.012,.022,.045,smoothstep(.8,1.,uDawn)*.92); }" })); o.frustumCulled = false; o.renderOrder = 8; scene.add(o); return o;
}
