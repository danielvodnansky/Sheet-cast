package com.abccast.score.data.library

import android.content.Context
import com.abccast.score.domain.model.Score
import com.abccast.score.domain.model.ScoreSource
import org.json.JSONObject

class BundledLibrary(private val context: Context) {
    fun loadCatalog(): Catalog {
        val json = context.assets.open("scores/vanoce/catalog.json").bufferedReader().use { it.readText() }
        val root = JSONObject(json)
        val listsJson = root.getJSONArray("lists")
        val lists = buildList {
            for (i in 0 until listsJson.length()) {
                val listObj = listsJson.getJSONObject(i)
                val songsJson = listObj.getJSONArray("songs")
                val songs = buildList {
                    for (j in 0 until songsJson.length()) {
                        val song = songsJson.getJSONObject(j)
                        val titlesObj = song.optJSONObject("titles")
                        val titles = mutableMapOf<String, String>()
                        titlesObj?.keys()?.forEach { key -> titles[key] = titlesObj.getString(key) }
                        val langsJson = song.getJSONArray("lyricLangs")
                        val langs = buildList {
                            for (k in 0 until langsJson.length()) add(langsJson.getString(k))
                        }
                        add(
                            CatalogSong(
                                id = song.getString("id"),
                                title = song.getString("title"),
                                titles = titles,
                                file = song.getString("file"),
                                defaultLyricLang = song.getString("defaultLyricLang"),
                                lyricLangs = langs,
                                soundingKey = song.optString("soundingKey"),
                                bpm = song.optInt("bpm", 100),
                                list = song.optString("list", listObj.getString("id")),
                                midi = song.optString("midi"),
                                midiArrangement = song.optBoolean("midiArrangement"),
                            ),
                        )
                    }
                }
                add(CatalogList(listObj.getString("id"), listObj.getString("title"), songs))
            }
        }
        return Catalog(lists)
    }

    fun loadAbc(relativePath: String): String =
        context.assets.open(relativePath).bufferedReader().use { it.readText() }

    fun sampleScore(): Score {
        val abc = loadAbc("scores/samples/ticha-noc-b-clarinet.abc")
        return Score(
            id = "sample-ticha-noc-b",
            title = "Tichá noc (klarinet B)",
            abc = abc,
            source = ScoreSource.SAMPLE,
            listId = null,
            defaultLyricLang = "cs",
            lyricLangs = listOf("cs", "en", "de"),
            clarinetDefault = true,
            alreadyWrittenForClarinet = true,
            soundingKey = "D",
            bpm = 96,
            midiFile = "scores/midi/sample-ticha-noc-b.mid",
            midiArrangement = true,
        )
    }

    fun vanoceScores(): List<Score> {
        val catalog = loadCatalog()
        return catalog.lists.first { it.id == "vanoce" }.songs.map { song ->
            Score(
                id = "vanoce-${song.id}",
                title = song.title,
                abc = loadAbc("scores/vanoce/${song.file}"),
                source = ScoreSource.BUNDLED,
                listId = "vanoce",
                defaultLyricLang = song.defaultLyricLang,
                lyricLangs = song.lyricLangs,
                clarinetDefault = false,
                soundingKey = song.soundingKey,
                bpm = song.bpm,
                midiFile = if (song.midi.isBlank()) "" else "scores/midi/${song.midi}",
                midiArrangement = song.midiArrangement,
            )
        }
    }
}
