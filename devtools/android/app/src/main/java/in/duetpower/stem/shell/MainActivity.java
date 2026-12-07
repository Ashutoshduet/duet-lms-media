package in.duetpower.stem.shell;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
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
    // the camera for "Camera AR": Android asks the student once; the page gets the camera only after that
    private final ActivityResultLauncher<String> askCamera = registerForActivityResult(new ActivityResultContracts.RequestPermission(), (ok) -> {
        PermissionRequest r = pendingCam; pendingCam = null; if (r == null) return;
        if (ok) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else r.deny();
    });

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        server = new ContentServer(this);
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
                    boolean cam = false; for (String res : r.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) cam = true;
                    if (!cam || !ContentServer.HOST.equals(r.getOrigin().getHost())) { r.deny(); return; } // only our own pages, only the camera
                    if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    else { if (pendingCam != null) pendingCam.deny(); pendingCam = r; askCamera.launch(Manifest.permission.CAMERA); }
                });
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (ContentServer.HOST.equals(r.getUrl().getHost())) return server.serve(r);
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

    /** a link that leaves the app (Links.java says which kind): the phone's mail app, dialler, browser or another app */
    private void openOutside(String url) {
        int k = Links.kind(url, ContentServer.HOST);
        try {
            Intent i;
            switch (k) {
                case Links.MAIL: i = new Intent(Intent.ACTION_SENDTO, Uri.parse(url)); break;   // e.g. the code screen's help e-mail
                case Links.PHONE: i = new Intent(Intent.ACTION_DIAL, Uri.parse(url)); break;    // the number is shown, never called by itself
                case Links.WEB: i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE); break;
                case Links.INTENT: // as a browser does: only an app that may be opened from a browser, never a named part of an app, no rights to files
                    i = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                    i.addCategory(Intent.CATEGORY_BROWSABLE); i.setComponent(null); i.setSelector(null);
                    i.setFlags(i.getFlags() & ~(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                        | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION));
                    break;
                default: return; // javascript:, file:, content:, data:, blob:, market: … are ignored
            }
            startActivity(i);
        } catch (ActivityNotFoundException | java.net.URISyntaxException | SecurityException e) {
            String f = k == Links.INTENT ? Links.intentFallback(url) : null; // no such app: its web page, if it has one
            if (f != null) try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(f)).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (Exception ignored) { /* no browser */ }
        }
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
        // AR on the floor needs Chrome (WebXR with ARCore); another browser only if Chrome is missing
        @JavascriptInterface public void openChrome(String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                try { startActivity(new Intent(i).setPackage("com.android.chrome")); }
                catch (Exception e) { try { startActivity(i); } catch (Exception ignored) { /* no browser */ } }
            });
        }
        @JavascriptInterface public void openExternal(String url) {
            if (Links.kind(url, ContentServer.HOST) == Links.IN_APP) return; // (the app's own pages are opened by the page itself)
            runOnUiThread(() -> openOutside(url));
        }
    }
}
