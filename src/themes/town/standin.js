// Stands in for the picture of the town until stage.js is there: the still, with plain cards for the words, a lamp, and a coloured block for each subagent. What shows a value is not drawn here, so spare.js does it. For tests only. The interface is in view.js.
import * as THREE from "three";
import picture from "./standin.jpg";
import { createPlain } from "./ink.js";
import { seats } from "./seats.js";
import { COLORS } from "./signs.js";
import { createPaper } from "./sheets.js";

export function createStage({ renderer }) {
  const paper = createPaper(), plain = createPlain({ paper, order: 20 }), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), map = new THREE.Texture(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map, toneMapped: false, depthTest: false })); scene.add(quad); map.colorSpace = THREE.SRGBColorSpace;
  const ready = new Promise((yes, no) => { const i = new Image(); i.onload = () => { map.image = i; map.needsUpdate = true; yes(); }; i.onerror = no; i.src = picture; }), v = { red: false, state: "idle" }, guests = new Map(), log = [];
  let L = seats(1600, 900), W = 1600, H = 900, view = null, took = -1; const s = Object.fromEntries(["line"].map((n, i) => [n, paper.sheet(i)])), disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const draw = () => {
    const y0 = L.at(0, 0.64)[1]; s.line.at([0, y0, W, L.at(0, 0.876)[1]]).draw(`${v.state}|${v.red}|${[...guests.values()].map((g) => g.color)}|${took}`.replace(/\|\d+$/, ""), (g) => { const u = L.unit; for (const [i, t] of [...guests.values()].slice(0, 6).entries()) { const b = L.guests[i]?.box; if (b) { g.fillStyle = COLORS[t.color]; g.fillRect(b[0], b[3] - y0 - 34 * u, 90 * u, 24 * u); } } const [x, y] = L.at(0.9266, 0.704); disc(g, x, y - y0, 8 * u, v.red ? "#ff4a38" : v.state === "retry" ? "#f29a2e" : v.state === "lost" ? "#555" : "#58d98a"); });
  };
  return {
    ready, log, scene, pick: () => null,
    props: {},
    tell(e) { log.push(e); if (log.length > 500) log.shift(); if (e.type === "agent") v.state = e.state; if (e.type === "signal") v.red = e.red; if (e.type === "guest") guests.set(e.id, e); if (e.type === "guest.end") guests.delete(e.id); if (e.type === "clear") guests.clear(); },
    resize(w, h) { W = w; H = h; paper.resize(w, h, renderer.getPixelRatio()); const M = seats(w, h), [x0, y0] = M.at(0, 0), [x1, y1] = M.at(1, 1); quad.scale.set((x1 - x0) / w, (y1 - y0) / h, 1); quad.position.set((x0 + x1) / w - 1, 1 - (y0 + y1) / h, 0); scene.background = new THREE.Color("#5d6a3a"); /* plain beside the still: a mirrored picture would show words backwards */ for (const x of Object.values(s)) x.stale(); },
    update(dt, now) { view = now; L = seats(W, H, guests.size); draw(); plain.show(view); took = view.frame; },
    render() { renderer.render(scene, camera); renderer.clearDepth(); renderer.render(paper.scene, paper.camera); if (view) view.drawn = took; }, dispose() { map.dispose(); quad.geometry.dispose(); quad.material.dispose(); plain.dispose(); paper.dispose(); },
  };
}
