package com.abccast.score.ui.player

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import com.abccast.score.R
import com.abccast.score.domain.model.PlaybackStatus

@Composable
fun TransportBar(
    status: PlaybackStatus,
    loop: Boolean,
    onPlayPause: () -> Unit,
    onStop: () -> Unit,
    onLoop: (Boolean) -> Unit,
    onBarBack: () -> Unit,
    onBarForward: () -> Unit,
) {
    val playing = status == PlaybackStatus.PLAYING || status == PlaybackStatus.COUNT_IN
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Button(onClick = onBarBack) { Text(stringResource(R.string.bar_back)) }
        Button(onClick = onPlayPause) {
            Text(stringResource(if (playing) R.string.pause else R.string.play))
        }
        Button(onClick = onStop) { Text(stringResource(R.string.stop)) }
        Button(onClick = onBarForward) { Text(stringResource(R.string.bar_forward)) }
    }
    FilterChip(
        selected = loop,
        onClick = { onLoop(!loop) },
        label = { Text(stringResource(R.string.loop)) },
    )
}
