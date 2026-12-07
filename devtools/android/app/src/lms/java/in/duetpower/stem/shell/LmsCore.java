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
    static final String APP_JS_VER = "a2";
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

    /**
     * the 3D and 360° viewer libraries the LMS loads from public CDNs (three.js, its loaders, Pannellum). The build reads
     * the exact addresses from the bundled front end and puts those files in the install with a list (shell/lib/libs.tsv,
     * "address TAB asset" per line), so the copies always match what this front end loads. A later web update that loads
     * another version is kept for offline use the first time it is loaded online (LmsServer → LmsStore.keepLib).
     */
    static Map<String, String> parseLibs(String tsv) {
        Map<String, String> m = new HashMap<>();
        if (tsv == null) return m;
        for (String line : tsv.split("\n")) {
            String[] p = line.trim().split("\t");
            if (p.length == 2 && isViewerLib(p[0]) && p[1].matches("shell/lib/[A-Za-z0-9._-]+")) m.put(p[0], p[1]);
        }
        return m;
    }
    private static final Pattern VIEWER_LIB = Pattern.compile("^https://(cdnjs\\.cloudflare\\.com/ajax/libs/(three\\.js|pannellum)/[A-Za-z0-9._-]+/[A-Za-z0-9._/-]+\\.(js|css)"
        + "|cdn\\.jsdelivr\\.net/npm/three@[A-Za-z0-9._-]+/examples/js/[A-Za-z0-9._/-]+\\.js)$");
    /** an address of a 3D / 360° viewer library on a public CDN (the only outside scripts the app keeps for offline use) */
    static boolean isViewerLib(String url) { return url != null && url.length() < 300 && !url.contains("..") && VIEWER_LIB.matcher(url).matches(); }

    /** the stored-file key of an address: the address without its #fragment */
    static String key(String url) { if (url == null) return null; int h = url.indexOf('#'); return h >= 0 ? url.substring(0, h) : url; }

    /** "https://duetpower.in/lms" (no slash, maybe with ?… or #…) → the same address under https://duetpower.in/lms/;
     *  null for anything else. The page's own files are relative to /lms/, so it must never run at /lms. */
    static String slashFix(String url) {
        if (url == null) return null;
        String root = ORIGIN + "/lms";
        if (url.equals(root)) return BASE;
        if (url.startsWith(root + "?") || url.startsWith(root + "#")) return BASE + url.substring(root.length());
        return null;
    }

    /** a file of the LMS that is not a page: lesson media (media/…) or a document by its type (a PDF guide, a CSV …) */
    private static final Pattern DOC_EXT = Pattern.compile(".*\\.(pdf|zip|csv|txt|xlsx?|docx?|pptx?|sb3|ino|py|mp4|m4v|webm|mp3|ogg|wav|m4a|jpe?g|png|webp|gif|svg|glb|gltf)$", Pattern.CASE_INSENSITIVE);
    static boolean isLmsFile(String url) {
        if (url == null || !url.startsWith(BASE)) return false;
        String r = url.substring(BASE.length());
        int q = r.indexOf('?'); if (q >= 0) r = r.substring(0, q);
        int h = r.indexOf('#'); if (h >= 0) r = r.substring(0, h);
        if (r.startsWith("api/") || r.startsWith("assets/") || r.startsWith("js/") || r.startsWith("content/")) return false;   // the API and the page's own code
        return r.startsWith("media/") || DOC_EXT.matcher(r).matches();
    }

    /** an LMS page of this app (stays inside the app); the API, lesson files and anything else on duetpower.in is not a page */
    static boolean isLmsPage(String url) {
        if (url == null) return false;
        if (slashFix(url) != null) return true;
        if (!url.startsWith(BASE)) return false;
        String r = url.substring(BASE.length());
        return !r.startsWith("api/") && !isLmsFile(url);
    }

    /** the User-Agent of the app's own downloads: names the app, its site and a contact, as Wikimedia's User-Agent policy
     *  asks (upload.wikimedia.org answers 429 to a bare "DuetStemLmsApp/x") */
    static String storeAgent(String version) { return "DuetStemLmsApp/" + version + " (https://duetpower.in/lms/; info@duetpower.in)"; }
    /** how long to wait after 429 / 503: the server's Retry-After in seconds (capped at 60 s), else 5, 10, 20, 30 s */
    static long retryAfterMs(String h, int attempt) {
        long dflt = Math.min(30000L, 5000L << Math.max(0, Math.min(attempt, 3)));
        if (h == null) return dflt;
        try { long sec = Long.parseLong(h.trim()); return sec < 0 ? dflt : sec >= 60 ? 60000L : sec * 1000L; } catch (NumberFormatException e) { return dflt; }
    }

    /** the players the LMS shows in a frame (video, 3D models, simulations) – not the rest of those sites: a tap inside
     *  a frame may only go to another player */
    private static final Pattern EMBED_PLAYER = Pattern.compile("^https://((www\\.|m\\.)?(youtube\\.com|youtube-nocookie\\.com)/embed/|(www\\.)?sketchfab\\.com/models/[^/?#]+/embed([/?#].*)?$|phet\\.colorado\\.edu/sims/|(www\\.)?tinkercad\\.com/embed/).*");
    static boolean isEmbedPlayer(String url) { return url != null && EMBED_PLAYER.matcher(url.toLowerCase(Locale.ROOT)).matches(); }

    /** what the app does with a navigation (WebViewClient.shouldOverrideUrlLoading) */
    static final int NAV_IN = 0, NAV_OUT = 1, NAV_FILE = 2, NAV_FIX = 3, NAV_BLOCK = 4;
    /**
     * NAV_IN: it loads where it is (an LMS page, the LMS API's own answers, a frame's own loads);
     * NAV_FIX: the LMS at /lms without the slash → loaded as /lms/;
     * NAV_FILE: a PDF / photo / video of the LMS opened as the page → the page opens it (from the device when downloaded);
     * NAV_OUT: leaves the app (another site) → the page decides (students first pass an adult check), never silently;
     * NAV_BLOCK: nothing happens (intent:, market:, file: …, or any non-web address from a frame).
     * A frame of another site (a YouTube, Sketchfab or PhET player) keeps its own loads and redirects inside the frame
     * (they never leave the app, and the frame cannot use the app's bridge); a tap inside it may only open another
     * player (an /embed/ address); any other address it taps to (YouTube's own pages too) is a way out (NAV_OUT).
     */
    static int nav(String url, boolean mainFrame, boolean gesture) {
        if (url == null) return NAV_BLOCK;
        String l = url.toLowerCase(Locale.ROOT);
        if (l.startsWith("about:")) return NAV_IN;
        if (slashFix(url) != null) return mainFrame ? NAV_FIX : NAV_IN;
        if (isLmsPage(url) || url.startsWith(BASE + "api/")) return NAV_IN;
        if (isLmsFile(url)) return mainFrame ? NAV_FILE : NAV_IN;
        boolean web = l.startsWith("https://") || l.startsWith("http://");
        if (!mainFrame) {
            if (!web) return NAV_BLOCK;
            // a frame's own loads and redirects stay in the frame; a tap goes on only to another player
            // ("Watch on YouTube", a channel, a related video, the rest of sketchfab.com ... is a way out: adult check)
            if (!gesture || isEmbedPlayer(url)) return NAV_IN;
            return NAV_OUT;
        }
        return openable(url) ? NAV_OUT : NAV_BLOCK;
    }

    /** the bridge key check (constant time, UTF-8) */
    /** The app's own few words (back-press toast, the "hand in" chooser title, saved / not saved, no browser / no app) in
     *  the LMS language, English, हिन्दी or Hinglish, as the page layer (duet-app.js) sends them (Build 12). Only these keys,
     *  one line each, at most 160 characters; anything else is dropped, so a page cannot fill the app's messages. */
    static final String[] WORD_KEYS = {"nBack", "nChoose", "nNoBrowser", "nNoApp", "nSaved", "nNotSaved"};
    static Map<String, String> words(Map<String, String> in) {
        Map<String, String> out = new HashMap<>();
        if (in == null) return out;
        for (String k : WORD_KEYS) {
            String v = in.get(k); if (v == null) continue;
            v = v.replaceAll("\\p{Cntrl}", " ").trim(); if (v.isEmpty()) continue;
            if (v.length() > 160) v = v.substring(0, 160);
            out.put(k, v);
        }
        return out;
    }
    /** the words as kept in the app's settings between starts (key TAB text, one per line) */
    static String wordsEncode(Map<String, String> w) {
        StringBuilder b = new StringBuilder();
        if (w != null) for (String k : WORD_KEYS) if (w.containsKey(k)) b.append(k).append('\t').append(w.get(k)).append('\n');
        return b.toString();
    }
    static Map<String, String> wordsDecode(String s) {
        Map<String, String> m = new HashMap<>();
        if (s != null) for (String line : s.split("\n")) { int t = line.indexOf('\t'); if (t > 0) m.put(line.substring(0, t), line.substring(t + 1)); }
        return words(m);
    }

    static boolean keyOk(String given, String want) {
        return given != null && want != null && java.security.MessageDigest.isEqual(given.getBytes(java.nio.charset.StandardCharsets.UTF_8), want.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    /** the file name in a Content-Disposition header (filename*=UTF-8''… first, then filename="…"), or "" */
    static String dispositionName(String cd) {
        if (cd == null) return "";
        Matcher m = Pattern.compile("filename\\*\\s*=\\s*(?:UTF-8|utf-8)''([^;\\s]+)").matcher(cd);
        if (m.find()) { try { return java.net.URLDecoder.decode(m.group(1).replace("+", "%2B"), "UTF-8"); } catch (Exception e) { /* the plain name then */ } }
        m = Pattern.compile("filename\\s*=\\s*\"([^\"]*)\"").matcher(cd); if (m.find()) return m.group(1);
        m = Pattern.compile("filename\\s*=\\s*([^;\\s]+)").matcher(cd); if (m.find()) return m.group(1);
        return "";
    }
    /** the type a saved file gets: the server's / page's type, unless it says nothing useful – then the one of its name */
    static String saveMime(String mime, String name) {
        String m = mime == null ? "" : mime.trim().toLowerCase(Locale.ROOT);
        int semi = m.indexOf(';'); if (semi >= 0) m = m.substring(0, semi).trim();
        if (m.isEmpty() || m.length() > 100 || m.equals("application/octet-stream") || m.equals("binary/octet-stream") || !m.matches("[a-z0-9.+-]+/[a-z0-9.+-]+")) {
            String byName = mime(name == null ? "" : name);
            return byName;
        }
        return m;
    }

    /** deletes the files in a folder (a person's camera photos, files waiting to be saved) except the names kept; returns how many */
    static int wipeDir(java.io.File dir, java.util.Set<String> keep) {
        java.io.File[] fs = dir == null ? null : dir.listFiles(); int n = 0;
        if (fs != null) for (java.io.File f : fs) if (f.isFile() && (keep == null || !keep.contains(f.getName())) && f.delete()) n++;
        return n;
    }

    /**
     * Files waiting for "Save as" on Android 8–9 (one system picker at a time): in order, each with its own request id,
     * written to the app's preferences as text so a waiting file survives the screen being made again (rotation,
     * low memory). One line per file: id TAB temp file TAB name TAB type.
     */
    static final class SaveQ {
        static final class Item { final String id, file, name, mime; Item(String id, String file, String name, String mime) { this.id = id; this.file = file; this.name = name; this.mime = mime; } }
        private final java.util.ArrayList<Item> items = new java.util.ArrayList<>();
        static SaveQ parse(String s) {
            SaveQ q = new SaveQ();
            if (s != null) for (String line : s.split("\n")) { String[] p = line.split("\t", -1); if (p.length == 4 && !p[0].isEmpty() && p[1].matches("[A-Za-z0-9._-]+")) q.items.add(new Item(p[0], p[1], p[2], p[3])); }
            return q;
        }
        private static String clean(String s) { return s == null ? "" : s.replaceAll("[\\t\\n\\r]", " "); }
        void add(String id, String file, String name, String mime) { items.add(new Item(clean(id), clean(file), clean(name), clean(mime))); }
        Item head() { return items.isEmpty() ? null : items.get(0); }
        Item pop() { return items.isEmpty() ? null : items.remove(0); }
        int size() { return items.size(); }
        java.util.Set<String> files() { java.util.Set<String> s = new java.util.HashSet<>(); for (Item i : items) s.add(i.file); return s; }
        String text() { StringBuilder b = new StringBuilder(); for (Item i : items) b.append(i.id).append('\t').append(i.file).append('\t').append(i.name).append('\t').append(i.mime).append('\n'); return b.toString(); }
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
        if (p == null) return "application/octet-stream";
        int q = p.indexOf('?'); if (q >= 0) p = p.substring(0, q);           // "v.mp4?v=1.2" is an MP4, not a ".2"
        int h = p.indexOf('#'); if (h >= 0) p = p.substring(0, h);
        int sl = p.lastIndexOf('/'), dot = p.lastIndexOf('.');
        if (dot < 0 || dot < sl) return "application/octet-stream";
        String x = p.substring(dot + 1).toLowerCase(Locale.ROOT);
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
            case "zip": return "application/zip";
            case "xlsx": return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            case "docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            case "pptx": return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
            case "ogv": return "video/ogg";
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
