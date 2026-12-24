package com.abccast.score.cast

import com.google.android.gms.cast.Cast
import com.google.android.gms.cast.framework.CastSession
import org.json.JSONObject

class CastMessageBus {
    private var session: CastSession? = null
    var onMessage: ((JSONObject) -> Unit)? = null

    private val callback = object : Cast.MessageReceivedCallback {
        override fun onMessageReceived(castDevice: com.google.android.gms.cast.CastDevice, namespace: String, message: String) {
            runCatching { onMessage?.invoke(JSONObject(message)) }
        }
    }

    fun attach(castSession: CastSession?) {
        session?.removeMessageReceivedCallbacks(CastCommands.NAMESPACE)
        session = castSession
        castSession?.setMessageReceivedCallbacks(CastCommands.NAMESPACE, callback)
    }

    fun send(payload: JSONObject) {
        val current = session ?: return
        current.sendMessage(CastCommands.NAMESPACE, payload.toString())
    }
}
