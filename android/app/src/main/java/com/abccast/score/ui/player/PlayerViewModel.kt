package com.abccast.score.ui.player

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.abccast.score.cast.CastCommands
import com.abccast.score.cast.CastSessionManager
import com.abccast.score.data.prefs.UserPreferences
import com.abccast.score.data.repository.ScoreRepository
import com.abccast.score.domain.model.AudioOutput
import com.abccast.score.domain.model.PlaybackStatus
import com.abccast.score.domain.model.ReceiverTheme
import com.abccast.score.domain.model.Score
import com.abccast.score.domain.playback.BarNavigator
import com.abccast.score.domain.playback.PlaybackController
import com.abccast.score.domain.playback.TempoMapper
import com.abccast.score.domain.transpose.ClarinetTransposer
import com.abccast.score.webview.ScorePreviewWebView
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import org.json.JSONObject

data class PlayerUiState(
    val score: Score? = null,
    val playback: com.abccast.score.domain.model.PlaybackState = com.abccast.score.domain.model.PlaybackState(),
    val audioOutput: AudioOutput = AudioOutput.PHONE,
    val theme: ReceiverTheme = ReceiverTheme.DARK,
    val castConnected: Boolean = false,
)

class PlayerViewModel(
    private val repository: ScoreRepository,
    private val preferences: UserPreferences,
    private val cast: CastSessionManager,
) : ViewModel() {
    private val playback = PlaybackController()
    private val score = MutableStateFlow<Score?>(null)
    private val settings = preferences.settings.stateIn(viewModelScope, SharingStarted.Eagerly, com.abccast.score.data.prefs.SettingsState())
    var preview: ScorePreviewWebView? = null

    val state: StateFlow<PlayerUiState> = combine(score, playback.state, settings, cast.connected) { current, play, prefs, connected ->
        PlayerUiState(current, play, prefs.audioOutput, prefs.theme, connected)
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), PlayerUiState())

    init {
        cast.bus.onMessage = { json -> handleReceiver(json) }
        viewModelScope.launch {
            preferences.settings.collect { prefs ->
                playback.setTempo(prefs.tempoPercent, TempoMapper.bpm(score.value?.bpm ?: 100, prefs.tempoPercent))
                playback.setLoop(prefs.loop)
            }
        }
    }

    fun attachPreview(view: ScorePreviewWebView) {
        preview = view
        view.onEvent = { handlePreview(it) }
        score.value?.let { loadIntoEngines(it) }
    }

    fun open(scoreId: String) {
        viewModelScope.launch {
            val found = repository.find(scoreId) ?: return@launch
            score.value = found
            val prefs = settings.value
            val clarinet = found.clarinetDefault
            val sounding = ClarinetTransposer.soundingKeyForDisplay(found.soundingKey, found.alreadyWrittenForClarinet)
            val written = ClarinetTransposer.writtenKey(found.soundingKey, clarinet, found.alreadyWrittenForClarinet)
            playback.setLoaded(
                durationSec = 1.0,
                bpm = TempoMapper.bpm(found.bpm, prefs.tempoPercent),
                lyricLang = found.defaultLyricLang,
                lyricLangs = found.lyricLangs,
                clarinet = clarinet,
                soundingKey = sounding,
                writtenKey = written,
                tempoPercent = prefs.tempoPercent,
                loop = prefs.loop,
                transpose = 0,
            )
            loadIntoEngines(found)
        }
    }

    private fun loadIntoEngines(found: Score) {
        val play = playback.state.value
        val theme = if (settings.value.theme == ReceiverTheme.PAPER) "paper" else "dark"
        val opts = JSONObject()
            .put("lyricLang", play.lyricLang)
            .put("clarinet", play.clarinet)
            .put("alreadyWritten", found.alreadyWrittenForClarinet)
            .put("transpose", play.transpose)
            .put("tempoPercent", play.tempoPercent)
            .put("loop", play.loop)
            .put("theme", theme)
            .put("midiUrl", found.midiFile)
        preview?.loadScore(found.abc, opts)
        preview?.setTheme(theme)
        if (cast.connected.value) {
            cast.send(
                CastCommands.LOAD_SCORE,
                JSONObject()
                    .put("title", found.title)
                    .put("abc", found.abc)
                    .put("lyricLang", play.lyricLang)
                    .put("clarinet", play.clarinet)
                    .put("alreadyWritten", found.alreadyWrittenForClarinet)
                    .put("transpose", play.transpose)
                    .put("tempoPercent", play.tempoPercent)
                    .put("loop", play.loop)
                    .put("theme", theme)
                    .put("midiUrl", found.midiFile),
            )
        }
    }

    fun playPause() {
        val playing = playback.state.value.status == PlaybackStatus.PLAYING ||
            playback.state.value.status == PlaybackStatus.COUNT_IN
        if (playing) pause() else play()
    }

    fun play() {
        playback.setStatus(PlaybackStatus.COUNT_IN)
        if (cast.connected.value && settings.value.audioOutput == AudioOutput.TV) {
            preview?.pause()
            cast.send(CastCommands.PLAY)
        } else {
            preview?.play()
        }
    }

    fun pause() {
        playback.setStatus(PlaybackStatus.PAUSED)
        preview?.pause()
        if (cast.connected.value) cast.send(CastCommands.PAUSE)
    }

    fun stop() {
        playback.setStatus(PlaybackStatus.STOPPED)
        playback.setPosition(0.0)
        preview?.stopPlayback()
        if (cast.connected.value) cast.send(CastCommands.STOP)
    }

    fun seekFraction(fraction: Float) {
        val duration = playback.state.value.durationSec
        val position = fraction * duration
        playback.setPosition(position)
        preview?.seekFraction(fraction.toDouble())
        if (cast.connected.value) {
            cast.send(CastCommands.SEEK, JSONObject().put("fraction", fraction.toDouble()).put("position", position))
        }
    }

    fun nudge(bars: Int) {
        val current = playback.state.value
        val next = BarNavigator.nudge(current.positionSec, current.durationSec, bars, current.bpm)
        playback.setPosition(next)
        preview?.nudgeBars(bars)
        if (cast.connected.value) cast.send(CastCommands.NUDGE_BAR, JSONObject().put("bars", bars))
    }

    fun setLoop(loop: Boolean) {
        viewModelScope.launch { preferences.setLoop(loop) }
        playback.setLoop(loop)
        preview?.setLoop(loop)
        if (cast.connected.value) cast.send(CastCommands.SET_LOOP, JSONObject().put("loop", loop))
    }

    fun setTempoPercent(percent: Int) {
        val clamped = TempoMapper.clampPercent(percent)
        val bpm = TempoMapper.bpm(score.value?.bpm ?: 100, clamped)
        playback.setTempo(clamped, bpm)
        viewModelScope.launch { preferences.setTempoPercent(clamped) }
        preview?.setTempo(clamped)
        if (cast.connected.value) cast.send(CastCommands.SET_TEMPO, JSONObject().put("tempoPercent", clamped))
    }

    fun setLyricLang(lang: String) {
        playback.setLyricLang(lang)
        preview?.setLyricLang(lang)
        if (cast.connected.value) cast.send(CastCommands.SET_LYRIC_LANG, JSONObject().put("lyricLang", lang))
    }

    fun setTranspose(semitones: Int) {
        val clamped = semitones.coerceIn(-6, 6)
        playback.setTranspose(clamped)
        preview?.setTranspose(clamped)
        if (cast.connected.value) cast.send(CastCommands.SET_TRANSPOSE, JSONObject().put("transpose", clamped))
    }

    fun setFullscreen(on: Boolean) {
        preview?.setFullscreen(on)
    }

    fun setClarinet(enabled: Boolean) {
        val current = score.value ?: return
        val sounding = ClarinetTransposer.soundingKeyForDisplay(current.soundingKey, current.alreadyWrittenForClarinet)
        val written = ClarinetTransposer.writtenKey(current.soundingKey, enabled, current.alreadyWrittenForClarinet)
        playback.setClarinet(enabled, sounding, written)
        preview?.setClarinet(enabled)
        if (cast.connected.value) cast.send(CastCommands.SET_CLARINET, JSONObject().put("clarinet", enabled))
    }

    fun setAudioOutput(output: AudioOutput) {
        viewModelScope.launch { preferences.setAudioOutput(output) }
        if (output == AudioOutput.TV) preview?.pause()
    }

    fun setTheme(theme: ReceiverTheme) {
        viewModelScope.launch { preferences.setTheme(theme) }
        val value = if (theme == ReceiverTheme.PAPER) "paper" else "dark"
        preview?.setTheme(value)
        if (cast.connected.value) cast.send(CastCommands.SET_THEME, JSONObject().put("theme", value))
    }

    fun leave() {
        stop()
        preview?.stopPlayback()
    }

    override fun onCleared() {
        leave()
        super.onCleared()
    }

    fun reset() {
        stop()
        preview?.reset()
        if (cast.connected.value) cast.send(CastCommands.RESET)
    }

    private fun handlePreview(event: JSONObject) {
        when (event.optString("type")) {
            "READY" -> {
                preview?.markReady()
                score.value?.let { loadIntoEngines(it) }
            }
            "LOADED" -> {
                playback.setPosition(0.0, event.optDouble("duration", 1.0))
                val langs = event.optJSONArray("lyricLangs")
                if (langs != null && langs.length() > 0) {
                    playback.setLyricLang(event.optString("lyricLang", playback.state.value.lyricLang))
                }
            }
            "POSITION_UPDATE" -> playback.setPosition(event.optDouble("position"), event.optDouble("duration", playback.state.value.durationSec))
            "PLAYBACK_STATE" -> {
                val status = when (event.optString("state")) {
                    "PLAYING" -> PlaybackStatus.PLAYING
                    "PAUSED" -> PlaybackStatus.PAUSED
                    else -> PlaybackStatus.STOPPED
                }
                playback.setStatus(status)
                playback.setPosition(event.optDouble("position"))
            }
        }
    }

    private fun handleReceiver(event: JSONObject) {
        if (settings.value.audioOutput != AudioOutput.TV) return
        handlePreview(event)
    }

    companion object {
        fun factory(
            repository: ScoreRepository,
            preferences: UserPreferences,
            cast: CastSessionManager,
        ) = object : ViewModelProvider.Factory {
            @Suppress("UNCHECKED_CAST")
            override fun <T : ViewModel> create(modelClass: Class<T>): T =
                PlayerViewModel(repository, preferences, cast) as T
        }
    }
}
