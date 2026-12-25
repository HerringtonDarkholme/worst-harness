// What a hand hears. One small vocabulary for the controls of all worlds, so that none of them can stay silent unnoticed (test/hands.test.mjs).
//
//   press    a key, a plate: something was asked for          open, close   a menu, a list, a folded call
//   step     one notch further, in a list or on a scale       switch        something is set to another state
//   choose   one of several is taken                          back          the way back; what was given comes back
//   send     words leave the prompt                           answer        Allow, Always, Deny: { choice }
//   stop     the agent is stopped                             refuse        this cannot be used now: dull and soft
//   roll     the conversation is scrolled: nearly nothing
//
// The engine says them as events: `hand.press`, `hand.open` … The keys of the prompt stay `key`. A world gives each its own material in its score:
//   export const score = withHands({ sfx: {…}, … }, { press(k, e, s) {…}, open(k) {…}, … })
// What it leaves out is taken from the nearest one that it has, last from its `click`. The older names (click, notch, set, allow, deny, stop, prompt) go on working as they are.
//
// One action has one sound. Several parts of the program may speak for the same press (the world, the harness, the list that closes): the first is heard, the others are not.
// What the agent sends back a moment later for the same press (the mode is set, the prompt is there) is not heard a second time either.
export const HANDS = ["press", "open", "close", "step", "switch", "choose", "back", "refuse", "send", "answer", "stop", "roll"];
/** Where a missing one is taken from: another one, or an event of the world */
const NEAR = { press: ["=click"], open: ["press"], close: ["back", "open"], step: ["=notch", "press"], switch: ["=set", "press"], choose: ["press"], back: ["press"], refuse: ["press"], send: ["=prompt", "press"], stop: ["=interrupt", "=stop", "press"], roll: [] };
/** What the world would sound for the echo of the same press */
const ECHO = { send: ["prompt", "queue"], choose: ["prompt", "queue", "set", "loadout"], answer: ["allow", "deny", "gate.answer", "plan.end", "click"], stop: ["stop", "interrupt"], switch: ["set", "loadout"], step: ["set", "loadout"], press: ["set", "loadout"] };
/** What was heard last, for each kit */ const last = new WeakMap();
const OLD = ["click", "notch", "set"], ROWS = new Set(["step", "notch", "roll"]), SAME = 0.06, LATER = 1.5;
/** Least seconds between two of a kind */ const GAPS = { "hand.step": 0.045, "hand.roll": 0.13, "hand.refuse": 0.1, key: 0.035 };

export function withHands(score, own = {}, { gaps = {}, echo = {} } = {}) { // echo: what the world itself says of the same press, when it is not one of the usual names (below)
  const back = { ...ECHO, ...echo }, old = OLD, { sfx } = score, out = { ...sfx }, find = (kind, seen = new Set()) => { if (own[kind]) return own[kind]; if (seen.has(kind)) return null; seen.add(kind); for (const n of NEAR[kind] ?? []) { const f = n[0] === "=" ? sfx[n.slice(1)] : find(n, seen); if (f) return f; } return null; };
  const memory = (k) => { if (!last.has(k)) last.set(k, { t: -9, kind: "", until: -9, echo: [] }); return last.get(k); }, begin = (k, kind) => { const h = memory(k), t = k.now(); if (t - h.t < SAME && !(kind === h.kind && ROWS.has(kind))) return false; h.t = t; h.kind = kind; return true; };
  const hand = (kind, f) => (k, e, s) => { if (kind === "roll") { memory(k).rolled = k.now(); return f(k, e, s); } if (kind === "refuse" && k.now() - (memory(k).rolled ?? -9) < SAME) return; /* it did move */ if (!begin(k, kind)) return; const h = memory(k); h.until = k.now() + LATER; h.echo = [...(back[kind] ?? [])]; f(k, e, s); };
  for (const kind of HANDS) if (kind !== "answer" && (kind !== "send" || own.send)) { const f = find(kind); if (f) out[`hand.${kind}`] = hand(kind, f); }
  // Words that are sent have the voice that the world has for a prompt; while the agent works they wait, and have the one for that.
  if (!own.send) out["hand.send"] = hand("send", (k, e, s) => (sfx[s?.working ? "queue" : "prompt"] ?? find("press"))?.(k, e, s));
  // An answer is heard with the voice that the world has for it, at once and not when the agent has heard of it.
  out["hand.answer"] = hand("answer", (k, e, s) => (own.answer ?? sfx[e.choice === "deny" ? "deny" : "allow"] ?? sfx["gate.answer"] ?? find("press"))?.(k, e, s));
  for (const n of new Set([...Object.values(back).flat(), ...old])) if (sfx[n]) out[n] = (k, e, s) => { const h = memory(k), t = k.now(), i = t < h.until ? h.echo.indexOf(n) : -1; if (i >= 0 && t - h.t < SAME) return; /* the world speaks in the same press */ if (i >= 0) return void h.echo.splice(i, 1); if (old.includes(n) && !begin(k, n)) return; return sfx[n](k, e, s); };
  const key = own.key ?? sfx.key; if (key) out.key = (k, e, s) => { if (k.now() - memory(k).t >= SAME) return key(k, e, s); }; // a prompt that is sent or put aside is not typed as well
  return { ...score, gaps: { ...GAPS, ...score.gaps, ...gaps }, sfx: out };
}

/** What the hand does with each control, by the name it has in harness.act(). What is not here is a press. null: it has its own sound, or none. */
const DOES = {
  open: ["outfits", "album", "log", "crew", "menu", "sessions", "themes", "help", "agents", "shells", "models", "servers", "whole", "full"], switch: ["glasses", "status", "pages", "voice", "subtitles", "mode", "haste", "sound", "notify", "look", "size", "text", "theme"], step: ["effort"],
  choose: ["choice", "outfit", "picture", "pick", "field", "resume", "fresh", "model"], close: ["close"], back: ["back", "home", "rewind", "unqueue"], stop: ["interrupt"], roll: [], none: ["answer", "chat", "menu.stay", "unfold"],
};
const KIND = Object.fromEntries(Object.entries(DOES).flatMap(([kind, l]) => l.map((n) => [n, kind === "none" ? null : kind])));
/** The gesture of a control. listed: a list is open, and the same control closes it */
export const gesture = (name, payload, listed = false) => { if (name === "visit") return payload?.id ? "choose" : "back"; if (name === "pick" && payload?.back) return "back"; if (name === "menu.page") return payload?.page ? "open" : "back"; const kind = name in KIND ? KIND[name] : "press"; return kind === "open" && listed ? "close" : kind; };
/** The same as the type of an event, for sound.event(); null when there is none */
export const handOf = (...a) => { const kind = gesture(...a); return kind && `hand.${kind}`; };

/** What a key did to the lists and to the prompt, told from how they were before and are now: { over, at, menu, text, pictures } */
export const felt = (key, was, is) => {
  const a = was.over || was.menu, b = is.over || is.menu; if (key === "Enter" && a) return "choose"; if (b && !a) return "open"; if (a && !b) return "close"; if (was.over !== is.over) return "open";
  if (was.at !== is.at || (was.menu && /^Arrow(Up|Down)$/.test(key))) return "step"; if (a && /^Arrow(Up|Down)$/.test(key)) return "refuse"; /* the only row */ if (is.pictures < was.pictures) return "back"; if (was.text !== is.text) return /^Arrow/.test(key) ? "step" : "key"; return null;
};
export const createTouch = (sound) => (kind, more) => { if (kind) sound.event({ type: kind === "key" ? "key" : `hand.${kind}`, ...more }); };
