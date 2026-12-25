// One light for everything: sun with a soft shadow, sky, light from the ground, and mist. Every material of this world uses the same uniforms and the same
// few functions, so that the seasons and the hour change all of it together.
//   U        the shared uniforms    LIGHT   the functions, for fragment shaders    AIR   wind, for vertex shaders
//   createDay(renderer)             day.update(dt, { season, sun, dim }) and day.shadows(casters)
// season: 0 spring, 1 summer, 2 autumn, 3 bare. snow: 0..1, comes on top of it. sun: 0 low .. 1 high (the effort)
import * as THREE from "three";
export const col = (c) => new THREE.Color(c), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
const u = (value) => ({ value });
export const U = {
  uTime: u(0), uSun: u(new THREE.Vector3(-0.7, 0.8, -0.4).normalize()), uSunC: u(col("#fff")), uSkyC: u(col("#fff")), uGndC: u(col("#fff")), uFogC: u(col("#fff")), uGlowC: u(col("#fff")), uZenC: u(col("#fff")), uFog: u(0.02), uSeason: u(1), uSnow: u(0), uWind: u(0.4), uGust: u(0), uBreath: u(new THREE.Vector4(0, 0, 0, 0)),
  uShadow: u(null), uShadowM: u(new THREE.Matrix4()), uEye: u(new THREE.Vector3()), uSunAt: u(new THREE.Vector2(0.52, 0.8)), uThink: u(0), uDim: u(1),
};
// Wind is a field in space, so a leaf, its twig and whoever sits on it move together. Three layers: the trunk leans, branches swing, leaves flutter (see leaves.js).
export const AIR = `uniform float uTime,uWind,uGust; uniform vec4 uBreath;
vec3 sway(vec3 p){ float h=max(0.,p.y-1.5), out1=length(p.xz)*.12+h*.05; float slow=sin(uTime*.55+p.x*.12)*.6+sin(uTime*.31+1.7)*.4; vec3 d=vec3(.012,0.,.004)*h*(slow+uGust*2.2)*(uWind+uGust);
 float a=uTime*1.35+p.x*.55+p.z*.8, b=uTime*1.05+p.y*.9-p.x*.4; d+=vec3(sin(a)*.03,sin(b)*.045,cos(a*.8)*.03)*out1*(uWind+uGust*2.6); return d; }`;
/** The same field for things that are not drawn by a shader. */
export const swayAt = (p, out) => { const t = U.uTime.value, w = U.uWind.value, g = U.uGust.value, h = Math.max(0, p.y - 1.5), o = Math.hypot(p.x, p.z) * 0.12 + h * 0.05, slow = Math.sin(t * 0.55 + p.x * 0.12) * 0.6 + Math.sin(t * 0.31 + 1.7) * 0.4, q = h * (slow + g * 2.2) * (w + g), a = t * 1.35 + p.x * 0.55 + p.z * 0.8, b = t * 1.05 + p.y * 0.9 - p.x * 0.4, k = o * (w + g * 2.6); return out.set(p.x + 0.012 * q + Math.sin(a) * 0.03 * k, p.y + Math.sin(b) * 0.045 * k, p.z + 0.004 * q + Math.cos(a * 0.8) * 0.03 * k); };
export const NOISE = `float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); } float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }`;
export const LIGHT = `precision highp sampler2DShadow; uniform vec3 uSun,uSunC,uSkyC,uGndC,uFogC,uGlowC,uEye; uniform float uFog,uSeason,uSnow; uniform sampler2DShadow uShadow; uniform mat4 uShadowM;
float shade(vec3 p,float wide){ vec4 q=uShadowM*vec4(p,1.); vec3 s=q.xyz*.5+.5; if(s.x<.0||s.x>1.||s.y<.0||s.y>1.) return 1.; float r=wide/2048.; s.z-=.0012;
 float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283; vec2 d=vec2(cos(a),sin(a))*r, e=vec2(-d.y,d.x)*.6; return .25*(texture(uShadow,vec3(s.xy+d,s.z))+texture(uShadow,vec3(s.xy-d,s.z))+texture(uShadow,vec3(s.xy+e,s.z))+texture(uShadow,vec3(s.xy-e,s.z))); }
vec3 sky2(vec3 n){ return mix(uGndC,uSkyC,smoothstep(-.7,.8,n.y)); }
vec3 mist(vec3 c,vec3 p){ vec3 e=p-uEye; float d=max(0.,length(e)-11.)*1.5; float low=exp(-max(0.,p.y+.4)*.32); float f=1.-exp(-d*uFog*(.35+1.3*low)); float g=pow(max(0.,dot(normalize(e.xz),vec2(-.12,-.993))),24.); return mix(c,mix(uFogC,uGlowC,g*.6),f); }
vec3 solid(vec3 c,vec3 n,vec3 p,float ao,float gloss,float wide){ vec3 v=normalize(uEye-p); float s=shade(p,wide), l=max(0.,dot(n,uSun)); vec3 h=normalize(v+uSun); float k=mix(8.,90.,gloss); vec3 o=c*(uSunC*l*s+sky2(n)*ao); o+=uSunC*s*l*pow(max(0.,dot(n,h)),k)*gloss*.55; o+=uSkyC*pow(1.-max(0.,dot(n,v)),4.)*gloss*.35*ao; return o; }`;

// The hours and the seasons, as a photographer would meet them: spring haze, clear summer morning, low golden autumn, pale late autumn, snow with blue shadows.
const KEYS = [
  { sun: ["#ffe6bd", 3.6], sky: ["#bcd6ea", 0.98], gnd: ["#8f9a55", 0.42], zen: ["#a9cbe4", 1.0], fog: ["#f8f2e2", 1.16], glow: ["#fff0cf", 1.3], mist: 0.0062 },
  { sun: ["#ffe9c4", 4.3], sky: ["#a9cdf0", 1.0], gnd: ["#7f8d45", 0.45], zen: ["#86bdec", 1.05], fog: ["#f4f3ea", 1.16], glow: ["#fff3d6", 1.3], mist: 0.0038 },
  { sun: ["#ffc98a", 4.2], sky: ["#c4cfdc", 0.9], gnd: ["#a57f45", 0.45], zen: ["#b4cbdc", 1.0], fog: ["#fbe8cb", 1.14], glow: ["#ffd9a0", 1.35], mist: 0.0062 },
  { sun: ["#ffdcb0", 2.7], sky: ["#c6cfd6", 1.0], gnd: ["#8d8064", 0.42], zen: ["#a6c3da", 1.05], fog: ["#f2ede4", 1.1], glow: ["#ffeacb", 1.2], mist: 0.0062 },
  { sun: ["#ffe3c4", 2.6], sky: ["#a9c4e6", 1.15], gnd: ["#c3d2e6", 0.75], zen: ["#b9cde2", 1.0], fog: ["#f0f4f8", 1.14], glow: ["#fff1dc", 1.2], mist: 0.0075 },
].map((k) => Object.fromEntries(Object.entries(k).map(([n, v]) => [n, Array.isArray(v) ? col(v[0]).multiplyScalar(v[1]) : v])));

export function createDay(renderer) {
  const depth = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType); depth.compareFunction = THREE.LessEqualCompare; depth.magFilter = depth.minFilter = THREE.LinearFilter; const map = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: depth, colorSpace: THREE.NoColorSpace }); map.texture.minFilter = map.texture.magFilter = THREE.NearestFilter; U.uShadow.value = depth;
  const cam = new THREE.OrthographicCamera(-13, 13, 9.5, -9.5, 1, 60), warm = col("#ffb56b"), tmp = new THREE.Color(); let frame = 0;
  let white = 0; const blend = (name, s, into) => { const i = Math.min(2, Math.floor(s)); return into.value.copy(KEYS[i][name]).lerp(KEYS[i + 1][name], ease(s - i)).lerp(KEYS[4][name], white); };
  return {
    depth, cam,
    update(dt, { season, sun, snow = 0, dim = 1 }) {
      const s = clamp(season, 0, 3), i = Math.min(2, Math.floor(s)), low = 1 - sun; white = snow; U.uSnow.value = snow; U.uSeason.value = s; U.uDim.value = dim;
      blend("sun", s, U.uSunC); U.uSunC.value.lerp(tmp.copy(warm).multiplyScalar(4), low * low * 0.55).multiplyScalar(mix(0.62, 1.12, sun)); blend("sky", s, U.uSkyC).multiplyScalar(mix(0.74, 1.04, sun)); blend("gnd", s, U.uGndC).multiplyScalar(mix(0.7, 1.05, sun)); blend("zen", s, U.uZenC); blend("fog", s, U.uFogC).lerp(tmp.set("#ffe2bd"), low * 0.4); blend("glow", s, U.uGlowC).lerp(tmp.set("#ffd19a").multiplyScalar(1.3), low * 0.5);
      U.uFog.value = mix(mix(KEYS[i].mist, KEYS[i + 1].mist, ease(s - i)), KEYS[4].mist, snow) * mix(1.35, 0.9, sun); U.uSun.value.set(mix(-0.95, -0.62, sun), mix(0.42, 1.05, sun), mix(-0.42, -0.3, sun)).normalize();
      cam.position.copy(U.uSun.value).multiplyScalar(30).add(tmp2.set(1.2, 5, 1)); cam.lookAt(1.2, 5, 1); cam.updateMatrixWorld(); U.uShadowM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    },
    /** The crown's shadow moves slowly: it is drawn for every third picture only. */
    shadows(casters, force) { if (frame++ % 3 && !force) return; const was = renderer.getRenderTarget(); U.uShadow.value = null; renderer.setRenderTarget(map); renderer.clear(); renderer.render(casters, cam); renderer.setRenderTarget(was); U.uShadow.value = depth; },
    dispose() { map.dispose(); depth.dispose(); },
  };
}
const tmp2 = new THREE.Vector3();
/** A material in this light. `body` sets vec3 c (colour), n (normal), ao, gloss from vUv, vP, vN and what the maker adds. */
export const material = ({ uniforms = {}, vertex = "", move = "p+=sway(p);", head = "", body = "", wide = 1.6, varyings = "", ...more }) => new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: `${AIR} ${varyings} varying vec2 vUv; varying vec3 vP,vN; ${vertex} void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vec3 p=w.xyz; vN=normalize(mat3(modelMatrix)*normal); ${move} vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `${LIGHT} ${NOISE} ${varyings} varying vec2 vUv; varying vec3 vP,vN; ${head} void main(){ vec3 n=normalize(vN), c=vec3(.5); float ao=1., gloss=.1, alpha=1.; ${body} vec3 o=mist(solid(c,n,vP,ao,gloss,${wide.toFixed(2)}),vP); gl_FragColor=vec4(o,alpha); }`, ...more });
/** Only the depth, for the sun's view. */
export const casting = (move = "p+=sway(p);") => new THREE.ShaderMaterial({ uniforms: U, vertexShader: `${AIR} void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; ${move} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: "void main(){ gl_FragColor=vec4(1.); }", side: THREE.DoubleSide, colorWrite: false });
