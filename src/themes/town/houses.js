// Every file is a house and every folder a quarter. The same file is always the same house, today and tomorrow, because its number comes from its path alone.
//   houseOf(path, folder)            { id, quarter, path, dir, name }: whole numbers from 0 up to 2^32 - 1
//   createTown()                     gives every house a place: place(path) -> { ...house, q, p, fresh, gone }. A file keeps its plot; when all are taken, the house that was not touched for the
//                                    longest time makes room (gone). Two houses never share a plot
//   mark(), back(n)                  a new prompt begins; the houses first built after prompt n go away, for a rewind
/** Numbers for a text, always the same and never below 0 (FNV-1a). */
export const hash = (text) => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); } h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return h >>> 0; };
/** One way to write a path: inside the folder of the session, with forward strokes, without ./ and without a stroke at its end. */
export function tidy(path = "", folder = "") {
  const clean = (p) => `${p}`.trim().replace(/^["']|["']$/g, "").replace(/\\/g, "/").replace(/\/{2,}/g, "/"), root = clean(folder).replace(/\/$/, ""); let p = clean(path); if (root && (p === root || p.startsWith(`${root}/`))) p = p.slice(root.length + 1);
  const out = []; for (const part of p.split("/")) { if (part === ".") continue; if (part === ".." && out.length && out.at(-1) !== ".." && out.at(-1) !== "") out.pop(); else if (part || !out.length) out.push(part); } while (out.length > 1 && out.at(-1) === "") out.pop(); return out.join("/");
}
export function houseOf(path, folder) { const p = tidy(path, folder), at = p.lastIndexOf("/"), dir = at < 0 ? "" : p.slice(0, at) || "/", name = p.slice(at + 1) || p; return { id: hash(p), quarter: hash(`${dir}/`), path: p, dir, name }; }

/** The table has 24 plots: six quarters with four each. */
export const QUARTERS = 6, PLOTS = 4;
export function createTown({ quarters = QUARTERS, plots = PLOTS } = {}) {
  let have = new Map(), taken = new Map(), turn = 0, clock = 0; const key = (q, p) => q * plots + p, leave = (h) => { have.delete(h.path); taken.delete(key(h.q, h.p)); };
  // The plot that the path asks for, or the next free one: first in the quarter of its folder, then in the quarters behind it.
  const free = (h) => { for (let j = 0; j < quarters; j++) { const q = (h.quarter + j) % quarters; for (let i = 0; i < plots; i++) { const p = (h.id + i) % plots; if (!taken.has(key(q, p))) return { q, p }; } } return null; };
  const town = {
    get list() { return [...have.values()]; }, get size() { return have.size; }, get turn() { return turn; }, mark: () => ++turn, clear() { have = new Map(); taken = new Map(); turn = clock = 0; },
    find: (path, folder) => have.get(tidy(path, folder)),
    /** The house of a file, built if it is not there. gone: the house that made room for it, the one that was not touched for the longest time. */
    place(path, folder) {
      const h = houseOf(path, folder); if (!h.path) return null; const old = have.get(h.path); if (old) { old.seen = ++clock; return { ...old, fresh: false }; }
      let gone = null, spot = free(h); if (!spot) { gone = town.list.reduce((a, b) => (b.seen < a.seen ? b : a)); leave(gone); spot = { q: gone.q, p: gone.p }; }
      const house = { ...h, ...spot, turn, seen: ++clock }; have.set(h.path, house); taken.set(key(spot.q, spot.p), h.path); return { ...house, fresh: true, ...(gone && { gone }) };
    },
    /** Takes away what came after prompt n, and gives it back. */ back(n) { const gone = town.list.filter((h) => h.turn > n); gone.forEach(leave); turn = Math.min(turn, n); return gone; },
    keep: () => ({ have: town.list.map((h) => ({ ...h })), turn, clock }), restore(k) { have = new Map(k.have.map((h) => [h.path, { ...h }])); taken = new Map(k.have.map((h) => [key(h.q, h.p), h.path])); turn = k.turn; clock = k.clock; },
  };
  return town;
}
