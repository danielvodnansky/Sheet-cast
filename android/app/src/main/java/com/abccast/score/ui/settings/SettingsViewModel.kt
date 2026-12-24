package com.abccast.score.ui.settings

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.abccast.score.data.prefs.SettingsState
import com.abccast.score.data.prefs.UserPreferences
import com.abccast.score.domain.model.AudioOutput
import com.abccast.score.domain.model.ReceiverTheme
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class SettingsViewModel(private val preferences: UserPreferences) : ViewModel() {
    val state: StateFlow<SettingsState> = preferences.settings.stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5_000),
        SettingsState(),
    )

    fun setAudioOutput(output: AudioOutput) {
        viewModelScope.launch { preferences.setAudioOutput(output) }
    }

    fun setTheme(theme: ReceiverTheme) {
        viewModelScope.launch { preferences.setTheme(theme) }
    }

    companion object {
        fun factory(preferences: UserPreferences) = object : ViewModelProvider.Factory {
            @Suppress("UNCHECKED_CAST")
            override fun <T : ViewModel> create(modelClass: Class<T>): T = SettingsViewModel(preferences) as T
        }
    }
}
