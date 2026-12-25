// Compacting is a tunnel. Its mouth comes at us, the conversation folds into one line of light that runs ahead, and the far end does not
// come until the agent is done. Then we burst out into clean air.
import * as THREE from "three";

const HALF = 330, LEAST = 4, WORDS = 5.4; // half its length; the shortest cut scene; the longest time without words, all but the lengths in seconds
const smooth = (x) => { const t = THREE.MathUtils.clamp(x, 0, 1); return t * t * (3 - 2 * t); };

export function createTunnel({ out, casts, sound, calm }) {
  const { tunnel, rig } = out; tunnel.scale.z = HALF / 165; tunnel.position.z = -2000;
  const glare = out.flare([[1.8, 4.6, 0]], { color: [1, 0.9, 0.76], size: 24, gleam: 0.05 }), thread = new THREE.Mesh(new THREE.BoxGeometry(1, 0.022, 0.022), new THREE.MeshBasicMaterial({ color: 0, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); thread.frustumCulled = false; out.scene.add(thread); /* the folded conversation */ glare.position.z = 0; out.scene.add(glare);
  let phase = "none", age = 0, ahead = 0, z = 0, inside = 0, fold = 0, folding = false, away = 0, clear = 0, flare = 0, leaving = false; // z: the end that is coming, first the mouth and then the way out
  const unfold = () => { if (folding) { folding = false; casts.end("words"); } };
  return {
    get active() { return phase !== "none"; }, get inside() { return inside; }, get flare() { return flare; }, get rush() { return phase === "out" ? 1 : phase === "in" ? 0.55 : phase === "hold" ? 0.25 : 0; },
    start() { if (phase === "none") { phase = "in"; age = away = 0; z = -175; leaving = false; } else if (phase === "out") { phase = "hold"; leaving = false; } else leaving = false; },
    // The agent is done. The way out comes as soon as the scene has lasted long enough.
    end() { leaving = true; },
    abort() { unfold(); if (phase !== "none") { leaving = true; age = Math.max(age, LEAST); } },
    reset() { phase = "none"; tunnel.position.z = -2000; inside = fold = flare = clear = 0; folding = false; casts.end("words"); glare.power(0); },
    unfold,
    update(dt, { speed, waiting }) {
      clear = Math.max(0, clear - dt / 45); flare = Math.max(0, flare - dt * 0.95); if (phase !== "none") {
        age += dt; if (waiting) unfold();
        if (phase === "in") { z += Math.max(speed, 34) * 2.1 * dt; tunnel.position.z = z - HALF; if (!folding && !away && z > -26 && !waiting) { folding = true; away = 0.001; casts.start("words", "line"); sound("fold"); } if (z > 170) phase = "hold"; }
        if (phase === "hold") { tunnel.position.z = 170 - HALF; if (leaving && age > LEAST - 2.2) { phase = "out"; z = -330; sound("mouth"); } }
        if (phase === "out") { const t = 1 + z / 330; z += (95 + 90 * t) * dt; tunnel.position.z = z + HALF; glare.position.z = z - 3; glare.power((1 - smooth(-z / 330)) * 2.4 * calm + 0.06); flare = Math.max(flare, smooth(1 + z / 110) * 0.8 * calm); if (z > 2) { phase = "none"; tunnel.position.z = -2000; clear = 1; flare = calm; unfold(); glare.power(0); sound("burst"); } }
        if (folding && (away += dt) > WORDS) unfold();
      }
      const was = inside, now = tunnel.position.z + HALF > 0 && tunnel.position.z - HALF < 0 ? 1 : 0; inside += (now - inside) * (1 - Math.exp(-7 * dt)); if (inside < 0.002) inside = 0; fold = Math.max(0, Math.min(1, fold + (folding ? dt / 1.15 : -dt / 0.55)));
      ahead += ((folding && fold > 0.55 ? 1 : 0) - ahead) * (1 - Math.exp(-(folding ? 1.5 : 7) * dt)); const lit = smooth((fold - 0.4) / 0.25), far = 5 + 34 * ahead ** 2; thread.visible = lit > 0; thread.position.set(-0.35 * (1 - ahead) + 1.2 * ahead + out.bendAt(-far), 1.52 + 1.7 * ahead, -far); thread.scale.set(4.6 - 1.4 * ahead, 1 + ahead * 2.4, 1); thread.material.color.setRGB(1, 0.72, 0.4).multiplyScalar(lit * 7);
      out.inTunnel = phase !== "none"; rig.uClear.value = smooth(clear * 1.6); rig.uTunnel.value = inside; rig.uWet.value = 1 - inside; out.lamps.visible = out.beams.visible = inside < 0.5; return was;
    },
    // Folds the block of words: into a thin bright line first, which then dips to the road and runs off. Returns its brightness.
    words(mesh) { if (!fold) { mesh.visible = true; mesh.material.opacity = 1; return 1; } const a = smooth(fold / 0.62), b = smooth((fold - 0.6) / 0.4); mesh.scale.y *= Math.max(0.006, 1 - a); mesh.scale.x *= 1 - b * 0.96; mesh.position.y += -0.52 * a - 0.16 * b; mesh.position.z -= b * 3; mesh.position.x += b * 0.45; mesh.material.opacity = 1 - b * 0.9; mesh.visible = fold < 0.995; return 1 + a * 2.2; },
  };
}
