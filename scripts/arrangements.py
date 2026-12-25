"""Single-verse editions of the bundled multitrack MIDIs. Times are source quarter notes."""

from collections import defaultdict
from dataclasses import dataclass
from itertools import groupby
from math import pi, sin

import mido


@dataclass(frozen=True)
class Edition:
    start: float
    end: float
    lead: int
    shift: int
    bpm: int
    meter: str
    pickup: float = 0
    stretch: int = 1
    # Accompaniment by source track: (GM patch, target velocity)
    parts: tuple = ()


PIANO = (0, 59)
STRINGS = (48, 40)
BASS = (32, 53)

# Use complete phrases, not a percentage of the source duration. Most files
# alternate the lead instrument between verses. Track numbers are zero based.
EDITIONS = {
    "silent-night": Edition(.5, 36.5, 4, 2, 96, "6/8", stretch=2,
                            parts=(None, (48, 28), (0, 47), None, (32, 39))),
    "adeste-fideles": Edition(0, 80, 1, 0, 94, "4/4", 1, parts=(None, STRINGS, STRINGS)),
    "away-in-a-manger": Edition(.5, 48.5, 1, 0, 94, "3/4", 1, parts=(None, None, STRINGS, None, BASS)),
    "deck-the-halls": Edition(.5, 64.5, 1, 3, 136, "4/4", parts=(None, None, STRINGS, None, PIANO)),
    "ding-dong-merrily": Edition(.75, 96.75, 1, 0, 144, "4/4", parts=(None, None, STRINGS, None, BASS)),
    "god-rest-ye": Edition(1, 78, 1, 2, 132, "4/4", 1, parts=(None, None, None, None, STRINGS)),
    "hark-the-herald": Edition(4, 84, 0, 0, 108, "4/4", parts=(None, STRINGS, PIANO, BASS)),
    "holly-and-ivy": Edition(8, 56, 1, 0, 100, "3/4", 1, parts=(None, None, None, (0, 46), BASS)),
    "jingle-bells": Edition(48, 80, 1, -1, 100, "2/4", parts=(None, (48, 32), (0, 43))),
    "joy-to-the-world": Edition(0, 38, 1, 0, 80, "2/4", parts=(None, STRINGS, STRINGS)),
    "nesem-vam-noviny": Edition(1, 42, 1, 2, 114, "3/4", parts=(None, None, None, None, STRINGS)),
    "o-christmas-tree": Edition(36.25, 72.25, 1, -2, 88, "3/4", .5, parts=(None, None, PIANO, (48, 30))),
    "the-first-noel": Edition(2, 75, 1, -3, 86, "3/4", 1, parts=(None, (0, 45), STRINGS, STRINGS, BASS)),
    "we-wish-you": Edition(1, 97, 1, 0, 144, "3/4", 1, parts=(None, None, STRINGS, PIANO, BASS)),
    "what-child-is-this": Edition(.125, 48.625, 1, 0, 76, "3/4", .5, parts=(None, None, STRINGS, None, BASS)),
}
EDITIONS["ticha-noc"] = EDITIONS["silent-night"]


@dataclass(frozen=True)
class Note:
    track: int
    start: float
    end: float
    pitch: int
    velocity: int


def extract(mid, edition, name):
    """Snap human offsets to the sixteenth grid relative to the pickup."""
    for index, track in enumerate(mid.tracks):
        tick = 0
        active = {}
        for msg in track:
            tick += msg.time
            if msg.type not in ("note_on", "note_off"):
                continue
            key = msg.channel, msg.note
            beat = tick / mid.ticks_per_beat - edition.start
            if msg.type == "note_on" and msg.velocity:
                active[key] = beat, msg.velocity
            elif key in active:
                start, velocity = active.pop(key)
                start = round(start * 4) / 4
                if not 0 <= start < edition.end - edition.start:
                    continue
                end = min(edition.end - edition.start, max(start + .25, round(beat * 4) / 4))
                if name == "we-wish-you":
                    # Skip the second, octave-doubled statement of the refrain.
                    if 24 <= start < 48:
                        continue
                    if start >= 48:
                        start -= 24
                        end -= 24
                yield Note(index, start * edition.stretch, end * edition.stretch,
                           msg.note + edition.shift, velocity)


def vocal_line(name, edition, notes):
    for time, group in groupby(notes, key=lambda n: n.start):
        track = edition.lead
        octave = 0
        if name in ("silent-night", "ticha-noc"):
            # The guitar carries the tune BELOW the two oboe parts.
            octave = 12
        elif name == "the-first-noel":
            # The trombone takes verse line two; the trumpets play responses.
            if 24 <= time < 48:
                track, octave = 3, 12
            elif time == 60:
                track = 2
            elif time >= 60 and time % 1:
                continue  # keep the repeated brass flourishes out of the sung line
        elif name == "ding-dong-merrily" and (16 <= time < 32 or time >= 64):
            octave = -12
        elif name == "jingle-bells" and (time == 5.5 or time >= 31.5):
            continue  # inner voices and the following verse's pickup
        candidates = [n for n in group if n.track == track]
        if candidates:
            top = max(candidates, key=lambda n: n.pitch)
            yield top, top.pitch + octave


def arrange(name, mid, written_shift=0):
    edition = EDITIONS[name]
    notes = sorted(extract(mid, edition, name), key=lambda n: n.start)
    end = (edition.end - edition.start) * edition.stretch
    if name == "we-wish-you":
        end -= 24
    parts = defaultdict(list)
    lead = []
    selected = set()
    busy_until = 0
    for note, pitch in vocal_line(name, edition, notes):
        if note.start < busy_until:  # moving alto underneath a held soprano
            continue
        selected.add(note)
        busy_until = note.end
        lead.append((note.start, pitch + written_shift))
    assert lead[0][0] == 0
    num, den = map(int, edition.meter.split("/"))
    bar = num * 4 / den
    for i, (start, pitch) in enumerate(lead):
        stop = lead[i + 1][0] if i + 1 < len(lead) else end
        # Leave room for the answering chords and instrumental coda.
        if name == "nesem-vam-noviny" and start in (9, 21):
            stop -= 1
        if name in ("silent-night", "ticha-noc") and start == 66:
            stop -= 3
        if name == "holly-and-ivy" and start == 22:
            stop -= .5
        accent = 6 if (start - edition.pickup) % bar == 0 else 0
        swell = round(5 * sin(2 * pi * start / (4 * bar)))
        parts[0, 0].append((start, stop, pitch, 98 + accent + swell))
    bass_notes = set()
    if name in ("adeste-fideles", "joy-to-the-world", "god-rest-ye", "nesem-vam-noviny"):
        bass_track = len(edition.parts) - 1
        for _, chord in groupby((n for n in notes if n.track == bass_track), key=lambda n: n.start):
            bass_notes.add(min(chord, key=lambda n: n.pitch))
    for note in notes:
        part = edition.parts[note.track]
        if not part or (note in selected and name not in ("silent-night", "ticha-noc")):
            continue
        if name == "jingle-bells" and note.track == 1 and note.start >= 31.5:
            continue
        program, velocity = part
        pitch = note.pitch
        if note in bass_notes:
            program, velocity = BASS
        if name == "jingle-bells" and note.track == 2 and pitch < 48:
            program, velocity = BASS
        if name == "jingle-bells" and pitch > 80:
            velocity -= 9
        velocity += round((note.velocity - 95) * .18)
        parts[note.track + 1, program].append((note.start, note.end, pitch + written_shift, velocity))

    result = mido.MidiFile(ticks_per_beat=480)
    meta = result.add_track("Conductor")
    meta.append(mido.MetaMessage("time_signature", numerator=num, denominator=den))
    meta.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(edition.bpm)))
    # A small ritardando into the cadence, shared by every voice and cursor.
    for delta, speed in [(end - bar, .96), (bar / 2, .9)]:
        meta.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(edition.bpm * speed),
                                     time=round(delta * 480)))
    for channel, ((_, program), voice) in enumerate(sorted(parts.items())):
        track = result.add_track("Melody" if channel == 0 else f"Backing {channel}")
        track.append(mido.Message("program_change", channel=channel, program=program))
        events = []
        for start, stop, pitch, velocity in voice:
            events.append((round(start * 480), velocity, pitch))
            events.append((round(stop * 480), 0, pitch))
        tick = 0
        for at, velocity, pitch in sorted(events):
            track.append(mido.Message("note_on" if velocity else "note_off", channel=channel,
                                      note=pitch, velocity=velocity, time=at - tick))
            tick = at
    return result, parts[0, 0]


def notation(lead, key, edition):
    """Spell pitches in the catalog key and reset accidentals at each bar."""
    scale = {"C": 0, "G": 1, "D": 2, "Emin": 1, "F": -1}[key]
    signature = {letter: 1 for letter in "FC"[:max(scale, 0)]}
    if scale == -1:
        signature["B"] = -1
    num, den = map(int, edition.meter.split("/"))
    bar = num * 4 / den
    boundary = edition.pickup or bar
    accidentals = {}
    result = []
    for i, (start, stop, pitch, _) in enumerate(lead):
        if start == boundary:
            result.append("|")
            boundary += bar
            accidentals.clear()
        semitone = pitch % 12
        letter = ("CDDEEFGGAABB" if scale < 0 else "CCDDEFFGGAAB")[semitone]
        alteration = semitone - dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)[letter]
        octave = pitch // 12 - 5
        token = letter.lower() + "'" * (octave - 1) if octave > 0 else letter + "," * -octave
        if alteration != accidentals.get(token, signature.get(letter, 0)):
            accidentals[token] = alteration
            token = {-1: "_", 0: "=", 1: "^"}[alteration] + token
        assert stop <= boundary, (key, start, stop, boundary)
        result.append(token + str(round((stop - start) * 4)))
        if i + 1 < len(lead) and lead[i+1][0] > stop:
            result.append("z" + str(round((lead[i+1][0] - stop) * 4)))
    if edition == EDITIONS["silent-night"]:
        result.append("| z12")
    return " ".join(result) + " |]"
