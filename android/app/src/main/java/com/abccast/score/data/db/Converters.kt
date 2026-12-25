package com.abccast.score.data.db

object Converters {
    fun langsToDb(langs: List<String>): String = langs.joinToString(",")

    fun langsFromDb(value: String): List<String> =
        value.split(",").map { it.trim() }.filter { it.isNotEmpty() }
}
