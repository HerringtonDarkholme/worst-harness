import * as THREE from "three";
import { titled } from "../../engine/names.js";
import { doingOf } from "../../engine/visiting.js";
import { text as write } from "./faces.js";

// The round table in the middle. Normally it is a map of the work: you in the centre, drones and beacons as named lights.
// For a question it shows up to four numbered choices. Allow and Deny are the two small switches; here nothing answers a request.
const text = (g, s, x, y, px, color, max) => write(g, s, x, y, px * 0.94, color, "center", max, px * 0.58);

// The lights on the map, the subagents first, and where each stands: 0..1 from the left and from the top.
const blips = (s) => [...[...s.minions].map(([id, m]) => ({ id, name: titled(s.stories.get(id)) || m.name })), ...[...s.spells].map(([id, e]) => ({ id, name: e.name.split(" ").slice(0, 2).join(" "), shell: true }))].slice(0, 8);
const place = (i) => { const a = 0.5 + i * 2.4, r = (0.4 + (i % 3) * 0.13) / 2; return [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r * 0.9]; };

export function createSonar() {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 768; const g = canvas.getContext("2d"), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  const u = { tWords: { value: map }, uTime: { value: 0 }, uPower: { value: 0 }, uAsk: { value: 0 }, uPing: { value: 0 } };
  const material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `
    varying vec2 v; uniform sampler2D tWords; uniform float uTime,uPower,uAsk,uPing;
    float ring(float r,float at,float w){ return smoothstep(w,0.,abs(r-at)); }
    void main(){ vec2 p=v*2.-1.; float r=length(p), a=atan(p.y,p.x), w=fwidth(r)*1.1, map=1.-uAsk; vec3 ink=vec3(.34,.72,.68), c=vec3(.0015,.004,.0045);
      float lines=ring(r,.25,w)*.5+ring(r,.5,w)*.5+ring(r,.75,w)*.5; float deg=abs(fract(a/6.2831853*72.+.5)-.5)/72.*6.2831853*r; lines+=smoothstep(w,0.,deg)*step(.93,r)*step(r,.965)*.6;
      float sweep=fract((a+uTime*.7)/6.2831853); float tail=pow(1.-sweep,7.)*step(r,.93); float floorish=.5+.5*sin(p.x*9.+sin(p.y*7.+1.3)*2.)*sin(p.y*11.+p.x*3.);
      c+=ink*(lines*.22+tail*(.10+.22*floorish))*map*smoothstep(.97,.95,r); c+=ink*ring(r,uPing*1.1,.05)*uPing*(1.-uPing)*1.2*map; c+=ink*ring(r,.965,w*1.4)*.5;
      vec4 t=texture2D(tWords,v); c=mix(c,t.rgb,t.a); gl_FragColor=vec4(c*uPower*smoothstep(1.,.985,r),1.); }` });
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)); let key = "", ping = 9;
  const draw = (v) => {
    const R = 384; g.clearRect(0, 0, 768, 768);
    if (v.kind === "pick") { const n = v.options.length, h = Math.min(150, 560 / n), top = R - (n * h) / 2; v.options.forEach((o, i) => { const y = top + i * h, half = Math.sqrt(Math.max(0, 350 ** 2 - Math.max(Math.abs(y - R), Math.abs(y + h - R)) ** 2)), on = v.over === i; g.fillStyle = on ? "rgba(159,230,220,.24)" : "rgba(159,230,220,.07)"; g.fillRect(R - half, y + 5, half * 2, h - 10); text(g, `${i + 1}. ${o}`, R, y + h / 2 + 24, 70, on ? "#ffffff" : "#e6f1ef", half * 2 - 30); }); }
    else { v.blips.forEach((b, i) => { const [x, y] = place(i).map((k) => k * 768), on = v.over === b.id; if (on) { g.strokeStyle = "#ffffff"; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 22, 0, 7); g.stroke(); } g.fillStyle = b.shell ? "#9fe6dc" : "#f2b87a"; g.shadowColor = g.fillStyle; g.shadowBlur = 14; g.beginPath(); if (b.shell) g.rect(x - 7, y - 7, 14, 14); else g.arc(x, y, 8, 0, 7); g.fill(); g.shadowBlur = 0; text(g, b.name, Math.min(600, Math.max(168, x)), y + 64, 46, on ? "#ffffff" : "#dbe7e5", 240); }); g.fillStyle = "#e6f1ef"; g.beginPath(); g.moveTo(R, R - 20); g.lineTo(R + 13, R + 15); g.lineTo(R - 13, R + 15); g.fill(); }
    map.needsUpdate = true;
  };
  return {
    material, ping() { ping = 0; },
    // where a click at (u, v) lands: {name, payload, hint, slot}, or null while it is only a map
    pick(state, uv) { const x = uv.x, y = 1 - uv.y; if (Math.hypot(x - 0.5, y - 0.5) > 0.49) return null; const n = Math.min(4, state.ask?.options.length ?? 0); if (!n) { let best = null, near = 0.12; blips(state).forEach((b, i) => { const [px, py] = place(i), d = Math.min(Math.hypot(x - px, y - py), Math.hypot((x - px) * 0.6, y - py - 0.07)); if (d < near) { near = d; best = b; } }); /* its light, or the name under it */ return best && (best.shell ? { name: "shells", hint: `${best.name}: runs in the background`, cursor: "press", blip: best.id } : { name: "visit", payload: { id: best.id }, hint: `${best.name}: ${doingOf(state, best.id)}. Click for its conversation`, cursor: "press", blip: best.id }); } const h = Math.min(150, 560 / n), i = Math.floor((y * 768 - (384 - (n * h) / 2)) / h); return i >= 0 && i < n ? { name: "pick", payload: { index: i }, hint: state.ask.options[i], slot: i } : null; },
    update(dt, state, slot, power, over = null) {
      const kind = state.ask?.options.length ? "pick" : "map", v = kind === "pick" ? { kind, over: slot, options: state.ask.options.slice(0, 4) } : { kind, over, blips: blips(state) };
      const k = JSON.stringify(v); if (k !== key) { key = k; draw(v); } u.uTime.value = (u.uTime.value + dt) % 628; u.uPower.value = power; u.uAsk.value = damp(u.uAsk.value, kind === "map" ? 0 : 1, 7, dt); ping += dt / 2.4; if (state.thinking && ping > 1.25) ping = 0; u.uPing.value = Math.min(1, ping);
    }, dispose() { map.dispose(); material.dispose(); },
  };
}
