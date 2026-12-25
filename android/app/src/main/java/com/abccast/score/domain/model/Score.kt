package com.abccast.score.domain.model

data class Score(
    val id: String,
    val title: String,
    val abc: String,
    val source: ScoreSource,
    val listId: String?,
    val defaultLyricLang: String,
    val lyricLangs: List<String>,
    val clarinetDefault: Boolean,
    val alreadyWrittenForClarinet: Boolean = false,
    val soundingKey: String = "",
    val bpm: Int = 100,
    val midiFile: String = "",
    val midiArrangement: Boolean = false,
)

enum class ScoreSource { BUNDLED, SAMPLE, IMPORTED, PASTED }
