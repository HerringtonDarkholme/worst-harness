// Clawd, the block mascot, in whole blocks. pose(state, t) gives rectangles [x, y, w, h, colour] in blocks; the ground is y = 0, up is negative.
export const SKIN = "#de7a5c", EYE = "#000";
const LEGS = [1, 3, 6, 8], step = (t, n) => Math.floor(t) % n;
export const STATES = {
  idle: (t) => ({ blink: t % 4 > 3.85 }),
  bounce: (t) => ({ up: [0, 1.5, 3, 3, 1.5, 0][step(t * 12, 6)], arms: step(t * 12, 6) % 5 ? [-1, -1] : [0, 0] }),
  wave: (t) => ({ arms: [0, step(t * 6, 2) ? -1 : -2] }),
  look: (t) => ({ eyes: [1, 1, 0, -1, -1, 0][step(t * 1.5, 6)] }),
  walk: (t) => ({ legs: step(t * 5, 2) ? [0, 0.75, 0, 0.75] : [0.75, 0, 0.75, 0], up: step(t * 5, 2) * 0.25 }),
  run: (t) => ({ legs: step(t * 11, 2) ? [0, 1.25, 0, 1.25] : [1.25, 0, 1.25, 0], up: step(t * 11, 2) * 0.75, eyes: 0.5 }),
  // our own, for the agent
  work: (t) => ({ arms: step(t * 8, 2) ? [-1, 1] : [1, -1], eyes: 0 }),
  sleep: () => ({ flat: true, shut: true }),
  oops: (t) => ({ arms: [-2, -2], eyes: step(t * 14, 2) ? 0.25 : -0.25, wide: true }),
  ask: (t) => ({ arms: [0, -2], eyes: 0, up: step(t * 2, 2) * 0.25 }),
};
export function pose(state, t = 0) {
  const { up = 0, arms = [0, 0], legs = [0, 0, 0, 0], eyes = 0, blink, shut, flat, wide } = STATES[state](t), leg = flat ? 0.75 : 2.5, top = -(6 + leg) - up, eye = wide ? 1.4 : 1, high = blink || shut ? 0.25 : eye;
  return [[0, top, 9, 6, SKIN], [-2, top + 2 + arms[0], 2, 2, SKIN], [9, top + 2 + arms[1], 2, 2, SKIN], ...LEGS.map((x, i) => [x, top + 6, 1, leg - legs[i], SKIN]), ...[1, 7].map((x) => [x + eyes - (eye - 1) / 2, top + 1 + (1 - high) / 2, eye, high, EYE])];
}
export const svg = (state, t, size = 12) => pose(state, t).map(([x, y, w, h, c]) => `<rect x="${x * size}" y="${y * size}" width="${w * size}" height="${h * size}" fill="${c}"/>`).join("");
