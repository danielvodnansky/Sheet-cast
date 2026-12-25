package com.abccast.score.webview

import android.annotation.SuppressLint
import android.content.Context
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.view.ViewGroup
import android.webkit.WebView
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject

@SuppressLint("SetJavaScriptEnabled")
class ScorePreviewWebView(context: Context) : WebView(context) {
    var onEvent: ((JSONObject) -> Unit)? = null
    private var ready = false
    private val pending = mutableListOf<String>()

    init {
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.allowFileAccess = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        webChromeClient = WebChromeClient()
        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(context))
            .build()
        webViewClient = AssetWebViewClient(assetLoader)
        layoutParams = ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT,
        )
        addJavascriptInterface(
            PreviewJsBridge { event ->
                if (event.optString("type") == "READY") {
                    ready = true
                    pending.forEach { evaluateJavascript(it, null) }
                    pending.clear()
                }
                onEvent?.invoke(event)
            },
            "AndroidBridge",
        )
        loadUrl("https://appassets.androidplatform.net/assets/preview/preview.html")
    }

    fun markReady() {
        ready = true
        pending.forEach { evaluateJavascript(it, null) }
        pending.clear()
    }

    private fun js(script: String) {
        if (ready) evaluateJavascript(script, null) else pending += script
    }

    fun loadScore(abc: String, opts: JSONObject) {
        val abcJson = JSONObject.quote(abc)
        val optsJson = JSONObject.quote(opts.toString())
        js("window.AbcPreview && AbcPreview.load($abcJson, $optsJson)")
    }

    fun play() = js("window.AbcPreview && AbcPreview.play()")
    fun pause() = js("window.AbcPreview && AbcPreview.pause()")
    fun stopPlayback() = js("window.AbcPreview && AbcPreview.stop()")
    fun seek(seconds: Double) = js("window.AbcPreview && AbcPreview.seek($seconds)")
    fun seekFraction(fraction: Double) = js("window.AbcPreview && AbcPreview.seekFraction($fraction)")
    fun setTempo(percent: Int) = js("window.AbcPreview && AbcPreview.setTempo($percent)")
    fun setLoop(loop: Boolean) = js("window.AbcPreview && AbcPreview.setLoop($loop)")
    fun setLyricLang(lang: String) = js("window.AbcPreview && AbcPreview.setLyricLang(${JSONObject.quote(lang)})")
    fun setTheme(theme: String) = js("window.AbcPreview && AbcPreview.setTheme(${JSONObject.quote(theme)})")
    fun setClarinet(on: Boolean) = js("window.AbcPreview && AbcPreview.setClarinet($on)")
    fun setTranspose(semitones: Int) = js("window.AbcPreview && AbcPreview.setTranspose($semitones)")
    fun setFullscreen(on: Boolean) = js("window.AbcPreview && AbcPreview.setFullscreen($on)")
    fun nudgeBars(bars: Int) = js("window.AbcPreview && AbcPreview.nudgeBars($bars)")
    fun reset() = js("window.AbcPreview && AbcPreview.reset()")
}
