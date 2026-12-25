// What magic looks like here: dust that glows, and circles of runes drawn in light. Two draw calls, whatever happens.
//   magic.dust({ n, at, spread, vel, speed, color, power, size, life, rise, drag, swirl, late })   sizes in metres; rise < 0 falls
//   magic.circle({ at, normal, turn, size, color, power, spin, fill, crack, seed, sides })          for this one frame
//   magic.lamp(at, color, power)   a light on the things around it, for this one frame; the three strongest are lit
import * as THREE from "three";

const MANY = 2600, RINGS = 14, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (n) => (Math.random() * 2 - 1) * n;
// The parts of the screen where words stand (left, bottom, right, top): the window and the scroll. Magic opens around them.
const OPEN = "uniform vec4 uWords,uPaper; uniform vec2 uSize; float beside(vec4 r,float soft){ vec2 p=gl_FragCoord.xy/uSize,d=max(r.xy-p,p-r.zw)*vec2(1.777,1.); return smoothstep(.0,soft,length(max(d,0.))); } float open(){ return beside(uWords,.045)*beside(uPaper,.02); }";
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
// Runes are three or four strokes on a small grid, chosen by a number. They are no alphabet.
const RUNES = /* glsl */ `float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
  float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/max(dot(d,d),1e-4),0.,1.)); }
  float rune(vec2 p,float n){ float s=step(.5,h1(n))*2.-1.,d=seg(p,vec2(-.18*s,-.8),vec2(-.18*s,.8)); float a=floor(h1(n+3.)*3.)*.5-.5,b=floor(h1(n+5.)*3.)*.5-.5; d=min(d,seg(p,vec2(-.18*s,a),vec2(.42*s,b+.25))); if(h1(n+7.)>.35) d=min(d,seg(p,vec2(.42*s,b+.25),vec2(-.18*s,-.1))); if(h1(n+9.)>.6) d=min(d,seg(p,vec2(-.45,.55-a),vec2(.4,.75-a))); return d; }`;

export function createMagic({ scene, gleam }) {
  // ---- dust: its way is worked out on the chip from how it was born
  const a = { aFrom: 3, aVel: 3, aTone: 4, aLife: 4, aMore: 2 }, g = new THREE.BufferGeometry(), put = {}; for (const [k, n] of Object.entries(a)) g.setAttribute(k, (put[k] = new THREE.BufferAttribute(new Float32Array(MANY * n), n).setUsage(THREE.DynamicDrawUsage))); g.setAttribute("position", put.aFrom); for (let i = 0; i < MANY; i++) put.aLife.setXYZW(i, -99, 1, 0, 0);
  const u = { uTime: { value: 0 }, uPx: { value: 600 }, uWords: { value: new THREE.Vector4(2, 2, 2, 2) }, uPaper: { value: new THREE.Vector4(2, 2, 2, 2) }, uSize: { value: new THREE.Vector2(1, 1) } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({ ...ADD, uniforms: u, vertexShader: `attribute vec3 aFrom,aVel; attribute vec4 aTone,aLife; attribute vec2 aMore; uniform float uTime,uPx; varying vec4 vC;
    void main(){ float age=uTime-aLife.x,t=age/aLife.y; if(t<0.||t>=1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; } float d=aMore.x,k=aLife.x*37.+aFrom.x*90.; vec3 p=aFrom+aVel*(1.-exp(-d*age))/d; p.y+=.5*aLife.w*age*age; p+=aMore.y*t*vec3(sin(age*2.9+k),sin(age*2.1+k*1.7)*.6,cos(age*2.5+k*.6));
      vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float r=aLife.z*uPx*(1.-.5*t)/-v.z; gl_PointSize=max(r,1.6); vC=vec4(aTone.rgb*aTone.w*min(1.,r/1.6)*min(1.,r/1.6),smoothstep(0.,.08,t)*pow(1.-t,1.4)*(.75+.25*sin(age*19.+k))); }`,
    fragmentShader: OPEN + "varying vec4 vC; void main(){ float d=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(vC.rgb*vC.a*(exp(-d*d*5.)+.6*smoothstep(.35,0.,d))*smoothstep(1.,.7,d)*open(),1.); }" })); points.frustumCulled = false; points.renderOrder = 45; scene.add(points);
  let next = 0; const range = (from, to) => { for (const [k, n] of Object.entries(a)) { put[k].addUpdateRange(from * n, (to - from) * n); put[k].needsUpdate = true; } };

  // ---- circles: a square each, turned to where it lies
  const q = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)), set = {}; for (const [k, n] of Object.entries({ iAt: 4, iUp: 3, iSide: 3, iTone: 4, iHow: 4, iKind: 2 })) q.setAttribute(k, (set[k] = new THREE.InstancedBufferAttribute(new Float32Array(RINGS * n), n).setUsage(THREE.DynamicDrawUsage))); q.instanceCount = 1;
  const rings = new THREE.Mesh(q, new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec4 iAt,iTone,iHow; attribute vec3 iUp,iSide; attribute vec2 iKind; varying vec2 q; varying vec4 vC,vH; varying vec2 vK; void main(){ q=position.xy; vC=iTone; vH=iHow; vK=iKind; gl_Position=iTone.a<.001?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(iAt.xyz+(iSide*q.x+iUp*q.y)*iAt.w,1.); }`,
    fragmentShader: `varying vec2 q; varying vec4 vC,vH; varying vec2 vK; uniform float uTime; ${OPEN} ${RUNES}
    void main(){ float r=length(q),a=atan(q.y,q.x),spin=vH.x,crack=vH.z,seed=vH.w; if(r>1.) discard; // spin, fill, crack, seed
      float part=floor((a+3.1416)*1.75+seed),h=h1(part+seed); r+=crack*(h-.35)*.34; float gone=crack*step(1.-crack*1.05,h1(part*3.+seed)),w=fwidth(r)*.9+.002; if(r>1.) discard;
      #define L(at,wide) smoothstep(wide+w,wide*.4,abs(r-(at)))
      float c=L(.965,.006)+.7*L(.90,.003)+.8*L(.655,.004); float t=mod(a*.15915+.75,1.); c+=1.5*smoothstep(vH.y,vH.y-.004,1.-t)*L(.932,.013);
      float n=vK.y,s=(a+spin)*.15915*n,id=floor(s); vec2 cell=vec2((fract(s)-.5)*2.1,(r-.777)/.088); if(abs(cell.y)<1.2) c+=smoothstep(.11+w*9.,.05,rune(cell,mod(id,n)+seed*7.))*(.72+.28*sin(uTime*2.+id*1.7));
      float b=spin*-1.6,sides=vK.x,in_=0.; for(int i=0;i<7;i++){ if(float(i)>=sides) break; float e=b+float(i)*6.28318/sides; in_=max(in_,smoothstep(.004+w,.001,abs(dot(q,vec2(cos(e),sin(e)))-.655*cos(3.1416*(sides>4.?2.:1.)/sides)))); } c+=in_*.62*step(r,.655); c+=L(.20,.004)*.7+.5*smoothstep(.05,.0,r);
      c+=.10*exp(-abs(r-.80)*9.)+.05*smoothstep(1.,.0,r); gl_FragColor=vec4(vC.rgb*vC.a*c*(1.-gone)*open(),1.); }` })); rings.frustumCulled = false; rings.renderOrder = 44; scene.add(rings);
  const X = V(), Y = V(), N = V(), UP = V(0, 1, 0), BACK = V(0, 0, -1); let used = 0, lamps = [];

  return {
    u,
    dust({ n = 1, at, spread = 0, vel = null, speed = 0, color, power = 1, size = 0.004, life = 1, rise = 0, drag = 1.5, swirl = 0, late = 0 }) {
      const many = Math.min(400, Math.floor(n) + (Math.random() < n % 1 ? 1 : 0)), first = next; if (!many) return; const s = typeof spread === "number" ? { x: spread, y: spread, z: spread } : spread;
      for (let i = 0; i < many; i++) { const o = next, th = Math.random() * 6.2832, z = rnd(1), k = Math.sqrt(1 - z * z), v = speed * (0.3 + 0.7 * Math.random()); put.aFrom.setXYZ(o, at.x + rnd(s.x), at.y + rnd(s.y), at.z + rnd(s.z)); put.aVel.setXYZ(o, (vel?.x ?? 0) + Math.cos(th) * k * v, (vel?.y ?? 0) + z * v, (vel?.z ?? 0) + Math.sin(th) * k * v); put.aTone.setXYZW(o, color[0], color[1], color[2], power * (0.6 + 0.6 * Math.random())); put.aLife.setXYZW(o, u.uTime.value + Math.random() * late, life * (0.55 + 0.45 * Math.random()), size * (0.6 + 0.8 * Math.random()), rise); put.aMore.setXY(o, drag, swirl); next = (next + 1) % MANY; }
      if (next > first) range(first, next); else { range(first, MANY); if (next) range(0, next); }
    },
    circle({ at, normal = UP, turn = 0, size, color, power = 1, spin = 0, fill = 0, crack = 0, seed = 1, sides = 5, runes = 22 }) {
      if (used >= RINGS || power < 0.002) return; N.copy(normal).normalize(); X.crossVectors(Math.abs(N.y) > 0.9 ? BACK : UP, N).normalize(); Y.crossVectors(N, X); const c = Math.cos(turn), s = Math.sin(turn); set.iSide.setXYZ(used, X.x * c + Y.x * s, X.y * c + Y.y * s, X.z * c + Y.z * s); set.iUp.setXYZ(used, Y.x * c - X.x * s, Y.y * c - X.y * s, Y.z * c - X.z * s);
      set.iAt.setXYZW(used, at.x, at.y, at.z, size); set.iTone.setXYZW(used, color[0], color[1], color[2], power); set.iHow.setXYZW(used, spin, fill, crack, seed); set.iKind.setXY(used, sides, runes); used++;
    },
    lamp(at, color, power) { if (power > 0.0002) lamps.push({ at: at.clone(), color, power }); },
    begin(dt) { u.uTime.value += dt; used = 0; lamps = []; },
    flush() { for (let i = Math.max(1, used); i--; ) if (i >= used) set.iTone.setW(i, 0); q.instanceCount = Math.max(1, used); for (const k of Object.values(set)) k.needsUpdate = true; lamps.sort((x, y) => y.power - x.power); for (let i = 0; i < 3; i++) { const l = lamps[i]; gleam(i + 1, l?.at ?? N, l?.color ?? [0, 0, 0], l?.power ?? 0, 0.0009); } },
  };
}
