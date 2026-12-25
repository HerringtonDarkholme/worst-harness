import { ROOM } from "../light.js";
// A small lizard that likes warm amplifiers. It lies flat while the agent works. When a request or a question waits, it lifts its head and looks towards the conversation: the words say the same, it only agrees.
// Now and then, when nobody has looked for a while, it has found another place; very rarely it walks off along the top of the set, behind the tapes and out by the door, and is back later. It is never over words or controls.
import { clamp, damp, ease } from "./kit.js";
export const RATIO = 1504 / 316, FEET = 0.911, LONG = 186; // the pictures: how wide for their height, where the feet stand, how long the animal is
const AWAY = 45, CALM = 25, STEP = 0.21, PACE = 21; // seconds unseen before it may have moved; seconds without a hand near it before it walks; how long a step takes; points in a second
const FRAG = `${ROOM} varying vec2 q,p; uniform float u; uniform sampler2D a,b; uniform float k,flip,breath,lit; void main(){ vec2 v=vec2(flip>.5?1.-q.x:q.x,q.y); v.y=1.-(1.-v.y)/(1.+breath*smoothstep(.10,.22,v.x)*(1.-smoothstep(.40,.55,v.x))); if(v.y<0.) discard; vec4 c=mix(texture2D(a,vec2(v.x,1.-v.y)),texture2D(b,vec2(v.x,1.-v.y)),k); vec2 up=vec2(v.x,v.y-.055); float over=mix(texture2D(a,vec2(up.x,1.-up.y)).a,texture2D(b,vec2(up.x,1.-up.y)).a,k); c.rgb*=vec3(1.42,1.27,1.12)*lit*(1.-.35*smoothstep(.72,.93,q.y)); c.rgb=roomLit(c.rgb,c.a,p/u,20.,vec3(0.,-.80*(1.-over)-.15,.6),.2); gl_FragColor=c; }`;
export const lizard = ({ room, shader, shadow, maps, still, random = Math.random }) => {
  const under = shadow(5.2, 0.8), body = shader(5.25, { ...room.u, a: { value: maps["liz-rest"] }, b: { value: maps["liz-rest"] }, k: { value: 0 }, flip: { value: 0 }, breath: { value: 0 }, lit: { value: 1 } }, FRAG);
  let L = null, r = null, place = "amp", x = 0, walk = null, k = 1, took = 1, pose = "liz-rest", rest = "liz-rest", turnIn = 90 + random() * 200, breathIn = 3, breath = 0, unseen = 0, calm = 0, misses = 0, back = 0, clock = 0; const hand = { x: 0, y: 0, at: 0 };
  const moved = (e) => { hand.x = e.clientX ?? 0; hand.y = e.clientY ?? 0; hand.at = clock; }, keyed = () => { hand.at = clock; }; window.addEventListener("pointermove", moved); window.addEventListener("keydown", keyed, true);
  const spots = () => { const u = L.u, onSet = L.upright[3]; return { amp: { x: L.amp[0] + 33 * u, y: L.amp[1] + 19.5 * u, order: 5.25, lit: 1 }, set: { x: L.recorder[2] + 8 * u, y: onSet - 3.5 * u, order: 7.95, lit: 0.95 }, plate: { x: L.plate[0] - 22 * u, y: L.plate[1] + 2 * u, order: 9.25, lit: 1.12 } }; };
  const show = (to, slow = 0.12) => { if (to === pose) return; body.u.a.value = maps[pose]; body.u.b.value = maps[to]; pose = to; k = still ? 1 : 0; took = slow; };
  const settle = (to) => { place = to; walk = null; body.u.flip.value = 0; const s = spots()[to]; if (s) { x = s.x; body.m.renderOrder = s.order; under.m.renderOrder = s.order - 0.02; body.u.lit.value = s.lit; } };
  /** Another place, chosen while nobody looks. The longer it has stayed, the likelier. */ const wander = () => { const p = Math.min(0.55, 0.10 + 0.07 * misses); if (random() > p) { misses++; return; } misses = 0; const others = [["amp", 5], ["set", 2], ["plate", 2]].filter(([n]) => n !== place); let t = random() * others.reduce((s, o) => s + o[1], 0); settle(others.find((o) => (t -= o[1]) < 0)?.[0] ?? "amp"); };
  return {
    get place() { return place; }, /** For tests and pictures. */ settle, away: (on) => { if (on === "walk") { settle("set"); walk = { to: -(LONG + 10) * L.u, way: -1, step: 0, stop: 0 }; } else if (on) leave(); else settle("amp"); },
    lay(layout) { L = layout; if (place !== "out") settle(place); },
    update(dt, st, { shown, busy }) {
      clock += dt; const u = L.u, waits = !!(st.gate || st.ask || st.plan || st.link || st.form), near = r && Math.hypot(hand.x - (r[0] + r[2]) / 2, hand.y - (r[1] + r[3]) / 2) < 260 * u; calm = near || busy || waits ? 0 : clock - hand.at;
      const off = document.hidden || !document.hasFocus(); if (off) unseen += dt; else { if (unseen > AWAY && !waits && !walk) { if (place === "out") { if (random() < 0.5) settle("amp"); } else wander(); } unseen = 0; }
      if (place === "out") { back -= dt; if (back <= 0 && calm > CALM) { if (still) settle("set"); else { settle("set"); x = -LONG * u; walk = { to: spots().set.x, way: 1, step: 0, stop: 0 }; body.u.flip.value = 1; } } }
      else if (place === "set" && !walk && calm > CALM && !still && random() < dt / 900) walk = { to: -(LONG + 10) * u, way: -1, step: 0, stop: 0 }; // about once in a quarter of an hour in this place, and only when all is quiet
      if (walk) { // it goes a little, stops, goes on
        if (walk.stop > 0) { walk.stop -= dt; if (waits) walk.stop = Math.max(walk.stop, 1); } else { x += walk.way * PACE * u * dt * (0.75 + 0.5 * Math.sin((walk.step / STEP) * Math.PI) ** 2); walk.step += dt; if (random() < dt / 3.5) walk.stop = 0.6 + random() * 2.6; }
        if ((walk.way < 0 && x <= walk.to) || (walk.way > 0 && x >= walk.to)) { if (walk.way < 0) { place = "out"; back = 240 + random() * 900; walk = null; } else settle("set"); }
      }
      if (place === "out") { body.show(false); under.show(false); r = null; return; }
      turnIn -= dt; if (turnIn <= 0) { turnIn = 150 + random() * 300; if (!st.working) rest = rest === "liz-rest" ? "liz-tail" : "liz-rest"; }
      if (walk && walk.stop <= 0) show(Math.floor(walk.step / STEP) % 2 ? "liz-walk-a" : "liz-walk-b", 0.12); else show(waits ? "liz-head" : walk ? "liz-rest" : rest, 0.12);
      k = Math.min(1, k + dt / took); body.u.k.value = ease(k); breathIn -= dt; if (breathIn < 0) { breath += dt / 1.9; if (breath >= 1) { breath = 0; breathIn = 2.5 + random() * 6; } } body.u.breath.value = still ? 0 : 0.055 * Math.sin(breath * Math.PI) ** 2;
      const w = LONG * u, h = w / RATIO, y = spots()[place].y; r = [x, y - h * FEET, x + w, y + h * (1 - FEET)]; if (shown < 0.02) { body.show(false); under.show(false); return; } body.at(r); under.at([r[0] + 2 * u, y - 5 * u, r[0] + w * 0.70, y + 7 * u]);
    },
    pick: () => null, dispose() { window.removeEventListener("pointermove", moved); window.removeEventListener("keydown", keyed, true); },
  };
  function leave() { place = "out"; walk = null; back = 1e9; }
};
