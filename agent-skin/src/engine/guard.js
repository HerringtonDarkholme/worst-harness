// One part that fails must not stop the picture. A frame goes on without it, the error stands once in the console, and words, Allow and Deny keep working.
//   guard.adopt(theme)          after a theme is made: its `parts` {name: part} and every part that it gives out are protected, in their place
//   guard.frame(theme, dt)      theme.update(dt). When the theme itself fails halfway, the parts that had no turn yet get it, with what they were given last
//   guard.attempt(where, fn)    runs fn. An error is reported, not thrown
//   guard.faults                "theme  part.method: message" -> {n, where, error}: what failed and how often
// A protected method that throws gives back what it gave last time, so that the caller can go on. A part that recovers is simply there again.
const scenery = (o) => o.isObject3D || o.isRenderTarget || o.isMaterial || o.isTexture || o.isBufferGeometry || Array.isArray(o) || o instanceof Map || o instanceof Set || typeof o.then === "function";
export function createGuard({ write = (...a) => console.error(...a) } = {}) {
  let turns = new Map(), last = [], frame = 0, held = new WeakSet(), theme = ""; const faults = new Map(); // turns: part -> its latest update. last: the parts of the latest whole frame, in order
  const guard = {
    faults, get parts() { return [...turns.keys()]; }, /** For tests: "part.method" throws from now on, "after part.method" fails in the theme itself, right behind it. */ broken: null,
    report(where, error) { const key = `${theme}  ${where}: ${error?.message ?? error}`, f = faults.get(key); if (f) { f.n++; return; } if (faults.size < 200) { faults.set(key, { n: 1, where, error }); write(`${where} failed, the rest goes on.`, error); } },
    attempt(where, fn) { try { return fn(); } catch (error) { guard.report(where, error); } },
    /** Another theme comes: what belonged to the old one is forgotten. */
    clear(name = "") { theme = name; turns = new Map(); last = []; held = new WeakSet(); },
    adopt(t) { const own = Object.entries(Object.getOwnPropertyDescriptors(t)).filter(([k, d]) => k !== "parts" && d.value && typeof d.value === "object" && typeof (d.value.update ?? d.value.event) === "function").map(([k, d]) => [k, d.value]); guard.protect({ ...Object.fromEntries(own), ...t.parts }); return t; },
    protect(parts) {
      for (const [name, part] of Object.entries(parts)) {
        if (!part || typeof part !== "object" || held.has(part) || scenery(part)) continue; held.add(part); if (part.isWebGLRenderer) { passes(name, part); continue; } const turn = { name, part, args: null, frame: -1 }; turns.set(name, turn);
        for (const [key, d] of Object.entries(Object.getOwnPropertyDescriptors(part))) {
          if (!d.configurable) continue; const where = `${name}.${key}`; let given;
          const safe = (fn) => function (...a) { if (key === "update") { turn.args = a; turn.frame = frame; seen.push(turn); } try { if (guard.broken === where) throw new Error("broken for a test"); given = fn.apply(this, a); } catch (error) { guard.report(where, error); } if (guard.broken === `after ${where}` && inside) throw new Error("broken for a test"); return given; };
          if (typeof d.value === "function") Object.defineProperty(part, key, { ...d, value: Object.assign(safe(d.value), d.value) }); else if (d.get) Object.defineProperty(part, key, { ...d, get: safe(d.get) });
        }
      }
    },
    frame(t, dt) {
      frame++; seen = []; inside = true; let whole = false; try { t.update(dt); whole = true; } catch (error) { guard.report("frame", error); } inside = false;
      if (whole) last = [...new Set(seen)]; else for (const turn of last) if (turn.frame !== frame && turn.args) guard.attempt(`${turn.name}.update`, () => turn.part.update(...(typeof turn.args[0] === "number" ? [dt, ...turn.args.slice(1)] : turn.args)));
    },
  };
  let seen = [], inside = false;
  // A picture is drawn in several passes, and the words are the last. One that fails three times is left out for a while, then tried again.
  const passes = (name, renderer) => {
    const bad = new WeakMap(), draw = renderer.render;
    renderer.render = function (scene, camera) { const b = bad.get(scene); if (b?.skip > 0) { b.skip--; return; } try { if (guard.broken === `${name}.render`) throw new Error("broken for a test"); draw.call(this, scene, camera); if (b) bad.delete(scene); } catch (error) { guard.report(`${name}.render`, error); const n = (b?.n ?? 0) + 1; bad.set(scene, { n, skip: n < 3 ? 0 : Math.min(600, 60 * (n - 2)) }); } };
  };
  return guard;
}
