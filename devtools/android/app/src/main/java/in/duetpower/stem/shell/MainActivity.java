package in.duetpower.stem.shell;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.content.ClipData;
import android.print.PrintAttributes;
import android.print.PrintManager;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.ContextCompat;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/** One full-screen web view showing the DUET STEM app that ships inside this install: no internet needed. */
public class MainActivity extends ComponentActivity {
    private WebView web;
    private ContentServer server;
    private PermissionRequest pendingCam;
    private volatile boolean vrBox; // the page is in VR box mode: the volume buttons press instead of changing the volume
    // DUET Jugnu (app.properties io=true): the page's "choose a file" buttons, its downloads and printing use Android's own
    // file picker, "save to" screen and print screen – no storage permission, nothing leaves the phone by itself
    private ValueCallback<Uri[]> pendingFiles;
    private final ActivityResultLauncher<Intent> pickFiles = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), (r) -> {
        ValueCallback<Uri[]> cb = pendingFiles; pendingFiles = null; if (cb == null) return;
        Uri[] out = null; Intent d = r.getData();
        if (r.getResultCode() == RESULT_OK && d != null) {
            ClipData c = d.getClipData();
            if (c != null && c.getItemCount() > 0) { out = new Uri[c.getItemCount()]; for (int i = 0; i < out.length; i++) out[i] = c.getItemAt(i).getUri(); }
            else if (d.getData() != null) out = new Uri[]{d.getData()};
        }
        cb.onReceiveValue(out); // null: the student closed the picker
    });
    private final java.util.Map<String, java.io.File> saving = new java.util.concurrent.ConcurrentHashMap<>();
    private final java.util.Map<String, String[]> savingAs = new java.util.concurrent.ConcurrentHashMap<>(); // token -> {name, MIME type}
    private String pendingSave; private String pendingSaveName;
    private final ActivityResultLauncher<Intent> saveFile = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), (r) -> {
        String token = pendingSave, name = pendingSaveName; pendingSave = null; pendingSaveName = null; if (token == null) return;
        java.io.File f = saving.remove(token); boolean ok = false, cancelled = true;
        Uri to = r.getData() == null ? null : r.getData().getData();
        if (r.getResultCode() == RESULT_OK && to != null && f != null) {
            cancelled = false;
            try (java.io.InputStream in = new java.io.FileInputStream(f); java.io.OutputStream os = getContentResolver().openOutputStream(to, "wt")) {
                if (os != null) { byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) os.write(b, 0, n); ok = true; }
            } catch (Exception e) { ok = false; }
        }
        if (f != null) f.delete();
        savedEvent(ok, cancelled, name);
    });
    // the camera for "Camera AR": Android asks the student once; the page gets the camera only after that
    private final ActivityResultLauncher<String> askCamera = registerForActivityResult(new ActivityResultContracts.RequestPermission(), (ok) -> {
        PermissionRequest r = pendingCam; pendingCam = null; if (r == null) return;
        if (ok) r.grant(CamRule.grant()); else r.deny(); // refused: the page keeps its 3D model and says how to allow it
    });

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        server = new ContentServer(this);
        // half-made downloads of an earlier run (the app was closed while Android's "save to" screen was open) go
        java.io.File[] old = new java.io.File(getCacheDir(), "saving").listFiles(); if (old != null) for (java.io.File f : old) f.delete();
        // a phone with USB debugging switched on (a developer's test phone) lets a computer measure the 3D inside the app
        // (Chrome DevTools: frame rate, memory, errors); students' phones normally have it off
        try { if (android.provider.Settings.Global.getInt(getContentResolver(), android.provider.Settings.Global.ADB_ENABLED, 0) == 1) WebView.setWebContentsDebuggingEnabled(true); } catch (Exception ignored) { /* setting not readable */ }
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor(BuildConfig.BG));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        web.addJavascriptInterface(new Bridge(), "DuetNative");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(() -> {
                    // only our own pages (https://appassets…), only the video (CamRule); Android asks the student the first time
                    if (!CamRule.allow(r.getResources(), r.getOrigin().getScheme(), r.getOrigin().getHost(), ContentServer.HOST)) { r.deny(); return; }
                    if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(CamRule.grant());
                    else { if (pendingCam != null) pendingCam.deny(); pendingCam = r; askCamera.launch(Manifest.permission.CAMERA); }
                });
            }
            // <input type=file>: Android's own picker (pictures and sounds filtered by type, projects show every file)
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (!BuildConfig.IO) return false;
                if (pendingFiles != null) pendingFiles.onReceiveValue(null);
                pendingFiles = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                String[] m = FileTypes.mimes(p.getAcceptTypes()); if (m.length > 0) i.putExtra(Intent.EXTRA_MIME_TYPES, m);
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { pickFiles.launch(i); } catch (Exception e) { pendingFiles = null; cb.onReceiveValue(null); }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (ContentServer.HOST.equals(r.getUrl().getHost())) return server.serve(r);
                // DUET Jugnu (netAllow): the page reaches no other website except the DUET STEM code register (NetRule)
                if (!NetRule.allowed(r.getUrl().toString(), ContentServer.HOST, BuildConfig.NET_ALLOW)) return ContentServer.blocked();
                return null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (Links.kind(u, ContentServer.HOST) == Links.IN_APP) return false;
                openOutside(u);
                return true; // never inside the web view: mail, phone, other web pages and app links go to the phone (Links)
            }
        });
        setContentView(web);
        hideBars();
        web.loadUrl(ContentServer.START); // always a fresh start (a restored web view can come back blank)
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { if (web.canGoBack()) web.goBack(); else finish(); }
        });
        // look for newer lessons in the background; they are used from the next start
        // first the folders of older updates go (never one the app reads), then, once the app has started, the check
        Thread t = new Thread(() -> { Updater.cleanup(getApplicationContext()); if (!BuildConfig.UPDATES) return; try { Thread.sleep(20000); } catch (InterruptedException e) { return; } Updater.run(getApplicationContext()); }, "duet-update");
        t.setPriority(Thread.MIN_PRIORITY); t.start();
    }

    /** a link that leaves the app (Links.java says which kind): the phone's mail app, dialler or browser – nothing else */
    private void openOutside(String url) {
        int k = Links.kind(url, ContentServer.HOST);
        try {
            Intent i;
            switch (k) {
                case Links.MAIL: i = new Intent(Intent.ACTION_SENDTO, Uri.parse(url)); break;   // e.g. the code screen's help e-mail
                case Links.PHONE: i = new Intent(Intent.ACTION_DIAL, Uri.parse(url)); break;    // the number is shown, never called by itself
                case Links.WEB: i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE); break;
                default: return; // intent:, javascript:, file:, content:, data:, blob:, market: … are ignored
            }
            startActivity(i);
        } catch (ActivityNotFoundException | SecurityException e) { /* no mail app, dialler or browser on this device */ }
    }

    private void hideBars() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.hide(WindowInsetsCompat.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (vrBox && web != null && (k == KeyEvent.KEYCODE_VOLUME_UP || k == KeyEvent.KEYCODE_VOLUME_DOWN)) {
            if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) {
                String key = k == KeyEvent.KEYCODE_VOLUME_UP ? "AudioVolumeUp" : "AudioVolumeDown";
                web.evaluateJavascript("dispatchEvent(new KeyboardEvent('keydown',{key:'" + key + "',code:'" + key + "'}))", null);
            }
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    /** tells the page how a save to the device ended (src/app-gate/android.js shows it in the app's language) */
    private void savedEvent(boolean ok, boolean cancelled, String name) {
        if (web == null) return;
        String n = org.json.JSONObject.quote(name == null ? "" : name);
        web.evaluateJavascript("dispatchEvent(new CustomEvent('duet-native-save',{detail:{ok:" + ok + ",cancelled:" + (cancelled && !ok) + ",name:" + n + "}}))", null);
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) { super.onWindowFocusChanged(hasFocus); if (hasFocus) hideBars(); }
    @Override protected void onPause() { super.onPause(); web.onPause(); web.pauseTimers(); }   // in the background: no 3D, no timers
    @Override protected void onResume() { super.onResume(); web.onResume(); web.resumeTimers(); }
    @Override protected void onDestroy() {
        if (web != null) { web.loadUrl("about:blank"); if (web.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup) web.getParent()).removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }

    /** lets the page know it runs inside the Android app */
    final class Bridge {
        @JavascriptInterface public String platform() { return "android"; }
        @JavascriptInterface public String version() { return BuildConfig.VERSION_NAME; }
        @JavascriptInterface public void vrMode(boolean on) { vrBox = on; }
        // this device for the school-code register: the system's id for this app (it stays the same after a reinstall),
        // hashed so the id itself never leaves the device
        @JavascriptInterface public String deviceId() {
            try {
                String a = android.provider.Settings.Secure.getString(getContentResolver(), android.provider.Settings.Secure.ANDROID_ID);
                if (a == null || a.isEmpty()) return "";
                byte[] d = java.security.MessageDigest.getInstance("SHA-256").digest(("duet-device|" + a).getBytes(java.nio.charset.StandardCharsets.UTF_8));
                StringBuilder b = new StringBuilder(); for (int i = 0; i < 16; i++) b.append(String.format("%02x", d[i])); return b.toString();
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public String deviceName() { return (android.os.Build.MANUFACTURER + " " + android.os.Build.MODEL).trim(); }
        // Solar System 360 shows "AR · Place on your floor" (it opens the lab's web page in Chrome: WebXR with ARCore) only
        // when Chrome is on the phone and switched on (AndroidManifest.xml <queries> lets the app see that one package)
        @JavascriptInterface public boolean hasChrome() {
            try { return getPackageManager().getApplicationInfo("com.android.chrome", 0).enabled; } catch (Exception e) { return false; }
        }
        // AR on the floor needs Chrome (WebXR with ARCore); another browser only if Chrome is missing
        @JavascriptInterface public void openChrome(String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                try { startActivity(new Intent(i).setPackage("com.android.chrome")); }
                catch (Exception e) { try { startActivity(i); } catch (Exception ignored) { /* no browser */ } }
            });
        }
        // DUET Jugnu (io=true): a download of the page, in parts (base64), then Android's "save to" screen
        @JavascriptInterface public String saveStart(String name, String mime) {
            if (!BuildConfig.IO) return "";
            try {
                java.io.File dir = new java.io.File(getCacheDir(), "saving"); dir.mkdirs();
                String token = java.util.UUID.randomUUID().toString();
                java.io.File f = new java.io.File(dir, token);
                if (!f.createNewFile()) return "";
                saving.put(token, f); savingAs.put(token, new String[]{FileTypes.saveName(name), FileTypes.saveMime(mime)});
                return token;
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public boolean saveChunk(String token, String base64) {
            java.io.File f = token == null ? null : saving.get(token); if (f == null || base64 == null) return false;
            try (java.io.FileOutputStream o = new java.io.FileOutputStream(f, true)) {
                byte[] b = android.util.Base64.decode(base64, android.util.Base64.DEFAULT);
                if (f.length() + b.length > 512L * 1024 * 1024) return false;   // a project file is far smaller: something is wrong
                o.write(b); return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void saveEnd(String token) {
            java.io.File f = token == null ? null : saving.get(token); if (f == null) return;
            String[] nm = savingAs.remove(token); if (nm == null) nm = new String[]{"DUET Jugnu file", "application/octet-stream"};
            final String[] as = nm;
            runOnUiThread(() -> {
                if (pendingSave != null) { java.io.File old = saving.remove(pendingSave); if (old != null) old.delete(); }
                pendingSave = token; pendingSaveName = as[0];
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(as[1]).putExtra(Intent.EXTRA_TITLE, as[0]);
                try { saveFile.launch(i); } catch (Exception e) { pendingSave = null; saving.remove(token); f.delete(); savedEvent(false, false, as[0]); }
            });
        }
        // DUET Jugnu (io=true): window.print() – Android's print screen (a printer or "Save as PDF")
        @JavascriptInterface public void print(String title) {
            if (!BuildConfig.IO) return;
            runOnUiThread(() -> {
                try {
                    PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE); if (pm == null || web == null) return;
                    String job = (title == null || title.isEmpty() ? getString(R.string.app_name) : title).replaceAll("[\\p{Cntrl}]", "");
                    pm.print(job, web.createPrintDocumentAdapter(job), new PrintAttributes.Builder().build());
                } catch (Exception e) { /* no print service on this device */ }
            });
        }
        @JavascriptInterface public void openExternal(String url) {
            if (Links.kind(url, ContentServer.HOST) == Links.IN_APP) return; // (the app's own pages are opened by the page itself)
            runOnUiThread(() -> openOutside(url));
        }
    }
}
