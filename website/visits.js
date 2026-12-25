// Only in a build with VISITS=1: counts the visits of the website with Vercel's Web Analytics. Neither the package nor the skin has it. Vercel serves the counter itself, from the page's own address, once it is switched on there.
// One visit is one page view. Reported are the bare address of the page, the site that led here, country, system and browser. Never anything that was typed, and nothing behind ? or # of an address.
export function count(w = window) {
  const { protocol, hostname } = w.location, d = w.document; if (protocol !== "https:" || /^(localhost|127\..*|\[::1\])$/.test(hostname)) return; // on a computer of one's own nothing is asked for
  let sent = false; w.va = function () { (w.vaq = w.vaq || []).push(arguments); };
  w.va("beforeSend", (event) => { if (sent || event.type === "event") return null; sent = true; return { ...event, url: event.url.split(/[?#]/)[0] }; });
  try { const from = d.referrer ? `${new URL(d.referrer).origin}/` : ""; Object.defineProperty(d, "referrer", { configurable: true, get: () => from }); } catch {}
  const start = () => { const s = d.createElement("script"); s.async = true; s.fetchPriority = "low"; s.src = "/_vercel/insights/script.js"; s.onerror = () => s.remove(); d.head.append(s); };
  const later = () => w.setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(start, { timeout: 4000 }) : start()), 2000); /* the first picture and the keys come first */ if (d.readyState === "complete") later(); else w.addEventListener("load", later, { once: true });
}
if (typeof window !== "undefined") count();
