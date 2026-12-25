// The way up, while the pictures load: bark goes by close to the eye, light comes from above, then the edge of the bough passes and the view lies open.
// It waits for the pictures, never longer than they need; a key or a click ends it at once. With reduced motion the bark only fades.
import * as THREE from "three";
import barkUrl from "../textures/bark.webp";
import mossUrl from "../textures/moss.webp";
import { NOISE, photo } from "./view.js";
const VEIL = 0.5; // seconds: so long the loading scene takes to go. It shows the same bark; the climb goes on from the very place where that stands
/** How far the loading scene has come on the trunk, in heights of the window, while it goes; null when there is none */
const seen = () => { const el = globalThis.document?.querySelector("#loading.leave .l-climb"); return el?.offsetHeight ? new DOMMatrix(getComputedStyle(el).transform).m42 / innerHeight : null; };
const ease = (t) => t * t * (3 - 2 * t), REST = 0.9, TOP = 1.7; // seconds: at least this long on the trunk, then over the edge
export function createClimb({ still = false } = {}) {
  const tile = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }, bark = photo(barkUrl, tile), moss = photo(mossUrl, tile), u = { t: { value: bark }, tM: { value: moss }, uWay: { value: 0 }, uSpeed: { value: 0 }, uEdge: { value: -0.3 }, uLight: { value: 0 }, uAlpha: { value: 1 }, uAspect: { value: 16 / 9 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v=vec2(uv.x,1.-uv.y); gl_Position=vec4(position.xy*2.,0.,1.); }", fragmentShader: `varying vec2 v; uniform sampler2D t,tM; uniform float uWay,uSpeed,uEdge,uLight,uAlpha,uAspect; ${NOISE}
    void main(){ float x=(v.x-.5)*uAspect, bend=x*x*.10, rim=uEdge+bend*.5+(fbm(vec2(x*2.3,3.))-.5)*.16+(vn(vec2(x*38.,1.))-.5)*.014; float a=smoothstep(rim-.003,rim+.004,v.y); if(a<=0.) discard;
      float round=x/1.35; vec2 q=vec2(asin(clamp(round,-.98,.98))*1.05,v.y-uWay)*.92; q.x+=(fbm(q*1.4)-.5)*.10; vec3 c=vec3(0.),m=vec3(0.); for(int i=0;i<6;i++){ float o=(float(i)-2.5)/6.*uSpeed*.028; c+=texture2D(t,vec2(q.x,-(q.y+o))).rgb; m+=texture2D(tM,vec2(q.x*1.7,-(q.y+o)*1.7)).rgb; } c/=6.; m/=6.;
      float top=1.-smoothstep(0.,.22,v.y-rim), green=smoothstep(.56,.70,fbm(vec2(q.x*2.1,q.y*1.5)+7.)+top*.34); c=mix(c,m*1.05,green*.92); float side=clamp(.80-round*.62,0.,1.2)*sqrt(max(0.,1.-round*round*.72)); c*=side*mix(.30,1.05,uLight)*mix(1.08,.62,smoothstep(0.,1.1,v.y))*vec3(1.05,1.,.90); c+=vec3(1.,.86,.60)*top*top*.16*uLight; gl_FragColor=vec4(c,a*uAlpha); }` });
  const scene = new THREE.Scene(), mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat), camera = new THREE.Camera(); mesh.frustumCulled = false; scene.add(mesh);
  let t = 0, up = 0, ready = false, done = false, speed = 0.3, hurry = false, veil = 0;
  return {
    scene, camera, ready: Promise.all([bark.ready, moss.ready]), get done() { return done; }, arrive() { ready = true; if (hurry) up = Math.max(up, TOP * 0.45); }, skip() { done = true; }, /** The person does not want to wait: over at once, or as soon as the pictures are there. */ leave() { if (ready) done = true; else hurry = true; }, resize(w, h) { u.uAspect.value = w / h; },
    update(dt) { if (done) return; t += dt; if (veil < VEIL) { const at = seen(); if (at !== null) { veil += dt; speed = u.uSpeed.value = 0; u.uLight.value = 0.35; u.uWay.value = still ? 0 : at; return; } if (globalThis.document?.getElementById("loading")) return; /* still covered: the climb waits */ veil = VEIL; } if (ready && (hurry || t > REST)) up += dt; const k = Math.min(1, up / TOP); if (still) { u.uAlpha.value = 1 - k; u.uLight.value = 0.7; } else { speed += ((up ? 0.95 : 0.42) - speed) * Math.min(1, dt * 2.5); const pull = speed * (0.72 + 0.28 * Math.sin(t * 5.2)) * (1 - 0.6 * k); u.uWay.value += pull * dt; u.uSpeed.value = pull; u.uLight.value = Math.min(1, 0.35 + t * 0.18 + k); u.uEdge.value = -0.3 + 1.75 * ease(k) * k; } if (k >= 1) done = true; },
    dispose() { mesh.geometry.dispose(); mat.dispose(); bark.dispose(); moss.dispose(); },
  };
}
