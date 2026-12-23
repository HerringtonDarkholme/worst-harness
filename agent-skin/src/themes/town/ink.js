// The words of the board and of the row of letters, as pictures without a ground: only sharp letters with their colour and their coverage. The stage lays them on its cards.
//   createInk({ renderer })   paper: sheets in window pixels. aim(rect): which part of the window, on whole pixels. take(): draws what lies there into `map`. swap(): the picture until now becomes `old`
//   createPlain({ paper })    the plainest cards there can be, for the stand-in, and when the stage fails: the words must be seen in any case
import * as THREE from "three";
import { createPaper } from "./sheets.js";

export function createInk({ renderer }) {
  const paper = createPaper(), eye = new THREE.OrthographicCamera(0, 1, 1, 0, -100, 100), make = () => { const t = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, stencilBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); t.texture.colorSpace = THREE.SRGBColorSpace; return t; }, tone = new THREE.Color(); let now = make(), last = make(), rect = [0, 0, 1, 1];
  return {
    paper, get map() { return now.texture; }, get old() { return last.texture; }, get rect() { return rect; }, swap() { [now, last] = [last, now]; },
    aim(r) { const k = Math.max(1, paper.ratio); rect = r.map((v) => Math.round(v * k) / k); return rect; },
    take() {
      const k = Math.max(1, paper.ratio), H = paper.size[1], [a, b, c, d] = rect, w = Math.max(1, Math.round((c - a) * k)), h = Math.max(1, Math.round((d - b) * k)); if (now.width !== w || now.height !== h) now.setSize(w, h); eye.left = a; eye.right = c; eye.top = H - b; eye.bottom = H - d; eye.updateProjectionMatrix();
      const was = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), auto = renderer.autoClear; renderer.getClearColor(tone); try { renderer.setClearColor(0x000000, 0); renderer.autoClear = true; renderer.setRenderTarget(now); renderer.render(paper.scene, eye); } finally { renderer.setRenderTarget(was); renderer.setClearColor(tone, alpha); renderer.autoClear = auto; }
    },
    dispose() { now.dispose(); last.dispose(); paper.dispose(); },
  };
}

/** A picture of words that the stage does not draw, laid over it. show(v, alpha): v is { rect, map }, null: nothing. */
export function createCover({ paper, order = 8 }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, toneMapped: false })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; paper.scene.add(m);
  return { mesh: m, show(v) { m.visible = !!v?.map; if (!m.visible) return; if (m.material.map !== v.map) { m.material.map = v.map; m.material.needsUpdate = true; } paper.lay(m, v.rect); }, dispose() { m.geometry.dispose(); m.material.dispose(); } };
}

const TINT = { answer: "#2a2f35", always: "#2a2f35", head: "#2f2b1f" };
export function createPlain({ paper, order = 4 }) {
  const parts = ["board", "row", "tasks"].map((name, i) => ({ name, ground: paper.sheet(order + i * 0.1), cards: [], mat: null }));
  const card = (p, i) => (p.cards[i] ??= (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), p.mat); m.frustumCulled = false; m.renderOrder = order + 0.5; paper.scene.add(m); return m; })());
  const put = (p, i, rect, all, map, high) => { const m = card(p, i), [a, b, c, d] = rect, u = (x) => (x - all[0]) / (all[2] - all[0]), v = (y) => 1 - (y - all[1]) / (all[3] - all[1]), uv = m.geometry.attributes.uv; m.material.map !== map && (m.material = m.own ??= p.mat.clone(), m.material.map = map, m.material.needsUpdate = true); uv.setXY(0, u(a), v(b)); uv.setXY(1, u(c), v(b)); uv.setXY(2, u(a), v(d)); uv.setXY(3, u(c), v(d)); uv.needsUpdate = true; m.visible = high > 0.01; paper.lay(m, [a, (b + d) / 2 - ((d - b) / 2) * high, c, (b + d) / 2 + ((d - b) / 2) * high]); };
  for (const p of parts) p.mat = new THREE.MeshBasicMaterial({ transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, toneMapped: false });
  return {
    show(view) {
      for (const p of parts) {
        const v = view?.[p.name]; let used = 0; if (!v) { p.ground.show(false); for (const m of p.cards) if (m) m.visible = false; continue; } const [a, b, c, d] = v.rect, n = v.count, tall = p.name !== "row", w = (c - a) / (tall ? 1 : n), h = (d - b) / (tall ? n : 1);
        p.ground.at(v.rect).draw(`${n} ${v.lit} ${JSON.stringify(v.bands ?? 0)}`, (g, W, H) => { g.fillStyle = "#0a0b0c"; g.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) { const band = v.bands?.find((x) => i >= x.from && i < x.to); g.fillStyle = band ? (band.lit ? "#4a3f1c" : band.chosen ? "#24462e" : TINT[band.kind]) : v.lit ? "#2c2e31" : "#1d1f21"; if (tall) g.fillRect(1, i * h + (band && i > band.from ? 0 : 1), W - 2, h - (band && i < band.to - 1 ? 0 : 1)); else g.fillRect(i * w + 0.7, 1, w - 1.4, H - 2); } }).alpha = view.shown; if (!v.map) continue;
        const busy = p.name === "row" && v.turns.some((t) => t < 1); /* on the board nothing turns */ if (!busy) put(p, used++, v.rect, v.rect, v.map, 1); else for (let i = 0; i < n; i++) { const t = v.turns[i] ?? 1, r = tall ? [a, b + i * h, c, b + (i + 1) * h] : [a + i * w, b, a + (i + 1) * w, d]; if (t >= 0.5) put(p, used++, r, v.rect, v.map, t >= 1 ? 1 : Math.sin((t - 0.5) * Math.PI)); else if (v.old) put(p, used++, r, v.rect, v.old, Math.cos(Math.max(0, t) * Math.PI)); }
        for (let i = used; i < p.cards.length; i++) if (p.cards[i]) p.cards[i].visible = false;
      }
    },
    dispose() { for (const p of parts) for (const m of p.cards) { m?.geometry.dispose(); m?.own?.dispose(); } for (const p of parts) p.mat.dispose(); },
  };
}
