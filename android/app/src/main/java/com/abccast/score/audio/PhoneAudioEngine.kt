package com.abccast.score.audio

import com.abccast.score.webview.ScorePreviewWebView

class PhoneAudioEngine(private val preview: ScorePreviewWebView) {
    fun play() = preview.play()
    fun pause() = preview.pause()
    fun stop() = preview.stopPlayback()
    fun seek(seconds: Double) = preview.seek(seconds)
    fun setTempo(percent: Int) = preview.setTempo(percent)
    fun setLoop(loop: Boolean) = preview.setLoop(loop)
}
