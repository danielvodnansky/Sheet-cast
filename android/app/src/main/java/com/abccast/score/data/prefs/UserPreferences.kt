package com.abccast.score.data.prefs

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.abccast.score.domain.model.AudioOutput
import com.abccast.score.domain.model.ReceiverTheme
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore("abc_cast_settings")

data class SettingsState(
    val audioOutput: AudioOutput = AudioOutput.PHONE,
    val theme: ReceiverTheme = ReceiverTheme.DARK,
    val tempoPercent: Int = 100,
    val loop: Boolean = false,
)

class UserPreferences(private val context: Context) {
    private val audioKey = stringPreferencesKey("audio_output")
    private val themeKey = stringPreferencesKey("theme")
    private val tempoKey = intPreferencesKey("tempo_percent")
    private val loopKey = booleanPreferencesKey("loop")

    val settings: Flow<SettingsState> = context.dataStore.data.map { prefs ->
        SettingsState(
            audioOutput = if (prefs[audioKey] == "TV") AudioOutput.TV else AudioOutput.PHONE,
            theme = if (prefs[themeKey] == "PAPER") ReceiverTheme.PAPER else ReceiverTheme.DARK,
            tempoPercent = prefs[tempoKey] ?: 100,
            loop = prefs[loopKey] ?: false,
        )
    }

    suspend fun setAudioOutput(output: AudioOutput) {
        context.dataStore.edit { it[audioKey] = output.name }
    }

    suspend fun setTheme(theme: ReceiverTheme) {
        context.dataStore.edit { it[themeKey] = theme.name }
    }

    suspend fun setTempoPercent(percent: Int) {
        context.dataStore.edit { it[tempoKey] = percent.coerceIn(50, 150) }
    }

    suspend fun setLoop(loop: Boolean) {
        context.dataStore.edit { it[loopKey] = loop }
    }
}
