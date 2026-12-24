package com.abccast.score.data.importscore

import android.content.Context
import android.net.Uri
import java.util.UUID

class AbcImporter(private val context: Context) {
    fun readUri(uri: Uri): String {
        return context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
            ?: error("Unable to read file")
    }

    fun newId(): String = UUID.randomUUID().toString()
}
