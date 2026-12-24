package uk.co.lazytechgeek.taekwondotheory

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Base64
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.webkit.*
import android.widget.FrameLayout
import android.widget.Toast
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import java.util.Locale
import java.util.concurrent.Executors

class MainActivity : Activity() {
    companion object {
        const val HOST = "lazytechgeek.github.io"
        const val HOME = "https://$HOST/Taekwondo_Theory/"
        const val PICK = 1; const val SAVE = 2
        const val CHECK_EVERY = 12 * 60 * 60 * 1000L
    }

    private lateinit var web: WebView
    private lateinit var frame: FrameLayout
    private lateinit var site: Site
    private val work = Executors.newSingleThreadExecutor()
    private var update: Site.Update? = null
    private var apk: String? = null
    private var picked: ValueCallback<Array<Uri>>? = null
    private var saving: ByteArray? = null
    private var full: View? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private val waiting = ArrayList<() -> Unit>()

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        site = Site(this)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowCompat.getInsetsController(window, window.decorView).apply { isAppearanceLightStatusBars = false; isAppearanceLightNavigationBars = false }
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true)
        web = WebView(this)
        frame = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.bg)); addView(web, MATCH_PARENT, MATCH_PARENT) }
        setContentView(frame)
        ViewCompat.setOnApplyWindowInsetsListener(frame) { v, i ->
            val p = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            v.setPadding(p.left, p.top, p.right, p.bottom); WindowInsetsCompat.CONSUMED
        }
        web.setBackgroundColor(getColor(R.color.bg))
        web.overScrollMode = View.OVER_SCROLL_NEVER          // no rubber-band bounce
        web.isVerticalScrollBarEnabled = false
        web.settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false; allowContentAccess = false; setSupportZoom(false); textZoom = 100
        }
        web.addJavascriptInterface(Bridge(), "TKDApp")
        val js = resources.openRawResource(R.raw.bridge).bufferedReader().readText()
        val early = WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
        if (early) WebViewCompat.addDocumentStartJavaScript(web, js, setOf("*"))
        web.webViewClient = Client(if (early) null else js)
        web.webChromeClient = Chrome()
        web.loadUrl(HOME)
    }

    // ---------- the page and its files ----------
    private inner class Client(private val lateJs: String?) : WebViewClient() {
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? {
            val u = r.url
            if (u.host != HOST || r.method != "GET") return null
            val path = (u.path ?: "").removePrefix("/Taekwondo_Theory").trimStart('/').ifEmpty { "index.html" }
            val s = site.open(path) ?: return null           // not in the app: fetch it from the website
            val type = when (path.substringAfterLast('.')) {
                "html" -> "text/html"; "webp" -> "image/webp"; "png" -> "image/png"; "mp3" -> "audio/mpeg"; "mp4" -> "video/mp4"; "json" -> "application/json"
                else -> "application/octet-stream"
            }
            val head = mutableMapOf("Cache-Control" to "no-store", "Accept-Ranges" to "bytes")
            // Skipping about in a video or sound asks for part of a file. The WebView moves the stream to the right place by itself, but it must be told so (206).
            val part = r.requestHeaders.entries.firstOrNull { it.key.equals("Range", true) }?.value?.let { Regex("""bytes=(\d+)-(\d*)""").matchEntire(it.trim()) }
            val total = s.available().toLong()
            if (part != null && total > 0 && part.groupValues[1].toLong() < total) {
                val from = part.groupValues[1].toLong(); val to = part.groupValues[2].toLongOrNull()?.coerceAtMost(total - 1) ?: (total - 1)
                head["Content-Range"] = "bytes $from-$to/$total"
                return WebResourceResponse(type, null, 206, "Partial Content", head, s)
            }
            return WebResourceResponse(type, if (type.startsWith("text")) "utf-8" else null, 200, "OK", head, s)
        }
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
            if (!r.isForMainFrame || r.url.toString().startsWith(HOME)) return false
            open(r.url); return true                          // links to other sites open in the phone's browser
        }
        override fun onPageStarted(v: WebView, url: String, icon: android.graphics.Bitmap?) { if (lateJs != null) v.evaluateJavascript(lateJs, null) }
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { recreate(); return true }
    }

    private fun open(u: Uri) { if (u.scheme == "https" || u.scheme == "http") try { startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (e: ActivityNotFoundException) { toast("No browser found") } }
    private fun toast(t: String) = Toast.makeText(this, t, Toast.LENGTH_LONG).show()

    private inner class Chrome : WebChromeClient() {
        override fun onJsAlert(v: WebView, u: String, m: String, r: JsResult): Boolean {
            AlertDialog.Builder(this@MainActivity).setMessage(m).setPositiveButton("OK") { _, _ -> r.confirm() }.setOnCancelListener { r.cancel() }.show(); return true
        }
        override fun onJsConfirm(v: WebView, u: String, m: String, r: JsResult): Boolean {
            AlertDialog.Builder(this@MainActivity).setMessage(m).setPositiveButton("OK") { _, _ -> r.confirm() }.setNegativeButton("Cancel") { _, _ -> r.cancel() }.setOnCancelListener { r.cancel() }.show(); return true
        }
        override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
            picked?.onReceiveValue(null); picked = cb
            return try { startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK); true }
            catch (e: ActivityNotFoundException) { picked = null; false }
        }
        override fun onShowCustomView(v: View, cb: CustomViewCallback) { full = v; frame.addView(v, MATCH_PARENT, MATCH_PARENT); web.visibility = View.GONE }
        override fun onHideCustomView() { full?.let { frame.removeView(it) }; full = null; web.visibility = View.VISIBLE }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(code: Int, result: Int, data: Intent?) {
        super.onActivityResult(code, result, data)
        val uri = if (result == RESULT_OK) data?.data else null
        if (code == PICK) { picked?.onReceiveValue(if (uri != null) arrayOf(uri) else null); picked = null }
        if (code == SAVE) {
            val bytes = saving; saving = null
            if (uri != null && bytes != null) runCatching { contentResolver.openOutputStream(uri)!!.use { it.write(bytes) } }.onSuccess { toast("Saved") }.onFailure { toast("Could not save the file") }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (full != null) { web.webChromeClient?.onHideCustomView(); return }
        web.evaluateJavascript("!!(window.__tkd&&__tkd.back&&__tkd.back())") { if (it != "true") moveTaskToBack(true) }
    }

    override fun onPause() { super.onPause(); web.onPause(); tts?.stop() }
    override fun onResume() { super.onResume(); web.onResume() }
    override fun onDestroy() { tts?.shutdown(); work.shutdown(); frame.removeView(web); web.destroy(); super.onDestroy() }

    // ---------- what the page can ask the phone to do ----------
    private fun tell(o: JSONObject) = runOnUiThread { if (!isDestroyed) web.evaluateJavascript("window.__tkd&&__tkd.on&&__tkd.on($o)", null) }
    private fun tell(s: String) = tell(JSONObject().put("s", s))
    private fun problem(e: Exception) = tell(JSONObject().put("s", "error").put("t", when (e) {
        is java.net.UnknownHostException, is java.net.ConnectException, is java.net.SocketTimeoutException -> "No internet connection. The app still works; try again when you are online."
        else -> e.message ?: "Something went wrong. Please try again."
    }))

    private inner class Bridge {
        /** asked = the button was pressed. Otherwise a quiet look, twice a day at most, which only speaks up if there is something new. */
        @JavascriptInterface fun check(asked: Boolean) {
            val prefs = getPreferences(MODE_PRIVATE); val now = System.currentTimeMillis()
            if (!asked && now - prefs.getLong("checked", 0) in 0 until CHECK_EVERY) return
            if (asked) tell("checking")
            work.execute {
                try {
                    apk = site.newerApk(); update = if (apk == null) site.check() else null
                    prefs.edit().putLong("checked", now).apply()
                    val u = update
                    if (apk != null) tell("shell")
                    else if (u != null) tell(JSONObject().put("s", "found").put("bytes", u.bytes).put("files", u.files.size))
                    else if (asked) tell("none")
                } catch (e: Exception) { if (asked) problem(e) }
            }
        }
        @JavascriptInterface fun download() {
            val u = update ?: return; update = null
            tell(JSONObject().put("s", "getting").put("pc", 0))
            work.execute { try { site.download(u) { tell(JSONObject().put("s", "getting").put("pc", it)) }; tell("done") } catch (e: Exception) { problem(e) } }
        }
        @JavascriptInterface fun shell() { val a = apk ?: return; runOnUiThread { open(Uri.parse(a)) } }

        @JavascriptInterface fun save(name: String, type: String, b64: String) = runOnUiThread {
            saving = Base64.decode(b64, Base64.DEFAULT)
            try { startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name), SAVE) }
            catch (e: ActivityNotFoundException) { saving = null; toast("This phone cannot save files") }
        }

        @JavascriptInterface fun speak(id: String, text: String, lang: String, rate: Float, pitch: Float, who: String) = runOnUiThread { withVoice {
            val t = tts
            if (t == null || !ttsReady) { said(id, false); return@withVoice }
            t.language = Locale.forLanguageTag(lang)
            if (who.isNotEmpty()) {
                val tags = if (who == "f") listOf("gba", "gbc", "gbg") else listOf("gbb", "gbd", "rjs")
                runCatching { t.voices?.filter { it.locale.country == "GB" && !it.isNetworkConnectionRequired && tags.any { g -> it.name.contains(g) } }?.minByOrNull { it.name }?.let { v -> t.voice = v } }
            }
            t.setSpeechRate(rate); t.setPitch(pitch)
            if (t.speak(text, TextToSpeech.QUEUE_ADD, null, id) != TextToSpeech.SUCCESS) said(id, false)
        } }
        @JavascriptInterface fun hush() = runOnUiThread { waiting.clear(); tts?.stop(); Unit }
    }

    private fun said(id: String, ok: Boolean) = runOnUiThread { if (!isDestroyed) web.evaluateJavascript("window.__tkd&&__tkd.said('$id',$ok)", null) }

    /** The phone's voice is only started the first time something needs reading aloud. */
    private fun withVoice(go: () -> Unit) {
        if (tts != null && waiting.isEmpty() && ttsReady) { go(); return }
        waiting.add(go)
        if (tts != null) return
        tts = TextToSpeech(this) { status -> runOnUiThread {
            ttsReady = status == TextToSpeech.SUCCESS
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(id: String) {}
                override fun onDone(id: String) { said(id, true) }
                @Deprecated("Deprecated in Java") override fun onError(id: String) { said(id, false) }
                override fun onStop(id: String, interrupted: Boolean) { said(id, false) }
            })
            val all = waiting.toList(); waiting.clear(); all.forEach { it() }
            if (!ttsReady) { tts?.shutdown(); tts = null }
        } }
    }
}
