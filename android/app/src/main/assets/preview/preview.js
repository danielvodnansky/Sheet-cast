(function () {
  const player = new ScorePlayer({
    paper: document.getElementById("paper"),
    karaoke: document.getElementById("karaoke"),
    statusEl: document.getElementById("status"),
    onEvent: function (ev) {
      if (window.AndroidBridge && AndroidBridge.onPlayerEvent) {
        AndroidBridge.onPlayerEvent(JSON.stringify(ev));
      }
    },
  });

  if (window.AndroidBridge && AndroidBridge.onPlayerEvent) {
    AndroidBridge.onPlayerEvent(JSON.stringify({ type: "READY" }));
  }

  window.AbcPreview = {
    load: function (abc, optsJson) {
      const opts = optsJson ? JSON.parse(optsJson) : {};
      player.load(abc, opts);
    },
    play: function () { player.play(); },
    pause: function () { player.pause(); },
    stop: function () { player.stop(); },
    seek: function (seconds) { player.seek(seconds); },
    seekFraction: function (fraction) { player.seekFraction(fraction); },
    setTempo: function (percent) { player.setTempo(percent); },
    setLoop: function (on) { player.setLoop(on); },
    setLyricLang: function (lang) { player.setLyricLang(lang); },
    setTheme: function (theme) { player.setTheme(theme); },
    setClarinet: function (on) { player.setClarinet(on); },
    setTranspose: function (semitones) { player.setTranspose(semitones); },
    setFullscreen: function (on) { player.setFullscreen(on); },
    nudgeBars: function (bars) { player.nudgeBars(bars); },
    reset: function () { player.reset(); },
  };
})();
