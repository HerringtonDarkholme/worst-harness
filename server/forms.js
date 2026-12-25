// Forms and links that MCP servers ask the person to deal with.
import { oneLine } from "./describe.js";
import { visible } from "./visible.js";

const optionsOf = (schema) => {
  const named = schema.oneOf ?? schema.anyOf;
  if (named) return named.map((o) => ({ value: o.const, label: String(o.title ?? o.const) }));
  return schema.enum?.map((value, i) => ({ value, label: String(schema.enumNames?.[i] ?? value) }));
};

// The flat kind of JSON Schema that MCP allows for a form.
export const formFields = (schema) => Object.entries(schema?.properties ?? {}).map(([name, p]) => {
  const options = p.type === "array" ? optionsOf(p.items ?? {}) : optionsOf(p);
  const type = p.type === "array" ? "multi" : options ? "choice" : p.type === "boolean" ? "yesno" : p.type === "number" || p.type === "integer" ? "number" : "text";
  return { name, label: oneLine(p.title ?? name, 120), type, required: !!schema.required?.includes(name), ...(p.description && { hint: oneLine(p.description, 300) }), ...(options && { options }), ...(p.default !== undefined && { value: p.default }) };
});

// Checks what the page sent back. The MCP server gets only fields it asked for, in the types it asked for.
export const readForm = (fields, given) => {
  const values = {};
  for (const { name, label, type, options, required, value: original } of fields) {
    const raw = given && typeof given === "object" && Object.hasOwn(given, name) ? given[name] : undefined;
    const empty = raw === undefined || raw === null || raw === "" || (type === "multi" && Array.isArray(raw) && !raw.length);
    if (empty) { if (required) return { problem: `"${label}" needs an answer.` }; continue; }
    const listed = (v) => options?.some((o) => o.value === v);
    if (type === "number") { values[name] = Number(raw); if (!Number.isFinite(values[name])) return { problem: `"${label}" must be a number.` }; }
    else if (type === "yesno") values[name] = raw === true || raw === "true";
    else if (type === "choice" ? !listed(raw) : type === "multi" && !(Array.isArray(raw) && raw.every(listed))) return { problem: `"${label}" must be one of the listed options.` };
    else values[name] = type !== "text" ? raw : typeof original === "string" && raw === visible(original) ? original : String(raw); // left as it was offered, so the characters written out for the eye go back as they were
  }
  return { values };
};

// Only web addresses are ever offered, and written out so that a look-alike host shows as what it is.
export const safeLink = (url) => {
  if (!URL.canParse(url)) return null;
  const u = new URL(url);
  return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password ? u.href : null;
};
