// Writes README.md, the page on npm, from art/npm/README.md. npm runs it before packing (prepack).
// package.json is the only place for the name and the line under it ("name", "subtitle"). The list of places comes from the launcher.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const at = (f) => new URL(`../../${f}`, import.meta.url), about = JSON.parse(readFileSync(at("package.json"), "utf8")), DOWNLOAD = 290;
const LINES = { car: "a drive at night, with the words on the windscreen", abyss: "a submarine that goes deeper as the context fills", season: "a visual novel, in a workshop by the sea", tower: "a wizard's desk, where the prompt goes into a book", tree: "high up in an old oak, with the words cut into the wood", kitchen: "a kitchen at work, with the words on baking paper", town: "a model railway, with the words on the station board", pixel: "a coast of blocks, with the words cut into the rock", encore: "a rock club after midnight, and your words on an old television set", blocks: "a cabinet of glass, where each tool call is a falling piece" };
const names = [.../const THEMES = \{(.*)\};/.exec(readFileSync(at("bin/worst-harness.mjs"), "utf8"))[1].matchAll(/(\w+): \["([^"]+)"/g)].map(([, word, name]) => [word, name]);
for (const [word] of names) if (!LINES[word]) throw new Error(`art/npm/readme.mjs has no line for ${word}.`);
// npm shows only pictures with a public address. So there is one when package.json says where the public repository is, and else none.
const repo = /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(about.repository?.url ?? about.repository ?? "")?.[1], folder = about.repository?.directory ? `${about.repository.directory}/` : "", picture = repo && existsSync(at("art/npm/picture.jpg")) ? `\n![Nine places of ${about.name}](https://raw.githubusercontent.com/${repo}/HEAD/${folder}art/npm/picture.jpg)\n` : "";
const values = { title: about.name, subtitle: about.subtitle, package: about.name, picture, download: String(DOWNLOAD), places: names.map(([word, name]) => `| \`${word}\` | **${name}**: ${LINES[word]} |`).join("\n") };
writeFileSync(at("README.md"), readFileSync(new URL("./README.md", import.meta.url), "utf8").replace(/%(\w+)%/g, (_, k) => { if (values[k] === undefined) throw new Error(`Nothing is known for %${k}%.`); return values[k]; }));
console.log("wrote README.md");
