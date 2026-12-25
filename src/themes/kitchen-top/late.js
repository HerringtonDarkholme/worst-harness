// The pictures that nobody sees when the kitchen appears: the dishes, the arm that brings them, the ladle, the berry. The kitchen does not wait for them. They are unpacked beside the page's work and go to the
// graphics card in strips, one in a frame, while nothing moves. If one is needed before that, it comes first; until it is there, `there` is false and what shows it stays hidden.
//   const late = createLate(renderer), p = late.picture(file, { anisotropy: 4 })   p.map  p.there  p.want()     late.update(quiet) once in a frame
import * as THREE from "three";
const STRIP = 2 ** 20; // points in one strip

export function createLate(renderer) {
  const all = []; let gone = false;
  const open = async (p) => {
    p.begun = true;
    try { const blob = await (await fetch(p.file)).blob(), bits = await createImageBitmap(blob, { premultiplyAlpha: "premultiply", imageOrientation: "flipY", colorSpaceConversion: "none" }); if (gone) bits.close(); else p.bits = bits; } catch (error) { p.lost = true; console.error(error); }
  };
  const lay = (p) => {
    const { map, bits } = p, { width, height } = bits;
    if (!p.from) { map.image = { width, height }; map.source.dataReady = false; map.mipmapsAutoUpdate = false; map.needsUpdate = true; renderer.initTexture(map); p.from = new THREE.Texture(bits); return; } // the empty place for it
    const y = p.row, end = Math.min(height, y + Math.max(1, Math.floor(STRIP / width))); map.mipmapsAutoUpdate = end === height; // the small sizes once, when it is whole
    renderer.copyTextureToTexture(p.from, map, new THREE.Box2(new THREE.Vector2(0, y), new THREE.Vector2(width, end)), new THREE.Vector2(0, y)); p.row = end; if (end === height) { bits.close(); p.bits = p.from = null; p.there = true; }
  };
  return {
    picture(file, more = {}) {
      const map = new THREE.Texture(); Object.assign(map, { colorSpace: THREE.NoColorSpace, minFilter: THREE.LinearMipmapLinearFilter, flipY: false, ...more }); // it comes with its alpha multiplied in and the right way up
      const p = { file, map, bits: null, from: null, row: 0, begun: false, there: false, lost: false, wanted: false, want() { p.wanted = true; } }; all.push(p); return p;
    },
    get left() { return all.filter((p) => !p.there && !p.lost).length; },
    update(quiet) {
      if (gone) return; const left = all.filter((p) => !p.there && !p.lost), first = left.filter((p) => p.wanted), now = first.length ? first : quiet ? left.slice(0, 1) : [];
      for (const p of now) if (!p.begun) open(p); const next = now.find((p) => p.bits); if (next) lay(next);
    },
    dispose() { gone = true; for (const p of all) { p.bits?.close(); p.map.dispose(); } },
  };
}
