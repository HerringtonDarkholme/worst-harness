// Characters that cannot be seen, or that turn the reading direction, written out: \u202e.
//   visible(text)     for every text. Newlines and tabs stay, and so do emoji and scripts whose letters join
//   exact(text)       for commands, paths and rules: spaces that are not the usual one are written out as well. In a sentence they are ordinary, Japanese has its own
//   inOneLine(text)   newlines and tabs too: a path, a rule or a sentence cannot begin another line
const HIDDEN = /[\0-\x08\x0b-\x1f\x7f-\x9f\xad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\ufffb\p{Cs}\u{16fe4}\u{1bca0}-\u{1bca3}\u{1d159}\u{1d173}-\u{1d17a}\u{e0000}-\u{e0fff}]/gu;
const FLAGS = /(\u{1f3f4}(?:\u{e0067}\u{e0062}(?:\u{e0065}\u{e006e}\u{e0067}|\u{e0073}\u{e0063}\u{e0074}|\u{e0077}\u{e006c}\u{e0073}))\u{e007f})/u; // England, Scotland and Wales are written with hidden letters
const JOINED = /[\p{sc=Arab}\p{sc=Syrc}\p{sc=Deva}\p{sc=Beng}\p{sc=Guru}\p{sc=Gujr}\p{sc=Orya}\p{sc=Taml}\p{sc=Telu}\p{sc=Knda}\p{sc=Mlym}\p{sc=Sinh}\p{sc=Khmr}\p{sc=Mymr}]/u, PICTURE = /\p{Extended_Pictographic}/u, TONE = /[\ufe0f\u{1f3fb}-\u{1f3ff}]/u;
const belongs = (c, at, text) => { // joiners that writing needs: inside an emoji, and in scripts whose letters join
  const before = [...text.slice(Math.max(0, at - 8), at)], next = String.fromCodePoint(text.codePointAt(at + c.length) ?? 32), last = before.at(-1) ?? "";
  if (c === "\ufe0f" || c === "\ufe0e") return PICTURE.test(last) || (/[0-9#*]/.test(last) && next === "\u20e3");
  if (c === "\u200d" && PICTURE.test(next) && PICTURE.test(before.findLast((x) => !TONE.test(x)) ?? "")) return true;
  if (c === "\u200c" || c === "\u200d") return JOINED.test(last) && JOINED.test(next);
  return c >= "\u{e0100}" && c <= "\u{e01ef}" && /\p{sc=Han}/u.test(last);
};
const written = (c) => { const n = c.codePointAt(0).toString(16); return n.length > 4 ? `\\u{${n}}` : `\\u${n.padStart(4, "0")}`; };
export const visible = (text) => String(text).split(FLAGS).map((part, i) => (i % 2 ? part : part.replace(HIDDEN, (c, at, all) => (belongs(c, at, all) ? c : written(c))))).join("");

const ODD = /[\xa0\u1680\u2000-\u200a\u202f\u205f\u3000\u{13430}-\u{1343f}]/gu;
export const exact = (text) => visible(text).replace(ODD, written);
export const inOneLine = (text) => String(text).replace(/\n/g, "\\n").replace(/\t/g, "\\t");
