package com.abccast.score.ui.player

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material3.Button
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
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
    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Button(onClick = onBarBack) { Text(stringResource(R.string.bar_back)) }
            FilledIconButton(onClick = onPlayPause, modifier = Modifier.size(72.dp)) {
                Icon(
                    imageVector = if (playing) Icons.Default.Pause else Icons.Default.PlayArrow,
                    contentDescription = stringResource(if (playing) R.string.pause else R.string.play),
                    modifier = Modifier.size(40.dp),
                )
            }
            IconButton(onClick = onStop, modifier = Modifier.size(56.dp)) {
                Icon(Icons.Default.Stop, contentDescription = stringResource(R.string.stop), modifier = Modifier.size(32.dp))
            }
            Button(onClick = onBarForward) { Text(stringResource(R.string.bar_forward)) }
        }
        FilterChip(
            selected = loop,
            onClick = { onLoop(!loop) },
            label = { Text(stringResource(R.string.loop)) },
            modifier = Modifier.height(40.dp),
        )
    }
}
