// One crossing on one canvas, wherever that canvas lives: in a worker (worker.js) or on a page for tuning.
//   const stage = await createStage(canvas, { name, picture, seed, colors, size })    picture: an ImageBitmap of the old world. fine: for films, smoother edges in the glass of Falling Blocks, at up to four times the cost
//   stage.step(dt)                 one picture. Returns false when nothing of the crossing is left to see
//   await stage.arrive(picture)    the new world is ready behind the canvas. This is how it looks at this moment
//   stage.dispose()
// The clock: `a` goes from 0 to 1 while the element takes the old picture, then it holds for as long as it must, and `r` goes from 0 to 1 while the new world comes.
import { createHand } from "./gpu.js";
import { VARIANTS } from "./variants.js";

export async function createStage(canvas, { name, title, picture, seed = 1, turn = seed, colors = null, size, fine = false }) {
  const marks = [performance.now()], mark = () => marks.push(performance.now()), adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" }); if (!adapter) throw new Error("no adapter");
  const { limits } = adapter, device = await adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: Math.min(limits.maxStorageBufferBindingSize, 2 ** 28), maxBufferSize: Math.min(limits.maxBufferSize, 2 ** 28) } });
  mark(); let failed = null, over = false; device.lost.then((e) => { if (!over) failed = new Error(`device lost: ${e.message}`); }); device.onuncapturederror = (e) => { failed ??= new Error(e.error.message); };
  const hand = createHand(device), end = () => { over = true; hand.dispose(); device.destroy(); };
  try {
    [canvas.width, canvas.height] = size; const context = canvas.getContext("webgpu"), format = navigator.gpu.getPreferredCanvasFormat(); context.configure({ device, format, alphaMode: "premultiplied" });
    const u = new Float32Array(64), uniform = hand.uniform(64), old = await hand.picture(picture), empty = hand.texture(1, 1, "rgba8unorm-srgb"); let n = seed * 7919 + 13; const rand = () => { n = (Math.imul(n | 0, 1664525) + 1013904223) | 0; return (n >>> 0) / 4294967296; }; rand(); rand();
    mark(); const make = VARIANTS[name] ?? VARIANTS.motes, act = await make({ hand, device, format, size, aspect: size[0] / size[1], old, uniform, rand, seed, colors, title, turn, fine }), { cover = 0.9, reveal = 0.85 } = act; act.pictures(old, empty); mark();
    const s = { t: 0, dt: 0, a: 0, r: 0, since: -1, cover, reveal }; let next = null; if (failed) throw failed;
    return {
      cover, reveal, device, begun: marks.slice(1).map((x, i) => Math.round(x - marks[i])), get failed() { return failed; }, get state() { return s; },
      step(dt) {
        if (failed) throw failed; s.dt = dt; s.t += dt; s.a = Math.min(1, s.t / cover); if (next && s.a >= (act.early ?? 1)) { s.since = s.since < 0 ? 0 : s.since + dt; s.r = Math.min(1, s.since / reveal); }
        u.set([size[0], size[1], size[0] / size[1], s.t, s.a, s.r, dt, seed]); act.clock(s, u.subarray(8)); device.queue.writeBuffer(uniform, 0, u); const enc = device.createCommandEncoder(); act.frame(enc, context.getCurrentTexture().createView(), s); device.queue.submit([enc.finish()]); return s.since < reveal;
      },
      async arrive(bitmap) { const t = await hand.picture(bitmap); act.pictures(old, t); next = t; }, dispose: end,
    };
  } catch (error) { end(); throw failed ?? error; }
}
