// The prompt's helpers: pictures, @files, /commands, and forms that a connected tool asks for.
// It keeps no opinion on looks: `glass.menu` draws the choices, `say` writes a line.
import { EMOJI, findEmoji } from "./emoji.js";

const SHOWN = 8, STATUS = { connected: "connected", "needs-auth": "needs sign-in", failed: "failed", disabled: "off", pending: "connecting" }, URGENT = ["needs-auth", "failed", "pending", "connected", "disabled"];
const DOES = { "needs-auth": ["signin", "disable"], failed: ["reconnect", "disable"], disabled: ["enable"], connected: ["reconnect", "disable"], pending: ["disable"] }, VERB = { signin: "Sign in", reconnect: "Reconnect", enable: "Turn on", disable: "Turn off" };
const KINDS = ["image/png", "image/jpeg", "image/gif", "image/webp"], MAX = 5, BYTES = 5 * 1024 * 1024;

export function createPrompt({ input, game, glass, say, words, skin = () => [], option = (text) => say("option", text), sender = () => {} }) { // skin(): the commands of the theme itself, [{ name, description, args() }]
  let images = [], menu = null, form = null, closed = null, sent = null, servers = null; // sent: the last message, until the agent has it; servers: the /mcp list, { name } once one is chosen
  // closed: the word whose menu was dismissed
  const names = () => (images.length ? `${images.length} picture${images.length > 1 ? "s" : ""} attached. Backspace removes the last.` : "");
  const word = () => { const left = input.value.slice(0, input.selectionStart), file = left.match(/(?:^|\s)@([^\s@]*)$/), command = left.match(/^\/(\S*)$/), mid = left.match(/\s\/([a-z][\w:-]*)$/i), emoji = left.match(/(?:^|\s):([\w+-]{2,})$/), after = left.match(/^\/(\S+)\s+(\S*)$/), args = after && skin().find((c) => c.name === after[1].toLowerCase())?.args; return args ? { kind: "word", query: after[2], args } : file ? { kind: "file", query: file[1] } : command ? { kind: "command", query: command[1] } : mid ? { kind: "command", query: mid[1], mid: true } : emoji ? { kind: "emoji", query: emoji[1] } : null; };
  const show = (kind, items, at = 0) => { menu = items.length ? { kind, items, at } : null; draw(); }; // at -1: nothing is chosen yet, so Enter still sends
  const draw = () => { // a window of the list, so that a long one scrolls
    if (!menu) return glass.menu([], 0, names()); const n = menu.items.length, from = Math.max(0, Math.min(menu.at - (SHOWN >> 1), n - SHOWN)), more = n > SHOWN ? `${menu.at + 1} of ${n}. ` : "";
    glass.menu(menu.items.slice(from, from + SHOWN).map((i) => i.text), menu.at - from, servers ? `${more}${servers.name ? servers.name : "Type to filter"}. Enter chooses, Esc goes back.` : `${more}${names()}`);
  };
  const listServers = () => {
    const all = game.state.mcp ?? [], keep = menu?.items[menu.at]?.value, one = all.find((m) => m.name === servers.name); if (servers.name && !one) servers.name = null;
    const q = input.value.trim().toLowerCase(), items = servers.name ? DOES[one.status].map((v) => ({ value: v, text: VERB[v] })) : all.filter((m) => m.name.toLowerCase().includes(q)).sort((a, b) => URGENT.indexOf(a.status) - URGENT.indexOf(b.status) || a.name.localeCompare(b.name)).map((m) => ({ value: m.name, text: `${m.name}  ${STATUS[m.status] ?? m.status}${m.status === "connected" ? `, ${m.tools} tool${m.tools === 1 ? "" : "s"}` : ""}` }));
    menu = { kind: "mcp", items: items.length ? items : [{ value: null, text: "Nothing matches" }], at: 0 }; menu.at = Math.max(0, menu.items.findIndex((i) => i.value === keep)); draw();
  };
  const closeServers = () => { servers = null; input.value = ""; glass.write(""); show(null, []); };
  const refresh = () => {
    if (servers) return listServers();
    // A whole :name: becomes its picture as soon as it is closed.
    { const end = input.selectionStart, whole = input.value.slice(0, end).match(/(?:^|\s)(:([\w+-]+):)$/); if (whole && EMOJI.has(whole[2])) { input.setRangeText(EMOJI.get(whole[2]), end - whole[1].length, end, "end"); glass.write(input.value, input.selectionStart); } }
    const w = form ? null : word(); if (!w) { closed = null; return show(null, []); } if (closed === w.kind) return;
    if (w.kind === "file") return game.act("files", { query: w.query }); { const q = w.query.toLowerCase(); if (w.kind === "word") return show("word", w.args().filter((i) => i.value.startsWith(q)), q ? 0 : -1); } if (w.kind === "emoji") return show("emoji", findEmoji(w.query).map(([n, c]) => ({ value: c, text: `${c}  :${n}:` })));
    // The agent's commands that begin like this come first, so that Enter never takes one of the skin by accident. The skin's own are always in sight; for "/" alone they lead to /theme at once.
    const q = w.query.toLowerCase(), own = w.mid ? [] : skin(), mine = own.filter((c) => c.name.startsWith(q)).map((c) => ({ ...c, description: `this skin: ${c.description}` })), known = (game.state.choices?.commands ?? []).filter((c) => !own.some((o) => o.name === c.name)), all = game.state.mcp?.length && !known.some((c) => c.name === "mcp") ? [...known, { name: "mcp", description: "Connected tool servers" }] : known;
    const near = (c) => c.name.toLowerCase().startsWith(q) || c.name.toLowerCase().split(":").pop().startsWith(q), found = [...all.filter(near), ...(w.mid ? [] : all.filter((c) => !near(c) && c.name.toLowerCase().includes(q)))], first = q ? [] : mine.slice(0, 1), rest = mine.slice(first.length), room = Math.max(SHOWN >> 1, SHOWN - first.length - rest.length), some = Math.max(0, SHOWN - first.length - Math.min(room, found.length));
    show("command", [...first, ...found.slice(0, room), ...rest.slice(0, some), ...found.slice(room), ...rest.slice(some)].map((c) => ({ value: c.name, text: `/${c.name}  ${(c.description ?? "").split("\n")[0].slice(0, 70)}` })), w.mid ? -1 : 0);
  };
  const take = () => { const w = word(), item = menu?.items[Math.max(0, menu.at)]; if (!w || !item) return; const end = input.selectionStart, start = end - w.query.length - (w.kind === "emoji" ? 1 : 0); input.setRangeText(w.kind === "emoji" || w.kind === "word" ? item.value : `${item.value} `, start, end, "end"); show(null, []); glass.write(input.value, input.selectionStart); };

  // pictures: pasted or dropped
  const attach = async (files) => {
    for (const f of files) {
      if (!KINDS.includes(f.type)) { if (f.type.startsWith("image/")) say("warn", `${f.name || "That picture"} is not a PNG, JPEG, GIF or WebP.`); else seek(f); continue; }
      if (f.size > BYTES) { say("warn", `${f.name || "That picture"} is larger than 5 MB.`); continue; } if (images.length >= MAX) { say("warn", `Only ${MAX} pictures fit in one message.`); break; }
      const slot = { media: f.type, data: "" }; images.push(slot);
      slot.data = await new Promise((done) => { const r = new FileReader(); r.onload = () => done(r.result.split(",")[1]); r.onerror = () => done(""); r.readAsDataURL(f); }); if (!slot.data) { images = images.filter((x) => x !== slot); say("warn", "That picture could not be read."); }
    }
    draw();
  };
  const onPaste = (e) => { const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/")); if (files.length) { e.preventDefault(); attach(files); } }, onOver = (e) => e.preventDefault(), onDrop = (e) => { e.preventDefault(); attach([...e.dataTransfer.files]); };
  addEventListener("paste", onPaste); addEventListener("dragover", onOver); addEventListener("drop", onDrop);

  // A file that is no picture: the browser does not say where it lies, so it is looked for by its name in the folder of the agent.
  const sought = new Set(), seek = (f) => { if (!f.name) return; if (!game.state.connection) return say("warn", "Files need a real agent. The demo has none."); sought.add(f.name); game.act("files", { query: f.name }); };
  const found = (e) => { if (!sought.delete(e.query)) return false; const path = e.list.find((p) => p.split("/").pop() === e.query); if (!path) say("warn", `${e.query} is not in this folder, and the browser does not say where it is. Type its path after @.`); else { const at = input.selectionStart, gap = at && !/\s$/.test(input.value.slice(0, at)) ? " " : ""; input.setRangeText(`${gap}@${/\s/.test(path) ? `"${path}"` : path} `, at, input.selectionEnd, "end"); glass.write(input.value, input.selectionStart); } return true; };

  // forms: one question at a time, answered in the prompt. picked: the marked choices of one that takes several
  const picked = new Set();
  const ask = () => { const f = form.fields[form.at]; if (!f) { const { id, values } = form; form = null; return game.act("form", { id, ok: true, values }); } say("ask", `${f.label ?? f.name}${f.required ? "" : " (Enter skips)"}`); const { id } = form, { at } = form, open = () => form?.id === id && form.at === at; picked.clear(); (f.type === "yesno" ? ["Yes", "No"] : f.options ?? []).forEach((o, i) => option(`${i + 1}. ${o.label ?? o}`, i, open)); if (f.hint) say("dim", f.hint); if (f.type === "multi") { say("dim", "Click each one you want, then Send. Or type the numbers, for example 1 3."); sender([], open); } if (f.value !== undefined) say("dim", `Now: ${f.value}`); };
  const answer = (text) => {
    const f = form.fields[form.at], options = f.type === "yesno" ? [true, false] : (f.options ?? []).map((o) => o.value ?? o), one = (t) => { const n = Number(t); return Number.isInteger(n) && n >= 1 && n <= options.length ? options[n - 1] : f.type === "yesno" ? { yes: true, y: true, no: false, n: false }[t.toLowerCase()] : options.find((o) => String(o).toLowerCase() === t.toLowerCase()); };
    let v; if (!text) { if (f.required && f.value === undefined) return say("warn", "This one needs an answer. Esc cancels the form."); v = f.value; } else if (f.type === "number") { v = Number(text); if (!Number.isFinite(v)) return say("warn", "Please type a number."); } else if (f.type === "multi") { v = text.split(/[\s,]+/).filter(Boolean).map(one); if (v.includes(undefined)) return say("warn", "Please use the numbers above."); } else if (f.type === "yesno" || f.type === "choice") { v = one(text); if (v === undefined) return say("warn", "Please pick one of the answers above."); } else v = text;
    if (v !== undefined) form.values[f.name] = v; say("you", f.type === "yesno" && v !== undefined ? (v ? "Yes" : "No") : text || "Skipped"); form.at++; ask();
  };

  return {
    get form() { return !!form; }, get open() { return servers ? "servers" : menu ? "menu" : null; }, refresh, draw, attach, hide() { if (menu && !servers) show(null, []); },
    // the pictures that wait in the prompt, so that a draft can be put aside whole
    get pictures() { return images; }, set pictures(list) { images = [...list]; draw(); }, dispose() { removeEventListener("paste", onPaste); removeEventListener("dragover", onOver); removeEventListener("drop", onDrop); },
    /** A choice of the form was pressed; without a number the marked ones are sent. */ pick(i) { const f = form?.fields[form.at]; if (!f) return; if (f.type !== "multi") return i !== undefined && answer(String(i + 1)); const { id, at } = form, open = () => form?.id === id && form.at === at; if (i === undefined) return picked.size && answer([...picked].sort((a, b) => a - b).map((n) => n + 1).join(" ")); if (!picked.delete(i)) picked.add(i); sender([...picked].sort((a, b) => a - b).map((n) => f.options[n].label ?? f.options[n]), open); },
    files(e) { if (found(e)) return; const w = word(); if (w?.kind === "file" && w.query === e.query) show("file", e.list.map((p) => ({ value: /\s/.test(p) ? `"${p}"` : p, text: p }))); },
    openForm(e) { form = { ...e, at: 0, values: {} }; say("ask", `${e.server} asks: ${e.message}`); say("dim", "Do not type passwords here. Esc cancels."); ask(); },
    openLink(e) { say("ask", `${e.server} wants you to open a page: ${e.message}`); say("option", e.url); },
    // for a change of theme; a picture that is still being read goes on into the same slot
    keep() { if (servers) closeServers(); return { images, sent, closed, form: form && { at: form.at, values: form.values } }; }, restore(k) { ({ images, sent, closed } = k); if (form && k.form) Object.assign(form, k.form); draw(); },
    withdraw(id) { if (form && (id === undefined || form.id === id)) form = null; }, reset() { form = null; images = []; closed = servers = sent = null; show(null, []); },
    servers() { if (!game.state.mcp?.length) return say("dim", "No tool servers are set up."); servers = { name: null }; menu = null; listServers(); }, serversChanged() { if (servers) listServers(); },
    // a message stays here until the agent has it; refused, it goes back into the prompt
    sending(text, pictures) { sent = { text, pictures }; }, taken() { sent = null; }, refused() { if (!sent || input.value || images.length) return; input.value = sent.text; images = sent.pictures; sent = null; glass.write(input.value); draw(); },
    takeImages() { const out = images.filter((i) => i.data); images = []; draw(); return out; }, get waiting() { return images.some((i) => !i.data); },
    // true when the key was used here
    key(e) {
      if (servers && (e.key === "Enter" || e.key === "Tab")) { const v = menu.items[menu.at].value; if (!v) return true; if (servers.name) { const { name } = servers; closeServers(); say("dim", `${VERB[v]}: ${name}`); game.act("mcp", { name, do: v }); } else { servers.name = v; input.value = ""; glass.write(""); menu = null; listServers(); } return true; }
      if (servers && e.key === "Escape") { if (servers.name) { const back = servers.name; servers.name = null; menu = { items: [{ value: back }], at: 0 }; listServers(); } else closeServers(); return true; }
      if (menu) { if (e.key === "ArrowDown" || e.key === "ArrowUp") { menu.at = menu.at < 0 ? (e.key === "ArrowDown" ? 0 : menu.items.length - 1) : (menu.at + (e.key === "ArrowDown" ? 1 : -1) + menu.items.length) % menu.items.length; draw(); return true; } if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey && menu.at >= 0 && !(menu.kind === "command" && word()?.query === menu.items[menu.at]?.value))) { const go = menu.kind === "word" && e.key === "Enter"; take(); return !go; /* a whole command: it is sent at once */ } if (e.key === "Escape") { closed = menu.kind; show(null, []); return true; } }
      if (form) { if (e.key === "Escape") { const { id } = form; form = null; say("dim", "Form cancelled."); game.act("form", { id, ok: false }); return true; } if (e.key === "Enter" && !e.shiftKey) { const t = input.value.trim(); input.value = ""; glass.write(""); answer(t); return true; } return false; }
      if (e.key === "Backspace" && !input.value && images.length) { images.pop(); draw(); return true; }
      return false;
    },
  };
}
