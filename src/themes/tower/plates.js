// Small brass plates with one word each, so that nobody has to guess what a thing on the desk is for. They are as large on the screen as the word needs, whatever the window. They lie over the light of the seals, so that they can always be read.
//   const plates = createPlates({ scene, camera, boxes })     plates.update(height, words, over)   words: { [thing]: text }, what the plate says now; over: the thing the pointer is on
import * as THREE from "three";
import { fontVersion } from "../../engine/fonts.js";
const W = 384, H = 96, FACE = "'Alegreya', 'Iowan Old Style', Georgia, serif";
// thing: [across, down], from the middle of the thing's lower edge on the screen, in heights of a plate. side: -1 ends at that place, 1 begins there, 0 stands over it. from: the middle of the thing instead of its lower edge
const SPOTS = { btn_compact: { side: -1, x: 0.75, y: 0.1 }, btn_rewind: {}, btn_diff: {}, btn_plan: {}, btn_tasks: {}, btn_usage: {}, btn_log: {}, btn_stop: { y: 0.25 }, hourglass: { y: 0.25 }, ring_mode: { y: 0.3 }, staff: { of: "gem", y: 1.2 }, effort: { y: -1.9 }, large: { y: -0.3 }, small: { y: -1.35 }, lamp: { y: 0.35 } };
export function createPlates({ scene, camera, boxes }) {
  const all = Object.keys(SPOTS).map((name) => {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material); mesh.renderOrder = 46; mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh); return { name, g: c.getContext("2d"), map, mesh, key: "", wide: 1, lit: 0 };
  });
  const cut = (p, text, snug) => { // snug: in a small window a plate is no wider than its word and has no pins, else neighbours touch
    // a plate of worn brass, two pins, the word cut in and rubbed with black
    const key = `${text}|${fontVersion()}|${snug}`; if (p.key === key) return; p.key = key; const { g } = p; g.clearRect(0, 0, W, H); g.font = `800 62px ${FACE}`; const w = Math.min(W - 4, g.measureText(text).width + (snug ? 24 : 62)), x = (W - w) / 2; p.wide = w / H; const b = g.createLinearGradient(0, 6, 0, H - 6); b.addColorStop(0, "#f0c987"); b.addColorStop(0.16, "#d3a45c"); b.addColorStop(0.75, "#b98743"); b.addColorStop(1, "#7c5423");
    g.fillStyle = "rgba(8,4,1,.6)"; g.beginPath(); g.roundRect(x, 10, w, H - 12, 10); g.fill(); g.fillStyle = b; g.beginPath(); g.roundRect(x + 2, 6, w - 4, H - 16, 9); g.fill(); g.save(); g.clip(); g.globalAlpha = 0.10; for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? "#fff0cc" : "#4a2a08"; g.fillRect((i * 97) % W, 8 + ((i * 53) % (H - 18)), 20 + ((i * 31) % 90), 1.5); } g.restore();
    for (const q of snug ? [] : [x + 15, x + w - 15]) { g.fillStyle = "#6b4516"; g.beginPath(); g.arc(q, H / 2 - 2, 5, 0, 7); g.fill(); g.fillStyle = "#ffe5ae"; g.beginPath(); g.arc(q - 1.5, H / 2 - 4, 1.8, 0, 7); g.fill(); }
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "rgba(255,240,205,.65)"; g.fillText(text, W / 2, 66.5, w - (snug ? 12 : 46)); g.fillStyle = "#160a02"; g.fillText(text, W / 2, 64.5, w - (snug ? 12 : 46)); p.map.needsUpdate = true;
  };
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3();
  /** The middle of the edge of a thing that is lowest on the screen: the eight corners do not move, only the view does. */ const edge = (name) => { const b = boxes.get(name); let y = Infinity; for (let i = 0; i < 8; i++) { P.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(camera); y = Math.min(y, P.y); } b.getCenter(Q); P.copy(Q).project(camera); P.y = y; return P.unproject(camera); };
  return {
    update(dt, height, words, over) {
      up.set(0, 1, 0).applyQuaternion(camera.quaternion); right.set(1, 0, 0).applyQuaternion(camera.quaternion); const px = Math.max(17, Math.min(28, height * 0.0215)), unit = (2 * Math.tan((camera.fov * Math.PI) / 360)) / height;
      for (const p of all) { const text = words[p.name], s = SPOTS[p.name]; p.mesh.visible = !!text; if (!text) continue; cut(p, text, height < 760); const at = edge(s.of ?? p.name), far = Q.copy(at).applyMatrix4(camera.matrixWorldInverse).z * -unit * px, side = s.side ?? 0; // far: how large one height of a plate is at that distance
        p.mesh.position.copy(at).addScaledVector(up, -far * (s.y ?? 0)).addScaledVector(right, far * ((s.x ?? 0) + (side * p.wide) / 2)); { P.copy(p.mesh.position).project(camera); const most = 0.992 - (p.wide * px) / (height * camera.aspect); if (Math.abs(P.x) > most && Math.abs(P.x) < 1.2) p.mesh.position.copy(P.setX(Math.sign(P.x) * most).unproject(camera)); } /* never cut off by the edge of the window */ p.mesh.quaternion.copy(camera.quaternion); p.mesh.scale.set(far * (W / H), far, 1); p.lit += ((over === p.name || over === s.of ? 1 : 0) - p.lit) * (1 - Math.exp(-12 * dt)); p.mesh.material.color.setScalar(0.62 + 0.34 * p.lit); }
    },
    dispose() { for (const p of all) { p.map.dispose(); p.mesh.geometry.dispose(); p.mesh.material.dispose(); p.mesh.removeFromParent(); } },
  };
}
