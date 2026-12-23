// Thousands of sprays of leaves, each a bent card that light can shine through. What happened to a file is written into a small table that every spray of that
// file reads: glow, green or red, turned to you, wilted, in blossom, cut.
//   const leaves = createLeaves(tree, textures)     leaves.set(twig, { glow, tone, cut, wilt, bloom, turn })   leaves.kind("oak")   leaves.update(dt)
import * as THREE from "three";
import { AIR, damp, LIGHT, NOISE, U } from "./light.js";
const ROW = 64, KINDS = { oak: 0, cherry: 1, pine: 2, apple: 3 }, NAMES = ["glow", "tone", "cut", "wilt", "bloom", "turn", "bud", "near"];
export const KIND = { oak: { size: 0.4, tint: "#ffffff", leaf: "oak", bark: "#ffffff" }, cherry: { size: 0.4, tint: "#ffffff", leaf: "apple", bark: "#d9b7a8" }, pine: { size: 0.45, tint: "#e6eee6", leaf: "pine", bark: "#f2c9a8" }, apple: { size: 0.39, tint: "#f4ffe2", leaf: "apple", bark: "#e4dccd" } };

export function createLeaves(tree, tex) {
  const s = tree.sprays, n = s.n, rows = Math.ceil(tree.twigs.length / ROW), table = new Float32Array(ROW * rows * 2 * 4), map = new THREE.DataTexture(table, ROW, rows * 2, THREE.RGBAFormat, THREE.FloatType); map.needsUpdate = true; const now = tree.twigs.map(() => null), want = new Map();
  // the card: narrow at its stem, bent back and hanging a little at the tip
  const card = new THREE.PlaneGeometry(1, 1, 2, 3), p = card.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 0.5; p.setXYZ(i, x * (1 - 0.12 * y), y - 0.05, -0.42 * x * x - 0.2 * y * y); } card.computeVertexNormals();
  const geo = new THREE.InstancedBufferGeometry(); geo.index = card.index; for (const k of ["position", "normal", "uv"]) geo.setAttribute(k, card.attributes[k]); const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => s.pos[b * 3 + 2] - s.pos[a * 3 + 2]); // nearest first: what is hidden costs less
  const aPos = new Float32Array(n * 4), aDir = new Float32Array(n * 4), aMore = new Float32Array(n * 4); order.forEach((i, k) => { aPos.set([s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2], s.dice[i]], k * 4); aDir.set([s.dir[i * 3], s.dir[i * 3 + 1], s.dir[i * 3 + 2], s.size[i]], k * 4); aMore.set([s.twig[i], s.shade[i], (s.dice[i] * 7.13) % 1, (s.dice[i] * 13.7) % 1], k * 4); });
  geo.setAttribute("aPos", new THREE.InstancedBufferAttribute(aPos, 4)); geo.setAttribute("aDir", new THREE.InstancedBufferAttribute(aDir, 4)); geo.setAttribute("aMore", new THREE.InstancedBufferAttribute(aMore, 4)); geo.instanceCount = n;
  const uniforms = { ...U, tLeaf: { value: tex.oak }, tBloom: { value: tex.cherry }, tFile: { value: map }, uRows: { value: rows * 2 }, uSize: { value: 0.72 }, uTint: { value: new THREE.Color("#fff") }, uKind: { value: 0 }, uBloom: { value: 0 }, uGrow: { value: 1 }, uSee: { value: new THREE.Vector4(0, 0, 0, 0) }, uEyeAt: { value: new THREE.Vector3(-5, 2, 24) } };
  const head = `${AIR} attribute vec4 aPos,aDir,aMore; uniform sampler2D tFile; uniform float uRows,uSize,uGrow,uSeason,uSnow,uKind,uBloom,uThink; uniform vec4 uSee; uniform vec3 uEyeAt; varying vec2 vUv; varying vec3 vP,vN,vCard; varying vec4 vF,vG,vA; varying float vBare;
    void place(out vec3 p,out vec3 nn,float grow){ float id=aMore.x; vec2 at=vec2(mod(id,${ROW}.)+.5,floor(id/${ROW}.)*2.+.5); vF=texture2D(tFile,at/vec2(${ROW}.,uRows)); vG=texture2D(tFile,(at+vec2(0.,1.))/vec2(${ROW}.,uRows));
      float r=aPos.w, touched=max(vF.x,vG.y); vBare=smoothstep(0.,.12,uSeason-(2.05+.95*fract(r*5.3)))*(1.-touched)*(uKind==2.?.12:1.);
      vec3 up=aDir.xyz, eye=normalize(uEyeAt-aPos.xyz), side=normalize(vec3(fract(r*17.)-.5,fract(r*31.)-.5,fract(r*47.)-.5)); vec3 face=normalize(mix(side,eye,.52+.4*vG.y)); vec3 x=normalize(cross(up,face)); vec3 z=cross(x,up); up=normalize(up+vec3(0.,-.55*vF.w-.12*fract(r*9.),0.));
      float flut=sin(uTime*(4.2+r*3.)+r*40.)*(.05+.10*uWind+.32*uGust); vec4 br=uBreath; float wave=exp(-pow(distance(aPos.xyz,br.xyz)-br.w,2.)*2.2)*step(.01,br.w); flut+=sin(uTime*13.+r*20.)*.35*wave;
      float c=cos(flut),q=sin(flut); vec3 x2=x*c+z*q; z=z*c-x*q; x=x2; float young=smoothstep(1.,0.,uSeason); float sz=uSize*uGrow*aDir.w*(1.-.3*young)*(1.-vBare)*(1.-vF.z)*(1.+.22*vF.x+.15*vG.y);
      if(uSee.w>0.){ vec2 dd=(aPos.xy-uSee.xy); float k=1.-smoothstep(uSee.w*.55,uSee.w,length(dd)); sz*=1.-k*step(uSee.z-.9,aPos.z)*.93*(1.-.8*vF.x); }
      vec3 o=position*sz*grow; p=aPos.xyz+x*o.x+up*o.y+z*o.z; nn=normalize(x*normal.x+up*normal.y+z*normal.z); p+=sway(aPos.xyz); vCard=nn; vA=vec4(r,aMore.y,aMore.z,wave); }`;
  const cell = "vec2 q=floor(vec2(aMore.w*2.,aMore.z*2.)); float flip=step(.5,fract(aPos.w*3.7)); vUv=(vec2(mix(uv.x,1.-uv.x,flip),uv.y)+q)*.5;";
  const vertexShader = `${head} void main(){ vec3 p,nn; place(p,nn,1.); ${cell} vec3 c=vec3(0.,6.2,0.); vN=normalize((aPos.xyz-c)*vec3(1.,1.15,1.25)); vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
  const alpha = `float al; vec4 t; float bl=clamp(max(uBloom*step(vA.z,uBloom*1.02),vG.x),0.,1.); bool fl=bl>.02&&fract(vA.x*11.3)<bl; vec2 f=vUv*512.; float mip=max(0.,.5*log2(max(dot(dFdx(f),dFdx(f)),dot(dFdy(f),dFdy(f))))); t=fl?texture2D(tBloom,vUv):texture2D(tLeaf,vUv); al=t.a*(1.+mip*.22);`;
  const fragmentShader = `${LIGHT} ${NOISE} uniform sampler2D tLeaf,tBloom; uniform vec3 uTint; uniform float uKind,uBloom,uThink,uTime; varying vec2 vUv; varying vec3 vP,vN,vCard; varying vec4 vF,vG,vA; varying float vBare;
    vec3 fall(float r,float k){ vec3 a=vec3(.62,.50,.07), b=vec3(.78,.33,.045), c=vec3(.56,.13,.04), d=vec3(.36,.19,.07); if(uKind==1.){ a=vec3(.8,.36,.07); b=vec3(.75,.17,.05); c=vec3(.52,.07,.05); } if(uKind==3.){ a=vec3(.72,.62,.1); b=vec3(.74,.46,.08); c=vec3(.6,.27,.06); } r=clamp(r*.75+k*.35,0.,1.); return r<.4?mix(a,b,r/.4):r<.8?mix(b,c,(r-.4)/.4):mix(c,d,(r-.8)/.2); }
    void main(){ ${alpha} if(vBare>.98) discard; al=clamp((al-.42)/max(fwidth(al),.12)+.5,0.,1.); if(al<.06) discard;
      vec3 c=t.rgb*uTint; float l=dot(c,vec3(.3,.6,.1)); float leafy=fl?0.:smoothstep(-.02,.05,c.g-c.r*.93); float r=vA.x;
      if(!fl){ c=mix(vec3(l),c,1.05)*mix(vec3(.80,.86,.78),vec3(1.18,1.08,.9),fract(r*3.1)); float late=smoothstep(1.15+.55*fract(r*7.7),1.85+.35*fract(r*7.7),uSeason)*(uKind==2.?.18:1.); vec3 old=fall(fract(r*2.3),clamp(uSeason-1.6,0.,1.))*(l/.19); old*=.72; c=mix(c,old,late*mix(.55,1.,leafy)); float young=smoothstep(.9,0.,uSeason); c=mix(c,c*vec3(1.35,1.32,.75)+vec3(.02,.03,0.),young*leafy); c=mix(c,vec3(.33,.22,.10)*(l/.2),vF.w*.9); } else { c=mix(c,c*vec3(1.05,.86,.91),.55+.3*fract(r*5.)); }
      vec3 v=normalize(uEye-vP), k=normalize(vCard); if(dot(k,v)<0.) k=-k; vec3 n=normalize(k*.62+normalize(vN)*.72); float ao=mix(.05,1.,vA.y*vA.y*.6+vA.y*.4); float s=shade(vP,2.2);
      float front=max(0.,dot(n,uSun)), back=max(0.,dot(-k,uSun))*.75+.25, thru=pow(max(0.,dot(-v,normalize(uSun+vec3(.45,-.55,-.55)))),3.); float old2=smoothstep(1.4,2.2,uSeason); vec3 glowc=c*c*(fl?vec3(1.4):mix(vec3(2.0,2.15,.8),vec3(1.1,1.,.6),old2))+c*mix(vec3(.17,.21,.04),vec3(.16),old2);
      vec3 o=c*(uSunC*front*s*.95+sky2(n)*ao*1.02); o+=glowc*uSunC*s*back*(.34+.9*thru)*(fl?.35:1.); o+=glowc*sky2(vec3(0.,1.,0.))*ao*.22;
      vec3 h=normalize(v+uSun); float wax=fl?0.:leafy; o+=uSunC*s*pow(max(0.,dot(normalize(k+n*.4),h)),26.)*.10*wax; o+=uSkyC*pow(1.-max(0.,dot(k,v)),3.)*.07*wax*ao;
      o=mix(o,vec3(.8,.85,.93)*(uSunC*front*s*.4+uSkyC*.75*ao),uSnow*smoothstep(.1,.6,n.y)*.8);
      vec3 tone=vF.y>.01?vec3(.35,1.5,.25):vF.y<-.01?vec3(1.9,.35,.18):vec3(1.62,1.34,.20); float rel=clamp(l*4.6,.25,1.7); vec3 lit2=tone*(.07+.36*rel*rel)*(.7+.55*max(0.,dot(n,uSun))+.25*thru); o=mix(o,lit2,vF.x*.8); float th=uThink*smoothstep(.55,1.,sin(vP.y*1.1-uTime*1.7+sin(vP.x*.8+uTime*.4)*1.4)); o+=c*vec3(2.6,2.2,1.)*th; o+=c*vec3(1.2,1.2,.7)*vA.w*.45;
      gl_FragColor=vec4(mist(o,vP),al); }`;
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: THREE.DoubleSide, alphaToCoverage: true });
  const cast = new THREE.ShaderMaterial({ uniforms, vertexShader: `${head} void main(){ vec3 p,nn; place(p,nn,1.); ${cell} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `uniform sampler2D tLeaf,tBloom; uniform float uBloom; varying vec2 vUv; varying vec4 vF,vG,vA; varying float vBare; void main(){ ${alpha} if(al<.45||vBare>.98) discard; gl_FragColor=vec4(1.); }`, side: THREE.DoubleSide, colorWrite: false });
  const mesh = new THREE.Mesh(geo, mat), caster = new THREE.Mesh(geo, cast); mesh.frustumCulled = caster.frustumCulled = false;
  const put = (k, v) => { const o = (Math.floor(k / ROW) * 2 * ROW + (k % ROW)) * 4; NAMES.forEach((name, i) => { table[(i < 4 ? o : o + ROW * 4) + (i % 4)] = v[name] ?? 0; }); };
  // For now "turn" is read as the second value of the second row, "bloom" as the first.
  return {
    mesh, caster, uniforms, kind(name) { const k = KIND[name]; uniforms.tLeaf.value = tex[k.leaf]; uniforms.uSize.value = k.size; uniforms.uTint.value.set(k.tint); uniforms.uKind.value = KINDS[name]; },
    /** What a file's leaves should look like; they get there softly. fast: how quickly. */
    set(k, change, fast = 5) { const w = want.get(k) ?? { fast }; Object.assign(w, change, { fast }); want.set(k, w); now[k] ??= {}; },
    get(k) { return now[k] ?? {}; },
    update(dt) { if (!want.size) return; for (const [k, w] of want) { const v = now[k]; let busy = false; for (const name of NAMES) if (w[name] !== undefined) { const to = w[name]; v[name] = damp(v[name] ?? 0, to, w.fast, dt); if (Math.abs(v[name] - to) < 0.004) v[name] = to; else busy = true; } put(k, v); if (!busy) want.delete(k); } map.needsUpdate = true; },
    clear() { want.clear(); now.fill(null); table.fill(0); map.needsUpdate = true; },
    dispose() { geo.dispose(); mat.dispose(); cast.dispose(); map.dispose(); },
  };
}
