package uk.co.lazytechgeek.taekwondotheory

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** The web app's files: the copy inside the APK, with anything newer that has been downloaded laid over it. */
class Site(private val ctx: Context) {
    companion object {
        const val REPO = "LazyTechGeek/Taekwondo_Theory"
        private const val API = "https://api.github.com/repos/$REPO"
        private val PARTS = listOf("img/", "mp3/", "videos/")
        fun ours(p: String) = p == "index.html" || PARTS.any { p.startsWith(it) }
    }

    class Update(val commit: String, val files: List<Triple<String, String, Long>>) { val bytes get() = files.sumOf { it.third } }

    private val root = File(ctx.filesDir, "site")
    private val state = File(ctx.filesDir, "site.json")
    private val bundled = JSONObject(ctx.assets.open("site.json").bufferedReader().readText())
    @Volatile private var over = JSONObject().put("commit", "").put("files", JSONObject())

    init {
        // A newly installed APK brings its own fresh copy, so older downloads are dropped.
        val saved = runCatching { JSONObject(state.readText()) }.getOrNull()
        if (saved != null && saved.optInt("app") == BuildConfig.VERSION_CODE) over = saved
        else { root.deleteRecursively(); state.delete() }
    }

    private fun commit(): String = over.getString("commit").ifEmpty { bundled.getString("commit") }
    private fun idOf(path: String): String = over.getJSONObject("files").optString(path).ifEmpty { bundled.getJSONObject("files").optString(path) }

    fun open(path: String): InputStream? {
        if (!ours(path) || path.contains("..")) return null
        if (over.getJSONObject("files").has(path)) { val f = File(root, path); if (f.isFile) return f.inputStream() }
        return runCatching { ctx.assets.open("site/$path") }.getOrNull()
    }

    /** Asks GitHub for the newest upload. Null = nothing new. */
    fun check(): Update? {
        val head = get("$API/commits/main", "application/vnd.github.sha").trim()
        if (head == commit()) return null
        val tree = JSONObject(get("$API/git/trees/$head?recursive=1", "application/vnd.github+json")).getJSONArray("tree")
        val need = (0 until tree.length()).map { tree.getJSONObject(it) }
            .filter { it.getString("type") == "blob" && ours(it.getString("path")) && it.getString("sha") != idOf(it.getString("path")) }
            .map { Triple(it.getString("path"), it.getString("sha"), it.optLong("size")) }
        if (need.isEmpty()) { save(head, emptyList()); return null }
        return Update(head, need)
    }

    /** Downloads every changed file, checks each one arrived whole, and only then puts them in place. */
    fun download(u: Update, progress: (Int) -> Unit) {
        val tmp = File(ctx.cacheDir, "update").apply { deleteRecursively(); mkdirs() }
        try {
            var got = 0L; var last = -1; val total = u.bytes.coerceAtLeast(1)
            for ((path, sha, size) in u.files) {
                val f = File(tmp, path); f.parentFile!!.mkdirs()
                val md = MessageDigest.getInstance("SHA-1").apply { update("blob $size\u0000".toByteArray()) }
                val url = "https://raw.githubusercontent.com/$REPO/${u.commit}/" + path.split("/").joinToString("/") { android.net.Uri.encode(it) }
                connect(url, "*/*").let { c ->
                    try {
                        c.inputStream.use { i -> f.outputStream().use { o ->
                            val b = ByteArray(65536)
                            while (true) {
                                val n = i.read(b); if (n < 0) break
                                o.write(b, 0, n); md.update(b, 0, n); got += n
                                val pc = (got * 100 / total).toInt().coerceAtMost(100); if (pc != last) { last = pc; progress(pc) }
                            }
                        } }
                    } finally { c.disconnect() }
                }
                if (md.digest().joinToString("") { "%02x".format(it) } != sha) throw java.io.IOException("$path did not arrive whole")
            }
            // the page itself goes last, so a half-finished swap never leaves a new page with old files
            for ((path, _, _) in u.files.sortedBy { it.first == "index.html" }) {
                val to = File(root, path); to.parentFile!!.mkdirs(); to.delete()
                File(tmp, path).copyTo(to, true)
            }
            save(u.commit, u.files)
        } finally { tmp.deleteRecursively() }
    }

    private fun save(head: String, files: List<Triple<String, String, Long>>) {
        val all = JSONObject(over.getJSONObject("files").toString()); for ((p, s, _) in files) all.put(p, s)
        val next = JSONObject().put("app", BuildConfig.VERSION_CODE).put("commit", head).put("files", all)
        val t = File(state.path + ".new"); t.writeText(next.toString()); t.renameTo(state); over = next
    }

    /** The web address of a newer APK, if one has been published (only needed when the Android part itself changes). */
    fun newerApk(): String? = try {
        val r = JSONObject(get("$API/releases/latest", "application/vnd.github+json"))
        val n = r.getString("tag_name").removePrefix("app-v").toIntOrNull() ?: 0
        val a = r.getJSONArray("assets")
        if (n > BuildConfig.VERSION_CODE) (0 until a.length()).map { a.getJSONObject(it) }.firstOrNull { it.getString("name").endsWith(".apk") }?.getString("browser_download_url") else null
    } catch (e: NoRelease) { null }

    private class NoRelease : java.io.IOException()

    private fun connect(url: String, accept: String): HttpURLConnection {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 30000
        c.setRequestProperty("Accept", accept); c.setRequestProperty("User-Agent", "TaekwondoTheory-Android")
        when (c.responseCode) {
            200 -> return c
            404 -> { c.disconnect(); throw NoRelease() }
            403, 429 -> { c.disconnect(); throw java.io.IOException("GitHub is busy. Please try again in an hour.") }
            else -> { val n = c.responseCode; c.disconnect(); throw java.io.IOException("GitHub answered with error $n.") }
        }
    }
    private fun get(url: String, accept: String): String { val c = connect(url, accept); try { return c.inputStream.bufferedReader().readText() } finally { c.disconnect() } }
}
