// Pictures are read away from the main thread, so that nothing stands still. The ones on the first screen come first; the others follow one at a time.
import * as THREE from "three";
import { files } from "../../engine/files.js";
import cgDusk from "../../../assets/season/cg-dusk.webp";
import cgFinale1 from "../../../assets/season/cg-finale-1.webp";
import cgFinale from "../../../assets/season/cg-finale.webp";
import cgJar from "../../../assets/season/cg-jar.webp";
import cgMorning from "../../../assets/season/cg-morning.webp";
import cgPermission from "../../../assets/season/cg-permission.webp";
import cgRain from "../../../assets/season/cg-rain.webp";
import chibi from "../../../assets/season/chibi.webp";
import faces from "../../../assets/season/faces.webp";
import shopBehind from "../../../assets/season/shop-behind.webp";
import shopDepth from "../../../assets/season/shop-depth.webp";
import shopDusk from "../../../assets/season/shop-dusk.webp";
import shopGolden from "../../../assets/season/shop-golden.webp";
import shopMask from "../../../assets/season/shop-mask.webp";
import shopMorning from "../../../assets/season/shop-morning.webp";
import shopNight from "../../../assets/season/shop-night.webp";
import shopNoon from "../../../assets/season/shop-noon.webp";
import sprite from "../../../assets/season/sprite.webp";
import streetBehind from "../../../assets/season/street-behind.webp";
import streetDepth from "../../../assets/season/street-depth.webp";
import streetDusk from "../../../assets/season/street-dusk.webp";
import streetGolden from "../../../assets/season/street-golden.webp";
import streetMask from "../../../assets/season/street-mask.webp";
import streetMorning from "../../../assets/season/street-morning.webp";
import streetNight from "../../../assets/season/street-night.webp";
import streetNoon from "../../../assets/season/street-noon.webp";
import wind from "../../../assets/season/wind.webp";
// read only when they are worn, seen or opened
import spriteMaple from "../../../assets/season/sprite-maple.webp";
import windMaple from "../../../assets/season/wind-maple.webp";
import spriteHaiku from "../../../assets/season/sprite-haiku.webp";
import spriteSonnet from "../../../assets/season/sprite-sonnet.webp";
import spriteFable from "../../../assets/season/sprite-fable.webp";
import spriteRobe from "../../../assets/season/sprite-robe.webp";
import spriteRed from "../../../assets/season/sprite-red.webp";
import windHaiku from "../../../assets/season/wind-haiku.webp";
import windSonnet from "../../../assets/season/wind-sonnet.webp";
import windFable from "../../../assets/season/wind-fable.webp";
import windRobe from "../../../assets/season/wind-robe.webp";
import windRed from "../../../assets/season/wind-red.webp";
import wearLow from "../../../assets/season/wear-low.webp";
import wearGoggles from "../../../assets/season/wear-goggles.webp";
import wearSun from "../../../assets/season/wear-sun.webp";
import wearCrown from "../../../assets/season/wear-crown.webp";
import wearFringe from "../../../assets/season/wear-fringe.webp";
import chibiMaple from "../../../assets/season/chibi-maple.webp";
import chibiHaiku from "../../../assets/season/chibi-haiku.webp";
import chibiSonnet from "../../../assets/season/chibi-sonnet.webp";
import chibiFable from "../../../assets/season/chibi-fable.webp";
import facesLips from "../../../assets/season/faces-lips.webp";
import faces2 from "../../../assets/season/faces-2.webp";
import outfitList from "../../../assets/season/outfit-list.webp";

const URLS = {
  "street-morning": streetMorning, "street-noon": streetNoon, "street-golden": streetGolden, "street-dusk": streetDusk, "street-night": streetNight, "street-mask": streetMask, "street-depth": streetDepth, "street-behind": streetBehind,
  "shop-morning": shopMorning, "shop-noon": shopNoon, "shop-golden": shopGolden, "shop-dusk": shopDusk, "shop-night": shopNight, "shop-mask": shopMask, "shop-depth": shopDepth, "shop-behind": shopBehind,
  sprite, wind, faces, chibi, "cg-morning": cgMorning, "cg-jar": cgJar, "cg-rain": cgRain, "cg-dusk": cgDusk, "cg-permission": cgPermission, "cg-finale": cgFinale, "cg-finale-1": cgFinale1,
  "sprite-maple": spriteMaple, "wind-maple": windMaple, "sprite-haiku": spriteHaiku, "sprite-sonnet": spriteSonnet, "sprite-fable": spriteFable, "sprite-robe": spriteRobe, "sprite-red": spriteRed, "wind-haiku": windHaiku, "wind-sonnet": windSonnet, "wind-fable": windFable, "wind-robe": windRobe, "wind-red": windRed, "wear-low": wearLow, "wear-goggles": wearGoggles, "wear-sun": wearSun, "wear-crown": wearCrown, "wear-fringe": wearFringe, "chibi-maple": chibiMaple, "chibi-haiku": chibiHaiku, "chibi-sonnet": chibiSonnet, "chibi-fable": chibiFable, "outfit-list": outfitList, "faces-2": faces2, "faces-lips": facesLips,
};
export const TIMES = ["morning", "noon", "golden", "dusk", "night"], PLACES = ["street", "shop"];
const FIRST = ["cg-morning", "sprite", "wind", "faces", "chibi", "street-morning", "street-mask", "shop-mask", "street-depth", "street-behind", "shop-depth"];
const LATER = ["cg-permission", "street-noon", "shop-behind", "shop-morning", "shop-noon", "cg-dusk", "cg-jar", "cg-rain", "street-golden", "shop-golden", "street-dusk", "shop-dusk", "street-night", "shop-night", "cg-finale", "cg-finale-1"];

const read = async (name) => {
  const bitmap = await createImageBitmap(await (await fetch(URLS[name])).blob(), { imageOrientation: "flipY", premultiplyAlpha: "premultiply", colorSpaceConversion: "none" });
  const t = new THREE.Texture(bitmap); t.flipY = false; t.generateMipmaps = /^(chibi|sprite|faces|wear|outfit)/.test(name); t.minFilter = t.generateMipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = t.generateMipmaps ? 4 : 1; t.needsUpdate = true; return t;
};
/** get(name) gives the texture, or null while it is not there yet. `later(renderer)` brings the rest to the chip, one picture at a time. */
export async function loadPictures() {
  const have = new Map(), coming = new Map(); await Promise.all(FIRST.map(async (n) => have.set(n, await read(n)))); let gone = false;
  return {
    get: (name) => have.get(name) ?? null, size: (name) => { const i = have.get(name)?.image; return i ? [i.width, i.height] : [1672, 941]; },
    async later(renderer) { await files?.until?.("later"); for (const n of LATER) { if (gone) return; const t = await read(n); await new Promise((r) => (window.skin?.paused ? r() : requestAnimationFrame(() => setTimeout(r)))); if (gone) return; renderer.initTexture(t); have.set(n, t); } },
    /** One of the pictures that are not read at the start. It is on the chip when the promise ends; null when the theme was left meanwhile. */
    bring(name, renderer) { if (have.has(name)) return Promise.resolve(have.get(name)); if (!coming.has(name)) coming.set(name, read(name).then((t) => { coming.delete(name); if (gone) { t.dispose(); t.image?.close?.(); return null; } renderer.initTexture(t); have.set(name, t); return t; })); return coming.get(name); },
    /** Lets go of one that is not needed for now. */ drop(name) { const t = have.get(name); if (t) { have.delete(name); t.dispose(); t.image?.close?.(); } }, get names() { return [...have.keys()]; },
    dispose() { gone = true; for (const t of have.values()) { t.dispose(); t.image?.close?.(); } have.clear(); },
  };
}
