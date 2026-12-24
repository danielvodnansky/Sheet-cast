package com.abccast.score.domain.playback

object BarNavigator {
    fun barDurationSec(bpm: Int, beatsPerBar: Int = 4): Double {
        val safeBpm = bpm.coerceAtLeast(1)
        return (60.0 / safeBpm) * beatsPerBar.coerceAtLeast(1)
    }

    fun nudge(positionSec: Double, durationSec: Double, bars: Int, bpm: Int, beatsPerBar: Int = 4): Double {
        val next = positionSec + bars * barDurationSec(bpm, beatsPerBar)
        return next.coerceIn(0.0, durationSec.coerceAtLeast(0.0))
    }
}
