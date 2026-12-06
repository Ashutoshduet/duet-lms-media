package in.duetpower.stem.shell;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The DUET STEM LMS app's rules, in plain Java (no Android classes), so they are tested on a computer's JVM:
 * which addresses the app answers from its own copy, which DUET app a link belongs to, byte ranges for video, etc.
 */
final class LmsCore {
    private LmsCore() {}

    static final String ORIGIN = "https://duetpower.in";
    static final String BASE = ORIGIN + "/lms/";
    static final String START = BASE;
    /** the app's page layer (shell/duet-app.js in the install); its version is part of the address so a new app never mixes */
    static final String APP_JS = "js/duet-app.js";
    static final String APP_JS_VER = "a1";
    private static final Pattern FRONT = Pattern.compile("^(index\\.html|assets/[^?#]+|js/[^?#]+|content/[^/?#]+\\.json|media/covers/[^?#]+)$");

    /** the path of an LMS front-end file inside the app's copy ("index.html", "assets/…", …), or null for anything else */
    static String frontRel(String url) {
        if (url == null || !url.startsWith(BASE)) return null;
        String p = url.substring(BASE.length());
        int q = p.indexOf('?'); if (q >= 0) p = p.substring(0, q);
        int h = p.indexOf('#'); if (h >= 0) p = p.substring(0, h);
        p = decode(p);
        if (p.isEmpty()) p = "index.html";
        if (p.contains("..") || p.contains("//") || p.startsWith("/")) return null;
        return FRONT.matcher(p).matches() || p.equals(APP_JS) ? p : null;
    }

    /** the 3D and 360° viewer libraries the LMS loads from public CDNs: inside the app, so 3D and 360° work offline */
    private static final Map<String, String> LIBS = new HashMap<>();
    static {
        LIBS.put("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "shell/lib/three.min.js");
        LIBS.put("https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js", "shell/lib/OrbitControls.js");
        LIBS.put("https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js", "shell/lib/GLTFLoader.js");
        LIBS.put("https://cdnjs.cloudflare.com/ajax/libs/pannellum/2.5.6/pannellum.js", "shell/lib/pannellum.js");
        LIBS.put("https://cdnjs.cloudflare.com/ajax/libs/pannellum/2.5.6/pannellum.css", "shell/lib/pannellum.css");
    }
    static String libAsset(String url) { return url == null ? null : LIBS.get(url); }
    static Map<String, String> libs() { return LIBS; }

    /** the stored-file key of an address: the address without its #fragment */
    static String key(String url) { if (url == null) return null; int h = url.indexOf('#'); return h >= 0 ? url.substring(0, h) : url; }

    /** an LMS page of this app (stays inside the app); the API and anything else on duetpower.in is not a page */
    static boolean isLmsPage(String url) {
        if (url == null || !url.startsWith(BASE)) return url != null && (url.equals(ORIGIN + "/lms") || url.startsWith(ORIGIN + "/lms#") || url.startsWith(ORIGIN + "/lms?"));
        String r = url.substring(BASE.length());
        return !r.startsWith("api/") && !r.startsWith("media/");
    }

    /** "bytes=a-b" → {start, end} inside a file of this size; null when there is no (usable) range */
    static long[] range(String header, long size) {
        if (header == null || size <= 0) return null;
        Matcher m = Pattern.compile("^\\s*bytes\\s*=\\s*(\\d*)\\s*-\\s*(\\d*)\\s*$").matcher(header);
        if (!m.find()) return null;
        String a = m.group(1), b = m.group(2);
        long s, e;
        try {
            if (a.isEmpty()) { if (b.isEmpty()) return null; long n = Long.parseLong(b); if (n <= 0) return null; s = Math.max(0, size - n); e = size - 1; }  // the last n bytes
            else { s = Long.parseLong(a); e = b.isEmpty() ? size - 1 : Math.min(Long.parseLong(b), size - 1); }
        } catch (NumberFormatException x) { return null; }
        if (s >= size || e < s) return null;
        return new long[]{s, e};
    }

    /**
     * the DUET app that shows this address, when it is installed (the link then opens in that app), or null.
     * Robotics Lab 360 lives at duetpower.in/robotics/; every lab also on the GitHub Pages site of duet-lms-media.
     */
    static String appFor(String url) {
        if (url == null) return null;
        String u = url.toLowerCase(Locale.ROOT);
        String path;
        if (u.startsWith("https://duetpower.in/")) path = u.substring("https://duetpower.in/".length());
        else if (u.startsWith("https://www.duetpower.in/")) path = u.substring("https://www.duetpower.in/".length());
        else if (u.startsWith("https://ashutoshduet.github.io/duet-lms-media/")) path = u.substring("https://ashutoshduet.github.io/duet-lms-media/".length());
        else return null;
        String first = path.split("[/?#]", 2)[0];
        switch (first) {
            case "robotics": return "in.duetpower.stem.roboticslab";
            case "science": return "in.duetpower.stem.sciencelab";
            case "body": return "in.duetpower.stem.humanbody";
            case "space": return "in.duetpower.stem.solarsystem";
            case "drone": return "in.duetpower.stem.dronesim";
            case "maths": return "in.duetpower.stem.mathslab";
            case "physics": return "in.duetpower.stem.physicslab";
            case "chemistry": return "in.duetpower.stem.chemistrylab";
            case "biology": return "in.duetpower.stem.biologylab";
            default: return null;
        }
    }
    static final String[] DUET_APPS = {"in.duetpower.stem.roboticslab", "in.duetpower.stem.sciencelab", "in.duetpower.stem.humanbody",
        "in.duetpower.stem.solarsystem", "in.duetpower.stem.dronesim", "in.duetpower.stem.mathslab", "in.duetpower.stem.physicslab",
        "in.duetpower.stem.chemistrylab", "in.duetpower.stem.biologylab"};

    /** links that may leave the app: web pages, mail and phone numbers (never file:, intent:, javascript: …) */
    static boolean openable(String url) {
        if (url == null) return false;
        String u = url.toLowerCase(Locale.ROOT);
        return u.startsWith("https://") || u.startsWith("http://") || u.startsWith("mailto:") || u.startsWith("tel:");
    }

    /** the LMS page with the app's layer as the first script in <head> (it must run before the LMS itself), and the key of
     *  this app run: only this page gets it, so a page of another site in a frame (a video, a 3D model) cannot use the bridge */
    static String inject(String html, String key) {
        String tag = "<script>window.__duetKey=" + q(key) + "</script><script src=\"./" + APP_JS + "?v=" + APP_JS_VER + "\"></script>";
        Matcher m = Pattern.compile("<head(\\s[^>]*)?>", Pattern.CASE_INSENSITIVE).matcher(html);
        if (m.find()) return html.substring(0, m.end()) + tag + html.substring(m.end());
        return tag + html;
    }

    /** a file name that is safe on any phone's storage (letters, digits, space . _ ( ) -, at most 100 characters) */
    static String safeName(String n) {
        String s = n == null ? "" : n.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").replaceAll("^[.\\s]+", "").trim();
        if (s.length() > 100) { int dot = s.lastIndexOf('.'); String ext = dot > 0 && s.length() - dot <= 8 ? s.substring(dot) : ""; s = s.substring(0, 100 - ext.length()) + ext; }
        return s.isEmpty() ? "DUET-STEM-file" : s;
    }

    static String mime(String p) {
        String x = p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        int q = x.indexOf('?'); if (q >= 0) x = x.substring(0, q);
        switch (x) {
            case "html": case "htm": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "json": return "application/json";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "webp": return "image/webp";
            case "gif": return "image/gif";
            case "avif": return "image/avif";
            case "glb": return "model/gltf-binary";
            case "gltf": return "model/gltf+json";
            case "mp3": return "audio/mpeg";
            case "ogg": case "oga": return "audio/ogg";
            case "wav": return "audio/wav";
            case "m4a": return "audio/mp4";
            case "mp4": case "m4v": return "video/mp4";
            case "webm": return "video/webm";
            case "vtt": return "text/vtt";
            case "pdf": return "application/pdf";
            case "csv": return "text/csv";
            case "woff2": return "font/woff2";
            case "woff": return "font/woff";
            case "ttf": return "font/ttf";
            case "wasm": return "application/wasm";
            case "txt": return "text/plain";
            default: return "application/octet-stream";
        }
    }

    /** JSON string literal */
    static String q(String s) {
        if (s == null) return "null";
        StringBuilder b = new StringBuilder(s.length() + 2).append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': b.append("\\\""); break;
                case '\\': b.append("\\\\"); break;
                case '\n': b.append("\\n"); break;
                case '\r': b.append("\\r"); break;
                case '\t': b.append("\\t"); break;
                case '<': b.append("\\u003c"); break;          // never "</script>" inside a page
                case ' ': b.append("\\u2028"); break;
                case ' ': b.append("\\u2029"); break;
                default: if (c < 0x20) b.append(String.format("\\u%04x", (int) c)); else b.append(c);
            }
        }
        return b.append('"').toString();
    }

    private static String decode(String p) {
        try { return java.net.URLDecoder.decode(p.replace("+", "%2B"), "UTF-8"); } catch (Exception e) { return p; }
    }
}
