(function (root) {
  const NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const FONTS = {
    piano: "acoustic_grand_piano",
    bass: "acoustic_bass",
    strings: "string_ensemble_1",
  };

  function noteName(midi) {
    const pitch = Math.max(21, Math.min(108, midi | 0));
    return NAMES[((pitch % 12) + 12) % 12] + (Math.floor(pitch / 12) - 1);
  }

  function fontForProgram(program) {
    if (program >= 32 && program <= 39) return FONTS.bass;
    if (program >= 40 && program <= 55) return FONTS.strings;
    return FONTS.piano;
  }

  function parseMidi(buffer) {
    const view = new DataView(buffer);
    if (view.byteLength < 14 || String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3)) !== "MThd") {
      throw new Error("Not a MIDI file");
    }
    const tracks = view.getUint16(10);
    const division = view.getUint16(12);
    let offset = 14;
    const rawTracks = [];
    for (let t = 0; t < tracks; t++) {
      if (String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3)) !== "MTrk") {
        throw new Error("Bad MIDI track");
      }
      const length = view.getUint32(offset + 4);
      offset += 8;
      rawTracks.push(readTrack(view, offset, offset + length));
      offset += length;
    }
    return schedule(rawTracks, division);
  }

  function fromMelody(notes) {
    const built = [];
    (notes || []).forEach(function (note) {
      const midi = note.note;
      const time = note.time;
      const duration = Math.max(0.08, note.duration || 0.25);
      built.push({ time: time, duration: duration, note: midi, velocity: 90, program: 0 });
      built.push({ time: time, duration: duration, note: Math.max(36, midi - 24), velocity: 72, program: 32 });
      [12, 8, 5].forEach(function (drop) {
        built.push({
          time: time,
          duration: duration,
          note: Math.max(48, midi - drop),
          velocity: 50,
          program: 48,
        });
      });
    });
    const duration = built.reduce(function (max, note) {
      return Math.max(max, note.time + note.duration);
    }, 1);
    return { notes: built, duration: duration };
  }

  function readVarLen(view, offset) {
    let value = 0;
    let byte = 0;
    do {
      byte = view.getUint8(offset++);
      value = (value << 7) | (byte & 0x7f);
    } while (byte & 0x80);
    return { value: value, offset: offset };
  }

  function readTrack(view, start, end) {
    const events = [];
    let offset = start;
    let running = 0;
    while (offset < end) {
      const delta = readVarLen(view, offset);
      offset = delta.offset;
      let status = view.getUint8(offset);
      if (status < 0x80) {
        status = running;
      } else {
        offset += 1;
        running = status;
      }
      const kind = status & 0xf0;
      const channel = status & 0x0f;
      if (kind === 0x80 || kind === 0x90 || kind === 0xa0 || kind === 0xb0 || kind === 0xe0) {
        const data1 = view.getUint8(offset++);
        const data2 = view.getUint8(offset++);
        events.push({ delta: delta.value, status: kind, channel: channel, data1: data1, data2: data2 });
      } else if (kind === 0xc0 || kind === 0xd0) {
        const data1 = view.getUint8(offset++);
        events.push({ delta: delta.value, status: kind, channel: channel, data1: data1, data2: 0 });
      } else if (status === 0xff) {
        const type = view.getUint8(offset++);
        const length = readVarLen(view, offset);
        offset = length.offset;
        const bytes = new Uint8Array(view.buffer, offset, length.value);
        offset += length.value;
        events.push({ delta: delta.value, status: 0xff, meta: type, bytes: bytes });
      } else if (status === 0xf0 || status === 0xf7) {
        const length = readVarLen(view, offset);
        offset = length.offset + length.value;
        events.push({ delta: delta.value, status: status });
      } else {
        break;
      }
    }
    return events;
  }

  function schedule(rawTracks, division) {
    const merged = [];
    const melodyTrack = rawTracks.findIndex(track => track.some(ev =>
      ev.meta === 3 && new TextDecoder().decode(ev.bytes) === "Melody"));
    rawTracks.forEach(function (track, trackIndex) {
      let tick = 0;
      track.forEach(function (ev) {
        tick += ev.delta;
        merged.push({
          tick: tick,
          track: trackIndex,
          status: ev.status,
          channel: ev.channel,
          data1: ev.data1,
          data2: ev.data2,
          meta: ev.meta,
          bytes: ev.bytes,
        });
      });
    });
    merged.sort(function (a, b) {
      if (a.tick !== b.tick) return a.tick - b.tick;
      const rank = function (ev) {
        return ev.status === 0xff && ev.meta === 0x51 ? 0 : 1;
      };
      return rank(a) - rank(b);
    });
    let currentTempo = 500000;
    let seconds = 0;
    let lastTick = 0;
    const programs = {};
    const events = [];
    merged.forEach(function (ev) {
      seconds += ((ev.tick - lastTick) * currentTempo) / (division * 1000000);
      lastTick = ev.tick;
      if (ev.status === 0xff && ev.meta === 0x51 && ev.bytes && ev.bytes.length === 3) {
        currentTempo = (ev.bytes[0] << 16) | (ev.bytes[1] << 8) | ev.bytes[2];
      } else if (ev.status === 0xc0) {
        programs[ev.channel] = ev.data1;
        events.push({ time: seconds, type: "program", channel: ev.channel, program: ev.data1 });
      } else if (ev.status === 0x90 && ev.data2 > 0) {
        events.push({
          time: seconds,
          type: "note",
          lead: ev.track === melodyTrack,
          channel: ev.channel,
          note: ev.data1,
          velocity: ev.data2,
          program: programs[ev.channel] || 0,
        });
      } else if (ev.status === 0x80 || (ev.status === 0x90 && ev.data2 === 0)) {
        events.push({ time: seconds, type: "off", channel: ev.channel, note: ev.data1 });
      }
    });
    const open = {};
    const notes = [];
    events.forEach(function (ev) {
      const key = ev.channel + ":" + ev.note;
      if (ev.type === "note") open[key] = ev;
      else if (ev.type === "off" && open[key]) {
        notes.push({
          time: open[key].time,
          lead: open[key].lead,
          duration: Math.max(0.05, ev.time - open[key].time),
          note: open[key].note,
          velocity: open[key].velocity,
          program: open[key].program,
        });
        delete open[key];
      }
    });
    const duration = notes.reduce(function (max, note) {
      return Math.max(max, note.time + note.duration);
    }, 1);
    const melody = notes.filter(note => note.lead).sort((a, b) => a.time - b.time);
    return { notes, duration, melody };
  }

  function SoundFonts(baseUrl) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.buffers = {};
    this.ready = null;
  }

  SoundFonts.prototype.ensure = function () {
    const self = this;
    if (this.ready) return this.ready;
    this.ready = Promise.all(Object.keys(FONTS).map(function (key) {
      return self._loadScript(FONTS[key]);
    }));
    return this.ready;
  };

  SoundFonts.prototype._loadScript = function (name) {
    if (root.MIDI && root.MIDI.Soundfont && root.MIDI.Soundfont[name]) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      const script = document.createElement("script");
      script.src = this.baseUrl + "/" + name + "-mp3.js";
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error("soundfont")); };
      document.head.appendChild(script);
    }.bind(this));
  };

  SoundFonts.prototype.sample = function (ctx, program, midi) {
    const font = fontForProgram(program);
    const name = noteName(midi);
    const key = font + ":" + name;
    if (this.buffers[key]) return this.buffers[key];
    const bank = root.MIDI && root.MIDI.Soundfont && root.MIDI.Soundfont[font];
    const data = bank && bank[name];
    if (!data) return Promise.resolve(null);
    const comma = data.indexOf(",");
    const binary = atob(data.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    // Cache the in-flight decode too: a chorus may strike a key hundreds of times.
    this.buffers[key] = ctx.decodeAudioData(bytes.buffer).catch(() => null);
    return this.buffers[key];
  };

  function KaraokeMidi(soundFonts) {
    this.soundFonts = soundFonts;
    this.song = null;
    this.nodes = [];
    this.generation = 0;
  }

  KaraokeMidi.prototype.loadUrl = function (url) {
    return fetch(url).then(function (response) {
      if (!response.ok) throw new Error("midi");
      return response.arrayBuffer();
    }).then(parseMidi);
  };

  KaraokeMidi.prototype.stop = function () {
    this.generation++;
    this.nodes.forEach(function (node) {
      try { node.stop(); } catch (e) {}
      try { node.disconnect(); } catch (e) {}
    });
    this.nodes = [];
  };

  KaraokeMidi.prototype.prepare = async function (ctx, transpose) {
    const song = this.song;
    await this.soundFonts.ensure();
    await Promise.all(song.notes.map(note =>
      this.soundFonts.sample(ctx, note.program, note.note + transpose)));
  };

  KaraokeMidi.prototype.play = async function (ctx, options = {}) {
    const song = this.song;
    if (!song) return;
    this.stop();
    const generation = this.generation;
    const rate = options.rate || 1;
    const from = (options.position || 0) * rate;
    const transpose = options.transpose || 0;
    const notes = song.notes.filter(note => note.time + note.duration > from);
    await this.soundFonts.ensure();
    if (generation !== this.generation) return;
    const buffers = await Promise.all(notes.map(note =>
      this.soundFonts.sample(ctx, note.program, note.note + transpose)));
    if (generation !== this.generation) return;
    // Set the clock only after decoding. Otherwise the opening chord arrives
    // late and the first few notes play on top of one another on slower phones.
    const startAt = ctx.currentTime + 0.04;
    // Arranged voices are mixed for this bank's relatively quiet samples.
    // Keep headroom for stacked piano chords at the loudest cadences.
    const master = song.melody && song.melody.length ? 2.6 : 1;
    notes.forEach((note, i) => {
      const buffer = buffers[i];
      if (!buffer) return;
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      const when = startAt + Math.max(0, (note.time - from) / rate);
      const offset = Math.max(0, (from - note.time) / rate);
      const duration = note.duration / rate - offset;
      const strings = note.program === 48;
      const release = strings ? 0.105 : 0.14;
      const volume = master * note.velocity / (strings ? 130 : 95);
      // The samples decay naturally. Fade note-offs rather than cutting
      // waveforms at arbitrary phases; taper the last chord into silence.
      const length = Math.min(duration + release, buffer.duration - offset,
                              (song.duration - from) / rate - (when - startAt));
      if (length < 0.005) return;
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(volume, when + Math.min(strings ? .025 : .002, length / 4));
      gain.gain.setValueAtTime(volume, when + Math.max(length / 2, length - release));
      gain.gain.linearRampToValueAtTime(0, when + length);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(when, offset, length);
      this.nodes.push(source);
    });
    return startAt;
  };

  root.KaraokeMidi = {
    parse: parseMidi,
    fromMelody: fromMelody,
    SoundFonts: SoundFonts,
    Player: KaraokeMidi,
  };
})(typeof window !== "undefined" ? window : globalThis);
