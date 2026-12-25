// Writes README.md, the page on npm, from art/npm/README.md. npm runs it before packing (prepack).
// A world that "worlds" in package.json does not name is not in it, and without Falling Blocks nothing about films is.
// package.json is the only place for the name and the line under it ("name", "subtitle"). The list of places comes from the launcher.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const at = (f) => new URL(`../../${f}`, import.meta.url), about = JSON.parse(readFileSync(at("package.json"), "utf8")), DOWNLOAD = 95;
const every = [.../const THEMES = \{(.*)\};/.exec(readFileSync(at("bin/worst-harness.mjs"), "utf8"))[1].matchAll(/(\w+): \["[^"]+"/g)].map(([, word]) => word), names = every.filter((word) => about.worlds?.includes(word) ?? true), blocks = names.includes("blocks");
const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
// npm shows only pictures with a public address. So there is one when package.json says where the public repository is, and else none.
const repo = /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(about.repository?.url ?? about.repository ?? "")?.[1], folder = about.repository?.directory ? `${about.repository.directory}/` : "", raw = (f) => `https://raw.githubusercontent.com/${repo}/HEAD/${folder}${f}`, picture = repo && existsSync(at("art/npm/stripes.webp")) ? `<p align="center"><img src="${raw("art/logo/logo-1-on-white.svg")}" alt="${about.name}" width="640"></p>\n\n<p align="center"><img src="${raw("art/npm/stripes.webp")}" alt="Ten worlds, a peek of each" width="100%"></p>\n` : `# ${about.name}\n`;
const values = { count: COUNT[names.length] ?? names.length, subtitle: about.subtitle, package: about.name, picture, download: String(DOWNLOAD), block: blocks ? "Every tool call is a falling block." : "", film: blocks ? ` \`npx ${about.name} --film\` turns your last session into a short film.` : "" };
const text = readFileSync(new URL("./README.md", import.meta.url), "utf8");
const page = text.replace(/%(\w+)%/g, (_, k) => { if (values[k] === undefined) throw new Error(`Nothing is known for %${k}%.`); return values[k]; });
// In the repository README.md is the page on GitHub and stays as it is. Only the copy that is packed gets this one.
if (existsSync(at(".git"))) console.log(page); else { writeFileSync(at("README.md"), page); console.log("wrote README.md"); }
