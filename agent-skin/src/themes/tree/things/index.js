// The things in the tree that one uses or reads. The lead puts `group` into the scene, calls set() with what changed and update(dt) in each frame,
// and asks hot() where the pointer can do something. Boxes and grips are in picture coordinates (u, v), see places.js. Nothing here answers a request.
import * as THREE_ from "three";
import { createLight, damp } from "./print.js";
import { createLabels } from "./words.js";
import { createBerries } from "./berries.js";
import { createCarving } from "./carving.js";
import { createChoices } from "./choices.js";
import { createAcorns, createNest, createSeed } from "./stores.js";
import { createCommits, createFeeder, createRings, createSign, createTasks } from "./hung.js";
import { createPrompt } from "./prompt.js";
import { createWeb } from "./web.js";
import { createSun, sunAt } from "./sun.js";
export { sunAt };
/* set() takes any of these, only what changed:
   hover: the `over` of the control under the pointer, or null         wind: 0..1
   carving { branch }                                                   berries { open, words: ["Deny", "Allow"], notes, picked: "deny" | "allow", press }
   choices { options: [{ label, description }], chosen: [index], area } choices.high says how much of the picture they take above v = 0.735
   usage   { fiveHour: 0..1 left, week: 0..1 left, resets: { fiveHour: "resets 14:00", week } }
   queue   { list: ["text", ...] }    tasks { list: [{ text, state: "todo" | "now" | "done" | "failed" }] }
   commits { count, push: true, label }    web { on } then { on: false, results, note }    servers { list: [{ name, failed }], busy: "github" | null }
   mode    { mode: "Manual" }    effort { values, level, pull: position while dragged or null }    seed { stage: "kept" | "sprout" | null }
   prompt  { text, from, at, compose: [a, b], idle }   what the person types, cut into the bough; things.prompt.spot() is its caret in the world */
export function createThings({ THREE = THREE_, light = {}, rand = Math.random, reduced = false } = {}) {
  const group = new THREE.Group(), shared = createLight(light), kit = { THREE, light: shared, rand, reduced }, labels = createLabels({ most: 4 });
  const all = { sun: createSun(kit), web: createWeb(kit), commits: createCommits(kit), rings: createRings(kit), sign: createSign(kit), tasks: createTasks(kit), acorns: createAcorns(kit), nest: createNest(kit), seed: createSeed(kit), servers: createFeeder(kit), carving: createCarving(kit), choices: createChoices(kit), berries: createBerries(kit), prompt: createPrompt(kit) }, KEY = { sun: "effort", sign: "mode", acorns: "usage", nest: "queue" }; for (const x of Object.values(all)) group.add(x.group); group.add(labels.group); let hover = null, inset = 0;
  return { group, light: shared, labels, ...all, ready: Promise.all(Object.values(all).map((x) => x.ready)),
    set(v) { if (v.hover !== undefined) hover = v.hover; if (v.inset !== undefined) inset = v.inset; for (const [part, x] of Object.entries(all)) { const name = KEY[part] ?? part; if (v[name] || v.season || v.hover !== undefined || v.wind !== undefined) x.set({ ...v[name], ...(v.hover !== undefined && { hover }), ...(v.wind !== undefined && { wind: v.wind }), ...(v.season && { season: v.season }) }); } },
    update(dt, keep = []) { all.prompt.set({ inset }); all.tasks.set({ shift: all.rings.group.position.x / 16 }); // a narrow window: with their neighbours
      all.carving.set({ quiet: all.berries.open || all.berries.boxes.length ? 2 : 0 }); /* the answers stand where the name of the branch is: it is gone before their words come, and comes back when they are gone */ for (const x of Object.values(all)) x.update(dt, labels); labels.update(dt, [...keep, ...all.berries.boxes, all.sun.box, ...(all.prompt.group.visible ? [all.prompt.box] : [])]); }, /** What lies on top comes first. */ hot: () => Object.values(all).reverse().flatMap((x) => x.hot()), dispose() { for (const x of Object.values(all)) x.dispose(); labels.dispose(); group.removeFromParent(); } };
}
