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

import java.io.File;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * The DUET STEM LMS app: the live LMS (https://duetpower.in/lms/) in a web view, with its front end and the lessons a
 * person downloaded answered from the device (LmsServer), so it opens and teaches with no internet. The page's layer
 * (duet-app.js) talks to this activity through "DuetNative": downloads, network state, saving files, printing, links.
 * No analytics, no ads, no permissions beyond the internet and network state (the camera for "hand in a photo" is
 * the phone's own camera app, which needs no permission here).
 */
public class LmsActivity extends ComponentActivity {
    private WebView web;
    private FrameLayout root;
    private LmsServer server;
    private LmsStore store;
    private SharedPreferences prefs;
    private ConnectivityManager cm;
    private ConnectivityManager.NetworkCallback netCb;
    private volatile boolean online = true, unmetered = true;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService bg = Executors.newFixedThreadPool(2);
    private View fullView; private WebChromeClient.CustomViewCallback fullCb;
    private ValueCallback<Uri[]> pickCb; private Uri cameraUri;
    private long lastBack;
    private String pendingSaveId; private byte[] pendingSave;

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
        String id = pendingSaveId; byte[] data = pendingSave; pendingSaveId = null; pendingSave = null;
        if (id == null) return;
        Uri u = r.getResultCode() == RESULT_OK && r.getData() != null ? r.getData().getData() : null;
        if (u == null) { reply(id, "{\"ok\":false,\"err\":\"cancel\"}"); return; }
        bg.execute(() -> { try (OutputStream os = getContentResolver().openOutputStream(u)) { os.write(data); reply(id, "{\"ok\":true,\"uri\":" + LmsCore.q(u.toString()) + "}"); } catch (Exception e) { reply(id, "{\"ok\":false,\"err\":\"write\"}"); } });
    });

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        prefs = getSharedPreferences("lms", MODE_PRIVATE);
        cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        readNet();
        store = new LmsStore(new File(getFilesDir(), "offline"), new LmsStore.Net() {
            @Override public boolean online() { return online; }
            @Override public boolean unmetered() { return unmetered; }
        }, userAgentTail());
        store.wifiOnly = prefs.getBoolean("wifiOnly", true);
        store.setListener((json) -> event("dl", json));
        server = new LmsServer(this, store);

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
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.addJavascriptInterface(new Bridge(), "DuetNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return server.serve(r); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (LmsCore.isLmsPage(u) || u.startsWith(LmsCore.BASE + "api/") || u.startsWith("about:")) return false;
                openOut(u); return true;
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
            // a file the LMS sends as a download (a handed-in PDF, a report): the page saves it with its sign-in
            if (url.startsWith(LmsCore.ORIGIN + "/")) web.evaluateJavascript("window.DuetApp&&DuetApp._download(" + LmsCore.q(url) + ")", null);
            else openOut(url);
        });
        web.loadUrl(LmsCore.START);   // always a fresh start (a restored web view can come back blank)

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { back(); }
        });
        watchNet();
        // newer LMS front end in the background (from the next start), only on Wi-Fi unless the person allowed mobile data
        Thread t = new Thread(() -> {
            Updater.cleanup(getApplicationContext());
            try { Thread.sleep(20000); } catch (InterruptedException e) { return; }
            if (online && (unmetered || !store.wifiOnly)) Updater.run(getApplicationContext());
        }, "duet-update");
        t.setPriority(Thread.MIN_PRIORITY); t.start();
        store.kick();
    }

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
            lastBack = now; Toast.makeText(this, getString(R.string.lms_back_again), Toast.LENGTH_SHORT).show();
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
            Intent ch = Intent.createChooser(get, getString(R.string.lms_choose));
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
        catch (ActivityNotFoundException e) { Toast.makeText(this, getString(R.string.lms_no_browser), Toast.LENGTH_SHORT).show(); }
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
        @JavascriptInterface public String info() {
            return "{\"platform\":\"android\",\"app\":" + LmsCore.q(BuildConfig.VERSION_NAME) + ",\"vc\":" + BuildConfig.VERSION_CODE + ",\"online\":" + online + ",\"unmetered\":" + unmetered
                + ",\"wifiOnly\":" + store.wifiOnly + ",\"zoom\":" + prefs.getInt("zoom", 100) + ",\"api\":" + Build.VERSION.SDK_INT + ",\"tv\":" + isTv() + "}";
        }
        // every frame of the page can see this object (Android's rule), so each call must carry the key that only the
        // LMS page itself received with index.html (LmsServer): a video or 3D site in a frame cannot use it
        @JavascriptInterface public void post(String key, String id, String cmd, String args) {
            if (key == null || !java.security.MessageDigest.isEqual(key.getBytes(), server.key.getBytes())) return;
            if (id == null || cmd == null || id.length() > 40) return;
            bg.execute(() -> {
                try { handle(id, cmd, args == null || args.length() > 60_000_000 ? new JSONObject() : new JSONObject(args)); }
                catch (Exception e) { reply(id, "{\"error\":" + LmsCore.q(e.getMessage() == null ? "error" : e.getMessage()) + "}"); }
            });
        }
    }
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
                store.enqueue(a.optString("id"), a.optString("title"), d == null ? "{}" : d.toString(), l, a.optBoolean("mobile"));
                reply(id, "{\"ok\":true}"); return;
            }
            case "stop": store.stop(a.optString("id")); reply(id, "{\"ok\":true}"); return;
            case "del": { JSONArray ids = a.optJSONArray("ids"); List<String> l = new ArrayList<>(); if (ids != null) for (int i = 0; i < ids.length(); i++) l.add(ids.optString(i)); reply(id, "{\"ok\":true,\"freed\":" + store.delete(l) + "}"); return; }
            case "set": {
                SharedPreferences.Editor e = prefs.edit();
                if (a.has("wifiOnly")) { store.wifiOnly = a.optBoolean("wifiOnly", true); e.putBoolean("wifiOnly", store.wifiOnly); store.kick(); }
                if (a.has("zoom")) { int z = Math.max(80, Math.min(200, a.optInt("zoom", 100))); e.putInt("zoom", z); ui.post(() -> { if (web != null) web.getSettings().setTextZoom(z); }); }
                e.apply(); reply(id, "{\"ok\":true}"); return;
            }
            case "save": save(id, a); return;
            case "openFile": {
                String u = a.optString("uri");
                if (!u.startsWith("content://")) { reply(id, "{\"ok\":false}"); return; }
                ui.post(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse(u), getContentResolver().getType(Uri.parse(u))).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); } catch (Exception ex) { Toast.makeText(this, getString(R.string.lms_no_app), Toast.LENGTH_SHORT).show(); } });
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
            default: reply(id, "{\"error\":\"unknown\"}");
        }
    }

    /** a file from the page (a class report, a handed-in file) into the phone's Downloads */
    private void save(String id, JSONObject a) throws Exception {
        byte[] data = Base64.decode(a.optString("b64"), Base64.DEFAULT);
        String name = LmsCore.safeName(a.optString("name")), mime = a.optString("mime", "application/octet-stream");
        if (mime.isEmpty() || mime.length() > 100) mime = LmsCore.mime(name);
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/DUET STEM"); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) { reply(id, "{\"ok\":false,\"err\":\"write\"}"); return; }
            try (OutputStream os = getContentResolver().openOutputStream(u)) { os.write(data); }
            catch (Exception e) { getContentResolver().delete(u, null, null); reply(id, "{\"ok\":false,\"err\":\"" + (e.getMessage() != null && e.getMessage().contains("ENOSPC") ? "space" : "write") + "\"}"); return; }
            v.clear(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); getContentResolver().update(u, v, null, null);
            reply(id, "{\"ok\":true,\"name\":" + LmsCore.q(name) + ",\"uri\":" + LmsCore.q(u.toString()) + "}");
        } else {
            String m = mime;
            ui.post(() -> {
                pendingSaveId = id; pendingSave = data;
                try { createDoc.launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(m).putExtra(Intent.EXTRA_TITLE, name)); }
                catch (Exception e) { pendingSaveId = null; pendingSave = null; reply(id, "{\"ok\":false,\"err\":\"write\"}"); }
            });
        }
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
        try { if (netCb != null) cm.unregisterNetworkCallback(netCb); } catch (Exception ignored) { /* gone */ }
        if (web != null) { web.loadUrl("about:blank"); root.removeView(web); web.destroy(); web = null; }
        bg.shutdown();
        super.onDestroy();
    }
}
