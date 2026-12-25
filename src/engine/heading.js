// Over the conversation of a subagent: whose it is, what it does, and the way back. A line above the words, in its colour.
//   const heading = createHeading();   scene.add(heading.mesh);   heading.set({ name, doing, state, color, news }) or set(null)   heading.pick(ray) -> "back" or null
import * as THREE from "three";
import { fitted } from "./fit.js";
import { fontVersion, LABEL } from "./fonts.js";

const W = 2400, H = 150;
const CAR = { back: "#ffae66", over: "#ffe2c4", name: "#fbf4ea", soft: "#cfc5b6", rest: "#d8cfc1", ground: "3,3,5", face: LABEL, color: 1.3 };
export function createHeading(look = {}) {
  const L = { ...CAR, ...look };
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; const g = canvas.getContext("2d"), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, color: new THREE.Color(L.color, L.color, L.color) })); mesh.renderOrder = 8; mesh.visible = false; let key = "", end = 0;
  return {
    mesh, shape: W / H, get on() { return mesh.visible; },
    set(v, over = false) {
      mesh.visible = !!v; if (!v) return void (key = ""); const now = JSON.stringify([v, over, fontVersion()]); if (now === key) return; key = now; g.clearRect(0, 0, W, H); const l = g.createLinearGradient(0, 0, W, 0); l.addColorStop(0, `rgba(${L.ground},.86)`); l.addColorStop(0.7, `rgba(${L.ground},.8)`); l.addColorStop(1, `rgba(${L.ground},0)`); g.fillStyle = l; g.beginPath(); g.roundRect(0, 6, W, H - 12, 22); g.fill();
      g.textBaseline = "middle"; const y = H / 2 + 3, put = (t, x, size, color, weight = 600) => { g.font = `${weight} ${size}px ${L.face}`; g.fillStyle = color; g.fillText(t, x, y); return x + g.measureText(t).width; };
      g.strokeStyle = over ? L.over : L.back; g.lineWidth = 9; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(58, y - 24); g.lineTo(34, y); g.lineTo(58, y + 24); g.stroke(); let x = put(`Back to the main conversation${v.news ? ` (${v.news} new)` : ""}`, 82, 58, over ? L.over : L.back); if (over) g.fillRect(82, y + 36, x - 82, 5); x = put("Esc", x + 26, 46, L.soft, 500); end = (x + 40) / W;
      x += 80; g.fillStyle = v.color; g.beginPath(); g.roundRect(x, y - 32, 15, 64, 6); g.fill(); x = put(v.name, x + 34, 66, L.name); const rest = [v.state, v.doing].filter(Boolean).join(", "); g.font = `500 54px ${L.face}`; put(fitted(g, rest, W - x - 190), x + 34, 54, L.rest, 500); map.needsUpdate = true;
    },
    pick(ray) { const uv = mesh.visible && ray.intersectObject(mesh, false)[0]?.uv; return uv && uv.x < end ? "back" : null; }, dispose() { map.dispose(); },
  };
}
