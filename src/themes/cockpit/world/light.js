// One light rig, in GLSL, shared by every surface outside the car. The street lamps repeat every 30 m, so their
// light and their reflections are worked out in closed form and slide over paint and steel as the road scrolls.
import * as THREE from "three";
import { NOISE } from "../shaders.js";

export const HULLS = 8, LAMP_STEP = 30, LAMPS_X = [-4.5, 8.1];

export const createRig = (shared) => ({
  ...shared, uTunnel: { value: 0 }, uLights: { value: 0 }, uTube: { value: new THREE.Vector2(-9999, -9998) }, uBlast: { value: new THREE.Vector4(0, 0, 0, 0) }, uBlastTint: { value: new THREE.Color(1, 0.47, 0.17) },
  uCar: { value: 0 }, uSpill: { value: new THREE.Color(0, 0, 0) }, uGore: { value: new THREE.Vector2(9998, 9999) }, uClear: { value: 0 }, uBuzz: { value: 0 }, uDull: { value: 0 }, // our place across the road, the light our casts add to the lamps, a gap in the right wall, clean air after a tunnel, failing neon, colours taken back for the screen in the dash
  uTails: { value: Array.from({ length: HULLS }, () => new THREE.Vector4(0, 0, 999, 0)) }, // x, y, z, strength
  uHulls: { value: Array.from({ length: HULLS }, () => new THREE.Vector4(0, 999, 1, 2)) }, // x, z, half width, half length
});

export const RIG = /* glsl */ `
uniform float uScroll,uBend,uTime,uSpeed,uWet,uTunnel,uLights,uCar,uClear,uBuzz,uDull; uniform vec2 uTube,uGore; uniform vec3 uBlastTint,uSpill; uniform vec4 uBlast, uTails[${HULLS}], uHulls[${HULLS}];
const vec3 SODIUM=vec3(1.,.57,.27), HAZE=vec3(.046,.032,.030);
float tube(float z){ return smoothstep(uTube.x-1.5,uTube.x+1.5,z)*smoothstep(uTube.y+1.5,uTube.y-1.5,z); }
// The gap in the right wall where a slip road meets ours: 0 closed, 1 open. It flares out with the distance from our lanes.
float gore(float x,float z){ float w=max(x-10.3,0.)*5.; return smoothstep(uGore.x-w,uGore.x-w+7.,z)*smoothstep(uGore.y+w,uGore.y+w-7.,z); }`;

// Three octaves are enough at night, and this runs on nearly every pixel.
const QUICK = NOISE.replace("i<5", "i<3").replace("return v; }", "return v*1.107; }");

export const LIGHT = /* glsl */ `${QUICK}${RIG}
float sq(float x){ return x*x; }
// Everything below takes p in straight-road space, before the bend.
vec3 lampLight(vec3 p,vec3 n){ float o=mod(p.z-uScroll+15.,30.)-15., e=0.; for(int i=0;i<4;i++){ vec3 l=vec3((i<2?-4.5:8.1)-p.x,8.8-p.y,(i==0||i==2)?-o:(o>0.?30.:-30.)-o); float d=dot(l,l); l/=sqrt(d); e+=max(dot(n,l)*.9+.1,0.)*smoothstep(.04,.5,l.y)/(d+1.); } return SODIUM*168.*e; }
vec3 ownLight(vec3 p,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<2;i++){ vec3 l=vec3((i==0?-.68:.68)+uCar,.66,-2.2)-p; float d=max(l.z,.5); vec2 a=-l.xy/d-vec2(.045,0.); float cut=mix(.035,1.,smoothstep(.022,-.012,a.y-max(a.x,0.)*.16)); s+=exp(-sq(a.x/.34))*exp(-sq(a.y/.17))*cut*max(dot(n,normalize(l)),0.)/(d*d+6.); } return s*(vec3(1.,.95,.86)*250.*uLights+uSpill*150.); }
vec3 tailLight(vec3 p,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<${HULLS};i++){ vec4 t=uTails[i]; if(t.w<=0.) break; vec3 l=t.xyz-p; float d=dot(l,l); l/=sqrt(d); s+=max(dot(n,l)*.8+.2,0.)*smoothstep(-.5,.5,p.z-t.z+.5)*t.w*1.5/(d+1.1); } return s*vec3(1.,.055,.022); }
vec3 blastLight(vec3 p,vec3 n){ vec3 b=uBlast.xyz-p; float bd=dot(b,b); return uBlastTint*uBlast.w*max(dot(n,b/sqrt(bd))*.8+.2,0.)/(bd+10.); }
vec3 ambient(vec3 n,float t){ return mix(mix(vec3(.034,.022,.014),vec3(.046,.036,.036),n.y*.5+.5),mix(vec3(.30,.26,.20),vec3(.72,.65,.52),abs(n.y)*.6+.3),t); }
vec3 lightAt(vec3 p,vec3 n,float ao){ float t=tube(p.z); return lampLight(p,n)*(1.-t)*mix(.35,1.,ao)+ambient(n,t)*ao+ownLight(p,n)+tailLight(p,n)+blastLight(p,n); }
// What a reflective surface at p sees along r. ro widens it.
vec3 night(vec3 p,vec3 r,float ro){
  float up=max(r.y,0.), t=tube(p.z); vec3 c=mix(vec3(.066,.041,.036),vec3(.006,.007,.012),smoothstep(0.,.5,up)); float az=atan(r.x,-r.z), sil=.10+.20*noise(vec2(az*7.,1.)), e=.015+ro*.25, mass=smoothstep(sil+e,sil-e,r.y);
  c=mix(c,vec3(.013,.010,.010),mass*.85); float w=step(.80,hash(floor(vec2(az*46.,r.y*60.))))*smoothstep(.0,.03,r.y); c+=mass*mix(w,.2,smoothstep(.05,.3,ro))*vec3(.20,.14,.085); c=mix(c,vec3(.020,.013,.009),smoothstep(.02+ro*.2,-.03-ro*.2,r.y));
  if(r.y>.015&&t<1.){ float k=(8.8-p.y)/r.y; vec3 q=p+r*k; float z=mod(q.z-uScroll+15.,30.)-15., s=sq(ro*k*1.1+.012*k)+.004; float l=0.; for(int i=0;i<2;i++){ float x=q.x-(i==0?-4.5:8.1); l+=exp(-x*x/(.16+s)-z*z/(.03+s))*sqrt(.16*.03)/sqrt((.16+s)*(.03+s)); l+=.0022*exp(-x*x/(1.5+s)-z*z/(2.+s)); } c+=vec3(1.,.64,.34)*34.*l*exp(-k*.012)*(1.-t); }
  if(t>0.){ float a=atan(r.x,max(r.y,.001)); vec3 n=vec3(.20,.18,.145)*(.5+.7*up)+vec3(1.,.93,.78)*3.4*smoothstep(.06+ro,.02,abs(abs(a)-.42))*step(0.,r.y); c=mix(c,n,t); }
  for(int i=0;i<${HULLS};i++){ vec4 q=uTails[i]; if(q.w<=0.) break; vec3 l=q.xyz-p; float d=length(l); if(p.z<q.z+.2) continue; c+=vec3(1.,.06,.025)*q.w*.9*exp((dot(l/d,r)-1.)/(.0025+ro*ro*.6))*(.012/(.012+ro*ro*.6))*9./(9.+d*d); }
  return c; }
vec3 shade(vec3 p,vec3 n,vec3 v,vec3 alb,float ro,float metal,float ao){
  float f=pow(1.-max(dot(n,v),0.),5.); vec3 f0=mix(vec3(.04),alb,metal), F=f0+(max(vec3(1.-ro),f0)-f0)*f; vec3 c=alb*(1.-metal*.9)*lightAt(p,n,ao); c+=night(p,reflect(-v,n),ro)*F*ao;
  vec3 h=normalize(v+normalize(vec3(uCar,.66,-2.)-p)); c+=ownLight(p,n)*F*pow(max(dot(n,h),0.),2./(ro*ro+.002))*(.08/(ro*ro+.02)); return c; }
const vec3 SMOKE=vec3(.070,.043,.022); // the air in the tunnel
vec3 air(vec3 c,float d){ float k=exp(-d*.0062*(1.-.5*uClear)); c=mix(mix(HAZE,SMOKE,uTunnel),c,k); return mix(c,vec3(dot(c,vec3(.32,.50,.18))),uDull); }`;

// Vertex stage: optional instancing, optional looping along the road, then the bend.
export const PLACE = /* glsl */ `
varying vec3 vP,vB,vN; varying vec3 vO;
void place(vec3 pos,vec3 nor){ vO=pos; mat4 m=modelMatrix; float hide=0.;
#ifdef USE_INSTANCING
  m=m*instanceMatrix;
#endif
  vec4 w=m*vec4(pos,1.); vN=normalize(mat3(m)*nor);
#ifdef LOOP
  float c=m[3].z, z=mod(c+uScroll
  #ifdef VEL
    +uTime*VEL
  #endif
  ,LOOP)-(LOOP-90.); w.z+=z-c; hide=step(.5,tube(z)); if(w.x>7.&&w.x<18.) w.y-=gore(w.x,w.z)*(w.x<12.&&w.y<1.6?1.7:13.); // the wall slopes into the ground, posts and trees are gone
#endif
  vP=w.xyz; w.x+=uBend*w.z*w.z; vB=w.xyz; gl_Position=hide>.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w; }`;

export const surface = (rig, { vert, frag, uniforms = {}, defines = {}, ...o }) => new THREE.ShaderMaterial({ vertexShader: `${RIG}${PLACE}${vert}`, fragmentShader: `varying vec3 vP,vB,vN,vO;${LIGHT}${frag}`, uniforms: { ...rig, ...uniforms }, defines, ...o });

// Hard parts. Colour, roughness, metalness, glow and retroreflection come from the vertices, so a whole machine is one draw call.
export const partsMaterial = (rig, { loop, vel, grime = 0, ...o } = {}) => surface(rig, {
  defines: { ...(loop ? { LOOP: loop.toFixed(1) } : {}), ...(vel ? { VEL: vel.toFixed(1) } : {}), GRIME: grime.toFixed(2) },
  vert: `attribute vec3 aTint; attribute vec4 aMat; varying vec3 vTint; varying vec4 vMat; void main(){ vTint=aTint; vMat=aMat; place(position,normal); }`,
  frag: `varying vec3 vTint; varying vec4 vMat; void main(){ vec3 d=cameraPosition-vB; float dist=length(d); vec3 v=d/dist, n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 alb=vTint; float ro=vMat.x, me=vMat.y, ao=1.;
    #ifdef LOOP
      vec3 g=vec3(vP.xy,vP.z-uScroll);
    #else
      vec3 g=vO;
    #endif
    vec2 q=abs(n.x)>.6?g.zy:abs(n.y)>.6?g.xz:g.xy; float cloud=fbm(q*1.7+3.), run=noise(vec2(q.x*13.,q.y*.8))*noise(vec2(q.x*41.,q.y*1.7+5.));
    if(GRIME>0.){ float low=smoothstep(2.6,.4,g.y); alb*=1.-GRIME*(.55*run+.35*cloud); alb=mix(alb,vec3(.050,.040,.031)*(.6+.8*cloud),GRIME*low*smoothstep(.3,.75,cloud+.35*low)); float chip=smoothstep(.735,.76,noise(q*23.)*.55+noise(q*61.)*.25+cloud*.35)*(1.-vMat.w); alb=mix(alb,vec3(.13,.062,.034),chip*GRIME*.8); ro=clamp(ro+(cloud-.5)*.35+chip*.4-.1*run,.12,1.); me*=1.-chip*.8; }
    else { alb*=.72+.5*cloud-.35*run; ro=clamp(ro-.12*uWet*max(n.y,0.)+.2*(cloud-.5),.08,1.); }
    vec3 c=shade(vP,n,v,alb,ro,me,ao); c+=vTint*vMat.w*pow(max(dot(n,v),0.),.5)*ownLight(vP,v)*3.2; if(vMat.z>0.) c=vTint*vMat.z; gl_FragColor=vec4(air(c,dist),1.); }`, ...o });

// Fits a standard, physical or basic three.js material into this world: it follows the bend, and lit ones gain the street lamps, their reflections and tail light.
export const dress = (m, rig) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, rig); s.vertexShader = `${RIG} varying vec3 vRoad;\n${s.vertexShader}`.replace("#include <project_vertex>", `vec4 mvPosition=modelMatrix*vec4(transformed,1.); vRoad=mvPosition.xyz; mvPosition.x+=uBend*mvPosition.z*mvPosition.z; mvPosition=viewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`);
    if (!m.isMeshStandardMaterial) return; const coat = m.isMeshPhysicalMaterial && m.clearcoat > 0;
    s.fragmentShader = `varying vec3 vRoad;\n${s.fragmentShader}`.replace("#include <common>", `#include <common>\n${LIGHT}`).replace("#include <opaque_fragment>", `{ vec3 wn=inverseTransformDirection(normal,viewMatrix), wv=inverseTransformDirection(normalize(vViewPosition),viewMatrix); float at=tube(vRoad.z), fr=pow(1.-max(dot(wn,wv),0.),5.); outgoingLight+=diffuseColor.rgb*(1.-metalnessFactor*.8)*(lampLight(vRoad,wn)*(1.-at)+tailLight(vRoad,wn)+ambient(wn,at)*at);
      vec3 rr=reflect(-wv,wn), f0=mix(vec3(.04),diffuseColor.rgb,metalnessFactor); outgoingLight+=night(vRoad,rr,roughnessFactor)*(f0+(max(vec3(1.-roughnessFactor),f0)-f0)*fr); ${coat ? "outgoingLight+=night(vRoad,rr,.04)*(.045+.955*fr)*material.clearcoat;" : ""} }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => `dress${m.isMeshPhysicalMaterial && m.clearcoat > 0}`; return m;
};
