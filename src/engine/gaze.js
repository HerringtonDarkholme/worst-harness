// The view follows the hand a little, but never while the hand is at work: a control must not slide away under the pointer.
//   const gaze = createGaze();   gaze.look(x, y, rest)   the pointer, -1..1, and whether it is over controls   gaze.press()   a button went down: stop at once
//   gaze.update(dt) -> { x, y, go }   where the head is, -1..1, and how freely it moves, 0..1 (for a theme that also rocks by itself)
// Over the open view the head arrives in about half a second. Over the controls it brakes within a tenth of a second and stays where it is.
export function createGaze({ still = false, speed = 5, brake = 24, free = 4 } = {}) {
  const want = { x: 0, y: 0 }, head = { x: 0, y: 0, go: 1 }, clamp = (v) => Math.min(1, Math.max(-1, v)); let rest = false, pressed = 0;
  return {
    look(x, y, over = false) { want.x = clamp(x); want.y = clamp(y); rest = over; },
    press() { pressed = 0.4; head.go = 0; },
    get head() { return head; },
    update(dt) {
      pressed = Math.max(0, pressed - dt); const hold = rest || pressed > 0; head.go += ((hold ? 0 : 1) - head.go) * (1 - Math.exp(-(hold ? brake : free) * dt)); if (hold && head.go < 0.02) head.go = 0;
      if (still) { head.x = head.y = 0; return head; } const k = 1 - Math.exp(-speed * head.go * dt); head.x += (want.x - head.x) * k; head.y += (want.y - head.y) * k; return head;
    },
  };
}
