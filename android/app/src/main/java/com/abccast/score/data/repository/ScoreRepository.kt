package com.abccast.score.data.repository

import com.abccast.score.data.db.Converters
import com.abccast.score.data.db.ScoreDao
import com.abccast.score.data.db.ScoreEntity
import com.abccast.score.data.library.BundledLibrary
import com.abccast.score.domain.model.Score
import com.abccast.score.domain.model.ScoreSource
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class ScoreRepository(
    private val dao: ScoreDao,
    private val library: BundledLibrary,
) {
    fun observeSaved(): Flow<List<Score>> = dao.observeAll().map { list -> list.map { it.toScore() } }

    fun sample(): Score = library.sampleScore()

    fun vanoce(): List<Score> = library.vanoceScores()

    suspend fun getSaved(id: String): Score? = dao.getById(id)?.toScore()

    suspend fun find(id: String): Score? {
        if (id == sample().id) return sample()
        vanoce().firstOrNull { it.id == id }?.let { return it }
        return getSaved(id)
    }

    suspend fun saveImported(score: Score) {
        dao.upsert(score.toEntity())
    }

    suspend fun rename(id: String, title: String) {
        dao.rename(id, title.trim())
    }

    suspend fun delete(id: String) {
        dao.delete(id)
    }

    private fun ScoreEntity.toScore() = Score(
        id = id,
        title = title,
        abc = abc,
        source = runCatching { ScoreSource.valueOf(source) }.getOrDefault(ScoreSource.IMPORTED),
        listId = null,
        defaultLyricLang = defaultLyricLang,
        lyricLangs = Converters.langsFromDb(lyricLangs),
        clarinetDefault = clarinetDefault,
        alreadyWrittenForClarinet = abc.contains("%%clarinet written"),
    )

    private fun Score.toEntity() = ScoreEntity(
        id = id,
        title = title,
        abc = abc,
        source = source.name,
        defaultLyricLang = defaultLyricLang,
        lyricLangs = Converters.langsToDb(lyricLangs),
        clarinetDefault = clarinetDefault,
        createdAt = System.currentTimeMillis(),
    )
}
