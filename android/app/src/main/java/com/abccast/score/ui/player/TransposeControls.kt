package com.abccast.score.ui.player

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.abccast.score.R

@Composable
fun TransposeControls(semitones: Int, onChange: (Int) -> Unit) {
    Row(
        Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            "${stringResource(R.string.transpose)} ${if (semitones > 0) "+" else ""}$semitones",
            modifier = Modifier.weight(1f),
        )
        OutlinedButton(onClick = { onChange((semitones - 1).coerceAtLeast(-6)) }) { Text("−") }
        OutlinedButton(onClick = { onChange(0) }) { Text("0") }
        OutlinedButton(onClick = { onChange((semitones + 1).coerceAtMost(6)) }) { Text("+") }
    }
}
