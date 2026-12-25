import { createDesk } from "./desk.js";
import { serve } from "./web.js";

export async function start({ cwd, root, port = 0, agent, model, language, addition, args, open, theme, demo, film, onExit = () => {} }) {
  if (demo || film) return serve({ root, port, demo, film });
  let web;
  const desk = await createDesk({ cwd, agent, model, language, addition, args, open, theme, onExit, broadcast: (events) => web?.broadcast(events) });
  try {
    web = await serve({
      root, port,
      onConnect: (send) => { send(desk.snapshot()); desk.refresh(); },
      onAct: (name, payload, send) => (name === "sync" ? send(desk.snapshot()) : desk.act(name, payload, send)),
    });
  } catch (error) { desk.close(); throw error; }
  return { url: web.url, once: web.once, close() { desk.close(); web.close(); } };
}
