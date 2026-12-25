// A .woff font as a plain .ttf for programs that read nothing else (Blender): node art/ttf.mjs in.woff out.ttf
import { readFileSync, writeFileSync } from "node:fs"; import { inflateSync } from "node:zlib";
const [from, to] = process.argv.slice(2), b = readFileSync(from); if (b.toString("latin1", 0, 4) !== "wOFF") throw new Error("not a .woff file");
const n = b.readUInt16BE(12), tables = Array.from({ length: n }, (_, i) => { const o = 44 + i * 20, at = b.readUInt32BE(o + 4), packed = b.readUInt32BE(o + 8), size = b.readUInt32BE(o + 12), d = b.subarray(at, at + packed); return { tag: b.subarray(o, o + 4), sum: b.readUInt32BE(o + 16), data: packed < size ? inflateSync(d) : d }; });
const p = 2 ** Math.floor(Math.log2(n)), head = Buffer.alloc(12 + 16 * n); b.copy(head, 0, 4, 8); head.writeUInt16BE(n, 4); head.writeUInt16BE(p * 16, 6); head.writeUInt16BE(Math.log2(p), 8); head.writeUInt16BE((n - p) * 16, 10);
let at = head.length; const body = tables.map((t, i) => { const o = 12 + i * 16; t.tag.copy(head, o); head.writeUInt32BE(t.sum, o + 4); head.writeUInt32BE(at, o + 8); head.writeUInt32BE(t.data.length, o + 12); const d = Buffer.concat([t.data, Buffer.alloc((4 - (t.data.length % 4)) % 4)]); at += d.length; return d; });
writeFileSync(to, Buffer.concat([head, ...body]));
