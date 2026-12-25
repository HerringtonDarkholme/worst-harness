// Only in a build with a token for it (VISITS=... or "visits" in place.json): counts the visits of the website with Cloudflare's Web Analytics. Neither the package nor the skin has it.
// The tag stands only here, in the page around the skin, and not behind the switch in the dashboard: that one would put it into every page, so also into the frame where people type, and count each visit twice.
// Reported are the bare address of the page, the site that led here, times of loading, country, system and browser. Never anything that was typed, and nothing behind ? or # of an address.
export function count(token, w = window) {
  const { protocol, hostname, pathname, search, hash } = w.location, d = w.document; if (!token || protocol !== "https:" || /^(localhost|127\..*|\[::1\])$/.test(hostname)) return; // on a computer of one's own nothing is asked for
  try { const from = d.referrer ? `${new URL(d.referrer).origin}/` : ""; Object.defineProperty(d, "referrer", { configurable: true, get: () => from }); } catch {}
  const start = () => { if (search || hash) w.history.replaceState(w.history.state, "", pathname); /* the counter cuts it off too, but this does not depend on it */ const s = d.createElement("script"); s.type = "module"; s.fetchPriority = "low"; s.setAttribute("data-cf-beacon", JSON.stringify({ token, spa: false })); s.src = "https://static.cloudflareinsights.com/beacon.min.js"; s.onerror = () => s.remove(); d.body.append(s); };
  const later = () => w.setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(start, { timeout: 4000 }) : start()), 2000); /* the first picture and the keys come first */ if (d.readyState === "complete") later(); else w.addEventListener("load", later, { once: true });
}
if (typeof window !== "undefined") count(VISITS_TOKEN);
