/** The light of the room, a little with every picture (stage.work). Until the room can be shown: as much as the time allows. After that one small step, while something is still missing or has to be lit anew.
    Says true when the room can be shown and has not been set up yet. That is asked after every step, whichever it was: a step that nobody asks about could be the last one, and the room would stay dark. hurry: a recording waits for the whole light, and for the chip after every few steps; otherwise the chip gets as many steps as it is through with by the next picture. */
export const bake = (stage, laid, hurry = false) => {
  if (!stage.ready || (hurry && !stage.whole)) stage.work(26, hurry); else if (!stage.whole || stage.state.patches || stage.state.patch !== undefined) stage.work();
  return stage.ready && !laid;
};
