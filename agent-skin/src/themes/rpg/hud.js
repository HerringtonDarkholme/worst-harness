// Everything readable is DOM over the canvas. Labels name the agent feature behind the fiction.
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

const ACTIONS = [
  ["1", "strike", "Strike", "Tool call"], ["2", "summon", "Summon", "Subagent"], ["3", "chant", "Chant", "Background shell"], ["4", "diff", "Reforge", "File edit"],
  ["5", "scry", "Scry", "Web search"], ["6", "gate", "Warden", "Permission"], ["7", "plan", "War map", "Plan mode"], ["8", "hurt", "Wound", "Tool error"], ["9", "rest", "Rest", "Compaction"],
];
const RUNES = [
  ["rest", "Long rest", "/compact"], ["rewind", "Turn back time", "/rewind"], ["model", "Change gem", "/model"], ["effort", "Pour power", "/effort"],
  ["haste", "Haste", "/fast"], ["mode", "Change ward", "Shift+Tab"], ["plan", "War map", "/plan"], ["scry", "Scrying eye", "Web search"],
];

export function createHud({ root, game, audio, project }) {
  const hud = el("div", "hud"), act = (name, payload) => game.act(name, payload);
  root.append(hud);

  // boss, top centre
  const boss = el("section", "boss"), bossName = el("h2"), bossTitle = el("p"), bossBar = el("div", "bar"), bossFill = el("i"), bossLag = el("b");
  bossBar.append(bossLag, bossFill); boss.append(bossName, bossBar, bossTitle); hud.append(boss);

  // quest log and loadout, top corners
  const log = el("section", "log"), logTitle = el("h3", "", "Quest log"), logList = el("ol"); log.append(logTitle, logList); hud.append(log);
  const kit = el("section", "kit"), kitRows = {};
  for (const [key, label, name] of [["model", "Gem", "model"], ["effort", "Power", "effort"], ["mode", "Ward", "permission mode"]]) {
    const b = el("button"); b.type = "button"; b.title = `Change ${name}`; const v = el("strong"); b.append(el("span", "", label), v); b.onclick = () => act(key); kitRows[key] = v; kit.append(b);
  }
  hud.append(kit);

  // foot: orb, dialogue, orb
  const foot = el("footer", "foot");
  const orb = (cls, label, hint) => { const w = el("div", `orb ${cls}`), glass = el("div", "glass"), n = el("strong"), t = el("span", "", label); t.title = hint; glass.append(n); w.append(glass, t); foot.append(w); return { w, glass, n }; };
  const health = orb("health", "Context left", "Health: how much of the context window is free");
  const talk = el("section", "talk"), who = el("h3"), line = el("p"); line.setAttribute("aria-live", "polite");
  const form = el("form"), input = el("input"); input.placeholder = "Give an order"; input.setAttribute("aria-label", "Give an order"); input.maxLength = 140; input.autocomplete = "off";
  const speed = el("output", "speed"); speed.title = "Tokens per second"; form.append(input, speed); talk.append(who, line, form); foot.append(talk);
  const mana = orb("mana", "Usage left", "Mana: how much of the usage limit is left");
  form.onsubmit = (e) => { e.preventDefault(); const text = input.value.trim(); if (text) { act("order", { text }); input.value = ""; } input.blur(); };
  hud.append(foot);

  const bar = el("nav", "actions"); bar.setAttribute("aria-label", "Demo actions");
  for (const [key, name, label, real] of ACTIONS) { const b = el("button"); b.type = "button"; b.append(el("kbd", "", key), el("strong", "", label), el("span", "", real)); b.onclick = () => act(name); bar.append(b); }
  hud.append(bar);

  // corner tools
  const tools = el("nav", "tools"), tool = (label, key, fn) => { const b = el("button", "", label); b.type = "button"; b.title = `${label} (${key})`; b.onclick = () => fn(b); tools.append(b); return b; };
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch(() => {});
  const toggleSound = () => { sound.textContent = audio.toggle() ? "Mute" : "Sound on"; };
  tool("Replay fight", "R", () => act("fight")); tool("Runes", "/", () => wheelOpen(true)); const sound = tool("Sound on", "M", toggleSound); const full = tool("Full screen", "F", toggleFull);
  document.addEventListener("fullscreenchange", () => { full.textContent = document.fullscreenElement ? "Leave full screen" : "Full screen"; });
  hud.append(tools);

  // permission: a sealed gate across the whole screen
  const gate = el("section", "gate"); gate.setAttribute("role", "dialog"); gate.setAttribute("aria-label", "Permission request");
  const left = el("div", "leaf left"), right = el("div", "leaf right"), sill = el("div", "sill"), ask = el("h2"), cmd = el("code"), row = el("div", "row");
  for (const [choice, label, key] of [["allow", "Let it pass", "Y"], ["always", "Always let it pass", "A"], ["deny", "Bar the way", "N"]]) { const b = el("button", choice); b.type = "button"; b.append(el("kbd", "", key), label); b.onclick = () => settled() && act("answer", { choice }); row.append(b); }
  sill.append(ask, cmd, row); gate.append(left, right, sill); hud.append(gate);

  // plan approval
  const march = el("section", "march"); for (const [ok, label] of [[true, "March"], [false, "Think again"]]) { const b = el("button", ok ? "allow" : "deny", label); b.type = "button"; b.onclick = () => settled() && act("march", { ok }); march.append(b); } hud.append(march);

  // rune wheel
  const wheel = el("section", "wheel"), hub = el("div", "hub"); hub.append(el("strong", "", "Runes"), el("span", "", "Slash commands")); wheel.append(hub); wheel.setAttribute("aria-label", "Rune wheel");
  RUNES.forEach(([name, label, real], i) => { const b = el("button"), a = (i / RUNES.length) * Math.PI * 2 - Math.PI / 2; b.type = "button"; b.style.setProperty("--x", Math.cos(a).toFixed(3)); b.style.setProperty("--y", Math.sin(a).toFixed(3)); b.style.setProperty("--i", i); b.append(el("strong", "", label), el("span", "", real)); b.onclick = () => { wheelOpen(false); act(name); }; wheel.append(b); });
  wheel.onclick = (e) => { if (e.target === wheel) wheelOpen(false); };
  const wheelOpen = (on) => { wheel.classList.toggle("on", on); wheel.inert = !on; if (on) wheel.querySelector("button").focus({ preventScroll: true }); };
  gate.inert = march.inert = wheel.inert = true; hud.append(wheel);
  const floats = el("div", "floats"); hud.prepend(floats);

  // A key answers only what has been in sight for a moment, never while it is held, and the rule for "always" takes a second press.
  let front = null, frontAt = 0, always = 0; const settled = () => performance.now() - frontAt >= 800;
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { wheelOpen(false); input.blur(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || document.activeElement === input) return;
    const k = e.key.toLowerCase(), s = game.state, onButton = document.activeElement?.tagName === "BUTTON" && (k === "enter" || k === " ");
    if ((s.gate || s.plan) && (e.repeat || !settled()) && (onButton || k === "enter" || (s.gate && "yan".includes(k)))) return e.preventDefault(); if (onButton) return;
    if (s.gate && "yan".includes(k)) { if (k === "a" && !(always && performance.now() - always >= 400)) always ||= performance.now(); else act("answer", { choice: { y: "allow", a: "always", n: "deny" }[k], id: s.gate.id }); }
    else if (k === "enter") { if (s.plan) act("march", { ok: true, id: s.plan.id }); else input.focus(); }
    else if (k === "/") wheelOpen(!wheel.classList.contains("on"));
    else if (k === "f") toggleFull(); else if (k === "m") toggleSound(); else if (k === "r") act("fight"); else if (k === "h") hud.classList.toggle("clean");
    else { const a = ACTIONS.find(([key]) => key === k); if (!a) return; act(a[1]); }
    e.preventDefault();
  });

  let typing = "", typed = 0; const say = (name, text, cls) => { who.textContent = name; talk.dataset.who = cls; typing = text; typed = 0; line.textContent = ""; };
  const tagged = new Set(), place = (n, p) => { const at = project(p); n.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%)`; n.style.visibility = at.seen ? "" : "hidden"; };
  const pinned = (n, p) => { floats.append(n); const t = { n, p }; tagged.add(t); const remove = () => { tagged.delete(t); n.remove(); }; place(n, p); return { t, remove }; };

  return {
    healthOrb: health.glass, manaOrb: mana.glass,
    float(at, text, cls) { const n = el("div", `float ${cls}`), i = el("span", "", text); n.append(i); const { remove } = pinned(n, at.clone()); i.addEventListener("animationend", remove); setTimeout(remove, 5000); },
    nameplate(name, task, hue) { const n = el("div", "plate"); n.style.setProperty("--hue", hue); n.append(el("strong", "", name), el("span", "", task)); const { t, remove } = pinned(n, { x: 0, y: 0, z: 0 }); return { remove, place(x, y, z) { t.p = { x, y, z }; } }; },
    waypoint(at, number, text) { const n = el("div", "waypoint"); n.append(el("b", "", number), el("strong", "", text)); const { remove } = pinned(n, at.clone()); return { classList: n.classList, remove }; },
    scroll(file, lines) { const n = el("section", "scroll"); n.append(el("h3", "", "Reforged"), el("code", "file", file)); for (const l of lines) n.append(el("code", l[0] === "+" ? "add" : "cut", l)); hud.append(n); setTimeout(() => n.remove(), 3600); },
    gate(on, choice) { gate.classList.toggle("on", on); gate.dataset.choice = choice ?? ""; gate.inert = !on; },
    victory() { const n = el("div", "victory"); n.append(el("strong", "", "Bug slain"), el("span", "", "Task complete")); hud.append(n); setTimeout(() => n.remove(), 4300); },
    event(e, s) {
      if ((s.gate ?? s.plan) !== front) { front = s.gate ?? s.plan; frontAt = performance.now(); always = 0; }
      switch (e.type) {
        case "reset": say("", "", ""); logList.replaceChildren(); hud.querySelectorAll(".scroll, .victory").forEach((n) => n.remove()); gate.classList.remove("on"); march.classList.remove("on"); break;
        case "prompt": say("You command", e.text, "you"); break;
        case "text": say("The Summoner", e.text, "mage"); break;
        case "thinking": if (e.on) say("The Summoner", "Lost in thought\u2026", "mage"); break;
        case "tool": say("The Summoner", `${e.name}: ${e.detail}`, "deed"); break;
        case "tool.error": say("The Summoner", `Struck! ${e.name} failed: ${e.detail}.`, "wound"); break;
        case "diff": say("The Summoner", `Reforging ${e.file}`, "deed"); break;
        case "scry": say("The Summoner", `Scrying the web: ${e.query}`, "deed"); break;
        case "minion.start": say(e.name, `I will ${e.task}.`, "minion"); break;
        case "minion.end": if (e.result) say("A minion returns", `${e.result}.`, "minion"); break;
        case "spell.start": say("The Summoner chants", e.name, "deed"); break;
        case "spell.end": say("The spell lands", `${e.detail}.`, "deed"); break;
        case "rest.start": say("Long rest", "Old memories fade. The important ones are written down.", "mage"); break;
        case "gate.ask": ask.textContent = `${e.tool} asks to pass`; cmd.textContent = e.detail; break;
        case "plan.show": case "plan.end": march.classList.toggle("on", !!s.plan); march.inert = !s.plan; break;
        case "quest.start": say(e.name, `${e.title}.`, "wound"); break;
        case "tasks": logList.replaceChildren(...e.list.map((t) => { const li = el("li", t.done ? "done" : "", t.text); if (t.done) li.setAttribute("aria-label", `${t.text}, done`); return li; })); break;
      }
      log.classList.toggle("on", s.tasks.length > 0); boss.classList.toggle("on", !!s.quest && e.type !== "quest.end");
      if (s.quest) { bossName.textContent = s.quest.name; bossTitle.textContent = `${s.quest.title}. ${Math.round(s.quest.left * 100)}% of the task left`; bossFill.style.width = bossLag.style.width = `${s.quest.left * 100}%`; }
      for (const k in kitRows) kitRows[k].textContent = s.loadout[k] + (k === "model" && s.loadout.haste ? ", hasted" : "");
    },
    update(dt, s, shown) {
      if (typed < typing.length) { typed = Math.min(typing.length, typed + dt * 62); line.textContent = typing.slice(0, typed | 0); }
      for (const { n, p } of tagged) place(n, p);
      health.n.textContent = Math.round(shown.health * 100); mana.n.textContent = Math.round(shown.mana * 100); speed.textContent = `${Math.round(shown.rate)} tok/s`; speed.style.setProperty("--rate", Math.min(1, shown.rate / 160));
    },
  };
}
