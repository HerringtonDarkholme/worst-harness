// Text size: "normal" or "small", with the same words in every theme. Option+H, /text and the menus call toggle(); the browser remembers the word.
//   const size = createSize("tower: text", () => { glass.hold(); fresh(); });   changed(): the lines are laid anew with the next picture
//   glass.update(dt, read, idle, zoom, size.of(px, 0.72))   px: how large a letter is in the window at the normal size
export const FINE = 12.5; // px in the window: small letters are never smaller than this, unless the normal ones already are
/** How large small letters are, as a share of the normal ones. */ export const smaller = (px, share, least = FINE) => Math.max(share, Math.min(1, least / px));
export function createSize(key, changed = () => {}) {
  let now = "normal"; try { if (localStorage.getItem(key) === "small") now = "small"; } catch { /* a private window forgets */ }
  return {
    get now() { return now; }, get small() { return now === "small"; }, /** 1 at the normal size */ of: (px, share) => (now === "small" ? smaller(px, share) : 1),
    toggle() { now = now === "normal" ? "small" : "normal"; try { localStorage.setItem(key, now); } catch { /* same */ } changed(now); },
  };
}
