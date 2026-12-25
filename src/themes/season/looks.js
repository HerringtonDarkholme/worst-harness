// Which face she makes, and when she looks up. Only the choice is here: no picture, no page. heroine.js knows the eyes and the mouth of each mood.
//
// While the menu or the list of models is open she looks straight at the person, and for a moment after other clothes. Reading, working, thinking and dozing give
// way to that, for their eyes are elsewhere. A request, a failure, joy and her own words do not.

const ELSEWHERE = new Set(["read", "focus", "think", "doze"]);
export const AFTER = 3, LINGER = 0.7; // seconds: how long she looks after the clothes are on, and after the menu has closed, so that her eyes do not jump when it opens and closes fast

/** s: what is going on. The first that is true counts. */
export const moodOf = (s) => (s.voice && s.glad && !s.waiting ? "joy" : s.waiting ? "ask" : s.sour ? "pout" : s.glad && !s.busy ? "joy" : s.away ? "doze" : s.thinking ? "think" : s.kind === "read" || s.kind === "web" ? "read" : s.kind ? "focus" : s.speaking ? "glad" : "idle");

export function createGaze() {
  let left = 0, was = false;
  return {
    /** open: the menu or the list of models. dressing: other clothes are on their way, or the light still runs. Both in every frame. */
    update(dt, { open, dressing }) { left = open || dressing ? Math.max(left - dt, LINGER) : Math.max(0, left - dt); if (was && !dressing) left = AFTER; was = dressing; },
    get on() { return left > 0; }, /** The mood that is shown. "idle" looks to the front. */ of(mood) { return left > 0 && ELSEWHERE.has(mood) ? "idle" : mood; },
  };
}
