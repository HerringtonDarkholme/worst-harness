// Which mouth she shows while she speaks. Few drawn shapes, as in a galgame: shut, half open and the five vowels. One is shown whole, for at least 70 ms, and she opens and shuts
// her mouth through the half open one. With a recording the loudness and the words of the line decide, without one the letters that appear. Only rules here, no picture.
export const SHAPES = ["half", "a", "i", "u", "e", "o"]; // the places in the sheet `mouths`: first the calm ones, then the same with a smile
const STEP = 1 / 60, LEAST = 5, AHEAD = 0.04, TICK = 0.14; // frames that a shape stands at least; seconds before the sound; seconds between two shapes without a recording
// How the Japanese lines sound (concepts/season/voice-lines.md). A bar stands for a pause.
export const SOUNDS = {
  "start-1": "ohayou|omise|aitayo", "start-2": "kitekuretanda|kyouwananiwonaosouka", "start-3": "okaeri|seki|attameteoitayo", "done-1": "tsukamaeta", "done-2": "dekitayo|mitemite", "done-3": "koredeoshimai|ochanisuru",
  "fail-1": "uu|omottayouniikanaine", "fail-2": "sonnamedeminaide|mouikkai", "fail-3": "tadanoamedayo|kittomitsukaru", "rest-1": "chottodake|daijinakotowakaiteoitakara", "rest-2": "nagaiichinichidattane|tsuzuku", "wake-1": "n|ohayou|dokomadehanashitakke",
  "goal-1": "jaa|yakusoku|omatsurideaoune", "finale-1": "yattane|hontouniyattanda", "finale-2": "te|dashite|isshonimiyou", "ask-1": "nee|ii", "ask-2": "anatagakimete|matterukara", "pick-1": "docchigaii",
  "tap-hair-1": "ehehe|kusuguttaidesu", "tap-hair-2": "nadetekurerundesuka|arigatougozaimasu", "tap-cheek-1": "hya|bi|bikkurishimashita", "tap-cheek-2": "mou|sonnaniminaidekudasai", "tap-yes-1": "hai|doushimashita", "tap-work-1": "shii|ima|shuuchuushiteirutokorodesu",
  "tap-wait-1": "ohenji|matteimasune", "tap-many-1": "muu|tsutsukisugidesu", "tap-many-2": "fufu|mou|shouganaidesune", "tap-done-1": "yarimashitane", "tap-night-1": "fua|madaokiteitandesuka", "tap-wake-1": "n|a|okaerinasai",
};
/** The shapes of a phrase, one for each beat: a vowel, or half open for "n" and before a double consonant. */
export const beats = (roma) => [...roma.matchAll(/([kstcp])(?=\1)|n(?![aiueoy])|[^aiueo|]*?([aiueo])/g)].map((m) => m[2] ?? "half");

/** One step at a time: what she shows when `to` is wanted. n: for how many frames it already stands. */
function next(now, to, n) { if (n < LEAST || now === to) return now; return now === "" || to === "" ? (now === "half" ? to : "half") : to; }
const smooth = (l, r) => l.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - r); k <= Math.min(l.length - 1, i + r); k++) { s += l[k]; n++; } return s / n; });

/** The mouth for a whole recording, one shape ("" is shut) for each sixtieth of a second. loud: 0 .. 1 in the same steps. */
export function timeline(loud, roma = "a") {
  const L = smooth(Array.from(loud), 2), on = L.map((v) => v > 0.06), runs = []; for (let i = 0; i < on.length; ) { let j = i; while (j < on.length && on[j] === on[i]) j++; runs.push([i, j, on[i]]); i = j; }
  for (const [a, b, v] of runs) if (!v && a > 0 && b < on.length && b - a < 6) on.fill(true, a, b); // a breath between two sounds is no pause
  const parts = []; for (let i = 0; i < on.length; ) { let j = i; while (j < on.length && on[j] === on[i]) j++; if (on[i] && j - i >= 3) parts.push([i, j]); else if (on[i]) on.fill(false, i, j); i = j; } if (!parts.length) return L.map(() => "");
  // The longest pauses of the recording are those between the phrases.
  const phrases = roma.split("|").map(beats).filter((p) => p.length), cuts = parts.slice(1).map((p, i) => [p[0] - parts[i][1], i + 1]).sort((a, b) => b[0] - a[0]).slice(0, phrases.length - 1).map((c) => c[1]).sort((a, b) => a - b), groups = cuts.length === phrases.length - 1 ? [0, ...cuts].map((c, i) => parts.slice(c, cuts[i] ?? parts.length)) : [parts], words = groups.length === phrases.length ? phrases : [phrases.flat()], raw = L.map(() => "");
  groups.forEach((g, k) => { const all = g.reduce((n, [a, b]) => n + b - a, 0), w = words[k]; let done = 0; for (const [a, b] of g) for (let i = a; i < b; i++, done++) raw[i] = L[i] < 0.12 ? "half" : w[Math.min(w.length - 1, Math.floor((done / all) * w.length))]; });
  const out = []; let now = "", n = 99; for (let i = 0; i < raw.length; i++) { const to = raw[i] && raw.slice(i, i + LEAST).includes("") ? "" : raw[i], s = next(now, to, n); if (s !== now) { now = s; n = 0; } n++; out.push(now); } return out;
}

const KANA = { a: "あかがさざただなはばぱまやゃらわ", i: "いきぎしじちぢにひびぴみり", u: "うくぐすずつづぬふぶぷむゆゅる", e: "えけげせぜてでねへべぺめれ", o: "おこごそぞとどのほぼぽもよょろを" }, OF = new Map(Object.entries(KANA).flatMap(([v, l]) => [...l].map((c) => [c, v]))), HARD = /^\s*([-*+] |\d+[.)] |\||#|>|```|~~~)/;
const vowel = (c) => { const l = c.toLowerCase(); if ("aiueo".includes(l)) return l; if (l === "y") return "i"; const k = c.charCodeAt(0); if (k >= 0x30a1 && k <= 0x30f6) return OF.get(String.fromCharCode(k - 96)) ?? null; return OF.get(c) ?? (k >= 0x3400 && k <= 0xd7a3 ? SHAPES[1 + (k % 5)] : null); };
/** What stands to be said behind the letters `from` to `to`: a shape, "" for a pause, null for nothing to go by. */
export function letters(text, from, to) {
  const line = text.lastIndexOf("\n", to - 1) + 1; if (HARD.test(text.slice(line, line + 6)) || (text.slice(0, to).match(/```/g)?.length ?? 0) % 2 || (text.slice(line, to).match(/`/g)?.length ?? 0) % 2) return "";
  const some = text.slice(Math.max(from, to - 9), to); if (/[,;:.!?…\n、。！？]/.test(some.slice(-5))) return ""; for (let i = some.length - 1; i >= 0; i--) { const v = vowel(some[i]); if (v) return v; } return null;
}

/** For text without a recording. still: reduced motion. */
export function createLips({ still }) {
  let now = "", n = 99, want = "", tick = 0, at = 0, of = null, own = 0, end = false;
  const step = (dt) => { n += dt / STEP; const s = next(now, want, n + 0.01); if (s !== now) { now = s; n = 0; } return now; };
  return {
    /** A sentence has just ended (once). */ get ended() { const e = end; end = false; return e; }, get shape() { return now; },
    /** page: { text, w } with the letters that are written, or null when she says nothing; a line that is only written is { text } and goes at the pace of speech. */
    update(dt, page) {
      if (!page) { of = null; want = ""; if (still) return (now = ""); return step(dt); } if (page.text !== of && !(of && page.w !== undefined && page.text.startsWith(of.slice(0, 20)))) { at = own = 0; tick = 0; } of = page.text; own += dt * 15; const w = Math.min(page.w ?? own, of.length);
      if (w >= of.length) want = ""; else if ((tick -= dt) <= 0) { tick = TICK; const v = letters(of, Math.floor(at), Math.ceil(w)); if (v === "" && want) end = /[.!?。！？]/.test(of.slice(Math.max(0, Math.ceil(w) - 5), Math.ceil(w))); want = v === null ? "half" : v && v === want ? "half" : v; at = w; }
      if (still) return (now = w < of.length ? "half" : ""); return step(dt);
    },
  };
}
/** The shape at a moment of a recording. */
export const during = (line, seconds, still) => { const s = line[Math.max(0, Math.floor((seconds + AHEAD) / STEP))] ?? ""; return still && s ? "half" : s; };
