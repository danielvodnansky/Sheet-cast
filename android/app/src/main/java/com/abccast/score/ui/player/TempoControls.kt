package com.abccast.score.ui.player

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import com.abccast.score.R

@Composable
fun TempoControls(percent: Int, bpm: Int, onPercent: (Int) -> Unit) {
    Column(Modifier.fillMaxWidth()) {
        Text("${stringResource(R.string.tempo)} $percent% · $bpm BPM")
        Slider(
            value = percent.toFloat(),
            onValueChange = { onPercent(it.toInt()) },
            valueRange = 50f..150f,
        )
    }
}
