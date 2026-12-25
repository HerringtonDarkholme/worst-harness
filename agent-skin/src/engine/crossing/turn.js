// When the way draws its next picture. The new world is built on the same chip meanwhile, and an even 60 looks better than a jumping 120: a screen that is much faster gets every second picture.
const TURN = 10.5; // ms between two pictures at the least. 60, 75 and 90 Hz are followed, 120 gives 60, 144 gives 72
export const due = (gone) => gone >= TURN;
