package com.abccast.score.ui.player

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.abccast.score.R

@Composable
fun TempoControls(percent: Int, bpm: Int, onPercent: (Int) -> Unit) {
    Row(
        Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text("${stringResource(R.string.tempo)} $percent%", modifier = Modifier.width(108.dp))
        Slider(
            value = percent.toFloat(),
            onValueChange = { onPercent(it.toInt()) },
            valueRange = 50f..150f,
            modifier = Modifier.weight(1f),
        )
        Text("$bpm")
    }
}
