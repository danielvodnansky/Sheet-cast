package com.abccast.score.ui.library

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.abccast.score.R
import com.abccast.score.domain.model.Score

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LibraryScreen(
    viewModel: LibraryViewModel,
    onOpen: (Score) -> Unit,
    onImport: () -> Unit,
    onSettings: () -> Unit,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var renameTarget by remember { mutableStateOf<Score?>(null) }
    var deleteTarget by remember { mutableStateOf<Score?>(null) }
    var arrangementsOnly by rememberSaveable { mutableStateOf(false) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.app_name)) },
                actions = {
                    IconButton(onClick = onSettings) {
                        Icon(Icons.Default.Settings, contentDescription = stringResource(R.string.settings))
                    }
                },
            )
        },
        floatingActionButton = {
            FloatingActionButton(onClick = onImport) {
                Icon(Icons.Default.Add, contentDescription = stringResource(R.string.import_score))
            }
        },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState()),
        ) {
            Text(
                stringResource(R.string.library_hint),
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                style = MaterialTheme.typography.bodyMedium,
            )
            SectionTitle(stringResource(R.string.sample))
            ScoreListItem(state.sample, onOpen = { onOpen(state.sample) })

            SectionTitle(stringResource(R.string.vanoce))
            FilterChip(
                selected = arrangementsOnly,
                onClick = { arrangementsOnly = !arrangementsOnly },
                label = { Text(stringResource(R.string.arrangements_only, state.vanoce.count { it.midiArrangement })) },
                modifier = Modifier.padding(horizontal = 16.dp),
            )
            state.vanoce.filter { !arrangementsOnly || it.midiArrangement }.forEach { score ->
                ScoreListItem(score, onOpen = { onOpen(score) })
            }

            SectionTitle(stringResource(R.string.saved_songs))
            if (state.saved.isEmpty()) {
                Text(
                    stringResource(R.string.empty_saved),
                    modifier = Modifier.padding(16.dp),
                    style = MaterialTheme.typography.bodyMedium,
                )
            } else {
                state.saved.forEach { score ->
                    ScoreListItem(
                        score = score,
                        onOpen = { onOpen(score) },
                        onRename = { renameTarget = score },
                        onDelete = { deleteTarget = score },
                    )
                }
            }
        }
    }

    renameTarget?.let { score ->
        RenameDialog(
            initial = score.title,
            onConfirm = {
                viewModel.rename(score.id, it)
                renameTarget = null
            },
            onDismiss = { renameTarget = null },
        )
    }
    deleteTarget?.let { score ->
        DeleteDialog(
            title = score.title,
            onConfirm = {
                viewModel.delete(score.id)
                deleteTarget = null
            },
            onDismiss = { deleteTarget = null },
        )
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(
        text = text,
        style = MaterialTheme.typography.titleSmall,
        modifier = Modifier.padding(start = 16.dp, top = 16.dp, bottom = 4.dp),
    )
}
