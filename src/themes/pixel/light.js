// The light of a place, worked out on the graphics chip: every corner of every face looks round itself through the blocks, and from what it sees on from there, four times.
// There is one light for each hour in hours.js, with the sky and the sun of that hour, and one for the torches. The picture mixes them, so the day can pass without working anything out again.
//   const light = createLight(renderer, { world, points: [Soup…], lamps: [{ at, colour, always }] });   light.step(rows) -> false when nothing is left to do
//   light.want(key, rays)   key: 0..4 or "torch". The light of a key is only shown when it is finished; more rays later replace it softly
//   light.of(key)           its texture, or null
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { palette } from "./blocks.js";
import { direct, LIGHTS, paint, SKY, skyUniforms } from "./hours.js";
export const WIDE = 1024;
const HASH = `uint seed; float rnd(){ seed=seed*747796405u+2891336453u; uint w=((seed>>((seed>>28u)+4u))^seed)*277803737u; w=(w>>22u)^w; return float(w)/4294967296.; }`, MOST = 12, SCREEN = "void main(){ gl_Position=vec4(position.xy,0.,1.); }";
const floats = (d, w, h) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };

export function createLight(renderer, { world, points, lamps, bodies = [] }) {
  const gl = renderer.getContext(); gl.getExtension("EXT_color_buffer_float"); const fine = !!gl.getExtension("EXT_float_blend"); let total = 0; for (const s of points) { s.at = total; total += s.count; } const high = Math.max(1, Math.ceil(total / WIDE)), P = new Float32Array(WIDE * high * 4), N = new Float32Array(WIDE * high * 4);
  for (const s of points) for (let i = 0, k = s.at * 4; i < s.count; i++, k += 4) { P[k] = s.bp[i * 3]; P[k + 1] = s.bp[i * 3 + 1]; P[k + 2] = s.bp[i * 3 + 2]; P[k + 3] = 1; N[k] = s.n[i * 3]; N[k + 1] = s.n[i * 3 + 1]; N[k + 2] = s.n[i * 3 + 2]; }
  const vox = new THREE.Data3DTexture(world.v, world.w, world.h, world.d); vox.format = THREE.RedIntegerFormat; vox.type = THREE.UnsignedByteType; vox.internalFormat = "R8UI"; vox.unpackAlignment = 1; vox.minFilter = vox.magFilter = THREE.NearestFilter; vox.needsUpdate = true;
  const list = (n) => Array.from({ length: n }, () => new THREE.Vector3(0, -99, 0)), put = (u, a) => u.value.forEach((v, i) => v.set(...(a[i] ?? [0, -99, 0]))), box = bodies.slice(0, 12), far = Math.max(1, box.length);
  const bake = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { ...skyUniforms(), sun: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Vector3() }, pt: { value: floats(P, WIDE, high) }, nt: { value: floats(N, WIDE, high) }, vox: { value: vox }, pal: { value: floats(palette(), 64, 2) }, o: { value: new THREE.Vector3(world.x0, world.y0, world.z0) }, dim: { value: new THREE.Vector3(world.w, world.h, world.d) }, frame: { value: 0 }, open: { value: 1 }, lamp: { value: 0 }, lp: { value: list(MOST) }, lc: { value: list(MOST) }, b0: { value: list(far) }, b1: { value: list(far) }, part: { value: 1 } }, vertexShader: SCREEN,
    fragmentShader: `precision highp float; precision highp int; precision highp usampler3D; uniform usampler3D vox; uniform sampler2D pt,nt,pal; uniform vec3 o,dim,sun,sunCol,lp[${MOST}],lc[${MOST}],b0[${far}],b1[${far}]; uniform int frame,lamp; uniform float open,part; out vec4 outc; ${SKY} ${HASH}
    struct Hit{ bool y; float t; vec3 n; vec3 a; };
    Hit trace(vec3 p, vec3 d, float far){ Hit h; h.y=false; h.t=far; h.n=vec3(0.); h.a=vec3(0.); vec3 iv=1./(d+vec3(1e-7));
      for(int i=0;i<${far};i++){ vec3 a=(b0[i]-p)*iv,b=(b1[i]-p)*iv,mn=min(a,b),mx=max(a,b); float n=max(mn.x,max(mn.y,mn.z)),f=min(mx.x,min(mx.y,mx.z)); if(n<f&&n>.02&&n<h.t){ h.y=true; h.t=n; h.a=vec3(.35); h.n=-d; } }
      vec3 q=p-o; ivec3 c=ivec3(floor(q)); vec3 st=sign(d), dt=abs(iv), tm=(st*(vec3(c)-q)+st*.5+.5)*dt; vec3 n=vec3(0.); float t=0.;
      for(int i=0;i<110;i++){ if(any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,ivec3(dim)))) break; uint b=texelFetch(vox,c,0).r; if(b>0u&&i>0){ vec4 a=texelFetch(pal,ivec2(int(b),n.y>.5?1:0),0); float solid=texelFetch(pal,ivec2(int(b),0),0).a; if(solid>.99||(solid>0.&&rnd()<solid)){ if(t<h.t){ h.y=true; h.t=t; h.n=n; h.a=a.rgb; } break; } }
        if(tm.x<tm.y&&tm.x<tm.z){ t=tm.x; tm.x+=dt.x; c.x+=int(st.x); n=vec3(-st.x,0.,0.); } else if(tm.y<tm.z){ t=tm.y; tm.y+=dt.y; c.y+=int(st.y); n=vec3(0.,-st.y,0.); } else { t=tm.z; tm.z+=dt.z; c.z+=int(st.z); n=vec3(0.,0.,-st.z); } if(t>h.t) break; } return h; }
    vec3 lamps(vec3 p, vec3 n){ vec3 s=vec3(0.); for(int i=0;i<lamp;i++){ vec3 e=lp[i]+(vec3(rnd(),rnd(),rnd())-.5)*.16-p; float d2=dot(e,e); if(d2>260.) continue; float d=sqrt(d2), k=max(dot(n,e/d),0.); if(k<=0.) continue; if(!trace(p,e/d,d-.12).y) s+=lc[i]*k/(d2+.35); } return s; }
    vec3 cosine(vec3 n){ float a=6.2831853*rnd(), z=rnd()*2.-1., q=sqrt(1.-z*z); return normalize(n+vec3(q*cos(a),q*sin(a),z)*.999); }
    void main(){ ivec2 id=ivec2(gl_FragCoord.xy); vec4 P=texelFetch(pt,id,0); if(P.w<.5) discard; vec3 N=texelFetch(nt,id,0).xyz; seed=uint(id.x)*1973u+uint(id.y)*9277u+uint(frame)*26699u+1u; rnd(); vec3 sum=vec3(0.);
      for(int k=0;k<4;k++){ sum+=lamps(P.xyz,N); vec3 p=P.xyz,n=N,th=vec3(1.); for(int b=0;b<4;b++){ vec3 d=cosine(n); Hit h=trace(p,d,400.); if(!h.y){ if(open>0.) sum+=th*sky(d); break; } th*=h.a; p=p+d*h.t+h.n*.01; n=h.n; float sl=dot(n,sun); if(sl>0.&&sunCol.r>0.&&!trace(p,sun,400.).y) sum+=th*sunCol*sl; sum+=th*lamps(p,n); } } outc=vec4(sum*part,1.); }` });
  put(bake.uniforms.b0, box.map((b) => b.slice(0, 3))); put(bake.uniforms.b1, box.map((b) => b.slice(3, 6))); const quad = new FullScreenQuad(bake), rt = () => new THREE.WebGLRenderTarget(WIDE, high, { type: fine ? THREE.FloatType : THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const done = new Map(), queue = []; let job = null, spare = null;
  const begin = (j) => { job = { ...j, pass: 0, row: 0, to: spare ?? rt() }; spare = null; const u = bake.uniforms, was = renderer.getRenderTarget(), torch = j.key === "torch", all = lamps.filter((l) => (torch ? !l.always : l.always)), own = torch ? [] : [{ at: [-2.5, 5, 7], colour: LIGHTS[j.key].fill }]; renderer.setRenderTarget(job.to); renderer.setClearColor(0, 0); renderer.clear(true, false, false); renderer.setRenderTarget(was);
    const here = [...own, ...all].slice(0, MOST); put(u.lp, here.map((l) => l.at)); put(u.lc, here.map((l) => l.colour)); u.lamp.value = here.length; u.open.value = torch ? 0 : 1; job.of = Math.ceil(j.rays / 4); u.part.value = 1 / (job.of * 4); if (torch) u.sunCol.value.set(0, 0, 0); else { const d = direct(j.key); paint(u, { ...LIGHTS[j.key], sun: LIGHTS[j.key].sun, dir: d.dir }); { const s = LIGHTS[j.key].sun, l = Math.hypot(...s); u.sunDir.value.set(...s.map((v) => v / l)); } u.sun.value.set(...d.dir); u.sunCol.value.set(...d.col); } };
  return {
    high, total, of: (key) => done.get(key)?.texture ?? null, get busy() { return !!job || queue.length > 0; }, version: 0,
    want(key, rays) { if (job?.key === key && job.rays >= rays) return; const i = queue.findIndex((q) => q.key === key); if (i >= 0) queue.splice(i, 1); if ((done.get(key)?.rays ?? 0) < rays) queue.push({ key, rays }); },
    /** At once: these hours are needed now, for instance when a long session is opened. What was being worked out goes on afterwards */
    rush(keys, rays) { const open = () => keys.filter((k) => !done.has(k)); if (!open().length) return; if (job) { queue.push({ key: job.key, rays: job.rays }); spare = job.to; job = null; } for (const key of open()) queue.unshift({ key, rays }); while (open().length) this.step(high); },
    /** rows: how many rows of corners are looked at now, each with four rays */
    step(rows) {
      const was = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false; while (rows > 0) { if (!job) { if (!queue.length) break; begin(queue.shift()); } const n = Math.min(rows, high - job.row); bake.uniforms.frame.value = job.pass * 7 + 1; job.to.scissorTest = true; job.to.scissor.set(0, job.row, WIDE, n); job.to.viewport.set(0, 0, WIDE, high); renderer.setRenderTarget(job.to); quad.render(renderer); rows -= n; job.row += n; if (job.row >= high) { job.row = 0; if (++job.pass >= job.of) { const old = done.get(job.key); job.to.scissorTest = false; job.to.rays = job.rays; done.set(job.key, job.to); if (old) spare = old; this.version++; job = null; } } }
      renderer.setRenderTarget(was); renderer.autoClear = auto; return !!job || queue.length > 0;
    },
    dispose() { for (const t of done.values()) t.dispose(); spare?.dispose(); job?.to.dispose(); for (const n of ["pt", "nt", "vox", "pal"]) bake.uniforms[n].value.dispose(); bake.dispose(); quad.dispose(); },
  };
}
