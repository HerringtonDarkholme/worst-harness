// Everything about places that the words need and places.js does not say yet: the sign for the state, the signs of the subagents, the row that takes "always",
// and the menu. The rest comes from places.js unchanged. Nothing else in this folder holds a number for a position.
//   seats(W, H, n) -> all of layout(W, H), and: signs.status, signs.help, door (the opening of the left tunnel; no higher, or its plate covers words of the board in a small window), guests [{ tag, box }] for n subagents, scale (letters for the pitch of a flap), low (the rail under the board: small plates hang from its top edge, clear of the cards and their slot)
import { layout, PLACES } from "./places.js";

const TALL = [0.838, 0.867], BOX = 0.765, DOOR = [0.0376, 0.5945, 0.1071, 0.676], B = PLACES.board, S = PLACES.signs;
/** How large the type is for a flap: text.js writes 1 / 1.42 of a line; the board wants its own share. */
export const SCALE = (B.letter * 1.42) / B.pitch;
const LINES = Math.min(12, B.lines), AIR = B.lines > 12 ? 0.35 : 0; // the chalks on the ledge lie before the thirteenth line, so it stays free, with a part of it above the first
export function seats(W, H, n = 0) {
  const L = layout(W, H), few = n <= 3, across = few ? 3 : 6, wide = few ? 0.29 : 0.148, first = 0.0347, step = (0.9306 - wide) / (across - 1);
  const guests = L.guests ?? Array.from({ length: Math.min(6, n) }, (_, i) => { const u = first + step * i; return { tag: L.rect([u, TALL[0], u + wide, TALL[1]]), box: L.rect([u, BOX, u + wide, TALL[0]]) }; });
  const gap = S.branch[0] - S.folder[2], help = [S.menu[0] - gap - 0.082, S.menu[1], S.menu[0] - gap, S.menu[3]];
  return { ...L, door: L.door ?? L.rect(DOOR), board: L.rect([B.words[0], B.words[1] + AIR * B.pitch, B.words[2], B.words[1] + (AIR + LINES) * B.pitch]), guests, signs: { ...L.signs, help: L.signs.help ?? L.rect(help), status: L.signs.status ?? L.rect([S.cost[2] + gap, S.menu[1], help[0] - gap, S.menu[3]]) }, low: L.rect([B.words[0], PLACES.tool.row[3] + 0.0042, B.words[2], B.frame[3] - 0.0005]), pitch: B.pitch * L.high, prose: (B.words[2] - B.words[0]) * 0.9 * L.wide, count: LINES, cells: PLACES.tool.cells };
}
