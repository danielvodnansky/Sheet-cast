package com.abccast.score.domain.model

enum class PlaybackStatus { IDLE, COUNT_IN, PLAYING, PAUSED, STOPPED }

data class PlaybackState(
    val status: PlaybackStatus = PlaybackStatus.IDLE,
    val positionSec: Double = 0.0,
    val durationSec: Double = 1.0,
    val tempoPercent: Int = 100,
    val bpm: Int = 100,
    val loop: Boolean = false,
    val lyricLang: String = "cs",
    val lyricLangs: List<String> = emptyList(),
    val clarinet: Boolean = false,
    val transpose: Int = 0,
    val soundingKey: String = "",
    val writtenKey: String = "",
)
