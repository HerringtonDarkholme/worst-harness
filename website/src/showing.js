// What a world does best shows itself once, two seconds after it can be seen, and goes again by itself. Then, at five seconds, comes the light at the switch (agent.js).
//   const showing = createShowing({ game, script, still, words })   words(): somebody is writing, or a list is open that is theirs
//   showing.begin(world)   the world can be seen now     showing.update(dt)     showing.touch()   somebody pressed, typed or dragged: nothing opens any more, and what is open is theirs
//   showing.on       its first seconds: no request, no plan and no question comes from the script, and no other sentence (agent.js)
//   showing.seen     s after which the part could be seen, or null: for check/showing.mjs
// Only the controls and the movements that the world has anyway are used. A part: at, when it begins, so that it can be seen at two seconds; go(), what happens; seen(), is it there?; done(), it closes again after STAY; over, it would lie over an open request, so then it does not come.
const QUIET = 8, STAY = 5.5, theme = () => window.skin.theme;

export function createShowing({ game, script, still = false, busy = () => false }) {
  const s = () => game.state, PARTS = {
    // the screen of the subagents rises out of the dash as soon as one works, and sinks again when the last one is done
    cockpit: { at: 1.55, go: () => script.scouts(), seen: () => theme().parts.lift.at > 0.6 },
  };
  let world = null, part = null, t = 0, state = "", free = true, since = 0, seen = null;
  const close = () => { if (state === "open" && free) part.done?.(); state = "over"; };
  return {
    get on() { return !!world && t < QUIET; }, get seen() { return seen; }, get state() { return state; }, get world() { return world; }, parts: PARTS,
    begin(name) { world = name; part = PARTS[name] ?? null; t = 0; free = true; seen = null; state = part ? "waits" : "over"; }, /** It is left. */ end() { if (world) close(); world = null; },
    touch() { free = false; if (state === "waits") state = "over"; },
    update(dt) {
      if (!world) return; t += dt; if (state === "waits" && t >= part.at) { if (busy() || (part.over && (s().gate || s().plan || s().ask))) state = "over"; else { state = "open"; since = t; part.go(); } }
      if (state === "open") { if (seen === null && part.seen()) { seen = t; since = t; } part.update?.(t - since, dt); if (t - since > STAY) close(); }
    },
  };
}
