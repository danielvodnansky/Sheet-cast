package com.abccast.score.domain.playback

import com.abccast.score.domain.model.PlaybackState
import com.abccast.score.domain.model.PlaybackStatus
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update

class PlaybackController {
    private val _state = MutableStateFlow(PlaybackState())
    val state: StateFlow<PlaybackState> = _state

    fun setLoaded(
        durationSec: Double,
        bpm: Int,
        lyricLang: String,
        lyricLangs: List<String>,
        clarinet: Boolean,
        soundingKey: String,
        writtenKey: String,
        tempoPercent: Int,
        loop: Boolean,
        transpose: Int = 0,
    ) {
        _state.value = PlaybackState(
            status = PlaybackStatus.IDLE,
            durationSec = durationSec,
            bpm = bpm,
            lyricLang = lyricLang,
            lyricLangs = lyricLangs,
            clarinet = clarinet,
            transpose = transpose,
            soundingKey = soundingKey,
            writtenKey = writtenKey,
            tempoPercent = tempoPercent,
            loop = loop,
        )
    }

    fun setStatus(status: PlaybackStatus) = _state.update { it.copy(status = status) }

    fun setPosition(position: Double, duration: Double? = null) = _state.update {
        it.copy(positionSec = position, durationSec = duration ?: it.durationSec)
    }

    fun setTempo(percent: Int, bpm: Int) = _state.update {
        it.copy(tempoPercent = TempoMapper.clampPercent(percent), bpm = bpm)
    }

    fun setLoop(loop: Boolean) = _state.update { it.copy(loop = loop) }

    fun setLyricLang(lang: String) = _state.update { it.copy(lyricLang = lang) }

    fun setClarinet(enabled: Boolean, soundingKey: String, writtenKey: String) = _state.update {
        it.copy(clarinet = enabled, soundingKey = soundingKey, writtenKey = writtenKey)
    }

    fun setTranspose(semitones: Int) = _state.update {
        it.copy(transpose = semitones.coerceIn(-6, 6))
    }
}
