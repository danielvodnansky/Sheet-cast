package com.abccast.score

import com.abccast.score.domain.transpose.ClarinetTransposer
import org.junit.Assert.assertEquals
import org.junit.Test

class ClarinetTransposerTest {
    @Test
    fun concertCWritesAsD() {
        assertEquals("D", ClarinetTransposer.writtenKey("C", clarinetEnabled = true, alreadyWritten = false))
    }

    @Test
    fun sampleAlreadyWrittenKeepsDWhenToggleOn() {
        assertEquals(0, ClarinetTransposer.visualTranspose(clarinetEnabled = true, alreadyWritten = true))
        assertEquals(-2, ClarinetTransposer.midiTranspose(alreadyWritten = true))
    }

    @Test
    fun soundingKeyOfWrittenSampleIsC() {
        assertEquals("C", ClarinetTransposer.soundingKeyForDisplay("D", alreadyWritten = true))
    }
}
