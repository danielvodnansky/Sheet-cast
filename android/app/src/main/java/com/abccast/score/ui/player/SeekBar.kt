package com.abccast.score.ui.player

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

@Composable
fun SeekBar(position: Double, duration: Double, onSeek: (Float) -> Unit) {
    val fraction = if (duration <= 0.0) 0f else (position / duration).toFloat().coerceIn(0f, 1f)
    Column(Modifier.fillMaxWidth()) {
        Slider(value = fraction, onValueChange = onSeek)
        Text("${formatTime(position)} / ${formatTime(duration)}")
    }
}

private fun formatTime(seconds: Double): String {
    val total = seconds.toInt().coerceAtLeast(0)
    val m = total / 60
    val s = total % 60
    return "%d:%02d".format(m, s)
}
