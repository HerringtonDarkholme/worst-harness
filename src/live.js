// Connects the skin to a real Claude Code session, through server/ on this computer.
// The server already speaks the events of core.js; this file sends them to the core and the person's choices back.
// game.act returns false when something was not sent. What the person wrote then stays where it is, and a notice says why.
import { frontOf, sameFront } from "./engine/front.js";

// The demo's stage directions (strike, summon, chant, hurt, scry, gate, ask) mean nothing to a real agent.
const ACTIONS = new Set(["full", "order", "answer", "march", "pick", "interrupt", "rest", "model", "effort", "mode", "haste", "plan", "tasks", "usage", "diff", "rewind", "resume", "fresh", "files", "form", "mcp", "now", "recall", "background", "killAgents", "visit", "stopAgent", "stopShell", "output", "think", "history", "editor", "look", "exit"]);
// A key pressed for something else must not approve a request that appears under the finger.
const SETTLE_MS = 350;
const LOST = { full: "nothing was opened", order: "your message was not sent", now: "your message was not sent", answer: "your answer was not sent", march: "your answer was not sent", pick: "your answer was not sent", form: "your answer was not sent", resume: "the session was not changed", fresh: "the session was not changed" };
const QUIET = new Set(["sync", "look", "history", "files", "visit"]); // the page asks for these by itself

// The token comes with the address or lies in the store of this page, which belongs to this address and port alone. It does not stay in the address.
const KEY = "night-shift.token", stored = () => { try { return globalThis.localStorage?.getItem(KEY) ?? null; } catch { return null; } };
export const tokenOf = () => {
  if (new URLSearchParams(location.search).has("demo")) return null; // a page that only shows itself (worst-harness --demo)
  const given = new URLSearchParams(location.search).get("token"); if (!given) return /^https?:$/.test(location.protocol ?? "") ? stored() : null;
  try { globalThis.localStorage.setItem(KEY, given); const rest = new URLSearchParams(location.search); rest.delete("token"); if (stored() === given) history.replaceState(history.state, "", `${location.pathname}${rest.size ? `?${rest}` : ""}${location.hash}`); } catch { /* without a store it stays in the address, so that a reload still works */ }
  return given;
};
export const isLive = () => !!tokenOf();

export function createLive(game) {
  const url = `${location.origin.replace("http", "ws")}/ws?token=${encodeURIComponent(tokenOf())}`;
  let socket, retry = 500, ended = false, met = false, front = null, shownAt = 0;
  // From here on what waits on top is in sight: after it came, after another one before it is gone, and after a change of theme.
  const watch = () => { const f = frontOf(game.state); if (!sameFront(f, front)) shownAt = performance.now(); front = f; };
  const tell = (act, payload = {}) => {
    const over = ended && LOST[act] && act !== "resume" && act !== "fresh"; if (socket?.readyState === WebSocket.OPEN && !over) { socket.send(JSON.stringify({ act, payload })); return true; }
    if (!QUIET.has(act)) game.send({ type: "notice", level: "error", text: `${over ? "The session has ended" : "Not connected"}, so ${LOST[act] ?? "nothing was changed"}.` }); return false;
  };
  const connect = () => {
    socket = new WebSocket(url);
    socket.onopen = () => { met = true; };
    socket.onmessage = ({ data }) => {
      for (const e of JSON.parse(data).events) {
        if (e.type === "connection") { ended = e.state === "ended"; if (e.state === "live") retry = 500; }
        game.send(e); watch();
      }
    };
    socket.onclose = () => {
      if (ended) return;
      if (game.state.connection !== "lost") game.send({ type: "connection", state: "lost", detail: met ? "Lost the connection to worst-harness. Is it still running?" : "No connection to worst-harness. If it is running, open a new address from the terminal." });
      setTimeout(connect, retry); retry = Math.min(8000, retry * 2);
    };
  };

  game.act = (name, payload = {}) => {
    const s = game.state;
    if (name === "fight") return tell("sync"); // the theme is ready and wants the story so far
    if (!ACTIONS.has(name)) return;
    // While a question is open, typed words are the answer to it.
    if (name === "order" && s.ask) { name = "pick"; payload = { text: payload.text }; }
    const open = { answer: [s.gate], march: [s.plan], pick: [s.ask], form: [s.form, s.link] }[name]; if (!open) return tell(name, payload);
    watch(); const of = open.find((x) => x && (payload.id === undefined || x.id === payload.id)); if (!of) return false;
    if (performance.now() - shownAt < SETTLE_MS) { if (payload.text || payload.comment || Object.keys(payload.values ?? {}).length) game.send({ type: "notice", level: "info", text: "That question had only just come, so nothing was sent. Your words are still here." }); return false; }
    return tell(name, { ...payload, id: of.id });
  };
  game.send({ type: "connection", state: "connecting" });
  connect();
  return {
    get playing() { return game.state.working; }, shown() { shownAt = performance.now(); }, // what waits for an answer has only now come into sight
    update() { watch(); }, // events arrive on their own
  };
}
