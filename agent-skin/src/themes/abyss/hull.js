// Painted metal for the few solid things right outside the window: the buoys and the modules. It takes the light of the sea and of the
// moments (front.gleam), and one lamp of its own. aPart: 0 metal, 1 paint, 2 the lamp.
import * as THREE from "three";
import { HEAD, W } from "./world/water.js";

export const hull = (gleam, { paint = [0.55, 0.20, 0.05], metal = [0.17, 0.20, 0.23] } = {}) => new THREE.ShaderMaterial({
  uniforms: { ...W, ...gleam, uPaint: { value: new THREE.Color(...paint) }, uMetal: { value: new THREE.Color(...metal) }, uLight: { value: new THREE.Color(0, 0, 0) } },
  vertexShader: "attribute float aPart; varying float vPart; varying vec3 vP,vN,vO; void main(){ vPart=aPart; vO=position; vec4 q=modelMatrix*vec4(position,1.); vP=q.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*q; }",
  fragmentShader: `varying float vPart; varying vec3 vP,vN,vO; uniform vec3 uPaint,uMetal,uLight; uniform vec3 uGleamP[4]; uniform vec4 uGleamC[4]; ${HEAD} void main(){ vec3 n=normalize(vN),e=normalize(cameraPosition-vP); if(vPart>1.5){ gl_FragColor=vec4(uLight*(1.6+2.2*pow(max(dot(n,e),0.),2.))+vec3(.02,.05,.06),1.); return; }
    float wear=texture2D(tNoise,vO.xy*1.7+vO.z*1.3).r,fine=texture2D(tNoise,vO.zy*6.+vO.x*4.).g; vec3 a=vPart>.5?mix(uPaint,uMetal,smoothstep(.56,.66,wear*.7+fine*.3)):uMetal*(.6+.8*fine); float up=.5+.5*n.y; vec3 c=a*(mix(uHaze,uAbove,up)*2.4*up*up+uSun*.55*max(dot(n,LIGHT),0.)+.02);
    vec3 h=normalize(LIGHT+e); c+=uSun*pow(max(dot(n,h),0.),38.)*.28; c+=uAbove*pow(1.-max(dot(n,e),0.),4.)*.9;
    for(int i=0;i<4;i++){ vec3 l=uGleamP[i]-vP; float d=length(l); c+=uGleamC[i].rgb*a*(max(dot(n,l/d),0.)+.12)*2.6/(.5+d*d*max(uGleamC[i].w,.35)); } float l=length(cameraPosition-vP); gl_FragColor=vec4(mix(c,haze(-e),1.-exp(-l*.022)),1.); }` });
/** Joins shapes into one, each with its part number. */
export const forge = (list) => { let n = 0; const all = list.map(([g, part]) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return [q, part]; }), P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n); let o = 0; for (const [g, part] of all) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); A.fill(part, o, o + g.attributes.position.count); o += g.attributes.position.count; } const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.BufferAttribute(P, 3)); out.setAttribute("normal", new THREE.BufferAttribute(N, 3)); out.setAttribute("aPart", new THREE.BufferAttribute(A, 1)); return out; };
