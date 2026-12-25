// The camera's own share of the picture: far things out of focus, light shafts through the crown, a little bloom, natural exposure, fine grain.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { target } from "../../engine/film.js";
import { U } from "./light.js";
const VERT = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }", pass = (uniforms, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...more });
export function createLens(renderer, sky) {
  const flat = { depthBuffer: false }, picture = target(4), far = target(0, flat), a = target(0, flat), b = target(0, flat), c1 = target(0, flat), c2 = target(0, flat), quad = new FullScreenQuad(null), d = () => ({ value: new THREE.Vector2() });
  const back = pass({ t: { value: far.texture }, d: d() }, "varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,v).rgb*.4; c+=(texture2D(t,v+d).rgb+texture2D(t,v-d).rgb+texture2D(t,v+vec2(d.x,-d.y)).rgb+texture2D(t,v+vec2(-d.x,d.y)).rgb)*.15; gl_FragColor=vec4(c,0.); }"), stage = new THREE.Scene(), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), back); back.vertexShader = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }"; sheet.frustumCulled = false; sheet.renderOrder = -10; stage.add(sheet);
  const bright = pass({ t: { value: picture.texture }, d: d(), uSunAt: U.uSunAt, uAsp: { value: 1 } }, "varying vec2 v; uniform sampler2D t; uniform vec2 d,uSunAt; uniform float uAsp; void main(){ vec4 s=(texture2D(t,v+d*vec2(-1.))+texture2D(t,v+d*vec2(1.,-1.))+texture2D(t,v+d*vec2(-1.,1.))+texture2D(t,v+d))*.25; s=min(s,vec4(12.)); float l=dot(s.rgb,vec3(.3,.6,.1)); vec2 q=(v*2.-1.-uSunAt)*vec2(uAsp,1.); float near=exp(-dot(q,q)*1.6); gl_FragColor=vec4(s.rgb*smoothstep(1.15,2.6,l),(1.-clamp(s.a,0.,1.))*near); }");
  const rays = pass({ t: { value: null }, uSunAt: U.uSunAt, k: { value: 1 } }, "varying vec2 v; uniform sampler2D t; uniform vec2 uSunAt; uniform float k; void main(){ vec2 s=uSunAt*.5+.5, st=(s-v)*k; float a=0.,w=0.; for(int i=0;i<10;i++){ float f=(float(i)+.5)/10.; float g=1.-f*.55; a+=texture2D(t,v+st*f).a*g; w+=g; } gl_FragColor=vec4(texture2D(t,v).rgb,a/w); }");
  const blur = pass({ t: { value: null }, d: d() }, "varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec4 c=texture2D(t,v)*.18; c+=(texture2D(t,v+d*1.4)+texture2D(t,v-d*1.4))*.22; c+=(texture2D(t,v+d*3.3)+texture2D(t,v-d*3.3))*.13; c+=(texture2D(t,v+d*5.2)+texture2D(t,v-d*5.2))*.06; gl_FragColor=c; }");
  const last = pass({ t: { value: picture.texture }, g: { value: c1.texture }, r: { value: a.texture }, uGlowC: U.uGlowC, uSunAt: U.uSunAt, uDim: U.uDim, uTime: U.uTime, uRay: { value: 0.075 }, uExp: { value: 1 }, uAsp: bright.uniforms.uAsp, uCalm: { value: 1 } }, `varying vec2 v; uniform sampler2D t,g,r; uniform vec3 uGlowC; uniform vec2 uSunAt; uniform float uDim,uTime,uRay,uExp,uAsp,uCalm;
    vec3 film(vec3 x){ x=1.-exp(-1.75*pow(max(x,0.),vec3(1.22))); return x; }
    void main(){ vec4 p=texture2D(t,v); vec3 c=p.rgb; c+=texture2D(g,v).rgb*.55; float ray=texture2D(r,v).a; vec2 q=(v*2.-1.-uSunAt)*vec2(uAsp,1.); c+=uGlowC*ray*uRay*(.25+.75*clamp(p.a,0.,1.))*smoothstep(-.75,-.15,v.y*2.-1.); c*=uExp*uDim; c=film(c); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.10); float vig=1.-.16*pow(length((v-.5)*vec2(1.05,1.1)),2.6)*2.; c*=mix(1.,vig,smoothstep(.35,.6,v.x)*.8+.2); c+=(fract(sin(dot(v*973.1+fract(uTime),vec2(12.9898,78.233)))*43758.5)-.5)*.014; gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`);
  const draw = (m, into) => { renderer.setRenderTarget(into); quad.material = m; quad.render(renderer); };
  return {
    stage, last, picture, sky,
    setSize(w, h) { picture.setSize(w, h); const s = (t, k) => t.setSize(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))); s(far, 3.2); s(a, 4); s(b, 4); s(c1, 8); s(c2, 8); back.uniforms.d.value.set(2.2 / w * 1.6, 2.2 / h * 1.6); bright.uniforms.d.value.set(1 / w, 1 / h); bright.uniforms.uAsp.value = w / h; },
    render(scene, camera) {
      const was = renderer.autoClear; renderer.autoClear = false; draw(sky, far); renderer.setRenderTarget(picture); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(stage, camera); renderer.render(scene, camera);
      draw(bright, a); blur.uniforms.t.value = a.texture; blur.uniforms.d.value.set(8 / picture.width, 0); draw(blur, c2); blur.uniforms.t.value = c2.texture; blur.uniforms.d.value.set(0, 8 / picture.height); draw(blur, c1);
      rays.uniforms.t.value = a.texture; rays.uniforms.k.value = 0.62; draw(rays, b); rays.uniforms.t.value = b.texture; rays.uniforms.k.value = 0.062; draw(rays, a); draw(last, null); renderer.autoClear = was;
    },
    dispose() { for (const t of [picture, far, a, b, c1, c2]) t.dispose(); for (const m of [back, bright, rays, blur, last]) m.dispose(); sheet.geometry.dispose(); quad.dispose(); },
  };
}
