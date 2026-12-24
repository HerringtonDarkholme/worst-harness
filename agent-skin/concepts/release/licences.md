# What is in the package, and whose it is

State: 24 December 2026. "Clear" means: may be passed on, with the credit named here. "Open" means: settle it before anything is published.
The build writes the licence texts of all fonts and libraries into the page folder by itself (`licences.txt`), from what it really used.

## Open, most important first

| What | Where | Why it is open |
|---|---|---|
| Claude-chan | Season One, all her pictures | Fan character. A wiki names ZipZipPipe. Not asked yet (`concepts/message-to-artists.md`) |
| Whale girl, and her as a maid | Abyss, `ocean-maid.webp` | Fan character. A wiki names 上善无形 and ZipZipPipe. Not asked yet |
| Clawd | Season One, small figure drawn in code | Mascot of Anthropic. Not asked |
| Falling Blocks as a whole | theme | A look with falling pieces in a well was the matter in court (Tetris v. Xio, 2012, lost by the copy). The riskiest theme of all |
| The tune "Korobeiniki" | music of Falling Blocks | The folk song is old and free. The owner of Tetris is said to hold a sound trademark on it for games. The slow second part may come from the game and not from the song |
| The name "Claude" on a character | Season One | A trademark of Anthropic, beside the question of the character |
| Claude Agent SDK | dependency | All rights reserved, Anthropic's commercial terms. We name it as a dependency and copy nothing of it. See `package.md`, question 2 |
| Pictures from an image generator | Season One, Tree, Kitchen, Abyss | See below: allowed as far as we know, but not provable as protected |
| Music of The Tower: Arcane Midnight, Arcane Solitude, Forbidden Unleashed, a part of Forbidden Ascendance | The Tower, 34 recordings | Made by the user with a music generator. Its terms decide, often by the kind of account on the day it was made. They have not been read yet |
| Music of Encore, three pieces | Encore, 56 recordings | Also made by the user with a music generator, the same question |
| "Mr. Mojo Risin'" on the brass plate | Encore, `brass.webp` | Not a full name, but a well-known name for Jim Morrison, from a song of The Doors. It points to a real person and a real song, so the heirs or the publisher may object. The plate can be made anew with other words (`art/encore/plate.py`) |
| Our own licence | the whole project | There is none yet. Without one nobody else may use the code |

## Libraries

| What | Licence | Credit needed | State |
|---|---|---|---|
| three.js 0.188 | MIT | licence text, is in `licences.txt` | clear |
| meshoptimizer decoder (comes with three.js) | MIT, Arseny Kapoulkine | licence text, is in `licences.txt` | clear |
| ws 8 (installed by npm, not in our file) | MIT | none by us | clear |
| @anthropic-ai/claude-agent-sdk (installed by npm) | Anthropic, all rights reserved | none by us | only depend, never copy |
| What the SDK brings (about 100 small packages) | MIT, ISC, BSD, Apache 2.0, Unlicense | none by us | clear |
| esbuild | MIT | not in the package, only builds it | clear |

## Fonts

All may be passed on inside a program. Each needs its licence text beside it, and that is in `licences.txt`. The OFL forbids selling a font alone, and a changed font may not keep a reserved name.

| Font | Used for | Licence |
|---|---|---|
| Alegreya, Grenze Gotisch | The Tower | OFL 1.1 |
| B612 Mono, Saira Semi Condensed, Barlow Condensed, IBM Plex Mono, Sometype Mono, National Park | labels, code and text of several themes, Falling Blocks among them | OFL 1.1 |
| Rokkitt, Courier Prime, Kalam, Cutive Mono | Encore, Tiny Town and others | OFL 1.1 |
| Patrick Hand | Tiny Town | OFL 1.1 |
| Comic Mono | code in Tiny Town | MIT, Shannon Miwa and dtinth |
| Zen Maru Gothic, BM Jua, M PLUS Code | Japanese, Korean, code | OFL 1.1 |
| Resource Han Rounded | Chinese and kanji | OFL 1.1, Cyano Hao, parts by Adobe; "Source" is a reserved name |

The Han font was packed anew (woff to woff2). Every table inside is bit for bit the same, so it is not a changed font.

## Models (3D)

| What | Origin | State |
|---|---|---|
| Four cars and the cabin (Night Shift) | modelled by our scripts in `art/vehicles`, `art/cabin` | clear. No brand, no badge. Somebody should look once whether a shape comes too near a real car |
| Bridge, small fleet, sea floor, cliffs, creatures, whale (Abyss) | scripts in `art/abyss` | clear |
| Study and valley (The Tower) | scripts in `art/tower`; its brief forbids downloads and generated images | clear |

No model was downloaded.

## Pictures

| What | Origin | State |
|---|---|---|
| Season One: heroine, faces, mouths, clothes, small figures, backgrounds, event pictures, petals | image generator (Codex), after references that are not in the package | open because of the character |
| Abyss: whale girl | image generator, probably; to be confirmed by whoever made it | open because of the character |
| The Tree: branches, leaves, sky, animals, berries, signs | image generator, then cut and coloured by scripts. Proven by the scripts for the branches; for the animals it follows from their format | probably clear |
| Leaves and cloth in the change of themes | image generator | probably clear |
| Kitchen: table, arms, things | rendered in Blender by our scripts. Six surfaces on them (wood, paper, cream, soup, tomatoes, onions) come from the image generator (Codex), made on 23 December 2026 from words only, without a photograph | probably clear |
| Tiny Town: hands, figures, lantern, rails | rendered in Blender by our scripts | clear |
| The Tower, Night Shift, Abyss: surfaces and light | computed by our scripts | clear |
| Encore: the club, televisions, players, things on the table | image generator (Codex), 23 December 2026, from our own words, partly with a piece of our own earlier pictures. Then cut and lit by scripts. Full list in `concepts/encore/CREDITS.md`. The faces were not compared with real people by a search | probably clear |
| Encore: brass plate | rendered in Blender by our script; the wood under it is a piece of our own picture | clear, except the words on it |
| Falling Blocks | all drawn in code, no picture file | look open, see above |
| Pixel Quest | all drawn in code, no picture file | clear; the look is close to Minecraft on purpose. No name, logo or file of the game |

**About generated pictures.** As far as we know the terms of the generator give the output to the person who made it. Two limits: others may get similar pictures, and in many countries nobody holds a copyright in them. So the pictures may be used, but it is not sure that others can be kept from copying them. The terms should be read once more on the day of publishing.

## Sound and music

| What | Origin | State |
|---|---|---|
| Music and effects of all themes except The Tower, Encore and Falling Blocks, and the short sounds there | computed in the browser from our own notes, no recordings | clear |
| Recorded music of The Tower and Encore | made by the user with a music generator, cut and joined by our scripts | open, see above |
| Recorded music of Falling Blocks | our own arrangement, computed by our own program. No recordings, samples or instruments of others are left in it | open only because of the tune |
| 30 spoken lines (Season One, Japanese) | Gemini text to speech. The user says: paid, any use allowed | clear by that word. Name of the voice and date should be noted in `concepts/season/CREDITS.md` |

## Credits that the package should show

In the README and on the website (DrumGizmo is no longer needed: the drums of the first tries are not in the theme): the artists above if they agree, "pictures partly made with an image generator, music of The Tower and Encore with a music generator, voice made by a computer", and a sentence that the project belongs neither to Anthropic nor to OpenAI.
