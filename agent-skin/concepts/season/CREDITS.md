# Credits for the anime theme
- **Claude-chan (Claude娘):** fan character. The widely used version is by ZipZipPipe (Bilibili), according to Moegirl wiki.
- **Canonical sheet (front, side, back):** given by the user, artist to be confirmed. This is the fixed design.
- **Gold robe and red gown references:** signed @hhxk233.
- **Book dress and tiny form:** artist not known yet.

References only, for private use. New pictures are drawn with Codex. Ask ZipZipPipe and @hhxk233 before anything is shared publicly.
- **Clawd:** the mascot of Claude Code, owned by Anthropic. Fine for private use; ask Anthropic before anything with him is shared publicly.
- **UI references (`ref/ui-reference-day.png`, `ui-reference-dusk.png`):** screenshots of an existing galgame, given by the user, title not known. For layout only: none of its art, character or icons is used.

## Who made what in Season One
- **Pictures of Claude-chan, backgrounds, event pictures and small figures:** generated with Codex after the references above. Cut out and packed by `art/season/cut.mjs` and `pack.mjs`.
- **Outfits, things for her head and the figures of the subagents** (`outfits/`): generated with Codex over our own sprite. Fitted and cut by `art/season/outfits.mjs`. Glasses, the petals of light and the hanger are drawn in code.
- **Mouths for speaking** (`art/season/source/mouth-*.png`), **faces for touching her** (`art/season/source/face-oh.png` and seven more), **the maple kimono** (`outfits/kimono-maple.png`) **and its small figures** (`outfits/chibi-maple.png`): generated with Codex over our own pictures.
- **Cherry petals of the way into Season** (`petals.png`, as if scanned): generated with Codex. Cut out by `petals.mjs` beside it into `assets/season/petals.webp`.
- **Oak leaves of the way into Tree** (`../tree/leaves.png`, as if scanned): generated with Codex. Cut out by `../tree/leaves.mjs` into `assets/tree/leaves.webp`.
- **Arm with the cloth of the way into Kitchen** (`../kitchen/wipe.png`): generated with Codex. Cut out by `../kitchen/wipe.mjs` into `assets/kitchen/wipe.webp`.
- **Clawd alone:** drawn in code (`art/season/clawd.mjs`). Buttons, bars, moon, mist, words and names are code too.
- **Voice:** Japanese recordings supplied by the user, made with an AI voice. The name and licence of that voice are not noted yet; add them before anything is shared.
- **Music and effects:** made in code (`src/themes/season/score.js`), no samples.

## Fonts (`assets/fonts/season/`, all under the SIL Open Font License 1.1, licence texts beside them)
- **Zen Maru Gothic** (Japanese): The Zen Maru Gothic Authors
- **Han rounded** (`han-rounded-500.woff`, all Chinese characters and kanji): Cyano Hao, with portions by Adobe; "Source" is a reserved font name
- **BM Jua** (Korean): The BM JUA Project Authors
- **M PLUS Code** (Japanese in code): The M+ FONTS Project Authors

## Fonts on the chalkboard of Tiny Town (from npm, `@fontsource/...`, licence texts in the packages; named in `src/themes/town/fonts.css`)
- **Patrick Hand** (replies): Copyright (c) 2010-2012 Patrick Wagesreiter, SIL Open Font License 1.1
- **Kalam** (headings and bold): Copyright (c) 2014 Indian Type Foundry, SIL Open Font License 1.1
- **Comic Mono** (code): Copyright (c) 2018 Shannon Miwa, modified work Copyright (c) 2019 dtinth, MIT License
- **Cutive Mono** (typewriter of the order form): Copyright 2012 The Cutive Project Authors, SIL Open Font License 1.1, licence text in `assets/fonts/town/`
- **Rokkitt** (letters on the brass plates): Copyright 2016 The Rokkit Project Authors, SIL Open Font License 1.1, licence text in `assets/fonts/town/`
- Japanese, Chinese and Korean there: the four faces above. Accents and boxes in code: IBM Plex Mono, SIL Open Font License 1.1

- `ref/hanfu-red-hhxk233.png`, `ref/hanfu-amber-hhxk233.png`: pictures by @hhxk233, given by the user as a direction for outfits. Reference only: not shown in the theme, not given to the image generator. Our outfits have their own patterns.
