// Connects the skin to a real Claude Code session, through server/ on this computer.
// The server already speaks the events of core.js; this file sends them to the core and the person's choices back.
// The demo's stage directions (strike, summon, chant, hurt, scry, gate, ask) mean nothing to a real agent.
const ACTIONS = new Set(["order", "answer", "march", "pick", "interrupt", "rest", "model", "effort", "mode", "haste", "plan", "tasks", "usage", "diff", "rewind", "resume", "fresh", "files", "form", "mcp", "now", "recall", "background", "killAgents", "visit", "stopAgent", "stopShell", "output", "think", "history", "editor", "look", "exit"]);
// A key pressed for something else must not approve a request that appears under the finger.
const SETTLE_MS = 350;

export const isLive = () => new URLSearchParams(location.search).has("token");

export function createLive(game) {
  const url = `${location.origin.replace("http", "ws")}/ws?token=${encodeURIComponent(new URLSearchParams(location.search).get("token"))}`;
  let socket, retry = 500, ended = false, shownAt = 0;
  const tell = (act, payload = {}) => {
    if (socket?.readyState === WebSocket.OPEN) return socket.send(JSON.stringify({ act, payload }));
    if (act === "order" || act === "resume" || act === "fresh") game.send({ type: "notice", level: "error", text: `Not connected, so ${act === "order" ? "your message was not sent" : "the session was not changed"}.` });
  };
  const connect = () => {
    socket = new WebSocket(url);
    socket.onmessage = ({ data }) => {
      for (const e of JSON.parse(data).events) {
        if (e.type === "gate.ask" || e.type === "plan.show" || e.type === "ask" || e.type === "form" || e.type === "link") shownAt = performance.now();
        if (e.type === "connection") { ended = e.state === "ended"; if (e.state === "live") retry = 500; }
        game.send(e);
      }
    };
    socket.onclose = () => {
      if (ended) return;
      if (game.state.connection !== "lost") game.send({ type: "connection", state: "lost", detail: "Lost the connection to night-shift. Is it still running?" });
      setTimeout(connect, retry); retry = Math.min(8000, retry * 2);
    };
  };

  game.act = (name, payload = {}) => {
    const s = game.state;
    if (name === "fight") return tell("sync"); // the theme is ready and wants the story so far
    if (!ACTIONS.has(name)) return;
    // While a question is open, typed words are the answer to it.
    if (name === "order" && s.ask) { name = "pick"; payload = { text: payload.text }; } // pictures cannot be an answer
    const open = { answer: s.gate, march: s.plan, pick: s.ask, form: s.form ?? s.link }[name];
    if (open === undefined) return tell(name, payload);
    if (!open || performance.now() - shownAt < SETTLE_MS) return;
    tell(name, { ...payload, id: open.id });
  };
  game.send({ type: "connection", state: "connecting" });
  connect();
  return {
    get playing() { return game.state.working; }, shown() { shownAt = performance.now(); }, // what waits for an answer has only now come into sight
    update() {}, // events arrive on their own
  };
}
