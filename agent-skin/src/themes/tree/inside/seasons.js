// The season tells how much context is left: spring is a fresh start, the first yellow comes at half, full autumn at 30 %, almost bare branches at 10 %. A compaction is the winter: snow, and then spring again.
// Two seasons at most are mixed, so that only two sets of pictures lie in memory. A goal that is reached brings a short spring of its own.
const YEAR = ["spring", "summer", "autumn", "winter"], PURE = [[0, "spring"], [0.15, "spring"], [0.27, "summer"], [0.48, "summer"], [0.70, "autumn"], [0.76, "autumn"], [0.91, "winter"]], MOST = 0.9;
/** For a share of used context: [season, next season, mix]. */
export const seasonOf = (used) => { let i = 0; while (i < PURE.length - 2 && PURE[i + 1][0] < used) i++; const [a, x] = PURE[i], [b, y] = PURE[i + 1]; return x === y ? [x, x, 0] : [x, y, Math.min(y === "winter" ? MOST : 1, Math.max(0, (used - a) / (b - a)))]; };
const BROWN = { spring: 0, summer: 0, autumn: 0.62, winter: 0.8 }, BARE = { spring: 0.25, summer: 0, autumn: 0.12, winter: 1 }, BLUE = { spring: 0.85, summer: 1, autumn: 0.5, winter: 0.12 };
export function createSeasons({ view }) {
  let a = "summer", b = "summer", mix = 0, loading = false, bloom = 0, set = false, told = false, soon = false, snow = 0; const load = async (x, y) => { loading = true; await view.season(x, y, 0); loading = false; }, blend = (t) => t[a] + (t[b] - t[a]) * (t === BLUE && b === "winter" ? mix * snow : mix);
  return {
    get name() { const n = mix > 0.5 ? b : a; return n === "winter" && a !== "winter" && snow < 0.4 ? "autumn" : n; }, /** what everything else needs: brown and bare leaves, blue of the sky */ get leaves() { return { brown: blend(BROWN), bare: blend(BARE), blue: blend(BLUE) }; }, bloom(s = 9) { bloom = s; },
    /** fresh: nobody has looked for long yet, so the first number is taken over at once */ update(dt, { used = null, winter = false, fresh = false }) {
      if (used > 0.62 && !soon) { soon = true; view.prepare("winter"); view.prepare("spring"); } if (loading) return; if (used !== null && !told) { told = true; if (fresh) set = false; } bloom = Math.max(0, bloom - dt); let [x, y, k] = winter ? ["winter", "winter", 0] : bloom > 0 ? ["spring", "spring", 0] : seasonOf(used ?? 0.4); if (!set) { set = true; a = x; b = y; mix = k; load(a, b); return; }
      // The two pictures at hand may not be the two that are wanted. Then it goes on season by season, and on a pure one the next picture comes in. Winter and the short spring come directly.
      let to, behind = false; const direct = winter || bloom > 0, has = (n) => n === a || n === b, far = (n) => Math.min(Math.abs(YEAR.indexOf(n) - YEAR.indexOf(x)), Math.abs(YEAR.indexOf(n) - YEAR.indexOf(y)));
      if (x === y && has(x)) to = x === a ? 0 : 1; else if (x !== y && has(x) && has(y)) to = x === a ? k : 1 - k;
      else { behind = true; const now = a === b || mix < 0.004 ? a : mix > 0.996 ? b : null; if (now) { const i = YEAR.indexOf(now), next = now === x ? y : now === y ? x : direct ? x : now === "winter" && x !== "autumn" ? "spring" : YEAR[i + Math.sign(YEAR.indexOf(x) - i)]; if (!(has(now) && has(next))) { a = now; b = next; mix = 0; load(a, b); return; } to = next === a ? 0 : 1; } else to = direct ? (mix < 0.5 ? 0 : 1) : far(a) < far(b) ? 0 : 1; }
      if (a === b) mix = 0; else { const fast = behind || winter || bloom > 0 || a === "winter" || (a === "spring" && used < 0.15); mix = fast ? mix + Math.sign(to - mix) * Math.min(Math.abs(to - mix), dt / 3.2) : mix + Math.sign(to - mix) * Math.min(Math.abs(to - mix), Math.max(Math.abs(to - mix) * 0.3 * dt, dt / 11)); if (Math.abs(to - mix) < 0.003) mix = to; } snow = Math.max(0, Math.min(1, snow + (winter || a === "winter" ? dt : -dt) / 2.4)); if (b === "winter") view.blend(mix, mix * snow, 1 - snow); else view.blend(mix);
    },
  };
}
