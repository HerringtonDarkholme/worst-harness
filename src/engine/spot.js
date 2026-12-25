// Where a hint lies beside the thing it speaks of: never over the words of that thing, over other plates only when there is no other place, always whole in the window.
//   thing: its box; own: the box of its words; plates: those of all others; paper: where the conversation stands; never: what must stay free (a face, a picture); [W, H] the window, [w, h] the hint. All in window pixels. Gives [x, y]
const GAP = 6, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), common = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
export const spotFor = ({ thing: t, own, plates = [], paper, never = [], window: [W, H], size: [w, h] }) => {
  const mid = (t[0] + t[2]) / 2 - w / 2, high = (t[1] + t[3]) / 2 - h / 2, up = t[1] - h - GAP, low = t[3] + GAP, tries = [[mid, up], [mid, low], [t[0], up], [t[2] - w, up], [t[0], low], [t[2] - w, low], [t[2] + GAP, high], [t[0] - w - GAP, high]]; let best = null, least = Infinity, over = 0;
  const look = (a, b, far) => { const x = clamp(a, GAP, Math.max(GAP, W - w - GAP)), y = clamp(b, GAP, Math.max(GAP, H - h - GAP)), box = [x, y, x + w, y + h], bad = never.reduce((n, p) => n + common(box, p), 0), cost = (own ? common(box, own) * 1000 : 0) + common(box, t) * 100 + bad * 1000 + plates.reduce((n, p) => n + common(box, p), 0) * 10 + (paper ? common(box, paper) * 0.5 : 0) + far; if (cost < least) { least = cost; best = [x, y]; over = bad; } };
  for (const [i, [a, b]] of tries.entries()) look(a, b, i * w * h * 0.12);
  if (over) for (let y = GAP; y < H - h; y += 24) for (let x = GAP; x < W - w; x += 24) look(x, y, w * h * (1 + Math.hypot(x - mid, y - high) / 80)); // every place beside it hides what must stay free: the nearest one that does not
  return best;
};
/** Which option of a question the pointer is on, when the arrow keys have chosen none: its number, or null. hover: what the world's pick() gave. */
export const pointed = (hover) => { const n = /^bar (\d+)$/.exec(hover?.over ?? "")?.[1]; return n === undefined ? null : +n; };
