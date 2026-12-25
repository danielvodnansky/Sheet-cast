(function () {
  const titleEl = document.getElementById("title");
  const metaEl = document.getElementById("meta");
  const statusEl = document.getElementById("status");
  const player = new ScorePlayer({
    paper: document.getElementById("paper"),
    karaoke: document.getElementById("karaoke"),
    statusEl: statusEl,
    onEvent: function (ev) {
      broadcast(ev);
    },
  });

  let context = null;
  try {
    context = cast.framework.CastReceiverContext.getInstance();
  } catch (e) {
    statusEl.textContent = "Open this page as a Cast receiver";
  }

  function broadcast(payload) {
    if (!context) return;
    const senders = context.getSenders() || [];
    senders.forEach(function (sender) {
      CastNs.send(context, sender.id, payload);
    });
  }

  function handle(message) {
    const data = typeof message.data === "string" ? JSON.parse(message.data) : message.data;
    const cmd = data && data.command;
    if (!cmd) return;
    if (cmd === "LOAD_SCORE") {
      titleEl.textContent = data.title || "Score";
      metaEl.textContent = [
        data.lyricLang ? AbcLyrics.languageLabel(data.lyricLang) : "",
        data.clarinet ? "B clarinet" : "Concert pitch",
      ]
        .filter(Boolean)
        .join(" · ");
      player.load(data.abc || "", {
        lyricLang: data.lyricLang,
        clarinet: !!data.clarinet,
        alreadyWritten: !!data.alreadyWritten,
        transpose: data.transpose || 0,
        tempoPercent: data.tempoPercent || 100,
        loop: !!data.loop,
        theme: data.theme || "dark",
        midiUrl: data.midiUrl || "",
      });
    } else if (cmd === "PLAY") {
      player.play();
    } else if (cmd === "PAUSE") {
      player.pause();
    } else if (cmd === "SEEK") {
      if (data.fraction != null) player.seekFraction(data.fraction);
      else player.seek(data.position || 0);
    } else if (cmd === "SET_TEMPO") {
      player.setTempo(data.tempoPercent);
    } else if (cmd === "SET_LOOP") {
      player.setLoop(!!data.loop);
    } else if (cmd === "SET_LYRIC_LANG") {
      player.setLyricLang(data.lyricLang);
      metaEl.textContent = AbcLyrics.languageLabel(data.lyricLang);
    } else if (cmd === "SET_THEME") {
      player.setTheme(data.theme);
    } else if (cmd === "SET_CLARINET") {
      player.setClarinet(!!data.clarinet);
    } else if (cmd === "SET_TRANSPOSE") {
      player.setTranspose(data.transpose || 0);
    } else if (cmd === "NUDGE_BAR") {
      player.nudgeBars(data.bars || 0);
    } else if (cmd === "STOP") {
      player.stop();
    } else if (cmd === "RESET") {
      player.reset();
      titleEl.textContent = "Waiting for a score";
    }
  }

  if (context) {
    context.addCustomMessageListener(CastNs.NAMESPACE, handle);
    context.start({ disableIdleTimeout: true });
    statusEl.textContent = "Ready";
  }

  window.AbcCastReceiver = { player: player, handle: handle };
})();
