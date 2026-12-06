package in.duetpower.stem.shell;

import android.content.Context;
import android.content.res.AssetManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * What the DUET STEM LMS app answers itself, before the network:
 *  - the LMS front end (https://duetpower.in/lms/ index.html, assets, js, content, covers) from the copy inside the
 *    install, or from the newer copy the Updater saved (only changed files) – the page keeps its real address, so the
 *    sign-in cookie and the CSRF token of the LMS work as on the website; index.html gets the app's layer (duet-app.js);
 *  - the 3D / 360° viewer libraries the LMS takes from public CDNs: the ones this front end loads are inside the install
 *    (shell/lib/libs.tsv, made by the build from the front end itself); one a later web update loads is kept by the
 *    store the first time it is loaded online;
 *  - lesson videos, photos and models the person downloaded (LmsStore), with byte ranges for video.
 * Everything else (the LMS API, lessons not downloaded) goes to the network as usual (null).
 */
final class LmsServer {
    private final AssetManager assets;
    private final Map<String, String> bundled, overlay;
    private final File overlayDir;
    private final LmsStore store;
    private final Map<String, String> libs;
    /** a new random key every time the app starts; the bridge does nothing for a caller without it */
    final String key;

    LmsServer(Context ctx, LmsStore store) {
        this.assets = ctx.getAssets(); this.store = store;
        byte[] k = new byte[16]; new java.security.SecureRandom().nextBytes(k); StringBuilder b = new StringBuilder(); for (byte x : k) b.append(String.format("%02x", x)); key = b.toString();
        String bt = Updater.readAsset(assets, "app/offline.json");
        bundled = Updater.readFiles(bt);
        String bv = ""; try { bv = new JSONObject(bt).getString("v"); } catch (Exception ignored) { /* none */ }
        Updater.Active a = Updater.active(ctx, bv);
        overlay = a == null ? new HashMap<>() : a.files;
        overlayDir = a == null ? null : a.dir;
        libs = LmsCore.parseLibs(Updater.readAsset(assets, "shell/lib/libs.tsv"));
    }

    WebResourceResponse serve(WebResourceRequest req) {
        if (!"GET".equalsIgnoreCase(req.getMethod())) return null;
        String url = req.getUrl().toString();
        try {
            String lib = libs.get(url);
            if (lib != null) return asset(lib, LmsCore.mime(lib), true);
            if (LmsCore.isViewerLib(url)) {                               // a newer viewer than the install carries
                LmsStore.Entry e = store.get(url);
                if (e != null) return stored(req, e);
                store.keepLib(url);                                         // from the network now, from the device next time
                return null;
            }
            String fix = LmsCore.slashFix(url);
            if (fix != null) return moved(fix);
            String rel = LmsCore.frontRel(url);
            if (rel != null) {
                if (rel.equals(LmsCore.APP_JS)) return asset("shell/duet-app.js", "text/javascript", false);
                if (bundled.containsKey(rel) || overlay.containsKey(rel)) return front(rel);
            }
            LmsStore.Entry e = store.get(url);
            if (e != null) return stored(req, e);
        } catch (Exception ex) { /* the network then */ }
        return null;
    }

    private WebResourceResponse front(String rel) throws IOException {
        InputStream in; long size = -1;
        String oh = overlay.get(rel);
        if (oh != null && overlayDir != null && !oh.equals(bundled.get(rel)) && new File(overlayDir, rel).isFile()) { File f = new File(overlayDir, rel); in = new FileInputStream(f); size = f.length(); }
        else in = openApp(rel);
        if (rel.equals("index.html")) {
            byte[] b; try (InputStream i = in) { b = Updater.readAll(i); }
            b = LmsCore.inject(new String(b, StandardCharsets.UTF_8), key).getBytes(StandardCharsets.UTF_8);
            in = new ByteArrayInputStream(b); size = b.length;
        }
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-cache");
        if (size >= 0) h.put("Content-Length", String.valueOf(size));
        return new WebResourceResponse(LmsCore.mime(rel), rel.endsWith(".html") || rel.endsWith(".js") || rel.endsWith(".json") || rel.endsWith(".css") ? "utf-8" : null, 200, "OK", h, in);
    }

    /** https://duetpower.in/lms (no slash): a tiny page that goes to /lms/ (its files are relative to /lms/) */
    private static WebResourceResponse moved(String to) {
        byte[] b = ("<!doctype html><meta charset=\"utf-8\"><script>location.replace(" + LmsCore.q(to) + ")</script>").getBytes(StandardCharsets.UTF_8);
        Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache");
        return new WebResourceResponse("text/html", "utf-8", 200, "OK", h, new ByteArrayInputStream(b));
    }

    /** a front-end file inside the install; big text files are kept gzip-packed there (name.gz) and unpacked here */
    private InputStream openApp(String rel) throws IOException {
        try { return assets.open("app/" + rel, AssetManager.ACCESS_STREAMING); }
        catch (IOException e) { return new java.util.zip.GZIPInputStream(assets.open("app/" + rel + ".gz", AssetManager.ACCESS_STREAMING), 65536); }
    }

    private WebResourceResponse asset(String path, String mime, boolean cors) throws IOException {
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "max-age=31536000");
        if (cors) h.put("Access-Control-Allow-Origin", "*");
        return new WebResourceResponse(mime, "utf-8", 200, "OK", h, assets.open(path, AssetManager.ACCESS_STREAMING));
    }

    private WebResourceResponse stored(WebResourceRequest req, LmsStore.Entry e) throws IOException {
        File f = store.fileOf(e); long size = f.length();
        Map<String, String> h = new HashMap<>();
        h.put("Access-Control-Allow-Origin", "*");
        h.put("Accept-Ranges", "bytes");
        h.put("Cache-Control", "no-cache");
        String type = e.type == null || e.type.isEmpty() ? LmsCore.mime(LmsCore.key(req.getUrl().toString())) : e.type;
        String rh = null;
        if (req.getRequestHeaders() != null) for (Map.Entry<String, String> x : req.getRequestHeaders().entrySet()) if ("range".equalsIgnoreCase(x.getKey())) rh = x.getValue();
        long[] r = LmsCore.range(rh, size);
        InputStream in = new FileInputStream(f);
        if (r != null) {
            long skipped = 0; while (skipped < r[0]) { long k = in.skip(r[0] - skipped); if (k <= 0) break; skipped += k; }
            h.put("Content-Range", "bytes " + r[0] + "-" + r[1] + "/" + size);
            h.put("Content-Length", String.valueOf(r[1] - r[0] + 1));
            return new WebResourceResponse(type, null, 206, "Partial Content", h, new Limited(in, r[1] - r[0] + 1));
        }
        h.put("Content-Length", String.valueOf(size));
        return new WebResourceResponse(type, null, 200, "OK", h, in);
    }

    /** reads at most n bytes */
    private static final class Limited extends FilterInputStream {
        private long left;
        Limited(InputStream in, long n) { super(in); left = n; }
        @Override public int read() throws IOException { if (left <= 0) return -1; int b = super.read(); if (b >= 0) left--; return b; }
        @Override public int read(byte[] b, int off, int len) throws IOException {
            if (left <= 0) return -1; int n = super.read(b, off, (int) Math.min(len, left)); if (n > 0) left -= n; return n;
        }
    }
}
