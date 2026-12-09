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
    static final String APP_JS_VER = "a4";   // Build 24 (a2: Build 8)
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
        if (slashFix(url) != null || goTarget(url) != null) return mainFrame ? NAV_FIX : NAV_IN;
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
    static final String[] WORD_KEYS = {"nBack", "nChoose", "nNoBrowser", "nNoApp", "nSaved", "nNotSaved",
        // Build 24: the reminders' channel name, the line shown on a locked screen, "Class starts in 10 minutes: {n}"
        "nRemCh", "nRemPub", "nRemClass"};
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

    /** the address a NAV_FIX navigation is loaded at instead: a sheet / share link (goTarget) or /lms without the slash */
    static String fixUrl(String url) { String g = goTarget(url); return g != null ? g : slashFix(url); }

    /* ======================= Build 24: sheet codes, reminders, children on one phone ======================= */

    /**
     * the address inside the QR of a printed worksheet / lab chart or of a classroom share, on our own domain only:
     * https://duetpower.in/lms/go/?l=<lesson> | ?r=<Robotics Lab 360 project> | ?c=<sheet code> | ?s=<IPv4:port>&k=<share code>
     * → the LMS page that opens it (https://duetpower.in/lms/?go=l.<lesson> …; the page layer and duet-qr.js read "go").
     * null for anything else (another path or host, a bad id): such a link is never opened as a sheet.
     */
    static String goTarget(String url) {
        if (url == null || url.length() > 300) return null;
        String u = url.startsWith("https://www.duetpower.in/") ? ORIGIN + url.substring("https://www.duetpower.in".length()) : url;
        int h = u.indexOf('#'); if (h >= 0) u = u.substring(0, h);
        int qi = u.indexOf('?'); String path = qi >= 0 ? u.substring(0, qi) : u, query = qi >= 0 ? u.substring(qi + 1) : "";
        if (!(path.equals(BASE + "go") || path.equals(BASE + "go/") || path.equals(BASE + "go/index.html"))) return null;
        Map<String, String> q = new HashMap<>();
        for (String kv : query.split("&")) { int e = kv.indexOf('='); if (e > 0) q.put(kv.substring(0, e), decode(kv.substring(e + 1))); }
        String l = q.get("l"), r = q.get("r"), c = q.get("c"), sh = q.get("s"), k = q.get("k");
        if (l != null && l.matches("[a-z0-9][a-z0-9_-]{0,39}")) return BASE + "?go=l." + l;
        if (r != null && r.matches("[a-z0-9_]{1,40}")) return BASE + "?go=r." + r;
        if (c != null) { String cc = c.replace("-", "").toUpperCase(Locale.ROOT); if (cc.matches("[A-Z0-9]{6}")) return BASE + "?go=c." + cc; }
        if (sh != null && k != null && sh.matches("(\\d{1,3}\\.){3}\\d{1,3}:\\d{2,5}")) { String kk = ShareCore.normCode(k); if (kk != null) return BASE + "?go=s." + sh + "." + kk; }
        return null;
    }

    /**
     * an opening VIEW intent (a sheet's or a share's QR, a tapped reminder): {the page to load or null, a "remTap" note for
     * the page or null}. A reminder of another child of the phone loads nothing and asks the page (switch first); a
     * reminder without a lesson (a class time: the LMS start address) loads nothing either – a fresh start shows the LMS
     * anyway, and an app already open just comes to the front without reloading the page (review r1).
     */
    static String[] viewTarget(String data, String pid, String active) {
        String g = goTarget(data);
        if (pid != null && profIdOk(pid) && !pid.equals(active)) return new String[]{null, "{\"pid\":" + q(pid) + ",\"go\":" + q(g == null ? "" : g) + "}"};
        return new String[]{g, null};
    }

    /* ---------------- reminders: worked out on the device from what the app last synced (no push server) ---------------- */
    /** one reminder: "d:…" work due tomorrow, "m:…" teacher checked your work, "c:…" a class that starts in 10 minutes */
    static final class Rem {
        String pid = "", id = "", title = "", text = "", go = ""; long at;
        Rem() {}
        Rem(String pid, String id, long at, String title, String text, String go) { this.pid = pid; this.id = id; this.at = at; this.title = title; this.text = text; this.go = go; }
        boolean isClass() { return id.startsWith("c:"); }
    }
    /** a class in the week: days (bit 0 = Sunday … bit 6 = Saturday), start minute of the day, a short name */
    static final class Slot { int days, min; String label = ""; Slot(int days, int min, String label) { this.days = days & 127; this.min = min; this.label = label == null ? "" : label; } }
    static final int REM_MAX = 60, SLOT_MAX = 14;
    static final long CLASS_BEFORE = 10 * 60_000L, CLASS_LATE = 12 * 60_000L, REM_LATE = 2 * 86_400_000L;
    private static String clean1(String s, int max) { String v = s == null ? "" : s.replaceAll("[\\t\\n\\r\\p{Cntrl}]", " ").trim(); return v.length() > max ? v.substring(0, max) : v; }
    /** a minute of the day as "HH:MM" text → 0…1439, or -1 */
    static int minuteOf(String hhmm) {
        if (hhmm == null) return -1; Matcher m = Pattern.compile("^([01]?\\d|2[0-3]):([0-5]\\d)$").matcher(hhmm.trim());
        return m.find() ? Integer.parseInt(m.group(1)) * 60 + Integer.parseInt(m.group(2)) : -1;
    }
    private static int minuteOfDay(long at, java.util.TimeZone tz) { java.util.Calendar c = java.util.Calendar.getInstance(tz); c.setTimeInMillis(at); return c.get(java.util.Calendar.HOUR_OF_DAY) * 60 + c.get(java.util.Calendar.MINUTE); }
    /** inside the quiet hours from → to (minutes of the day; overnight when from > to; from == to: never) */
    static boolean inQuiet(long at, int from, int to, java.util.TimeZone tz) {
        if (from < 0 || to < 0 || from == to) return false;
        int m = minuteOfDay(at, tz);
        return from < to ? m >= from && m < to : m >= from || m < to;
    }
    /** the first moment at or after this time that is outside the quiet hours */
    static long afterQuiet(long at, int from, int to, java.util.TimeZone tz) {
        if (!inQuiet(at, from, to, tz)) return at;
        java.util.Calendar c = java.util.Calendar.getInstance(tz); c.setTimeInMillis(at); c.set(java.util.Calendar.SECOND, 0); c.set(java.util.Calendar.MILLISECOND, 0);
        c.set(java.util.Calendar.HOUR_OF_DAY, to / 60); c.set(java.util.Calendar.MINUTE, to % 60);
        if (c.getTimeInMillis() <= at) c.add(java.util.Calendar.DAY_OF_MONTH, 1);
        return c.getTimeInMillis();
    }
    /** the class reminders of the next few days from a week's classes: 10 minutes before each start (ids c:<slot>:<date>) */
    static java.util.List<Rem> classRems(String pid, java.util.List<Slot> tt, long now, java.util.TimeZone tz, int days, String textTpl) {
        java.util.List<Rem> out = new java.util.ArrayList<>(); if (tt == null) return out;
        java.util.Calendar c = java.util.Calendar.getInstance(tz); c.setTimeInMillis(now);
        c.set(java.util.Calendar.HOUR_OF_DAY, 0); c.set(java.util.Calendar.MINUTE, 0); c.set(java.util.Calendar.SECOND, 0); c.set(java.util.Calendar.MILLISECOND, 0);
        for (int d = 0; d <= days; d++) {
            int dow = c.get(java.util.Calendar.DAY_OF_WEEK) - 1;               // 0 = Sunday
            String date = String.format(Locale.ROOT, "%04d-%02d-%02d", c.get(java.util.Calendar.YEAR), c.get(java.util.Calendar.MONTH) + 1, c.get(java.util.Calendar.DAY_OF_MONTH));
            for (int i = 0; i < tt.size() && i < SLOT_MAX; i++) {
                Slot s = tt.get(i); if ((s.days & (1 << dow)) == 0 || s.min < 0 || s.min > 1439) continue;
                java.util.Calendar x = (java.util.Calendar) c.clone(); x.set(java.util.Calendar.HOUR_OF_DAY, s.min / 60); x.set(java.util.Calendar.MINUTE, s.min % 60);
                long at = x.getTimeInMillis() - CLASS_BEFORE;
                if (at + CLASS_LATE < now) continue;
                String text = (textTpl == null || textTpl.isEmpty() ? "Class starts in 10 minutes: {n}" : textTpl).replace("{n}", s.label.isEmpty() ? "" : s.label).replaceAll("[:\\s]+$", "");
                out.add(new Rem(pid, "c:" + i + ":" + date, at, "DUET STEM LMS", text, ""));
            }
            c.add(java.util.Calendar.DAY_OF_MONTH, 1);
        }
        return out;
    }
    /** when a reminder may show: class reminders never move (one in the quiet hours is dropped: -1), the others wait for
     *  the end of the quiet hours; a reminder too old to matter is dropped (-1) */
    static long when(Rem r, long now, boolean quietOn, int qFrom, int qTo, java.util.TimeZone tz) {
        if (r.isClass()) { if (now > r.at + CLASS_LATE) return -1; if (quietOn && inQuiet(r.at, qFrom, qTo, tz)) return -1; return r.at; }
        if (now > r.at + REM_LATE) return -1;
        return quietOn ? afterQuiet(Math.max(r.at, 0), qFrom, qTo, tz) : r.at;
    }
    /** the reminders to show now (not shown before), and the time of the next one after them (0: none) */
    static long due(java.util.List<Rem> all, java.util.Set<String> fired, long now, boolean quietOn, int qFrom, int qTo, java.util.TimeZone tz, java.util.List<Rem> outNow) {
        long next = 0;
        for (Rem r : all) {
            if (fired.contains(r.pid + "|" + r.id)) continue;
            long w = when(r, now, quietOn, qFrom, qTo, tz); if (w < 0) continue;
            if (quietOn && inQuiet(now, qFrom, qTo, tz) && !r.isClass()) w = Math.max(w, afterQuiet(now, qFrom, qTo, tz));
            if (w <= now + 30_000L) { if (outNow != null) outNow.add(r); }
            else if (next == 0 || w < next) next = w;
        }
        return next;
    }
    /** a person's plan as kept in the app's settings: R lines (reminders) and S lines (the week's classes) */
    static String planEncode(java.util.List<Rem> rems, java.util.List<Slot> tt) {
        StringBuilder b = new StringBuilder();
        if (rems != null) for (int i = 0; i < rems.size() && i < REM_MAX; i++) { Rem r = rems.get(i); b.append("R\t").append(clean1(r.id, 120)).append('\t').append(r.at).append('\t').append(clean1(r.title, 120)).append('\t').append(clean1(r.text, 200)).append('\t').append(clean1(r.go, 200)).append('\n'); }
        if (tt != null) for (int i = 0; i < tt.size() && i < SLOT_MAX; i++) { Slot s = tt.get(i); b.append("S\t").append(s.days).append('\t').append(s.min).append('\t').append(clean1(s.label, 40)).append('\n'); }
        return b.toString();
    }
    static void planDecode(String pid, String text, java.util.List<Rem> rems, java.util.List<Slot> tt) {
        if (text == null) return;
        for (String line : text.split("\n")) {
            String[] p = line.split("\t", -1);
            try {
                if (p[0].equals("R") && p.length >= 6 && rems != null && rems.size() < REM_MAX && p[1].matches("[dm]:[A-Za-z0-9_:.|-]{1,118}")) rems.add(new Rem(pid, p[1], Long.parseLong(p[2]), p[3], p[4], p[5]));
                else if (p[0].equals("S") && p.length >= 4 && tt != null && tt.size() < SLOT_MAX) { int m = Integer.parseInt(p[2]); if (m >= 0 && m < 1440) tt.add(new Slot(Integer.parseInt(p[1]), m, p[3])); }
            } catch (NumberFormatException e) { /* a damaged line is left out */ }
        }
    }
    /** a reminder's lesson: the sheet link the app opens when it is tapped (https://duetpower.in/lms/go/?l=<id>), or "" */
    static String remGo(String lesson) { return lesson != null && lesson.matches("[a-z0-9][a-z0-9_-]{0,39}") ? BASE + "go/?l=" + lesson : ""; }

    /* ---------------- several children on one phone ---------------- */
    static final String SESSION_COOKIE = "duetlms2";                    // the LMS session (api/lib/bootstrap.php)
    static final int PROF_MAX = 6;
    static final class Prof { final String id; String name; int color; Prof(String id, String name, int color) { this.id = id; this.name = name; this.color = color; } }
    static boolean profIdOk(String id) { return id != null && (id.equals("p0") || id.matches("p[0-9a-z]{6}")); }
    /** a child's name as typed for this phone (shown only on it): one line, at most 24 characters; null when empty */
    static String profName(String n) { String v = clean1(n, 400).replaceAll("\\s+", " ").replaceAll("[<>\"&]", ""); if (v.length() > 24) v = v.substring(0, 24).trim(); return v.isEmpty() ? null : v; }
    static String profsEncode(java.util.List<Prof> l) { StringBuilder b = new StringBuilder(); for (Prof p : l) b.append(p.id).append('\t').append(p.name == null ? "" : p.name).append('\t').append(p.color).append('\n'); return b.toString(); }
    static java.util.List<Prof> profsDecode(String s) {
        java.util.List<Prof> l = new java.util.ArrayList<>(); java.util.Set<String> seen = new java.util.HashSet<>();
        if (s != null) for (String line : s.split("\n")) {
            String[] p = line.split("\t", -1); if (p.length < 3 || !profIdOk(p[0]) || !seen.add(p[0]) || l.size() >= PROF_MAX) continue;
            int c; try { c = Integer.parseInt(p[2]); } catch (NumberFormatException e) { c = 0; }
            String n = profName(p[1]); l.add(new Prof(p[0], n == null ? "" : n, Math.max(0, Math.min(7, c))));
        }
        if (!seen.contains("p0")) { l.add(0, new Prof("p0", "", 0)); if (l.size() > PROF_MAX) l.remove(l.size() - 1); }   // the first child of every phone
        return l;
    }
    static String newProfId(java.security.SecureRandom r) { String a = "0123456789abcdefghijklmnopqrstuvwxyz"; StringBuilder b = new StringBuilder("p"); for (int i = 0; i < 6; i++) b.append(a.charAt(r.nextInt(a.length()))); return b.toString(); }
    /** the value of one cookie in a Cookie header ("a=1; duetlms2=xyz"), or null; only the characters a PHP session id has */
    static String cookieValue(String header, String name) {
        if (header == null || name == null) return null;
        for (String part : header.split(";")) { String x = part.trim(); if (x.startsWith(name + "=")) { String v = x.substring(name.length() + 1); return v.matches("[A-Za-z0-9,-]{1,256}") ? v : null; } }
        return null;
    }
    /** Set-Cookie lines for the LMS session of one child (path /lms/, as the LMS sets it), and to end it on this device */
    static String cookieSet(String value) { return SESSION_COOKIE + "=" + value + "; Max-Age=2592000; Path=/lms/; Secure; HttpOnly; SameSite=Lax"; }
    static String cookieClear() { return SESSION_COOKIE + "=; Max-Age=0; Path=/lms/; Secure; HttpOnly; SameSite=Lax"; }

    /* ---------------- the parent lock: a PIN of 4–8 digits, kept only as a salted PBKDF2 hash ---------------- */
    static final int PIN_ITER = 40000;
    static boolean pinValid(String pin) { return pin != null && pin.matches("[0-9]{4,8}"); }
    static byte[] pbkdf2(String pin, byte[] salt, int iter) {
        try {
            javax.crypto.SecretKeyFactory f = javax.crypto.SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            return f.generateSecret(new javax.crypto.spec.PBEKeySpec(pin.toCharArray(), salt, iter, 256)).getEncoded();
        } catch (Exception e) { throw new IllegalStateException("pbkdf2", e); }
    }
    static String pinMake(String pin, java.security.SecureRandom r) {
        if (!pinValid(pin)) throw new IllegalArgumentException("pin");
        byte[] salt = new byte[16]; r.nextBytes(salt);
        java.util.Base64.Encoder e = java.util.Base64.getEncoder().withoutPadding();
        return "p2$" + PIN_ITER + "$" + e.encodeToString(salt) + "$" + e.encodeToString(pbkdf2(pin, salt, PIN_ITER));
    }
    static boolean pinOk(String pin, String stored) {
        if (!pinValid(pin) || stored == null) return false;
        String[] p = stored.split("\\$"); if (p.length != 4 || !p[0].equals("p2")) return false;
        try {
            int it = Integer.parseInt(p[1]); if (it < 1000 || it > 1_000_000) return false;
            java.util.Base64.Decoder d = java.util.Base64.getDecoder();
            return java.security.MessageDigest.isEqual(pbkdf2(pin, d.decode(p[2]), it), d.decode(p[3]));
        } catch (Exception e) { return false; }
    }
    /** after 5 wrong PINs: wait 30 s, then twice as long after every further wrong one (at most an hour) */
    static long lockWaitMs(int fails) { return fails < 5 ? 0 : Math.min(3_600_000L, 30_000L << Math.min(7, fails - 5)); }

    private static String decode(String p) {
        try { return java.net.URLDecoder.decode(p.replace("+", "%2B"), "UTF-8"); } catch (Exception e) { return p; }
    }
}
