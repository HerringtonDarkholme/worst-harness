// What the person hands on to the agent when they start this:   --env NAME=value   --env-file path   and, after --, arguments of claude, codex or fx as they would write them there.
//   takeEnv(["A=1"], ["file"], env)     puts them into env; what is given by hand counts more than a file. Gives back the names, never the values
//   takeOpen(words)      takes --resume [session], --continue and --fork-session out of them: { rest, open }. open: { id } or { last } or { choose }, and fork. null: a new session
//   handOn(agent, args, { model, addition })     { args, model, addition }: what the agent gets, and what this program has to know of it. Throws a sentence for the person
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

export function takeEnv(pairs = [], files = [], env = process.env) {
  const all = {};
  for (const file of files) { let text; try { text = readFileSync(file, "utf8"); } catch (error) { throw new Error(`--env-file ${file} could not be read: ${error.code === "ENOENT" ? "there is no such file" : error.message}.`); } Object.assign(all, parseEnv(text)); }
  for (const pair of pairs) { const at = pair.indexOf("="), name = at < 0 ? pair : pair.slice(0, at); if (at < 1 || !/^[A-Za-z_][\w().-]*$/.test(name)) throw new Error("--env wants NAME=value, once for each variable."); all[name] = pair.slice(at + 1); } // the text is not repeated: it may be a key
  Object.assign(env, all); return Object.keys(all);
}

export function takeOpen(words) {
  const rest = []; let open = null, fork = false; const say = (next) => { if (open) throw new Error("--resume and --continue: one of them, once."); open = next; };
  for (let i = 0; i < words.length; i++) {
    const w = words[i], next = words[i + 1];
    if (w === "--resume" || w === "-r") { if (next && !next.startsWith("-")) { say({ id: next }); i++; } else say({ choose: true }); }
    else if (w.startsWith("--resume=")) { if (w.length < 10) throw new Error("--resume= wants a session."); say({ id: w.slice(9) }); }
    else if (w === "--continue" || (w === "-c" && (!next || next.startsWith("-")) /* with a word behind it, it is a setting for codex */)) say({ last: true });
    else if (w === "--fork-session") fork = true; else rest.push(w);
  }
  if (fork && !open) throw new Error("--fork-session goes with --resume or --continue."); return { rest, open: open && { ...open, ...(fork && { fork }) } };
}
/** The session that is meant, among those of this folder, the latest first: by its id, the beginning of it, or its title. Throws a sentence for the person */
export function pickSession(list, { id, last }) {
  const none = (text) => { throw Object.assign(new Error(text), { plain: true }); }; if (!list.length) none("There is no earlier session in this folder."); if (last) return list[0];
  const want = id.toLowerCase(), exact = list.find((x) => x.id.toLowerCase() === want); if (exact) return exact;
  const near = want.length >= 4 ? list.filter((x) => x.id.toLowerCase().startsWith(want)) : [], found = near.length ? near : list.filter((x) => x.title?.trim().toLowerCase() === want); if (found.length === 1) return found[0];
  return none(found.length ? `"${id}" could be ${found.length} sessions of this folder. Give more of the id.` : `There is no session "${id}" in this folder. --resume alone shows those that are here.`);
}

const HERE = "that is done in the page", TALK = "this program talks to the agent that way itself", INFO = "ask the agent itself, without this program", TERMINAL = "it belongs to the terminal of fx, and the page takes the place of that";
const NOT = {
  claude: { "--print": TALK, "-p": TALK, "--output-format": TALK, "--input-format": TALK, "--permission-prompt-tool": TALK, "--permission-prompts": TALK, "--sdk-url": TALK, "--json-schema": TALK, "--replay-user-messages": TALK, "--include-partial-messages": TALK, "--session-id": HERE, "-c": "write --continue, and the message in the page", "--from-pr": HERE, "--teleport": HERE, "--cloud": HERE,
    "--bg": "a session in the background has no page", "--background": "a session in the background has no page", "--tmux": "the page takes the place of the terminal", "--desktop": "the page takes the place of the app", "--worktree": "make the folder first and start this in it", "-w": "make the folder first and start this in it", "--help": INFO, "-h": INFO, "--version": INFO, "-v": INFO },
  fx: { "--help": INFO, "-h": INFO, "--version": INFO, "-V": INFO, "-v": INFO, "--instances": TERMINAL, "--control-dir": TERMINAL, "--control-key-fd": TERMINAL },
  codex: { "--listen": TALK, "--stdio": TALK, "--startup-oauth": TALK, "--help": INFO, "-h": INFO, "--version": INFO, "-V": INFO },
};
const OURS = { claude: { "--model": "model", "--append-system-prompt": "addition" }, codex: { "--model": "model", "-m": "model" }, fx: { "--model": "model" } }, PROGRAM = { claude: "claude", codex: "codex app-server", fx: "fx acp" };

export function handOn(agent, given = [], { model, addition, language } = {}) {
  const args = [], known = { model, addition };
  if (given.length && !given[0].startsWith("-")) throw new Error(`After -- come arguments of ${PROGRAM[agent]}, such as ${{ claude: "--add-dir ../other", codex: "-c key=value", fx: "--add-dir ../other" }[agent]}. A message is written in the page.`);
  for (let i = 0; i < given.length; i++) {
    const word = given[i], at = word.startsWith("--") ? word.indexOf("=") : -1, name = at < 0 ? word : word.slice(0, at), why = NOT[agent][name] ?? (word === "--" ? TALK : null), ours = OURS[agent][name];
    if (why) throw new Error(`${name} cannot be handed on to ${PROGRAM[agent]}: ${why}.`);
    if (agent === "claude" && name === "--settings" && language) throw new Error('--language and --settings do not go together. Put "language" into those settings.');
    if (!ours) { args.push(word); continue; }
    const value = at < 0 ? given[++i] : word.slice(at + 1); if (!value) throw new Error(`${name} wants a value.`);
    if (known[ours] !== undefined && known[ours] !== value) throw new Error(`${name} is there twice, before and after --. Once is enough.`); known[ours] = value;
  }
  return { args, ...known };
}
/** The names alone, to say what was handed on: a value may be a key */
export const namesOf = (args) => args.filter((a) => /^-/.test(a)).map((a) => a.replace(/=.*$/s, ""));
