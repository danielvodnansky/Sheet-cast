package com.abccast.score.data.db

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "scores")
data class ScoreEntity(
    @PrimaryKey val id: String,
    val title: String,
    val abc: String,
    val source: String,
    val defaultLyricLang: String,
    val lyricLangs: String,
    val clarinetDefault: Boolean,
    val createdAt: Long,
)
