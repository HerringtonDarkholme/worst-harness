// Runs inside the skin's own page (record.mjs puts it there). It steps time, picture and sound together, one sixtieth of a second at a time.
import { createStage } from "../../src/engine/crossing/stage.js";
import { createKit } from "../../src/engine/sound.js";
import { NOTES } from "./notes.js";
const F = window.film = { frame: 0 }, ease = (x) => x * x * (3 - 2 * x), clamp = (x) => Math.min(1, Math.max(0, x)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let out, g, W, H, stage = null, stageCanvas, old, live = [], queue = [], o;
const send = (e) => window.skin.game.send(e);
const bitmap = async (url) => createImageBitmap(await (await fetch(url)).blob());
const canvas = () => still ?? document.querySelector("#game canvas"); let still = null, kit = null, notes = [];

/** o: {size, theme, from, to, before, past, now, title, cam, keys, cross, hold} */
F.open = async (options) => {
  o = options; [W, H] = o.size; out = document.createElement("canvas"); out.width = W; out.height = H; g = out.getContext("2d", { alpha: false }); g.imageSmoothingQuality = "high";
  const { skin } = window; skin.paused = true; document.getElementById("loading")?.remove(); skin.game.act = () => {}; queue = [...o.now]; await wait(300);
  clockwork(); if (o.draw || o.still || o.clip) { if (o.still) still = await bitmap(o.still); kit = createKit(new AudioContext(), { bpm: 100 }); notes = NOTES(o.name, o) ?? []; await Promise.all(["500 40px 'Sometype Mono'", "600 40px 'National Park'"].map((f) => document.fonts.load(f))); }
  else { skin.theme.begin(); await document.fonts.load(`600 40px ${LABEL().split(",")[0]}`); for (const e of o.before) send(e.type === "sessions" ? { ...e, list: e.list.map((s) => ({ ...s, at: Date.now() - s.ago * 36e5 })) } : e.type === "session" ? { ...e, started: Date.now() - 6e4 } : { ...e }); for (const e of o.past) send(e); }
  if (o.old) { stageCanvas = document.createElement("canvas"); old = await bitmap(o.old); }
};
const clockwork = () => { window.clock.on = true; };
/** Time goes on unseen. Sound runs along, so that its clock and the picture's stay one. */
F.run = async (seconds) => { for (let i = 0; i < Math.round(seconds * 60); i++) { await tick(); if (i % 20 === 0) await wait(0); } };
/** Only the notes, without pictures. */
F.hear = async (seconds) => { for (let i = 0; i < seconds * 60; i++) { while (notes.length && notes[0][0] <= i / 60) notes.shift()[1](kit); await tick(); if (i % 20 === 0) await wait(0); } };
const tick = async () => { F.frame++; if (F.frame % 3 === 0) window.beat(); clock.now += 1000 / 60; if (!kit) window.skin.advance(1 / 60, 1 / 60); await sound.to(F.frame / 60); };

const events = (t) => {
  while (queue.length && queue[0][0] <= t) { const [at, e] = queue.shift(); if (e.type === "SAY") live.push({ ...e, at }); else send(e); }
  live = live.filter((s) => { const n = Math.round(s.text.length * clamp((t - s.at) / s.seconds)), end = n >= s.text.length; if (!end && !n) return true; send(end ? { type: "text", id: s.id, text: s.text, ...s.more } : { type: "text.stream", id: s.id, text: s.text.slice(0, n) }); return !end; });
};
const camera = (at) => { const t = at - o.from, c = o.cam ?? []; if (!c.length) return [.5, .5, 1]; const i = c.findIndex((k) => k[0] > t); if (i === 0) return c[0].slice(1); if (i < 0) return c.at(-1).slice(1); const a = c[i - 1], b = c[i], k = ease((t - a[0]) / (b[0] - a[0])); return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * k); };

/** Words of the film itself: large, still, with a soft dark or light round them so that they stand on leaves as well as on lights. */
const words = (text, k, light) => {
  if (k <= 0) return; let size = H * .068; const face = LABEL(); g.save(); g.globalAlpha = k; g.textAlign = "center"; g.textBaseline = "middle"; do { g.font = `600 ${size}px ${face}`; size *= .96; } while (g.measureText(text).width > W * .86);
  g.shadowColor = light ? "rgba(255,255,255,.95)" : "rgba(0,0,0,.85)"; g.shadowBlur = H * .05; g.fillStyle = light ? "#1d2430" : "#fff"; for (let i = 0; i < 3; i++) g.fillText(text, W / 2, H * .5); g.shadowBlur = 0; g.fillText(text, W / 2, H * .5); g.restore();
};
const LABEL = () => { const s = { cockpit: "'Saira Semi Condensed'", tower: "'Alegreya'" }; return `${s[o.theme] ?? "'National Park'"}, sans-serif`; };
/** A short line at the upper edge while the camera is near one thing: it names what is seen. */
const caption = (text, k, y = .15) => { if (k <= 0) return; g.save(); g.globalAlpha = k; const dark = g.createLinearGradient(0, 0, 0, H * (y + .19)); dark.addColorStop(0, "rgba(4,5,9,.94)"); dark.addColorStop(.6, "rgba(4,5,9,.82)"); dark.addColorStop(1, "rgba(4,5,9,0)"); if (y < .2) { g.fillStyle = dark; g.fillRect(0, 0, W, H * (y + .19)); } g.textAlign = "center"; g.font = `600 ${H * .062}px ${LABEL()}`; g.shadowColor = "rgba(0,0,0,.9)"; g.shadowBlur = H * .03; g.fillStyle = "#fff"; for (let i = 0; i < 3; i++) g.fillText(text, W / 2, H * y); g.restore(); };
/** A key cap at the lower edge: it comes up, goes down when it is pressed, and leaves. */
const cap = (text, t) => {
  if (t < 0 || t > .62) return; const k = clamp(t / .1) * clamp((.62 - t) / .12), down = t > .26 && t < .44 ? 1 : 0, h = H * .085; g.save(); g.globalAlpha = k; g.font = `600 ${h * .42}px 'National Park', sans-serif`; const w = Math.max(h, g.measureText(text).width + h * .7), x = (W - w) / 2, y = H * .8 + down * h * .07;
  g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = h * .4; g.fillStyle = "#8b909a"; g.beginPath(); g.roundRect(x, H * .8 + h * .1, w, h, h * .2); g.fill(); g.shadowBlur = 0; g.fillStyle = down ? "#dfe3ea" : "#f7f8fa"; g.beginPath(); g.roundRect(x, y, w, h, h * .2); g.fill(); g.fillStyle = "#20242c"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, y + h * .53); g.restore();
};

/** The plain terminal of the first second: drawn for the film, like no product. The person is just finishing the sentence. */
let paper; const terminal = (t) => {
  paper ??= Object.assign(document.createElement("canvas"), { width: W * 1.5, height: H * 1.5 }); const c = paper.getContext("2d"), s = H * 1.5, typed = o.prompt.slice(0, o.prompt.length - 15 + Math.floor(clamp((t - .1) / .85) * 15.01)), size = s * .036, x = s * .12, line = size * 1.7, y = s * .6;
const say = (text, colour, up) => { c.fillStyle = colour; c.fillText(text, x, y - line * up); };
  c.fillStyle = "#16181d"; c.fillRect(0, 0, paper.width, paper.height); c.textBaseline = "alphabetic"; c.font = `500 ${size}px 'Sometype Mono', monospace`;
  [["$ npm test -- checkout", "#c9ced6"], ["  checkout.test.ts   58 passed", "#7fae86"], ["$ npm test -- checkout", "#c9ced6"], ["  checkout.test.ts   57 passed, 1 failed", "#d07a70"], ["$ npm test -- checkout", "#c9ced6"], ["  checkout.test.ts   58 passed", "#7fae86"], ["", ""]].forEach(([text, colour], i, l) => say(text, colour || "#fff", l.length - i));
  say(`> ${typed}`, "#f2f3f5", 0); if (t < 1.08) { c.fillStyle = "#f2f3f5"; c.fillRect(x + c.measureText(`> ${typed}`).width + size * .1, y - size * .82, size * .56, size * 1.05); } else say("  working", "#7d8592", -1.3);
  return paper;
};
const card = (t) => {
  g.fillStyle = `rgba(4,5,9,${.52 * clamp(.35 + t / .5)})`; g.fillRect(0, 0, W, H); const [a, b] = o.card, k = ease(clamp((t - .15) / .5)), l = ease(clamp((t - .75) / .5)), out = clamp((o.to - o.from - t) / .45); g.save(); g.textAlign = "center"; g.fillStyle = "#fff"; g.globalAlpha = k * out; g.font = `600 ${H * .15}px 'Saira Semi Condensed', sans-serif`; g.fillText(a, W / 2, H * .53); g.globalAlpha = l * out; g.font = `500 ${H * .05}px 'Saira Semi Condensed', sans-serif`; g.fillStyle = "#f0c48a"; g.fillText(b, W / 2, H * .64); g.restore(); if (out < 1) { g.fillStyle = `rgba(0,0,0,${1 - out})`; g.fillRect(0, 0, W, H); }
};

/** Where a subagent's name stands on the display in the car, 0..1 of the window. */
F.where = (id) => { const T = window.skin.theme, i = T.parts?.screen?.items?.find((x) => x.id === id); if (!i) return null; const s = T.parts.car.seen("centre", T.camera, [innerWidth, innerHeight]), [a, b, c, d] = s.corners, u = i.tx / s.w, v = 1 - i.ty / s.h, m = (k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (c[k] * (1 - u) + d[k] * u) * v; return [m(0) / innerWidth, m(1) / innerHeight]; };
const arrow = (x, y, k) => { const z = H / 720 * 1.5; g.save(); g.globalAlpha = k; g.translate(x, y); g.scale(z, z); g.lineJoin = "round"; const p = new Path2D("M0 0v21l5.4-5 3.6 8.4 4-1.7-3.6-8.2h7.4z"); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 6; g.fillStyle = "#fff"; g.fill(p); g.shadowBlur = 0; g.strokeStyle = "#000"; g.lineWidth = 1.4; g.stroke(p); g.restore(); };

/** One picture of the film at the second `t`. Returns a JPEG. */
F.picture = async (t, hand) => {
  if (kit) { while (notes.length && notes[0][0] <= t - o.from) { notes.shift()[1](kit); } } else events(t);
  await tick(); if (o.clip) { still?.close?.(); still = await bitmap(`/clip/${String(1 + Math.round((t - o.from) * 60)).padStart(4, "0")}.jpg`); } else if (o.draw) still = terminal(t); else if (!o.still) window.skin.render();
  const c = canvas(), [x, y, z] = camera(t), wide = c.width / c.height > W / H, fw = wide ? c.height * W / H : c.width, fh = wide ? c.height : c.width * H / W, w = fw / z, h = fh / z, left = Math.min(c.width - w, Math.max(0, x * c.width - w / 2)), top = Math.min(c.height - h, Math.max(0, y * c.height - h / 2)); g.drawImage(c, left, top, w, h, 0, 0, W, H);
  if (hand) arrow((hand[0] * c.width - left) / w * W, (hand[1] * c.height - top) / h * H, hand[2]);
  const since = t - o.from;
  if (old && stage !== false) {
    if (!stage) { stage = await createStage(stageCanvas, { name: o.cross ?? o.theme, title: o.place, picture: old, seed: o.seed ?? 5, size: [W, H].map((n) => Math.round(n * (o.near ?? 1) / 2) * 2) }); stage.step(0); }
    if (since >= o.hold) await stage.arrive(await createImageBitmap(out)); // again for every picture: the new world already moves while it comes, and a still of it would show twice at the end
    const more = stage.step(1 / 60); if (stage.failed) throw stage.failed; const z = 1 + ((o.near ?? 1) - 1) * ease(clamp((since - .35) / .45)) * ease(clamp((o.hold + .5 - since) / .4)); g.drawImage(stageCanvas, W * (1 - z) / 2, H * (1 - z) * .52, W * z, H * z); await stage.device.queue.onSubmittedWorkDone(); if (!more) { stage.dispose(); stage = false; }
    if (o.title && !o.near) words(o.title, Math.min(clamp((since - .42) / .18), clamp((o.hold + .72 - since) / .2)), o.light);
  }
  for (const [a, b, text, y] of o.say ?? []) caption(text, clamp((since - a) / .25) * clamp((b - since) / .25), y);
  if (o.card) card(t - o.from);
  if (o.to - t < 1.5 / 60) await fetch(o.last, { method: "POST", body: await new Promise((r) => out.toBlob(r, "image/png")) }); // what the next change carries away, without the key cap
  for (const [at, text] of o.keys ?? []) cap(text, since - at); if (o.mark && !o.roll) { g.font = `600 ${H * .022}px 'National Park', sans-serif`; const w = g.measureText(o.mark).width; g.fillStyle = "rgba(0,0,0,.75)"; g.fillRect(W - w - 34, 12, w + 22, H * .042); g.fillStyle = "#ffd34d"; g.fillText(o.mark, W - w - 23, 12 + H * .029); }
  return new Promise((r) => out.toBlob(r, "image/jpeg", o.quality ?? .95));
};
F.save = async (t, to, hand) => fetch(to, { method: "POST", body: await F.picture(t, hand) });
/** The rest of the sound after the last picture, then all of it as 32 bit numbers, left and right in turn. */
F.sound = async (tail, to) => { await F.run(tail); const b = await sound.end(); if (!b) return 0; const l = b.getChannelData(0), r = b.getChannelData(1), all = new Float32Array(l.length * 2); for (let i = 0; i < l.length; i++) { all[2 * i] = l[i]; all[2 * i + 1] = r[i]; } await fetch(to, { method: "POST", body: all }); return l.length; };
