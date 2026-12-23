// What she wears. Only the rules are here: no picture, no page. The clothes say which model answers, what lies on her head how much effort it takes; both stand in
// words on the plate as well, so they are never the only sign.
//
//   by model      Opus the canonical dress, Sonnet the coat, Haiku the maple kimono, Fable the cloak; every other model the canonical dress
//   a new day     one of the six everyday outfits, from a shuffled bag. A day of the story begins with the first session of a calendar day and with every
//                 finished compaction. A change of model shows that model's clothes until the next day begins
//   always one    chosen by hand
export const OUTFITS = { dress: "Shop dress", maple: "Kimono", haiku: "Yukata", sonnet: "Coat", fable: "Cloak", robe: "Amber robe", red: "Red gown" };
export const EVERYDAY = ["dress", "maple", "haiku", "sonnet", "fable", "robe"], CHOICES = ["model", "day", ...Object.keys(OUTFITS)], GLASSES = ["effort", "always", "never"];
export const outfitOf = (model = "") => ({ haiku: "maple", sonnet: "sonnet", fable: "fable" })[/\b(haiku|sonnet|fable)\b/i.exec(`${model}`.replace(/[-_\d.]+/g, " "))?.[1].toLowerCase()] ?? "dress"; // "haiku" is the yukata: it was hers before the kimono, and what is remembered keeps its name
export const accessoryOf = (effort, outfit) => (outfit === "red" ? "crown" : { minimal: "low", none: "low", low: "low", xhigh: "goggles", max: "sun", ultra: "sun" }[`${effort ?? ""}`.toLowerCase()] ?? null); // null: the flower of the sprite itself
export const glassesOn = (setting, effort) => (setting === "always" ? true : setting === "never" ? false : /^(high|xhigh|max|ultra)$/i.test(effort ?? ""));

const calendar = (() => { try { return new Intl.DateTimeFormat("en-u-ca-chinese", { month: "numeric", day: "numeric" }); } catch { return null; } })();
/** The two feasts of the Chinese calendar, from the computer itself: from the eve of the new year to its third day, and the full moon of the eighth month. The eve
 *  counts for its own sake, and because the computer is a day late in years like 2027, when the new moon comes minutes before midnight in Beijing. */
export function feast(date) { if (!calendar) return null; const of = (d) => { const p = Object.fromEntries(calendar.formatToParts(d).map((x) => [x.type, x.value])); return [p.month, +p.day]; }, [m, d] = of(date), [m1, d1] = of(new Date(+date + 864e5)); return (m === "1" && d <= 3) || (m1 === "1" && d1 === 1) ? "red" : m === "8" && d === 15 ? "robe" : null; }
const dayOf = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** store: {get(), set(text)}, what is remembered. roll(): 0 .. 1. today(): a Date. */
export function createWardrobe({ store, roll = Math.random, today = () => new Date() }) {
  let d = { choice: "model", glasses: "effort", day: "", worn: "", bag: [], goal: "", instead: "" }; try { const had = JSON.parse(store.get() ?? "{}"); for (const k of Object.keys(d)) if (typeof had[k] === typeof d[k] && Array.isArray(had[k]) === Array.isArray(d[k])) d[k] = had[k]; } catch { /* nothing remembered */ }
  if (!CHOICES.includes(d.choice)) d.choice = "model"; if (!GLASSES.includes(d.glasses)) d.glasses = "effort"; d.bag = d.bag.filter((n) => EVERYDAY.includes(n)); if (d.worn && !OUTFITS[d.worn]) d.worn = "";
  const keep = () => { try { store.set(JSON.stringify(d)); } catch { /* a private window forgets */ } };
  const shuffled = () => { const m = today().getMonth(), more = m >= 5 && m <= 7 ? ["haiku"] : m >= 8 && m <= 10 ? ["sonnet", "maple"] : m === 11 || m <= 1 ? ["sonnet"] : [], l = [...EVERYDAY, ...more]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }; // the yukata comes more often in summer, the kimono with its maple leaves in autumn, the coat in autumn and winter
  // The next one of the bag that is not what she wears. It stays in the bag until the day begins.
  const next = () => { if (!d.worn) return "dress"; if (!d.bag.some((n) => n !== d.worn)) d.bag = [...d.bag, ...shuffled()]; return d.bag.find((n) => n !== d.worn); };
  const dawn = () => { const to = next(), i = d.bag.indexOf(to); if (i >= 0) d.bag.splice(i, 1); d.worn = to; d.day = dayOf(today()); d.instead = ""; keep(); };
  return {
    get choice() { return d.choice; }, set choice(c) { if (CHOICES.includes(c)) { d.choice = c; if (c === "day" && d.day !== dayOf(today())) dawn(); keep(); } }, get glasses() { return d.glasses; }, set glasses(g) { if (GLASSES.includes(g)) { d.glasses = g; keep(); } },
    /** A session begins. A new calendar day is a new day of the story too; on the same day everything stays. id: which session, for the gown of a goal. */
    session(id) { if (d.goal && d.goal !== `${id}`) d.goal = ""; if (d.day !== dayOf(today())) dawn(); else keep(); },
    /** The conversation was compacted. */ compacted() { dawn(); }, /** What a compaction would bring, to have the picture ready. */ peek() { return d.choice === "day" && !d.goal ? feast(today()) ?? next() : null; },
    /** The person or the agent went to another model. */ model(name) { d.instead = outfitOf(name); keep(); }, /** A goal was reached: the red gown to the end of this session. */ goal(id) { d.goal = `${id}`; d.instead = ""; keep(); },
    /** What she wears now. */ wears(model) { if (d.choice === "model") return outfitOf(model); if (d.choice !== "day") return d.choice; return d.instead || (d.goal ? "red" : feast(today()) ?? (d.worn || "dress")); },
  };
}
