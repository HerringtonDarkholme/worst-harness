// What can be seen of the agent when the page is not in sight: the title of the tab, and a message of the system for those who switched it on ("/notify", or in the menu).
//   setTitle(text)         the title that the theme gives the page
//   watch(event, state)    from the harness, for every event
//   notify.on              whether messages are switched on       notify.set(on) -> a sentence for the person
const KEY = "night-shift.notify", page = globalThis.document; let base = page?.title ?? "", mark = "", on = false, done = "";
try { on = globalThis.localStorage?.getItem(KEY) === "on"; } catch { /* no memory in this browser */ }
const allowed = () => globalThis.Notification?.permission === "granted", away = () => !!page && (page.hidden || page.hasFocus?.() === false);
/** The title: what it says of the agent stands first, a narrow tab shows no more. */
export const titleOf = (mark, base) => (mark ? `${mark} · ${base.split(":")[0]}` : base);
const write = () => { if (page) page.title = titleOf(mark, base); };
export const setTitle = (text) => { base = text; write(); };
/** What the agent needs or did, in two or three words, or "". `last`: how the last turn ended while nobody looked. */
export const signOf = (s, last = "") => (s.gate || s.plan || s.ask || s.form || s.link ? "Waiting for you" : s.connection === "lost" || s.connection === "ended" ? "Not connected" : s.working ? "" : last);
const message = (s) => { // the kind of request, never what stands in the conversation: a message can appear on a locked screen
  if (!on || !allowed() || !away()) return; const body = s.gate ? `It asks to use ${s.gate.tool}.` : s.plan ? "A plan is ready." : s.ask ? "It has a question." : s.form || s.link ? "A tool server asks for something." : "";
  try { const n = new Notification(mark, { body, tag: "night-shift" }); n.onclick = () => { globalThis.focus?.(); n.close(); }; } catch { /* the system does not show any */ }
};
export const watch = (e, s) => {
  if (e.type === "prompt" || e.type === "turn.start" || e.type === "reset") done = ""; else if (e.type === "turn.end" && !e.replay && away() && e.reason !== "interrupted") done = e.reason === "error" ? "Stopped, error" : "Done";
  const next = signOf(s, done); if (next === mark) return; mark = next; write(); if (mark && !e.replay) message(s);
};
const seen = () => { if (away() || !done) return; if (mark === done) { mark = ""; write(); } done = ""; };
page?.addEventListener?.("visibilitychange", seen); globalThis.addEventListener?.("focus", seen);
export const notify = {
  get on() { return on && allowed(); },
  async set(to) {
    if (to && !globalThis.Notification) return "This browser has no messages of the system."; if (to && !allowed() && (await Notification.requestPermission()) !== "granted") return "The browser does not let the page send messages. Its settings for this page can change that.";
    on = !!to; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* only for this visit */ } return on ? "A message of the system comes when the agent waits or is done and this page is not in sight." : "No more messages of the system.";
  },
};
