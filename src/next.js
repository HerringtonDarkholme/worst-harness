// Goes from one theme to another in the same page, so that the full screen, the permission to play sound and the line to the agent stay.
//
//   game.theme.next()          a random other theme: each comes once before one comes again. game.theme.next("abyss") names it.
//                              Returns a sentence for the person when that cannot be done
//   game.theme.near(item)      this row of the list is marked, or null: the list is closed. Its way is made ready
//   game.theme.lost()          the chip has lost what it held (another program stopped it, the driver began anew): the same world is built again in its place
//   game.theme.names           what /theme understands
//   game.theme.list()          all of them for the list that /themes opens: [{ word, label, line, now, draft }], those that are not finished last
//
// The agent is not asked for anything and does not notice. Its events wait meanwhile (game.hold), a demo stands still, and the next theme is told what is
// going on from `game.state`. The conversation itself, the prompt and all that belongs to it go over from one harness to the other (keep, take).
import { createCrossing, forgetCrossing, plain, prepareCrossing, warmCrossing } from "./engine/crossing/index.js";
import { breath } from "./engine/breath.js";
import { files } from "./engine/files.js";
import { curtain } from "./engine/sound.js";
import { setTitle } from "./engine/sign.js";
import { loadFonts, useFonts } from "./engine/fonts.js";

const ALL = { // draft: not finished. It comes only when its name is asked for, never by chance
  blocks: { word: "blocks", name: "Falling Blocks", label: "Falling Blocks", line: "A cabinet of glass, with the words on a sheet of smoked glass", title: "Falling Blocks: worst-harness", hash: "#blocks" },
  encore: { word: "encore", name: "Encore", label: "Encore", line: "A rock club after midnight, and your words on an old television set", title: "Encore: worst-harness", hash: "#encore" },
  pixel: { word: "pixel", name: "Pixel Quest", label: "Pixel Quest", line: "A coast of blocks, with the words cut into the rock", title: "Pixel Quest: worst-harness", hash: "#pixel" },
  cockpit: { word: "car", name: "the car", label: "The Car", line: "A drive at night, with the words on the windscreen", title: "Night Shift: worst-harness", hash: "" },
  abyss: { word: "abyss", name: "Abyss", label: "Abyss", line: "A submarine that goes deeper as the context fills", title: "Abyss: worst-harness", hash: "#abyss" },
  season: { word: "season", name: "Season One", label: "Season One", line: "A visual novel, in a workshop by the sea", title: "Season One: worst-harness", hash: "#season" },
  tower: { word: "tower", name: "The Tower", label: "The Tower", line: "A wizard's desk, where the prompt goes into a book", title: "The Tower: worst-harness", hash: "#tower" },
  tree: { word: "tree", name: "The Tree", label: "The Tree", line: "High up in an old oak, with the words cut into the wood", title: "The Tree: worst-harness", hash: "#tree" },
  kitchen: { word: "kitchen", name: "The Kitchen", label: "The Kitchen", line: "A kitchen at work, with the words on baking paper", title: "The Kitchen: worst-harness", hash: "#kitchen" },
  town: { word: "town", name: "Tiny Town", label: "Tiny Town", line: "A model railway, with the words on the station board", title: "Tiny Town: worst-harness", hash: "#town" },
};
const LEAVES = { blocks: 1.7 }; // seconds in which the old music goes, where the way begins with a rest
const REST = 250, SOON = 1500, SETTLE = 350, WARM = 1, LIMIT = 20000, STEADY = 5, TOLD = 34, PATIENCE = 1500, CALM = 600, TWICE = 60000; // CALM: ms that the chip gets after it has lost everything. TWICE: ms; when it happens again within them, nothing is built any more | ms that the mark has to rest on a theme in the list; ms after which the way into the next theme is made ready; ms before a key may answer a request; seconds the next theme has to light up, unseen; ms that it may take to get ready; so many pictures of it have to come one after another without a stop, none later than so many ms, before anything opens onto it; ms after which it opens anyway
const paint = () => new Promise((r) => { const t = setTimeout(r, 120); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); }); // a hidden tab paints nothing

/** What a theme has to hear to know where things stand. What is over has `replay`; what still goes on comes without it, so that it is shown. */
export function story(s, prompt) {
  const past = (e) => ({ ...e, replay: true }), only = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== null && o[k] !== undefined).map((k) => [k, o[k]]));
  return [
    { type: "reset" }, ...(s.connection ? [past({ type: "connection", state: s.connection })] : []), past({ type: "session", ...s.session }), ...(s.choices ? [past({ type: "choices", ...s.choices })] : []), past({ type: "loadout", ...s.loadout }),
    past({ type: "sessions", list: s.sessions }), past({ type: "mcp", list: s.mcp }), past({ type: "usage", ...only(s, ["manaReset", "weekReset", "tokens", "window"]), ...Object.fromEntries(["health", "mana", "week"].filter((k) => s.known[k]).map((k) => [k, s[k]])) }),
    ...(prompt ? [past({ type: "prompt", text: prompt })] : []), ...(s.working ? [past({ type: "turn.start" })] : []), ...(s.quest ? [past({ type: "quest.start", name: s.quest.name, title: s.quest.title })] : []), past({ type: "tasks", list: s.tasks, ...(s.quest?.measured && { quest: s.quest.left }) }),
    ...(s.goal ? [past({ type: "goal.set", text: s.goal.text }), ...(s.goal.checks ? [past({ type: "goal.check", checks: s.goal.checks, reason: s.goal.reason })] : [])] : []),
    ...[...s.minions.values()].map((e) => ({ ...e, type: "minion.start" })), ...[...s.spells.values()], ...s.skills.flatMap((n, i) => [{ type: "tool", kind: "skill", id: `skill ${i}`, name: "Skill", detail: n }, { type: "tool.end", id: `skill ${i}`, name: "Skill" }]), ...[...s.tools.values()].filter((e) => e.kind !== "skill"),
    ...(s.retry ? [past(s.retry)] : []), past({ type: "thinking", on: s.thinking }), past({ type: "rate", value: s.rate }), ...(s.resting ? [{ type: "rest.start" }] : []), ...(s.stream ? [past({ type: "text.stream", ...s.stream })] : []), past({ type: "act", act: s.act, from: s.act }),
    ...["link", "form", "ask", "plan", "gate"].flatMap((k) => (s[k] ? [s[k]] : [])),
  ].map((e) => { if (!e.replay) { const { replay, ...rest } = e; return rest; } return e; });
}

/** Shapes and pictures that a theme's files keep for its next visit would hold the whole old renderer, until they are told to leave the chip. */
const release = (scene) => scene?.traverse((o) => {
  o.geometry?.dispose(); if (o.isLight || o.isInstancedMesh) o.dispose?.(); for (const m of [o.material, o.customDepthMaterial].flat()) if (m) { for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map((u) => u?.value)].flat()) if (v?.isTexture) v.dispose(); m.dispose(); }
});

/** page: {theme, seat(theme), changing, load(name), base} from main.js: what is on, and how another one takes its place. */
export function createNext({ game, agent, root, page, scene }) {
  const held = (e) => { if (e.repeat) { e.stopImmediatePropagation(); e.preventDefault(); } else removeEventListener("keydown", held, true); }; // a key that is still held from before the change says nothing after it
  let bag = [], busy = false; const known = game.heard; // who listens for as long as the page lives
  const now = () => document.documentElement.dataset.theme;
  const ahead = () => { // the next one: a shuffled bag, never the theme that is on
    bag = bag.filter((n) => n !== now()); if (!bag.length) { bag = Object.keys(ALL).filter((n) => n !== now() && !ALL[n].draft); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag[0];
  }, draw = () => { ahead(); return bag.shift(); };

  // ---- while it changes nothing may be answered, but what is typed is kept: it goes into a field of its own
  const shield = () => {
    const field = document.createElement("textarea"); field.setAttribute("aria-label", "Message the agent"); field.style.cssText = "position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;border:0;padding:0;resize:none"; document.body.append(field); field.focus();
    const key = (e) => { e.stopImmediatePropagation(); if (e.type === "keydown" && !e.isComposing && e.keyCode !== 229 && (/^(Tab|Escape)$/.test(e.key) || (e.key === "Enter" && !e.shiftKey) || e.altKey || (e.ctrlKey && e.key !== "v"))) e.preventDefault(); }, stop = (e) => { e.stopImmediatePropagation(); if (e.cancelable && e.type !== "wheel") e.preventDefault(); field.focus(); };
    const list = [...["keydown", "keyup", "input"].map((n) => [n, key]), ...["pointerdown", "pointerup", "mousedown", "click", "contextmenu", "wheel"].map((n) => [n, stop])]; let word = false; field.addEventListener("compositionstart", () => { word = true; }); field.addEventListener("compositionend", () => { word = false; });
    for (const [n, f] of list) addEventListener(n, f, { capture: true, passive: false });
    return {
      hold: () => field.focus(), async open() {
        while (word) await new Promise((r) => field.addEventListener("compositionend", () => setTimeout(r), { once: true })); const text = field.value; for (const [n, f] of list) removeEventListener(n, f, { capture: true }); field.remove();
        addEventListener("keydown", held, true); game.harness.input.focus(); if (text) game.harness.type(text);
      },
    };
  };

  const show = (name) => { const { title, hash } = ALL[name]; document.documentElement.dataset.theme = name; setTitle(title); history.replaceState(history.state, "", `${location.pathname}${location.search}${hash}`); game.act?.("look", { theme: name }); };
  const take = () => { // the theme that is on goes, with everything it holds
    const gl = page.canvas?.getContext("webgl2"); try { release(page.theme.inside?.[0]); release(page.theme.outside?.[0]); page.theme.dispose(); } catch (error) { console.error(error); } clear(gl);
  };
  const clear = (gl) => { game.only(known); gl?.getExtension("WEBGL_lose_context")?.loseContext(); root.replaceChildren(); root.removeAttribute("style"); };
  // Everything it needs has been read before, so it takes a second or two. When something never answers, the change must not stand there for good, with a request behind it.
  const bring = async (name, kept, prompt) => {
    let late = false, clock; const over = new Promise((_, no) => { clock = setTimeout(() => { late = true; no(new Error(`${name} was not ready after ${LIMIT / 1000} seconds.`)); }, LIMIT); });
    useFonts(name); const ready = loadFonts().then(() => page.load(name, () => late)); ready.catch(() => {}); const theme = await Promise.race([ready, over]).finally(() => clearTimeout(clock)); page.seat(theme); const { paused } = window.skin; window.skin.paused = true; try { theme.begin(); } finally { window.skin.paused = paused; }
    agent.shown?.(); game.harness.take(kept, () => game.tell(story(game.state, prompt), known));
  };

  const picture = () => { page.render(); return page.canvas; };
  // It plays behind what covers it, as it will play afterwards, until its light is on (`lit`, if the theme has one) and its pictures come evenly: the first ones of a theme never do. It lights up unseen while the old theme is still being covered, and its first picture, which takes the chip longest, waits until nothing moves before it.
  const steady = async (still) => {
    await Promise.race([page.theme.ready?.call?.(page.theme), new Promise((r) => setTimeout(r, LIMIT))]); if (window.skin.paused || document.hidden) { for (let t = 0; t < WARM; t += 0.05) page.update(0.05); page.render(); await paint(); return; }
    for (let t = 0; t < WARM; t += 0.05) { page.update(0.05); await breath(); } await still?.(); page.behind = true; await new Promise((done) => { let good = 0, last = performance.now(); const begun = last, open = () => { clearInterval(late); done(); }, late = setInterval(() => { if (performance.now() - begun > (page.theme.lit === false ? 3 : 1) * PATIENCE) open(); }, 50); page.drew = () => { const t = performance.now(); good = page.warm <= 0 && page.theme.lit !== false && t - last < TOLD ? good + 1 : 0; last = t; if (good >= STEADY) open(); }; });
  };
  const change = async (to) => {
    const from = now(), guard = shield(); page.changing = true; game.hold(); const cross = await createCrossing({ name: to, title: ALL[to].name, scene, picture }); show(to); // src/engine/crossing: something stands before the old theme now
    const kept = game.harness.keep(), prompt = kept.keys.past.findLast((x) => !x.draft)?.text; let sorry = null; await paint(); await paint(); const rise = curtain(LEAVES[to]); take();
    try { await bring(to, kept, prompt); } catch (error) {
      console.error(error); clear(document.querySelector("#game canvas")?.getContext("webgl2")); show(from); sorry = `${ALL[to].name[0].toUpperCase()}${ALL[to].name.slice(1)} could not be loaded, so this is ${ALL[from].name} again.`;
      try { await bring(from, kept, prompt); } catch (worse) { console.error(worse); return location.reload(); } // a real agent then tells the page everything again
    }
    guard.hold(); await steady(cross.still); page.drew = () => cross.look?.(page.canvas);
    await cross.arrive(picture); rise(cross.meets); agent.shown?.(); game.flow(); if (sorry) game.harness.say("warn", sorry); page.changing = page.behind = false; await cross.over; page.drew = null;
    agent.shown?.(); game.harness.shown?.(); if (game.harness.waiting) await new Promise((r) => setTimeout(r, SETTLE)); await guard.open(); busy = false; /* a request can be answered once it has been seen */ if (page.gl?.isContextLost()) lost(); // on the way
  };

  // The chip can lose everything it holds, through no fault of this page: another program has stopped it, or its driver began anew. The world is then built again where it was, with the conversation and what was typed, behind its loading scene.
  // Once: when it is lost again soon after, or the browser gives no new picture, one sentence says so, and the person decides. The agent works on meanwhile, and after a reload the page is told everything again.
  let lostAt = -Infinity; const lost = async () => {
    if (busy || page.changing) return; busy = page.changing = true; const from = now(), twice = performance.now() - lostAt < TWICE; lostAt = performance.now(); game.hold(); const guard = shield(), kept = game.harness.keep(), prompt = kept.keys.past.findLast((x) => !x.draft)?.text, cover = plain(scene);
    try { forgetCrossing(); take(); await new Promise((r) => setTimeout(r, CALM)); if (twice) throw new Error("The graphics were lost twice."); await bring(from, kept, prompt); guard.hold(); await steady(); if (page.gl?.isContextLost()) throw new Error("The graphics were lost again."); } catch (error) {
      console.error(error); await guard.open(); const box = document.getElementById("fallback"); document.getElementById("loading")?.remove(); box.querySelector("p").textContent = "The browser has stopped the graphics of this page."; box.hidden = false; box.querySelector("button").focus(); return;
    }
    await cover.arrive(); agent.shown?.(); game.flow(); game.harness.say("dim", "The graphics had stopped, so this world was built again."); page.changing = page.behind = false; page.drew = null; lostAt = performance.now(); game.harness.shown?.(); await guard.open(); busy = false; soon();
  };

  // ---- a page in several files (engine/files.js): the theme that is on stays, and works, until those of the next one are here
  let wanted = null; const fetched = async (name) => {
    if (!files?.left(name)) { wanted = null; return true; } if (wanted === name) return false; wanted = name; const el = document.createElement("p"), over = files.show(el), late = setTimeout(() => document.body.append(el), 300); el.className = "way"; el.setAttribute("role", "status"); el.textContent = ALL[name].label;
    try { await files.need(name); return wanted === name && !busy && !page.changing && name !== now(); } catch (error) { console.error(error); if (wanted === name) game.harness.say("warn", `${ALL[name].label} could not be loaded: ${error.message}`); return false; } finally { clearTimeout(late); over(); el.remove(); if (wanted === name) wanted = null; }
  };

  // The way into the next theme waits ready, so that the press is answered at once. All the others are only learned where the files lie on this computer.
  let due = 0; const soon = (ms = SOON) => { clearTimeout(due); due = setTimeout(() => (globalThis.requestIdleCallback ?? setTimeout)(() => { if (busy || page.changing || navigator.connection?.saveData) return; const name = ahead(); if (name) prepareCrossing({ name, title: ALL[name].name }); }, { timeout: 4000 }), ms); };
  // Who has the list of themes open says where they are going: the way into the one that is marked is made ready instead, once the mark has rested on it for a moment. One at a time; closed again, it is the next one's turn.
  let marked = null, rests = 0; const near = (item) => {
    const name = !item || item.now ? null : item.word ? Object.keys(ALL).find((n) => ALL[n].word === item.word) : ahead(); if (name === marked) return; marked = name; clearTimeout(rests); if (busy || page.changing) return;
    if (!name) return soon(); clearTimeout(due); rests = setTimeout(() => { if (!busy && !page.changing && !navigator.connection?.saveData) prepareCrossing({ name, title: ALL[name].name }); }, REST);
  };
  if (!agent.opens) { soon(6000); setTimeout(() => { if (!files || files.local) warmCrossing(); }, 14000); } // a demo that has a way into its first theme says itself when it is through
  return {
    soon, near, lost,
    names: Object.values(ALL).filter((t) => !t.draft).map((t) => t.word), list: () => Object.entries(ALL).map(([n, { word, label, line, draft }]) => ({ word, label, line, now: n === now(), draft: !!draft })).sort((a, b) => a.draft - b.draft), get busy() { return busy || !!wanted; }, ahead,
    next(word = "") {
      if (busy || page.changing || !ALL[now()]) return; const asked = word?.trim().toLowerCase(), name = asked ? Object.keys(ALL).find((n) => ALL[n].word === asked || n === asked) : draw(); if (!name) return `There is no theme called ${asked.slice(0, 30)}. The names are ${this.names.join(", ")}.`; if (name === now()) return `This is ${ALL[name].name} already.`;
      bag = bag.filter((n) => n !== name); const { input } = game.harness, go = () => change(name).then(() => { soon(); files?.ahead(name, ahead); }, (error) => { console.error(error); location.reload(); });
      const begin = () => { busy = true; if (game.harness.composing) input.addEventListener("compositionend", () => setTimeout(go), { once: true }); else go(); }; // the input method finishes its word first
      if (files?.left(name)) fetched(name).then((ok) => ok && begin()); else begin();
    },
  };
}
