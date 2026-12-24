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
    this.lyricLang = "en";
    this.theme = "dark";
    this.position = 0;
    this.duration = 1;
    this.raf = 0;
    this.countIn = true;
    this._noteEls = [];
    this._lyricIndex = 0;
    this._startedAt = 0;
    this._pausedAt = 0;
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

  ScorePlayer.prototype.render = function () {
    if (!root.ABCJS || !this.abc) return;
    const lyricsApi = root.AbcLyrics;
    const parsed = lyricsApi.parseLyrics(this.abc);
    if (parsed.langs.length && parsed.langs.indexOf(this.lyricLang) < 0) {
      this.lyricLang = parsed.langs[0];
    }
    const displayAbc = lyricsApi.abcWithLyrics(this.abc, this.lyricLang);
    const visualTranspose = this._visualTranspose();
    this.visualObj = root.ABCJS.renderAbc(this.paper, displayAbc, {
      responsive: "resize",
      add_classes: true,
      staffwidth: Math.max(640, this.paper.clientWidth - 24),
      visualTranspose: visualTranspose,
      paddingtop: 8,
      paddingbottom: 8,
      paddingleft: 8,
      paddingright: 8,
    })[0];
    this._noteEls = Array.from(this.paper.querySelectorAll(".abcjs-note"));
    this._lyricSyllables = lyricsApi.syllables(parsed.byLang[this.lyricLang] || []);
    this._lyricIndex = 0;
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
    if (this.clarinet && this.alreadyWritten) return 0;
    if (this.clarinet && !this.alreadyWritten) return 2;
    if (!this.clarinet && this.alreadyWritten) return -2;
    return 0;
  };

  ScorePlayer.prototype._midiTranspose = function () {
    return this.alreadyWritten ? -2 : 0;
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
    if (!this.visualObj) return 1;
    try {
      const total = this.visualObj.getTotalTime ? this.visualObj.getTotalTime() : 0;
      if (total) return total * (100 / this.tempoPercent);
    } catch (e) {}
    return 30;
  };

  ScorePlayer.prototype.load = function (abc, opts) {
    opts = opts || {};
    this.stop(true);
    this.abc = abc || "";
    if (opts.lyricLang) this.lyricLang = opts.lyricLang;
    if (typeof opts.clarinet === "boolean") this.clarinet = opts.clarinet;
    if (typeof opts.alreadyWritten === "boolean") this.alreadyWritten = opts.alreadyWritten;
    else this.alreadyWritten = /%%clarinet written/.test(this.abc);
    if (opts.tempoPercent) this.tempoPercent = opts.tempoPercent;
    if (typeof opts.loop === "boolean") this.loop = opts.loop;
    if (opts.theme) this.setTheme(opts.theme);
    this.render();
    this.position = 0;
    this._emitPosition();
    this.setStatus("Ready");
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

  ScorePlayer.prototype.setTempo = function (percent) {
    this.tempoPercent = Math.max(50, Math.min(150, Number(percent) || 100));
    this.duration = this._estimateDuration();
    if (this.synth && this.synth.setWarp) {
      try { this.synth.setWarp(this.tempoPercent / 100); } catch (e) {}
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

  ScorePlayer.prototype._prepareSynth = function () {
    const self = this;
    if (!root.ABCJS || !root.ABCJS.synth || !root.ABCJS.synth.supportsAudio()) {
      return Promise.reject(new Error("Audio is not supported"));
    }
    this.ensureAudio();
    this.synth = new root.ABCJS.synth.CreateSynth();
    return this.synth
      .init({
        audioContext: this.audioContext,
        visualObj: this.visualObj,
        options: {
          soundFontUrl: SOUND_FONT,
          midiTranspose: this._midiTranspose(),
          chordsOff: false,
        },
      })
      .then(function () {
        return self.synth.prime();
      })
      .catch(function () {
        self.setStatus("Using simple backing tone");
        return self._prepareFallback();
      });
  };

  ScorePlayer.prototype._prepareFallback = function () {
    this._fallback = true;
    return Promise.resolve();
  };

  ScorePlayer.prototype.play = function () {
    const self = this;
    if (!this.visualObj) return Promise.resolve();
    this.ensureAudio();
    const startPlayback = function () {
      return self._prepareSynth().then(function () {
        if (self.synth && self.synth.start) {
          try {
            if (self.synth.setWarp) self.synth.setWarp(self.tempoPercent / 100);
            if (self.position > 0 && self.synth.seek) self.synth.seek(self.position / self.duration);
            self.synth.start();
          } catch (e) {}
        }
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
      eventCallback: function (ev) {
        if (!ev) {
          self._onEnded();
          return;
        }
        self._highlightEvent(ev);
      },
    });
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
    this._lyricIndex = Math.min(this._lyricSyllables.length - 1, Math.max(0, (ev.measureNumber || 0)));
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
    if (this.synth && this.synth.pause) {
      try { this.synth.pause(); } catch (e) {}
    }
    if (this.timing) {
      try { this.timing.pause(); } catch (e) {}
    }
    this.onEvent({ type: "PLAYBACK_STATE", state: "PAUSED", position: this.position });
    this.setStatus("Paused");
  };

  ScorePlayer.prototype.stop = function (silent) {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    if (this.synth && this.synth.stop) {
      try { this.synth.stop(); } catch (e) {}
    }
    if (this.timing) {
      try { this.timing.stop(); } catch (e) {}
    }
    this.position = 0;
    this._lyricIndex = 0;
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
