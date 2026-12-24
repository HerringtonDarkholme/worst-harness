import { ROOM } from "../light.js";
// Fast mode: a small lamp in two colours on the amplifier.
import { print } from "../faces.js";
import { damp, hit, size } from "./kit.js";
export const bolt = ({ room, shader, maps, sheet }) => {
  const lamp = shader(5.22, { ...room.u, map: { value: maps.bolt }, on: { value: 0 } }, `${ROOM} varying vec2 q,p; uniform float u; uniform sampler2D map; uniform float on; void main(){ vec2 k=(q-.5)*1.5+.5; vec4 c=texture2D(map,vec2(k.x,1.-k.y)); if(k.x<0.||k.x>1.||k.y<0.||k.y>1.) c=vec4(0.); float hue=abs(c.r-c.b)*2.2; vec3 l=c.rgb*roomOver(p/u,0.,vec3(0.,0.,1.))*1.35+c.rgb*hue*on*3.2; float d=length((q-.5)*vec2(1.,1.1)); vec3 halo=mix(vec3(1.,.10,.08),vec3(.12,.20,1.),smoothstep(.40,.62,q.x))*exp(-d*d*16.)*.30*on; gl_FragColor=vec4(l+halo*(1.-c.a*.6),c.a); }`), s = sheet("fast", 12); let L = null, r = null;
  return {
    lay(layout) { L = layout; const u = L.u, [x0, , , y1] = L.panel, h = 50 * u, w = h * 0.782; r = [x0 + 12 * u, y1 - h - 7 * u, x0 + 12 * u + w, y1 - 7 * u]; const mx = w * 0.25, my = h * 0.25; lamp.at([r[0] - mx, r[1] - my, r[2] + mx, r[3] + my]); },
    update(dt, st, { shown }) { const u = L.u, q = size(L, 14), on = !!st.loadout.haste; lamp.u.on.value = damp(lamp.u.on.value, on ? 1 : 0, 8, dt); s.at([r[0] - 3 * u, r[1] - q * 1.35, r[2] + 12 * u, r[1] - q * 0.05]).draw(`${on}`, (g, w, h) => { g.font = print(q); g.fillStyle = on ? "#ff9a78" : "#dccba6"; g.fillText("Fast", q * 0.3, h * 0.78); }).alpha = shown; },
    pick(x, y, st) { return hit(r, x, y, 5) ? { name: "haste", over: "fast", at: r, hint: `Fast mode is ${st.loadout.haste ? "on" : "off"}` } : null; },
  };
};
