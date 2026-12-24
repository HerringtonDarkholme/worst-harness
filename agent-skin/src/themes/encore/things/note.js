// What the session has cost, written on a bank note of no country. It hangs on a hook from the lighting bar, whole, and moves a little in the air of the room.
import { MARKER, flat, scrawl } from "../words.js";
import { ease, hit, size } from "./kit.js";
import { FAN } from "../models/prism.js";
const W = 86, H = W * 0.992, EYE = [0.176, 0.150], BAR = 14, DROP = 7; // EYE: where the hook hangs in the picture. BAR: the lower edge of the lighting bar, DROP: the cord between them
export const note = ({ room,  shader, maps, prism, still, renderer }) => {
  const words = flat(), body = shader(8.25, { map: { value: maps.note }, ink: { value: null }, eye: { value: null }, swing: { value: 0 }, lit: { value: 0 }, ...prism.light }, `varying vec2 q,p; uniform sampler2D map,ink; uniform vec3 eye; uniform float swing,u,lit,up; ${FAN}
    void main(){ vec2 d=p/u-eye.xy; float s=sin(swing),c=cos(swing); vec2 o=vec2(d.x*c+d.y*s,-d.x*s+d.y*c)/vec2(${W.toFixed(1)},${H.toFixed(3)})+vec2(${EYE}); vec4 a=texture2D(map,vec2(o.x,1.-o.y),-.4),w=texture2D(ink,vec2(o.x,1.-o.y)); float in_=step(0.,min(min(o.x,o.y),min(1.-o.x,1.-o.y)))*step(.155,o.y+step(.20,o.x)); a*=in_; w*=in_;
      a.rgb=a.rgb*(1.-w.a)+w.rgb; a.rgb*=vec3(.96,.885,.79)*(1.03-.22*smoothstep(.4,1.,o.y)+.10*(1.-o.x)+swing*1.4+lit*.10); a.rgb+=fanWide(p/u)*a.rgb*1.3; 
      float cord=(1.-smoothstep(.35,.95,abs(d.x-d.y*s*.6)))*step(-${DROP + 2}.,d.y)*step(d.y,.5); vec4 C=vec4(vec3(.42,.38,.33),1.)*cord*.85; a=a+C*(1.-a.a); a.rgb*=.75+.25*up; gl_FragColor=a; }`), eye = body.u.eye; room.over(body, { n: 'normalize(vec3(.15,-.1,.95))', z: '-60.', much: 0.4, low: 0.75 });
  eye.value = { x: 0, y: 0, z: 0 }; let L = null, r = null, down = 0, was = null, t = 0, push = 0, v = 0, a = 0; const text = (c) => (c >= 100 ? `$${Math.round(c)}` : `$${c.toFixed(2)}`);
  return {
    lay(layout) { L = layout; },
    update(dt, st, { over }) {
      const c = st.session.cost, on = c !== undefined && c !== null; down = still ? +on : Math.min(1, Math.max(0, down + (on ? dt : -dt) / 0.9)); if (down <= 0) { body.show(false); r = null; return; } if (on) { if (was !== null && c !== was) v += 0.10; was = c; } // each new sum gives it a small push
      const u = L.u, x = L.prism[0] / u - 154, y = BAR + DROP - (1 - ease(down)) * (H + 40); t += dt; const hot = over === "note"; if (hot && !push) v += 0.22; push = hot; if (!still) { for (let k = Math.min(dt, 0.1); k > 1e-5; k -= 1 / 120) { const s = Math.min(k, 1 / 120); v += (-a * 14 - v * 0.9) * s; a += v * s; } } // a pendulum that comes to rest
      body.u.swing.value = still ? 0 : a + 0.012 * Math.sin(t * 0.83) + 0.007 * Math.sin(t * 1.91 + 1); body.u.lit.value = hot ? 1 : 0; Object.assign(eye.value, { x, y }); r = [(x - EYE[0] * W) * u, (y - EYE[1] * H) * u, (x + (1 - EYE[0]) * W) * u, (y + (1 - EYE[1]) * H) * u]; body.at([r[0] - 16 * u, (y - DROP - 2) * u, r[2] + 10 * u, r[3] + 14 * u]);
      const px = Math.max(size(L, 19) / u, 18), s = text(was ?? 0); body.u.ink.value = words.draw(`${s}|${u.toFixed(3)}`, W, H, Math.min(4, u * renderer.getPixelRatio() * 1.4), (g) => { g.translate(W * 0.50, H * 0.665); g.rotate(0.235); scrawl(g, s, 0, px * 0.34, px, MARKER, "center"); });
    },
    pick(x, y) { return r && hit([r[0], r[1] + (r[3] - r[1]) * 0.35, r[2], r[3]], x, y) ? { name: "usage", over: "note", at: r, hint: "What this session has cost, an estimate. Click: usage and limits" } : null; }, dispose: () => words.dispose(),
  };
};
