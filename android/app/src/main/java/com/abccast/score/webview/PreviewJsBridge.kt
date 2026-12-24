package com.abccast.score.webview

import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import org.json.JSONObject

class PreviewJsBridge(
    private val onEvent: (JSONObject) -> Unit,
) {
    private val main = Handler(Looper.getMainLooper())

    @JavascriptInterface
    fun onPlayerEvent(json: String) {
        val obj = runCatching { JSONObject(json) }.getOrNull() ?: return
        main.post { onEvent(obj) }
    }
}
