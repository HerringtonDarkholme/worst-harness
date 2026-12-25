// What a world does best shows itself once, two seconds after it can be seen, and goes again by itself. Then, at five seconds, comes the light at the switch (agent.js).
//   const showing = createShowing({ game, script, still, words })   words(): somebody is writing, or a list is open that is theirs
//   showing.begin(world)   the world can be seen now     showing.update(dt)     showing.touch()   somebody pressed, typed or dragged: nothing opens any more, and what is open is theirs
//   showing.on       its first seconds: no request, no plan and no question comes from the script, and no other sentence (agent.js)
//   showing.seen     s after which the part could be seen, or null: for check/showing.mjs
// Only the controls and the movements that the world has anyway are used. A part: at, when it begins, so that it can be seen at two seconds; early(), lead seconds after the crossing into it has begun, for what has a way to go; ahead(), in every picture from there to the end of the crossing; go(), what happens; seen(), is it there?; past(), it is over; done(), it closes again: when it is over, or else after STAY. always: it belongs to nobody, and ends in any case. menu: every world puts its switch away while a menu is open, so it shuts just before the light; over, it would lie over an open request, so then it does not come.
const QUIET = 8, STAY = 5.5, SHUT = 4.45, TALL = 16.5, theme = () => window.skin.theme; // TALL: rows of the glass in Falling Blocks (themes/blocks/plan.js)

export function createShowing({ game, script, still = false, busy = () => false }) {
  const runs = (name) => [...s().tools.values()].some((c) => c.name === name && !c.by), hear = (type) => theme().sound?.event({ type }), s = () => game.state, PARTS = {
    // the screen of the subagents rises out of the dash as soon as one works, and sinks again when the last one is done
    cockpit: { at: 1.55, go: () => script.scouts(), seen: () => theme().parts.lift.at > 0.6 },
    // many pieces fall at once, the gaps close, the lowest rows shine and go, and the stack fills up again. That is its end
    blocks: { at: 0.5, go() { const w = theme().wells; this.level = w.level; this.went = false; w.rain = true; w.compact(true); }, seen() { return !!theme().wells.clearing || (still && this.went); } /* without movement the rows are gone in one picture */, past() { const w = theme().wells; return !w.clearing && this.level * TALL - w.height < 0.7; }, update() { const w = theme().wells; if (!this.went && !still && t > 1.15) for (const p of w.air) if (!p.at) { p.ends = true; if (p.top !== undefined) p.out = true; else if (!p.down && !p.stays && p.y === p.rests) p.down = 1.86; else if (!p.down) { p.v = 26; p.rests = p.y; } else p.down = Math.max(p.down, 1.86); } /* the clearing waits for whatever is in the air: it drops at once, and what does not stay fades, or it would hang there when the rows are gone */ if (!this.went && t > (still ? 1.65 : 1.85)) { const rows = Math.ceil(w.height), go = Math.min(3, Math.max(1, rows - 1)); this.went = true; w.compact(false, (rows - go) / TALL); } if (seen !== null && !w.clearing && w.level < this.level) w.level = this.level; }, always: true, done() { const w = theme()?.wells; if (!w) return; if (!this.went) w.compact(false, null); w.rain = false; if (w.level < this.level) w.level = this.level; } },
    // the musicians come on, each on a screen of his own, and the light breaks into their colours
    encore: { at: 1.5, go: () => script.scouts(), seen: () => theme().crew.length > 1 },
    // small trains are on their way already, spread over their line, each with its name, and the board flaps over to the tests
    town: { lead: 0, early: () => script.scouts(), ahead() { let i = 0; for (const g of theme().stage?.train?.crew.values() ?? []) { if (!g.on && !g.home) { g.on = true; g.s = [9.2, 4.6, 0][i % 3]; } i++; } }, at: 1.8, go: () => script.trial(3), seen: () => runs("Bash") && t - since > 0.2 && [...theme().stage.train.crew.values()].some((g) => g.units.some((w) => w.seen)) },
    // the tests run and one fails: the circle of runes breaks in red, the room shakes and dust comes down. The second run closes in gold
    tower: { at: 1.05, go() { this.red = false; script.trial(1, () => { this.red = true; }); }, seen() { return this.red; } },
    // robins come down on the bough, one for each subagent, and the woodpecker runs the tests
    tree: { at: 1.6, go: () => { script.scouts(); script.trial(5); }, seen: () => theme().parts.tags.boxes.length > 1 },
    // the card is laid on the paper with its cover up, and opens
    kitchen: { at: 1.7, over: true, menu: true, go: () => { hear("swipe"); theme().menu.toggle(true); }, seen: () => theme().menu.open && t - since > 0.13, done: () => { if (theme().menu.open) { hear("swipe"); theme().menu.toggle(false); } } },
    // the animals walk in from the beach, each with its name
    pixel: { lead: 0, early: () => script.scouts(), at: 0, go() {}, seen: () => theme().herd.tags.filter((a) => a.id && a.x > a.from && a.x < innerWidth * devicePixelRatio).length > 1 },
    // a sonar ring goes out through the water and comes back, and the subagents shine on the round table
    abyss: { at: 1.6, go: () => { script.search(3); script.scouts(); }, seen: () => runs("WebSearch") && t - since > 0.4 },
    // the menu opens, the slider goes to another model, and she puts on its clothes
    season: { at: 1.9, over: true, menu: true, go() { this.dressed = false; hear("paper"); theme().hud.toggle(true); }, seen: () => theme().hud.open, update(at) { if (at > 0.7 && !this.dressed && free) { this.dressed = true; game.send({ type: "loadout", model: s().loadout.model === "Opus" ? "Sonnet" : "Opus" }); } }, done: () => { if (theme().hud.open) { hear("paper"); theme().hud.toggle(false); } } },
  };
  const held = (p) => still && !!p?.early && !p.at; /* without movement nobody has a way to go: they are there at once, so they come at two seconds */
  let world = null, mine = null, next = null, part = null, t = 0, state = "", free = true, since = 0, seen = null;
  const close = () => { if (state === "open" && mine === theme() && (free || part.always)) part.done?.(); state = "over"; };
  return {
    get on() { return !!world && t < QUIET; }, get seen() { return seen; }, get state() { return state; }, get world() { return world; }, parts: PARTS,
    /** The way into it has begun: what comes from far sets off already */ coming(name) { if (!held(PARTS[name])) next = { name, t: 0, gone: false }; },
    begin(name) { const gone = next?.name === name && next.gone; next = null; if (PARTS[name]?.early && !gone && !held(PARTS[name])) PARTS[name].early(); /* it is here at once: a first world, or no movement */ world = name; mine = theme(); part = PARTS[name] ?? null; t = since = 0; free = true; seen = null; state = part ? "waits" : "over"; }, /** It is left. */ end() { if (world) close(); world = null; },
    touch() { free = false; if (state === "waits") state = "over"; },
    update(dt) {
      if (next && !next.gone && PARTS[next.name]?.lead <= (next.t += dt) && !busy()) { next.gone = true; PARTS[next.name].early(); }
      if (next?.gone) PARTS[next.name].ahead?.();
      if (world && mine !== theme()) { state = "over"; world = null; } /* it is left already: its things are gone, and those of the next world are others */
      if (!world) return; t += dt; if (state === "waits" && t >= (held(part) ? 1.9 : part.at) && script.session) { /* no session yet: without movement a first world is there before its first job */ if (busy() || (part.over && (s().gate || s().plan || s().ask))) state = "over"; else { state = "open"; since = t; if (held(part)) part.early(); part.go(); } }
      if (state === "open") { if (seen === null && part.seen()) { seen = t; since = t; } part.update?.(t - since, dt); if (seen !== null && part.past?.()) close(); else if (part.menu ? t > SHUT : t - since > STAY) close(); }
    },
  };
}
