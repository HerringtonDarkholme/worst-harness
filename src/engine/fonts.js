// Each scene has its own two faces: `text` for the words on the glass, always of one width, so that code and columns line up, and
// `label` for what is written on the controls. `cuts`: bold and slanted faces that replies need. Use them through these names; the page loads only the chosen scene's.
import { columns, graphemes, langOf, plain } from "./script.js";

const SETS = {
  cockpit: { text: "Sometype Mono", label: "Saira Semi Condensed", weights: [500, 600], cuts: ["700 40px 'Sometype Mono'", "italic 400 40px 'Sometype Mono'"] }, // the dash of a sports car
  abyss: { text: "B612 Mono", label: "National Park", weights: [500, 600], cuts: ["700 40px 'B612 Mono'", "italic 400 40px 'B612 Mono'"] }, //              made for cockpits; letters cut by a router
  season: { text: "Sometype Mono", label: "National Park", weights: [500, 600, 800], cuts: ["500 40px 'Sometype Mono'", "700 40px 'Sometype Mono'", "italic 400 40px 'Sometype Mono'"], east: true }, // round and friendly, like a shop sign; code stays even
  tree: { text: "Sometype Mono", label: "National Park", weights: [500, 600, 700], cuts: ["500 40px 'Sometype Mono'", "700 40px 'Sometype Mono'", "italic 400 40px 'Sometype Mono'"], east: "season" }, // letters like those routed into park signs; code stays even
  kitchen: { text: "Sometype Mono", label: "National Park", weights: [500, 600, 800], cuts: ["500 40px 'Sometype Mono'", "700 40px 'Sometype Mono'", "italic 400 40px 'Sometype Mono'"], east: "season" }, // a clear hand on slate and paper; code stays even
  town: { text: "Town Mono", label: "National Park", weights: [500, 600, 700, 800], cuts: ["700 40px 'Town Mono'", "400 40px 'Town Chalk'", "800 40px 'Town Chalk'", ["400 40px 'Town Mono'", "\u00e9\u0151\u2500"], ["400 40px 'Town Chalk'", "\u0151"], ["800 40px 'Town Chalk'", "\u0151"], "400 40px 'Town Plate'", "700 40px 'Town Plate'", ["400 40px 'Town Plate'", "\u0151"], ["700 40px 'Town Plate'", "\u0151"], "400 40px 'Sometype Mono'", "500 40px 'Sometype Mono'"], east: "season" }, // chalk on the board, letters like those on enamel signs everywhere else; its faces: src/themes/town/fonts.css
  pixel: { text: "Sometype Mono", label: "National Park", weights: [500, 600, 700, 800], cuts: ["500 40px 'Sometype Mono'", "700 40px 'Sometype Mono'", "italic 400 40px 'Sometype Mono'"], east: "season" }, // a clear hand in the rock; the pixel letters of the labels are drawn by the theme itself
  encore: { text: "Encore Code", label: "Encore Loud", weights: [400], cuts: [...["400", "700", "italic 400", "italic 700"].map((w) => `${w} 40px 'Encore Text'`), "700 40px 'Encore Code'", "400 40px 'Encore Hand'", "400 40px 'Encore Type'"], east: "season" }, // wood type above a typed lyric sheet; its faces: src/themes/encore/fonts.css and faces.js
  blocks: { text: "Falling Code", label: "Falling Label", weights: [500, 600, 700], cuts: ["Falling Text", "Falling Code", "Falling Label", "Falling Sign"].flatMap((n) => ["500", "700"].map((w) => [`${w} 40px '${n}'`, "a05"])), east: "season" }, // narrow letters that stay clear on glass; those of an instrument for code and for the names on the plates; numbers of one width, a zero that is no O. Its faces: src/themes/blocks/fonts.css
  tower: { text: "Tower Mono", label: "Alegreya", weights: [500, 600, 700, 800], cuts: ["italic 600 40px 'Alegreya'"], // a book hand, and a typewriter with some weight
    system: { ja: ["Hiragino Mincho ProN", "YuMincho", "Noto Serif CJK JP", "Songti SC"], zh: ["Kaiti SC", "Songti SC", "KaiTi", "Noto Serif CJK SC"], ko: ["AppleMyungjo", "Batang", "Noto Serif CJK KR"] } },
  rpg: { text: "IBM Plex Mono", label: "Barlow Condensed", weights: [500, 600], title: "Grenze Gotisch" },
};
let theme, now; export let TEXT, LABEL; const stacks = new Map();
/** Takes the faces of a theme. A theme's files read TEXT and LABEL when they are first imported, so this comes before that. */
export const useFonts = (name) => { theme = name; now = SETS[name] ?? SETS.cockpit; TEXT = `'${now.text}', 'IBM Plex Mono', monospace`; LABEL = `'${now.label}', 'Barlow Condensed', sans-serif`; stacks.clear(); };
useFonts(globalThis.document?.documentElement?.dataset?.theme);
export const loadFonts = () => (watch(), Promise.all([`400 40px '${now.text}'`, "400 40px 'IBM Plex Mono'" /* it stands behind the text of every theme, for signs that the first face lacks */, ...now.weights.map((w) => `${w} 40px '${now.label}'`), ...(now.cuts ?? []), ...(now.title ? [400, 700].map((w) => `${w} 40px '${now.title}'`) : [])].map((f) => document.fonts.load(...[f].flat())))); // a cut may say with which letters: files that hold only some of them are else not read

// ---- Japanese, Chinese and Korean. These faces are large, so they lie beside the page (fonts/<theme>/, or the folder that `east` names) and are only read when such letters first appear. Until
// then, and in scenes without their own, the system's faces are used, the right one for the language.
// The two largest lie in two pieces (art/fonts/split.py): the letters of every day, and the rare ones, which are read only when one of them stands in the text. RARE false: a page that does not bring them (website/build.mjs).
const RARE = true, FILES = { "Zen Maru": [["zen-maru-ja-500.woff2", "100 599"], ["zen-maru-ja-700.woff2", "600 900"]], "Zen Maru Rare": [["zen-maru-ja-rare-500.woff2", "100 599"], ["zen-maru-ja-rare-700.woff2", "600 900"]], "Rounded Han": [["han-rounded-500.woff2", "100 900"]], "Rounded Han Rare": [["han-rounded-rare-500.woff2", "100 900"]], "Jua K": [["jua-ko-400.woff2", "100 900"]], "Code J": [["mplus-code-ja-400.woff2", "100 900"]] };
const OWN = { ja: ["Zen Maru", "Zen Maru Rare", "Rounded Han", "Rounded Han Rare", "Jua K"], zh: ["Rounded Han", "Rounded Han Rare", "Jua K"], ko: ["Jua K", "Rounded Han", "Rounded Han Rare"] }, EVEN = { ...OWN, ja: ["Code J", "Rounded Han", "Rounded Han Rare", "Jua K"] };
// Which letters are those of every day: the browser knows the old character sets, so no list has to be brought along. The same ones as in art/fonts/split.py.
const HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u{20000}-\u{323af}]/u, HALF = [[0xa1, 0xfe]], table = (name, from, to, cols = HALF) => { const read = new TextDecoder(name), all = []; for (let a = from; a <= to; a++) for (const [x, y] of cols) for (let b = x; b <= y; b++) all.push(...read.decode(new Uint8Array([a, b]))); return all; };
let sets; const daily = () => { if (!sets) { const jis1 = table("euc-jp", 0xb0, 0xcf); sets = { jis1: new Set(jis1), jis: new Set([...jis1, ...table("euc-jp", 0xd0, 0xf4)]), han: new Set([...jis1, ...table("gbk", 0xb0, 0xf7), ...table("big5", 0xa4, 0xc6, [[0x40, 0x7e], ...HALF])]) }; } return sets; };
const beyond = (text, set) => { for (const s of text) if (HAN.test(s) && !set.has(s)) return true; return false; };
/** The faces that a text in this language needs, the first one first. */
export const facesFor = (text, lang, even = false) => { if (lang === "ko") return ["Jua K"]; const d = daily(), han = () => ["Rounded Han", ...(beyond(text, d.han) ? ["Rounded Han Rare"] : [])]; if (lang === "zh") return han(); return [even ? "Code J" : "Zen Maru", ...(!even && beyond(text, d.jis1) ? ["Zen Maru Rare"] : []), ...(beyond(text, d.jis) ? han() : [])]; };
const SYSTEM = { ja: ["Hiragino Maru Gothic ProN", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP"], zh: ["PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC"], ko: ["Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR"] };
const LIGHT = "Hiragino Maru Gothic ProN"; // it has no heavy cut
const asked = new Set(), told = new Set(); let version = 0;
/** Counts up when a face has arrived: what was measured or drawn before is out of date. */
export const fontVersion = () => version, onFonts = (fn) => { told.add(fn); return () => told.delete(fn); };
const arrived = () => { version++; for (const fn of told) fn(); };
// The faces of the page itself: one that nothing asked for before its first letter comes late, and that letter stands in another face until it is written again.
const seen = new WeakSet(); let soon = 0;
const watch = () => { for (const face of document.fonts) if (!seen.has(face)) { seen.add(face); if (face.status !== "loaded") face.loaded.then(() => { soon ||= setTimeout(() => { soon = 0; arrived(); }, 20); }, () => {}); } };
const read = async (name, i) => {
  const [file, weight] = FILES[name][i], id = `${name} ${i}`; if (asked.has(id)) return; asked.add(id);
  try { const face = new FontFace(name, `url("${new URL(`fonts/${now.east === true ? theme : now.east}/${file}`, location.href)}")`, { weight }); await face.load(); document.fonts.add(face); arrived(); } catch { /* the system's face stays */ }
};
/** Asks for the faces that a text needs, and for no others. */
const need = (text, lang, even, weight) => { if (!now.east || !globalThis.document) return; for (const name of facesFor(text, lang, even)) if (RARE || !name.endsWith(" Rare")) read(name, weight >= 600 && FILES[name][1] ? 1 : 0); };
const stack = (lang, even, heavy) => { const k = `${lang}${even}${heavy}`; if (!stacks.has(k)) stacks.set(k, [...(now.east ? (even ? EVEN : OWN)[lang] : []), ...((!even && now.system) || SYSTEM)[lang].filter((n) => !heavy || n !== LIGHT)].map((n) => `"${n}"`).join(", ")); return stacks.get(k); };
/** The font of a canvas with the faces of a language behind the Latin one. */
const withEast = (font, lang, text) => { const even = /monospace$/.test(font), weight = +(/^(?:italic )?(\d00) /.exec(font)?.[1] ?? (/^(?:italic )?bold /.test(font) ? 700 : 400)); need(text, lang, even, weight); return font.replace(/, ?(sans-serif|serif|monospace)$/, (m) => `, ${stack(lang, even, weight >= 650)}${m}`); };

/** Teaches a canvas to write every language: the right shapes for the message, and in an even face two columns for every wide letter, so that code lines up.
 *  tongue(): the language of the whole message, where the caller knows it. */
export function polyglot(c, tongue = () => null) {
  const own = { fillText: c.fillText.bind(c), strokeText: c.strokeText.bind(c), measureText: c.measureText.bind(c) }, within = (t, run) => { const was = c.font, lang = tongue() || langOf(t); c.direction = "ltr"; if (lang) c.font = withEast(was, lang, t); const out = run(/monospace$/.test(was)); if (lang) c.font = was; return out; };
  const step = () => own.measureText("m").width, wide = (t, even) => (even ? columns(t) * step() : own.measureText(t).width);
  for (const name of ["fillText", "strokeText"]) c[name] = (text, x, y, ...more) => {
    const t = String(text); if (plain(t)) return own[name](t, x, y, ...more);
    within(t, (even) => {
      if (!even) return own[name](t, x, y, ...more); const w = step(), align = c.textAlign; let at = align === "right" ? x - wide(t, true) : align === "center" ? x - wide(t, true) / 2 : x, run = ""; c.textAlign = "left";
      const flush = () => { if (run) { own[name](run, at, y); at += run.length * w; run = ""; } }; for (const s of graphemes(t)) { if (plain(s)) { run += s; continue; } flush(); const room = columns(s) * w; own[name](s, at + (room - own.measureText(s).width) / 2, y); at += room; } flush(); c.textAlign = align;
    });
  };
  c.measureText = (text) => { const t = String(text); return plain(t) ? own.measureText(t) : within(t, (even) => (even ? { width: wide(t, true) } : own.measureText(t))); }; return c;
}
