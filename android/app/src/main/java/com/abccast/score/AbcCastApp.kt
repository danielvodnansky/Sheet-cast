package com.abccast.score

import android.app.Application
import com.abccast.score.di.AppContainer

class AbcCastApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
