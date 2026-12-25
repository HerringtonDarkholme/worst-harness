// The words of the first screen, the same as in the film. "# " a comment, "$ " a command, "> " a line of the choice, "= " what the command prints, "! " its last word, "-" small and grey. The first line stands there at once, the next ones are typed
export default (site) => ({
  rows: ["# everyone is building an AI agent.", "# everyone is building a 3D game.", "# i'm building both.", "", `$ ${site.install}`, "= zero ergonomics", "= zero readability", "= zero human code", "! but 100% fun!", "", "> Start with sound", "> Start without sound", `-${site.published ? "This is a demo. A script plays the agent." : "This is a demo. A script plays the agent. npx: coming soon."}`],
  red: "That button doesn't work here. Enter does.",
});
