package com.abccast.score.data.importscore

data class ParsedAbc(
    val title: String,
    val abc: String,
    val lyricLangs: List<String>,
    val defaultLyricLang: String,
    val soundingKey: String,
    val bpm: Int,
    val clarinetWritten: Boolean,
)

object AbcTextParser {
    fun parse(raw: String, fallbackTitle: String = "ABC"): ParsedAbc {
        val text = raw.trim()
        require(text.contains("X:") || text.contains("K:") || text.contains("T:")) {
            "Not ABC notation"
        }
        val title = Regex("(?m)^T:(.+)$").find(text)?.groupValues?.get(1)?.trim().orEmpty()
            .ifBlank { fallbackTitle }
        val langs = Regex("(?m)^%%lyric-lang\\s+([A-Za-z-]+)").findAll(text)
            .map { it.groupValues[1].lowercase() }
            .distinct()
            .toList()
        val key = Regex("(?m)^K:(.+)$").find(text)?.groupValues?.get(1)?.trim().orEmpty()
        val bpm = Regex("(?m)^Q:.*?=(\\d+)").find(text)?.groupValues?.get(1)?.toIntOrNull() ?: 100
        val clarinetWritten = text.contains("%%clarinet written")
        val defaultLang = langs.firstOrNull() ?: "cs"
        return ParsedAbc(
            title = title,
            abc = text,
            lyricLangs = langs,
            defaultLyricLang = defaultLang,
            soundingKey = key,
            bpm = bpm,
            clarinetWritten = clarinetWritten,
        )
    }
}
