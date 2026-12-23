// Furniture and tools, all of boxes and pixels. q: Models of blocks.js, m: where.
import * as THREE from "three";
import { hex, layer, mul, tiles } from "./tex.js";
export const M = (x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(s, s, s));
const h2 = (x, y, k) => { const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
export const fur = (pal, k = 0) => (f, x, y) => hex(pal[Math.floor(h2(x, y, k + f.charCodeAt(0)) ** 1.3 * pal.length)]);
export const wood = (l) => (f, x, y) => { const i = (((y + (f === "R" ? 3 : 0)) % 16) * 16 + ((x + (f === "U" ? 5 : 0)) % 16)) * 4, d = tiles[layer[l]]; return [d[i], d[i + 1], d[i + 2]]; };
export const torch = (q, m) => { q.box(m, -1, 0, -1, 2, 8, 2, (f, x, y) => hex(["8a6838", "6b4c26", "7b5a30"][(x + y * 2) % 3])); q.box(m, -1, 8, -1, 2, 2, 2, (f, x, y) => (f === "U" || y === 0 ? [255, 236, 150] : [255, 176, 52]), { soft: 3 }); };
const rim = (f, x, y, w, h) => (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? hex("4d3519") : mul(wood("oak")(f, x, y), 0.95));
export const chest = { base: (q, m) => q.box(m, -7, 0, -7, 14, 9, 14, rim), lid: (q, m) => { q.box(m, -7, 0, 0, 14, 5, 14, rim); q.box(m, -1, -2, 14, 2, 4, 1, (f, x, y) => hex(y === 0 ? "e2e4e6" : "9a9da0")); } };
export const furnace = (q, m) => { const S = ["7f8183", "8b8d8f", "737577", "969899"].map(hex), rock = (f, x, y) => S[Math.floor(h2(x >> 1, y >> 1, 40 + f.charCodeAt(0)) * 4)]; q.box(m, -8, 0, -8, 16, 16, 16, (f, x, y) => { if (x === 0 || y === 0 || x === 15 || y === 15) return hex("5d5f62"); if (f !== "F") return rock(f, x, y); if (x > 3 && x < 12 && y > 8 && y < 14) return hex(y === 9 ? "26272a" : "17181b"); if (x > 2 && x < 13 && (y === 8 || y === 14)) return hex("4b4d50"); if (x > 3 && x < 12 && y > 2 && y < 6) return hex(x % 2 ? "3b3d40" : "55575a"); return rock(f, x, y); }); };
export const FIRE = ["........", "...y....", ".y.oy.o.", "oyoyyoyo", "yoywyyoy"], FLAME = { y: "ffd24a", o: "ff8a1e", w: "fff3b0" };
export const bed = (q, m) => { const red = fur(["b5332b", "a72c25", "c03b32"], 20); q.box(m, 0, 3, 0, 32, 3, 16, wood("oak")); q.box(m, 0, 6, 0, 10, 3, 16, fur(["ece9e0", "f6f4ed"], 21)); q.box(m, 1.5, 9, 2, 7, 1.3, 12, fur(["ffffff", "f1eee6"], 22)); q.box(m, 10, 6, 0, 22, 3, 16, red); q.box(m, 8, 9, 0, 3, 0.6, 16, fur(["d8d2c4", "e4dfd3"], 23)); for (const [x, z] of [[0, 0], [29, 0], [0, 13], [29, 13]]) q.box(m, x, 0, z, 3, 3, 3, wood("spruce")); };
export const lever = { base: (q, m) => q.box(m, -2, -3, 0, 4, 6, 2, (f, x, y) => hex(["7f8183", "6d6f71", "8b8d8f"][(x * 3 + y * 5) % 3])), arm: (q, m) => q.box(m, -1, 0, -1, 2, 9, 2, (f, x, y) => hex(y < 2 ? "c23a2a" : ["8a6838", "6b4c26"][(x + y) % 2])) };
export const button = (q, m) => q.box(m, -3, -2, 0, 6, 4, 2, (f, x, y) => hex(f === "F" && (y === 0 || x === 0) ? "96989b" : ["7a7c7e", "707274", "838587"][(x * 5 + y * 3) % 3]));
/** A wooden sign without words: those lie before it, see signs.js */
export const board = (q, m, w, h, soft = 0.49) => q.box(m, -w / 2, -h / 2, -1, w, h, 2, (f, x, y, W, H) => { const c = wood("oak")(f, x, y + 1); return x === 0 || y === 0 || x === W - 1 || y === H - 1 ? mul(c, 0.86) : mul(c, 1.5); }, { soft });
export const boat = (q, m) => { const p = wood("spruce"), o = wood("oak"); q.box(m, -10, 0, -5, 20, 2, 10, p); q.box(m, -11, 2, -6, 22, 5, 2, o); q.box(m, -11, 2, 4, 22, 5, 2, o); q.box(m, -12, 2, -5, 2, 6, 10, o); q.box(m, 10, 2, -5, 2, 6, 10, o); q.box(m, -3, 4, -4, 4, 1, 8, p); };

// What the hand holds: the pickaxe, made of what the model is, or the thing for the kind of tool at work
export const PICK = ["................", ".....ddddd......", "....dhlllldd....", ".....ddddllbd...", ".........dbbd...", "........bwbld...", ".......bwb.dld..", "......bwb..dld..", ".....bwb...dld..", "....bwb....dhd..", "...bwb.....dhd..", "..bwb.......d...", ".bwb............", "bwb.............", "bb..............", "................"];
const stick = { b: "4a3318", w: "8a6838" };
export const MADE = { gem: { d: "1b6f73", h: "c9fff6", l: "4fd6cd", ...stick }, iron: { d: "6d7175", h: "ffffff", l: "d3d7da", ...stick }, stone: { d: "4e5153", h: "a9acae", l: "85888a", ...stick }, gold: { d: "9a6a14", h: "fff6b8", l: "f0c23c", ...stick } };
/** What a model's pickaxe is made of */
export const madeOf = (model = "") => (/opus/i.test(model) ? "gem" : /haiku|mini|small|flash/i.test(model) ? "stone" : /fable|mythos|max|pro/i.test(model) ? "gold" : "iron");
const skinned = fur(["c98f68", "d29a73", "bf855f"], 30), cloth = fur(["d9693a", "e07545", "c95d31"], 31);
export const arm = (q, m) => { const a = m.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-1.02, 0.5, 0.12, "YXZ"))); q.box(a, -1.5, -1, -1.5, 3, 3.5, 3, skinned, { soft: 0.12 }); q.box(a, -1.7, -13, -1.7, 3.4, 12, 3.4, cloth, { soft: 0.12 }); };
export const held = (q, m, rows, pal, size = 0.5) => q.sprite(m.clone().multiply(M(-0.02, 0.1, -0.1)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.12, -0.72, 0.1, "YXZ"))).multiply(M(-0.1, -0.13, 0, 0, size)), rows, pal, { thick: 1, soft: 0.28 });
