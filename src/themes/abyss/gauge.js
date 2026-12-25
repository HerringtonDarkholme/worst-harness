// The depth meter, which is also the gauge for the context window: the seabed is a full window. It lies on the big dial of the bridge and
// covers the face that was modelled there. The needle is the bridge's own; it shows how deep the boat really is.
import * as THREE from "three";
import { fit } from "./faces.js";
import { FLOOR, WARN } from "./depth.js";

/** The water at a depth 0..1, from the top: { name, to, color }. */
export const ZONES = [{ name: "sunlit water", to: 0.25, color: "#8fe3f2" }, { name: "twilight", to: 0.5, color: "#3f9bd8" }, { name: "midnight water", to: WARN, color: "#3a4fae" }, { name: "near the seabed", to: 1, color: "#ff5a45" }];
export const zoneAt = (v) => ZONES.find((z) => v <= z.to) ?? ZONES.at(-1), metres = (v) => Math.round((v * FLOOR) / 20) * 20, count = (n) => Math.round(n).toLocaleString("en-US");
/** Where the needle stands, in radians, for a depth 0..1. */
export const sweep = (v) => ((135 - 270 * Math.min(1, Math.max(0, v))) * Math.PI) / 180;

const N = 512, C = N / 2, on = (v) => -Math.PI / 2 - sweep(v); // the same place as an angle on the canvas
export function createGauge({ needle, radius = 0.0428 }) {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = N; const g = canvas.getContext("2d"), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; let drawn = null;
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, color: 0 })); mesh.quaternion.copy(needle.quaternion); mesh.position.copy(needle.position).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(needle.quaternion), 0.0021);
  const draw = (s) => {
    g.fillStyle = "#04090c"; g.fillRect(0, 0, N, N); g.lineCap = "butt"; let from = 0;
    for (const z of ZONES) { g.strokeStyle = z.color; g.lineWidth = z.to === 1 ? 26 : 18; g.beginPath(); g.arc(C, C, 226, on(from) + (from ? 0.016 : 0), on(z.to)); g.stroke(); from = z.to; }
    g.strokeStyle = "#dcefee"; for (let i = 0; i <= 40; i++) { const a = on(i / 40), big = i % 10 === 0, half = i % 5 === 0; g.lineWidth = big ? 9 : half ? 6 : 3; g.globalAlpha = big ? 1 : half ? 0.85 : 0.5; g.beginPath(); g.moveTo(C + Math.cos(a) * 208, C + Math.sin(a) * 208); g.lineTo(C + Math.cos(a) * (big ? 166 : half ? 178 : 190), C + Math.sin(a) * (big ? 166 : half ? 178 : 190)); g.stroke(); } g.globalAlpha = 1;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#dcefee"; for (let i = 0; i <= 4; i++) { const a = on(i / 4), r = i % 4 ? 132 : 138; fit(g, i, 600, 56); g.fillText(String(i), C + Math.cos(a) * r, C + Math.sin(a) * r + 3); }
    fit(g, s, 600, 64, 206, 44); g.fillStyle = "#f2fbfa"; g.fillText(s, C, 416); fit(g, "km", 500, 36); g.fillStyle = "#8fa9aa"; g.fillText("km", C, 186); map.needsUpdate = true;
  };
  return {
    mesh, /** at: 0..1, or null before the first reading, when there is no number to show. */
    update(at, power) { const s = at === null ? "-- m" : `${count(metres(at))} m`; if (s !== drawn) draw((drawn = s)); mesh.material.color.setScalar(0.82 * power); },
    dispose() { map.dispose(); },
  };
}
/** The meaning of the gauge in one line that fits on the glass, for somebody who has never seen it. The label under it says how much is left. */
const short = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : `${Math.round(n / 1000)}k`);
export const tell = (at, s) => (at === null || !s.known.health ? "Depth shows how full the context is. No reading yet" : `${count(metres(at))} m, ${zoneAt(at).name}. Context used: ${s.tokens && s.window ? `${short(s.tokens)} of ${short(s.window)} tokens` : `${Math.round((1 - s.health) * 100)}%`}`);
