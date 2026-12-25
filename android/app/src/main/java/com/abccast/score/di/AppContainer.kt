package com.abccast.score.di

import android.content.Context
import androidx.room.Room
import com.abccast.score.cast.CastSessionManager
import com.abccast.score.data.db.AppDatabase
import com.abccast.score.data.library.BundledLibrary
import com.abccast.score.data.prefs.UserPreferences
import com.abccast.score.data.repository.ScoreRepository

class AppContainer(context: Context) {
    private val appContext = context.applicationContext

    val database: AppDatabase = Room.databaseBuilder(
        appContext,
        AppDatabase::class.java,
        "abc-cast-score.db",
    ).build()

    val preferences = UserPreferences(appContext)
    val bundledLibrary = BundledLibrary(appContext)
    val scoreRepository = ScoreRepository(database.scoreDao(), bundledLibrary)
    val castSessionManager = CastSessionManager(appContext)
}
