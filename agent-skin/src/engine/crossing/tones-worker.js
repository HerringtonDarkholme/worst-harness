// The sounds of a way are computed here, so that the page does not stop for them.
import { render } from "./tones.js";
onmessage = ({ data }) => { const out = render(data.name, data); postMessage(out, out ? [...out.way, ...out.end].map((x) => x.buffer) : []); };
