package com.abccast.score.ui.importscore

import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.abccast.score.data.importscore.AbcImporter
import com.abccast.score.data.importscore.AbcTextParser
import com.abccast.score.data.repository.ScoreRepository
import com.abccast.score.domain.model.Score
import com.abccast.score.domain.model.ScoreSource
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

data class ImportUiState(
    val pasted: String = "",
    val error: String? = null,
    val savedId: String? = null,
)

class ImportViewModel(
    private val repository: ScoreRepository,
    private val importer: AbcImporter,
) : ViewModel() {
    private val _state = MutableStateFlow(ImportUiState())
    val state: StateFlow<ImportUiState> = _state

    fun onPasteChange(value: String) {
        _state.value = _state.value.copy(pasted = value, error = null)
    }

    fun importUri(uri: Uri) {
        viewModelScope.launch {
            runCatching {
                val text = importer.readUri(uri)
                save(text, ScoreSource.IMPORTED)
            }.onFailure {
                _state.value = _state.value.copy(error = it.message)
            }
        }
    }

    fun savePaste() {
        viewModelScope.launch {
            runCatching { save(_state.value.pasted, ScoreSource.PASTED) }
                .onFailure { _state.value = _state.value.copy(error = it.message) }
        }
    }

    private suspend fun save(text: String, source: ScoreSource) {
        val parsed = AbcTextParser.parse(text)
        val score = Score(
            id = importer.newId(),
            title = parsed.title,
            abc = parsed.abc,
            source = source,
            listId = null,
            defaultLyricLang = parsed.defaultLyricLang,
            lyricLangs = parsed.lyricLangs,
            clarinetDefault = parsed.clarinetWritten,
            alreadyWrittenForClarinet = parsed.clarinetWritten,
            soundingKey = parsed.soundingKey,
            bpm = parsed.bpm,
        )
        repository.saveImported(score)
        _state.value = _state.value.copy(savedId = score.id, error = null)
    }

    companion object {
        fun factory(repository: ScoreRepository, importer: AbcImporter) = object : ViewModelProvider.Factory {
            @Suppress("UNCHECKED_CAST")
            override fun <T : ViewModel> create(modelClass: Class<T>): T =
                ImportViewModel(repository, importer) as T
        }
    }
}
