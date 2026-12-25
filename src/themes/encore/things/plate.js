// The brass plate beside the notebook: who writes here, writes where a poet sat. It does nothing. A picture of a real thing made in Blender: art/plate.py holds the words, art/plate.sh makes it anew.
const FRAME = [0.05, 0.045, 0.07, 0.085]; // how far the picture goes beyond the clear pane, for its shadow: left, top, right, bottom, in widths of the pane, as in art/plate.py
export const plate = ({ room, thing, shadow }) => {
  const under = shadow(9.02, 0.6), body = room.over(thing("brass", 9.04), { much: 0.0, low: 1.0, more: "{ vec2 e=min(q,1.-q); float rim=1.-smoothstep(.03,.12,min(e.x,e.y*.7)); c*=mix(1.,.72,rim); c+=c*roomOn[0]*roomSees(P,roomDesk(P.y),roomAt[0].xyz)*rim*.9; }" }); // the writing keeps its brightness, the frame takes the light
  return { lay(L) { const r = L.plate, w = r[2] - r[0], u = L.u; under.at([r[0] - 10 * u, r[3] - 22 * u, r[2] + 16 * u, r[3] + 11 * u]); body.at([r[0] - FRAME[0] * w, r[1] - FRAME[1] * w, r[2] + FRAME[2] * w, r[3] + FRAME[3] * w]); }, update() {}, pick: () => null };
};
