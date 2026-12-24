// What a theme's first picture needs from the chip, made ready without stopping the page: the programs are translated side by side while nobody waits for them, and the
// pictures go over one at a time, with room for keys in between. Without this the first picture does all of it in one go, and nothing moves for half a second.
//   await ready(theme, late)      late(): nobody waits for it any more
// It needs to know what the theme draws. A theme allows that in one of two ways, or in both:
//   rehearse()     render() may run once without drawing: every pass is only noted. Afterwards rehearse() is called, and marks again what render() draws only once, or does nothing.
//   loaded         a promise: the pictures out of its files are there
//   dry()          it goes through what it draws elsewhere, such as in update(), once: that is only noted as well
// Only a preparation: what it does not find is made with the first picture, as ever.
import { breath } from "./breath.js";
const LIMIT = 5000, sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Every picture that these things look at. */
const pictures = (things, into) => {
  const take = (v) => { if (Array.isArray(v)) v.forEach(take); else if (v?.isTexture && !v.isRenderTargetTexture && !v.isVideoTexture && !v.isFramebufferTexture && v.image && v.version > 0) into.add(v); };
  for (const o of things) for (const m of [o.material].flat()) if (m) { Object.values(m).forEach(take); for (const u of Object.values(m.uniforms ?? {})) take(u?.value); } return into;
};
/** A picture out of a file is unpacked when it goes to the chip, and the page waits for that. Unpacked before, beside the page, it is the same picture. From its file, not from the element: an element is unpacked on the page as well. */
const unpack = async (t) => {
  const img = t.image; if (!(globalThis.HTMLImageElement && img instanceof HTMLImageElement) || !globalThis.createImageBitmap || !img.naturalWidth) return;
  const map = await fetch(img.currentSrc || img.src).then((r) => r.blob()).then((b) => createImageBitmap(b, { imageOrientation: t.flipY ? "flipY" : "from-image", premultiplyAlpha: t.premultiplyAlpha ? "premultiply" : "none", colorSpaceConversion: "none" })).catch(() => null); if (map && t.image === img) t.image = map;
};

export async function ready(theme, late = () => false) {
  const renderer = theme.parts?.renderer; if (!renderer || !(theme.rehearse || theme.dry)) return; const { info } = renderer, end = performance.now() + LIMIT, over = () => late() || performance.now() > end, maps = new Set();
  if (theme.loaded) { await Promise.race([Promise.resolve(theme.loaded).catch(() => {}), sleep(LIMIT)]); if (late()) return; theme.update(0); await breath(); }
  // Only what is seen now, with the light of its scene: all that is hidden as well would be hundreds of programs, most of them never used.
  const note = (scene, camera) => { const seen = []; if (scene.matrixWorldAutoUpdate !== false) scene.updateMatrixWorld?.(); scene.traverseVisible((o) => { if (o.material && o.layers.test(camera.layers)) seen.push(o); }); if (scene.isScene) pictures([{ material: { a: scene.background, b: scene.environment } }], maps); pictures(seen, maps); renderer.compile({ traverse: (f) => seen.forEach(f), traverseVisible() {} }, camera, scene); };
  const noted = (draw) => { const real = renderer.render; renderer.render = note; try { draw(); } finally { renderer.render = real; } };
  if (theme.dry) { noted(() => theme.dry()); await breath(); } if (theme.rehearse) { try { noted(() => theme.render()); } finally { theme.rehearse(); } await breath(); }
  // The chip does what it was told one after the other, and a question has to wait for all of it. So the page asks only when nothing lies before the question.
  const gl = renderer.getContext(), through = async () => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (!over() && !gl.isContextLost() && gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) await sleep(8); gl.deleteSync(s); };
  await Promise.all([...maps].map(unpack));
  for (const t of maps) { if (over()) return; renderer.initTexture(t); await breath(); }
  // A theme may let go of a program while this waits, and one that is gone never answers.
  const each = async (f) => { for (const p of [...info.programs]) { while (!over() && info.programs.includes(p) && !p.isReady()) await sleep(8); if (over()) return; if (info.programs.includes(p)) await f(p); } };
  await through(); await each(() => {}); await through(); await each((p) => { p.getUniforms(); p.getAttributes(); return breath(); }); // what a program is asked once, when it is used first
}
