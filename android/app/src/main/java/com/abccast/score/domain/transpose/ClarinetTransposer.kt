package com.abccast.score.domain.transpose

object ClarinetTransposer {
    private val chromatic = listOf("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")
    private val flats = mapOf(
        "Db" to "C#", "Eb" to "D#", "Gb" to "F#", "Ab" to "G#", "Bb" to "A#",
        "Cb" to "B", "Fb" to "E",
    )

    fun writtenKey(soundingKey: String, clarinetEnabled: Boolean, alreadyWritten: Boolean): String {
        val sounding = soundingKeyForDisplay(soundingKey, alreadyWritten)
        return if (clarinetEnabled) transpose(sounding, 2) else sounding
    }

    fun soundingKeyForDisplay(key: String, alreadyWritten: Boolean): String {
        val normalized = normalize(key)
        return if (alreadyWritten) transpose(normalized, -2) else normalized
    }

    fun visualTranspose(clarinetEnabled: Boolean, alreadyWritten: Boolean): Int {
        return when {
            clarinetEnabled && alreadyWritten -> 0
            clarinetEnabled && !alreadyWritten -> 2
            !clarinetEnabled && alreadyWritten -> -2
            else -> 0
        }
    }

    fun midiTranspose(alreadyWritten: Boolean): Int = if (alreadyWritten) -2 else 0

    fun transpose(key: String, semitones: Int): String {
        val parsed = parse(key)
        val idx = chromatic.indexOf(parsed.root).let { if (it < 0) 0 else it }
        val next = chromatic[(idx + semitones).mod(12)]
        return next + parsed.suffix
    }

    fun normalize(key: String): String {
        val parsed = parse(key)
        return parsed.root + parsed.suffix
    }

    private data class Parsed(val root: String, val suffix: String)

    private fun parse(key: String): Parsed {
        val trimmed = key.trim().ifBlank { "C" }
        val match = Regex("^([A-Ga-g])([#b]?)(.*)").find(trimmed) ?: return Parsed("C", "")
        val letter = match.groupValues[1].uppercase()
        val acc = match.groupValues[2]
        val suffix = match.groupValues[3]
        val token = letter + acc
        val root = flats[token] ?: if (acc == "#") token else letter
        return Parsed(root, suffix)
    }
}
