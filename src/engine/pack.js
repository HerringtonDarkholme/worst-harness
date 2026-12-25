// Models smaller on their way, and the same when they are there. A file of a model (.glb) keeps every number as it is or, where it was finer than anybody can see,
// to the nearest step of `fine`; what is written down is only the step from one number to the next, and then gzip. The page makes a plain .glb of it again.
//   pack(glb, { index })      build.mjs, before gzip. glb: bytes without compression inside (see engine/models.mjs)
//   unpack(bytes)             files.js, after gzip: the .glb again. What was not packed goes through as it is
import { breath } from "./breath.js";
const MARK = 0x334b4150, GLB = 0x46546c67, ARRAY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
export const WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

/** json, bin of a .glb */
export const open = (b) => { const v = new DataView(b.buffer, b.byteOffset, b.byteLength); if (v.getUint32(0, true) !== GLB) throw new Error("not a .glb"); const n = v.getUint32(12, true); return { json: JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n))), bin: 28 + n <= b.length ? b.subarray(28 + n, 28 + n + v.getUint32(20 + n, true)) : new Uint8Array(0) }; };
export const close = (json, bin) => { const t = new TextEncoder().encode(JSON.stringify(json)), n = (t.length + 3) & ~3, m = (bin.length + 3) & ~3, out = new Uint8Array(28 + n + m), v = new DataView(out.buffer); [GLB, 2, out.length, n, 0x4e4f534a].forEach((x, i) => v.setUint32(i * 4, x, true)); out.fill(32, 20 + t.length, 20 + n); out.set(t, 20); v.setUint32(20 + n, m, true); v.setUint32(24 + n, 0x4e4942, true); out.set(bin, 28 + n); return out; };

/** list: [{ data: typed array, wide, list, fine }]; list: the numbers of a list of triangles; fine: real numbers are rounded to this unless they are coarser already. Returns [what is needed to read them, bytes] */
export function write(streams) {
  const heads = [], parts = [], had = new Map();
  for (const { data, wide, list = false, fine = 2 ** -20 } of streams) {
    const type = Object.keys(ARRAY).find((k) => data instanceof ARRAY[k]), n = data.length, real = +type === 5126, ints = new Float64Array(n); let step = 1;
    if (real) { let k = 0; while (2 ** -k > fine && !data.every((x) => Number.isInteger(x * 2 ** k))) k++; step = 2 ** -k; }
    for (let i = 0; i < n; i++) ints[i] = Math.round(data[i] / step);
    // the step from the one before, or in a list from the highest number so far: points stand in the order in which they are used
    const z = new Uint32Array(n); let top = 0; for (let i = 0; i < n; i++) { let d; if (list) { d = top - ints[i]; if (ints[i] >= top) top = ints[i] + 1; } else d = ints[i] - (i >= wide ? ints[i - wide] : 0); z[i] = d < 0 ? -2 * d - 1 : 2 * d; }
    const most = z.reduce((a, x) => Math.max(a, x), 0), deep = most < 256 ? 1 : most < 65536 ? 2 : most < 2 ** 24 ? 3 : 4, out = new Uint8Array(n * deep), rows = n / wide; for (let i = 0; i < n; i++) for (let k = 0; k < deep; k++) out[(k * wide + (i % wide)) * rows + Math.floor(i / wide)] = (z[i] >>> (8 * k)) & 255;
    const key = `${n} ${wide} ${type} ${list} ${step} ${Array.prototype.reduce.call(out, (h, x) => (Math.imul(h, 31) + x) | 0, 7)}`; let from = had.get(key); if (from !== undefined && !parts[from].every((x, i) => x === out[i])) from = undefined; if (from === undefined) { from = parts.push(out) - 1; had.set(key, from); } // four wheels are one wheel
    heads.push({ n, w: wide, t: +type, d: deep, p: from, ...(list && { l: 1 }), ...(real && { s: step }) });
  }
  const at = []; let all = 0; for (const p of parts) { at.push(all); all += p.length; } const bytes = new Uint8Array(all); parts.forEach((p, i) => bytes.set(p, at[i])); for (const h of heads) h.p = at[h.p]; return [heads, bytes];
}
const column = ({ n, w, d, p, l, s = 1 }, bytes, out, c) => {
  const rows = n / w; let top = 0; { let was = 0; const a = p + c * rows, b = d > 1 ? a + w * rows : -1, e = d > 2 ? b + w * rows : -1, f = d > 3 ? e + w * rows : -1; for (let r = 0, i = c; r < rows; r++, i += w) { let z = bytes[a + r]; if (b >= 0) z |= bytes[b + r] << 8; if (e >= 0) z |= bytes[e + r] << 16; if (f >= 0) z = (z | (bytes[f + r] << 24)) >>> 0; const v = z & 1 ? -(z >>> 1) - 1 : z >>> 1; if (l) { was = top - v; if (was >= top) top = was + 1; } else was += v; out[i] = was * s; } }
};
export function read(head, bytes) { const out = new ARRAY[head.t](head.n); for (let c = 0; c < head.w; c++) column(head, bytes, out, c); return out; }
/** The same, with room for keys in between */ const readSlowly = async (head, bytes) => { const out = new ARRAY[head.t](head.n); for (let c = 0; c < head.w; c++) { await breath(); column(head, bytes, out, c); } return out; };
/** json: its accessors have { stream }, its bufferViews are only those that are kept as they are (pictures), rest: their bytes */
export const seal = (json, streams, rest) => { const [heads, bytes] = write(streams), t = new TextEncoder().encode(JSON.stringify({ json, heads, rest: rest.length })), out = new Uint8Array(8 + t.length + rest.length + bytes.length); new DataView(out.buffer).setUint32(0, MARK, true); new DataView(out.buffer).setUint32(4, t.length, true); out.set(t, 8); out.set(rest, 8 + t.length); out.set(bytes, 8 + t.length + rest.length); return out; };
export async function unpack(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength); if (b.length < 8 || v.getUint32(0, true) !== MARK) return b; const n = v.getUint32(4, true), { json, heads, rest } = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))), bytes = b.subarray(8 + n + rest), parts = [b.subarray(8 + n, 8 + n + rest)]; let at = (rest + 3) & ~3;
  for (const a of json.accessors) { if (a.stream === undefined) continue; const x = heads[a.stream].n > 1e4 ? await readSlowly(heads[a.stream], bytes) : read(heads[a.stream], bytes), wide = WIDE[a.type] * x.BYTES_PER_ELEMENT, even = (wide + 3) & ~3; let u = new Uint8Array(x.buffer); if (even !== wide && !heads[a.stream].l) { const q = new Uint8Array(a.count * even); for (let i = 0; i < a.count; i++) q.set(u.subarray(i * wide, (i + 1) * wide), i * even); u = q; } const listed = heads[a.stream].l; a.bufferView = json.bufferViews.push({ buffer: 0, byteOffset: at, byteLength: u.length, ...(listed ? { target: 34963 } : { target: 34962, byteStride: even }) }) - 1; delete a.stream; parts.push([at, u]); at += (u.length + 3) & ~3; }
  await breath(); const bin = new Uint8Array(at); bin.set(parts[0]); for (const [i, u] of parts.slice(1)) bin.set(u, i); json.buffers = [{ byteLength: at }]; const whole = close(json, bin); await breath(); return whole;
}
