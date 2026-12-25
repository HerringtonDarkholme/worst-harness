# Credits for Encore

**In short:** all pictures were made for this theme, most of them with an image generator. No photograph, cover, logo or lettering of anybody else is in what we ship. The music is the user's own. The terms of both generators still have to be checked before any public release (last section).

## Pictures made with an image generator

Made with the image tool of Codex on 2026-12-23, from our own descriptions, then cut out, coloured and sized by scripts. "Words only" means that nothing but our text was given. "Own piece" means that a piece of our own earlier generated picture was given as well, for angle and light. That earlier picture (`layout-d4.jpg`) goes back, step by step, to pictures made from words only.

| Files in `src/themes/encore/pictures/` | What | Given to the generator |
|---|---|---|
| room | the club; the stage was emptied so that the band can move before it | words only for the club, our own club picture for the empty stage |
| drummer, kit, pianist | the two at the back: body, arms, hands, drums | own piece |
| singer-parts | the singer's two heads and three arms | our own picture of the singer |
| singer-bones, singer-form, parts-form | numbers for his movement, computed from these pictures (`play/alive/*.py`) | nothing |
| people | two of the house who pass at the back | words only |
| scope, zip-open, meter, sticker, note, fragile, bolt, card (the white sleeve), transformer, crate, plate (the small one with the model) | single things | words only |
| mic | microphone on its stand | words only |
| liz-rest | the lizard | words only |
| liz-head, liz-tail, liz-walk-a, liz-walk-b | its other poses | our liz picture |
| tv | the large set, joined from two halves | own piece |
| case | the flight case, joined from two halves (own piece), with old bar wood laid in by script (words only) | see left |
| deck, reel-full, reel-empty, amp, knob, portable, set-a, set-b, set-c, fronts (labels and edges of the tape boxes), recorder, cables, jacket, pedal-a, pedal-b, prism | single things | own piece |
| singer | an invented man, seen from behind | own piece |
| book | the poet's notebook | our first picture of the notebook, made from an own piece |
| players | six invented musicians | words only for the first sheet and for the new man at the guitar; the other poses from our own first sheet |

The descriptions ask for invented people who resemble nobody known, no known instrument model, no brand and no writing. We looked at the results with that in mind; nobody has compared the faces with real people by a search.

Two photographs that the user showed us, one of a band and one of a brass plate in a bar, were only looked at. They were not given to the generator, and no part of them is in the theme.

## Our own render

- brass: the plate on the table, `art/encore/plate.py`, with Blender. Its letters are National Park; the wood under its pane is a piece of our flight case.

## Drawn in code while it runs

Haze, oil light, beams and their colours, neon tube, glass of the sets, digits, curve of the scope, scale of the knob, all writing, the loading screen and the cursor.

## References

Ten things in the room, and some small events by chance, remember records and musicians. They are our own pictures of general things. What each one means is only in the notes (`concepts/encore.md`, `concepts/encore-references.md`), not in the code. No cover, logo, lettering, song title, lyric or melody is used. "Mr. Mojo Risin'" on the plate is the one exception: it is an anagram known from a song of 1971. The user chose it.

## Fonts

All under the SIL Open Font License 1.1, from the npm packages `@fontsource/...`:

- Rokkitt (your messages, headings, everything printed; "Encore Loud" in the code): The Rokkit Project Authors, https://github.com/googlefonts/RokkittFont
- Courier Prime (answers, code, names of files, everything typed; "Encore Text" and "Encore Code"): The Courier Prime Project Authors, https://github.com/quoteunquoteapps/CourierPrime
- National Park (letters of the plate): The National Park Project Authors, https://github.com/benhoepner/National-Park
- Kalam (writing on tape and cardboard; "Encore Hand" in the code): Indian Type Foundry
- Cutive Mono (what is typed in the notebook; "Encore Type" in the code): The Cutive Project Authors, https://github.com/googlefonts/cutivemono
- Barlow Condensed (model plate, scale of the knob): The Barlow Project Authors, https://github.com/jpt/barlow
- What these lack comes from the fonts that all themes share.

`art/encore/font.woff2` is National Park too. The licence asks that its text goes with the fonts when they are passed on.

## Music and sound

- **Music:** three pieces that the user made with their music AI. We cut them between phrases and join them again.
- **The way into the goal and out of it** (`x-heard`, `x-gather`, `x-last`, `x-back`): cut from the same three pieces, with filters and a computed room; no other source. Read from the script that makes them.
- **Short sounds:** computed in code, no recordings.

## Still to be checked before a public release

1. The terms of the image generator for pictures in a published package.
2. The terms of the music AI for the three pieces, cut and put together anew.
3. The line on the plate, because it is known from a song.
4. The text of the font licence has to be in the package.
