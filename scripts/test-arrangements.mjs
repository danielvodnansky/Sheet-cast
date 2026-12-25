import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import abcjs from "../shared/abcjs/abcjs-basic-min.js";
import "../shared/player/lyrics.js";
import "../shared/player/midi-engine.js";

const read = path => readFileSync(new URL(`../shared/scores/${path}`, import.meta.url));
const catalog = JSON.parse(read("vanoce/catalog.json")).lists[0].songs;
const sources = JSON.parse(read("midi/sources.json"));
const arranged = catalog.filter(s => s.midiArrangement);
assert.equal(arranged.length, 17);
assert.equal(new Set(arranged.map(s => s.file)).size, 15);

function song(id) {
  const data = read(`midi/${id}.mid`);
  return KaraokeMidi.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
}

function verify(id, path, languages, bpm) {
  const text = read(path).toString();
  const midi = song(id);
  const info = sources[id];
  assert.equal(info.playback, "source-arrangement");
  assert.ok(read("midi/" + info.source).length > 0);
  assert.equal(midi.melody.length, info.melodyNotes, id);
  assert.ok(Math.abs(midi.duration - info.playbackSeconds) < .01, id);
  const backing = midi.notes.filter(n => !n.lead);
  assert.ok(backing.length > 0 && backing.some(n => n.time > 0), id);
  assert.ok(backing.some(n => !midi.melody.some(m =>
    m.time === n.time && Math.abs(n.duration - m.duration) < .001)), `${id}: independent accompaniment`);
  const lyrics = AbcLyrics.parseLyrics(text);
  for (const lang of languages) {
    const abc = AbcLyrics.abcWithLyrics(text, lang);
    const tune = abcjs.parseOnly(abc)[0];
    const notes = tune.setUpAudio().tracks[0].filter(n => n.cmd === "note");
    assert.equal(AbcLyrics.syllables(lyrics.byLang[lang]).length, notes.length, `${id}/${lang}`);
    assert.deepEqual(notes.map(n => n.pitch), midi.melody.map(n => n.note), `${id}/${lang}`);
    // The final bar has a slight ritardando. All earlier onsets must agree
    // with the printed rhythm, including rests and the pickup.
    const bar = tune.getBarLength();
    const total = notes.at(-1).start + notes.at(-1).duration;
    notes.forEach((n, i) => {
      if (n.start < total - bar) {
        assert.ok(Math.abs(n.start * 240 / bpm - midi.melody[i].time) < .002, `${id}: note ${i}`);
      }
    });
  }
}

for (const s of catalog) {
  assert.equal(!!s.midiArrangement, sources[s.id].playback === "source-arrangement", s.id);
  if (s.midiArrangement) verify(s.id, "vanoce/" + s.file, s.lyricLangs, s.bpm);
  else assert.equal(song(s.id).melody.length, 0);
}
verify("sample-ticha-noc-b", "samples/ticha-noc-b-clarinet.abc", ["cs", "en", "de"], 96);
const concert = song("silent-night");
assert.deepEqual(concert.notes, song("ticha-noc").notes);
assert.deepEqual(concert.notes, song("sample-ticha-noc-b").notes.map(n => ({ ...n, note: n.note - 2 })));
assert.deepEqual(concert.melody.slice(0, 4).map(n => n.note), [67, 69, 67, 64]);
console.log("Verified 17 catalog entries, all lyric variants, and the B-flat clarinet edition.");
