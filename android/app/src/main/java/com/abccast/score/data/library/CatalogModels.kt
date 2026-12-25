package com.abccast.score.data.library

data class Catalog(
    val lists: List<CatalogList>,
)

data class CatalogList(
    val id: String,
    val title: String,
    val songs: List<CatalogSong>,
)

data class CatalogSong(
    val id: String,
    val title: String,
    val titles: Map<String, String> = emptyMap(),
    val file: String,
    val defaultLyricLang: String,
    val lyricLangs: List<String>,
    val soundingKey: String,
    val bpm: Int,
    val list: String,
    val midi: String = "",
    val midiArrangement: Boolean = false,
)
