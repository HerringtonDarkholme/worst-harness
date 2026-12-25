// Who is at work: the agent's own name, for every sentence that says where words go ("Message Codex").   agentName(game.state) -> "Claude" | "Codex" | "fx"
const NAMES = { claude: "Claude", codex: "Codex", fx: "fx" };
export const agentName = (state) => NAMES[state?.session?.agent] ?? NAMES.claude;
