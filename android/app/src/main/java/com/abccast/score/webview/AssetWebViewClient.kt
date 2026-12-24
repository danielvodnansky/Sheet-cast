package com.abccast.score.webview

import android.webkit.WebView
import android.webkit.WebViewClient

class AssetWebViewClient : WebViewClient() {
    override fun onPageFinished(view: WebView?, url: String?) {
        super.onPageFinished(view, url)
    }
}
