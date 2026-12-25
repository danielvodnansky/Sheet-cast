(function (root) {
  const LANG_NAMES = {
    cs: "Čeština",
    en: "English",
    de: "Deutsch",
    la: "Latina",
    fr: "Français",
  };

  function parseLyrics(abcText) {
    const lines = String(abcText || "").split(/\r?\n/);
    const byLang = {};
    let current = null;
    let sawMusic = false;
    for (const raw of lines) {
      const line = raw.trim();
      const langMatch = line.match(/^%%lyric-lang\s+([A-Za-z-]+)/);
      if (langMatch) {
        current = langMatch[1].toLowerCase();
        if (!byLang[current]) byLang[current] = [];
        continue;
      }
      if (/^[A-Za-z]:/.test(line) && !line.startsWith("w:") && !line.startsWith("W:")) {
        if (line.startsWith("K:") || line.startsWith("V:")) sawMusic = true;
      }
      if (line.startsWith("w:") || line.startsWith("W:")) {
        const lang = current || "und";
        if (!byLang[lang]) byLang[lang] = [];
        byLang[lang].push(line.slice(2).trim());
      }
    }
    const langs = Object.keys(byLang).filter((k) => byLang[k].length);
    return { byLang, langs, names: LANG_NAMES };
  }

  function syllables(lyricLines) {
    const out = [];
    for (const line of lyricLines || []) {
      const parts = line.split(/\s+/).filter(Boolean);
      for (const part of parts) {
        if (part === "*" || part === "-") continue;
        out.push(part.replace(/_+$/g, ""));
      }
    }
    return out;
  }

  function stripLyricLines(abcText) {
    return String(abcText || "")
      .split(/\r?\n/)
      .filter((line) => {
        const t = line.trim();
        return !t.startsWith("w:") && !t.startsWith("W:") && !t.startsWith("%%lyric-lang");
      })
      .join("\n");
  }

  function abcWithLyrics(abcText, lang) {
    const parsed = parseLyrics(abcText);
    const chosen = parsed.byLang[lang] || parsed.byLang[parsed.langs[0]] || [];
    const body = stripLyricLines(abcText).replace(/\s*$/, "");
    const w = chosen.map((line) => "w: " + line).join("\n");
    return w ? body + "\n" + w + "\n" : body + "\n";
  }

  function languageLabel(code) {
    return LANG_NAMES[code] || code;
  }

  root.AbcLyrics = {
    parseLyrics,
    syllables,
    stripLyricLines,
    abcWithLyrics,
    languageLabel,
    LANG_NAMES,
  };
})(typeof window !== "undefined" ? window : globalThis);
