// Reads a model file with its pictures. As three does it, except for one thing: three gives every picture inside the file an address first, and each address is a question to the browser's own
// process that the page has to wait for. On a busy computer one answer has taken up to a second. The pictures are here already, so they are unpacked from here, with the same settings.
import { Texture } from "three"; import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"; import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
const inside = (parser) => {
  const usual = parser.loadImageSource; if (!parser.textureLoader?.isImageBitmapLoader) return { name: "inside" }; // an older browser: three's own way
  parser.loadImageSource = function (index, loader) {
    const { bufferView, mimeType, extras } = parser.json.images[index]; if (bufferView === undefined || !loader.isImageBitmapLoader || parser.sourceCache[index]) return usual.call(parser, index, loader);
    return (parser.sourceCache[index] = parser.getDependency("bufferView", bufferView).then((b) => createImageBitmap(new Blob([b], { type: mimeType }), { ...loader.options, colorSpaceConversion: "none" })).then((image) => { const t = new Texture(image); t.needsUpdate = true; Object.assign(t.userData, extras, { mimeType }); return t; }));
  };
  return { name: "inside" };
};
/** bytes: an ArrayBuffer */ export const readModel = async (bytes) => { await MeshoptDecoder.ready; return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(inside).parseAsync(bytes, ""); };
