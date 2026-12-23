// What waits for an answer, and which of it lies on top. The harness, the keys and the line to the agent all ask here, so an answer always goes to what one sees.
//   frontOf(state)    { kind, of } or null. kind: gate | plan | ask | form | offer | link. offer: a form without fields, which is only accepted or declined
//   sameFront(a, b)   still the same request, also when it was told again
//   YESNO             the kinds that are answered with yes or no. yesNo(state): the kind of the one on top when it is one of them, or null: what Allow and Deny of a theme answer now
export const YESNO = new Set(["gate", "plan", "offer", "link"]);
export const yesNo = (s) => { const kind = frontOf(s)?.kind; return YESNO.has(kind) ? kind : null; };
export const frontOf = (s) => (s.gate ? { kind: "gate", of: s.gate } : s.plan ? { kind: "plan", of: s.plan } : s.ask ? { kind: "ask", of: s.ask } : s.form ? { kind: s.form.fields?.length ? "form" : "offer", of: s.form } : s.link ? { kind: "link", of: s.link } : null);
const said = (e) => [e.id, e.number, e.tool, e.detail, e.text, e.question, e.message, e.url].join("\n");
export const sameFront = (a, b) => (!a || !b ? a === b : a.kind === b.kind && (a.of === b.of || (a.of.id !== undefined && said(a.of) === said(b.of))));
