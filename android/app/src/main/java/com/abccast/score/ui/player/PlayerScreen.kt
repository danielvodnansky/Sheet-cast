package com.abccast.score.ui.player

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.abccast.score.R
import com.abccast.score.domain.model.AudioOutput
import com.abccast.score.webview.ScorePreviewWebView

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlayerScreen(
    scoreId: String,
    viewModel: PlayerViewModel,
    onBack: () -> Unit,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val preview = remember { ScorePreviewWebView(context) }

    LaunchedEffect(scoreId) {
        viewModel.attachPreview(preview)
        viewModel.open(scoreId)
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(state.score?.title ?: stringResource(R.string.app_name)) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null)
                    }
                },
                actions = { CastButton() },
            )
        },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(12.dp)
                .verticalScroll(rememberScrollState()),
        ) {
            AndroidView(
                factory = { preview },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(280.dp),
            )
            Text(
                "${stringResource(R.string.sounding_key)}: ${state.playback.soundingKey}   " +
                    "${stringResource(R.string.written_key)}: ${state.playback.writtenKey}",
            )
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                Text(stringResource(R.string.clarinet))
                Switch(checked = state.playback.clarinet, onCheckedChange = viewModel::setClarinet)
            }
            if (state.playback.lyricLangs.size > 1 || (state.score?.lyricLangs?.size ?: 0) > 1) {
                Text(stringResource(R.string.lyrics))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    (state.score?.lyricLangs ?: state.playback.lyricLangs).forEach { lang ->
                        FilterChip(
                            selected = state.playback.lyricLang == lang,
                            onClick = { viewModel.setLyricLang(lang) },
                            label = { Text(lang.uppercase()) },
                        )
                    }
                }
            }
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
            TransportBar(
                status = state.playback.status,
                loop = state.playback.loop,
                onPlayPause = viewModel::playPause,
                onStop = viewModel::stop,
                onLoop = viewModel::setLoop,
                onBarBack = { viewModel.nudge(-1) },
                onBarForward = { viewModel.nudge(1) },
            )
            SeekBar(state.playback.positionSec, state.playback.durationSec, viewModel::seekFraction)
            TempoControls(state.playback.tempoPercent, state.playback.bpm, viewModel::setTempoPercent)
        }
    }
}
