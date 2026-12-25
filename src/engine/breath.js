// Breaks while a theme is built, so that keys, the scroll wheel and the picture on the screen get their turn in between. A theme that has much to do is built like this:
//   export async function mount({ root, game }) { const road = createRoad(); await breath(); const car = createCar(); await breath(); ...
// It only stops when the page has been busy for a while, so many breaks cost nothing. Not a timer: in a hidden tab those wait for a second each.
// While somebody types it waits: until the next key may be there, but in all no longer than PATIENCE, and from then on only until the letter is on the screen. The keys may also go to the page around this one.
const BUSY = 10, LETTER = 32, NEXT = 120, PATIENCE = 1500, OVER = 1000; // ms
const line = globalThis.MessageChannel ? new MessageChannel() : null, waiting = []; let since = 0, key = -OVER, waited = 0, still = null;
const typed = (e) => { const now = performance.now(); if (now - key > OVER) waited = 0; key = e.key === "Enter" ? -OVER : now; }; // Enter wants what is being prepared
for (const w of new Set([globalThis, globalThis.parent])) try { w?.addEventListener?.("keydown", typed, { capture: true, passive: true }); } catch { /* the page around this one is a stranger */ }
if (line) { line.port1.onmessage = () => { since = performance.now(); waiting.shift()?.(); }; line.port1.unref?.(); }
const turn = () => new Promise((r) => { waiting.push(r); line.port2.postMessage(0); }), left = () => key + (waited < PATIENCE ? NEXT : LETTER) - performance.now();
/** Everybody who waits, waits together, and then they go on one after the other */ const pause = async () => { for (let ms; (ms = left()) > 0; ) { const t = performance.now(); await new Promise((r) => setTimeout(r, Math.min(ms, LETTER))); waited += performance.now() - t; } still = null; };
export const breath = () => { if (!line) return null; if (still || left() > 0) return (still ??= pause()).then(turn); return performance.now() - since < BUSY ? null : turn(); };
