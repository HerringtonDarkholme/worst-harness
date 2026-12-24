// Breaks while a theme is built, so that keys, the scroll wheel and the picture on the screen get their turn in between. A theme that has much to do is built like this:
//   export async function mount({ root, game }) { const road = createRoad(); await breath(); const car = createCar(); await breath(); ...
// It only stops when the page has been busy for a while, so many breaks cost nothing. Not a timer: in a hidden tab those wait for a second each.
const BUSY = 10; // ms
const line = globalThis.MessageChannel ? new MessageChannel() : null, waiting = []; let since = 0;
if (line) { line.port1.onmessage = () => { since = performance.now(); waiting.shift()?.(); }; line.port1.unref?.(); }
export const breath = () => { if (!line || performance.now() - since < BUSY) return null; return new Promise((r) => { waiting.push(r); line.port2.postMessage(0); }); };
