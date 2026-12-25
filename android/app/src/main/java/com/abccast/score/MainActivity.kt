package com.abccast.score

import android.os.Bundle
import androidx.activity.compose.setContent
import androidx.appcompat.app.AppCompatActivity
import com.abccast.score.ui.navigation.AppNav
import com.abccast.score.ui.theme.AbcCastTheme

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val app = application as AbcCastApp
        app.container.castSessionManager.start()
        setContent {
            AbcCastTheme {
                AppNav(app.container)
            }
        }
    }

    override fun onDestroy() {
        (application as AbcCastApp).container.castSessionManager.stop()
        super.onDestroy()
    }
}
