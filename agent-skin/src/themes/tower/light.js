// The light of the Tower. Blender painted it from the mage's eye, one sheet for each kind of light (art/tower/bake). Here the sheets are laid
// back on to the shapes, each with its own strength, so a flame flickers and dies with everything it lights. All of it is texture reads: cheap.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { createFilm, target } from "../../engine/film.js";

export const EYE = new THREE.Vector3(0, 1.22, 0), LAYERS = ["cold", "candle", "hearth", "flames", "brazier", "gem", "mana"], TAN = new THREE.Vector2(1.36, 0.76);
const AS_STILL = { cold: 0.68, flames: 0.62 }; // fitted against the approved picture: the flames were painted without the shadow of the lamp's cage
export const at = (p) => new THREE.Vector3(p[0], p[2], -p[1]); // Blender's axes to ours
/** Numbers for flames: three slow waves that never line up, now and then a duck. About 1. */
export const flicker = (t, seed, calm = 1) => { const a = Math.sin(t * 2.1 + seed) * 0.03 + Math.sin(t * 5.3 + seed * 3.7) * 0.022 + Math.sin(t * 11.7 + seed * 1.9) * 0.014, d = Math.sin(t * 0.37 + seed * 5.1) * Math.sin(t * 0.83 + seed); return 1 + (a - Math.max(0, d - 0.72) * 0.35 * (0.6 + 0.4 * Math.sin(t * 17 + seed))) * calm; };

export function createLight(kit) {
  const { plates } = kit, tex = (img) => { const t = new THREE.Texture(img); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const level = Object.fromEntries(LAYERS.map((l) => [l, 1])), uS = new Float32Array(LAYERS.length), GLEAMS = 4;
  const shared = {
    uS: { value: uS }, uEye: { value: EYE }, uTan: { value: TAN }, uSheet: { value: plates.size[1] / plates.size[2] }, uTintRange: { value: plates.range.tint }, tTint: { value: tex(kit.tint) },
    uGemTone: { value: new THREE.Vector4(1, 0.36, 0.07, 0) }, // the light of the gem in another colour: rgb, how much
    uP: { value: Array.from({ length: GLEAMS }, () => new THREE.Vector4(0, 0, 0, 0)) }, uC: { value: Array.from({ length: GLEAMS }, () => new THREE.Vector4()) },
    ...Object.fromEntries(LAYERS.map((l) => [`t_${l}`, { value: tex(kit[l]) }])),
  };
  const HEAD = `uniform sampler2D ${LAYERS.map((l) => `t_${l}`).join(",")},tTint; uniform float uS[${LAYERS.length}],uSheet,uTintRange; uniform vec3 uEye,uHeat; uniform vec2 uTan; uniform vec4 uGemTone,uAt,uBox,uP[${GLEAMS}],uC[${GLEAMS}]; varying vec3 vW,vR;
    vec3 cube(vec3 c){ return c*c*c; }
    // where a point at rest lies in the sheets; it never leaves the box of its own cut-out
    vec2 place(vec3 p,vec4 box,vec4 to){ vec3 d=p-uEye; vec2 a=vec2(d.x,-d.y)/max(-d.z,.01)/uTan*.5+.5; a=clamp(a,box.xy,box.zw); return vec2(a.x,a.y*uSheet)+to.xy; }
    vec3 warm(vec2 q){ return cube(texture2D(t_candle,q).rgb)*uS[1]; }
    vec3 others(vec2 q){ vec3 g=cube(texture2D(t_gem,q).rgb)*uS[5]; g=mix(g,dot(g,vec3(.5,.4,.1))*uGemTone.rgb,uGemTone.a); return cube(texture2D(t_cold,q).rgb)*uS[0]+cube(texture2D(t_hearth,q).rgb)*uS[2]+cube(texture2D(t_flames,q).rgb)*uS[3]+cube(texture2D(t_brazier,q).rgb)*uS[4]+g+cube(texture2D(t_mana,q).rgb)*uS[6]; }
    // small lights that come and go: the quill, a spell, a flare
    vec3 gleam(vec3 tint){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))+vec3(0.,1e-12,0.)),c=vec3(0.); if(dot(n,uEye-vW)<0.) n=-n; for(int i=0;i<${GLEAMS};i++){ vec4 p=uP[i]; if(p.w<.0005) continue; vec3 l=p.xyz-vW; float d2=dot(l,l); c+=uC[i].rgb*p.w*(.25+.75*max(dot(n,l*inversesqrt(d2)),0.))/(d2+uC[i].w); } return tint*c; }`;
  const VERT = (body, head = "") => `varying vec3 vW,vR; uniform mat4 uRest; ${head} void main(){ vec3 p=position; vec4 rest=uRest*vec4(p,1.); vR=rest.xyz; ${body} vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  // The kinds of surface. Each is a few lines around the same sum of lights.
  const KIND = {
    plain: { vert: "", frag: "vec2 q=place(vR,uBox,uAt); vec3 tint=cube(texture2D(tTint,q).rgb)*uTintRange, c=warm(q)+others(q); gl_FragColor=vec4(c+gleam(tint)+tint*uHeat,1.);" },
    // Blown glass: what it mirrors, and how much of what lies behind is hidden
    glass: { vert: "", frag: "vec2 q=place(vR,uBox,uAt); vec4 t=texture2D(tTint,q); gl_FragColor=vec4(warm(q)+others(q)+uHeat*t.a,t.a);", more: { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } },
    // Vellum that is written on. tInk: colour and cover; uFresh: how much the ink still burns, uShade: a shadow over the whole leaf
    ink: { vert: "vInk=uv;", vhead: "varying vec2 vInk;", fhead: "varying vec2 vInk; uniform sampler2D tInk; uniform vec3 uFresh; uniform float uRead;", frag: "vec2 q=place(vR,uBox,uAt); vec3 tint=cube(texture2D(tTint,q).rgb)*uTintRange,w=vec3(0.); for(int i=-3;i<=3;i++) w+=warm(q+vec2(float(i)*.0045,0.)); /* the fold's hard shadow, softened: words cross it */ vec3 c=w/7.+others(q)+gleam(tint)+tint*uHeat; vec4 ink=texture2D(tInk,vInk); vec2 rim=smoothstep(vec2(.02),vec2(.22),vInk)*smoothstep(vec2(.99,1.),vec2(.80,.80),vInk); c*=1.+uRead*rim.x*rim.y; /* light gathers where somebody writes: ink needs bright vellum */ gl_FragColor=vec4(c*mix(vec3(1.),ink.rgb,ink.a)+uFresh*ink.a,1.);" },
    // A leaf that turns: its front keeps the look it has on the right, its back the one it has on the left
    leaf: { vert: "vR=aRight; vL=aLeft; vN=normal;", vhead: "attribute vec3 aRight,aLeft; varying vec3 vL,vN;", fhead: "varying vec3 vL,vN;", frag: "bool front=gl_FrontFacing; vec2 q=place(front?vR:vL,uBox,uAt); vec3 n=normalize(front?vN:-vN); float up=.42+.58*smoothstep(-.1,.95,n.y); gl_FragColor=vec4((warm(q)+others(q))*up+gleam(cube(texture2D(tTint,q).rgb)*uTintRange),1.);" },
    // The great candle. uBurn: metres burnt away. The wax below the rim stays; its light and its glow follow the flame down
    candle: {
      vhead: "uniform float uBurn; varying float vZ;", vert: "float cut=.200,z=p.y; p.y=z<cut?min(z,cut-uBurn):z-uBurn; vZ=p.y; vR=(uRest*vec4(p,1.)).xyz;", fhead: "uniform float uBurn; varying float vZ;",
      frag: `vec2 q=place(vR,uBox,uAt),h=place(vR+vec3(0.,uBurn,0.),uBox,uAt); vec3 tint=cube(texture2D(tTint,h).rgb)*uTintRange; float z=vZ+uBurn, m=clamp((z-.0708)/.1652,0.,1.); vec3 lit=warm(h)+others(q)+gleam(tint);
        lit*=mix(vec3(1.),vec3(.24,.13,.06),.92*pow(m,2.6)); float g=pow(m,2.2)*1.0; gl_FragColor=vec4(lit+uHeat*tint+mix(vec3(1.,.24,.04),vec3(1.,.50,.15),pow(m,2.2))*g*uS[1]/${plates.range.candle.toFixed(4)},1.);`,
    },
    // The ring dial: painted at each of its five notches, blended in between, so its shine stays where the lamps are
    dial: { vhead: "uniform mat4 uPose[2]; varying vec3 vQ;", vert: "vR=(uPose[0]*vec4(position,1.)).xyz; vQ=(uPose[1]*vec4(position,1.)).xyz;", fhead: "uniform vec4 uAtB,uBoxB; uniform float uTurn; varying vec3 vQ;", frag: "vec2 a=place(vR,uBox,uAt),b=place(vQ,uBoxB,uAtB); vec3 c=mix(warm(a)+others(a),warm(b)+others(b),uTurn),tint=cube(texture2D(tTint,a).rgb)*uTintRange; gl_FragColor=vec4(c+gleam(tint)+tint*uHeat,1.);" },
    // The leather between the boards of the bellows, folded by the angle they stand at (hinge at x .03, y -.005)
    lung: { vhead: "uniform float uOpen;", vert: "{ vec2 r=p.xy-vec2(.03,-.005); float a=atan(r.y,r.x)*(1.+uOpen); p.xy=vec2(.03,-.005)+length(r)*vec2(cos(a),sin(a)); }", frag: "vec2 q=place(vR,uBox,uAt); gl_FragColor=vec4(warm(q)+others(q),1.);" },
    // The cat breathes: its flank swells, its head hardly moves
    cat: { vhead: "uniform vec3 uBreath,uStir;", vert: "{ vec3 c=vec3(-1.03,1.0,-1.32),d=vR-c; float k=smoothstep(.13,.03,length(d*vec3(.8,1.,1.))); vec3 up=vec3(d.x*.10,.0052,d.z*.10)*uBreath.x*k; float hd=smoothstep(-1.02,-1.12,vR.x); up.y+=.0016*uBreath.y*hd+.016*uStir.x*hd*hd+.0011*uStir.z*k; up.x-=.005*uStir.x*hd; up.x+=d.x*.075*uStir.y; up.y-=max(0.,vR.y-.95)*.11*uStir.y; p+=inverse(mat3(uRest))*up; }", frag: "vec2 q=place(vR,uBox,uAt); vec3 tint=cube(texture2D(tTint,q).rgb)*uTintRange; gl_FragColor=vec4(warm(q)+others(q)+gleam(tint)+tint*uHeat,1.);" },
  };
  const ALL = [0.0005, 0.0005, 0.9995, 0.9995];
  /** Where a cut-out lies: box in the picture (from the top), and the way from there to its place in the sheet. */
  const spot = (name) => { const b = plates.box[name], a = plates.at[name]; return b ? { uBox: { value: new THREE.Vector4(b[0] - 0.0012, 1 - b[3] - 0.0022, b[2] + 0.0012, 1 - b[1] + 0.0022) }, uAt: { value: new THREE.Vector4(a[0], a[1], 0, 0) } } : { uBox: { value: new THREE.Vector4(...ALL) }, uAt: { value: new THREE.Vector4() } }; };
  const material = (kind, name, rest, uniforms = {}, more = {}) => { const k = KIND[kind]; return new THREE.ShaderMaterial({ name: `tower-${kind}`, uniforms: { ...shared, ...spot(name), uRest: { value: rest ?? new THREE.Matrix4() }, uHeat: { value: new THREE.Vector3() }, ...uniforms }, vertexShader: VERT(k.vert, k.vhead ?? ""), fragmentShader: `${HEAD} ${k.fhead ?? ""} void main(){ ${k.frag} }`, side: THREE.DoubleSide, ...k.more, ...more }); };
  return {
    level, shared, material, spot,
    /** Light i of ${GLEAMS}: where, colour, strength, and how soft it is close by (metres squared). */
    gleam(i, pos, color, power, soft = 0.0004) { shared.uP.value[i].set(pos.x, pos.y, pos.z, power); shared.uC.value[i].set(color[0], color[1], color[2], soft); },
    update() { LAYERS.forEach((l, i) => { uS[i] = Math.max(0, level[l]) * (AS_STILL[l] ?? 1) * plates.range[l]; }); },
    dispose() { for (const l of [...LAYERS.map((l) => `t_${l}`), "tTint"]) shared[l].value.dispose(); },
  };
}

// ---- the last step, in the shared film chain: glow, the colours of the still (AgX, as a table) and a little grain. The table gives finished
// colours, so the renderer must not convert them again: study.js sets its output to linear.
export function createFinish(renderer, lut) {
  const cube = (() => { const n = 32, c = document.createElement("canvas"); c.width = n * n; c.height = n; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(lut, 0, 0); const p = g.getImageData(0, 0, n * n, n).data, d = new Uint8Array(n ** 3 * 4); for (let b = 0; b < n; b++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n * n + b * n + x) * 4, o = (b * n * n + y * n + x) * 4; for (let k = 0; k < 4; k++) d[o + k] = p[i + k]; } const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
  const uniforms = { tLut: { value: cube }, uExposure: { value: 1 }, uTime: { value: 0 }, uDusk: { value: 0 }, tWords: { value: null }, uInto: { value: new THREE.Matrix3() } };
  // The words lie over the finished picture in their own colours. What is under their rows, whatever it is, is blurred and dark: a small soft print of the words says where.
  const print = target(0, { depthBuffer: false }), WIDE = 1.12; print.setSize(288, 132); uniforms.tWords.value = print.texture; const M4 = new THREE.Matrix4(), press = new FullScreenQuad(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, uK: { value: 1 }, uRow: { value: 0.08 } }, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }",
    fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float uK,uRow; void main(){ vec2 p=(v-.5)*${WIDE.toFixed(2)}+.5; float s=0.,n=0.; for(int y=-3;y<=3;y++) for(int x=-3;x<=3;x++){ vec2 o=vec2(x,y),q=p+o*vec2(.0115,uRow*.30); float w=exp(-dot(o,o)*.16); n+=w; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) s+=w*min(.42,textureLod(t,q,5.).a); } float k=clamp(s/n/.34,0.,1.); gl_FragColor=vec4(vec3(k*(2.-k)),uK); }` }));
  const film = createFilm(renderer, { glow: { strength: 0.034, radius: 0.5, threshold: 0.9 }, uniforms, finish: {
    head: "uniform sampler3D tLut; uniform sampler2D tWords; uniform mat3 uInto; uniform float uExposure,uTime,uDusk; float grain(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }",
    body: "vec2 e=v-.5; vec3 at=uInto*vec3(v*2.-1.,1.); float m=texture2D(tWords,at.xy/at.z*vec2(1.,-1.)+.5).r; vec3 seen=raw(v); if(m>.004){ vec3 b=vec3(0.); for(int i=0;i<14;i++){ float f=float(i)+.5,r=sqrt(f/14.)*.0105; b+=min(raw(v+vec2(cos(f*2.39996),sin(f*2.39996)*1.777)*r),.35); } seen=mix(seen,b/14.,min(1.,m*1.6))*(1.-.86*m); halo*=1.-.94*m; } c=(seen+mix(halo,vec3(dot(halo,vec3(.45,.35,.2))),.35)*vec3(1.1,.92,.94))*uExposure*(1.-uDusk*smoothstep(.25,.95,length(e*vec2(1.,.8))*1.25)); vec3 s=(log2(max(c,1e-6)/.18)+10.)/17.; c=texture(tLut,clamp(s,0.,1.)*(31./32.)+.5/32.).rgb+(grain(gl_FragCoord.xy+fract(uTime)*61.)-.5)/200.;" } });
  return {
    /** The block of words and the soft print of its rows. row: the height of one, as a share of the block. */
    words(mesh, camera, dt, row) { const e = M4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld).elements; uniforms.uInto.value.set(e[0], e[4], e[12], e[1], e[5], e[13], e[3], e[7], e[15]).invert(); const n = uniforms.uInto.value.elements; for (const i of [0, 1, 3, 4, 6, 7]) n[i] /= WIDE; const u = press.material.uniforms; u.t.value = mesh.material.map; u.uK.value = 1 - Math.exp(-9 * dt); u.uRow.value = row; const was = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(print); press.render(renderer); renderer.setRenderTarget(null); renderer.autoClear = was; },
    film, exposure: uniforms.uExposure, dusk: uniforms.uDusk, render(scene, camera, time) { uniforms.uTime.value = time; film.render(scene, camera); }, dispose() { film.dispose(); cube.dispose(); } };
}
