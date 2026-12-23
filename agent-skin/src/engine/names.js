// claude-opus-5-6 becomes Opus 5.6; names that are already short stay as they are.
export const short = (name) => name.replace(/^claude-([a-z]+)-?/, (_, f) => `${f[0].toUpperCase()}${f.slice(1)} `).replace(/-\d{8}$/, "").replace(/(\d)-(\d)/, "$1.$2").trim();
/** The name of a subagent, from its story. The second Explore of a task is "Explore 2", the same on its sign, in the text and over its conversation. */
export const titled = (t) => (t ? `${t.name}${t.nth > 1 ? ` ${t.nth}` : ""}` : "");
