# What is in the package, and whose it is

State: 24 December 2026, release candidate 0.1.0. The user has decided: everything goes into the first version as it is, and everybody is named (`CREDITS.md`, `--credits`, the README).
"Clear" means: may be passed on, with the credit named here. "Decided" means: the user knows the point below and takes it on himself. The notes stay here so that anybody can look up later what was known.
The build writes the licence texts of all fonts and libraries into the page folder by itself (`licences.txt`), from what it really used.

## Our own terms

`LICENSE`: the code is MIT. Pictures, voices, music and models are for use with this program, as far as we hold rights in them. Characters and trademarks belong to their owners. `package.json` therefore says `"license": "SEE LICENSE IN LICENSE"` and not `MIT`.

## Decided by the user: in, with credit

| What | Where | What is known |
|---|---|---|
| Claude-chan | Season One, all her pictures | Fan character. A wiki names ZipZipPipe. Named in the credits; the artist has not answered |
| Whale girl, and her as a maid | Abyss, `ocean-maid.webp` | Fan character. A wiki names 上善无形 and ZipZipPipe. Named in the credits |
| Clawd, and the name "Claude" on a character | Season One, small figure drawn in code | Mascot and trademark of Anthropic. Named in the credits, with a sentence that Anthropic has no part in this |
| Falling Blocks as a whole, and its film | theme | A look with falling pieces in a well was the matter in court once (Tetris v. Xio, 2012, lost by the copy). If somebody complains, one word in `package.json` takes it out (see `package.md`) |
| The tune "Korobeiniki" | music of Falling Blocks | The folk song is old and free. A sound trademark on it for games is said to exist. The arrangement is our own |
| Claude Agent SDK, with a person's own Claude Code sign-in | dependency | All rights reserved, Anthropic's commercial terms. We name it as a dependency and copy nothing of it |
| Pictures from an image generator | Season One, Tree, Kitchen, Abyss, Encore | See below: allowed as far as we know, but not provable as protected |
| Music of The Tower and Encore | 34 and 56 recordings | Made by the user with a music generator |
| Winks at AI companies: strawberry with a green knot (OpenAI), llama with a blue ribbon (Meta), leaves that form an M (Mistral), prism (Kimi), whale (DeepSeek), the start logo of the display in Night Shift (xAI, Tesla, SpaceX) | The Kitchen, Pixel Quest, The Tree, Encore, Abyss, Night Shift | Names and logos belong to these companies. `CREDITS.md` says so without telling where they are, because the user wants them to be found. All are made anew in the material of their world, no logo file is copied |
| "Mr. Mojo Risin'" on the brass plate | Encore, `brass.webp` | An anagram from "L.A. Woman" by The Doors. Named in the credits |

## Libraries

| What | Licence | Credit needed | State |
|---|---|---|---|
| three.js 0.188 | MIT | licence text, is in `licences.txt` | clear |
| meshoptimizer decoder (comes with three.js) | MIT, Arseny Kapoulkine | licence text, is in `licences.txt` | clear |
| ws 8 (installed by npm, not in our file) | MIT | none by us | clear |
| @anthropic-ai/claude-agent-sdk (installed by npm) | Anthropic, all rights reserved | none by us | only depend, never copy. Version fixed at 0.3.356 |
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
| Season One: depth pictures and the soft layers behind (`art/season/depth.mjs`) | computed by our script from our own backgrounds | as the backgrounds |
| The Kitchen: strawberry and note | rendered in Blender by our scripts (`art/kitchen-top/berry-sheet.py`) | clear; for the knot see above |
| Season One: heroine, faces, mouths, clothes, small figures, backgrounds, event pictures, petals | image generator (Codex), after references that are not in the package | decided, see above |
| Abyss: whale girl | image generator, probably; to be confirmed by whoever made it | decided, see above |
| The Tree: branches, leaves, sky, animals, berries, signs | image generator, then cut and coloured by scripts. Proven by the scripts for the branches; for the animals it follows from their format | probably clear |
| Leaves and cloth in the change of themes | image generator | probably clear |
| Kitchen: table, arms, things | rendered in Blender by our scripts. Six surfaces on them (wood, paper, cream, soup, tomatoes, onions) come from the image generator (Codex), made on 23 December 2026 from words only, without a photograph | probably clear |
| Tiny Town: hands, figures, lantern, rails | rendered in Blender by our scripts | clear |
| The Tower, Night Shift, Abyss: surfaces and light | computed by our scripts | clear |
| Encore: the club, televisions, players, things on the table | image generator (Codex), 23 December 2026, from our own words, partly with a piece of our own earlier pictures. Then cut and lit by scripts. Full list in `concepts/encore/CREDITS.md`. The faces were not compared with real people by a search | probably clear |
| Encore: brass plate | rendered in Blender by our script; the wood under it is a piece of our own picture | clear; for the words see above |
| Falling Blocks | all drawn in code, no picture file | the look is decided, see above |
| Pixel Quest | all drawn in code, no picture file | clear; the look is close to Minecraft on purpose. No name, logo or file of the game |

**About generated pictures.** As far as we know the terms of the generator give the output to the person who made it. Two limits: others may get similar pictures, and in many countries nobody holds a copyright in them. So the pictures may be used, but it is not sure that others can be kept from copying them. The terms should be read once more on the day of publishing.

## Sound and music

| What | Origin | State |
|---|---|---|
| Music and effects of all themes except The Tower, Encore and Falling Blocks, and the short sounds there | computed in the browser from our own notes, no recordings | clear |
| Recorded music of The Tower and Encore | made by the user with a music generator, cut and joined by our scripts | decided, see above |
| Recorded music of Falling Blocks | our own arrangement, computed by our own program. No recordings, samples or instruments of others are left in it | clear; for the tune see above |
| 30 spoken lines (Season One, Japanese) | Gemini text to speech. The user says: paid, any use allowed | clear by that word. Name of the voice and date should be noted in `concepts/season/CREDITS.md` |

## Credits in the package

`CREDITS.md` names all characters, inspirations, music, pictures, fonts and software. It is in the package, `--credits` prints it, and the README has the short form. When a world is left out of a package, its credits stay: naming somebody too much does no harm.
