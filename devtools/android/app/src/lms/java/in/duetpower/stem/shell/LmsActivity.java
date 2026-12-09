package in.duetpower.stem.shell;

import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * The DUET STEM LMS app: the live LMS (https://duetpower.in/lms/) in a web view, with its front end and the lessons a
 * person downloaded answered from the device (LmsServer), so it opens and teaches with no internet. The page's layer
 * (duet-app.js) talks to this activity through "DuetNative": downloads, network state, saving files, printing, links.
 * No analytics, no ads, no permissions beyond the internet and network state (the camera for "hand in a photo" is
 * the phone's own camera app, which needs no permission here).
 * The downloads (LmsStore) and the network state belong to the app's process, not to this screen: a screen made
 * again (rotation, text size, language, a crashed page process) uses the same store and its one worker.
 */
public class LmsActivity extends ComponentActivity {
    // the network, for the whole app (the store of the process reads it through NET)
    private static volatile boolean online = true, unmetered = true;
    private static final LmsStore.Net NET = new LmsStore.Net() {
        @Override public boolean online() { return online; }
        @Override public boolean unmetered() { return unmetered; }
    };
    private static final AtomicBoolean updating = new AtomicBoolean();
    static final long MAX_BLOB_B64 = 14_000_000L;            // a file the page made itself: at most 10 MB (as base64)
    static final long MAX_SAVE = 500L * 1024 * 1024;          // a file of the LMS saved to Downloads, streamed: at most 500 MB

    private WebView web;
    private FrameLayout root;
    private LmsServer server;
    private LmsStore store;
    private LmsStore.Listener dlListener;
    private SharedPreferences prefs;
    // the toasts and the chooser title in the LMS language (sent by duet-app.js; until then the phone's language)
    private volatile Map<String, String> words = new HashMap<>();
    private ConnectivityManager cm;
    private ConnectivityManager.NetworkCallback netCb;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService bg = Executors.newFixedThreadPool(4);   // Build 24: a share search or a share list being made waits without holding up the rest
    private View fullView; private WebChromeClient.CustomViewCallback fullCb;
    private ValueCallback<Uri[]> pickCb; private Uri cameraUri;
    private long lastBack;
    private volatile String webUa = "";
    // Android 8–9 "save as": one system picker at a time, the files waiting in the app's cache (queue in the preferences)
    private final Object saveQLock = new Object();
    private boolean pickerOpen;
    private final Set<String> myIds = Collections.synchronizedSet(new HashSet<>());
    // Build 24: classroom share, reminders (the notification question), children on one phone
    private LmsShare share;
    private volatile String permId;                         // the page's request waiting for the notification question
    private volatile String tap;                            // a reminder tapped for another child (the page asks to switch)
    private volatile String ticket = ""; private volatile long ticketAt;
    private static final java.security.SecureRandom RND = new java.security.SecureRandom();
    private final ActivityResultLauncher<String> notifPerm = registerForActivityResult(new ActivityResultContracts.RequestPermission(), (granted) -> {
        String id = permId; permId = null;
        if (granted) LmsNotify.schedule(this);
        if (id != null) reply(id, LmsNotify.stateJson(this));
    });

    private final ActivityResultLauncher<Intent> pick = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), (r) -> {
        ValueCallback<Uri[]> cb = pickCb; pickCb = null; if (cb == null) return;
        Uri[] out = null;
        Intent d = r.getData();
        if (r.getResultCode() == RESULT_OK) {
            if (d != null && d.getClipData() != null) { out = new Uri[d.getClipData().getItemCount()]; for (int i = 0; i < out.length; i++) out[i] = d.getClipData().getItemAt(i).getUri(); }
            else if (d != null && d.getData() != null) out = new Uri[]{d.getData()};
            else if (cameraUri != null && cameraFileOk()) out = new Uri[]{cameraUri};   // the camera app wrote the photo to our file
        }
        cameraUri = null;
        cb.onReceiveValue(out);
    });
    // Android 8–9: "save to Downloads" asks where (no storage permission needed); Android 10+ writes to Downloads directly
    private final ActivityResultLauncher<Intent> createDoc = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), (r) -> {
        pickerOpen = false;
        finishSave(r.getResultCode() == RESULT_OK && r.getData() != null ? r.getData().getData() : null);
    });

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        prefs = getSharedPreferences("lms", MODE_PRIVATE);
        words = LmsCore.wordsDecode(prefs.getString("words", ""));
        cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        readNet();
        store = LmsStore.shared(new File(getApplicationContext().getFilesDir(), "offline"), NET, LmsCore.storeAgent(BuildConfig.VERSION_NAME));
        store.wifiOnly = prefs.getBoolean("wifiOnly", true);
        dlListener = (json) -> event("dl", json);
        store.setListener(dlListener);
        server = new LmsServer(this, store);
        // the teacher's screen stays on while a classroom share runs (it ends when the screen goes away)
        share = new LmsShare(this, store, (n, j) -> { if ("share".equals(n)) keepOn(!j.startsWith("{\"on\":false")); event(n, j); });
        // files waiting for "save as" (Android 8–9): after a fresh start nothing waits any more; after the screen was
        // made again the picker's answer comes to this screen
        pickerOpen = saved != null && saved.getBoolean("pickerOpen", false);
        if (saved == null) { synchronized (saveQLock) { prefs.edit().remove("saveq").apply(); } LmsCore.wipeDir(new File(getCacheDir(), "save"), null); LmsCore.wipeDir(new File(getCacheDir(), "view"), null); }
        else if (!pickerOpen) ui.post(this::nextPicker);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor(BuildConfig.BG));
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        // the page never goes under the status bar, the navigation bar, a camera cut-out or the keyboard
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets b = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets k = insets.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(b.left, b.top, b.right, Math.max(b.bottom, k.bottom));
            return WindowInsetsCompat.CONSUMED;
        });
        WindowInsetsControllerCompat wc = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        wc.setAppearanceLightStatusBars(false); wc.setAppearanceLightNavigationBars(false);

        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);   // never in the store build: children's data
        web.setBackgroundColor(Color.WHITE);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setBuiltInZoomControls(true); s.setDisplayZoomControls(false);   // pinch to zoom, for small text on a phone
        s.setTextZoom(prefs.getInt("zoom", 100));
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setUserAgentString(s.getUserAgentString() + " " + userAgentTail());
        webUa = s.getUserAgentString();
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.addJavascriptInterface(new Bridge(), "DuetNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return server.serve(r); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                switch (LmsCore.nav(u, r.isForMainFrame(), r.hasGesture())) {
                    case LmsCore.NAV_IN: return false;
                    case LmsCore.NAV_FIX: v.loadUrl(LmsCore.fixUrl(u)); return true;   // /lms → /lms/; a sheet / share link → its page
                    case LmsCore.NAV_FILE: toPage("_file", u); return true;          // a PDF / photo of the LMS: its viewer, from the device when downloaded
                    case LmsCore.NAV_OUT: toPage("_out", u); return true;            // another site: the page asks first (an adult check for students)
                    default: return true;
                }
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // the page's process ended (low memory on a cheap phone): start the screen again instead of closing the app
                if (web != null) { root.removeView(web); web.destroy(); web = null; }
                recreate(); return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) { r.deny(); }      // no camera / microphone for the page
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) { return choose(cb, p); }
            @Override public void onShowCustomView(View view, CustomViewCallback cb) { showFull(view, cb); }
            @Override public void onHideCustomView() { hideFull(); }
        });
        web.setDownloadListener((url, ua, cd, mime, len) -> {
            // a file the LMS sends as a download (a handed-in PDF, a report): saved by the app with the page's sign-in;
            // a download of another site is a way out of the app like any link
            if (url.startsWith(LmsCore.ORIGIN + "/")) toPage("_download", url); else toPage("_out", url);
        });
        // always a fresh start (a restored web view can come back blank); a sheet's QR or a reminder opens its lesson
        String first = intentTarget(getIntent(), saved == null);
        web.loadUrl(first != null ? first : LmsCore.START);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { back(); }
        });
        watchNet();
        // newer LMS front end in the background (from the next start), only on Wi-Fi unless the person allowed mobile data;
        // once per app process (a screen made again does not start a second one)
        if (updating.compareAndSet(false, true)) {
            Context app = getApplicationContext(); LmsStore st0 = store;
            Thread t = new Thread(() -> {
                try {
                    Updater.cleanup(app);
                    try { Thread.sleep(20000); } catch (InterruptedException e) { return; }
                    if (online && (unmetered || !st0.wifiOnly)) Updater.run(app);
                } finally { updating.set(false); }
            }, "duet-update");
            t.setPriority(Thread.MIN_PRIORITY); t.start();
        }
        store.kick();
    }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); out.putBoolean("pickerOpen", pickerOpen); }

    /* ---------------- Build 24: a sheet's QR, a share's QR or a reminder opens the app ---------------- */
    /** the LMS page an opening intent asks for (…/lms/go/?…), or null (nothing to load: a fresh start shows the LMS, an app
     *  already open just comes to the front); a reminder of another child waits for the page (LmsCore.viewTarget) */
    private String intentTarget(Intent i, boolean fresh) {
        if (i == null || !Intent.ACTION_VIEW.equals(i.getAction()) || i.getData() == null || !fresh) return null;
        String[] t = LmsCore.viewTarget(i.getData().toString(), i.getStringExtra("duet.prof"), activeProf());
        if (t[1] != null) tap = t[1];
        return t[0];
    }
    private void keepOn(boolean on) { ui.post(() -> { if (on) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }); }
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i); setIntent(i);
        String g = intentTarget(i, true);
        if (tap != null) { String t = tap; tap = null; event("remTap", t); return; }
        if (g != null && web != null) web.loadUrl(g);
    }
    @Override protected void onStop() {
        super.onStop();
        // a classroom share lasts only while its screen is shown (never in the background)
        if (!isChangingConfigurations() && share != null && share.sharing()) bg.execute(() -> share.stop("away"));
    }

    private void toPage(String fn, String url) { if (web != null) web.evaluateJavascript("window.DuetApp&&DuetApp." + fn + "&&DuetApp." + fn + "(" + LmsCore.q(url) + ")", null); }

    private String userAgentTail() { return "DuetStemLmsApp/" + BuildConfig.VERSION_NAME; }

    /* ---------------- back, full-screen video ---------------- */
    private void back() {
        if (fullView != null) { hideFull(); return; }
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(window.DuetApp&&DuetApp.back())===true", (v) -> {
            if ("true".equals(v)) return;                                   // a panel or pop-up of the page closed
            if (web != null && web.canGoBack()) { web.goBack(); return; }
            long now = System.currentTimeMillis();
            if (now - lastBack < 2500) { finish(); return; }
            lastBack = now; Toast.makeText(this, w("nBack", R.string.lms_back_again), Toast.LENGTH_SHORT).show();
        });
    }
    private void showFull(View v, WebChromeClient.CustomViewCallback cb) {
        if (fullView != null) { cb.onCustomViewHidden(); return; }
        fullView = v; fullCb = cb;
        root.addView(v, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.hide(WindowInsetsCompat.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
    private void hideFull() {
        if (fullView == null) return;
        root.removeView(fullView); fullView = null;
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).show(WindowInsetsCompat.Type.systemBars());
        if (fullCb != null) { fullCb.onCustomViewHidden(); fullCb = null; }
    }

    /* ---------------- hand in a photo or a file ---------------- */
    private boolean choose(ValueCallback<Uri[]> cb, WebChromeClient.FileChooserParams p) {
        if (pickCb != null) pickCb.onReceiveValue(null);
        pickCb = cb;
        String[] types = p.getAcceptTypes(); List<String> mimes = new ArrayList<>();
        boolean images = false;
        if (types != null) for (String t0 : types) for (String t : t0.split(",")) {
            t = t.trim().toLowerCase(java.util.Locale.ROOT); if (t.isEmpty()) continue;
            if (t.startsWith(".")) { String m = LmsCore.mime("x" + t); if (!m.equals("application/octet-stream")) mimes.add(m); else mimes.add("*/*"); }
            else mimes.add(t);
            if (t.startsWith("image/") || t.equals(".jpg") || t.equals(".png") || t.equals(".jpeg") || t.equals(".webp")) images = true;
        }
        if (mimes.isEmpty()) { mimes.add("*/*"); images = true; }
        Intent camera = images ? cameraIntent() : null;
        try {
            if (p.isCaptureEnabled() && camera != null) { pick.launch(camera); return true; }   // "📷 Take a photo"
            Intent get = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE);
            get.setType(mimes.size() == 1 ? mimes.get(0) : "*/*");
            if (mimes.size() > 1 && !mimes.contains("*/*")) get.putExtra(Intent.EXTRA_MIME_TYPES, mimes.toArray(new String[0]));
            if (p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) get.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            Intent ch = Intent.createChooser(get, w("nChoose", R.string.lms_choose));
            if (camera != null) ch.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
            pick.launch(ch);
            return true;
        } catch (ActivityNotFoundException e) { pickCb = null; cameraUri = null; cb.onReceiveValue(null); return true; }
    }
    /** the phone's camera app, writing into a file of this app (no camera permission needed for that) */
    private Intent cameraIntent() {
        try {
            Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            if (i.resolveActivity(getPackageManager()) == null) return null;
            File d = new File(getCacheDir(), "camera"); d.mkdirs();
            File[] old = d.listFiles(); if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 3600_000L) f.delete();
            File f = new File(d, "photo-" + System.currentTimeMillis() + ".jpg");
            cameraUri = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
            i.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
            i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            return i;
        } catch (Exception e) { cameraUri = null; return null; }
    }
    private boolean cameraFileOk() {
        try (android.os.ParcelFileDescriptor fd = getContentResolver().openFileDescriptor(cameraUri, "r")) { return fd != null && fd.getStatSize() > 0; } catch (Exception e) { return false; }
    }

    /* ---------------- links out ---------------- */
    /** another DUET app when it is installed, else the browser; never inside this app */
    private void openOut(String url) {
        if (!LmsCore.openable(url)) return;
        String pkg = LmsCore.appFor(url);
        if (pkg != null) {
            Intent launch = getPackageManager().getLaunchIntentForPackage(pkg);
            if (launch != null) { try { startActivity(launch.putExtra("duet.url", url)); return; } catch (Exception ignored) { /* the browser then */ } }
        }
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (ActivityNotFoundException e) { Toast.makeText(this, w("nNoBrowser", R.string.lms_no_browser), Toast.LENGTH_SHORT).show(); }
    }

    /* ---------------- network ---------------- */
    private void readNet() {
        try {
            Network n = cm.getActiveNetwork(); NetworkCapabilities c = n == null ? null : cm.getNetworkCapabilities(n);
            online = c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
            unmetered = c != null && (c.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED) || c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET));
        } catch (Exception e) { online = true; unmetered = true; }
    }
    private void watchNet() {
        netCb = new ConnectivityManager.NetworkCallback() {
            @Override public void onCapabilitiesChanged(Network n, NetworkCapabilities c) { changed(); }
            @Override public void onLost(Network n) { changed(); }
            @Override public void onAvailable(Network n) { changed(); }
        };
        try { cm.registerDefaultNetworkCallback(netCb); } catch (Exception ignored) { /* no updates then */ }
    }
    private void changed() {
        boolean o = online, u = unmetered; readNet();
        if (o != online || u != unmetered) { event("net", "{\"online\":" + online + ",\"unmetered\":" + unmetered + "}"); if (online) store.kick(); }
    }

    /* ---------------- to the page ---------------- */
    private void reply(String id, String json) { ui.post(() -> { if (web != null) web.evaluateJavascript("window.DuetApp&&DuetApp._reply(" + LmsCore.q(id) + "," + json + ")", null); }); }
    private void event(String name, String json) { ui.post(() -> { if (web != null) web.evaluateJavascript("window.DuetApp&&DuetApp._event(" + LmsCore.q(name) + "," + json + ")", null); }); }

    /** what the page's layer (duet-app.js) can ask of the app */
    final class Bridge {
        // the key too: a page of another site in a frame learns nothing about the device
        @JavascriptInterface public String info(String key) {
            if (!LmsCore.keyOk(key, server.key)) return "{}";
            return "{\"platform\":\"android\",\"app\":" + LmsCore.q(BuildConfig.VERSION_NAME) + ",\"vc\":" + BuildConfig.VERSION_CODE + ",\"online\":" + online + ",\"unmetered\":" + unmetered
                + ",\"wifiOnly\":" + store.wifiOnly + ",\"zoom\":" + prefs.getInt("zoom", 100) + ",\"api\":" + Build.VERSION.SDK_INT + ",\"tv\":" + isTv()
                + ",\"prof\":" + LmsCore.q(activeProf()) + ",\"profN\":" + profs().size() + ",\"b24\":1}";
        }
        // every frame of the page can see this object (Android's rule), so each call must carry the key that only the
        // LMS page itself received with index.html (LmsServer): a video or 3D site in a frame cannot use it
        @JavascriptInterface public void post(String key, String id, String cmd, String args) {
            if (!LmsCore.keyOk(key, server.key)) return;
            if (id == null || cmd == null || id.length() > 40) return;
            if (args != null && args.length() > MAX_BLOB_B64 + 4096) { reply(id, "{\"ok\":false,\"err\":\"big\"}"); return; }
            bg.execute(() -> {
                try { handle(id, cmd, args == null ? new JSONObject() : new JSONObject(args)); }
                catch (Exception e) { reply(id, "{\"error\":" + LmsCore.q(e.getMessage() == null ? "error" : e.getMessage()) + "}"); }
            });
        }
    }
    /** one of the app's own words in the LMS language, or the phone-language resource until the page has sent them */
    private String w(String key, int res) { String v = words.get(key); return v != null ? v : getString(res); }
    private boolean isTv() { return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_TYPE_MASK) == Configuration.UI_MODE_TYPE_TELEVISION || !getPackageManager().hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN); }

    private void handle(String id, String cmd, JSONObject a) throws Exception {
        switch (cmd) {
            case "list": reply(id, store.listJson()); return;
            case "sizes": {
                JSONArray u = a.optJSONArray("urls"); List<String> l = new ArrayList<>(); if (u != null) for (int i = 0; i < u.length() && i < LmsStore.MAX_URLS; i++) l.add(u.optString(i));
                StringBuilder b = new StringBuilder("{\"sizes\":{"); boolean first = true;
                for (java.util.Map.Entry<String, Long> e : store.sizes(l, 20000).entrySet()) { if (!first) b.append(','); first = false; b.append(LmsCore.q(e.getKey())).append(':').append(e.getValue()); }
                reply(id, b.append("}}").toString()); return;
            }
            case "dl": {
                if (store.free() < 50L * 1024 * 1024) { reply(id, "{\"error\":\"space\"}"); return; }
                JSONArray u = a.optJSONArray("urls"); List<String> l = new ArrayList<>(); if (u != null) for (int i = 0; i < u.length(); i++) l.add(u.optString(i));
                JSONObject d = a.optJSONObject("data");
                // Build 24: "via" = the classroom share joined in this app run (its files from the teacher's device)
                String via = a.optString("via", ""); ShareCore.Remote lr = store.lan();
                store.enqueue(a.optString("id"), a.optString("title"), d == null ? "{}" : d.toString(), l, a.optBoolean("mobile"), !via.isEmpty() && lr != null && via.equals(lr.sid()) ? via : null);
                reply(id, "{\"ok\":true}"); return;
            }
            case "stop": store.stop(a.optString("id")); reply(id, "{\"ok\":true}"); return;
            case "del": { JSONArray ids = a.optJSONArray("ids"); List<String> l = new ArrayList<>(); if (ids != null) for (int i = 0; i < ids.length(); i++) l.add(ids.optString(i)); reply(id, "{\"ok\":true,\"freed\":" + store.delete(l) + "}"); return; }
            case "set": {
                SharedPreferences.Editor e = prefs.edit();
                if (a.has("wifiOnly")) { store.wifiOnly = a.optBoolean("wifiOnly", true); e.putBoolean("wifiOnly", store.wifiOnly); store.kick(); }
                if (a.has("words")) {
                    JSONObject j = a.optJSONObject("words"); Map<String, String> m = new HashMap<>();
                    if (j != null) for (Iterator<String> it = j.keys(); it.hasNext(); ) { String k = it.next(); if (!j.isNull(k)) m.put(k, j.optString(k)); }   // a JSON null is no word (never the text "null")
                    words = LmsCore.words(m); e.putString("words", LmsCore.wordsEncode(words));
                }
                if (a.has("zoom")) { int z = Math.max(80, Math.min(200, a.optInt("zoom", 100))); e.putInt("zoom", z); ui.post(() -> { if (web != null) web.getSettings().setTextZoom(z); }); }
                e.apply(); reply(id, "{\"ok\":true}"); return;
            }
            case "save": save(id, a); return;
            case "saveUrl": saveUrl(id, a); return;
            case "openUrl": openUrl(id, a); return;
            case "wipe": {
                // a person signed out: their "hand in" photos and the files kept for viewing leave the device (a file still
                // waiting for "save as" stays until the person has chosen where it goes)
                Set<String> keep; synchronized (saveQLock) { keep = LmsCore.SaveQ.parse(prefs.getString("saveq", "")).files(); }
                int n = LmsCore.wipeDir(new File(getCacheDir(), "camera"), null) + LmsCore.wipeDir(new File(getCacheDir(), "save"), keep) + LmsCore.wipeDir(new File(getCacheDir(), "view"), null);
                reply(id, "{\"ok\":true,\"n\":" + n + "}"); return;
            }
            case "openFile": {
                String u = a.optString("uri");
                if (!u.startsWith("content://")) { reply(id, "{\"ok\":false}"); return; }
                ui.post(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse(u), getContentResolver().getType(Uri.parse(u))).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); } catch (Exception ex) { Toast.makeText(this, w("nNoApp", R.string.lms_no_app), Toast.LENGTH_SHORT).show(); } });
                reply(id, "{\"ok\":true}"); return;
            }
            case "print": {
                String t = a.optString("title", "DUET STEM LMS");
                ui.post(() -> {
                    if (web == null) return;
                    PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    pm.print(t, web.createPrintDocumentAdapter(t), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                });
                reply(id, "{\"ok\":true}"); return;
            }
            case "open": { String u = a.optString("url"); ui.post(() -> openOut(u)); reply(id, "{\"ok\":true}"); return; }
            default:
                if (cmd.startsWith("rem.")) { reminders(id, cmd, a); return; }
                if (cmd.startsWith("prof.")) { profiles(id, cmd, a); return; }
                if (cmd.startsWith("share.")) { classShare(id, cmd, a); return; }
                if (cmd.equals("tap")) { String t = tap; tap = null; reply(id, t == null ? "{}" : t); return; }
                reply(id, "{\"error\":\"unknown\"}");
        }
    }

    /* ---------------- Build 24: reminders ---------------- */
    private void reminders(String id, String cmd, JSONObject a) {
        switch (cmd) {
            case "rem.state": reply(id, LmsNotify.stateJson(this)); return;
            case "rem.set": {
                if (a.has("qOn") || a.has("qFrom") || a.has("qTo")) LmsNotify.setQuiet(this, a.optBoolean("qOn", true), LmsCore.minuteOf(a.optString("qFrom")), LmsCore.minuteOf(a.optString("qTo")));
                if (a.has("on")) {
                    boolean on = a.optBoolean("on");
                    LmsNotify.setOn(this, on);
                    // Android 13+: the notification question comes only now, when a person turns reminders on
                    if (on && Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                        permId = id; ui.post(() -> { try { notifPerm.launch(android.Manifest.permission.POST_NOTIFICATIONS); } catch (Exception e) { String x = permId; permId = null; if (x != null) reply(x, LmsNotify.stateJson(this)); } });
                        return;
                    }
                }
                reply(id, LmsNotify.stateJson(this)); return;
            }
            case "rem.plan": {
                // only the child whose page this is can set their plan
                if (!activeProf().equals(a.optString("pid"))) { reply(id, "{\"ok\":false,\"err\":\"prof\"}"); return; }
                List<LmsCore.Rem> rems = new ArrayList<>(); List<LmsCore.Slot> tt = new ArrayList<>(); String pid = activeProf();
                JSONArray it = a.optJSONArray("items");
                if (it != null) for (int i = 0; i < it.length() && rems.size() < LmsCore.REM_MAX; i++) {
                    JSONObject r = it.optJSONObject(i); if (r == null) continue;
                    String rid = r.optString("id"); if (!rid.matches("[dm]:[A-Za-z0-9_:.|-]{1,118}")) continue;
                    rems.add(new LmsCore.Rem(pid, rid, r.optLong("at"), r.optString("title"), r.optString("text"), LmsCore.remGo(r.optString("lesson"))));
                }
                JSONArray t = a.optJSONArray("tt");
                if (t != null) for (int i = 0; i < t.length() && tt.size() < LmsCore.SLOT_MAX; i++) {
                    JSONObject x = t.optJSONObject(i); if (x == null) continue;
                    int m = LmsCore.minuteOf(x.optString("t")); if (m < 0) continue;
                    tt.add(new LmsCore.Slot(x.optInt("days"), m, x.optString("n")));
                }
                LmsNotify.setPlan(this, pid, LmsCore.planEncode(rems, tt));
                reply(id, "{\"ok\":true,\"n\":" + rems.size() + ",\"tt\":" + tt.size() + "}"); return;
            }
            case "rem.settings": {
                ui.post(() -> { try { startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName())); } catch (Exception e) { /* none */ } });
                reply(id, "{\"ok\":true}"); return;
            }
            default: reply(id, "{\"error\":\"unknown\"}");
        }
    }

    /* ---------------- Build 24: several children on one phone ---------------- */
    private String activeProf() { String x = prefs.getString("prof.active", "p0"); return LmsCore.profIdOk(x) ? x : "p0"; }
    private List<LmsCore.Prof> profs() { return LmsCore.profsDecode(prefs.getString("prof.list", "")); }
    private String profJson() {
        StringBuilder b = new StringBuilder("{\"active\":").append(LmsCore.q(activeProf())).append(",\"list\":[");
        List<LmsCore.Prof> l = profs();
        for (int i = 0; i < l.size(); i++) { LmsCore.Prof p = l.get(i); if (i > 0) b.append(','); b.append("{\"id\":").append(LmsCore.q(p.id)).append(",\"name\":").append(LmsCore.q(p.name)).append(",\"c\":").append(p.color).append('}'); }
        long wait = Math.max(0, prefs.getLong("lockUntil", 0) - System.currentTimeMillis());
        return b.append("],\"lock\":").append(prefs.contains("lock")).append(",\"wait\":").append(wait).append(",\"max\":").append(LmsCore.PROF_MAX).append('}').toString();
    }
    /** the parent lock: no lock, a one-time pass from prof.check (2 minutes), or the PIN itself; wrong PINs make it wait */
    private String gate(JSONObject a) {
        String stored = prefs.getString("lock", null);
        if (stored == null) return null;
        String tk = a.optString("ticket");
        if (!tk.isEmpty() && LmsCore.keyOk(tk, ticket) && System.currentTimeMillis() - ticketAt < 120_000L) { ticket = ""; return null; }
        if (a.optString("pin").isEmpty()) return "{\"ok\":false,\"err\":\"pin\",\"wait\":0}";   // the page asks the parent first (not a wrong try)
        long until = prefs.getLong("lockUntil", 0);
        if (System.currentTimeMillis() < until) return "{\"ok\":false,\"err\":\"wait\",\"wait\":" + (until - System.currentTimeMillis()) + "}";
        if (LmsCore.pinOk(a.optString("pin"), stored)) { prefs.edit().putInt("lockFails", 0).putLong("lockUntil", 0).apply(); return null; }
        int f = prefs.getInt("lockFails", 0) + 1; long w = LmsCore.lockWaitMs(f);
        prefs.edit().putInt("lockFails", f).putLong("lockUntil", w > 0 ? System.currentTimeMillis() + w : 0).apply();
        return "{\"ok\":false,\"err\":\"pin\",\"wait\":" + w + "}";
    }
    private void profiles(String id, String cmd, JSONObject a) {
        List<LmsCore.Prof> l = profs();
        switch (cmd) {
            case "prof.list": reply(id, profJson()); return;
            case "prof.check": {
                String g = gate(a); if (g != null) { reply(id, g); return; }
                byte[] k = new byte[16]; RND.nextBytes(k); ticket = ShareCore.hex(k); ticketAt = System.currentTimeMillis();
                reply(id, "{\"ok\":true,\"ticket\":" + LmsCore.q(ticket) + "}"); return;
            }
            case "prof.add": {
                String g = gate(a); if (g != null) { reply(id, g); return; }
                String n = LmsCore.profName(a.optString("name")); if (n == null) { reply(id, "{\"ok\":false,\"err\":\"name\"}"); return; }
                if (l.size() >= LmsCore.PROF_MAX) { reply(id, "{\"ok\":false,\"err\":\"max\"}"); return; }
                String pid; do pid = LmsCore.newProfId(RND); while (findProf(l, pid) != null);
                l.add(new LmsCore.Prof(pid, n, l.size() % 8));
                prefs.edit().putString("prof.list", LmsCore.profsEncode(l)).commit();
                reply(id, profJson().replaceFirst("\\{", "{\"added\":" + LmsCore.q(pid) + ",")); return;
            }
            case "prof.rename": {
                LmsCore.Prof p = findProf(l, a.optString("id")); String n = LmsCore.profName(a.optString("name"));
                if (p == null || n == null) { reply(id, "{\"ok\":false,\"err\":\"name\"}"); return; }
                if (!p.id.equals(activeProf())) { String g = gate(a); if (g != null) { reply(id, g); return; } }   // only the child shown now renames themself freely
                p.name = n; prefs.edit().putString("prof.list", LmsCore.profsEncode(l)).commit(); reply(id, profJson()); return;
            }
            case "prof.switch": {
                LmsCore.Prof p = findProf(l, a.optString("id")); if (p == null) { reply(id, "{\"ok\":false,\"err\":\"id\"}"); return; }
                if (p.id.equals(activeProf())) { reply(id, profJson()); return; }
                String g = gate(a); if (g != null) { reply(id, g); return; }
                swapSession(p.id, false, () -> reply(id, profJson())); return;
            }
            case "prof.remove": {
                // the child shown now, after the page signed them out (their data on the device is gone by then); the first
                // child of the phone stays (it can be renamed)
                String cur = activeProf();
                if (!cur.equals(a.optString("id")) || cur.equals("p0")) { reply(id, "{\"ok\":false,\"err\":\"id\"}"); return; }
                String g = gate(a); if (g != null) { reply(id, g); return; }
                List<LmsCore.Prof> rest = new ArrayList<>(); for (LmsCore.Prof p : l) if (!p.id.equals(cur)) rest.add(p);
                prefs.edit().putString("prof.list", LmsCore.profsEncode(rest)).remove("prof.ck." + cur).commit();
                LmsNotify.dropProfile(this, cur);
                swapSession(rest.get(0).id, true, () -> reply(id, profJson())); return;
            }
            case "prof.lock": {
                String g = gate(a); if (g != null) { reply(id, g); return; }
                if (a.optBoolean("off")) { prefs.edit().remove("lock").putInt("lockFails", 0).putLong("lockUntil", 0).commit(); reply(id, profJson()); return; }
                String np = a.optString("newPin"); if (!LmsCore.pinValid(np)) { reply(id, "{\"ok\":false,\"err\":\"newpin\"}"); return; }
                prefs.edit().putString("lock", LmsCore.pinMake(np, RND)).putInt("lockFails", 0).putLong("lockUntil", 0).commit();
                reply(id, profJson()); return;
            }
            default: reply(id, "{\"error\":\"unknown\"}");
        }
    }
    private static LmsCore.Prof findProf(List<LmsCore.Prof> l, String pid) { for (LmsCore.Prof p : l) if (p.id.equals(pid)) return p; return null; }
    /**
     * the LMS sign-in of one child for another: the session cookie of the child shown now is kept for them in the app's
     * private settings (dropped when they were removed), the other child's comes back, and the page (which moved its own
     * saved things) loads again. Nothing else of the web view is shared between them (duet-app.js keeps each child's data
     * in their own store).
     */
    private void swapSession(String to, boolean dropCurrent, Runnable then) {
        String from = activeProf();
        ui.post(() -> {
            CookieManager cm = CookieManager.getInstance();
            String cur = LmsCore.cookieValue(cm.getCookie(LmsCore.BASE), LmsCore.SESSION_COOKIE);
            SharedPreferences.Editor e = prefs.edit();
            if (dropCurrent || cur == null) e.remove("prof.ck." + from); else e.putString("prof.ck." + from, cur);
            String next = prefs.getString("prof.ck." + to, null);
            e.putString("prof.active", to).commit();
            cm.setCookie(LmsCore.BASE, LmsCore.cookieClear(), (v1) -> {
                Runnable done = () -> { cm.flush(); bg.execute(then); };
                if (next != null && LmsCore.cookieValue(LmsCore.SESSION_COOKIE + "=" + next, LmsCore.SESSION_COOKIE) != null) cm.setCookie(LmsCore.BASE, LmsCore.cookieSet(next), (v2) -> done.run());
                else done.run();
            });
        });
    }

    /* ---------------- Build 24: classroom share ---------------- */
    private void classShare(String id, String cmd, JSONObject a) {
        try {
            switch (cmd) {
                case "share.start": {
                    JSONArray u = a.optJSONArray("urls"); List<String> l = new ArrayList<>(); if (u != null) for (int i = 0; i < u.length() && i < ShareCore.MAX_FILES; i++) l.add(u.optString(i));
                    String st = share.start(a.optString("c"), a.optString("t"), l); keepOn(true); reply(id, st); return;
                }
                case "share.status": reply(id, share.status()); return;
                case "share.stop": share.stop("teacher"); keepOn(false); reply(id, "{\"on\":false}"); return;
                case "share.find": reply(id, "{\"list\":" + share.find(Math.max(1500, Math.min(8000, a.optLong("ms", 5000)))) + "}"); return;
                case "share.join": {
                    ShareCore.Remote r = share.join(a.optString("host"), a.optInt("port"), a.optString("code"));
                    StringBuilder b = new StringBuilder("{\"ok\":true,\"sid\":").append(LmsCore.q(r.m.sid)).append(",\"c\":").append(LmsCore.q(r.m.course)).append(",\"t\":").append(LmsCore.q(r.m.title)).append(",\"files\":[");
                    for (int i = 0; i < r.m.items.size(); i++) { ShareCore.Item it = r.m.items.get(i); if (i > 0) b.append(','); b.append("{\"u\":").append(LmsCore.q(it.url)).append(",\"z\":").append(it.size).append('}'); }
                    reply(id, b.append("]}").toString()); return;
                }
                case "share.leave": share.leave(); reply(id, "{\"ok\":true}"); return;
                default: reply(id, "{\"error\":\"unknown\"}");
            }
        } catch (IOException e) {
            String m = e.getMessage() == null ? "" : e.getMessage();
            reply(id, "{\"ok\":false,\"err\":" + LmsCore.q(m.matches("code|proof|busy|nothing|addr|list|http") ? m : "net") + "}");
        } catch (InterruptedException e) { reply(id, "{\"ok\":false,\"err\":\"net\"}"); }
    }

    /** a small file the page made itself (a class report as CSV: a blob of at most 10 MB) into the phone's Downloads */
    private void save(String id, JSONObject a) {
        String b = a.optString("b64");
        if (b.length() > MAX_BLOB_B64) { reply(id, "{\"ok\":false,\"err\":\"big\"}"); return; }
        byte[] data = Base64.decode(b, Base64.DEFAULT);
        String name = LmsCore.safeName(a.optString("name"));
        toDownloads(id, name, LmsCore.saveMime(a.optString("mime"), name), new ByteArrayInputStream(data), data.length);
    }

    /** a file of the LMS (a handed-in PDF, a lesson guide, a report the server makes): fetched by the app itself with the
     *  page's sign-in cookie and streamed to the file (never through the page's memory); from the device when downloaded */
    private void saveUrl(String id, JSONObject a) {
        String url = LmsCore.key(a.optString("url"));
        if (!url.startsWith(LmsCore.ORIGIN + "/")) { reply(id, "{\"ok\":false,\"err\":\"bad\"}"); return; }
        String given = a.optString("name"), last = lastSegment(url);
        LmsStore.Entry e = store.get(url);
        if (e != null) {
            String name = LmsCore.safeName(given.isEmpty() ? last : given);
            try (InputStream in = new FileInputStream(store.fileOf(e))) { toDownloads(id, name, LmsCore.saveMime(e.type, name), in, store.fileOf(e).length()); }
            catch (IOException x) { reply(id, "{\"ok\":false,\"err\":\"write\"}"); }
            return;
        }
        if (!online) { reply(id, "{\"ok\":false,\"err\":\"offline\"}"); return; }
        HttpURLConnection c = null;
        try {
            c = lmsGet(url);
            int code = c.getResponseCode();
            if (code != 200) { reply(id, "{\"ok\":false,\"err\":" + LmsCore.q(code == 401 || code == 403 ? "login" : "http") + "}"); return; }
            String name = LmsCore.safeName(!given.isEmpty() ? given : !LmsCore.dispositionName(c.getHeaderField("Content-Disposition")).isEmpty() ? LmsCore.dispositionName(c.getHeaderField("Content-Disposition")) : last);
            long len = c.getContentLengthLong();
            if (len > MAX_SAVE) { reply(id, "{\"ok\":false,\"err\":\"big\"}"); return; }
            try (InputStream in = c.getInputStream()) { toDownloads(id, name, LmsCore.saveMime(c.getContentType(), name), in, len); }
        } catch (IOException x) { reply(id, "{\"ok\":false,\"err\":\"net\"}"); }
        finally { if (c != null) c.disconnect(); }
    }
    private static String lastSegment(String url) {
        String p = url; int q = p.indexOf('?'); if (q >= 0) p = p.substring(0, q);
        p = p.substring(p.lastIndexOf('/') + 1);
        try { p = java.net.URLDecoder.decode(p.replace("+", "%2B"), "UTF-8"); } catch (Exception ignored) { /* as it is */ }
        return p.isEmpty() ? "DUET-STEM-file" : p;
    }
    /** a GET to the LMS with this app's sign-in (the web view's cookie for duetpower.in); never follows a redirect */
    private HttpURLConnection lmsGet(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(20000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(false); c.setUseCaches(false);
        String ck = CookieManager.getInstance().getCookie(url); if (ck != null && !ck.isEmpty()) c.setRequestProperty("Cookie", ck);
        c.setRequestProperty("User-Agent", webUa.isEmpty() ? userAgentTail() : webUa);
        return c;
    }
    private static long copy(InputStream in, OutputStream os, long max) throws IOException {
        byte[] buf = new byte[65536]; long n = 0; int k;
        while ((k = in.read(buf)) > 0) { n += k; if (n > max) throw new IOException("big"); os.write(buf, 0, k); }
        return n;
    }
    private static boolean full(Exception e) { String m = e.getMessage(); return m != null && (m.contains("ENOSPC") || m.contains("No space left")); }

    /** into Downloads/DUET STEM (Android 10+, no permission needed); on Android 8–9 the person picks where */
    private void toDownloads(String id, String name, String mime, InputStream in, long len) {
        if (len > 0 && getCacheDir().getUsableSpace() < len + LmsStore.RESERVE) { reply(id, "{\"ok\":false,\"err\":\"space\"}"); return; }
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/DUET STEM"); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) { reply(id, "{\"ok\":false,\"err\":\"write\"}"); return; }
            try (OutputStream os = getContentResolver().openOutputStream(u)) { copy(in, os, MAX_SAVE); }
            catch (Exception e) { getContentResolver().delete(u, null, null); reply(id, "{\"ok\":false,\"err\":\"" + (full(e) ? "space" : "big".equals(e.getMessage()) ? "big" : "write") + "\"}"); return; }
            v.clear(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); getContentResolver().update(u, v, null, null);
            reply(id, "{\"ok\":true,\"name\":" + LmsCore.q(name) + ",\"uri\":" + LmsCore.q(u.toString()) + "}");
            return;
        }
        // Android 8–9: the file waits in the app's cache, keyed by its request, until the person has picked where it goes
        File d = new File(getCacheDir(), "save"); d.mkdirs();
        File f = new File(d, "s-" + Long.toHexString(System.nanoTime()) + "-" + Integer.toHexString(id.hashCode() & 0xffff) + ".bin");
        try (OutputStream os = new FileOutputStream(f)) { copy(in, os, MAX_SAVE); }
        catch (Exception e) { f.delete(); reply(id, "{\"ok\":false,\"err\":\"" + (full(e) ? "space" : "write") + "\"}"); return; }
        synchronized (saveQLock) { LmsCore.SaveQ q = LmsCore.SaveQ.parse(prefs.getString("saveq", "")); q.add(id, f.getName(), name, mime); prefs.edit().putString("saveq", q.text()).commit(); }
        myIds.add(id);
        ui.post(this::nextPicker);
    }
    private void nextPicker() {
        if (pickerOpen || isFinishing() || isDestroyed()) return;
        LmsCore.SaveQ.Item h; synchronized (saveQLock) { h = LmsCore.SaveQ.parse(prefs.getString("saveq", "")).head(); }
        if (h == null) return;
        pickerOpen = true;
        try { createDoc.launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(h.mime.isEmpty() ? "application/octet-stream" : h.mime).putExtra(Intent.EXTRA_TITLE, h.name)); }
        catch (Exception e) { pickerOpen = false; finishSave(null); }
    }
    /** the picker answered (null: cancelled): the first waiting file goes there, then the next one is asked for */
    private void finishSave(Uri u) {
        LmsCore.SaveQ.Item h;
        synchronized (saveQLock) { LmsCore.SaveQ q = LmsCore.SaveQ.parse(prefs.getString("saveq", "")); h = q.pop(); prefs.edit().putString("saveq", q.text()).commit(); }
        if (h == null) return;
        File f = new File(new File(getCacheDir(), "save"), h.file);
        boolean asked = myIds.remove(h.id);          // false: the page that asked is gone (the screen was made again)
        // an answer goes only to the page that asked: after the screen was made again a new page counts its
        // requests from the start, so an old id could be one of its own
        if (u == null) { f.delete(); if (asked) reply(h.id, "{\"ok\":false,\"err\":\"cancel\"}"); ui.post(this::nextPicker); return; }
        Runnable job = () -> {
            boolean ok;
            try (InputStream in = new FileInputStream(f); OutputStream os = getContentResolver().openOutputStream(u)) { copy(in, os, Long.MAX_VALUE); ok = true; } catch (Exception e) { ok = false; }
            f.delete();
            if (asked) reply(h.id, ok ? "{\"ok\":true,\"name\":" + LmsCore.q(h.name) + ",\"uri\":" + LmsCore.q(u.toString()) + "}" : "{\"ok\":false,\"err\":\"write\"}");
            boolean done = ok;
            ui.post(() -> { if (!asked) Toast.makeText(this, (done ? w("nSaved", R.string.lms_saved) : w("nNotSaved", R.string.lms_not_saved)), Toast.LENGTH_SHORT).show(); nextPicker(); });
        };
        try { bg.execute(job); } catch (Exception e) { new Thread(job, "duet-save").start(); }
    }

    /** a PDF / photo / video of the LMS opened with a tap: shown by the phone's own viewer app through this app's file
     *  provider – from the device when the lesson is downloaded, else fetched once into the app's cache */
    private void openUrl(String id, JSONObject a) {
        String url = LmsCore.key(a.optString("url"));
        if (!url.startsWith(LmsCore.ORIGIN + "/")) { reply(id, "{\"ok\":false,\"err\":\"bad\"}"); return; }
        File f; String type;
        LmsStore.Entry e = store.get(url);
        if (e != null) { f = store.fileOf(e); type = LmsCore.saveMime(e.type, url); }
        else {
            if (!online) { reply(id, "{\"ok\":false,\"err\":\"offline\"}"); return; }
            File d = new File(getCacheDir(), "view"); d.mkdirs();
            f = new File(d, LmsStore.sha1(url) + LmsStore.ext(url));
            HttpURLConnection c = null;
            try {
                c = lmsGet(url);
                int code = c.getResponseCode();
                if (code != 200) { reply(id, "{\"ok\":false,\"err\":" + LmsCore.q(code == 401 || code == 403 ? "login" : "http") + "}"); return; }
                long len = c.getContentLengthLong();
                if (len > MAX_SAVE || (len > 0 && d.getUsableSpace() < len + LmsStore.RESERVE)) { reply(id, "{\"ok\":false,\"err\":\"space\"}"); return; }
                try (InputStream in = c.getInputStream(); OutputStream os = new FileOutputStream(f)) { copy(in, os, MAX_SAVE); }
                type = LmsCore.saveMime(c.getContentType(), url);
            } catch (Exception x) { f.delete(); reply(id, "{\"ok\":false,\"err\":\"" + (full(x) ? "space" : "net") + "\"}"); return; }
            finally { if (c != null) c.disconnect(); }
        }
        Uri u;
        try { u = FileProvider.getUriForFile(this, getPackageName() + ".files", f); } catch (Exception x) { reply(id, "{\"ok\":false,\"err\":\"bad\"}"); return; }
        String t = type;
        ui.post(() -> {
            try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, t).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); }
            catch (ActivityNotFoundException x) { Toast.makeText(this, w("nNoApp", R.string.lms_no_app), Toast.LENGTH_SHORT).show(); }
        });
        reply(id, "{\"ok\":true,\"how\":" + LmsCore.q(e != null ? "device" : "net") + "}");
    }

    /* ---------------- life cycle ---------------- */
    private final Runnable pauseTimers = () -> { if (web != null) web.pauseTimers(); };
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); ui.postDelayed(pauseTimers, 8000); }   // a few seconds for the page to send what it counted
    @Override protected void onResume() {
        super.onResume(); ui.removeCallbacks(pauseTimers);
        if (web != null) { web.onResume(); web.resumeTimers(); }
        boolean o = online; readNet(); event("net", "{\"online\":" + online + ",\"unmetered\":" + unmetered + "}"); event("resume", "{}");
        if (online && !o) store.kick();
    }
    @Override protected void onDestroy() {
        store.dropListener(dlListener);                    // the store stays (one per app); this screen lets go of it
        // review r1: always – a screen made again starts no share of its own, so the old server and its DNS-SD name never
        // stay behind until the idle time-out
        if (share != null) { LmsShare sh = share; new Thread(() -> sh.stop("away"), "duet-share-stop").start(); }
        try { if (netCb != null) cm.unregisterNetworkCallback(netCb); } catch (Exception ignored) { /* gone */ }
        if (web != null) { web.loadUrl("about:blank"); root.removeView(web); web.destroy(); web = null; }
        bg.shutdown();
        super.onDestroy();
    }
}
