// The big set's picture tube, built as an old set makes its picture, in the order in which the light takes its way:
//   beam        the picture is drawn in lines. Where it is bright the line is wide and nearly closes the gap to the next one, where it is dark one sees the lines. Their distance is a whole number of pixels of the screen, so no pattern of its own appears
//   phosphor    a fine slot mask, a soft bloom round bright letters, a trace of coloured rim towards the corners
//   afterglow   what goes fades within about 0.15 s, what comes is bright at first and settles. `trail` is the picture as it was a moment ago: where it is brighter than now, something has gone, where it is darker, something has come
//   glass       curved, darker to the edge, with the lights of the room in it: lights([{ at: [x, y] in points of the window, size, color, strength }])
//   life        a hum bar one hardly sees and a trace of noise in the dark; both stand still with reduced motion
//   moments     it warms up when the theme opens, and the picture shivers once when the session changes. Never else
// The words come as a scene of sheets and stay as they are: only here they become a picture. through(x, y): which place of the flat writing one sees at a place of the window.
import * as THREE from "three";

const BEND = 0.0095, // the curve of the glass; through() and the shader need the same
  DEPTH = 0.70, // of the lines
  STEPS = 0.6, // how much a letter is made of lines
  MASK = 0.09, BLOOM = 2.0, RIM = 0.6, GRAIN = 1, SHINE = 1.2; // slot mask, glow round letters, coloured rim, noise and hum, the room in the glass
const LIGHTS = 10, SETTLE = 0.05, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function createTube({ shader, renderer, still, maps, win, u: point }, NOISE, ink) {
  let inked = null, trails = [], front = 0, was = "", restless = 0, since = 0, box = [0, 0, 1, 1], power = still ? 1 : 0, jolt = 0, who = null, fresh = true;
  const vec = (n) => Array.from({ length: LIGHTS }, () => (n === 4 ? new THREE.Vector4(0, 0, 1, 0) : new THREE.Vector3()));
  const U = { ink: { value: null }, trail: { value: null }, room: { value: maps.room }, size: { value: new THREE.Vector2(1, 1) }, light: { value: 0 }, line: { value: 4 }, fine: { value: 1 }, awake: { value: 0 }, power: { value: power }, jolt: { value: 0 }, spot: { value: vec(4) }, shine: { value: vec(3) } };
  const glass = shader(6.5, U, `varying vec2 q; varying vec2 p; uniform sampler2D ink,trail,room; uniform vec2 size; uniform float now,up,u,light,line,fine,awake,power,jolt; uniform vec4 spot[${LIGHTS}]; uniform vec3 shine[${LIGHTS}]; ${NOISE}
    const float k_bend=${BEND.toFixed(4)},k_depth=${DEPTH.toFixed(3)},k_steps=${STEPS.toFixed(3)},k_mask=${MASK.toFixed(3)},k_bloom=${BLOOM.toFixed(3)},k_rim=${RIM.toFixed(3)},k_noise=${GRAIN.toFixed(3)},k_shine=${SHINE.toFixed(3)};
    vec3 code(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
    void main(){ vec2 d=q*2.-1.; float r=dot(d,d); vec2 k=q+d*r*k_bend;
      k.x+=jolt*(sin(q.y*7.+now*31.)*.010+sin(q.y*23.-now*47.)*.004); k.y+=jolt*sin(now*38.)*.004; // the session changes: the picture has to find its hold again
      float wide=smoothstep(0.,.30,power),high=mix(.004,1.,smoothstep(.26,.80,power)); vec2 seen=.5+(k-.5)/vec2(max(wide,.02),high); float there=step(max(abs(seen.x-.5),abs(seen.y-.5)),.5); k=seen; // it warms up: a point, a line, the picture
      // beam
      float fy=gl_FragCoord.y,mid=line<2.5?.5:line*.5,off=floor(fy/line)*line+mid-fy; vec2 s=vec2(k.x,1.-k.y),at=s+vec2(0.,off/size.y*k_steps);
      vec4 t=texture2D(ink,at)*there; vec2 rim=d*r*k_rim*.00055; t.r=texture2D(ink,at-rim).r*there; t.b=texture2D(ink,at+rim).b*there; vec3 near=textureLod(ink,s,3.2).rgb*there,far=textureLod(ink,s,5.6).rgb*there;
      float edge=1.-smoothstep(.55,1.38,length(d*vec2(.94,.96))); vec3 c=mix(vec3(.011,.013,.012),vec3(.056,.072,.063),edge)*(1.+light*.35)+vec3(.012,.010,.006)*light*edge; c+=vec3(.010,.011,.009)*k_depth*edge;
      c+=vec3(.016,.014,.010)*k_noise*smoothstep(.34,0.,abs(fract(q.y*.62-now*.045)-.5))*edge; c+=(hash(gl_FragCoord.xy+fract(floor(now*24.)*.137)*91.)-.5)*.016*k_noise*edge; // hum and noise, in the ground only: words lie over it
      c=c*(1.-t.a)+code(max(t.rgb,0.)/max(t.a,1e-4))*t.a;
      if(awake>.001){ vec3 then=texture2D(trail,s).rgb,here=textureLod(ink,s,1.).rgb; c+=code(max(then-here,0.))*vec3(.34,.23,.12)*awake*there; c*=1.+.30*awake*smoothstep(.02,.4,dot(max(here-then,0.),vec3(.4))); }
      c*=1.+k_depth*.22; c/=max(1.,max(c.r,max(c.g,c.b))); float lum=clamp(max(c.r,max(c.g,c.b)),0.,1.),w=.27+.50*lum,beam=exp(-off*off/(line*line*w*w)); c*=mix(1.,beam,k_depth*step(1.5,line));
      // phosphor
      float col=mod(floor(gl_FragCoord.x),3.),slot=step(mod(floor(fy)+mod(floor(gl_FragCoord.x/3.),2.)*line,line*2.),.5); vec3 m=vec3(1.-k_mask)+3.*k_mask*vec3(step(col,.5),step(abs(col-1.),.5),step(1.5,col)); c*=mix(vec3(1.),m*(1.-slot*k_mask*1.6),fine);
      float lit=smoothstep(.012,.10,max(near.r,near.g)),wide_=smoothstep(.012,.10,max(far.r,far.g)); c+=(code(near)*.055*lit+code(far)*.050*wide_)*k_bloom*vec3(1.,.86,.58)*(1.-.55*lum); /* letters glow, the ground behind code does not */
      c+=vec3(1.,.90,.68)*.85*pow(1.-high,3.)*wide*exp(-pow((q.y-.5)/(high*.5+.004),2.))*smoothstep(.5*wide+.01,.5*wide-.06,abs(q.x-.5))*step(.004,power);
      // glass: what one sees in it is the room. Where the words are it is nearly nothing
      float out_=smoothstep(.62,1.30,length(d)); vec3 club=textureLod(room,vec2(.10+.80*q.x,1.-(.05+.62*q.y)),5.).rgb; c+=club*club*(.006+.050*out_)*k_shine*up;
      for(int i=0;i<${LIGHTS};i++){ vec2 e=(q+d*r*.03-spot[i].xy)*vec2(1.7,1.); e=vec2(e.x*.91+e.y*.41,(e.y*.91-e.x*.41)*(1.+spot[i].w))/spot[i].z; float a=exp(-dot(e,e)*2.2); /* w: how much longer than high, along the beams of the room */ c+=shine[i]*a*(.10+.90*out_)*k_shine*up; }
      float side=pow(abs(d.x),18.)*(1.-pow(abs(d.y),6.)),lip=pow(abs(d.y),26.); c+=vec3(.16,.050,.085)*side*(.35+.65*cloud(vec2(q.x*9.,q.y*5.)))*up*.55+vec3(.09,.035,.055)*lip*(1.-pow(abs(d.x),10.))*up*.5; // the neon and the lamps, in the bent rim
      gl_FragColor=vec4(c,1.); }`);
  // the picture a moment ago, at half the size: it follows the picture and is only worked out while the two differ
  const own = new THREE.Scene(), eye = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -1, 1), plane = new THREE.PlaneGeometry(1, 1), follow = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { ink: U.ink, last: { value: null }, much: { value: 1 } }, vertexShader: "varying vec2 q; void main(){ q=uv; gl_Position=vec4(position.xy*2.,0.,1.); }", fragmentShader: "varying vec2 q; uniform sampler2D ink,last; uniform float much; void main(){ gl_FragColor=vec4(mix(texture2D(last,q).rgb,textureLod(ink,q,1.).rgb,much),1.); }" }); { const m = new THREE.Mesh(plane, follow); m.frustumCulled = false; own.add(m); }
  const target = (w, h, more) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { depthBuffer: false, type: THREE.HalfFloatType, ...more }), clear = () => { inked?.dispose(); for (const t of trails) t.dispose(); };
  const tube = {
    glass,
    resize(r, ratio) { box = r; clear(); const w = (r[2] - r[0]) * ratio, h = (r[3] - r[1]) * ratio; inked = target(w, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); trails = still ? [] : [target(w / 2, h / 2), target(w / 2, h / 2)]; U.ink.value = inked.texture; U.trail.value = trails[0]?.texture ?? inked.texture; U.size.value.set(inked.width, inked.height); was = ""; fresh = true;
      const share = ratio / (globalThis.devicePixelRatio ?? 1), high = (w * 0.0108) / share; /* how high a small letter is, in pixels of the screen: six or seven lines go through it */ U.line.value = share > 0.99 ? clamp(Math.round(high / 6.6), 1, 4) : high > 13 && Number.isInteger(share * 4) ? share * 4 : 1; U.fine.value = share > 0.99 && ratio > 1.4 ? 1 : 0; /* a slow machine draws three pixels where the screen has four, or two: a line stays four of the screen, so nothing beats */ glass.at(r); },
    through(x, y) { const w = box[2] - box[0], h = box[3] - box[1], dx = ((x - box[0]) / w) * 2 - 1, dy = ((y - box[1]) / h) * 2 - 1, d = (dx * dx + dy * dy) * BEND; return [x + dx * d * w, y + dy * d * h]; },
    /** What shines into the room, as one sees it in the glass. */ lights(list) { for (let i = 0; i < LIGHTS; i++) { const l = list[i], s = U.spot.value[i]; if (!l) { U.shine.value[i].set(0, 0, 0); continue; } const k = point.value; s.set(0.04 + (0.92 * l.at[0] * k) / win.value.x, 0.02 + (0.96 * l.at[1] * k) / win.value.y, l.size, l.long ?? 0); U.shine.value[i].copy(l.color).multiplyScalar(l.strength * 0.13); } },
    /** light: how bright the set stands; session: when it changes the picture shivers; shown: the theme has opened. */
    update(dt, { light, session, shown }) { U.light.value = light; since += dt; if (!still && shown > 0.02) power = Math.min(1, power + dt / 0.95); if (session !== who) { if (who != null && session != null && !still) jolt = 1; who = session ?? who; } jolt = jolt < 0.01 ? 0 : jolt * Math.exp(-dt / 0.13); U.jolt.value = jolt; U.power.value = power; },
    /** Draws the words anew when they have changed. */
    draw(W, H) {
      let sum = 0; for (const m of ink.scene.children) if (m.visible) { const p = m.position, c = m.scale; sum = (sum * 31 + (m.material.map?.id ?? 0) * 7 + (m.material.map?.version ?? 0) + (m.userData.drawn ?? 0) * 13.7 + p.x * 3.1 + p.y * 5.3 + c.x * 1.7 + c.y * 2.9 + m.material.opacity * 11.3 + m.id) % 1e9; } const sign = `${sum}`; if (!inked) return;
      if (sign !== was) { was = sign; restless = 0.45; const cam = ink.camera; cam.left = box[0]; cam.right = box[2]; cam.top = H - box[1]; cam.bottom = H - box[3]; cam.updateProjectionMatrix(); renderer.setRenderTarget(inked); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(ink.scene, cam); renderer.setClearColor(0, 1); }
      if (still || (restless <= 0 && !fresh)) { U.awake.value = 0; since = 0; return; } restless -= since; follow.uniforms.last.value = trails[front].texture; follow.uniforms.much.value = fresh ? 1 : 1 - Math.exp(-since / SETTLE); since = 0; fresh = false; front = 1 - front; renderer.setRenderTarget(trails[front]); renderer.render(own, eye); U.trail.value = trails[front].texture; U.awake.value = clamp(restless / 0.1);
    },
    again() { was = ""; fresh = true; }, dispose() { clear(); follow.dispose(); plane.dispose(); },
  };
  return tube;
}
