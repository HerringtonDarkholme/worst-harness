// The sounds of a way are computed here, so that the page does not stop for them.
import { render } from "./tones.js";
const all = (v) => (v instanceof Float32Array ? [v.buffer] : Array.isArray(v) ? v.flatMap(all) : []);
onmessage = ({ data }) => { const out = render(data.name, data); postMessage(out, out ? Object.values(out).flatMap(all) : []); };
