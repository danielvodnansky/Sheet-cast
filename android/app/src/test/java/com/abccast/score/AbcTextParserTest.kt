package com.abccast.score

import com.abccast.score.data.importscore.AbcTextParser
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AbcTextParserTest {
    @Test
    fun readsTitleLangsAndKey() {
        val abc = """
            X:1
            T:Tichá noc
            M:3/4
            Q:1/4=80
            K:D
            %%clarinet written
            %%lyric-lang cs
            %%lyric-lang en
            CDEF
            w: Ti- chá noc
        """.trimIndent()
        val parsed = AbcTextParser.parse(abc)
        assertEquals("Tichá noc", parsed.title)
        assertEquals("D", parsed.soundingKey)
        assertEquals(80, parsed.bpm)
        assertTrue(parsed.clarinetWritten)
        assertEquals(listOf("cs", "en"), parsed.lyricLangs)
    }
}
