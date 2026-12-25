// The window glass. It shows the sea as it was rendered, calm behind the words, and wet for a while after the submarine has been up.
//   pane.words(glass, camera, calm)   where the words are now; calm 0..1
//   pane.wet.value                    0 dry .. 1 water runs down in sheets
//   WORDS                             GLSL for anything drawn in front of the pane: `hush(colour, screen)` dims it behind the words
import * as THREE from "three";
import { W } from "./world/water.js";

const box = { uBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uCalm: { value: 0 } };
export const words = box;
export const WORDS = /* glsl */ `uniform vec4 uBox; uniform float uCalm;
vec3 hush(vec3 c,vec4 clip){ vec2 v=clip.xy/clip.w*.5+.5,a=smoothstep(uBox.xy-vec2(.05,.05),uBox.xy,v)*(1.-smoothstep(uBox.zw+vec2(.002,.0),uBox.zw+vec2(.05,.13),v)); return c*mix(1.,.26/(1.+dot(c,vec3(.2126,.7152,.0722))/.045),a.x*a.y*uCalm); }`;

const FRAG = /* glsl */ `varying vec2 v; uniform sampler2D t,tNoise; uniform vec4 uBox; uniform float uCalm,uWide,uWet,uTime;
float h1(float n){ return fract(sin(n*91.17)*4375.5453); } vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
// Height of the water on the glass: sheets while there is plenty, then rivulets that run down, then drops that stay.
float film(vec2 p){ float w=uWet,sheet=texture2D(tNoise,vec2(p.x*.85+.03*sin(p.y*7.),p.y*.20+uTime*.34)).r*.62+texture2D(tNoise,vec2(p.x*2.3,p.y*.42+uTime*.62)).g*.38; float a=smoothstep(.86-.62*w,1.05-.55*w,sheet+.10*w)*smoothstep(.46,.88,w);
  float col=p.x*21.,id=floor(col),x=fract(col)-.5,sp=.10+.22*h1(id),y=p.y*.9+uTime*sp+h1(id+7.)*9.,r1=h1(id+11.),n1=texture2D(tNoise,vec2(id*.173,p.y*.42)).r,n2=texture2D(tNoise,vec2(id*.311,p.y*1.5)).g,wig=(n1-.5)*1.05+(n2-.5)*.22+(r1-.5)*.3; float head=fract(y),lane=step(h1(id+3.),w*.95),wide=mix(.035,.085,r1*r1);
  float tail=smoothstep(.10,.16,head)*(1.-smoothstep(.2,mix(.5,.95,r1),head)),bead=smoothstep(.34,.62,texture2D(tNoise,vec2(id*.71,p.y*1.9)).b+.35*(1.-head)); /* a heavy drop, and behind it a thread that thins out and breaks into beads */
  a+=lane*(smoothstep(wide*2.,.0,length(vec2(x-wig,(head-.12)*1.5)))*1.1+smoothstep(wide*mix(1.2,.5,head),.0,abs(x-wig))*tail*bead*.5);
  vec2 q=p*26.,g=floor(q),r=h2(g); float drop=length((fract(q)-.5-(r-.5)*.55)*vec2(1.,.86)); a+=smoothstep(.07+.22*r.x,.01,drop)*step(1.-min(1.,w*1.6)*.62,h1(g.x*17.+g.y*3.1))*.9; return a; }
void main(){ vec2 d=v-.5,u=v; float e=dot(d,d),shine=0.; if(uWet>.004){ vec2 p=vec2(v.x*uWide,v.y); float k=.0022,o=film(p); vec2 n=vec2(film(p+vec2(k,0.))-o,film(p+vec2(0.,k))-o)/k; n*=min(1.,18./(length(n)+1e-3)); u+=n*vec2(.0021/uWide*1.6,.0021)*smoothstep(0.,.2,uWet); shine=max(0.,dot(n,vec2(-.045,.06))-.22)*smoothstep(0.,.15,uWet); }
  vec3 c=vec3(texture2D(t,u+d*e*.012).r,texture2D(t,u).g,texture2D(t,u-d*e*.012).b); c+=(c*.8+vec3(.02,.05,.07))*min(shine,1.6);
  vec2 a=smoothstep(uBox.xy-vec2(.13,.12),uBox.xy,v)*(1.-smoothstep(uBox.zw+vec2(.01,.035),uBox.zw+vec2(.16,.15),v)); float m=a.x*a.y*uCalm;
  if(m>.003){ vec3 s=min(c,3.); for(int i=0;i<16;i++){ float k=float(i),r=sqrt((k+.5)/16.)*.006*m,o=k*2.39996; s+=min(texture2D(t,v+vec2(cos(o),sin(o)*uWide)*r).rgb,3.); } s/=17.; float l=dot(s,vec3(.2126,.7152,.0722)); c=mix(c,s/(1.+l/.06),m); }
  gl_FragColor=vec4(c*1.22*(1.-e*.3),1.); }`; // thick acrylic: a trace of colour at the edges

export function buildPane(scene, sea) {
  const u = { ...box, t: { value: sea }, tNoise: W.tNoise, uTime: W.uTime, uWide: { value: 1 }, uWet: { value: 0 } }, corner = new THREE.Vector3(), seen = { right: 0, top: 0 }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, uniforms: u, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }", fragmentShader: FRAG })); mesh.renderOrder = 100; /* behind all that is solid, and drawn after it: its shader only runs where one looks out */ mesh.frustumCulled = false; scene.add(mesh);
  return {
    wet: u.uWet,
    words(dt, glass, camera, calm) {
      for (const k of ["right", "top"]) seen[k] = damp(seen[k], glass.area[k], 5, dt); camera.updateMatrixWorld(); glass.mesh.updateMatrixWorld();
      const at = (x, y) => glass.mesh.localToWorld(corner.set(x - 0.5, y - 0.5, 0)).project(camera), b = box.uBox.value; at(0, 0); b.x = corner.x / 2 + 0.5; b.y = corner.y / 2 + 0.5; at(seen.right, seen.top); b.z = corner.x / 2 + 0.5; b.w = corner.y / 2 + 0.5; box.uCalm.value = calm; u.uWide.value = camera.aspect;
    },
  };
}
