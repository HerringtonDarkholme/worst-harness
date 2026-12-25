// The place behind her: one painting for each time of day, faded from one to the next. The sky drifts, the sea glitters, leaves and petals move,
// and near things move before far ones (depth.js).
import * as THREE from "three";
import { TIMES } from "./assets.js";
import { createHead, moved, onScreen, REACH, ROOM, SEEN, THINGS } from "./depth.js";
import { clamp, damp, paint, place, quad, view } from "./flat.js";

const PETALS = 54, FLAT = new THREE.DataTexture(new Uint8Array(4), 1, 1); FLAT.needsUpdate = true; // everything as far as the sky
export function createScene({ pictures, still, dice }) {
  const u = { a: { value: null }, b: { value: null }, c: { value: null }, m: { value: null }, z: { value: FLAT }, y: { value: FLAT }, za: { value: FLAT }, ya: { value: FLAT }, uHours: { value: new THREE.Vector3() }, uK: { value: 0 }, uTurn: { value: 1 }, uT: { value: 0 }, uFit: { value: new THREE.Vector2(1, 1) }, uHead: { value: new THREE.Vector2() }, uNight: { value: 0 }, uDrift: { value: still ? 0 : 1 }, uWind: { value: 0 }, uSun: { value: new THREE.Vector3(1, 1, 1) } };
  // a, b: two times of day of the place that is shown; c: the place that was shown before; m: what may move in the first; z, y: how far away everything is, in the first and in the one before; za, ya: what lies behind the near things there
  const back = quad(paint(u, `varying vec2 v; uniform sampler2D a,b,c,m,z,y,za,ya; uniform vec3 uHours; uniform float uK,uTurn,uT,uNight,uDrift,uWind; uniform vec2 uFit,uHead; uniform vec3 uSun;${SEEN}
    float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
    vec3 now(vec2 q){ return mix(texture2D(a,q).rgb,texture2D(b,q).rgb,uK); } vec3 past(vec2 q){ return texture2D(c,q).rgb; } vec3 nowBehind(vec2 q){ return mix(behind(za,q,uHours.x),behind(za,q,uHours.y),uK); } vec3 pastBehind(vec2 q){ return behind(ya,q,uHours.z); } vec3 fade; vec2 fly;
    // the clouds go a little way and start again, two at a time, one fading into the other. Only what is as far as the sky goes with them, never a leaf in front of it
    vec3 air(vec2 q){ float d=texture2D(z,q).r; return d<.01?now(q):nowBehind(q); } vec3 sky(vec2 q){ return fly.x<.0002?now(q):mix(air(q-fly*fade.x),air(q-fly*fade.y),fade.z); }
    SHOWN(shown,z,sky,nowBehind) SHOWN(before,y,past,pastBehind)
    void main(){
      vec2 o=(v-.5)*uFit+.5; vec4 s0=seen(z,o,uHead); vec2 p=s0.xy; vec3 k=texture2D(m,p).rgb; float t=uT*uDrift, f=fract(t*.018), g=fract(f+.5); fade=vec3(f-.5,g-.5,abs(f*2.-1.));
      fly=vec2(.020,.0016)*k.r*(1.-uNight)*step(s0.z,.01); /* a clear night: stars and moon stand still, or there would be two of each */
      vec2 q=p; q+=vec2(sin(p.y*34.+t*1.5+uWind)+.5*sin(p.x*61.+t*2.3),cos(p.x*29.+t*1.2))*.0011*k.b; q+=vec2(sin(p.y*260.-t*1.7)+sin(p.y*140.+p.x*30.+t*1.1),0.)*.0011*k.g;
      vec3 col=shown(vec4(q,s0.zw));
      // sparks on the water: small, short, and where the light already is
      vec2 cell=vec2(p.x*230.,p.y*330.), id=floor(cell); float s=h(id), on=pow(max(0.,sin(t*(1.2+s*2.2)+s*40.)),14.)*step(.78,h(id+7.)); vec2 e=fract(cell)-.5; float spark=on*smoothstep(.5,.05,abs(e.x)*.8+abs(e.y)*1.6)*k.g; col+=spark*mix(vec3(.75,.85,.9),vec3(.5,.55,.7),uNight)*(.35+dot(col,vec3(.5)));
      // stars breathe
      if(uNight>.01&&k.r>.01){ float l=dot(col,vec3(.333)), w1=.0045; if(l>.45){ vec3 m1=max(texture2D(b,p+vec2(w1,0.)).rgb,texture2D(b,p-vec2(w1,0.)).rgb), m2=max(texture2D(b,p+vec2(0.,w1*1.7)).rgb,texture2D(b,p-vec2(0.,w1*1.7)).rgb); l*=1.-smoothstep(.3,.5,dot(max(m1,m2),vec3(.333))); /* only points: the moon is large and does not flicker */ } col*=1.+k.r*uNight*smoothstep(.45,.8,l)*.22*sin(t*2.+h(floor(p*vec2(300.,170.)))*40.); }
      if(uTurn<1.){ float edge=smoothstep(0.,.16,uTurn*1.3-v.x-.08*sin(v.y*9.)); if(edge<1.) col=mix(before(seen(y,o,uHead)),col,clamp(edge,0.,1.)); }
      gl_FragColor=vec4(col*uSun,1.); }`, { transparent: false, blending: THREE.NoBlending }), 0);

  // Petals by day, small lights after dark. Each has a path of its own; the wind only carries all of them further.
  const make = (count, near) => {
    const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute("position", base.attributes.position); g.setAttribute("uv", base.attributes.uv); const s = new Float32Array(count * 4); for (let i = 0; i < s.length; i++) s[i] = dice(); g.setAttribute("seed", new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = count;
    const p = { uT: u.uT, uGo: { value: 0 }, uNight: u.uNight, uView: { value: new THREE.Vector2() }, uMoved: { value: new THREE.Vector2() }, uFree: { value: new THREE.Vector2(0, 1) }, uMany: { value: 0.5 } };
    const m = paint(p, `varying vec2 v; varying vec4 s; varying float on; uniform float uNight,uT; void main(){ vec2 q=(v-.5)*2.; float r=length(q);
      float petal=smoothstep(.06,-.06,length(q*vec2(1.55,1.)+vec2(0.,.1*q.x))-.86+.22*smoothstep(.35,.0,abs(q.x))*smoothstep(.5,1.,q.y)); vec3 pink=mix(vec3(1.,.80,.80),vec3(1.,.93,.90),v.y+.2*s.z); vec3 leaf=mix(vec3(.98,.62,.32),vec3(1.,.80,.50),v.y); vec4 day=vec4(mix(pink,leaf,step(.72,s.w)),1.)*petal*.92;
      float glow=pow(max(0.,1.-r),2.2)*(.55+.45*sin(uT*(1.+s.x)+s.y*30.)); vec4 dark=vec4(vec3(1.,.82,.45)*glow,glow*.25); gl_FragColor=mix(day,dark,uNight)*on; }`, {
      vertexShader: `attribute vec4 seed; varying vec2 v; varying vec4 s; varying float on; uniform float uT,uGo,uMany,uNight; uniform vec2 uView,uMoved,uFree;
        void main(){ v=uv; s=seed; float size=mix(${near ? "15.,30." : "7.,15."},seed.z)*uView.y/1080.; float go=uGo*(.6+.8*seed.y); vec2 at=vec2(fract(seed.x+go*.045+.02*sin(uT*.7+seed.w*20.)),fract(seed.y+go*.030*(1.-.7*uNight)));
          float a=seed.w*6.28+uT*(.5+seed.x); vec2 q=position.xy*vec2(1.,mix(.35+.65*abs(sin(a*1.3)),1.,uNight))*size; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; float x=at.x*1.1-.05; on=step(seed.w,uMany)*smoothstep(0.,.06,at.y)*smoothstep(1.,.93,at.y)*smoothstep(uFree.x-.02,uFree.x+.02,x)*smoothstep(uFree.y+.02,uFree.y-.02,x);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(vec2(x*uView.x,(1.05-at.y*1.1)*uView.y)+q+uMoved*mix(${near ? "1.15,1.75" : ".35,1."},seed.z),0.,1.); }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = near ? 3.9 : 1; return { mesh, p, dispose() { g.dispose(); base.dispose(); m.dispose(); } };
  };
  const far = make(PETALS, false), near = make(16, true); const eye = { fit: [1, 1], head: [0, 0], w: 1, h: 1 }, head = createHead({ still }); let now = 0, spot = "street", kept = null, before = null, then = 0, hour = 0, turn = 1;
  const group = new THREE.Group(); group.add(back, far.mesh, near.mesh);
  // How the light falls on her and on the small ones, for the same five hours.
  const LIGHT = [[1.0, 0.975, 0.955], [1, 1, 1], [1.02, 0.945, 0.85], [0.88, 0.82, 0.95], [0.80, 0.80, 0.95]], light = new THREE.Vector3(1, 1, 1);
  return {
    /** Where the thing that can be clicked stands now, in window pixels: left, top, right, bottom. */
    thing() { const { at: [a, b, c, d], depth } = THINGS[spot]; return [...onScreen([a, b], depth, eye), ...onScreen([c, d], depth, eye)]; },
    /** How far something at this depth is moved now, in window pixels: right, down. */ moved: (depth) => moved(depth, eye),
    group, light, near: near.mesh, get place() { return spot; }, get hour() { return hour; }, get turning() { return turn < 1; },
    go(to) { if (to === spot || turn < 1 || !pictures.get(`${to}-${TIMES[Math.min(4, Math.round(hour))]}`)) return; kept = pictures.get(`${spot}-${TIMES[Math.min(4, Math.round(hour))]}`); before = spot; then = Math.min(4, Math.round(hour)); spot = to; turn = still ? 1 : 0; },
    /** hour: 0 morning .. 4 night. */
    update(dt, { want, wind, mouse, hold }) {
      now += dt; place(back, 0, 0, view.w, view.h); hour = Math.abs(want - hour) > 1.5 && want < hour ? want : damp(hour, want, 0.5, dt); turn = Math.min(1, turn + dt / 1.2); const i = Math.min(3, Math.floor(hour)), f = clamp(hour - i), get = (k) => pictures.get(`${spot}-${TIMES[k]}`), near1 = get(i) ?? get(1) ?? get(0) ?? pictures.get("street-morning"), next = get(i + 1) ?? near1;
      u.a.value = near1; u.b.value = next; u.c.value = kept ?? near1; u.m.value = pictures.get(`${spot}-mask`); u.uK.value = f * f * (3 - 2 * f); u.uTurn.value = turn; u.uT.value = now; u.uNight.value = far.p.uNight.value = clamp(hour - 3); u.uWind.value += dt * wind * 2;
      head.update(dt, { ...mouse, hold }); const A = 1672 / 941, a = view.w / view.h, z = ROOM; Object.assign(eye, { fit: [a > A ? z : (z * a) / A, a > A ? (z * A) / a : z], head: [head.x * REACH[0], head.y * REACH[1]], w: view.w, h: view.h }); u.uFit.value.set(...eye.fit); u.uHead.value.set(...eye.head);
      u.z.value = pictures.get(`${spot}-depth`) ?? FLAT; u.y.value = (before && pictures.get(`${before}-depth`)) ?? FLAT; u.za.value = pictures.get(`${spot}-behind`) ?? near1; u.ya.value = (before && pictures.get(`${before}-behind`)) ?? u.c.value; { /* the hours whose pictures really stand there: the others may still be on their way */ const one = get(i) ? i : get(1) ? 1 : 0; u.uHours.value.set(one, get(i + 1) ? i + 1 : one, then); }
      { const p = LIGHT[i], q = LIGHT[i + 1]; light.set(...p.map((x, k) => x + (q[k] - x) * f)); }
      for (const s of [far, near]) { s.p.uView.value.set(view.w, view.h); { const [x, y] = moved(1, eye); s.p.uMoved.value.set(x, -y); } if (!still) s.p.uGo.value += dt * (0.45 + wind * 1.6); } far.p.uMany.value = 0.42 + 0.5 * wind; near.p.uMany.value = 0.25 + 0.45 * wind;
    }, head, dispose() { far.dispose(); near.dispose(); back.material.dispose(); },
  };
}
