package com.abccast.score

import com.abccast.score.domain.playback.TempoMapper
import org.junit.Assert.assertEquals
import org.junit.Test

class TempoMapperTest {
    @Test
    fun clampsToRange() {
        assertEquals(50, TempoMapper.clampPercent(10))
        assertEquals(150, TempoMapper.clampPercent(200))
        assertEquals(100, TempoMapper.clampPercent(100))
    }

    @Test
    fun mapsBpm() {
        assertEquals(40, TempoMapper.bpm(80, 50))
        assertEquals(120, TempoMapper.bpm(80, 150))
    }
}
