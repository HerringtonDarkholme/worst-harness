import { fitted } from "../../engine/fit.js";
import * as THREE from "three";
import { LABEL } from "../../engine/fonts.js";

// The rear mirror: what is behind you. Earlier sessions follow as cars, and a storm gathers as the context runs out.
// Pointing at it makes it grow, so that the names can be read; the wheel looks further back.
const SLOTS = [{ u: 0.21, v: 0.36, r: 0.030 }, { u: 0.53, v: 0.40, r: 0.021 }, { u: 0.81, v: 0.43, r: 0.015 }]; // nearest car first
const when = (ms) => { const d = new Date(ms), now = new Date(), days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5); return days <= 0 ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : days === 1 ? "yesterday" : days < 7 ? d.toLocaleDateString([], { weekday: "long" }) : d.toLocaleDateString([], { day: "numeric", month: "short" }); };

export function createMirror(face, holder, tMirror) {
  const canvas = document.createElement("canvas"); canvas.width = 1512; canvas.height = 360; const g = canvas.getContext("2d"), map = new THREE.CanvasTexture(canvas); map.anisotropy = 16; map.colorSpace = THREE.SRGBColorSpace;
  const u = { tRoad: { value: tMirror }, tWords: { value: map }, uCar: { value: SLOTS.map((s) => new THREE.Vector4(s.u, s.v, s.r, 0)) }, uTime: { value: 0 }, uStorm: { value: 0 }, uOpen: { value: 0 }, uPower: { value: 0 }, uWarm: { value: 0 } };
  face.renderOrder = 20; /* over the projected text */ face.material = new THREE.ShaderMaterial({ transparent: true, uniforms: u, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `
    varying vec2 vUv; uniform sampler2D tRoad,tWords; uniform vec4 uCar[3]; uniform float uTime,uStorm,uOpen,uPower,uWarm;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){
      vec2 p=vec2(1.-vUv.x,vUv.y); vec3 c=texture2D(tRoad,vUv).rgb*(1.+uOpen*.35);
      float sky=smoothstep(.42,.95,p.y), cloud=n(p*vec2(5.,3.)+uTime*.05)*.6+n(p*vec2(13.,7.)-uTime*.09)*.4, beat=floor(uTime*1.7), hit=step(.80,h(vec2(beat,3.)))*exp(-fract(uTime*1.7)*7.)*step(.35,fract(uTime*1.7*3.)+.4);
      float bolt=smoothstep(.012,.0,abs(p.x-(.2+.6*h(vec2(beat,9.)))-(n(vec2(p.y*9.,beat))-.5)*.16))*smoothstep(.38,.5,p.y);
      c=mix(c,vec3(.020,.022,.030)*(.4+cloud*1.6),sky*uStorm*.92)+uStorm*hit*(vec3(.30,.36,.55)*cloud*sky*1.3+vec3(1.4,1.6,2.2)*bolt);
      for(int i=0;i<3;i++){ vec4 k=uCar[i]; if(k.w<.01) continue; vec2 d=(p-k.xy)*vec2(4.2,1.); float gap=k.z*2.1;
        for(int s=-1;s<=1;s+=2){ vec2 q=d-vec2(float(s)*gap,0.); float l=length(q*vec2(1.,1.35)); c+=k.w*(vec3(1.,.93,.80)*(smoothstep(k.z*.55,k.z*.2,l)*3.+exp(-l/k.z*1.5)*.75)+vec3(.8,.72,.6)*exp(-abs(q.x)/k.z*2.2)*smoothstep(0.,-.02,q.y)*exp(q.y*7.)*.30); } }
      c*=mix(1.,.45,uOpen*smoothstep(.0,.25,p.y)*step(.5,p.y)); c+=uWarm*vec3(1.,.50,.18)*(.02+.16*exp(-dot((p-vec2(.5,.42))*vec2(2.6,2.2),(p-vec2(.5,.42))*vec2(2.6,2.2)))); vec4 w=texture2D(tWords,p); c=mix(c,w.rgb/max(w.a,.001)*1.05,w.a*uPower);
      vec2 e=min(p,1.-p)/vec2(.012,.045); gl_FragColor=vec4(c*smoothstep(0.,1.,e.x)*smoothstep(0.,1.,e.y),1.); }` });
  // Grown, it hangs lower. Its small place still counts as the mirror, or it would shrink again under a pointer that rests at the top.
  const small = holder.clone(false), still = new THREE.Mesh(face.geometry, new THREE.MeshBasicMaterial({ visible: false })); still.position.copy(face.position); still.quaternion.copy(face.quaternion); still.scale.copy(face.scale); small.add(still); holder.parent.add(small);
  // Under the glass hangs what every car has there: the button for the garage door. This one opens on another theme (door.js holds the click, this is the look of it).
  face.geometry.computeBoundingBox(); const bb = face.geometry.boundingBox, bw = bb.max.x - bb.min.x, bh = bb.max.y - bb.min.y, podC = document.createElement("canvas"); podC.width = 320; podC.height = 128; const pg = podC.getContext("2d"), podMap = new THREE.CanvasTexture(podC); podMap.colorSpace = THREE.SRGBColorSpace; podMap.anisotropy = 8;
  const POD = { w: bw * 0.19, h: bw * 0.19 * 0.4 }, pod = new THREE.Mesh(new THREE.PlaneGeometry(POD.w, POD.h).translate((bb.min.x + bb.max.x) / 2, bb.min.y - POD.h * 0.40, (bb.min.z + bb.max.z) / 2), new THREE.MeshBasicMaterial({ map: podMap, transparent: true, side: THREE.DoubleSide, depthWrite: false })); pod.position.copy(face.position); pod.quaternion.copy(face.quaternion); pod.scale.copy(face.scale); pod.renderOrder = 19; holder.add(pod); let podAt = -1;
  const paintPod = (heat) => { const k = Math.round(heat * 8) / 8; if (k === podAt) return; podAt = k; const c = pg; c.clearRect(0, 0, 320, 128); let l = c.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, "#0b0a0a"); l.addColorStop(0.62, "#1a1614"); l.addColorStop(1, "#0a0908"); c.fillStyle = l; c.beginPath(); c.roundRect(4, -30, 312, 154, 34); c.fill(); c.strokeStyle = "rgba(255,196,140,.20)"; c.lineWidth = 2; c.stroke();
    l = c.createLinearGradient(0, 40, 0, 112); l.addColorStop(0, "#322b27"); l.addColorStop(0.5, "#211c19"); l.addColorStop(1, "#141110"); c.fillStyle = l; c.beginPath(); c.roundRect(78, 42, 164, 68, 22); c.fill(); c.strokeStyle = "rgba(0,0,0,.9)"; c.lineWidth = 4; c.stroke(); c.strokeStyle = "rgba(255,214,176,.30)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(100, 45); c.lineTo(220, 45); c.stroke();
    const ink = `rgb(255,${Math.round(150 + 60 * k)},${Math.round(62 + 90 * k)})`; c.save(); c.shadowColor = "#ff8a2e"; c.shadowBlur = 6 + 22 * k; c.strokeStyle = c.fillStyle = ink; c.globalAlpha = 0.86 + 0.14 * k; c.lineWidth = 6.5; c.lineCap = c.lineJoin = "round"; for (let n = 0; n < 1 + Math.round(k); n++) for (const s of [1, -1]) { c.beginPath(); c.moveTo(126, 76 + 13 * s); c.bezierCurveTo(156, 76 + 13 * s, 156, 76 - 13 * s, 184, 76 - 13 * s); c.stroke(); c.beginPath(); c.moveTo(182, 76 - 13 * s - 9); c.lineTo(197, 76 - 13 * s); c.lineTo(182, 76 - 13 * s + 9); c.closePath(); c.fill(); } c.restore(); podMap.needsUpdate = true; }; paintPod(0);
  const home = holder.position.clone(), size = holder.scale.x, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  let open = 0, skip = 0, key = "", recalled = null, left = 0, list = [], count = 0, pass = null, over = -1; const near = [0, 0, 0];
  const fit = (s, px, max) => { g.font = `600 ${px}px ${LABEL}`; return fitted(g, s, max); };
  const draw = (total) => {
    g.clearRect(0, 0, canvas.width, canvas.height); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.shadowColor = "#000"; g.shadowBlur = 14; const W = canvas.width, H = canvas.height, wide = open > 0.5;
    if (recalled && !wide) { g.fillStyle = "#ffd9a6"; g.fillText(fit(recalled, 74, W * 0.86), W / 2, H * 0.36); map.needsUpdate = true; return; }
    list.forEach((s, i) => { if (!wide && i) return; const x = wide ? SLOTS[i].u * W : W * 0.5, px = wide ? 45 : 68, room = wide ? W * 0.29 : W * 0.86; g.fillStyle = wide && i === over ? "#ff9a4d" : "#f6eee2"; g.fillText(fit(s.title, px, room), x, H * (wide ? 0.24 : 0.3)); if (wide) { g.font = `500 38px ${LABEL}`; g.fillStyle = "#c4b8a6"; g.fillText(fit([when(s.at), s.branch].filter(Boolean).join(", "), 38, room), x, H * 0.38); } });
    if (wide) { g.font = `500 36px ${LABEL}`; g.fillStyle = "#c4b8a6"; g.fillText(list.length ? (total > 3 ? `${skip + 1} to ${skip + list.length} of ${total} earlier sessions. Pull or scroll for more` : "Earlier sessions. Click one to reopen it") : "No earlier sessions in this folder", W / 2, H * 0.93); } map.needsUpdate = true;
  };
  return {
    /** What door.js needs: where the button is in the window, or null while the mirror is grown. */
    pod(camera, W, H, heat, power) { paintPod(heat); pod.material.color.setScalar(0.18 + 0.82 * power); if (open > 0.3) return null; const p = pod.geometry.attributes.position; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < 4; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); pod.localToWorld(v).project(camera); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const more = Math.max(0, 28 - (y1 - y0)); return [x0, y0 + 2, x1, y1 + more]; },
    face, scroll(by) { skip += by; }, recall(name) { recalled = name; left = 5; }, /* a memory: its name over a warm glow, for a moment */ overtake(id) { pass = { i: list.findIndex((s) => s.id === id), t: 0 }; },
    pick(ray) { const h = ray.intersectObject(face)[0], loose = { name: null, hint: "Earlier sessions", over: "mirror", slot: -1, cursor: count > 3 ? "grab" : "look" }; if (!h) return ray.intersectObject(still).length ? loose : null; const x = 1 - h.uv.x, i = x < 0.37 ? 0 : x < 0.67 ? 1 : 2, s = open > 0.5 ? list[i] : null; return s ? { name: "resume", hint: `Reopen "${s.title}"`, payload: { id: s.id }, over: "mirror", slot: i } : loose; },
    update(dt, state, hover, power) {
      const all = (state.sessions ?? []).filter((s) => !s.current); skip = Math.max(0, Math.min(skip, all.length - 3)); list = all.slice(skip, skip + 3); const looking = hover?.over === "mirror"; if (!looking && open < 0.05) skip = 0; open = damp(open, looking ? 1 : 0, 7, dt); over = looking ? hover.slot : -1;
      if (recalled && (left -= dt) < 0) recalled = null; u.uWarm.value = damp(u.uWarm.value, recalled ? 1 : 0, 2, dt); count = all.length; const k = JSON.stringify([open > 0.5, recalled, over, all.length, list]); if (k !== key) { key = k; draw(all.length); }
      holder.scale.setScalar(size * (1 + open * 0.95)); holder.position.set(home.x - open * 0.075, home.y - open * 0.045, home.z + open * 0.01);
      u.uTime.value = (u.uTime.value + dt) % 600; u.uOpen.value = open; u.uPower.value = power; u.uStorm.value = damp(u.uStorm.value, state.known.health && !state.resting ? Math.min(1, Math.max(0, (0.32 - state.health) / 0.24)) : 0, 0.8, dt);
      if (pass && (pass.t += dt) > 1.3) pass = null; SLOTS.forEach((s, i) => { near[i] = damp(near[i], list[i] ? 1 : 0, 2.5, dt); const t = u.uTime.value, p = pass?.i === i ? pass.t / 1.3 : 0; u.uCar.value[i].set(s.u + Math.sin(t * 0.5 + i * 2) * 0.006 + p * p * 0.35, s.v + Math.sin(t * 7 + i) * 0.0025 - p * 0.12, s.r * (1 + p * p * 4), near[i] * power * (over === i ? 1.35 : 0.85 - i * 0.12)); });
    },
  };
}
