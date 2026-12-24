package com.abccast.score.ui.player

import android.app.Activity
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Fullscreen
import androidx.compose.material.icons.filled.FullscreenExit
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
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
    var fullscreen by remember { mutableStateOf(false) }
    val view = LocalView.current

    LaunchedEffect(scoreId) {
        viewModel.attachPreview(preview)
        viewModel.open(scoreId)
    }

    LaunchedEffect(fullscreen) {
        viewModel.setFullscreen(fullscreen)
        val window = (context as? Activity)?.window ?: return@LaunchedEffect
        val controller = WindowInsetsControllerCompat(window, view)
        WindowCompat.setDecorFitsSystemWindows(window, !fullscreen)
        if (fullscreen) {
            controller.hide(WindowInsetsCompat.Type.systemBars())
            controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        } else {
            controller.show(WindowInsetsCompat.Type.systemBars())
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            val window = (context as? Activity)?.window ?: return@onDispose
            WindowCompat.setDecorFitsSystemWindows(window, true)
            WindowInsetsControllerCompat(window, view).show(WindowInsetsCompat.Type.systemBars())
        }
    }

    Scaffold(
        topBar = {
            if (!fullscreen) {
                TopAppBar(
                    title = { Text(state.score?.title ?: stringResource(R.string.app_name)) },
                    navigationIcon = {
                        IconButton(onClick = onBack) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null)
                        }
                    },
                    actions = {
                        IconButton(onClick = { fullscreen = true }) {
                            Icon(Icons.Default.Fullscreen, contentDescription = stringResource(R.string.fullscreen))
                        }
                        CastButton()
                    },
                )
            }
        },
        bottomBar = {
            Surface(tonalElevation = 4.dp) {
                Column(Modifier.padding(horizontal = 12.dp, vertical = 8.dp)) {
                    if (fullscreen) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            IconButton(onClick = { fullscreen = false }) {
                                Icon(Icons.Default.FullscreenExit, contentDescription = stringResource(R.string.exit_fullscreen))
                            }
                            Text(state.score?.title.orEmpty(), modifier = Modifier.align(Alignment.CenterVertically))
                        }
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
                    if (!fullscreen) {
                        SeekBar(state.playback.positionSec, state.playback.durationSec, viewModel::seekFraction)
                    }
                    TempoControls(state.playback.tempoPercent, state.playback.bpm, viewModel::setTempoPercent)
                    TransposeControls(state.playback.transpose, viewModel::setTranspose)
                }
            }
        },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
        ) {
            AndroidView(
                factory = { preview },
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
            )
            if (!fullscreen) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(max = 168.dp)
                        .verticalScroll(rememberScrollState())
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        "${stringResource(R.string.sounding_key)}: ${state.playback.soundingKey}   " +
                            "${stringResource(R.string.written_key)}: ${state.playback.writtenKey}",
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(stringResource(R.string.clarinet))
                        Switch(checked = state.playback.clarinet, onCheckedChange = viewModel::setClarinet)
                    }
                    if ((state.score?.lyricLangs?.size ?: 0) > 1) {
                        Text(stringResource(R.string.lyrics))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            state.score?.lyricLangs.orEmpty().forEach { lang ->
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
                }
            }
        }
    }
}
