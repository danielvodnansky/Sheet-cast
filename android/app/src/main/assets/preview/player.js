(function (root) {
  function ScorePlayer(options) {
    this.paper = options.paper;
    this.karaoke = options.karaoke;
    this.statusEl = options.statusEl;
    this.onEvent = options.onEvent || function () {};
    this.abc = "";
    this.visualObj = null;
    this._playId = 0;
    this.audioContext = null;
    this.timing = null;
    this.playing = false;
    this.loop = false;
    this.tempoPercent = 100;
    this.baseBpm = 100;
    this.clarinet = false;
    this.alreadyWritten = false;
    this.userTranspose = 0;
    this.fullscreen = false;
    this.lyricLang = "en";
    this.theme = "dark";
    this.position = 0;
    this.duration = 1;
    this.raf = 0;
    this.countIn = true;
    this._noteEls = [];
    this._lyricIndex = 0;
    this._noteEventCount = 0;
    this._startedAt = 0;
    this._fallbackNodes = [];
    this.midiUrl = "";
    this.midiPlayer = null;
    this.midiSong = null;
  }

  ScorePlayer.prototype.setStatus = function (text) {
    if (this.statusEl) this.statusEl.textContent = text || "";
  };

  ScorePlayer.prototype.ensureAudio = function () {
    if (!this.audioContext) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new Ctx();
    }
    if (this.audioContext.state === "suspended") this.audioContext.resume();
    return this.audioContext;
  };

  ScorePlayer.prototype.effectiveBpm = function () {
    return Math.round(this.baseBpm * (this.tempoPercent / 100));
  };

  ScorePlayer.prototype._scoreEl = function () {
    let el = this.paper.querySelector(".score-inner");
    if (!el) {
      this.paper.innerHTML = "";
      el = document.createElement("div");
      el.className = "score-inner";
      this.paper.appendChild(el);
    }
    return el;
  };

  ScorePlayer.prototype.render = function () {
    if (!root.ABCJS || !this.abc) return;
    const lyricsApi = root.AbcLyrics;
    const parsed = lyricsApi.parseLyrics(this.abc);
    if (parsed.langs.length && parsed.langs.indexOf(this.lyricLang) < 0) {
      this.lyricLang = parsed.langs[0];
    }
    const displayAbc = lyricsApi.abcWithLyrics(this.abc, this.lyricLang);
    const visualTranspose = this._visualTranspose();
    const staffwidth = Math.max(280, (this.paper.clientWidth || window.innerWidth) - 24);
    const scoreEl = this._scoreEl();
    this.paper.style.overflow = "auto";
    this.paper.style.height = "";
    this.visualObj = root.ABCJS.renderAbc(scoreEl, displayAbc, {
      add_classes: true,
      staffwidth: staffwidth,
      wrap: {
        minSpacing: 1.8,
        maxSpacing: 2.7,
        preferredMeasuresPerLine: this.fullscreen ? 2 : Math.max(2, Math.round(staffwidth / 180)),
      },
      visualTranspose: visualTranspose,
      scale: this.fullscreen ? 1.35 : 1.0,
      paddingtop: 8,
      paddingbottom: 8,
      paddingleft: 8,
      paddingright: 8,
    })[0];
    this.paper.style.overflow = "auto";
    this.paper.style.height = "";
    scoreEl.removeAttribute("style");
    scoreEl.style.overflow = "visible";
    scoreEl.style.height = "auto";
    this._noteEls = Array.from(this.paper.querySelectorAll(".abcjs-note"));
    this._melodyIndex = -1;
    this._lyricSyllables = [];
    this._syllableAtNote = lyricsApi.syllables(parsed.byLang[this.lyricLang] || []).map(token => {
      // An underscore is a further note sung on the same syllable.
      if (token) this._lyricSyllables.push(token.replace(/~/g, " "));
      return Math.max(0, this._lyricSyllables.length - 1);
    });
    this._lyricIndex = 0;
    this._noteEventCount = 0;
    this._renderKaraoke();
    const meter = this.abc.match(/^M:\s*(\d+)\/(\d+)/m);
    this.barQuarters = meter ? 4 * Number(meter[1]) / Number(meter[2]) : 4;
    this.barBeats = meter ? Number(meter[1]) : 4;
    if (meter && meter[2] === "8" && this.barBeats % 3 === 0) this.barBeats /= 3;
    const qpm = this.abc.match(/^Q:\s*1\/4=(\d+)/m);
    const tempo = qpm ? Number(qpm[1]) : this.visualObj.getBpm();
    if (tempo) this.baseBpm = tempo;
    this.duration = this._estimateDuration();
    this.onEvent({
      type: "LOADED",
      lyricLangs: parsed.langs,
      lyricLang: this.lyricLang,
      soundingKey: this._soundingKey(),
      writtenKey: this.clarinet ? this._transposeKey(this._soundingKey(), 2) : this._soundingKey(),
      bpm: this.effectiveBpm(),
      duration: this.duration,
    });
  };

  ScorePlayer.prototype._visualTranspose = function () {
    let value = this.userTranspose || 0;
    if (this.clarinet && this.alreadyWritten) value += 0;
    else if (this.clarinet && !this.alreadyWritten) value += 2;
    else if (!this.clarinet && this.alreadyWritten) value += -2;
    return value;
  };

  ScorePlayer.prototype._midiTranspose = function () {
    return (this.alreadyWritten ? -2 : 0) + (this.userTranspose || 0);
  };

  ScorePlayer.prototype._soundingKey = function () {
    const shown = this._keyName();
    if (this.alreadyWritten && !this.clarinet) return this._transposeKey(shown, 0);
    if (this.alreadyWritten) return this._transposeKey(shown, -2);
    return shown;
  };

  ScorePlayer.prototype._keyName = function () {
    try {
      const key = this.visualObj && this.visualObj.getKeySignature && this.visualObj.getKeySignature();
      return (key && (key.root + (key.accidental || "") + (key.mode && key.mode !== "major" ? key.mode : ""))) || "";
    } catch (e) {
      return "";
    }
  };

  ScorePlayer.prototype._transposeKey = function (key, semis) {
    const order = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    const m = String(key || "C").match(/^([A-G])([#b]?)(.*)$/);
    if (!m) return key;
    let idx = order.indexOf(m[1] + (m[2] === "#" ? "#" : ""));
    if (m[2] === "b") {
      const flats = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" };
      idx = order.indexOf(flats[m[1] + "b"] || m[1]);
    }
    if (idx < 0) idx = 0;
    return order[(idx + semis + 120) % 12] + (m[3] || "");
  };

  ScorePlayer.prototype._estimateDuration = function () {
    const base = this.midiSong && this.midiSong.duration
      ? this.midiSong.duration
      : (this.visualObj && this.visualObj.getTotalTime ? this.visualObj.getTotalTime() : 0);
    if (base) return base * (100 / this.tempoPercent);
    return 30;
  };

  ScorePlayer.prototype._timingQpm = function () {
    const qpm = this.effectiveBpm();
    if (!this.midiSong || !this.visualObj || !this.visualObj.getTotalTime) return qpm;
    const abcSeconds = this.visualObj.getTotalTime();
    if (!abcSeconds || !this.midiSong.duration) return qpm;
    return qpm * (abcSeconds / this.midiSong.duration);
  };

  ScorePlayer.prototype.load = function (abc, opts) {
    opts = opts || {};
    this.stop(true);
    this.midiSong = null;
    this.abc = abc || "";
    if (opts.lyricLang) this.lyricLang = opts.lyricLang;
    if (typeof opts.clarinet === "boolean") this.clarinet = opts.clarinet;
    if (opts.transpose != null) this.userTranspose = Number(opts.transpose) || 0;
    if (typeof opts.alreadyWritten === "boolean") this.alreadyWritten = opts.alreadyWritten;
    else this.alreadyWritten = /%%clarinet written/.test(this.abc);
    if (opts.tempoPercent) this.tempoPercent = opts.tempoPercent;
    if (typeof opts.loop === "boolean") this.loop = opts.loop;
    this.midiUrl = opts.midiUrl || "";
    if (opts.theme) this.setTheme(opts.theme);
    if (typeof opts.fullscreen === "boolean") {
      this.fullscreen = !!opts.fullscreen;
      document.body.classList.toggle("fullscreen", this.fullscreen);
    }
    this.render();
    this.position = 0;
    this._loadMidi();
    this._emitPosition();
    this.setStatus("Ready");
  };

  ScorePlayer.prototype._asset = function (path) {
    if (!path) return "";
    if (/^https?:/.test(path)) return path;
    const base = root.ABC_ASSET_BASE || "..";
    return base.replace(/\/$/, "") + "/" + String(path).replace(/^\//, "");
  };

  ScorePlayer.prototype._melodyFromAbc = function () {
    const notes = [];
    if (!root.ABCJS || !root.ABCJS.synth || !root.ABCJS.synth.sequence || !this.visualObj) return notes;
    const tracks = root.ABCJS.synth.sequence(this.visualObj) || [];
    const qpm = this.baseBpm || 100;
    tracks.forEach(function (track) {
      (track || []).forEach(function (ev) {
        if (!ev || ev.el_type !== "note" || ev.rest || !ev.pitches || !ev.pitches.length) return;
        const time = (Number(ev.timing) || 0) * 4 * (60 / qpm);
        const duration = Math.max(0.08, (Number(ev.duration) || 0.25) * 4 * (60 / qpm) * 0.92);
        ev.pitches.forEach(function (pitch) {
          const midi = this._midiFromAbcName(pitch.name);
          if (midi == null) return;
          notes.push({ time: time, duration: duration, note: midi - this._midiTranspose() });
        }, this);
      }, this);
    }, this);
    return notes;
  };

  ScorePlayer.prototype._loadMidi = function () {
    const self = this;
    if (!root.KaraokeMidi) return;
    if (!this.midiPlayer) {
      const fonts = new root.KaraokeMidi.SoundFonts(this._asset("soundfonts"));
      this.midiPlayer = new root.KaraokeMidi.Player(fonts);
    }
    const loaded = this.midiUrl
      ? this.midiPlayer.loadUrl(this._asset(this.midiUrl))
      : Promise.resolve(null);
    const request = loaded.catch(() => null).then(function (song) {
      if (request !== self._midiPromise) return;
      if (!song) song = root.KaraokeMidi.fromMelody(self._melodyFromAbc());
      self.midiPlayer.song = song;
      self.midiSong = song;
      self.duration = self._estimateDuration();
      self._emitPosition();
      return song;
    });
    this._midiPromise = request;
  };

  ScorePlayer.prototype.setLyricLang = function (lang) {
    this.lyricLang = lang;
    this.render();
    this._refreshCursor();
  };

  ScorePlayer.prototype.setClarinet = function (on) {
    this.clarinet = !!on;
    this.render();
    this._refreshCursor();
  };

  ScorePlayer.prototype.setTranspose = function (semitones) {
    this.userTranspose = Math.max(-6, Math.min(6, Number(semitones) || 0));
    this.render();
    this.seek(this.position);
    this.onEvent({ type: "TRANSPOSE", transpose: this.userTranspose });
  };

  ScorePlayer.prototype.setFullscreen = function (on) {
    this.fullscreen = !!on;
    document.body.classList.toggle("fullscreen", this.fullscreen);
    if (this.abc) {
      this.render();
      this._refreshCursor();
    }
  };

  ScorePlayer.prototype.setTempo = function (percent) {
    const sourcePosition = this.position * this.tempoPercent / 100;
    this.tempoPercent = Math.max(50, Math.min(150, Number(percent) || 100));
    this.duration = this._estimateDuration();
    this.seek(sourcePosition * 100 / this.tempoPercent);
    this.onEvent({ type: "TEMPO", tempoPercent: this.tempoPercent, bpm: this.effectiveBpm() });
  };

  ScorePlayer.prototype.setLoop = function (on) {
    this.loop = !!on;
  };

  ScorePlayer.prototype.setTheme = function (theme) {
    this.theme = theme === "paper" ? "paper" : "dark";
    document.body.classList.toggle("theme-paper", this.theme === "paper");
    document.body.classList.toggle("theme-dark", this.theme !== "paper");
  };

  ScorePlayer.prototype._click = function (when, freq) {
    const ctx = this.ensureAudio();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.4, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + 0.13);
    this._fallbackNodes.push(osc);
  };

  ScorePlayer.prototype._countIn = function () {
    const ctx = this.ensureAudio();
    const bpm = this.effectiveBpm();
    const beats = this.barBeats;
    const beat = 60 / bpm * this.barQuarters / beats;
    const start = ctx.currentTime + 0.05;
    for (let i = 0; i < beats; i++) {
      this._click(start + i * beat, i === 0 ? 1200 : 880);
    }
    this.setStatus("Count-in");
    return new Promise(function (resolve) {
      setTimeout(resolve, beats * beat * 1000);
    });
  };

  ScorePlayer.prototype._midiFromAbcName = function (name) {
    const match = String(name || "").match(/^(\^*)(\_*)([A-Ga-g])([,']*)$/);
    if (!match) return null;
    const letters = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const letter = match[3];
    let midi = 60 + letters[letter.toUpperCase()];
    if (letter === letter.toLowerCase()) midi += 12;
    midi += match[1].length;
    midi -= match[2].length;
    midi += (match[4].match(/'/g) || []).length * 12;
    midi -= (match[4].match(/,/g) || []).length * 12;
    return midi + this._midiTranspose();
  };

  ScorePlayer.prototype._stopFallbackAudio = function () {
    (this._fallbackNodes || []).forEach(function (node) {
      try { node.stop(); } catch (e) {}
      try { node.disconnect(); } catch (e) {}
    });
    this._fallbackNodes = [];
  };

  ScorePlayer.prototype._startFallbackAudio = function () {
    const self = this;
    this._stopFallbackAudio();
    if (!root.ABCJS || !root.ABCJS.synth || !root.ABCJS.synth.sequence || !this.visualObj) return;
    const ctx = this.ensureAudio();
    const tracks = root.ABCJS.synth.sequence(this.visualObj) || [];
    const qpm = this.effectiveBpm() || 100;
    const startAt = ctx.currentTime + 0.03;
    tracks.forEach(function (track) {
      (track || []).forEach(function (ev) {
        if (!ev || ev.el_type !== "note" || ev.rest || !ev.pitches || !ev.pitches.length) return;
        const when = (Number(ev.timing) || 0) * 4 * (60 / qpm);
        const dur = Math.max(0.08, (Number(ev.duration) || 0.25) * 4 * (60 / qpm) * 0.92);
        if (when + dur < self.position) return;
        ev.pitches.forEach(function (pitch) {
          const midi = self._midiFromAbcName(pitch.name);
          if (midi == null) return;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t0 = startAt + Math.max(0, when - self.position);
          osc.type = "triangle";
          osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + dur + 0.02);
          self._fallbackNodes.push(osc);
        });
      });
    });
  };

  ScorePlayer.prototype.play = async function (resume = false) {
    if (!this.visualObj) return;
    const playId = ++this._playId;
    const ctx = this.ensureAudio();
    cancelAnimationFrame(this.raf);
    this._stopFallbackAudio();
    if (this.midiPlayer) this.midiPlayer.stop();
    if (this.timing) this.timing.stop();
    if (!resume && this.position >= this.duration) this.position = 0;
    await this._midiPromise;
    if (playId !== this._playId) return;
    let startAt;
    try {
      if (this.midiSong) await this.midiPlayer.prepare(ctx, this._midiTranspose());
      if (playId !== this._playId) return;
      if (!resume && this.countIn && this.position < 0.05) await this._countIn();
      if (playId !== this._playId) return;
      if (this.midiSong) {
        startAt = await this.midiPlayer.play(ctx, {
          position: this.position,
          rate: this.tempoPercent / 100,
          transpose: this._midiTranspose(),
        });
      }
    } catch (error) {
      console.warn("Could not start MIDI", error);
    }
    if (playId !== this._playId) return;
    if (startAt == null) this._startFallbackAudio();
    this.playing = true;
    this._startedAt = (startAt == null ? ctx.currentTime : startAt) - this.position;
    this._tick();
    this._refreshCursor();
    this.setStatus("Playing");
    this.onEvent({ type: "PLAYBACK_STATE", state: "PLAYING", position: this.position });
  };

  ScorePlayer.prototype._refreshCursor = function () {
    if (this.midiSong && this.midiSong.melody && this.midiSong.melody.length) {
      this._followMelody();
    } else if (this.playing) {
      this._startTiming();
    }
    this._emitPosition();
  };

  // The arranged editions have one displayed note per lead attack. Follow the
  // actual tempo map, including the ritardando, rather than a second ABC clock.
  ScorePlayer.prototype._followMelody = function () {
    const melody = this.midiSong && this.midiSong.melody;
    if (!melody || !melody.length) return;
    const time = this.position * this.tempoPercent / 100;
    let i = melody.findIndex(note => note.time > time + 1e-6);
    i = (i < 0 ? melody.length : i) - 1;
    if (i >= 0 && time >= melody[i].time + melody[i].duration) i = -1;
    if (this._melodyIndex === i) return;
    this._melodyIndex = i;
    this.paper.querySelectorAll(".abcjs-note_selected").forEach(el => el.classList.remove("abcjs-note_selected"));
    if (i < 0) return;
    const el = this._noteEls[i];
    if (el) {
      el.classList.add("abcjs-note_selected");
      this._scrollToEvent();
    }
    this._lyricIndex = this._syllableAtNote[i] || 0;
    this._renderKaraoke();
  };

  ScorePlayer.prototype._startTiming = function () {
    const self = this;
    if (!root.ABCJS || !root.ABCJS.TimingCallbacks || !this.visualObj) return;
    if (this.timing) {
      try { this.timing.stop(); } catch (e) {}
    }
    this.timing = new root.ABCJS.TimingCallbacks(this.visualObj, {
      qpm: this._timingQpm(),
      eventCallback: function (ev) {
        if (!ev) {
          self._onEnded();
          return;
        }
        self._highlightEvent(ev);
      },
    });
    if (this.position > 0.05 && this.timing.setProgress) {
      try { this.timing.setProgress(this.position / this.duration); } catch (e) {}
    }
    this.timing.start();
  };

  ScorePlayer.prototype._highlightEvent = function (ev) {
    this.paper.querySelectorAll(".abcjs-note_selected").forEach(function (el) {
      el.classList.remove("abcjs-note_selected");
    });
    const els = ev.elements || [];
    els.forEach(function (group) {
      (group || []).forEach(function (el) {
        if (el && el.classList) el.classList.add("abcjs-note_selected");
      });
    });
    this._noteEventCount += 1;
    this._lyricIndex = Math.min(
      Math.max(0, (this._lyricSyllables || []).length - 1),
      Math.max(0, this._noteEventCount - 1),
    );
    if (ev.left !== undefined) this._scrollToEvent(ev);
    this._renderKaraoke(ev);
    this._emitPosition();
  };

  ScorePlayer.prototype._scrollToEvent = function (ev) {
    const line = this.paper.querySelector(".abcjs-note_selected");
    if (line && line.scrollIntoView) {
      line.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  };

  ScorePlayer.prototype._renderKaraoke = function () {
    if (!this.karaoke) return;
    const syl = this._lyricSyllables || [];
    const i = Math.max(0, this._lyricIndex || 0);
    let first = Math.max(0, i - 2);
    while (first && syl[first - 1].endsWith("-")) first--;
    this.karaoke.textContent = syl.length ? "" : "♪";
    let word;
    for (let j = first; j < syl.length && (j < i + 8 || syl[j - 1].endsWith("-")); j++) {
      if (!word || !syl[j - 1].endsWith("-")) {
        word = document.createElement("span");
        word.style.whiteSpace = "nowrap";
        if (j !== first) this.karaoke.appendChild(document.createTextNode(" "));
        this.karaoke.appendChild(word);
      }
      const span = document.createElement("span");
      span.className = j === i ? "syl current" : j < i ? "syl sung" : "syl";
      span.style.marginRight = "0";
      span.textContent = syl[j].replace(/-$/, "");
      word.appendChild(span);
    }
  };

  ScorePlayer.prototype._tick = function () {
    const self = this;
    cancelAnimationFrame(this.raf);
    const step = function () {
      if (!self.playing) return;
      self.position = Math.max(0, Math.min(self.duration, self.audioContext.currentTime - self._startedAt));
      self._followMelody();
      self._emitPosition();
      if (self.position >= self.duration) {
        self._onEnded();
        return;
      }
      self.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  };

  ScorePlayer.prototype._onEnded = function () {
    if (this.loop) {
      this.position = 0;
      this.play(true);
      return;
    }
    this.pause();
    this.position = this.duration;
    this.onEvent({ type: "PLAYBACK_STATE", state: "STOPPED", position: this.position });
    this.setStatus("Finished");
  };

  ScorePlayer.prototype.pause = function () {
    this._playId++;
    this.playing = false;
    cancelAnimationFrame(this.raf);
    if (this.midiPlayer) this.midiPlayer.stop();
    this._stopFallbackAudio();
    if (this.timing) {
      try { this.timing.pause(); } catch (e) {}
    }
    this.onEvent({ type: "PLAYBACK_STATE", state: "PAUSED", position: this.position });
    this.setStatus("Paused");
  };

  ScorePlayer.prototype.stop = function (silent) {
    this._playId++;
    this.playing = false;
    cancelAnimationFrame(this.raf);
    if (this.midiPlayer) this.midiPlayer.stop();
    this._stopFallbackAudio();
    if (this.timing) {
      try { this.timing.stop(); } catch (e) {}
    }
    this.position = 0;
    this._melodyIndex = -1;
    this.paper.querySelectorAll(".abcjs-note_selected").forEach(el => el.classList.remove("abcjs-note_selected"));
    this._lyricIndex = 0;
    this._noteEventCount = 0;
    this._renderKaraoke();
    if (!silent) {
      this.onEvent({ type: "PLAYBACK_STATE", state: "STOPPED", position: 0 });
      this.setStatus("Stopped");
    }
  };

  ScorePlayer.prototype.seek = function (seconds) {
    this.position = Math.max(0, Math.min(this.duration, Number(seconds) || 0));
    this._followMelody();
    this._emitPosition();
    if (this.playing) return this.play(true);
  };

  ScorePlayer.prototype.seekFraction = function (fraction) {
    this.seek((Number(fraction) || 0) * this.duration);
  };

  ScorePlayer.prototype.nudgeBars = function (bars) {
    const barSec = (60 / this.effectiveBpm()) * this.barQuarters;
    this.seek(this.position + bars * barSec);
  };

  ScorePlayer.prototype.reset = function () {
    this.stop();
    this.tempoPercent = 100;
    this.loop = false;
    this.render();
  };

  ScorePlayer.prototype._emitPosition = function () {
    this.onEvent({
      type: "POSITION_UPDATE",
      position: this.position,
      duration: this.duration,
      playing: this.playing,
      lyricLang: this.lyricLang,
    });
  };

  root.ScorePlayer = ScorePlayer;
})(typeof window !== "undefined" ? window : globalThis);
