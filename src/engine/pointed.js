// What the pointer rests on now: the control a theme last gave to cursor.show(), or null. It is also what is lit, so the keys ask here before Enter allows anything.
const same = (a, b) => a?.name === b?.name && a?.payload?.choice === b?.payload?.choice;
export const pointed = { control: null, newer: false, words: false, // words: the pointer is on words that can be marked (marking.js). newer: the pointer came here after the last arrow key
  at(control) { if (!same(control, this.control)) this.newer = !!control; this.control = control ?? null; } };
/** True while the pointer rests on Deny. */
export const onDeny = () => pointed.control?.name === "answer" && pointed.control.payload?.choice === "deny";
