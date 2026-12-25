// The first key in the first world. Enter, Space and a click start it, that is the theme's own. But many begin to write at once: such a key starts the world too, and nothing of the text is lost.
//   firstWords({ input: () => element, begin: () => {} })   begin may be called more than once. Returns what takes it away again.
/** Does this key write something, or belong to an input method (Chinese, Japanese) or an accent? */
export const writes = (e) => !e.ctrlKey && !e.metaKey && (!e.altKey || !!e.getModifierState?.("AltGraph")) && e.key !== " " && (e.isComposing || e.keyCode === 229 || e.key === "Dead" || [...(e.key ?? "")].length === 1);
export function firstWords({ input, begin, view = window }) {
  const end = () => { view.removeEventListener("keydown", key, true); view.removeEventListener("input", words, true); };
  // before the theme hears of the key: then the world has begun, and the theme does with it what it always does ("?" opens the help)
  const key = (e) => { if (e.key === "Enter" || e.key === " ") return end(); if (!writes(e)) return; end(); begin(); if (view.document.activeElement !== input()) input()?.focus(); };
  const words = (e) => { if (e.target === input()) { end(); begin(); } }; // pasted or dictated, without a key of its own
  view.addEventListener("keydown", key, true); view.addEventListener("input", words, true); if (view.top === view) input()?.focus(); /* inside another page the focus is that page's */ return end;
}
