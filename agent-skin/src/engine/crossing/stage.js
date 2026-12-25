// One crossing on one canvas, wherever that canvas lives: in a worker (worker.js) or on a page for tuning.
//   const stage = await createStage(canvas, { name, picture, seed, colors, size })    picture: an ImageBitmap of the old world. fine: for films, smoother edges in the glass of Falling Blocks, at up to four times the cost
//   stage.step(dt)                 one picture. Returns false when nothing of the crossing is left to see
//   await stage.arrive(picture)    the new world is ready, and plays, behind the canvas. This is how it looks at this moment, for effects that need it (`wants`)
//   await stage.look(picture)      and this is how it looks now
//   stage.dispose()
//   const ready = await prepareStage({ name, seed, turn, colors, title, size })   everything of it that can be made before the old picture is there: device, programs, buffers. Costs nothing while it waits
//   const stage = await ready.open(canvas, picture)                                 and the first picture can follow at once
// The new world itself is never drawn here: a way leaves its picture clear where it is to be seen, so that one looks at the world behind the canvas, which is alive. What a way needs of it
// besides says `wants`: "nothing"; "light", a small picture of it, for its colours; "live", its picture again and again, for glass and paper through which or on which it is seen.
// The clock: `a` goes from 0 to 1 while the element takes the old picture, then it holds for as long as it must, and `r` goes from 0 to 1 while the new world comes.
import { createHand } from "./gpu.js";
import { VARIANTS } from "./variants.js";

export const createStage = async (canvas, { picture, ...what }) => (await prepareStage(what)).open(canvas, picture);

export async function prepareStage({ name, title, seed = 1, turn = seed, colors = null, size, usual, fine = false }) {
  const marks = [performance.now()], mark = () => marks.push(performance.now()), adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" }); if (!adapter) throw new Error("no adapter");
  const { limits } = adapter, device = await adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: Math.min(limits.maxStorageBufferBindingSize, 2 ** 28), maxBufferSize: Math.min(limits.maxBufferSize, 2 ** 28) } });
  mark(); let failed = null, over = false; device.lost.then((e) => { if (!over) failed = new Error(`device lost: ${e.message}`); }); device.onuncapturederror = (e) => { failed ??= new Error(e.error.message); };
  const hand = createHand(device), end = () => { over = true; hand.dispose(); device.destroy(); };
  try {
    const format = navigator.gpu.getPreferredCanvasFormat(), u = new Float32Array(64), uniform = hand.uniform(64), empty = hand.texture(1, 1, "rgba8unorm-srgb"); let n = seed * 7919 + 13; const rand = () => { n = (Math.imul(n | 0, 1664525) + 1013904223) | 0; return (n >>> 0) / 4294967296; }; rand(); rand();
    const make = VARIANTS[name] ?? VARIANTS.motes, [act] = await Promise.all([make({ hand, device, format, size, aspect: size[0] / size[1], uniform, rand, seed, colors, title, turn, usual, fine }), hand.shrink(empty)]), { cover = 0.9 } = act; mark(); if (failed) throw failed;
    return { dispose: end, get failed() { return failed; }, async open(canvas, picture) { try {
      marks.push(performance.now()); [canvas.width, canvas.height] = size; const context = canvas.getContext("webgpu"); context.configure({ device, format, alphaMode: "premultiplied" }); const old = await hand.picture(picture); act.pictures(old, empty, empty); mark();
      const s = { t: 0, dt: 0, a: 0, r: 0, since: -1, still: false, cover }; let next = false, seen = null; if (failed) throw failed;
      return {
        cover, wants: act.wants ?? "live", device, begun: marks.slice(1).map((x, i) => Math.round(x - marks[i])), get failed() { return failed; }, get state() { return s; },
        step(dt) {
          if (failed) throw failed; const { reveal = 0.85 } = act; s.dt = dt; s.t += dt; s.a = Math.min(1, s.t / cover); if (next && s.a >= (act.early ?? 1)) { s.since = s.since < 0 ? 0 : s.since + dt; s.r = Math.min(1, s.since / reveal); } s.still = s.a >= 1; // or what the way says itself
          u.set([size[0], size[1], size[0] / size[1], s.t, s.a, s.r, dt, seed]); act.clock(s, u.subarray(8)); device.queue.writeBuffer(uniform, 0, u); const enc = device.createCommandEncoder(); act.frame(enc, context.getCurrentTexture().createView(), s); device.queue.submit([enc.finish()]); return s.since < reveal;
        },
        async arrive(bitmap) { if (bitmap && seen?.width === bitmap.width && seen.height === bitmap.height) await hand.again(seen, bitmap); else if (bitmap) { seen = await hand.picture(bitmap); act.pictures(old, seen); } next = true; }, async look(bitmap) { if (!seen || bitmap.width !== seen.width || bitmap.height !== seen.height) return bitmap.close(); await hand.again(seen, bitmap); }, dispose: end,
      };
    } catch (error) { end(); throw failed ?? error; } } };
  } catch (error) { end(); throw failed ?? error; }
}
