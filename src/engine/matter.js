// What a thing is made of, for the short sounds of controls: a few damped tones and grains of noise that start together, a little different each time.
//   const { hit, slide } = matter(1.0);      how loud all controls of a world are together: 1.4 is 3 dB louder, 0.7 is 3 dB softer
//   const WOOD = [["n", 900, 0.04, 0.9], ["s", 240, 0.06, 0.12, 0.012]];      n: noise around that pitch, s and t: a tone (sine, triangle) that sinks;  pitch, length, strength, later by, narrow
//   hit(k, WOOD, 0.6, { f: 0.8, at: 0.03 });      strength; f: a smaller (> 1) or a larger thing
// It makes at most a node or two for each part, no buffers, and nothing stays.
export const matter = (loud = 1) => {
  const about = (k, x, by) => x * (1 + (k.rand() * 2 - 1) * by);
  return {
    hit(k, parts, g = 1, { f = 1, at = 0 } = {}) {
      const t = k.now() + at, v = g * loud * about(k, 1, 0.13), size = f * about(k, 1, 0.03);
      for (const [kind, freq, len, gain, later = 0, q = 1.1] of parts) {
        if (kind === "n") k.noise({ at: t + later, len, attack: 0.0008, gain: gain * v, filter: { type: "bandpass", from: about(k, freq * size, 0.04), q } });
        else { const p = freq * size; k.osc({ type: kind === "t" ? "triangle" : "sine", at: t + later, freq: p, to: p * 0.88, len, attack: 0.0012, gain: gain * v }); }
      }
    },
    /** Something moves over something: a page, a drawer, cloth */
    slide(k, from, to, len, g, at = 0, q = 0.9) { k.noise({ at: k.now() + at, len, attack: len * 0.35, gain: about(k, g, 0.12) * loud, filter: { type: "bandpass", from: about(k, from, 0.05), to, q } }); },
  };
};
