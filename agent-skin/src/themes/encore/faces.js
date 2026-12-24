// Every face of the club, named here once and nowhere else (the files: fonts.css). Nothing in this room is newer than the seventies: what is printed is set in the slab letters of wood type, what is typed comes from a typewriter, what is written by hand stands on tape.
import { LABEL, TEXT } from "../../engine/fonts.js";
export const LOUD = LABEL, SAID = "'Encore Text', 'Barlow Condensed', sans-serif", CODE = TEXT, HAND = "'Encore Hand', 'National Park', sans-serif", TYPED = "'Encore Type', 'Sometype Mono', monospace";
/** What a face needs besides its size, see `trim` in text.js of the engine: the typewriter stands a little closer than it came, and its thin strokes get a little more light. The poster face leaves the point of a file name no room, so that is given to it. */
export const CUTS = { "Encore Loud": { space: -0.012, point: true }, "Encore Text": { stroke: 0.02, space: -0.045 }, "Encore Code": { stroke: 0.016 } };
export const POSTER = 1.36, SHEET = 1.14; // so that small letters are as high as others of the same size: both faces are low ones
/** A font for a canvas; px: as high as an ordinary face of that size. */
export const print = (px) => `400 ${(px * 1.2).toFixed(2)}px ${LOUD}`, typed = (px, weight = 400) => `${weight} ${(px * SHEET).toFixed(2)}px ${SAID}`;
