// Keys of the game: arrows run and climb, Up also takes a limb that goes up, or jumps; Down lets go; Space jumps; Esc leaves.
// Letters never steer. Every one belongs to the message at once, and so does the space bar as soon as there is a draft.
const MOVES = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", Space: "jump" }, QUIET = new Set(["Shift", "CapsLock", "Control", "Alt", "Meta", "Fn"]);
export function createKeys({ press, leave }) {
  const down = new Map(), swallow = new Set(), is = (m) => [...down.values()].includes(m);
  const K = {
    get ix() { return (is("right") ? 1 : 0) - (is("left") ? 1 : 0); }, get iy() { return (is("up") ? 1 : 0) - (is("down") ? 1 : 0); }, get jump() { return is("jump") || is("up"); }, clear() { down.clear(); },
    /** Everything held now does nothing until it is let go: no held key may answer a question that has just come. */ block() { for (const c of down.keys()) swallow.add(c); down.clear(); },
    /** true: used here. false: not ours, handle it as usual. */
    event(e, { on, frozen, draft }) {
      if (e.type === "keyup") { swallow.delete(e.code); return down.delete(e.code); }
      if (swallow.has(e.code)) { if (e.repeat) return true; swallow.delete(e.code); } if (!on || frozen) return false; if (down.has(e.code)) return true; if (e.metaKey || e.ctrlKey || e.altKey || QUIET.has(e.key)) return false;
      if (e.code === "Escape") { K.clear(); leave(); return true; }
      const writing = e.isComposing || e.keyCode === 229 || e.key === "Process" || (e.code === "Space" && draft), move = writing ? null : MOVES[e.code]; if (move) { down.set(e.code, move); press(move); return true; } K.clear(); leave(); return false;
    },
  };
  return K;
}
