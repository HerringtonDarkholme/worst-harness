// A little colour for code: words of the language, strings, numbers, notes. One line at a time; what reaches over a line end (a long note, a long string) is
// carried in `state`. It never changes a letter, and a language it does not know stays plain.
//   tint(line, lang, state) -> { parts: [{ text, as }], state }     as: null | "key" | "str" | "num" | "rem" | "add" | "cut"
const SAME = { javascript: "js", jsx: "js", ts: "js", tsx: "js", typescript: "js", mjs: "js", cjs: "js", vue: "js", svelte: "js", json: "json", jsonc: "json", json5: "json", python: "py", bash: "sh", shell: "sh", zsh: "sh", console: "sh", fish: "sh", golang: "go", rs: "rust", "c++": "c", cpp: "c", h: "c", hpp: "c", cs: "java", csharp: "java", kt: "java", kotlin: "java", swift: "java", scala: "java", dart: "java", php: "java", solidity: "java", sol: "java", rb: "ruby", yml: "yaml", toml: "yaml", ini: "yaml", env: "yaml", dockerfile: "yaml", docker: "yaml", makefile: "sh", make: "sh", html: "xml", svg: "xml", patch: "diff", scss: "css", less: "css", psql: "sql", mysql: "sql", postgres: "sql", postgresql: "sql", graphql: "js", gql: "js", nix: "sh", lua: "lua", elixir: "ruby", zig: "rust" };
const W = (s) => new Set(s.split(" "));
const KEYS = {
  js: W("abstract any as async await boolean break case catch class const continue declare default delete do else enum export extends false finally for from function get if implements import in infer instanceof interface keyof let namespace never new null number of private protected public readonly return satisfies set static string super switch this throw true try type typeof undefined unknown var void while yield fragment query mutation"),
  py: W("False None True and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return self try while with yield"),
  sh: W("case do done elif else esac exit export fi for function if in local return set then until while cd echo sudo source"),
  go: W("break case chan const continue default defer else fallthrough false for func go goto if import interface iota map nil package range return select struct switch true type var string int bool error byte any"),
  rust: W("as async await bool break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static str String struct super trait true type unsafe use usize where while i32 i64 u8 u32 u64 f32 f64 Some None Ok Err Option Result Vec"),
  c: W("auto bool break case catch char class const constexpr continue default delete do double else enum extern false float for friend if include inline int long namespace new nullptr operator private protected public return short signed sizeof static struct switch template this throw true try typedef typename union unsigned using virtual void volatile while define ifdef ifndef endif pragma"),
  java: W("abstract as async await base bool boolean break byte case catch char class const constructor continue contract data default do double echo else enum event external extends final finally float for foreach fun func function guard if implements import in init int interface internal is let long mapping memory module namespace new nil null object override package payable pragma private protected protocol public readonly record return returns sealed short static string String struct super switch this throw throws true false try uint uint256 address using val var view virtual void when where while with"),
  ruby: W("BEGIN END alias and begin break case class def defmodule defp do else elsif end ensure false fn for if in module next nil not or raise redo require rescue retry return self super then true undef unless until when while with yield"),
  lua: W("and break do else elseif end false for function goto if in local nil not or repeat return then true until while"), css: W("important"), json: W("true false null"), yaml: W("true false null yes no on off FROM RUN CMD COPY ADD ENV WORKDIR EXPOSE ENTRYPOINT ARG"),
  sql: W("select from where and or not in is null as on join left right inner outer full cross group by order having limit offset insert into values update set delete create table index view drop alter add column primary key foreign references unique default distinct union all case when then else end exists between like count sum avg min max with returning begin commit rollback true false asc desc"),
};
const NOTE = { js: "//", go: "//", rust: "//", c: "//", java: "//", css: null, py: "#", sh: "#", ruby: "#", yaml: "#", sql: "--", lua: "--", json: "//" }, LONG = new Set(["js", "go", "rust", "c", "java", "css", "sql", "json"]);
export const known = (lang) => { const l = SAME[lang] ?? lang; return l === "diff" || l === "xml" || l in KEYS ? l : null; };
export function tint(line, lang, state = null) {
  const l = known(lang), out = []; if (!l) return { parts: [{ text: line, as: null }], state: null };
  const put = (text, as = null) => { if (!text) return; const p = out[out.length - 1]; if (p && p.as === as) p.text += text; else out.push({ text, as }); };
  if (l === "diff") { put(line, /^(?:\+\+\+|---|@@|diff |index )/.test(line) ? "rem" : line[0] === "+" ? "add" : line[0] === "-" ? "cut" : null); return { parts: out, state: null }; }
  let i = 0, open = state; const till = (end, as) => { const to = line.indexOf(end, i); if (to < 0) { put(line.slice(i), as); i = line.length; } else { put(line.slice(i, to + end.length), as); i = to + end.length; open = null; } };
  if (open) till(open[0], open[1]);
  const keys = KEYS[l], note = NOTE[l];
  while (i < line.length) {
    const c = line[i], two = line.slice(i, i + 2);
    if (l === "xml") { if (line.startsWith("<!--", i)) { open = ["-->", "rem"]; till("-->", "rem"); continue; } const tag = /^<\/?[\w:-]+|^\/?>/.exec(line.slice(i)); if (tag) { put(tag[0], "key"); i += tag[0].length; continue; } const str = /^=("[^"]*"?|'[^']*'?)/.exec(line.slice(i)); if (str) { put("="); put(str[1], "str"); i += str[0].length; continue; } put(c); i++; continue; }
    if (LONG.has(l) && two === "/*") { open = ["*/", "rem"]; const from = i; i += 2; const to = line.indexOf("*/", i); i = from; if (to < 0) { put(line.slice(i), "rem"); i = line.length; } else { put(line.slice(from, to + 2), "rem"); i = to + 2; open = null; } continue; }
    if (note && line.startsWith(note, i) && (note !== "#" || i === 0 || /\s/.test(line[i - 1])) && !(note === "//" && line[i - 1] === ":")) { put(line.slice(i), "rem"); break; }
    if (l === "py" && (two + line[i + 2] === '"""' || two + line[i + 2] === "'''")) { const q = c.repeat(3); put(q, "str"); i += 3; open = [q, "str"]; till(q, "str"); continue; }
    if (c === '"' || c === "'" || (c === "`" && (l === "js" || l === "go" || l === "sh"))) {
      if (c === "'" && (l === "rust" || l === "yaml") && !/^'(?:[^'\\]|\\.)*'/.test(line.slice(i))) { put(c); i++; continue; }
      let j = i + 1; while (j < line.length && line[j] !== c) j += line[j] === "\\" ? 2 : 1; const shut = j < line.length; put(line.slice(i, j + 1), l === "json" && /^\s*:/.test(line.slice(j + 1)) ? "key" : "str"); i = j + 1; if (!shut && c === "`" && l !== "sh") open = ["`", "str"]; continue;
    }
    const word = /^[A-Za-z_$@#][\w$-]*/.exec(line.slice(i)); if (word && (l !== "css" || !/^[#@]/.test(c) || c === "@")) {
      let w = word[0]; if (l !== "css" && l !== "yaml" && l !== "sh") w = /^[^-]+/.exec(w)[0]; const rest = line.slice(i + w.length), plain = w.replace(/^[#@]/, "");
      put(w, l === "yaml" && /^\s*[:=](?:\s|$|")/.test(rest) && !line.slice(0, i).trim().replace(/^-/, "") ? "key" : l === "css" ? (c === "@" || (/^\s*:/.test(rest) && /[{;]?\s*$/.test(line.slice(0, i))) ? "key" : null) : keys.has(l === "sql" ? w.toLowerCase() : c === "#" ? plain : w) && line[i - 1] !== "." ? "key" : null); i += w.length; continue; }
    const num = /^(?:0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)[a-z%]*/.exec(line.slice(i)); if (num) { put(num[0], "num"); i += num[0].length; continue; }
    put(c); i++;
  }
  return { parts: out, state: open };
}
