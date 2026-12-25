// Words in any script: which language a line is in, how wide it is, where it may break and where it may be cut. Plain Latin text takes the short way
// everywhere, so that typing and long English replies cost what they did before.
const RICH = /[^\u0000-\u024f\u0370-\u052f\u2010-\u2027\u2030-\u203b\u2190-\u22ff\u2500-\u25ff]/; // anything else may be wide, joined or without spaces
const EAST = /[\u1100-\u11ff\u2e80-\ua4cf\ua960-\ua97f\uac00-\ud7ff\uf900-\ufaff\ufe30-\ufe4f\uff00-\uffef\ud840-\ud888]/, KANA = /[ぁ-ゖァ-ヺｦ-ﾝ]/g, HANGUL = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/, HAN = /[\u3400-\u9fff\uf900-\ufaff\ud840-\ud888]/g;
const CHINESE = /[这们说对时关开发过还样请么吗吧给让从见问题這們說還嗎麼對從沒你她您]/; // written like this in Chinese and not in Japanese
const WIDE = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹯＀-｠￠-￦]|\p{Emoji_Presentation}|\p{Regional_Indicator}|\ufe0f|\u20e3/u, SOLID = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/; // SOLID: Korean, which has spaces between its words
// Japanese and Chinese rules for the ends of a line: what may not begin one, and what may not end one.
const NOT_FIRST = /^[、。，．・：；？！゛゜ヽヾゝゞ々ー）」』】〕〉》｝］〟’”…‥‼⁇⁈⁉％‰℃〜～,.!?:;)\]}%ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶㇰ-ㇿｧ-ｰ]/, NOT_LAST = /^[（「『【〔〈《｛［〝‘“([{$¥￥＄#＃@]/;
const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" }), worders = new Map(), words = (lang) => { if (!worders.has(lang)) worders.set(lang, new Intl.Segmenter(lang || undefined, { granularity: "word" })); return worders.get(lang); };

export const plain = (text) => !RICH.test(text);
/** What a reader sees as single letters: a family of joined people or a flag is one. */
/** A command, a path or a rule is read from left to right. Hebrew and Arabic words in it stay whole, but each one is closed off, so that they cannot change the order of what stands around them. bare(): without these marks. */
export const ordered = (text) => String(text).replace(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]+/gu, "\u2067$&\u2069"), bare = (text) => text.replace(/[\u2067\u2069]/g, "");
export const graphemes = (text) => Array.from(letters.segment(text), (s) => s.segment);
const cell = (letter) => (WIDE.test(letter) ? 2 : /^[\u2066-\u2069]$/.test(letter) ? 0 : 1);
/** How many columns of an even face a text takes. */
export const columns = (text) => { if (plain(text)) return text.length; let n = 0; for (const s of letters.segment(text)) n += cell(s.segment); return n; };
/** Not wider than n columns, with a sign that something is missing. */
export const cut = (text = "", n = 80) => { if (plain(text)) return text.length > n ? `${text.slice(0, Math.max(0, n - 1))}…` : text; let wide = 0, end = 0; for (const s of letters.segment(text)) { wide += cell(s.segment); if (wide <= n - 1) end = s.index + s.segment.length; if (wide > n) return `${text.slice(0, end)}…`; } return text; };
/** At most n characters as the computer counts them, but never half a letter. */
export const head = (text = "", n) => { if (text.length <= n) return text; const from = n > 0 ? Math.max(0, text.lastIndexOf(" ", n - 1), text.lastIndexOf("\n", n - 1)) : 0, near = text.slice(from, n + 40); /* a letter never reaches over a space, so a long text is not read again from its start */ if (plain(near)) return text.slice(0, n); let end = from; for (const s of letters.segment(near)) { if (from + s.index + s.segment.length > n) break; end = from + s.index + s.segment.length; } return text.slice(0, end); };

// The same Chinese character has other shapes in Japan. One message is written in one of them: kana means Japanese, Hangul Korean, and Han alone Chinese,
// unless this conversation, or this computer, speaks Japanese.
let heard = /^ja/i.test(globalThis.navigator?.language ?? "") ? "ja" : "";
export function langOf(text) {
  if (!EAST.test(text)) return ""; const part = text.length > 4000 ? text.slice(0, 4000) : text, kana = part.match(KANA)?.length ?? 0, han = part.match(HAN)?.length ?? 0, chinese = CHINESE.test(part);
  if (kana && !(chinese && kana < han * 0.1)) return (heard = "ja"); if (HANGUL.test(part)) return "ko"; if (!han) return heard || "zh"; if (chinese) { heard = ""; return "zh"; } return heard === "ja" && han < 24 ? "ja" : "zh"; // so many characters without a single kana are not Japanese
}

const open = (s) => WIDE.test(s) && !SOLID.test(s), space = (s) => s === " ";
/** May a line end between these two letters? */
export const mayBreak = (a, b) => (space(a) || space(b) ? true : (open(a) || open(b)) && !NOT_FIRST.test(b) && !NOT_LAST.test(a));
/** A paragraph in lines. over(text, from) says that a line is too long. Breaks between words where one is near, and never inside a letter. */
export function breakLines(text, over, lang) {
  const list = Array.from(letters.segment(text), (s) => ({ s: s.segment, i: s.index })), end = (k) => list[k]?.i ?? text.length, starts = new Set(Array.from(words(lang).segment(text), (s) => s.index)), out = []; let a = 0; const may = (k) => mayBreak(list[k - 1].s, list[k].s);
  while (a < list.length) {
    let lo = a + 1, hi = Math.min(list.length, a + 400); while (lo < hi) { const m = (lo + hi + 1) >> 1; if (over(text.slice(end(a), end(m)).trimEnd(), end(a))) hi = m - 1; else lo = m; } let k = lo;
    if (k < list.length) { while (k > a + 1 && !may(k)) k--; if (!may(k)) k = lo; else for (let j = k; j > Math.max(a + 1, k - 6); j--) if (may(j) && starts.has(list[j].i)) { k = j; break; } }
    out.push(text.slice(end(a), end(k)).trimEnd()); a = k; while (a < list.length && space(list[a].s)) a++;
  }
  return out.length ? out : [""];
}
