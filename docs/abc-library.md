# Bundled library

`shared/scores/vanoce/catalog.json` lists the **Vánoce** songs. Each ABC file uses `%%lyric-lang` blocks to select the sung text.

The first-run sample is `shared/scores/samples/ticha-noc-b-clarinet.abc`. It is written in D for B clarinet (sounding C) and turns the clarinet toggle on by default.

The **MIDI aranžmá** badge and **Jen MIDI aranžmá** filter identify 17 catalog entries derived from 15 distinct arrangements. Silent Night / Tichá noc and O Come, All Ye Faithful / Pojďme všichni spolu share scores but default to different languages. The latter Czech entry keeps its legacy ID `purpura` for compatibility; its music is Adeste fideles, not the modern song Purpura. The separate clarinet sample also uses the Silent Night arrangement.

## Music sources

`shared/scores/midi/sources.json` records the source file, URL, credit and license for each source arrangement. The unchanged public-domain or CC0 originals live under `shared/scores/midi/sources/`. For unmarked songs, the backing is still generated from the ABC melody.

`scripts/arrangements.py` specifies which verse and voices to use, including instrument changes within a verse. The editions use one verse or refrain, not every repeat in the source. Jingle Bells uses the historical Pierpont refrain; Nesem vám noviny uses the related Kommet, ihr Hirten setting. The original voices are revoiced for the bundled piano, strings and bass samples. `scripts/verse_lyrics.py` provides the underlay, including adapted Czech lines and held syllables (`_`).

The named `Melody` track and displayed ABC are generated together. The cursor follows MIDI note times, including the slight slowing at the end. The clarinet MIDI is written two semitones higher and transposed back on playback.

## Rebuilding

The checked-in assets are sufficient for Android and Cast builds. To regenerate the library with Node.js 22 and Python 3.10+ with `mido` installed:

```sh
node scripts/generate-library.mjs
node scripts/test-arrangements.mjs
bash scripts/sync-shared-assets.sh
```

The generator reuses local MIDI files. If one is missing it attempts to fetch it and fails the build rather than silently marking a generated backing as an arrangement.
