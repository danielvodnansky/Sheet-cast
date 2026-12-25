package com.abccast.score.ui.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.abccast.score.R
import com.abccast.score.domain.model.AudioOutput
import com.abccast.score.domain.model.ReceiverTheme

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(viewModel: SettingsViewModel, onBack: () -> Unit) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.settings)) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null)
                    }
                },
            )
        },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(stringResource(R.string.audio_output))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = state.audioOutput == AudioOutput.PHONE,
                    onClick = { viewModel.setAudioOutput(AudioOutput.PHONE) },
                    label = { Text(stringResource(R.string.audio_phone)) },
                )
                FilterChip(
                    selected = state.audioOutput == AudioOutput.TV,
                    onClick = { viewModel.setAudioOutput(AudioOutput.TV) },
                    label = { Text(stringResource(R.string.audio_tv)) },
                )
            }
            Text(stringResource(R.string.tv_theme))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = state.theme == ReceiverTheme.DARK,
                    onClick = { viewModel.setTheme(ReceiverTheme.DARK) },
                    label = { Text(stringResource(R.string.theme_dark)) },
                )
                FilterChip(
                    selected = state.theme == ReceiverTheme.PAPER,
                    onClick = { viewModel.setTheme(ReceiverTheme.PAPER) },
                    label = { Text(stringResource(R.string.theme_paper)) },
                )
            }
        }
    }
}
