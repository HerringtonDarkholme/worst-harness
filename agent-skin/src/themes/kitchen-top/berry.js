// A strawberry on the bare wood: its picture, the shadow that it has where it lies (both from art/kitchen-top/berry.py), and a softer one that runs away from it while an arm carries it.
//   berry.set({ lift, tilt } | null, x, y, dx, dy)   its place, and how far from there it is now     berry.spot(P, at)   a place on the free wood between board and cloth, at: 0..1 twice
import * as THREE from "three";
const BOX = [-126, -114, 130, 110], CELL = [512, 448, 1032]; // the piece of the picture round the spot it lies on; the size of a cell and of the whole sheet
const clamp = (x) => Math.min(1, Math.max(0, x)), VERT = (more) => `uniform vec4 box,view; uniform vec2 off; uniform float lift,tilt; varying vec2 q; void main(){ q=vec2(uv.x,1.-uv.y); vec2 p=mix(box.xy,box.zw,q)+off; ${more} vec2 s=(p-view.xy)/view.zw; gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.); }`;
const HEAD = `varying vec2 q; uniform sampler2D map; uniform float lift,on; vec4 at(vec2 k,float cell,float l){ float e=cell>0.?.02:.004; k=clamp(k,e,1.-e); return textureLod(map,vec2((k.x*${CELL[0]}.+cell*${CELL[2] - CELL[0]}.)/${CELL[2]}.,1.-k.y),l); } float fine(){ vec2 d=fwidth(q*vec2(${CELL[0]}.,${CELL[1]}.)); return max(0.,log2(max(d.x,d.y))); }`;
export function createBerry({ view, flat, still, file, map }) {
  const [sheet, ready] = map(file); sheet.premultiplyAlpha = true; const u = { map: { value: sheet }, box: { value: new THREE.Vector4() }, off: { value: new THREE.Vector2() }, lift: { value: 0 }, tilt: { value: 0 }, on: { value: 0 }, view }, group = new THREE.Group(), quad = new THREE.PlaneGeometry(1, 1);
  const over = { blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, times = { blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor }; let there = false;
  [[times, VERT(""), `${HEAD} void main(){ gl_FragColor=vec4(mix(vec3(1.),at(q,1.,fine()).rgb,on*(1.-smoothstep(0.,16.,lift))),1.); }`], // where it lies: how much darker the wood is
    [over, VERT("p+=vec2(.7,1.05)*lift;"), `${HEAD} void main(){ float a=0.; for(int i=0;i<9;i++){ float t=float(i)*2.4,r=sqrt(float(i)/8.); a+=at(q+vec2(cos(t),sin(t))*r*(3.+lift*.22)/240.,0.,fine()+1.5).a; } gl_FragColor=vec4(vec3(.05,.02,.01),1.)*a/9.*.60*on*smoothstep(1.,16.,lift); }`],
    [over, VERT("p.y-=.5*lift; p.x+=tilt*(1.-q.y)*2.6;"), `${HEAD} void main(){ gl_FragColor=at(q,0.,fine())*on; }`],
  ].forEach(([blend, vertexShader, fragmentShader], i) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...flat, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, ...blend, uniforms: u, vertexShader, fragmentShader })); m.frustumCulled = false; m.renderOrder = 1.2 + i * 0.05; group.add(m); }); group.visible = false; // under the shadows of the arms
  return {
    group, ready, /** Between the board and the folded cloth, never at an edge. */ spot(P, [a, b]) { const top = P.BOARDBOX[3] - 24, end = P.CLOTH[1] - P.CLOTH[3] / 2 - 18, free = Math.max(0, (end - top - 150) / 2); return [P.BOARD[0] - 8 + (a - 0.5) * 60, (top + end) / 2 + 20 + (b - 0.5) * 2 * Math.min(30, free)]; },
    set(pose, x, y, dx, dy) { there = !!pose; if (!there) return; u.box.value.set(x + BOX[0], y + BOX[1], x + BOX[2], y + BOX[3]); u.off.value.set(dx, dy); u.lift.value = pose.lift; u.tilt.value = pose.tilt; },
    update(dt) { const to = there ? 1 : 0; u.on.value = still ? clamp(u.on.value + (to ? dt : -dt) / 0.8) : to; group.visible = u.on.value > 0; }, dispose() { sheet.dispose(); quad.dispose(); for (const m of group.children) m.material.dispose(); },
  };
}
