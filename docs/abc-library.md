# Bundled library

`shared/scores/vanoce/catalog.json` lists the **Vánoce** songs. Each ABC file is an original encoding of a traditional public-domain melody, with `%%lyric-lang` blocks when more than one lyric language is available.

The first-run sample is `shared/scores/samples/ticha-noc-b-clarinet.abc`. It is written in D for B clarinet (sounding C) and turns the clarinet toggle on by default.

Silent Night and Tichá noc share one concert-pitch ABC file and default to English or Czech lyrics.

Copyrighted modern songs are not included.

Each song also has a karaoke MIDI file in `shared/scores/midi/`. Playback MIDI contains the melody plus bass and string accompaniment, timed to the displayed score. Where a redistributable public-domain or CC0 MIDI arrangement was available, the original file is kept in `shared/scores/midi/sources/` and listed in `shared/scores/midi/sources.json`. Songs without such a file use a karaoke MIDI generated from the bundled ABC melody.
