// What is measured. Each scene opens its own pages, and gives plain numbers.
import { wait } from "./browser.mjs";
const at = (all, q) => { const s = [...all].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : NaN; }; export const middle = (all) => at(all, 0.5), late = (all) => at(all, 0.95); export { at };
const W = 'document.querySelector("#skin").contentWindow', sum = (l) => l.reduce((a, b) => a + b, 0), within = (l, a, b) => l.filter(([t, d]) => t + d > a && t < b);
const kind = (u) => u.match(/\.(\w+)(\?|$)/)?.[1] ?? "html";

/** 1 and 2: from the address to the terminal, `read` seconds of reading, Enter, and into the world. */
export async function visit(b, url, set, { read = 5, context, enter = true, reads = "" } = {}) {
  const p = await b.page({ ...set, context }), t0 = Date.now(); try {
    await p.go(url); await p.until("PERF.up", 90000, 20); const { up, nav } = await p.run(() => { const n = performance.getEntriesByType("navigation")[0]; return { up: PERF.up, nav: { ttfb: n.responseStart, origin: performance.timeOrigin } }; }), out = { ttfb: nav.ttfb, up: up - nav.origin };
    const all = () => [...p.reqs.values()]; await wait(300); const before = all().filter((r) => r.end && r.end <= up + 30); out.first = sum(before.map((r) => r.bytes)); out.firstRequests = before.length;
    if (!enter) { await wait(1500); }
    else {
      await wait(Math.max(0, up + read * 1000 - Date.now())); const film = await p.run('document.documentElement.dataset.small === "yes"'); out.ready = film ? 0 : await p.run(`!!(${W}.demo && ${W}.skin?.paused)`); const watched = p.run("PERF.watch(6500)"); if (set.touch) { await p.ask("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: set.width / 2, y: set.height / 2 }] }); await p.ask("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await wait(60); await p.ask("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: set.width / 2, y: set.height / 2 }] }); await p.ask("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else { await p.key("Enter"); await wait(60); if (!(await p.run('document.documentElement.dataset.open === "yes"'))) await p.key("Enter"); }
      if (!film) await p.until(`${W}.demo?.opened && !${W}.skin.paused`, 90000); else await p.until('document.documentElement.dataset.on === "yes" && document.querySelector("#phone video").currentTime > 0', 60000); const ticks = await watched, e = await p.run(() => ({ enter: PERF.enter, opened: PERF.opened, on: PERF.on, usable: PERF.usable, takes: PERF.takes })), usable = e.usable ?? e.on; const w = film ? [] : await p.run(`${W}.PERF.worker`), shown = w.find((x) => x[1] === "shown")?.[0], done = w.find((x) => x[1] === "done"); 
      Object.assign(out, { press: e.opened - e.enter, usable: (e.takes ?? Math.max(usable, e.on)) - e.enter, effect: !!done || film, growGap: Math.max(...within(ticks, e.enter, Math.max(usable, e.on) + 1000).map((x) => x[1])), bytes: sum(all().filter((r) => r.at < usable).map((r) => r.bytes)), requests: all().length, frames: done?.[2] ?? [] });
    }
    const m = await p.run(() => ({ fcp: PERF.fcp, lcp: PERF.lcp, cls: PERF.cls, shifts: PERF.shifts, long: PERF.long, events: PERF.events })), end = up + read * 1000; Object.assign(out, { shifts: m.shifts, fcp: m.fcp, lcp: m.lcp, cls: sum((m.shifts ?? []).filter(([at]) => nav.origin + at < end).map(([, v]) => v)), clsAll: m.cls, tbt: sum(within(m.long, 0, end).map(([, d]) => Math.max(0, d - 50))), longest: Math.max(0, ...within(m.long, 0, end).map((x) => x[1])), long: m.long.map(([t, d]) => [Math.round(t - up), Math.round(d)]), all: p.bytes, errors: p.errors });
    const by = {}; for (const r of all()) by[kind(r.url)] = (by[kind(r.url)] ?? 0) + r.bytes; out.by = by; return out;
  } finally { await p.close(); }
}

/** into a world and on, for the scenes below */
export async function enter(b, url, set, world = "car", more = "") {
  const p = await b.page(set); await p.go(`${url}/?seed=7&place=${world}${more}`); await p.until("PERF.up", 60000); await p.until(`${W}.demo && ${W}.skin?.paused`, 90000); await p.key("Enter"); await wait(80); if (!(await p.run('document.documentElement.dataset.open === "yes"'))) await p.key("Enter"); await p.until(`document.documentElement.dataset.on === "yes" && !${W}.skin.paused`, 60000); return p;
}
const frame = (p, f, ...a) => p.run(`((w) => w.eval(${JSON.stringify(`(${f})(...${JSON.stringify(a)})`)}))(${W})`);

/** 3: one world, at work and at rest. heavy: draws each picture so many times, for a chip that is so much slower */
export async function run(b, url, set, world, { seconds = 8, settle = 4, heavy = 1, rest = true } = {}) {
  const p = await enter(b, url, set, world), out = { world }; try {
    if (heavy > 1) await frame(p, (n) => { const t = skin.theme, own = t.render; t.render = () => { for (let i = 0; i < n; i++) own(); }; }, heavy);
    await wait(settle * 1000);
    const take = async (sec) => { const m0 = await p.metrics(), c0 = await b.spent(); await frame(p, () => { PERF.frames.length = 0; PERF.chip.length = 0; PERF.long.length = 0; PERF.ticks = []; PERF.timing = true; PERF.linked0 = PERF.gl.linked; }); await wait(sec * 1000); const r = await frame(p, () => { const o = { frames: PERF.frames.slice(), chip: PERF.chip.slice(), long: PERF.long.slice(), ticks: PERF.ticks, linked: PERF.gl.linked - PERF.linked0, canvas: PERF.canvas, timer: PERF.timer, share: skin.theme.pace?.share }; PERF.ticks = null; PERF.timing = false; return o; }), m1 = await p.metrics(), c1 = await b.spent(), gap = r.frames.slice(1).map((f, i) => f[0] - r.frames[i][0]), d = (k) => ((m1[k] - m0[k]) / sec) * 100;
      return { fps: gap.length / (sum(gap) / 1000), gap: middle(gap), gap95: late(gap), gap99: at(gap, 0.99), worst: Math.max(...gap), dropped: gap.filter((g) => g > 25).length / gap.length, work: middle(r.frames.map((f) => f[1])), work95: late(r.frames.map((f) => f[1])), chip: middle(r.chip), chip95: late(r.chip), long: r.long.length, longest: Math.max(0, ...r.long.map((x) => x[1])), script: d("ScriptDuration"), layout: d("LayoutDuration") + d("RecalcStyleDuration"), task: d("TaskDuration"), cpuPage: ((c1.renderer - c0.renderer) / sec) * 100, cpuGpu: ((c1.GPU - c0.GPU) / sec) * 100, linked: r.linked, canvas: r.canvas, share: r.share }; };
    out.busy = await take(seconds); Object.assign(out, await frame(p, () => new Promise((done) => { PERF.count(true); let n = PERF.frames.length; const t = setInterval(() => { const k = PERF.frames.length - n; if (k >= 20) { clearInterval(t); PERF.count(false); done({ draws: Math.round(PERF.draws / k), tris: Math.round(PERF.tris / k) }); } }, 50); })));
    if (rest) { await frame(p, () => { demo.clock.cut(); skin.game.act("interrupt"); }); await wait(2500); out.idle = await take(Math.min(6, seconds)); } out.gl = await frame(p, () => PERF.gl); out.errors = p.errors; return out;
  } finally { await p.close(); }
}

/** 4: from the key to the letter: until the browser has shown the next picture (Event Timing), and until the chip has finished the first picture that knows the letter */
export async function input(b, url, set, world, { keys = 40, busy = "" } = {}) {
  const p = await enter(b, url, set, world); try { await wait(3000);
    await frame(p, () => { globalThis.KEYS = []; const done = (gl, t) => { const q = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const c = new MessageChannel(); c.port1.onmessage = () => { if (gl.isContextLost() || gl.clientWaitSync(q, 0, 0) !== gl.TIMEOUT_EXPIRED) KEYS.push(performance.now() - t); else setTimeout(() => c.port2.postMessage(0), 0); }; c.port2.postMessage(0); }; addEventListener("input", (e) => { const t = e.timeStamp; PERF.ready.push((gl) => setTimeout(() => done(gl, t))); }, true); PERF.events.length = 0; });
    const press = async (n) => { for (let i = 0; i < n; i++) { await p.key("abcdefghij"[i % 10]); await wait(70 + (i * 37) % 60); } }; if (busy === "effects") { await frame(p, () => { const ev = [["tool.error", { id: "x", name: "Bash", detail: "failed" }], ["rest.start", {}], ["rest.end", { ok: true }]]; let i = 0; globalThis.EV = setInterval(() => { const [type, more] = ev[i++ % ev.length]; try { skin.game.send({ type, ...more }); } catch {} }, 900); }); }
    await press(keys); await wait(400); if (busy) await frame(p, () => clearInterval(globalThis.EV)); const r = await frame(p, () => ({ keys: KEYS, events: PERF.events.filter((e) => e.id), text: document.querySelector("textarea")?.value.length })); for (let i = 0; i < keys; i++) await p.key("Backspace");
    await frame(p, () => { PERF.events.length = 0; }); for (let i = 0; i < 6; i++) { await p.click(set.width * (0.3 + 0.07 * i), set.height * 0.45); await wait(180); } for (let i = 0; i < 12; i++) { await p.mouse("mouseWheel", set.width / 2, set.height * 0.4, { deltaX: 0, deltaY: i < 6 ? -120 : 120 }); await wait(60); } await wait(300); const c = await frame(p, () => PERF.events.filter((e) => e.id));
    const byId = Object.values(Object.groupBy([...r.events, ...c], (e) => e.id)).map((l) => Math.max(...l.map((e) => e.all))); return { world, seen: r.keys.length, key: middle(r.keys), key95: late(r.keys), keyWorst: Math.max(...r.keys), event95: late(r.events.filter((e) => e.name === "keydown").map((e) => e.all)), click: Math.max(0, ...c.map((e) => e.all)), inp: byId.length ? at(byId, 0.98) : 16, errors: p.errors };
  } finally { await p.close(); }
}

/** 5 and 6: from world to world, and what stays behind */
export async function changes(b, url, set, list, { pause = 3, start = "car", keep = [], each = () => {} } = {}) {
  const p = await enter(b, url, set, start), all = []; try { await wait(3000); const weigh = async () => { await p.ask("HeapProfiler.collectGarbage"); await wait(300); const m = await p.metrics(), g = await frame(p, () => ({ ...PERF.gl, workers: PERF.alive })); return { heap: m.JSHeapUsedSize / 1e6, listeners: m.JSEventListeners, nodes: m.Nodes, documents: m.Documents, ...g }; }, first = await weigh(); const marks = [first];
    for (const [i, world] of list.entries()) { const before = p.bytes; const t0 = await frame(p, (w) => { PERF.worker.length = PERF.long.length = PERF.frames.length = 0; PERF.stalls = []; PERF.ticks = []; const t = performance.timeOrigin + performance.now(); demo.go(w); return t; }, world);
      await p.until(`${W}.document.documentElement.dataset.theme !== "" && !${W}.skin.changing && ${W}.PERF.frames.length > 5`, 60000, 60); const r = await frame(p, () => ({ worker: PERF.worker.slice(), long: PERF.long.slice(), ticks: PERF.ticks, stalls: PERF.stalls, now: performance.timeOrigin + performance.now(), theme: document.documentElement.dataset.theme, plain: !!document.querySelector("#loading.again") })), find = (n) => r.worker.find((x) => x[1] === n), frames = find("done")?.[2] ?? [];
      all.push({ world, theme: r.theme, effect: !!find("done"), start: (find("shown")?.[0] ?? NaN) - t0, end: r.now - t0, bytes: p.bytes - before, longest: Math.max(0, ...r.long.map((x) => x[1])), blocked: sum(r.long.map(([, d]) => Math.max(0, d - 50))), late: frames.slice(1).filter((f) => f > 25).length, frames: frames.length, stop: Math.max(0, ...frames.slice(1)), long: r.long.map(([t, d]) => [Math.round(t - t0), Math.round(d)]) }); await frame(p, () => { PERF.ticks = null; }); each(all.at(-1)); await wait(pause * 1000); if (keep.includes(i + 1)) marks.push({ after: i + 1, ...(await weigh()) }); }
    return { all, marks, errors: p.errors };
  } finally { await p.close(); }
}

/** 6: what it costs while nobody does anything, in a minute and behind another tab */
export async function quiet(b, url, set, world, { away = 60, seconds = 6 } = {}) {
  const p = await enter(b, url, set, world); try { await wait(3000); const cost = async () => { const a = await b.spent(), n = await frame(p, () => PERF.frames.length); await wait(seconds * 1000); const z = await b.spent(); return { page: ((z.renderer - a.renderer) / seconds) * 100, chip: ((z.GPU - a.GPU) / seconds) * 100, fps: ((await frame(p, () => PERF.frames.length)) - n) / seconds }; }, out = { world, work: await cost() };
    await frame(p, () => { demo.clock.cut(); skin.game.act("interrupt"); }); await wait(2500); out.rest = await cost(); if (away) { await wait(away * 1000 - seconds * 1000); out.minute = await cost(); } const q = await b.page({ width: 800, height: 600 }); await b.ask("Target.activateTarget", { targetId: q.targetId }); await wait(1500); out.hidden = await p.run("document.visibilityState"); out.away = await cost(); await q.close(); return out;
  } finally { await p.close(); }
}
/** the first screen alone: what it costs while nothing is touched, and with a hand on the keys while the world is read */
export async function terminal(b, url, set) { const p = await b.page(set); try { await p.go(`${url}/?seed=7`); await p.until("PERF.up"); await p.run(() => { addEventListener("keydown", (e) => { const t = e.timeStamp; requestAnimationFrame(() => { const m = new MessageChannel(); m.port1.onmessage = () => (PERF.keys ??= []).push(performance.now() - t); m.port2.postMessage(0); }); }, true); }); for (let i = 0; i < 45; i++) { await p.key("abcdefghij"[i % 10]); await wait(60 + (i * 37) % 50); } await wait(300); const keys = await p.run("PERF.keys"); await p.until(`${W}.demo && ${W}.skin?.paused`, 60000); await wait(500); const a = await b.spent(), m = await p.metrics(); await wait(4000); const z = await b.spent(), n = await p.metrics(); return { key: middle(keys), key95: late(keys), worst: Math.max(...keys), idle: ((z.renderer - a.renderer) / 4) * 100, chip: ((z.GPU - a.GPU) / 4) * 100, task: ((n.TaskDuration - m.TaskDuration) / 4) * 100, errors: p.errors }; } finally { await p.close(); } }
