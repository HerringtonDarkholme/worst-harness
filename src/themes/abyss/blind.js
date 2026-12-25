// The place outside is drawn into a picture of its own, and most of that picture is never seen: the walls stand in front of it. This spares it.
//   const blind = createBlind(renderer, { solid: [walls], scene: outside, away: 3 })
//   blind.again()                          what was drawn last does not count, such as after a rehearsal (engine/ready.js)
//   blind.update(camera, picture, on)      just before `outside` is drawn with this camera into that picture; on: false draws everything
// The walls are drawn once more, tiny (one point for 8 x 8), and what is open is made `away` points wider: for glass that bends what is seen, or blurs it. Everywhere else a
// sheet lies right in front of the lens and writes nothing but its depth, so the depth test drops all that lies behind it before its shader runs.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const SMALL = 8, FULL = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,-1.,1.); }";
export function createBlind(renderer, { solid, scene, away = 3 }) {
  const flat = { type: THREE.UnsignedByteType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, seen = new THREE.WebGLRenderTarget(4, 4, { ...flat, samples: 4, resolveDepthBuffer: false }), wide = new THREE.WebGLRenderTarget(4, 4, { ...flat, depthBuffer: false });
  const walls = new THREE.Scene(), wall = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), copies = []; walls.matrixWorldAutoUpdate = false;
  for (const root of solid) { root.updateWorldMatrix(true, true); root.traverse((o) => { if (!o.isMesh) return; const m = new THREE.Mesh(o.geometry, wall); m.matrixAutoUpdate = false; m.frustumCulled = false; walls.add(m); copies.push([m, o]); }); }
  // 1 where nothing but wall is, also in the points round it. A point that is wall only in part counts as open.
  const grow = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: seen.texture } }, vertexShader: FULL, fragmentShader: `varying vec2 v; uniform sampler2D t; void main(){ ivec2 at=ivec2(gl_FragCoord.xy),end=textureSize(t,0)-1; float k=1.; for(int y=-${away};y<=${away};y++) for(int x=-${away};x<=${away};x++) k=min(k,texelFetch(t,clamp(at+ivec2(x,y),ivec2(0),end),0).r); gl_FragColor=vec4(step(.99,k)); }` }), quad = new FullScreenQuad(grow);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ colorWrite: false, uniforms: { t: { value: wide.texture } }, vertexShader: FULL, fragmentShader: "varying vec2 v; uniform sampler2D t; void main(){ if(texture2D(t,v).r<.5) discard; gl_FragColor=vec4(0.); }" })); sheet.frustumCulled = false; sheet.renderOrder = -1e6; sheet.visible = false; scene.add(sheet);
  const was = new THREE.Matrix4(), now = new THREE.Matrix4(); let size = "";
  return {
    sheet, again() { size = ""; },
    update(camera, picture, on = true) {
      sheet.visible = on; if (!on) { size = ""; return; } const w = Math.ceil(picture.width / SMALL), h = Math.ceil(picture.height / SMALL), key = `${w} ${h}`; now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (key === size && now.elements.every((x, i) => Math.abs(x - was.elements[i]) < 0.4 / w)) return; // the head has not moved by half a point: the same as before
      if (key !== size) { size = key; seen.setSize(w, h); wide.setSize(w, h); } was.copy(now); for (const [m, o] of copies) m.matrixWorld.copy(o.matrixWorld);
      const color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), clear = renderer.autoClear, into = renderer.getRenderTarget(); renderer.setClearColor(0x000000, 1); renderer.autoClear = true; renderer.setRenderTarget(seen); renderer.render(walls, camera); renderer.setRenderTarget(wide); quad.render(renderer); renderer.setClearColor(color, alpha); renderer.autoClear = clear; renderer.setRenderTarget(into);
    },
    dispose() { seen.dispose(); wide.dispose(); wall.dispose(); grow.dispose(); quad.dispose(); sheet.geometry.dispose(); sheet.material.dispose(); sheet.removeFromParent(); },
  };
}
