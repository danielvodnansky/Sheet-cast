(function (root) {
  const SOUND_FONT = "https://paulrosen.github.io/midi-js-soundfonts/FluidR3_GM/";

  function ScorePlayer(options) {
    this.paper = options.paper;
    this.karaoke = options.karaoke;
    this.statusEl = options.statusEl;
    this.onEvent = options.onEvent || function () {};
    this.abc = "";
    this.visualObj = null;
    this.synth = null;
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
    this._pausedAt = 0;
    this._fallback = false;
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
    this._lyricSyllables = lyricsApi.syllables(parsed.byLang[this.lyricLang] || []);
    this._lyricIndex = 0;
    this._noteEventCount = 0;
    this._renderKaraoke();
    const meter = this.visualObj.getMeter ? this.visualObj.getMeter() : null;
    const tempo = this.visualObj.getBpm ? this.visualObj.getBpm() : null;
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
    this.midiSong = null;
    const loaded = this.midiUrl
      ? this.midiPlayer.loadUrl(this._asset(this.midiUrl))
      : Promise.resolve(this.midiPlayer.loadSong(root.KaraokeMidi.fromMelody(this._melodyFromAbc())));
    this._midiPromise = loaded.then(function (song) {
      self.midiSong = song;
      self.duration = self._estimateDuration();
      self._emitPosition();
      return song;
    }).catch(function () {
      const song = self.midiPlayer.loadSong(root.KaraokeMidi.fromMelody(self._melodyFromAbc()));
      self.midiSong = song;
      self.duration = self._estimateDuration();
      return song;
    });
  };

  ScorePlayer.prototype.setLyricLang = function (lang) {
    this.lyricLang = lang;
    const pos = this.position;
    const wasPlaying = this.playing;
    this.render();
    this.seek(pos);
    if (wasPlaying) this.play();
  };

  ScorePlayer.prototype.setClarinet = function (on) {
    this.clarinet = !!on;
    const pos = this.position;
    this.render();
    this.seek(pos);
  };

  ScorePlayer.prototype.setTranspose = function (semitones) {
    this.userTranspose = Math.max(-6, Math.min(6, Number(semitones) || 0));
    const pos = this.position;
    const wasPlaying = this.playing;
    this.render();
    this.seek(pos);
    if (wasPlaying) this.play();
    this.onEvent({ type: "TRANSPOSE", transpose: this.userTranspose });
  };

  ScorePlayer.prototype.setFullscreen = function (on) {
    this.fullscreen = !!on;
    document.body.classList.toggle("fullscreen", this.fullscreen);
    if (this.abc) this.render();
  };

  ScorePlayer.prototype.setTempo = function (percent) {
    this.tempoPercent = Math.max(50, Math.min(150, Number(percent) || 100));
    this.duration = this._estimateDuration();
    if (this.synth && this.synth.setWarp) {
      try { this.synth.setWarp(this.tempoPercent / 100); } catch (e) {}
    }
    if (this.playing) {
      this._startedAt = performance.now() - this.position * 1000;
      this._startTiming();
      if (this.midiPlayer && this.midiSong) {
        this.midiPlayer.play(this.audioContext, {
          position: this.position,
          rate: this.tempoPercent / 100,
          transpose: this._midiTranspose(),
        });
      } else if (this._fallback) {
        this._startFallbackAudio();
      }
    }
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
  };

  ScorePlayer.prototype._countIn = function () {
    const self = this;
    const ctx = this.ensureAudio();
    const bpm = this.effectiveBpm();
    const beat = 60 / bpm;
    const beats = 4;
    const start = ctx.currentTime + 0.05;
    for (let i = 0; i < beats; i++) {
      this._click(start + i * beat, i === 0 ? 1200 : 880);
    }
    this.setStatus("Count-in");
    return new Promise(function (resolve) {
      setTimeout(resolve, beats * beat * 1000);
    });
  };

  ScorePlayer.prototype._withTimeout = function (promise, ms) {
    return new Promise(function (resolve, reject) {
      const timer = setTimeout(function () {
        reject(new Error("timeout"));
      }, ms);
      promise.then(
        function (value) {
          clearTimeout(timer);
          resolve(value);
        },
        function (err) {
          clearTimeout(timer);
          reject(err);
        },
      );
    });
  };

  ScorePlayer.prototype._prepareSynth = function () {
    const self = this;
    this._fallback = false;
    this._stopFallbackAudio();
    if (this.midiPlayer) this.midiPlayer.stop();
    this.ensureAudio();
    if (this.midiPlayer && this.midiSong) {
      return this.midiPlayer.soundFonts.ensure().then(function () {
        return self.midiPlayer.play(self.audioContext, {
          position: self.position,
          rate: self.tempoPercent / 100,
          transpose: self._midiTranspose(),
        });
      }).catch(function () {
        self.setStatus("Using simple backing tone");
        return self._prepareFallback();
      });
    }
    return this._prepareFallback();
  };

  ScorePlayer.prototype._prepareFallback = function () {
    this._fallback = true;
    this.synth = null;
    return Promise.resolve();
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

  ScorePlayer.prototype.play = function () {
    const self = this;
    if (!this.visualObj) return Promise.resolve();
    this.ensureAudio();
    const startPlayback = function () {
      const ready = self._midiPromise || Promise.resolve();
      return ready.then(function () {
        return self._prepareSynth();
      }).then(function () {
        if (self._fallback) self._startFallbackAudio();
        self.playing = true;
        self._startedAt = performance.now() - self.position * 1000;
        self._tick();
        self._startTiming();
        self.setStatus("Playing");
        self.onEvent({ type: "PLAYBACK_STATE", state: "PLAYING", position: self.position });
      });
    };
    if (this.countIn && this.position < 0.05) {
      return this._countIn().then(startPlayback);
    }
    return startPlayback();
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
    if (typeof ev.milliseconds === "number") {
      this.position = ev.milliseconds / 1000;
    }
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
    const windowSyl = syl.slice(Math.max(0, i - 2), i + 8);
    const html = windowSyl
      .map(function (s, idx) {
        const abs = Math.max(0, i - 2) + idx;
        const cls = abs === i ? "syl current" : abs < i ? "syl sung" : "syl";
        return '<span class="' + cls + '">' + s.replace(/-/g, "") + "</span>";
      })
      .join(" ");
    this.karaoke.innerHTML = html || "<span class='syl'>♪ backing track</span>";
  };

  ScorePlayer.prototype._tick = function () {
    const self = this;
    cancelAnimationFrame(this.raf);
    const step = function () {
      if (!self.playing) return;
      self.position = Math.min(self.duration, (performance.now() - self._startedAt) / 1000);
      self._emitPosition();
      if (self.position >= self.duration - 0.05) {
        self._onEnded();
        return;
      }
      self.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  };

  ScorePlayer.prototype._onEnded = function () {
    if (this.loop) {
      this.seek(0);
      this.play();
      return;
    }
    this.pause();
    this.position = this.duration;
    this.onEvent({ type: "PLAYBACK_STATE", state: "STOPPED", position: this.position });
    this.setStatus("Finished");
  };

  ScorePlayer.prototype.pause = function () {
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
    this.playing = false;
    cancelAnimationFrame(this.raf);
    if (this.midiPlayer) this.midiPlayer.stop();
    this._stopFallbackAudio();
    if (this.timing) {
      try { this.timing.stop(); } catch (e) {}
    }
    this.position = 0;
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
    this._startedAt = performance.now() - this.position * 1000;
    if (this.synth && this.synth.seek) {
      try { this.synth.seek(this.duration ? this.position / this.duration : 0); } catch (e) {}
    }
    this._emitPosition();
    if (this.playing && this.midiPlayer && this.midiSong) {
      this.midiPlayer.play(this.audioContext, {
        position: this.position,
        rate: this.tempoPercent / 100,
        transpose: this._midiTranspose(),
      });
    }
  };

  ScorePlayer.prototype.seekFraction = function (fraction) {
    this.seek((Number(fraction) || 0) * this.duration);
  };

  ScorePlayer.prototype.nudgeBars = function (bars) {
    const meterBeats = 4;
    const barSec = (60 / this.effectiveBpm()) * meterBeats;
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
