#!/usr/bin/env python3
"""Download redistributable carol MIDIs and build karaoke MIDI for every bundled song."""

from __future__ import annotations

import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

import mido

from arrangements import EDITIONS, arrange, notation
from verse_lyrics import VERSES

ROOT = Path(__file__).resolve().parents[1]
ABC_DIR = ROOT / "shared/scores/vanoce"
SAMPLE_ABC = ROOT / "shared/scores/samples/ticha-noc-b-clarinet.abc"
OUT_DIR = ROOT / "shared/scores/midi"
SOURCE_DIR = OUT_DIR / "sources"
CATALOG = ABC_DIR / "catalog.json"
UA = "ABCCastScore/0.1 (public-domain carol library)"

# Only files with a clear public-domain or CC0 dedication.
DOWNLOADS = {
    "silent-night": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/Stille_Nacht,_heilige_Nacht.mid",
        "Wikimedia Commons, CC0, setting by Peter Gerloff",
    ),
    "ticha-noc": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/Stille_Nacht,_heilige_Nacht.mid",
        "Wikimedia Commons, CC0, setting by Peter Gerloff",
    ),
    "jingle-bells": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/Jingle_Bells_full_Ab.mid",
        "Wikimedia Commons, public domain, Jingle Bells with piano accompaniment",
    ),
    "deck-the-halls": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/Deck_the_Halls.mid",
        "Wikimedia Commons, CC0, setting by Peter Gerloff",
    ),
    "adeste-fideles": (
        "https://www.mutopiaproject.org/ftp/WadeJF/adeste_fideles/adeste_fideles.mid",
        "Mutopia Project, public domain, SATB",
    ),
    "joy-to-the-world": (
        "https://www.mutopiaproject.org/ftp/HandelGF/antioch/antioch.mid",
        "Mutopia Project, public domain, SATB",
    ),
    "hark-the-herald": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/Hark!_The_Herald_Angels_Sing.mid",
        "Wikimedia Commons, public domain",
    ),
    "away-in-a-manger": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/Away_in_a_Manger_(Kirkpatrick_melody).mid",
        "Wikimedia Commons, CC0, setting by Peter Gerloff",
    ),
    "the-first-noel": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/The_First_Nowell.mid",
        "Wikimedia Commons, public domain",
    ),
    "god-rest-ye": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/God_rest_you_merry,_Gentlemen.mid",
        "Wikimedia Commons, CC0, setting by Peter Gerloff",
    ),
    "holly-and-ivy": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/The_Holly_and_the_Ivy_(Cecil_James_Sharp_1911).mid",
        "Wikimedia Commons, public domain",
    ),
    "o-christmas-tree": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/O_Tannenbaum.mid",
        "Wikimedia Commons, public domain",
    ),
    "ding-dong-merrily": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/Ding!_dong!_merrily_on_high.mid",
        "Wikimedia Commons, CC0, setting by Peter Gerloff",
    ),
    "we-wish-you": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/We_Wish_You_A_Merry_Christmas.mid",
        "Wikimedia Commons, public domain",
    ),
    "what-child-is-this": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/What_Child_is_this.mid",
        "Wikimedia Commons, public domain",
    ),
    "nesem-vam-noviny": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/Kommet,_ihr_Hirten.mid",
        "Wikimedia Commons, CC0, setting by Peter Gerloff of the related carol Kommet, ihr Hirten",
    ),
}

NOTE_INDEX = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
KEY_FIFTHS = {
    "C": 0, "G": 1, "D": 2, "A": 3, "E": 4, "B": 5, "F#": 6, "C#": 7,
    "F": -1, "Bb": -2, "Eb": -3, "Ab": -4, "Db": -5, "Gb": -6, "Cb": -7,
    "Am": 0, "Em": 1, "Bm": 2, "F#m": 3, "C#m": 4, "Dm": -1, "Gm": -2, "Cm": -3,
}


def download(url: str, dest: Path) -> bool:
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=40) as response:
            data = response.read()
        if len(data) < 32 or data[:4] != b"MThd":
            print(f"skip {dest.name}: not a MIDI file")
            return False
        dest.write_bytes(data)
        print(f"downloaded {dest.name} ({len(data)} bytes)")
        return True
    except Exception as exc:
        print(f"download failed {url}: {exc}")
        return False


def midi_duration(path: Path) -> float:
    return float(mido.MidiFile(path).length)


def parse_abc(text: str) -> dict:
    key = "C"
    meter = (4, 4)
    unit = 0.125
    tempo = 100
    body = []
    in_header = True
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("%"):
            continue
        if line.startswith("w:") or line.startswith("W:"):
            continue
        if re.match(r"^[A-Za-z]:", line):
            field, value = line.split(":", 1)
            value = value.strip()
            if field == "K":
                key = value.split()[0]
                in_header = False
            elif field == "M":
                if value.upper() == "C":
                    meter = (4, 4)
                elif value.upper() == "C|":
                    meter = (2, 2)
                else:
                    num, den = value.split("/")
                    meter = (int(num), int(den))
            elif field == "L":
                num, den = value.split("/")
                unit = int(num) / int(den)
            elif field == "Q":
                match = re.search(r"(\d+)\s*$", value)
                if match:
                    tempo = int(match.group(1))
            continue
        if not in_header:
            body.append(line)
    notes = parse_music(" ".join(body), unit)
    return {"key": key, "meter": meter, "tempo": tempo, "notes": notes}


def parse_music(music: str, unit: float) -> list[dict]:
    music = re.sub(r"%.*", "", music)
    music = music.replace("|:", "|").replace(":|", "|").replace("||", "|")
    tokens = re.findall(
        r"(\[[^\]]+\]|[=^_]*[A-Ga-gz][,']*)(\d+/?\d*|/)?",
        music,
    )
    notes = []
    for pitch, dur in tokens:
        length = unit
        if dur:
            if dur == "/":
                length = unit / 2
            elif dur.startswith("/"):
                length = unit / int(dur[1:] or "2")
            elif dur.endswith("/"):
                length = unit * int(dur[:-1] or "1") * 0.5
            elif "/" in dur:
                num, den = dur.split("/")
                length = unit * int(num) / int(den)
            else:
                length = unit * int(dur)
        if pitch.startswith("["):
            inner = re.match(r"[=^_]*[A-Ga-g][,']*", pitch[1:])
            pitch = inner.group(0) if inner else "C"
        if pitch.lower() == "z":
            notes.append({"midi": None, "beats": length * 4})
            continue
        notes.append({"midi": abc_pitch_to_midi(pitch), "beats": length * 4})
    return notes


def abc_pitch_to_midi(token: str) -> int:
    match = re.match(r"([=^_]*)([A-Ga-g])([,']*)", token)
    if not match:
        return 60
    accidental, letter, octave = match.groups()
    midi = 60 + NOTE_INDEX[letter.upper()]
    if letter.islower():
        midi += 12
    midi += octave.count("'") * 12
    midi -= octave.count(",") * 12
    midi += accidental.count("^")
    midi -= accidental.count("_")
    return midi


def key_tonic_midi(key: str) -> int:
    root = key.replace("m", "")
    accidental = 0
    if root.endswith("#"):
        accidental = 1
        root = root[:-1]
    elif root.endswith("b"):
        accidental = -1
        root = root[:-1]
    return 48 + NOTE_INDEX.get(root, 0) + accidental


def write_karaoke_midi(path: Path, parsed: dict) -> float:
    tempo = parsed["tempo"]
    ticks = 480
    mid = mido.MidiFile(ticks_per_beat=ticks)
    meta = mido.MidiTrack()
    melody = mido.MidiTrack()
    bass = mido.MidiTrack()
    chords = mido.MidiTrack()
    mid.tracks.extend([meta, melody, bass, chords])
    meta.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(tempo), time=0))
    meta.append(mido.MetaMessage("time_signature", numerator=parsed["meter"][0], denominator=parsed["meter"][1], time=0))
    melody.append(mido.Message("program_change", program=0, channel=0, time=0))
    bass.append(mido.Message("program_change", program=32, channel=1, time=0))
    chords.append(mido.Message("program_change", program=48, channel=2, time=0))

    tonic = key_tonic_midi(parsed["key"])
    melody_wait = 0
    bass_wait = 0
    chord_wait = 0
    seconds = 0.0
    last_melody = tonic + 12
    for note in parsed["notes"]:
        beats = note["beats"]
        ticks_len = max(1, int(round(beats * ticks)))
        seconds += beats * 60.0 / tempo
        if note["midi"] is None:
            melody_wait += ticks_len
            bass_wait += ticks_len
            chord_wait += ticks_len
            continue
        last_melody = note["midi"]
        melody.append(mido.Message("note_on", note=note["midi"], velocity=90, channel=0, time=melody_wait))
        melody.append(mido.Message("note_off", note=note["midi"], velocity=0, channel=0, time=ticks_len))
        melody_wait = 0
        bass_note = max(36, note["midi"] - 24)
        chord = [max(48, note["midi"] - 12), max(48, note["midi"] - 8), max(48, note["midi"] - 5)]
        bass.append(mido.Message("note_on", note=bass_note, velocity=72, channel=1, time=bass_wait))
        bass.append(mido.Message("note_off", note=bass_note, velocity=0, channel=1, time=ticks_len))
        bass_wait = 0
        for i, pitch in enumerate(chord):
            chords.append(mido.Message("note_on", note=pitch, velocity=50, channel=2, time=chord_wait if i == 0 else 0))
        chords.append(mido.Message("note_off", note=chord[0], velocity=0, channel=2, time=ticks_len))
        for pitch in chord[1:]:
            chords.append(mido.Message("note_off", note=pitch, velocity=0, channel=2, time=0))
        chord_wait = 0
    _ = last_melody
    path.parent.mkdir(parents=True, exist_ok=True)
    mid.save(path)
    return seconds


def build_edition(name, source_path, abc_path, playback_path, key, languages, written_shift=0):
    edition = EDITIONS[name]
    midi, lead = arrange(name, mido.MidiFile(source_path), written_shift)
    # Preserve titles and attribution while replacing the old short ABC sketch.
    header = abc_path.read_text().split("M:", 1)[0]
    lines = [header.rstrip(), f"M:{edition.meter}", "L:1/16", f"Q:1/4={edition.bpm}", f"K:{key}"]
    if written_shift:
        lines.append("%%clarinet written")
    lines.extend(["V:1", notation(lead, key, edition)])
    for language in languages:
        lyrics = " ".join(VERSES[name][language])
        if len(lyrics.split()) != len(lead):
            raise ValueError(f"Unaligned verse: {name} / {language}")
        lines.extend([f"%%lyric-lang {language}", "w: " + lyrics])
    abc_path.write_text("\n".join(lines) + "\n")
    midi.save(playback_path)
    return {
        "playback": "source-arrangement",
        "source": f"sources/{source_path.name}",
        "downloaded": DOWNLOADS[name][1],
        "downloadedUrl": DOWNLOADS[name][0],
        "downloadedSeconds": round(midi_duration(source_path), 2),
        "playbackSeconds": round(midi.length, 2),
        "melodyNotes": len(lead),
    }


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SOURCE_DIR.mkdir(parents=True, exist_ok=True)
    catalog = json.loads(CATALOG.read_text())
    songs = catalog["lists"][0]["songs"]
    sources = {}

    if DOWNLOADS.keys() != EDITIONS.keys() or EDITIONS.keys() != VERSES.keys():
        raise ValueError("Each source requires a reviewed track selection and verse")
    for song in songs:
        song_id = song["id"]
        abc_path = ABC_DIR / song["file"]
        playback_path = OUT_DIR / f"{song_id}.mid"
        source_info = {
            "playback": "generated-from-abc",
            "source": "Karaoke MIDI generated from the bundled public-domain ABC melody, with bass and chord accompaniment",
        }
        # A translated catalog alias can share its score and source arrangement.
        source_id = song_id if song_id in DOWNLOADS else abc_path.stem
        if source_id in DOWNLOADS:
            source_path = SOURCE_DIR / f"{source_id}.mid"
            if not source_path.exists() and not download(DOWNLOADS[source_id][0], source_path):
                raise FileNotFoundError(source_path)
            source_info = build_edition(source_id, source_path, abc_path, playback_path,
                                        song["soundingKey"], song["lyricLangs"])
            song["bpm"] = EDITIONS[source_id].bpm
            song["midiArrangement"] = True
        else:
            song.pop("midiArrangement", None)
            write_karaoke_midi(playback_path, parse_abc(abc_path.read_text()))
        song["midi"] = f"{song_id}.mid"
        sources[song_id] = source_info
        print(f"wrote {playback_path.name}")

    sources["sample-ticha-noc-b"] = build_edition(
        "ticha-noc", SOURCE_DIR / "ticha-noc.mid", SAMPLE_ABC, OUT_DIR / "sample-ticha-noc-b.mid",
        "D", ["cs", "en", "de"], written_shift=2,
    )
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n")
    (OUT_DIR / "sources.json").write_text(json.dumps(sources, ensure_ascii=False, indent=2) + "\n")
    print(f"MIDI library ready in {OUT_DIR}")


if __name__ == "__main__":
    main()
