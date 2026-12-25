import "./style.css";
import "./engine/guide.css";
import { createAudio } from "./audio.js";
import { ready } from "./engine/ready.js"; import { soundAhead } from "./engine/sound.js";
import { createGame } from "./core.js";
import { createDemo } from "./demo.js";
import { createFilm, isFilm } from "./film.js";
import { files } from "./engine/files.js";
import { firstWords } from "./engine/first.js";
import { loadFonts } from "./engine/fonts.js";
import { createGuard } from "./engine/guard.js";
import { counted } from "./engine/pace.js";
import { weave } from "./engine/weave.js";
import { createLive, isLive } from "./live.js";
import { createNext } from "./next.js";

// The photographs of a theme with many of them lie beside the page (build.mjs). As a script, so that a page opened from the disk can read them too.
// A page in several files has them as single ones, which engine/files.js reads.
const pictures = (name) => files ? null : globalThis.skinPictures?.[name] ?? new Promise((done, fail) => { const s = document.createElement("script"); s.src = `pictures/${name}.js`; s.onload = done; s.onerror = () => { s.remove(); fail(new Error(`The pictures of ${name} could not be read.`)); }; document.head.append(s); });

// Each theme reads its models when it is imported, so only the chosen one is.
const THEMES = { cockpit: () => import("./themes/cockpit/index.js"), abyss: () => import("./themes/abyss/index.js"), season: () => import("./themes/season/index.js"), tower: () => import("./themes/tower/index.js"), tree: async () => { await pictures("tree"); return import("./themes/tree/index.js"); }, kitchen: () => import("./themes/kitchen-top/index.js"), town: () => import("./themes/town/index.js"), pixel: () => import("./themes/pixel/index.js"), encore: async () => { await pictures("encore"); return import("./themes/encore/index.js"); }, blocks: () => import("./themes/blocks/index.js"), rpg: () => import("./themes/rpg/index.js") };
const LEAST = 1300; // ms: a loading scene that only flashes by is worse than none
const loaded = () => { const el = document.getElementById("loading"); setTimeout(() => { el?.classList.add("leave"); setTimeout(() => el?.remove(), 1100); }, Math.max(0, LEAST - performance.now())); };
// A file of the first world cannot be read, on this computer: then one of the others comes, and says why. Each is tried once.
const KEPT = "worst-harness.sorry", past = () => { try { return JSON.parse(sessionStorage.getItem(KEPT)) ?? {}; } catch { return {}; } }, sorry = () => { const { text } = past(); if (!text) return; try { sessionStorage.removeItem(KEPT); } catch { /* it was read, so it can be */ } const el = Object.assign(document.createElement("p"), { className: "way", textContent: text }); el.setAttribute("role", "status"); document.body.append(el); setTimeout(() => el.remove(), 12000); };
const another = (name, error) => {
  if (!files?.local || isFilm()) return false; const tried = [...(past().tried ?? []), name], left = Object.keys(files.list).filter((n) => THEMES[n] && !tried.includes(n)), next = left[Math.floor(Math.random() * left.length)]; if (!next) return false;
  try { sessionStorage.setItem(KEPT, JSON.stringify({ tried, text: past().text ?? `This world could not be loaded: ${error.message.replace(/\.?$/, ".")} Here is another one.` })); } catch { return false; } // without a memory it could go round for ever
  history.replaceState(null, "", `${location.pathname}${location.search}${next === "cockpit" ? "" : `#${next}`}`); location.reload(); return true;
};
const paint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));

const start = async () => {
  window.skinBegun = true; try { sessionStorage.removeItem("skin-again"); } catch { /* same */ } // all the code of the beginning is there: src/index.html need not try again
  const name = document.documentElement.dataset.theme, isRpg = name === "rpg", scene = document.getElementById("loading").cloneNode(true);
  files?.show(document.querySelector("#loading .l-way")); files?.need(name).catch(() => {}); await paint(); // the loading scene first
  await loadFonts();
  const guard = createGuard(), game = createGame(); game.fault = guard.report; const agent = isFilm() ? createFilm(game) : isLive() ? createLive(game) : createDemo(game), audio = createAudio();
  const root = document.getElementById("game"), fight = game.act; let told = false; weave.attach(game);
  // A theme asks for the session's story when it begins. Only the first one gets it from the agent; after that the page knows it (next.js).
  game.act = (act, payload) => { if (act === "fight" && !isRpg) { if (told) return; told = true; } return fight(act, payload); };
  // What is on the screen, and how a theme gets there. `prepare` reads models that a theme uses up while it runs.
  const page = {
    theme: null, canvas: null, gl: null, changing: false, /* while it changes: the next theme plays already, unseen (next.js) */ behind: false, warm: 0, drew: null,
    /** late(): nobody waits for it any more, so it must not appear. */
    async load(n, late = () => false) { await files?.need(n).catch((error) => { throw Object.assign(error, { unread: true }); }); const m = await THEMES[n](); await m.prepare?.(); if (late()) throw new Error(`${n} came too late.`); guard.clear(n); const t = guard.adopt(await m.mount({ root, game, audio })); await ready(t, late).catch((error) => guard.report("ready", error)); if (!late()) await Promise.resolve(soundAhead()).catch((error) => guard.report("sound", error)); if (late()) throw new Error(`${n} came too late.`); return t; },
    /** One step and one picture. What fails in them is written down, and the rest goes on: see engine/guard.js. */ update(dt) { guard.frame(page.theme, dt); }, render() { guard.attempt("picture", page.theme.render); },
    seat(t) { page.theme = t; page.canvas = document.querySelector("#game canvas"); page.gl = page.canvas?.getContext("webgl2"); page.canvas?.addEventListener("webglcontextlost", () => game.theme?.lost?.()); syncs = []; shown = performance.now(); },
  };
  let syncs = [], last = performance.now(), shown = last; if (!isRpg) game.theme = createNext({ game, agent, root, page, scene });
  try { page.seat(await page.load(name)); }
  catch (error) {
    console.error(error); if (error.unread && another(name, error)) return;
    const chip = !!document.createElement("canvas").getContext("webgl2"); skinFailed(chip ? `${error.message.replace(/\.?$/, ".")} Without it nothing can begin.` : ""); // without words: src/index.html has those about WebGL
    return;
  }
  const step = (dt) => { if (page.changing) { if (page.behind) page.update(dt); return; } guard.attempt("agent", () => agent.update(dt)); guard.attempt("weave", () => weave.update(dt)); page.update(dt); };
  // At most one picture waits while the chip draws another. Otherwise they queue up, and a typed key is seen several pictures late.
  const busy = () => { const { gl } = page; if (performance.now() - shown > 1000) { for (const q of syncs) gl.deleteSync(q); syncs = []; } while (syncs.length && gl.clientWaitSync(syncs[0], 0, 0) !== gl.TIMEOUT_EXPIRED) gl.deleteSync(syncs.shift()); return syncs.length > 1; };
  const frame = (now) => {
    requestAnimationFrame(frame); if (skin.paused || (page.changing && !page.behind)) { last = now; return; } if (busy()) return; const begun = performance.now();
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); /* the first frame can be stamped before the page was ready */ last = now;
    for (let left = dt; left > 0; left -= 0.05) step(Math.min(0.05, left)); // no step longer than the scenes can take
    for (let n = 0; n < 2 && page.warm > 0; n++) { page.warm -= 0.05; page.update(0.05); }
    const { theme, gl } = page; page.render(); const t = performance.now(); if (!game.theme?.busy) counted(page, (t - shown) / 1000, (t - begun) / 1000); shown = t; page.drew?.();
    const wait = gl?.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (wait) { syncs.push(wait); gl.flush(); } // none, when the chip has just lost everything
  };
  // `skin` lets a recorder step time exactly: skin.paused = true; skin.advance(12); skin.render().
  const skin = window.skin = {
    paused: false, game, film: isFilm() ? agent : null, weave, guard, get theme() { return page.theme; }, get changing() { return !!game.theme?.busy; },
    advance(seconds, by = 1 / 60) { for (let t = 0; t < seconds; t += by) step(by); },
    render: () => page.changing || page.render(),
  };
  if (isRpg) game.act("fight"); else if (!isFilm()) firstWords({ input: () => game.harness?.input, begin: () => page.theme.begin?.() });
  requestAnimationFrame(frame); await paint(); await paint(); loaded(); sorry(); files?.ahead(name, game.theme?.ahead ?? (() => ""));
};
start();
