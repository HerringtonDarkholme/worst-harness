// Plays the film of a finished session (--film). The server has made it (server/film.js): events of core.js with their times, and no word that the person did not ask for.
// It takes the place of the demo. Nothing can be answered here and nothing is running: what a person does changes nothing, except that the film begins when the theme does.
//   #blocks-film   the address of it. `skin.film` is { time, length, over }, for a recorder
export const isFilm = () => /-film$/.test(globalThis.location?.hash ?? "") && /^https?:$/.test(location.protocol);

export function createFilm(game) {
  let film = null, time = -1, next = 0, begun = false; const asks = new Set(["order", "goal", "now", "answer", "form", "pick"]);
  fetch("film.json").then((r) => { if (!r.ok) throw new Error("The film could not be read. Start it again from the terminal."); return r.json(); }).then((f) => { film = f; }, (e) => game.send({ type: "notice", level: "error", text: e.message }));
  game.act = (name) => { if (name === "fight") begun = true; else if (asks.has(name)) game.send({ type: "notice", level: "info", text: "This is only the film of a session. No agent is running." }); return false; };
  /** What the last picture waits for is over: it comes now. */ game.last = () => { const i = (film?.events.length ?? 0) - 1; if (i > 0 && next === i) time = Math.max(time, film.events[i][0]); };
  const agent = {
    get playing() { return !!film && time < film.length; }, get time() { return Math.max(0, time); }, get length() { return film?.length ?? 0; }, get over() { return !!film && time >= film.length; },
    update(dt) { if (!film || !begun) return; time = Math.max(0, time) + dt; while (next < film.events.length && film.events[next][0] <= time) { const e = film.events[next++][1]; game.send(e.card ? { ...e, card: { ...film.card, ...e.card } } : e); } },
  };
  return agent;
}
