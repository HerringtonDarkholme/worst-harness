// One piece of coast. The cliff with the words, the post, the bed, the chest, the furnace and the gate stand everywhere in the same place, because they are parts of the agent;
// everything else is put together by chance from parts: islands, rocks, a jetty, a lighthouse, a boat, other trees, other flowers. No two are the same, and none comes back.
import { BLOCKS, id, mesh, Models, Soup, World } from "./blocks.js";
import { rng } from "./tex.js";
import * as T from "./things.js";
const { M } = T;
export const WATER = -0.14, EYE = { y: 1.72, z: 9.2, range: [-1.5, 2.6] };
/** The camera: its angle, how far the horizon lies below the middle, and where the post begins, as shares of the window */ export const FOV = 60, SHIFT = 0.062, LEFT = 0.68;
export const POST = 4.5, BED = [5.3, 0, -3.1], CHEST = [3.32, 0, 0.6], FURNACE = [2.2, 0, 0.55], JUKE = [1.16, 0, 0.55], GATE = [20, 1, -20];
/** Each animal has its own place, spread over the whole beach, so that none stands before another: x, y, z, where it looks, how it sits. The last one stands where the sheep would. Then the two of nobody, and where "+2 more" stands */
export const SEATS = { dog: [5.9, 0, 1.0, -0.5, "sit"], hen: [7.45, 0, 0.2, -0.7, "stand"], pig: [12.4, -0.36, -4.6, -0.9, "stand"], sheep: [8.75, 1, -2.5, -0.7, "stand"], cat: [7, 0.56, -2.6, -0.45, "sit"], goat: [6.95, 5, -3.5, -0.35, "stand"], llama: [8.75, 1, -2.45, 0.7, "stand"] }, REST = [[9.2, 1, -7.2, 0.6], [10.7, 1, -8.4, -0.9]], MORE = [9.7, 1, -7.8], WADE = -0.36;
/** Places where the light in the air is known, for all that moves: see stage.js */
export const PROBES = [...[4.8, 6.3, 7.8, 9.3, 10.8, 12.6].flatMap((x) => [1.2, -1.2, -3.4].map((z) => [x, 0.6, z])), [7.2, 5.8, -3.4], [9, 1.7, -7.6], [11.2, 1.7, -7.8], [POST, 2.5, 0.5], [CHEST[0], 0.8, 1], [1.6, 1.4, 7.6], [2.4, 0.9, 1.4]], AT = { post: 21, chest: 22, hand: 23, fire: 24 };
export const WALL = { x0: -16, x1: 4, y0: 0, y1: 6, nx: 48, ny: 16 };

const noise = (seed) => { const r = rng(seed), g = Array.from({ length: 4096 }, r), at = (x, y) => g[(((y % 64) + 64) % 64) * 64 + (((x % 64) + 64) % 64)], s = (t) => t * t * (3 - 2 * t); return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = s(x - X), v = s(y - Y); return (at(X, Y) * (1 - u) + at(X + 1, Y) * u) * (1 - v) + (at(X, Y + 1) * (1 - u) + at(X + 1, Y + 1) * u) * v; }; };
const pine = (w, x, y, z, h) => { for (let j = 0; j < h; j++) w.set(x, y + j, z, "log"); for (let j = 2; j <= h + 1; j++) { const r = j > h ? 0 : j % 2 ? 1 : Math.min(3, Math.ceil((h - j) / 2) + 1); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.abs(a) + Math.abs(b) <= r + 0.5 && !w.get(x + a, y + j, z + b)) w.set(x + a, y + j, z + b, "leaves"); } };

export function* compose(seed, skin) {
  const w = new World(-60, -10, -150, 150, 44, 164), q = new Models(skin), n = noise(seed + 21), R = rng(seed * 7 + 31), pick = (l) => l[Math.floor(R() * l.length)], between = (a, b) => a + (b - a) * R(), lamps = [];
  const wood = pick(["oak", "birch", "pine", "mixed"]), blossoms = pick([["poppy", "daisy", "blue"], ["daisy"], ["poppy"], ["blue", "daisy"]]), grown = between(0.16, 0.36), tree = (x, z, h, r) => { const y = w.top(x, z); if (w.get(x, y, z) !== id.grass && w.get(x, y, z) !== id.sand) return; const kind = wood === "mixed" ? pick(["oak", "birch", "pine"]) : wood; if (kind === "pine") pine(w, x, y + 1, z, h + 2); else w.tree(x, y + 1, z, h, r, Math.floor(R() * 1e6), kind === "birch" ? "birch" : "log"); };
  // ---- far islands, each with its own shape. a: how far to the right they stand, as a share of the way
  const isles = Array.from({ length: 1 + Math.floor(R() * 3) }, (_, i) => { const far = between(62, 124), a = 0.42 + ((i * 0.19 + R() * 0.16) % 0.46); return { x: 1 + a * (far + 9), z: -far, w: between(9, 22), d: between(7, 14), h: between(7, 19), flat: R() < 0.3 }; });
  const cliff = (x) => (x < 4 ? 0 : -Math.round((x - 4) ** 1.35 * 0.9 + 1));
  for (let z = -150; z < 14; z++) { if (z % 12 === 0) yield null; for (let x = -60; x < 90; x++) {
    let h = -4; if (x < 11.5 + n(3, z * 0.4) * 1.5 + Math.min(0, z) * 0.35 && z > -5) h = -1; { const e = Math.hypot(x - 8.2, (z + 7.5) * 1.3) + n(x * 0.7, z * 0.7) * 0.9 - 0.45; if (e < 5) h = -1; if (e < 4) h = 0; }
    for (const i of isles) { const e = Math.hypot((x - i.x) / i.w, (z - i.z) / i.d); if (e < 1) h = Math.max(h, Math.min(i.flat ? 4 : 99, Math.round((1 - e) * (i.h * 0.6 + n(x * 0.13 + i.x, z * 0.13) * i.h)))); }
    if (x < 7 && z < cliff(x) && z > -40 - n(x * 0.2, 1) * 10) h = Math.max(h, Math.round((x < 4 ? 6 : 6 - (x - 4) * 1.2) + (z < -2 ? n(x * 0.16, z * 0.16) * 2.6 - 0.6 : 0) + Math.min(4, -z * 0.12)));
    for (let y = -10; y <= h; y++) { let b = h < 0 ? "sand" : y === h ? "grass" : y > h - 2 ? "dirt" : "stone"; if (b === "stone") { const v = R(); if (v < 0.018) b = "ore_coal"; else if (v < 0.03) b = "ore_iron"; else if (v < 0.036) b = "ore_gold"; else if (n(x * 0.3, y * 0.5 + z) > 0.78) b = "gravel"; } w.set(x, y, z, b); }
  } }
  // ---- the pale rock that carries the words: always the same
  for (let y = 0; y <= 5; y++) for (let x = -16; x <= 3; x++) w.set(x, y, -1, "pale"); w.set(3, 5, -1, "ore_gem"); w.set(2, 0, -1, "ore_iron"); w.fill(-16, 6, -1, 4, 6, -1, "grass"); w.fill(-16, 6, 0, 4, 9, 13, 0);
  for (const x of [-14, -11, -10, -8, -5, -2, 0, 2, 3]) w.set(x, 6, 0, "leaves"); /* leaves that hang over the edge, with gaps for the dark between them */
  w.fill(4, 0, -1, 4, 5, -1, "log"); w.set(4, 2, -1, "lamp"); w.set(4, 6, -1, "grass"); yield null;
  // ---- the gate on its rock: the way to another theme
  { const [x, y, z] = GATE; w.fill(x - 1, y - 6, z - 1, x + 4, y - 1, z + 1, (a, b, e) => w.get(a, b, e) || ((a + b + e) % 3 ? "stone" : "cobble")); w.fill(x, y, z, x + 3, y + 4, z, "obsidian"); w.fill(x + 1, y + 1, z, x + 2, y + 3, z, "portal"); lamps.push({ at: [x + 2, y + 2, z + 1.6], colour: [2.4, 1.2, 4.6], always: true }); }
  // ---- woods on the cliff and on the islands
  for (let i = 0; i < 9; i++) tree(Math.round(between(-13, 6)), Math.round(between(-16, -5)), 4 + Math.floor(R() * 3), 2 + (R() < 0.5)); for (const i of isles) for (let k = 0, m = 2 + Math.floor(R() * 6); k < m; k++) { const x = Math.round(i.x + between(-0.6, 0.6) * i.w), z = Math.round(i.z + between(-0.6, 0.6) * i.d); if (w.top(x, z) > 0) tree(x, z, 4 + Math.floor(R() * 3), 2); }
  if (R() < 0.35) tree(9, -10, 4, 2);
  // ---- places for the animals: a ledge at the edge of the wall, a block of grass on the beach, shallow water
  w.fill(6, 0, -4, 6, 2, -4, "stone"); w.fill(6, 3, -4, 7, 3, -4, "dirt"); w.fill(6, 4, -8, 7, 4, -4, "grass"); w.fill(6, 5, -8, 8, 9, -4, 0); w.set(8, 0, -3, "grass"); w.fill(11, -2, -6, 13, -2, -4, "sand"); w.fill(11, -1, -6, 13, 0, -4, 0);
  // ---- parts that are there or not
  const parts = {
    stacks() { for (let k = 0; k < 2 + R() * 4; k++) { const far = between(26, 70), x = Math.round(1 + between(0.44, 0.9) * (far + 9)), z = -Math.round(far), h = Math.round(between(2, 9)), r = 1 + (R() < 0.5); if (Math.abs(x - GATE[0] - 1) < 6 && z > -32) continue; for (let y = -6; y <= h; y++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.abs(a) + Math.abs(b) <= r + (y < h * 0.4 ? 1 : 0) - (y > h - 1 ? 1 : 0)) w.set(x + a, y, z + b, y === h ? "grass" : R() < 0.2 ? "cobble" : "stone"); } },
    arch() { const far = between(34, 58), x = Math.round(1 + between(0.46, 0.8) * (far + 9)), z = -Math.round(far); for (let a = 0; a < 9; a++) for (let y = -6; y < 9; y++) for (let b = 0; b < 3; b++) if (!(Math.hypot(a - 4, (y + 1) * 0.75) < 3.2) && Math.hypot(a - 4, y * 0.62) < 5.6 + n(a, y) * 0.8) w.set(x + a, y, z + b, y > 5 ? "grass" : "stone"); },
    lighthouse() { const far = between(52, 84), x = Math.round(1 + between(0.5, 0.88) * (far + 9)), z = -Math.round(far); w.fill(x - 3, -6, z - 3, x + 3, 0, z + 3, () => (R() < 0.7 ? "stone" : "cobble")); for (let y = 1; y < 13; y++) w.fill(x - 1, y, z - 1, x + 1, y, z + 1, (y >> 1) % 2 ? "pale" : "brick"); w.fill(x - 1, 13, z - 1, x + 1, 14, z + 1, "lamp"); w.fill(x - 2, 15, z - 2, x + 2, 15, z + 2, "obsidian"); },
    jetty() { for (let z = -5; z > -16; z--) for (let x = 13; x <= 14; x++) { w.set(x, 0, z, "spruce"); if (z % 5 === 0) w.fill(x, -4, z, x, -1, z, "log"); } w.fill(14, 1, -15, 14, 2, -15, "log"); T.torch(q, M(14.5, 3, -14.5)); lamps.push({ at: [14.5, 3.8, -14.4], colour: [3, 1.7, 0.7] }); },
    house() { const i = isles.find((v) => w.top(Math.round(v.x), Math.round(v.z)) > 1); if (!i) return; const x = Math.round(i.x), z = Math.round(i.z + i.d * 0.4), y = w.top(x, z) + 1; w.fill(x - 3, y, z - 2, x + 3, y + 3, z + 2, "oak"); w.fill(x - 2, y + 1, z + 2, x - 1, y + 2, z + 2, "lamp"); w.fill(x + 1, y + 1, z + 2, x + 2, y + 2, z + 2, "lamp"); for (let k = 0; k < 4; k++) w.fill(x - 4, y + 4 + k, z - 3 + k, x + 4, y + 4 + k, z + 3 - k, "spruce"); },
    bank() { const x = between(17, 24), z = between(-52, -34); for (let a = -7; a <= 7; a++) for (let b = -4; b <= 4; b++) if (Math.hypot(a / 7, b / 4) < 0.8 + n(a, b) * 0.3) { w.fill(Math.round(x + a), -4, Math.round(z + b), Math.round(x + a), -1, Math.round(z + b), "sand"); if (R() < 0.18) w.set(Math.round(x + a), 0, Math.round(z + b), "tall"); } },
    boat() { T.boat(q, M(between(12.6, 14.6), WATER - 0.12, between(-11, -6), between(-0.6, 0.6), 1.5)); },
  };
  const bag = Object.keys(parts).map((k) => [R(), k]).sort((a, b) => a[0] - b[0]).map((v) => v[1]); for (const k of bag.slice(0, 2 + Math.floor(R() * 3))) parts[k](); yield null;
  for (let z = -30; z < 0; z++) for (let x = -20; x <= 11; x++) { const y = w.top(x, z); if (w.get(x, y, z) !== id.grass || w.get(x, y + 1, z)) continue; const v = R(); if (v < 0.06) w.set(x, y + 1, z, pick(blossoms)); else if (v < grown) w.set(x, y + 1, z, "tall"); }
  // ---- the furniture
  T.bed(q, M(...BED)); T.chest.base(q, M(...CHEST)); T.furnace(q, M(...FURNACE, 0, 0.86)); T.juke.base(q, M(...JUKE, 0, 0.92)); T.lever.base(q, M(POST, 2.5, 0)); T.board(q, M(POST, 4.35, 0.07), 15.6, 11); T.board(q, M(POST, 3.32, 0.07), 13, 6.5);
  T.torch(q, M(5.06, 3.0, -0.5, 0, 1, 0, -0.38)); T.torch(q, M(7.6, 0, -3.55)); T.torch(q, M(10.2, 1, -9.6)); lamps.push({ at: [5.5, 3.7, -0.4], colour: [2.6, 1.5, 0.6] }, { at: [7.6, 0.85, -3.45], colour: [3.4, 1.9, 0.75] }, { at: [10.2, 1.85, -9.5], colour: [3.4, 1.9, 0.75] }, { at: [POST, 2.5, 0.35], colour: [0.55, 0.14, 0.08], always: true },
    { at: [-9, 3.4, 8.2], colour: [30, 20, 11.6] }, { at: [-1.5, 3.4, 8.6], colour: [30, 20, 11.6] }, { at: [6.5, 2.6, 8.4], colour: [13, 8, 4] }); // the fires on the beach behind you, which light the words at night
  yield { world: w }; /* the land stands: the way into this world (engine/crossing/pixel.js) builds it up from here */ const soups = yield* mesh(w, { eyes: EYE.range, y: EYE.y, z: EYE.z, water: WATER });
  // ---- points of light that belong to no face: on the wall, for the words; in the air, for the animals
  const wall = new Soup(); for (let j = 0; j <= WALL.ny; j++) for (let i = 0; i <= WALL.nx; i++) { const x = WALL.x0 + ((WALL.x1 - WALL.x0) * i) / WALL.nx, y = WALL.y0 + ((WALL.y1 - WALL.y0) * j) / WALL.ny; wall.p.push(x, y, 0); wall.bp.push(Math.min(3.9, x), Math.min(5.9, Math.max(0.06, y)), 0.02); wall.n.push(0, 0, 1); }
  const air = new Soup(); for (const p of PROBES) for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { air.p.push(...p); air.bp.push(...p); air.n.push(...d); }
  return { seed, world: w, ...soups, still: q.soup, wall, air, lamps, bodies: [[5.3, 0.2, -3.1, 7.3, 0.55, -2.1], [2.88, 0, 0.16, 3.76, 0.85, 1.04], [1.78, 0, 0.12, 2.62, 0.86, 0.98], [0.76, 0, 0.15, 1.56, 0.52, 0.95]] };
}
/** All at once, for the first place */
export const composed = (seed, skin) => { const g = compose(seed, skin); for (;;) { const r = g.next(); if (r.done) return r.value; } };
void BLOCKS;
