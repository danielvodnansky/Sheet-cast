package com.abccast.score.ui.player

import android.app.Activity
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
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
            viewModel.leave()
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
                        IconButton(onClick = {
                            viewModel.leave()
                            onBack()
                        }) {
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
                    if (!fullscreen) {
                        TempoControls(state.playback.tempoPercent, state.playback.bpm, viewModel::setTempoPercent)
                        TransposeControls(state.playback.transpose, viewModel::setTranspose)
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                        ) {
                            Text(stringResource(R.string.clarinet))
                            Switch(checked = state.playback.clarinet, onCheckedChange = viewModel::setClarinet)
                            state.score?.lyricLangs.orEmpty().forEach { lang ->
                                FilterChip(
                                    selected = state.playback.lyricLang == lang,
                                    onClick = { viewModel.setLyricLang(lang) },
                                    label = { Text(lang.uppercase()) },
                                )
                            }
                        }
                    }
                }
            }
        },
    ) { padding ->
        AndroidView(
            factory = { preview },
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
        )
    }
}
