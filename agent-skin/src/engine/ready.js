// What a theme's first picture needs from the chip, made ready without stopping the page: the programs are translated side by side while nobody waits for them, and the
// pictures go over one at a time, with room for keys in between. Without this the first picture does all of it in one go, and nothing moves for half a second.
//   await ready(theme, late)      late(): nobody waits for it any more
// It needs to know what the theme draws. A theme allows that in one of two ways, or in both:
//   rehearse()     render() may run once without drawing: every pass is only noted. Afterwards rehearse() is called, and marks again what render() draws only once, or does nothing.
//   loaded         a promise: the pictures out of its files are there
//   dry()          it goes through what it draws elsewhere, such as in update(), once: that is only noted as well
// Only a preparation: what it does not find is made with the first picture, as ever.
import { BackSide, DoubleSide, FrontSide, MeshDepthMaterial, WebGLRenderTarget } from "three";
import { breath } from "./breath.js";
const LIMIT = 5000, FEW = 6, sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

/** The plain material that three casts shadows with. Nobody passes it to render(), so it is asked for here: one job for each kind of thing that casts one. */
const SHADOW = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide };
const shadows = (renderer, jobs) => {
  const out = [], seen = new Set(), made = {}; if (!renderer.shadowMap?.enabled) return out;
  for (const [list, camera, scene, then] of jobs) { let light = null; scene.traverseVisible((o) => { if (o.isLight && o.castShadow && !o.isPointLight && o.layers.test(camera.layers)) light = o; }); if (!light) continue;
    for (const [o, m] of list) { if (!o.isMesh || !o.castShadow || o.customDepthMaterial || Array.isArray(m) || m.alphaTest > 0 || m.alphaToCoverage || m.displacementMap || m.wireframe) continue; const side = m.shadowSide ?? SHADOW[m.side], g = o.geometry, key = [scene.uuid, side, o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.isBatchedMesh, Object.keys(g.attributes), Object.keys(g.morphAttributes ?? {})].join(); if (seen.has(key)) continue; seen.add(key);
      out.push([[[o, (made[side] ??= new MeshDepthMaterial({ side }))]], camera, scene, { ...then, target: light.shadow.map ?? (made.map ??= new WebGLRenderTarget(4, 4)), environment: null, background: null, fog: null }]); } }
  return out; // the materials are never let go: with the last one its program would go as well
};

export async function ready(theme, late = () => false) {
  const renderer = theme.parts?.renderer; if (!renderer || !(theme.rehearse || theme.dry)) return; const { info } = renderer, end = performance.now() + LIMIT, over = () => late() || performance.now() > end, maps = new Set();
  if (theme.loaded) { await Promise.race([Promise.resolve(theme.loaded).catch(() => {}), sleep(LIMIT)]); if (late()) return; theme.update(0); await breath(); }
  // Only what is seen now, with the light of its scene: all that is hidden as well would be hundreds of programs, most of them never used.
  const note = (scene, camera) => { const seen = []; if (scene.matrixWorldAutoUpdate !== false) scene.updateMatrixWorld?.(); scene.traverseVisible((o) => { if (o.material && o.layers.test(camera.layers)) seen.push(o); }); if (scene.isScene) pictures([{ material: { a: scene.background, b: scene.environment } }], maps); pictures(seen, maps); translate(seen, camera, scene); };
  const noted = (draw) => { const { render, compile } = renderer; renderer.render = note; renderer.compile = (things, camera, scene = things) => { const all = []; things.traverse((o) => { if (o.material) all.push(o); }); translate(all, camera, scene); }; try { draw(); } finally { renderer.render = render; renderer.compile = compile; } };
  // A program depends on where it draws to, and on the light, the fog and the surroundings of its scene. So all of that is written down, and the programs are begun a few at a time.
  let later = null; const some = (list) => ({ traverse: (f) => list.forEach(f), traverseVisible() {} }), translate = (list, camera, scene) => (later ? later.push([list.map((o) => [o, o.material]), camera, scene, state(camera, scene)]) : compile.call(renderer, some(list), camera, scene)), { compile } = renderer;
  const state = (camera, scene) => ({ target: renderer.getRenderTarget(), tone: renderer.toneMapping, space: renderer.outputColorSpace, sees: camera.layers.mask, environment: scene.environment, background: scene.background, fog: scene.fog }), set = (camera, scene, s) => { renderer.setRenderTarget(s.target); renderer.toneMapping = s.tone; renderer.outputColorSpace = s.space; camera.layers.mask = s.sees; if (scene.isScene) { scene.environment = s.environment; scene.background = s.background; scene.fog = s.fog; } };
  // Many at once keep every core busy for a moment, and the process that shows the pictures has to wait as well: a way into this world (engine/crossing) stood still for 60 ms and more.
  const there = new Set(info.programs), few = async () => { while (!over() && info.programs.filter((p) => !there.has(p) && !p.isReady()).length > FEW) await sleep(3); };
  const begin = async (jobs) => { for (const [list, camera, scene, then] of jobs) for (let i = 0; i < list.length; i += FEW) { await few(); await breath(); if (over()) return; const now = state(camera, scene); set(camera, scene, then); const part = list.slice(i, i + FEW), mine = part.map(([o]) => o.material); part.forEach(([o, m]) => { o.material = m; }); /* one sheet may be drawn several times, each time with another material */ try { compile.call(renderer, some(part.map(([o]) => o)), camera, scene); } finally { part.forEach(([o], k) => { o.material = mine[k]; }); set(camera, scene, now); } } };
  // The chip does what it was told one after the other, and a question has to wait for all of it. So the page asks only when nothing lies before the question.
  const gl = renderer.getContext(), through = async () => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (!over() && !gl.isContextLost() && gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) await sleep(8); gl.deleteSync(s); };
  await through(); renderer.capabilities?.getMaxAnisotropy?.(); // such a question, and three asks it with the first picture it sends
  if (theme.dry) { noted(() => theme.dry()); await breath(); } if (theme.rehearse) { const jobs = (later = []); try { noted(() => theme.render()); } finally { later = null; theme.rehearse(); } await begin(jobs); await begin(shadows(renderer, jobs)); await breath(); }
  await Promise.all([...maps].map(unpack)); await through(); // a picture that is sent while programs are being translated waits for them, and the page with it
  for (const t of maps) { if (over()) return; renderer.initTexture(t); await breath(); }
  // A theme may let go of a program while this waits, and one that is gone never answers.
  const each = async (f) => { for (const p of [...info.programs]) { while (!over() && info.programs.includes(p) && !p.isReady()) await sleep(8); if (over()) return; if (info.programs.includes(p)) await f(p); } };
  await through(); await each(() => {}); await through(); await each((p) => { p.getUniforms(); p.getAttributes(); return breath(); }); // what a program is asked once, when it is used first
}
