package com.abccast.score.ui.library

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.abccast.score.data.repository.ScoreRepository
import com.abccast.score.domain.model.Score
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class LibraryUiState(
    val sample: Score,
    val vanoce: List<Score>,
    val saved: List<Score> = emptyList(),
)

class LibraryViewModel(private val repository: ScoreRepository) : ViewModel() {
    val state: StateFlow<LibraryUiState> = repository.observeSaved()
        .map { saved ->
            LibraryUiState(
                sample = repository.sample(),
                vanoce = repository.vanoce(),
                saved = saved,
            )
        }
        .stateIn(
            viewModelScope,
            SharingStarted.WhileSubscribed(5_000),
            LibraryUiState(repository.sample(), repository.vanoce()),
        )

    fun rename(id: String, title: String) {
        viewModelScope.launch { repository.rename(id, title) }
    }

    fun delete(id: String) {
        viewModelScope.launch { repository.delete(id) }
    }

    companion object {
        fun factory(repository: ScoreRepository) = object : ViewModelProvider.Factory {
            @Suppress("UNCHECKED_CAST")
            override fun <T : ViewModel> create(modelClass: Class<T>): T = LibraryViewModel(repository) as T
        }
    }
}
