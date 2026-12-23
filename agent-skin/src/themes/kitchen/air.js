// What moves in still air: flames and steam. Each is one picture that faces you, drawn by noise that rises.
//   flame({ w, h })  a ring under a pan      steam({ w, h })       .set(strength 0..1), .update(dt)
import * as THREE from "three";
import { NOISE } from "./light.js";


const VERT = "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }";
const make = (w, h, fragmentShader, more) => { const u = { t: { value: Math.random() * 50 }, k: { value: 0 }, warm: { value: 1 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: `varying vec2 v; uniform float t,k,warm; ${NOISE}\n${fragmentShader}`, transparent: true, depthWrite: false, ...more })); m.renderOrder = 5; m.visible = false; return { mesh: m, u, set(x) { u.k.value = x; m.visible = x > 0.004; }, update(dt) { u.t.value += dt; } }; };
const ADD = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

/** The ring of gas flames under a pan or a pot. */
export const flame = ({ w, h }) => make(w, h, `void main(){ float x=(v.x-.5)*2., n=0.; vec3 c=vec3(0.); for(int i=0;i<13;i++){ float a=(float(i)+.5)/13.*3.14159, px=-cos(a)*.86, near=sin(a), wob=vn(vec3(float(i)*3.1,t*3.,0.))-.5, hh=(.34+.20*near+.16*wob)*mix(.35,1.,k), y=(v.y-.10*(1.-near))/hh, d=(x-px-wob*.03*y)/(.075*(1.-y*.75)); float f=exp(-d*d*1.6)*smoothstep(0.,.10,y)*smoothstep(1.,.55,y); float core=exp(-d*d*7.)*smoothstep(0.,.05,y)*smoothstep(.55,.2,y); c+=f*mix(vec3(.05,.17,.95),vec3(.75,.30,.12),smoothstep(.55,1.,y))*.95+core*vec3(.35,.75,1.2)*.8; } gl_FragColor=vec4(c*min(1.,k*3.),0.); }`, ADD);
export const steam = ({ w, h }) => make(w, h, `void main(){ vec2 p=vec2((v.x-.5)*2.,v.y); float w=mix(.26,.92,smoothstep(0.,1.,p.y)); p.x+=(vn(vec3(p.y*1.7-t*.16,t*.10,1.))-.5)*.85*p.y; float n=fbm(vec3(p.x*1.7,p.y*2.1-t*.30,t*.07)), m=fbm(vec3(p.x*3.6+n*2.2,p.y*3.4-t*.52,t*.11+4.)); float body=smoothstep(1.,.15,abs(p.x)/w)*smoothstep(0.,.14,p.y)*smoothstep(1.,.30,p.y); float a=body*smoothstep(.36,.78,n*.5+m*.55)*.40*k; vec3 c=mix(vec3(.34,.40,.52),vec3(.80,.62,.46),smoothstep(.9,.0,p.y))*mix(.5,1.,warm); gl_FragColor=vec4(c*a*.6,a*.35); }`, ADD);
