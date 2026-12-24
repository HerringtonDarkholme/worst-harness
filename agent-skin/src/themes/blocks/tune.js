// Which notes the short sounds take while recorded music plays: only those that are in its chord, so that nothing rubs. Without music they are as they are written in score.js.
//   under(player, now, len)   what a sound has to fit that begins now and lasts so long: a list of pitch classes (0 = C), or null: no music is heard
//   fit(note, tones)          the nearest note that fits        fitHz(freq, tones)   the same for a frequency
const calm = (l) => { const c = l.map(wrap), free = c.filter((n) => !c.includes(wrap(n + 1)) && !c.includes(wrap(n - 1))); return free.length ? free : c.slice(0, 1); }; // a ninth or a major seventh rubs against its own chord: such pairs are left out
const wrap = (n) => ((n % 12) + 12) % 12, NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "F# minor", "Bbm", 6 or { tonic: 6 }: the keynote as a number, or null */
export const tonicOf = (key) => { if (key === null || key === undefined) return null; if (typeof key === "number") return wrap(key); if (typeof key === "object") return tonicOf(key.note ?? key.tonic ?? null); const m = /^([A-G])(#|b|\s*sharp|\s*flat)?/.exec(key); return m ? wrap(NAMES[m[1]] + (/#|sharp/.test(m[2] ?? "") ? 1 : m[2] ? -1 : 0)) : null; };
export const under = (player, now, len = 0) => {
  const a = player?.tones?.(now) ?? null; if (a?.length) { const b = len > 0 ? player.tones(now + len) : a, x = calm(a), y = b?.length ? calm(b) : x, both = x.filter((n) => y.includes(n)); if (both.length) return both; const near = x.filter((n) => !y.includes(wrap(n + 1)) && !y.includes(wrap(n - 1))); return near.length ? near : x.slice(0, 1); } // a chord that changes under the sound: what both have, else what does not rub against the second
  const t = tonicOf(player?.key?.()); return t === null ? null : [t, wrap(t + 7)]; };
export const fit = (note, tones) => { if (!tones?.length) return note; for (let d = 0; d < 7; d++) for (const s of [1, -1]) if (tones.includes(wrap(note + s * d))) return note + s * d; return note; };
export const fitHz = (freq, tones) => (tones?.length ? 440 * 2 ** ((fit(Math.round(69 + 12 * Math.log2(freq / 440)), tones) - 69) / 12) : freq);
