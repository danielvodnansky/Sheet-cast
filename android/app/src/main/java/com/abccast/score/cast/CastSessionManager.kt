package com.abccast.score.cast

import android.content.Context
import com.google.android.gms.cast.framework.CastContext
import com.google.android.gms.cast.framework.CastSession
import com.google.android.gms.cast.framework.SessionManagerListener
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import org.json.JSONObject

class CastSessionManager(context: Context) {
    val bus = CastMessageBus()
    private val _connected = MutableStateFlow(false)
    val connected: StateFlow<Boolean> = _connected

    private val castContext: CastContext? = runCatching {
        CastContext.getSharedInstance(context)
    }.getOrNull()

    private val listener = object : SessionManagerListener<CastSession> {
        override fun onSessionStarted(session: CastSession, sessionId: String) {
            bus.attach(session)
            _connected.value = true
        }

        override fun onSessionResumed(session: CastSession, wasSuspended: Boolean) {
            bus.attach(session)
            _connected.value = true
        }

        override fun onSessionEnded(session: CastSession, error: Int) {
            bus.attach(null)
            _connected.value = false
        }

        override fun onSessionStarting(session: CastSession) {}
        override fun onSessionStartFailed(session: CastSession, error: Int) {}
        override fun onSessionEnding(session: CastSession) {}
        override fun onSessionResuming(session: CastSession, sessionId: String) {}
        override fun onSessionResumeFailed(session: CastSession, error: Int) {}
        override fun onSessionSuspended(session: CastSession, reason: Int) {
            _connected.value = false
        }
    }

    fun start() {
        val manager = castContext?.sessionManager ?: return
        manager.addSessionManagerListener(listener, CastSession::class.java)
        val current = manager.currentCastSession
        if (current != null && current.isConnected) {
            bus.attach(current)
            _connected.value = true
        }
    }

    fun stop() {
        castContext?.sessionManager?.removeSessionManagerListener(listener, CastSession::class.java)
    }

    fun send(command: String, extras: JSONObject = JSONObject()) {
        extras.put("command", command)
        bus.send(extras)
    }
}
