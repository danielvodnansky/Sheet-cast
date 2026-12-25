package com.abccast.score.domain.playback

object TempoMapper {
    fun clampPercent(percent: Int): Int = percent.coerceIn(50, 150)

    fun bpm(baseBpm: Int, percent: Int): Int =
        ((baseBpm.coerceAtLeast(1) * clampPercent(percent)) / 100.0).toInt().coerceAtLeast(1)

    fun percentFromBpm(baseBpm: Int, bpm: Int): Int {
        if (baseBpm <= 0) return 100
        return clampPercent(((bpm * 100.0) / baseBpm).toInt())
    }
}
