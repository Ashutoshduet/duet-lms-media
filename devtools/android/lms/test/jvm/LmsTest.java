package in.duetpower.stem.shell;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * DUET STEM LMS app – tests of the app's Java logic on a computer's JVM (no Android needed): LmsCore (which addresses
 * the app answers, ranges, DUET app links, the page layer tag, file names) and LmsStore (downloads with sizes first,
 * progress, Wi-Fi only, continuing a broken download, a missing file, files shared by lessons, delete, stop, the index
 * kept across restarts) against a little local web server.  usage: java -cp <classes> in.duetpower.stem.shell.LmsTest
 * Build 8 review 1: navigation rules (frames of other sites, lesson PDFs, /lms without the slash), viewer libraries from
 * the front end, the bridge key, saved-file names and types, the Android 8–9 save queue, the sign-out wipe, a changed
 * file while resuming, a full device, a failed file shared by two lessons, size checks in one small pool, one store.
 */
public class LmsTest {
    static int pass, fail;
    static void ok(String n, boolean c, Object x) { if (c) pass++; else fail++; System.out.println((c ? "PASS  " : "FAIL  ") + n + (x == null ? "" : "  " + String.valueOf(x).replace('\n', ' '))); }
    static void ok(String n, boolean c) { ok(n, c, null); }

    static byte[] data(int n, int seed) { byte[] b = new byte[n]; for (int i = 0; i < n; i++) b[i] = (byte) ((i * 31 + seed * 7) ^ (i >> 8)); return b; }
    static final byte[] A = data(10_000, 1), V = data(400_000, 2), B = data(25_000, 3);
    static final AtomicInteger headCalls = new AtomicInteger(), rangeCalls = new AtomicInteger();
    static final List<String> ranges = new CopyOnWriteArrayList<>(), ifRanges = new CopyOnWriteArrayList<>(), gets = new CopyOnWriteArrayList<>();
    static volatile int slowMs = 0;
    static volatile byte[] chg = data(300_000, 5); static volatile String chgTag = "\"v1\"";   // a file that changes on the server
    static volatile boolean flaky = true;
    static final java.util.concurrent.atomic.AtomicInteger busyLeft = new java.util.concurrent.atomic.AtomicInteger(0);   // 429 answers still to give on /busy/
    static final byte[] HUGE = data(6_500_000, 6);

    public static void main(String[] args) throws Exception {
        core();
        HttpServer srv = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        srv.createContext("/", LmsTest::serve); srv.setExecutor(java.util.concurrent.Executors.newCachedThreadPool()); srv.start();
        // the store accepts https only; the test server is http, so the test reaches it through this little door:
        // addresses keep "https://" in the store and the connection itself is made by a URL handler for that host
        int port = srv.getAddress().getPort();
        java.net.URL.setURLStreamHandlerFactory((proto) -> "https".equals(proto) ? new java.net.URLStreamHandler() {
            @Override protected java.net.URLConnection openConnection(java.net.URL u) throws java.io.IOException {
                return new java.net.URL("http", "127.0.0.1", port, u.getFile()).openConnection();
            }
        } : null);
        LmsStore.retryMs = 100;
        try { store(); review(); b24(); r1(); } finally { srv.stop(0); }
        System.out.println(pass + " passed, " + fail + " failed  [jvm]");
        System.exit(fail == 0 ? 0 : 1);
    }

    static void core() {
        ok("c1 the LMS page and its files are answered by the app", "index.html".equals(LmsCore.frontRel("https://duetpower.in/lms/")) && "index.html".equals(LmsCore.frontRel("https://duetpower.in/lms/#/course/act"))
            && "assets/index--Y7NmtF0.kit1.js".equals(LmsCore.frontRel("https://duetpower.in/lms/assets/index--Y7NmtF0.kit1.js")) && "content/hng.json".equals(LmsCore.frontRel("https://duetpower.in/lms/content/hng.json?v=kit1"))
            && "media/covers/kc-arm.svg".equals(LmsCore.frontRel("https://duetpower.in/lms/media/covers/kc-arm.svg")) && "js/duet-app.js".equals(LmsCore.frontRel("https://duetpower.in/lms/js/duet-app.js?v=a4")));
        ok("c2 the API, lesson media, other folders and other sites go to the network", LmsCore.frontRel("https://duetpower.in/lms/api/index.php?a=me") == null && LmsCore.frontRel("https://duetpower.in/lms/media/library/act-bo.mp4?v=3") == null
            && LmsCore.frontRel("https://duetpower.in/robotics/lab/") == null && LmsCore.frontRel("https://evil.example/lms/index.html") == null && LmsCore.frontRel("https://duetpower.in/lms/assets/../api/x") == null
            && LmsCore.frontRel("https://duetpower.in/lms/content/sub/x.json") == null && LmsCore.frontRel("https://duetpower.in/lmsx/index.html") == null);
        Map<String, String> libs = LmsCore.parseLibs("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js\tshell/lib/0a1b-three.min.js\nhttps://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js\tshell/lib/9f-GLTFLoader.js\n"
            + "https://evil.example/x.js\tshell/lib/x.js\nhttps://cdnjs.cloudflare.com/ajax/libs/pannellum/2.5.6/pannellum.js\t../../secret\n");
        ok("c23 [phone] downloads name the app, its site and a contact (Wikimedia User-Agent policy); the wait after 429/503 follows Retry-After (max 60 s), else 5/10/20/30 s",
            "DuetStemLmsApp/1.0.0 (https://duetpower.in/lms/; info@duetpower.in)".equals(LmsCore.storeAgent("1.0.0"))
            && LmsCore.retryAfterMs("2", 0) == 2000 && LmsCore.retryAfterMs("900", 0) == 60000 && LmsCore.retryAfterMs(null, 0) == 5000 && LmsCore.retryAfterMs(null, 1) == 10000
            && LmsCore.retryAfterMs("Wed, 21 Oct 2026 07:28:00 GMT", 2) == 20000 && LmsCore.retryAfterMs(null, 7) == 30000 && LmsCore.retryAfterMs("-3", 0) == 5000 && LmsCore.retryAfterMs("9223372036854775807", 0) == 60000);
        ok("c3 3D and 360° viewer libraries: the list the build made from the front end (only CDN viewer addresses, only files in shell/lib)", libs.size() == 2 && "shell/lib/0a1b-three.min.js".equals(libs.get("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js")) && libs.get("https://cdnjs.cloudflare.com/ajax/libs/three.js/r150/three.min.js") == null, libs);
        long[] r1 = LmsCore.range("bytes=100-199", 1000), r2 = LmsCore.range("bytes=900-", 1000), r3 = LmsCore.range("bytes=-50", 1000), r4 = LmsCore.range("bytes=0-5000", 1000);
        ok("c4 video byte ranges", Arrays.equals(r1, new long[]{100, 199}) && Arrays.equals(r2, new long[]{900, 999}) && Arrays.equals(r3, new long[]{950, 999}) && Arrays.equals(r4, new long[]{0, 999})
            && LmsCore.range("bytes=1000-", 1000) == null && LmsCore.range("bytes=5-2", 1000) == null && LmsCore.range("items=1-2", 1000) == null && LmsCore.range(null, 1000) == null && LmsCore.range("bytes=-", 1000) == null);
        ok("c5 links to other DUET apps open the app", "in.duetpower.stem.roboticslab".equals(LmsCore.appFor("https://duetpower.in/robotics/lab/?lesson=arm1&lang=hg")) && "in.duetpower.stem.solarsystem".equals(LmsCore.appFor("https://ashutoshduet.github.io/duet-lms-media/space/"))
            && "in.duetpower.stem.mathslab".equals(LmsCore.appFor("https://duetpower.in/maths/")) && LmsCore.appFor("https://duetpower.in/lms/#/x") == null && LmsCore.appFor("https://www.youtube.com/") == null && LmsCore.DUET_APPS.length == 9);
        ok("c6 only web, mail and phone links may leave the app", LmsCore.openable("https://x.org") && LmsCore.openable("mailto:a@b.c") && !LmsCore.openable("intent://x#Intent;end") && !LmsCore.openable("file:///sdcard/x") && !LmsCore.openable("javascript:alert(1)") && !LmsCore.openable(null));
        ok("c7 LMS pages stay in the app, the API and media do not count as pages", LmsCore.isLmsPage("https://duetpower.in/lms/#/lesson/act-bo") && LmsCore.isLmsPage("https://duetpower.in/lms") && !LmsCore.isLmsPage("https://duetpower.in/lms/api/school.php?a=sub.file&id=x") && !LmsCore.isLmsPage("https://duetpower.in/robotics/lab/")
            && !LmsCore.isLmsPage("https://duetpower.in/lms/media/library/guide.pdf") && !LmsCore.isLmsPage("https://duetpower.in/lms/guides/kit.PDF?v=2") && LmsCore.isLmsPage("https://duetpower.in/lms/index.html"));
        String inj = LmsCore.inject("<!doctype html>\n<html lang=\"en-IN\">\n<head>\n  <meta charset=\"utf-8\" />\n<script type=\"module\" src=\"./assets/index.js\"></script></head>", "k123");
        ok("c8 the app's layer (with this run's key) is the first script in <head>", inj.indexOf("<head><script>window.__duetKey=\"k123\"</script><script src=\"./js/duet-app.js?v=a4\"></script>") > 0 && inj.indexOf("duet-app.js") < inj.indexOf("type=\"module\""), inj.substring(0, Math.min(160, inj.length())));
        ok("c9 safe file names for Downloads", LmsCore.safeName("DUET-STEM-class-report-all-2026-12-06.csv").equals("DUET-STEM-class-report-all-2026-12-06.csv") && LmsCore.safeName("../../etc/passwd").equals("_.._etc_passwd") && LmsCore.safeName("..").equals("DUET-STEM-file")
            && LmsCore.safeName("a\u0000b:c?.pdf").equals("a_b_c_.pdf") && LmsCore.safeName(new String(new char[300]).replace('\0', 'x') + ".pdf").length() == 100, LmsCore.safeName("../../etc/passwd"));
        ok("c10 JSON text is safe inside the page", LmsCore.q("a\"b\\c</script>\n ").equals("\"a\\\"b\\\\c\\u003c/script>\\n\\u2028\"") && LmsCore.q(null).equals("null"));
        ok("c11 file types", LmsCore.mime("x.mp4").equals("video/mp4") && LmsCore.mime("a/b.webp").equals("image/webp") && LmsCore.mime("m.glb").equals("model/gltf-binary") && LmsCore.mime("y.json").equals("application/json") && LmsCore.mime("z.unknown").equals("application/octet-stream"));
        // #14: the address's ?query / #part never decide the type
        ok("c12 [#14] a video address with ?v=1.2 or #t=3 is still a video (it plays offline)", LmsCore.mime("https://duetpower.in/lms/media/library/v.mp4?v=1.2").equals("video/mp4") && LmsCore.mime("a.png#x.y").equals("image/png")
            && LmsCore.mime("https://x.org/dir.v2/file").equals("application/octet-stream") && LmsCore.mime("guide.PDF?dl=1").equals("application/pdf") && LmsCore.mime(null).equals("application/octet-stream"), LmsCore.mime("https://duetpower.in/lms/media/library/v.mp4?v=1.2"));
        // #5 / #6 / #17: what a navigation does
        String yt = "https://www.youtube.com/embed/abc", ytr = "https://www.youtube-nocookie.com/embed/abc?x=1", other = "https://en.wikipedia.org/wiki/Robot", pdf = "https://duetpower.in/lms/media/library/guide.pdf";
        ok("c13 [#5] a frame of a video / 3D / simulation site keeps its own loads and redirects inside the frame (never Chrome or YouTube on its own)",
            LmsCore.nav(yt, false, false) == LmsCore.NAV_IN && LmsCore.nav(ytr, false, false) == LmsCore.NAV_IN && LmsCore.nav("https://static.sketchfab.com/x", false, false) == LmsCore.NAV_IN
            && LmsCore.nav(other, false, false) == LmsCore.NAV_IN && LmsCore.nav("https://phet.colorado.edu/sims/html/x.html", false, true) == LmsCore.NAV_IN);
        ok("c14 [#5] a tap in a frame that goes to another site, or a page-wide jump out, goes to the page (adult check), never straight out; odd schemes are blocked",
            LmsCore.nav(other, false, true) == LmsCore.NAV_OUT && LmsCore.nav("https://www.youtube.com/watch?v=abc", true, true) == LmsCore.NAV_OUT && LmsCore.nav(other, true, false) == LmsCore.NAV_OUT
            && LmsCore.nav("intent://x#Intent;end", false, true) == LmsCore.NAV_BLOCK && LmsCore.nav("market://details?id=x", false, false) == LmsCore.NAV_BLOCK && LmsCore.nav("intent://x#Intent;end", true, true) == LmsCore.NAV_BLOCK
            && LmsCore.nav("mailto:a@b.c", true, true) == LmsCore.NAV_OUT && LmsCore.nav("tel:123", false, true) == LmsCore.NAV_BLOCK);
        ok("c14b [r2 #1] a tap inside a player may only open another player; YouTube's / Sketchfab's own pages are a way out (adult check)",
            LmsCore.nav("https://www.youtube.com/watch?v=abc", false, true) == LmsCore.NAV_OUT && LmsCore.nav("https://youtu.be/abc", false, true) == LmsCore.NAV_OUT
            && LmsCore.nav("https://www.youtube.com/@channel", false, true) == LmsCore.NAV_OUT && LmsCore.nav("https://m.youtube.com/watch?v=abc", false, true) == LmsCore.NAV_OUT
            && LmsCore.nav("https://sketchfab.com/3d-models/heart-abc", false, true) == LmsCore.NAV_OUT && LmsCore.nav("https://phet.colorado.edu/en/simulations/x", false, true) == LmsCore.NAV_OUT
            && LmsCore.nav("https://www.tinkercad.com/things/abc", false, true) == LmsCore.NAV_OUT && LmsCore.nav("https://www.youtube.com/embedx/abc", false, true) == LmsCore.NAV_OUT
            && LmsCore.nav("https://www.youtube.com/embed/xyz?autoplay=1", false, true) == LmsCore.NAV_IN && LmsCore.nav("https://www.youtube-nocookie.com/embed/xyz", false, true) == LmsCore.NAV_IN
            && LmsCore.nav("https://sketchfab.com/models/abc123/embed?autostart=1", false, true) == LmsCore.NAV_IN && LmsCore.nav("https://sketchfab.com/models/abc123/embedx", false, true) == LmsCore.NAV_OUT
            && LmsCore.nav("https://phet.colorado.edu/sims/html/ohms-law/latest/ohms-law_en.html", false, true) == LmsCore.NAV_IN && LmsCore.nav("https://www.tinkercad.com/embed/abc", false, true) == LmsCore.NAV_IN
            && LmsCore.nav("https://www.youtube.com/watch?v=abc", false, false) == LmsCore.NAV_IN);
        ok("c15 [#6] a lesson PDF / photo opened as the page goes to the page (viewer, from the device); the LMS and its API stay; in a frame it shows there",
            LmsCore.nav(pdf, true, true) == LmsCore.NAV_FILE && LmsCore.nav("https://duetpower.in/lms/guides/kit.pdf?v=2#p=3", true, false) == LmsCore.NAV_FILE && LmsCore.nav(pdf, false, false) == LmsCore.NAV_IN
            && LmsCore.nav("https://duetpower.in/lms/#/lesson/act-bo", true, true) == LmsCore.NAV_IN && LmsCore.nav("https://duetpower.in/lms/api/school.php?a=sub.file&id=x.pdf", true, true) == LmsCore.NAV_IN
            && LmsCore.isLmsFile(pdf) && !LmsCore.isLmsFile("https://duetpower.in/lms/assets/x.png") && !LmsCore.isLmsFile("https://duetpower.in/lms/api/x.pdf"));
        ok("c16 [#17] https://duetpower.in/lms without the slash becomes /lms/ (its files are relative to /lms/), also with ?… and #…",
            LmsCore.BASE.equals(LmsCore.slashFix("https://duetpower.in/lms")) && "https://duetpower.in/lms/#/course/act".equals(LmsCore.slashFix("https://duetpower.in/lms#/course/act")) && "https://duetpower.in/lms/?x=1".equals(LmsCore.slashFix("https://duetpower.in/lms?x=1"))
            && LmsCore.slashFix("https://duetpower.in/lms/") == null && LmsCore.slashFix("https://duetpower.in/lmsx") == null && LmsCore.nav("https://duetpower.in/lms", true, false) == LmsCore.NAV_FIX);
        ok("c17 [#17] viewer libraries: only three.js / Pannellum on their CDNs count", LmsCore.isViewerLib("https://cdnjs.cloudflare.com/ajax/libs/three.js/r150/three.min.js") && LmsCore.isViewerLib("https://cdn.jsdelivr.net/npm/three@0.150.1/examples/js/loaders/GLTFLoader.js")
            && LmsCore.isViewerLib("https://cdnjs.cloudflare.com/ajax/libs/pannellum/2.5.6/pannellum.css") && !LmsCore.isViewerLib("https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js") && !LmsCore.isViewerLib("https://evil.example/ajax/libs/three.js/r1/three.min.js")
            && !LmsCore.isViewerLib("https://cdnjs.cloudflare.com/ajax/libs/three.js/r1/../../x.js"));
        // Build 12: the app's toasts and the "hand in" chooser title follow the LMS language (words sent by duet-app.js)
        java.util.Map<String, String> wIn = new java.util.HashMap<>();
        wIn.put("nBack", "DUET STEM LMS band karne ke liye phir se back dabao"); wIn.put("nChoose", "फ़ोटो या फ़ाइल\tजमा करें\n");
        wIn.put("nSaved", "   "); wIn.put("evil", "x"); wIn.put("nNoApp", new String(new char[300]).replace('\0', 'a'));
        java.util.Map<String, String> wOut = LmsCore.words(wIn);
        ok("c40 [Build 12] app words: only the six known keys, one line each, at most 160 characters, empty ones dropped",
            wOut.size() == 3 && "DUET STEM LMS band karne ke liye phir se back dabao".equals(wOut.get("nBack")) && "फ़ोटो या फ़ाइल जमा करें".equals(wOut.get("nChoose"))
            && !wOut.containsKey("evil") && !wOut.containsKey("nSaved") && wOut.get("nNoApp").length() == 160, wOut);
        java.util.Map<String, String> wBack = LmsCore.wordsDecode(LmsCore.wordsEncode(wOut));
        ok("c41 [Build 12] app words kept between starts (Hindi and Hinglish survive the settings round trip)", wBack.equals(wOut) && LmsCore.wordsDecode("").isEmpty() && LmsCore.wordsDecode(null).isEmpty(), wBack);
        ok("c18 [#17] the bridge key: compared as UTF-8, nothing without it", LmsCore.keyOk("kéy-12", "kéy-12") && !LmsCore.keyOk("kéy-13", "kéy-12") && !LmsCore.keyOk(null, "k") && !LmsCore.keyOk("", "k"));
        ok("c19 [#17] a saved file's type: \"application/octet-stream\" or nothing -> the type of its name (so \"Open\" finds an app)", LmsCore.saveMime("application/octet-stream", "Report.PDF").equals("application/pdf") && LmsCore.saveMime("", "a.csv").equals("text/csv")
            && LmsCore.saveMime("text/csv; charset=utf-8", "x.bin").equals("text/csv") && LmsCore.saveMime("image/png", "x.pdf").equals("image/png") && LmsCore.saveMime("garbage", "x.zip").equals("application/zip"));
        ok("c20 [#12] file names from the server (Content-Disposition)", LmsCore.dispositionName("attachment; filename=\"Riya_hw.pdf\"; filename*=UTF-8''Riya%20%E0%A4%B9%20hw.pdf").equals("Riya ह hw.pdf")
            && LmsCore.dispositionName("inline; filename=\"a b.png\"").equals("a b.png") && LmsCore.dispositionName("attachment; filename=plain.txt").equals("plain.txt") && LmsCore.dispositionName(null).equals("") && LmsCore.dispositionName("inline").equals(""));
        LmsCore.SaveQ q = LmsCore.SaveQ.parse(""); q.add("c1", "s-1.bin", "report.csv", "text/csv"); q.add("c2", "s-2.bin", "hw\t.pdf", "application/pdf");
        LmsCore.SaveQ q2 = LmsCore.SaveQ.parse(q.text());               // the screen is made again: the queue comes back from the preferences
        LmsCore.SaveQ.Item h1 = q2.pop(), h2 = q2.head();
        ok("c21 [#12] Android 8-9 \"save as\": two files saved before the picker answers are both kept, in order, and survive the screen being made again",
            q2.size() == 1 && h1 != null && "c1".equals(h1.id) && "s-1.bin".equals(h1.file) && h2 != null && "c2".equals(h2.id) && "hw .pdf".equals(h2.name) && q.files().containsAll(Arrays.asList("s-1.bin", "s-2.bin"))
            && LmsCore.SaveQ.parse("x\t../evil\tn\tm\n").size() == 0, q.text().replace('\t', '|'));
        try {
            File cam = Files.createTempDirectory("duet-camera").toFile();
            for (String n : new String[]{"photo-1.jpg", "photo-2.jpg", "s-keep.bin"}) try (OutputStream os = new FileOutputStream(new File(cam, n))) { os.write(1); }
            int n = LmsCore.wipeDir(cam, new java.util.HashSet<>(Collections.singletonList("s-keep.bin")));
            String[] left = cam.list();
            ok("c22 [#16] sign-out wipe: the person's camera photos go (a file still waiting for \"save as\" stays)", n == 2 && left != null && left.length == 1 && left[0].equals("s-keep.bin"), Arrays.toString(left));
        } catch (Exception e) { ok("c22 [#16] sign-out wipe", false, e); }
    }

    static class Net implements LmsStore.Net { volatile boolean on = true, wifi = true; public boolean online() { return on; } public boolean unmetered() { return wifi; } }

    static void store() throws Exception {
        File dir = Files.createTempDirectory("duet-lms-store").toFile();
        Net net = new Net();
        List<String> ev = new CopyOnWriteArrayList<>();
        LmsStore s = new LmsStore(dir, net, "DuetStemLmsApp/test"); s.setListener(ev::add);
        String a = "https://media.test/lms/media/library/a.png", v = "https://media.test/lms/media/library/v.mp4?v=3", b = "https://media.test/x/b.webp", gone = "https://media.test/missing.jpg", h405 = "https://media.test/nohead/h.jpg";
        Map<String, Long> z = s.sizes(Arrays.asList(a, v, gone, h405), 10000);
        ok("s1 sizes before downloading (HEAD; a server without HEAD; a missing file = -1)", z.get(a) == A.length && z.get(v) == V.length && z.get(gone) == -1 && z.get(h405) == B.length, z);
        s.enqueue("L:one", "Lesson one", "{\"c\":\"act\",\"l\":\"one\"}", Arrays.asList(a, v), false);
        waitSt(s, "L:one", "done", 15000);
        LmsStore.Entry ea = s.get(a), evv = s.get(v + "#t=3");
        ok("s2 a lesson downloads: every file stored, the right bytes and type", ea != null && evv != null && same(s.fileOf(ea), A) && same(s.fileOf(evv), V) && "video/mp4".equals(evv.type) && "image/png".equals(ea.type), ea == null ? "none" : ea.type + " " + (evv == null ? "" : evv.type));
        ok("s3 progress events while downloading, then done", ev.stream().anyMatch(x -> x.contains("\"st\":\"run\"")) && ev.get(ev.size() - 1).contains("\"st\":\"done\"") && ev.get(ev.size() - 1).contains("\"n\":2,\"of\":2"), ev.size() + " events, last " + ev.get(ev.size() - 1));
        String list = s.listJson();
        ok("s4 the list for the page: lessons, stored addresses, used and free space", list.contains("\"id\":\"L:one\"") && list.contains(LmsCore.q(v)) && list.contains("\"used\":" + (A.length + V.length)) && list.contains("\"data\":{\"c\":\"act\",\"l\":\"one\"}"), list.substring(0, Math.min(200, list.length())));
        // Wi-Fi only on mobile data: waits; with Wi-Fi back it goes on
        s.wifiOnly = true; net.wifi = false;
        s.enqueue("L:two", "Lesson two", "{}", Arrays.asList(a, b), false);
        waitSt(s, "L:two", "wait-wifi", 5000);
        ok("s5 on mobile data with Wi-Fi only, the download waits", st(s, "L:two").equals("wait-wifi") && s.get(b) == null, st(s, "L:two"));
        net.wifi = true; s.kick(); waitSt(s, "L:two", "done", 15000);
        ok("s6 Wi-Fi back: it finishes (a file shared with lesson one is not downloaded again)", s.get(b) != null && same(s.fileOf(s.get(b)), B));
        // "use mobile data this time"
        net.wifi = false; s.enqueue("L:three", "Lesson three", "{}", Collections.singletonList(h405), true);
        waitSt(s, "L:three", "done", 15000);
        ok("s7 \"use mobile data this time\" downloads on mobile data", s.get(h405) != null); net.wifi = true;
        // a broken download goes on from where it stopped (byte range), and the file is complete
        String big = "https://media.test/lms/media/library/big.mp4";
        File part = new File(dir, LmsStore.sha1(big) + ".mp4.part");
        try (OutputStream os = new FileOutputStream(part)) { os.write(V, 0, 150_000); }
        Files.write(new File(dir, LmsStore.sha1(big) + ".mp4.part.v").toPath(), etag(V).getBytes("UTF-8"));   // the ETag kept with it
        ranges.clear();
        s.enqueue("L:four", "Lesson four", "{}", Collections.singletonList(big), false); waitSt(s, "L:four", "done", 15000);
        ok("s8 a half-done file continues with a byte range and ends complete", ranges.contains("bytes=150000-") && s.get(big) != null && same(s.fileOf(s.get(big)), V), ranges);
        // a missing file: the lesson ends with "err", the other files are kept
        String c2 = "https://media.test/c2.png";
        s.enqueue("L:five", "Lesson five", "{}", Arrays.asList(c2, gone), false); waitSt(s, "L:five", "err", 20000);
        ok("s9 a missing file: the lesson says what failed, the rest is stored", st(s, "L:five").equals("err") && s.groupJson("L:five").contains("\"failed\":1") && s.get(c2) != null, s.groupJson("L:five"));
        // stop
        slowMs = 40;
        String slow = "https://media.test/slow/v.mp4";
        s.enqueue("L:six", "Lesson six", "{}", Collections.singletonList(slow), false);
        Thread.sleep(400); s.stop("L:six"); Thread.sleep(600);
        ok("s10 stop: the download stops, nothing half-done is served", st(s, "L:six").equals("stopped") && s.get(slow) == null, st(s, "L:six"));
        slowMs = 0;
        // delete: shared files stay while another lesson uses them
        long used0 = s.used();
        long f1 = s.delete(Collections.singletonList("L:one"));
        ok("s11 deleting lesson one frees only its own files (a.png is still used by lesson two)", s.get(a) != null && s.get(v) == null && f1 == V.length && s.fileOf(s.get(a)).exists(), f1 + " freed");
        // the index survives a restart; a damaged file is not served
        LmsStore s2 = new LmsStore(dir, net, "t");
        ok("s12 after a restart the downloads are still there", s2.get(a) != null && s2.get(b) != null && s2.get(big) != null && s2.groupJson("L:two").contains("\"st\":\"done\"") && s2.used() == s.used(), s2.used() + " / " + s.used());
        File fb = s2.fileOf(s2.get(b)); try (OutputStream os = new FileOutputStream(fb, true)) { os.write(1); }
        LmsStore s3 = new LmsStore(dir, net, "t");
        ok("s13 a file changed on the disk is not served (it is fetched again)", s3.get(b) == null && s3.get(a) != null);
        long freed = s3.delete(Arrays.asList("L:two", "L:three", "L:four", "L:five", "L:six"));
        String[] left = dir.list((d, n) -> !n.startsWith("index"));
        ok("s14 deleting everything leaves no files behind", s3.used() == 0 && left != null && left.length == 0, Arrays.toString(left) + " " + freed);
        // offline: the download waits (not "err") and goes on when the network is back
        net.on = false; s3.enqueue("L:seven", "Lesson seven", "{}", Collections.singletonList(a), false);
        Thread.sleep(500);
        ok("s15 with no network the download waits", !st(s3, "L:seven").equals("err") && s3.get(a) == null, st(s3, "L:seven"));
        net.on = true; s3.kick(); waitSt(s3, "L:seven", "done", 15000);
        ok("s16 network back: it finishes", s3.get(a) != null);
        ok("s17 only https addresses are taken", noHttp(s3));
    }
    static boolean noHttp(LmsStore s) { s.enqueue("L:x", "x", "{}", Arrays.asList("http://media.test/a.png", "file:///etc/passwd", "javascript:1"), false); return s.groupJson("L:x").contains("\"of\":0"); }

    static String st(LmsStore s, String id) { String j = s.groupJson(id); int i = j.indexOf("\"st\":\""); return j.substring(i + 6, j.indexOf('"', i + 6)); }
    static void waitSt(LmsStore s, String id, String want, long ms) throws InterruptedException { long t = System.currentTimeMillis(); while (System.currentTimeMillis() - t < ms && !st(s, id).equals(want)) Thread.sleep(50); }
    static boolean same(File f, byte[] b) { try { return Arrays.equals(Files.readAllBytes(f.toPath()), b); } catch (Exception e) { return false; } }

    static String etag(byte[] b) { return "\"" + Integer.toHexString(Arrays.hashCode(b)) + "-" + b.length + "\""; }

    /** Build 8, review 1 (Google AI Studio): the store's fixes */
    static void review() throws Exception {
        File dir = Files.createTempDirectory("duet-lms-review").toFile();
        Net net = new Net();
        LmsStore s = LmsStore.shared(dir, net, "DuetStemLmsApp/test"), again = LmsStore.shared(new File(dir.getPath()), new Net(), "other");
        List<String> ev1 = new CopyOnWriteArrayList<>(), ev2 = new CopyOnWriteArrayList<>();
        LmsStore.Listener l1 = ev1::add, l2 = ev2::add;
        s.setListener(l1); again.setListener(l2); s.dropListener(l1);    // the old screen closes after the new one opened
        String a = "https://media.test/r/a.png";
        s.enqueue("L:r1", "r1", "{}", Collections.singletonList(a), false); waitSt(s, "L:r1", "done", 10000);
        ok("r1 [#3] one store per app process: a screen made again gets the same store and worker; a closed screen is let go, the new one hears the downloads", s == again && ev1.isEmpty() && !ev2.isEmpty() && s.get(a) != null, ev1.size() + "/" + ev2.size());
        again.dropListener(l2); int n2 = ev2.size();
        s.enqueue("L:r2", "r2", "{}", Collections.singletonList("https://media.test/r/c2.png"), false); waitSt(s, "L:r2", "done", 10000);
        ok("r2 [#3] after the last screen closed nothing is sent to it", ev2.size() == n2);

        // #7: a broken download of a file that changed on the server meanwhile
        String cu = "https://media.test/chg/c.mp4";
        byte[] old = chg; chgTag = "\"v1\"";
        File cp = new File(dir, LmsStore.sha1(cu) + ".mp4.part"), cv = new File(dir, LmsStore.sha1(cu) + ".mp4.part.v");
        try (OutputStream os = new FileOutputStream(cp)) { os.write(old, 0, 100_000); }
        Files.write(cv.toPath(), "\"v1\"".getBytes("UTF-8"));
        chg = data(320_000, 9); chgTag = "\"v2\"";                        // the file is changed on the server
        gets.clear();
        s.enqueue("L:chg", "chg", "{}", Collections.singletonList(cu), false); waitSt(s, "L:chg", "done", 15000);
        ok("r3 [#7] resuming a file that changed on the server: If-Range with the kept ETag, the server sends it whole, the stored file is the new one (never old head + new tail)",
            s.get(cu) != null && same(s.fileOf(s.get(cu)), chg) && gets.stream().anyMatch(g -> g.startsWith("/chg/c.mp4|bytes=100000-|\"v1\"")) && !cv.exists(), gets);
        String nu = "https://media.test/nov/v.mp4";
        File np = new File(dir, LmsStore.sha1(nu) + ".mp4.part");
        try (OutputStream os = new FileOutputStream(np)) { os.write(data(150_000, 77), 0, 150_000); }    // not even the same bytes
        gets.clear();
        s.enqueue("L:nov", "nov", "{}", Collections.singletonList(nu), false); waitSt(s, "L:nov", "done", 15000);
        ok("r4 [#7] a half file with nothing that proves it is the same version starts again from the first byte", s.get(nu) != null && same(s.fileOf(s.get(nu)), V) && gets.stream().noneMatch(g -> g.startsWith("/nov/") && !g.contains("|-|")), gets);
        String du = "https://media.test/chg/d.mp4";
        File dp = new File(dir, LmsStore.sha1(du) + ".mp4.part"), dv = new File(dir, LmsStore.sha1(du) + ".mp4.part.v");
        try (OutputStream os = new FileOutputStream(dp)) { os.write(chg, 0, 120_000); }
        Files.write(dv.toPath(), chgTag.getBytes("UTF-8"));
        gets.clear();
        s.enqueue("L:same", "same", "{}", Collections.singletonList(du), false); waitSt(s, "L:same", "done", 15000);
        ok("r5 [#7] the same version (ETag matches): it goes on from where it stopped", s.get(du) != null && same(s.fileOf(s.get(du)), chg) && gets.stream().anyMatch(g -> g.startsWith("/chg/d.mp4|bytes=120000-|")) && !dv.exists(), gets);

        // #8: a full device
        s.freeSpace = () -> LmsStore.RESERVE - 1;
        gets.clear();
        s.enqueue("L:sp1", "sp1", "{}", Collections.singletonList("https://media.test/sp/1.png"), false);
        s.enqueue("L:sp2", "sp2", "{}", Collections.singletonList("https://media.test/sp/2.png"), false);
        waitSt(s, "L:sp2", "space", 5000); Thread.sleep(300);
        ok("r6 [#8] with less than 50 MB free nothing is downloaded: every waiting lesson stops with \"space\" (no tries)", st(s, "L:sp1").equals("space") && st(s, "L:sp2").equals("space") && gets.stream().noneMatch(g -> g.startsWith("/sp/")), st(s, "L:sp1") + " " + st(s, "L:sp2") + " " + gets);
        AtomicInteger checks = new AtomicInteger();
        s.freeSpace = () -> checks.incrementAndGet() <= 2 ? Long.MAX_VALUE / 4 : LmsStore.RESERVE - 1;   // the device fills up while downloading
        String hu = "https://media.test/huge/h.mp4"; gets.clear();
        s.enqueue("L:huge", "huge", "{}", Collections.singletonList(hu), false); waitSt(s, "L:huge", "space", 15000);
        ok("r7 [#8] the device fills up during a download: it stops at once with \"space\" (one request, no 3 tries)", st(s, "L:huge").equals("space") && s.get(hu) == null && gets.stream().filter(g -> g.startsWith("/huge/")).count() == 1, st(s, "L:huge") + " " + gets);
        s.freeSpace = () -> Long.MAX_VALUE / 4; gets.clear();
        s.enqueue("L:huge", "huge", "{}", Collections.singletonList(hu), false); waitSt(s, "L:huge", "done", 20000);
        ok("r8 [#8] with room again \"Try again\" finishes it (from where it stopped)", s.get(hu) != null && same(s.fileOf(s.get(hu)), HUGE) && gets.stream().anyMatch(g -> g.startsWith("/huge/h.mp4|bytes=") && !g.startsWith("/huge/h.mp4|bytes=0-")), gets);

        // #11: a file that failed for a stopped lesson is tried again for the next lesson
        flaky = true; slowMs = 40;
        String fl = "https://media.test/flaky/x.png", sl = "https://media.test/slow/fv.mp4";
        s.enqueue("L:f1", "f1", "{}", Arrays.asList(fl, sl), false);
        long t0 = System.currentTimeMillis(); while (System.currentTimeMillis() - t0 < 5000 && gets.stream().noneMatch(g -> g.startsWith("/slow/fv.mp4"))) Thread.sleep(50);
        Thread.sleep(200); s.stop("L:f1"); Thread.sleep(300); slowMs = 0; flaky = false;
        s.enqueue("L:f2", "f2", "{}", Collections.singletonList(fl), false); waitSt(s, "L:f2", "done", 10000);
        ok("r9 [#11] a file that failed in a lesson that was then stopped is downloaded for the next lesson (not skipped)", st(s, "L:f2").equals("done") && s.get(fl) != null, st(s, "L:f2"));

        // #15: sizes before downloading – one pool of at most 4 threads, a newer request stops an older one
        List<String> slowHeads = new ArrayList<>(); for (int i = 0; i < 6; i++) slowHeads.add("https://media.test/slowhead/" + i + ".png");
        long[] took = {0}; List<Map<String, Long>> res = new CopyOnWriteArrayList<>();
        Thread th = new Thread(() -> { long t = System.currentTimeMillis(); res.add(s.sizes(slowHeads, 15000)); took[0] = System.currentTimeMillis() - t; }); th.start();
        Thread.sleep(400);
        long tz = System.currentTimeMillis();
        Map<String, Long> z2 = s.sizes(Collections.singletonList("https://media.test/x/b.webp?fresh=1"), 10000);
        long took2 = System.currentTimeMillis() - tz;
        th.join(10000);
        for (int i = 0; i < 6; i++) s.sizes(Collections.singletonList("https://media.test/x/b.webp?n=" + i), 8000);
        ok("r10 [#15] leaving a course page stops its size checks (their connections closed); every check shares one pool of at most 4 threads", took[0] < 2500 && !res.isEmpty() && res.get(0).values().stream().allMatch(v -> v == -1) && z2.get("https://media.test/x/b.webp?fresh=1") == B.length && took2 < 2000 && s.headThreads.get() <= 4,
            took[0] + " ms / " + took2 + " ms, threads " + s.headThreads.get() + ", " + z2);

        // #17: a viewer library a later web update loads is kept for offline use the first time it is loaded online
        String lib = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r150/three.min.js", jq = "https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js";
        s.keepLib(lib); s.keepLib(jq);
        waitSt(s, LmsStore.LIBS_GROUP, "done", 10000);
        ok("r11 [#17] a newer three.js is kept by the app the first time it is loaded online (other scripts are not)", s.get(lib) != null && s.get(jq) == null && same(s.fileOf(s.get(lib)), A), s.groupJson(LmsStore.LIBS_GROUP));

        // real-phone check: Wikimedia answers "429 too many requests" (with Retry-After) – the app waits as asked and goes on
        busyLeft.set(2); String bz = "https://media.test/busy/w.png"; long tb = System.currentTimeMillis();
        s.enqueue("L:bz", "bz", "{}", Collections.singletonList(bz), false); waitSt(s, "L:bz", "done", 20000);
        long tookB = System.currentTimeMillis() - tb;
        ok("r12 [phone] a 429 answer is waited out (Retry-After) and the file still downloads; it is not counted as failed", st(s, "L:bz").equals("done") && s.get(bz) != null && same(s.fileOf(s.get(bz)), A) && tookB >= 1800 && busyLeft.get() <= 0,
            st(s, "L:bz") + " in " + tookB + " ms");
    }

    /* ======================= Build 24: sheet links, reminders, children on one phone, classroom share ======================= */
    static void b24() throws Exception {
        // sheet / share links: our own address on duetpower.in only
        ok("b1 a worksheet / lab chart / sheet code / share QR address → the LMS page that opens it",
            "https://duetpower.in/lms/?go=l.act-relay".equals(LmsCore.goTarget("https://duetpower.in/lms/go/?l=act-relay"))
            && "https://duetpower.in/lms/?go=r.c_solar".equals(LmsCore.goTarget("https://www.duetpower.in/lms/go/?r=c_solar"))
            && "https://duetpower.in/lms/?go=c.FWEP99".equals(LmsCore.goTarget("https://duetpower.in/lms/go/index.html?c=fwe-p99"))
            && "https://duetpower.in/lms/?go=s.192.168.1.5:8765.ACDEFH34".equals(LmsCore.goTarget("https://duetpower.in/lms/go/?s=192.168.1.5:8765&k=acde-fh34")));
        ok("b2 anything else is not a sheet link (another path or site, a bad id, script in the id, a bad share code)",
            LmsCore.goTarget("https://duetpower.in/lms/?l=x") == null && LmsCore.goTarget("https://evil.example/lms/go/?l=act") == null && LmsCore.goTarget("https://duetpower.in/lms/go/?l=../api") == null
            && LmsCore.goTarget("https://duetpower.in/lms/go/?l=%3Cscript%3E") == null && LmsCore.goTarget("https://duetpower.in/lms/go/?s=evil.example:80&k=ACDEFH34") == null
            && LmsCore.goTarget("https://duetpower.in/lms/go/?s=192.168.1.5:8765&k=ABCDEFGH") == null && LmsCore.goTarget("https://duetpower.in/lms/gox/?l=act") == null && LmsCore.goTarget(null) == null);
        ok("b3 a sheet link opened inside the app is loaded as its LMS page (NAV_FIX); in a frame it stays", LmsCore.nav("https://duetpower.in/lms/go/?l=act-relay", true, true) == LmsCore.NAV_FIX
            && LmsCore.nav("https://duetpower.in/lms/go/?l=act-relay", false, false) == LmsCore.NAV_IN && "https://duetpower.in/lms/?go=l.act-relay".equals(LmsCore.fixUrl("https://duetpower.in/lms/go/?l=act-relay")) && LmsCore.BASE.equals(LmsCore.fixUrl("https://duetpower.in/lms")));
        // reminders
        java.util.TimeZone ist = java.util.TimeZone.getTimeZone("Asia/Kolkata");
        java.util.Calendar c = java.util.Calendar.getInstance(ist); c.clear(); c.set(2026, java.util.Calendar.DECEMBER, 9, 22, 30); long t2230 = c.getTimeInMillis();
        c.set(2026, java.util.Calendar.DECEMBER, 10, 7, 0); long t0700 = c.getTimeInMillis(); c.set(2026, java.util.Calendar.DECEMBER, 9, 12, 0); long noon = c.getTimeInMillis();
        ok("b4 quiet hours over midnight (21:00–07:00): 22:30 is quiet and moves to 07:00 next morning; noon is not quiet; from = to means never",
            LmsCore.inQuiet(t2230, 1260, 420, ist) && LmsCore.afterQuiet(t2230, 1260, 420, ist) == t0700 && !LmsCore.inQuiet(noon, 1260, 420, ist) && LmsCore.afterQuiet(noon, 1260, 420, ist) == noon && !LmsCore.inQuiet(t2230, 600, 600, ist));
        java.util.List<LmsCore.Slot> tt = new java.util.ArrayList<>(); tt.add(new LmsCore.Slot(1 << 4, 10 * 60 + 30, "Science"));   // Thursday 10:30
        c.set(2026, java.util.Calendar.DECEMBER, 9, 8, 0); long wed8 = c.getTimeInMillis();               // Wednesday 9 Dec 2026, 08:00
        java.util.List<LmsCore.Rem> cr = LmsCore.classRems("p0", tt, wed8, ist, 2, "Class starts in 10 minutes: {n}");
        c.set(2026, java.util.Calendar.DECEMBER, 10, 10, 20); long thu1020 = c.getTimeInMillis();
        ok("b5 a class on Thursdays at 10:30 → a reminder on Thursday 10 Dec at 10:20, with its name", cr.size() == 1 && cr.get(0).at == thu1020 && cr.get(0).id.equals("c:0:2026-12-10") && cr.get(0).text.equals("Class starts in 10 minutes: Science"), cr.isEmpty() ? "none" : cr.get(0).id + " " + cr.get(0).at);
        java.util.List<LmsCore.Rem> all = new java.util.ArrayList<>(cr);
        all.add(new LmsCore.Rem("p0", "d:act-relay:2026-12-10", t2230, "Work due tomorrow", "x", "")); all.add(new LmsCore.Rem("p0", "m:act-servo:1", wed8 - 3 * 86_400_000L, "Teacher checked", "y", ""));
        java.util.List<LmsCore.Rem> now = new java.util.ArrayList<>();
        long next = LmsCore.due(all, new java.util.HashSet<>(), t2230, true, 1260, 420, ist, now);
        ok("b6 at 22:30 in the quiet hours nothing shows; the due-work reminder waits for 07:00 (the next alarm); a 3-day-old one is dropped", now.isEmpty() && next == t0700, next + " " + now.size());
        now.clear(); next = LmsCore.due(all, new java.util.HashSet<>(java.util.Arrays.asList("p0|c:0:2026-12-10")), t0700, true, 1260, 420, ist, now);
        ok("b7 at 07:00 the due-work reminder shows; the class reminder already shown is not shown twice; nothing else waits", now.size() == 1 && now.get(0).id.startsWith("d:") && next == 0, now.size() + " " + next);
        java.util.List<LmsCore.Slot> early = new java.util.ArrayList<>(); early.add(new LmsCore.Slot(1 << 4, 7 * 60 + 5, "Yoga"));
        java.util.List<LmsCore.Rem> er = LmsCore.classRems("p0", early, wed8, ist, 2, null); now.clear();
        ok("b8 a class reminder in the quiet hours (06:55) is left out, never moved", er.size() == 1 && LmsCore.when(er.get(0), wed8, true, 1260, 420, ist) == -1 && LmsCore.when(er.get(0), wed8, false, 1260, 420, ist) == er.get(0).at);
        java.util.List<LmsCore.Rem> rr = new java.util.ArrayList<>(); java.util.List<LmsCore.Slot> ts = new java.util.ArrayList<>();
        LmsCore.planDecode("p1", LmsCore.planEncode(all.subList(1, 3), tt) + "R\tx:evil\t1\ta\tb\tc\nS\t3\t9999\tbad\n", rr, ts);
        ok("b9 a child's plan kept in the settings and read back (only d:/m: reminders and real times)", rr.size() == 2 && rr.get(0).pid.equals("p1") && rr.get(0).id.equals("d:act-relay:2026-12-10") && ts.size() == 1 && ts.get(0).min == 630 && ts.get(0).label.equals("Science"), rr.size() + " " + ts.size());
        ok("b10 a reminder opens its lesson through our own sheet link; anything odd gives no link", LmsCore.remGo("act-relay").equals("https://duetpower.in/lms/go/?l=act-relay") && LmsCore.remGo("../x").isEmpty() && LmsCore.minuteOf("07:05") == 425 && LmsCore.minuteOf("25:00") == -1);
        java.util.Map<String, String> w = new java.util.HashMap<>(); w.put("nRemClass", "10 मिनट में क्लास शुरू: {n}"); w.put("evil", "x");
        ok("b11 the reminders' words in the LMS language are among the app's own few words (nothing else)", LmsCore.words(w).size() == 1 && LmsCore.wordsDecode(LmsCore.wordsEncode(LmsCore.words(w))).get("nRemClass").contains("मिनट"));
        // children on one phone
        java.util.List<LmsCore.Prof> ps = LmsCore.profsDecode("pabc123\tBina\t1\np0\tAsha\t0\nbad id\tX\t2\npabc123\tdup\t3\n");
        ok("b12 the children list: the first child p0 always there, bad and repeated ids left out, at most 6", ps.size() == 2 && ps.get(0).id.equals("pabc123") && ps.get(1).name.equals("Asha") && LmsCore.profsDecode("").get(0).id.equals("p0")
            && LmsCore.profsDecode("p1aaaaa\tA\t0\np2aaaaa\tB\t0\np3aaaaa\tC\t0\np4aaaaa\tD\t0\np5aaaaa\tE\t0\np6aaaaa\tF\t0\n").size() == 6, ps.size());
        ok("b13 a child's name: one line, no markup, at most 24 characters; empty → none", "Riya Sharma".equals(LmsCore.profName("  Riya\tSharma ")) && "Riya".equals(LmsCore.profName("<Riya>\n")) && LmsCore.profName(" \n\t ") == null && LmsCore.profName("x".repeat(40)).length() == 24 && LmsCore.profName("") == null);
        ok("b14 the LMS session cookie of a child: read only when it looks like a session id; set again on /lms/ (Secure, HttpOnly)",
            "abc123,-X".equals(LmsCore.cookieValue("a=1; duetlms2=abc123,-X; b=2", "duetlms2")) && LmsCore.cookieValue("duetlms2=a;b", "duetlms2") != null && LmsCore.cookieValue("duetlms2=<x>", "duetlms2") == null
            && LmsCore.cookieSet("abc").startsWith("duetlms2=abc; Max-Age=2592000; Path=/lms/; Secure; HttpOnly") && LmsCore.cookieClear().contains("Max-Age=0"));
        java.security.SecureRandom r = new java.security.SecureRandom();
        String h1 = LmsCore.pinMake("2468", r), h2 = LmsCore.pinMake("2468", r);
        ok("b15 the parent PIN is kept only as a salted PBKDF2 hash (two hashes of one PIN differ; the PIN is not in it)", h1.startsWith("p2$40000$") && !h1.equals(h2) && !h1.contains("2468") && LmsCore.pinOk("2468", h1) && LmsCore.pinOk("2468", h2) && !LmsCore.pinOk("2469", h1) && !LmsCore.pinOk("", h1) && !LmsCore.pinOk("2468", "p2$1$x$y"));
        boolean threw = false; try { LmsCore.pinMake("12a4", r); } catch (IllegalArgumentException e) { threw = true; }
        ok("b16 a PIN is 4–8 digits; after 5 wrong tries the lock waits 30 s, then twice as long each time, at most an hour", threw && LmsCore.pinValid("1234") && !LmsCore.pinValid("123") && !LmsCore.pinValid("123456789")
            && LmsCore.lockWaitMs(4) == 0 && LmsCore.lockWaitMs(5) == 30000 && LmsCore.lockWaitMs(6) == 60000 && LmsCore.lockWaitMs(40) == 3_600_000L);
        // classroom share: codes, checks, the list
        String code = ShareCore.newCode(r);
        ok("b17 a share code: 8 signs that are hard to mix up; typed with a dash, spaces or small letters it is the same code", code.length() == 8 && code.chars().allMatch(ch -> ShareCore.ALPHA.indexOf(ch) >= 0)
            && code.equals(ShareCore.normCode(" " + code.substring(0, 4).toLowerCase() + "-" + code.substring(4) + " ")) && ShareCore.normCode("ABCDEFGH") == null && ShareCore.normCode("ACDE-FH3") == null && "ACDE-FH34".equals(ShareCore.showCode("ACDEFH34")));
        ok("b18 only lesson media may be shared (never a page, a script, JSON or an SVG)", ShareCore.shareable("https://duetpower.in/lms/media/library/a.mp4?v=3") && ShareCore.shareable("https://upload.wikimedia.org/x/y.JPG")
            && !ShareCore.shareable("https://duetpower.in/lms/index.html") && !ShareCore.shareable("https://duetpower.in/lms/js/x.js") && !ShareCore.shareable("https://duetpower.in/lms/media/a.svg") && !ShareCore.shareable("http://duetpower.in/a.png") && !ShareCore.shareable("https://duetpower.in/../a.png"));
        ok("b19 only devices of the local network are answered", ShareCore.localPeer(java.net.InetAddress.getByName("192.168.43.12")) && ShareCore.localPeer(java.net.InetAddress.getByName("10.0.0.7")) && ShareCore.localPeer(java.net.InetAddress.getByName("172.20.1.1"))
            && ShareCore.localPeer(java.net.InetAddress.getByName("127.0.0.1")) && ShareCore.localPeer(java.net.InetAddress.getByName("fe80::1")) && !ShareCore.localPeer(java.net.InetAddress.getByName("8.8.8.8")) && !ShareCore.localPeer(java.net.InetAddress.getByName("2001:4860::1")));
        Object j = ShareCore.json("{\"a\":[1,2.5,\"x\\u0041\\n\"],\"b\":{\"c\":true,\"d\":null}}");
        boolean bad = false; try { ShareCore.json("{\"a\":}"); } catch (java.io.IOException e) { bad = true; }
        ok("b20 the small JSON reader (the share list)", j instanceof Map && ((List<?>) ((Map<?, ?>) j).get("a")).get(2).equals("xA\n") && bad);
        // a teacher's share on this computer, and a "student" store that has no internet
        File tdir = Files.createTempDirectory("duet-share-t").toFile(), sdir = Files.createTempDirectory("duet-share-s").toFile();
        byte[] P = data(150_000, 7), Q = data(2_500_000, 8);
        File fp = new File(tdir, "p.jpg"), fq = new File(tdir, "q.mp4"); Files.write(fp.toPath(), P); Files.write(fq.toPath(), Q);
        ShareCore.Manifest m = new ShareCore.Manifest(); m.sid = "a1b2c3d4e5f6"; m.course = "act"; m.title = "Actuators";
        String up = "https://duetpower.in/lms/media/library/p.jpg", uq = "https://duetpower.in/lms/media/library/q.mp4?v=2";
        m.items.add(item(up, fp, "image/jpeg")); m.items.add(item(uq, fq, "video/mp4"));
        ShareCore.Server srv = new ShareCore.Server(m, "ACDEFH34");
        int port = srv.start(java.net.InetAddress.getByName("127.0.0.1"), ShareCore.PORT_FROM, ShareCore.PORT_TO);
        try {
            boolean wrong = false; try { ShareCore.join("127.0.0.1", port, "ACDEFH33", null, 5000); } catch (java.io.IOException e) { wrong = "code".equals(e.getMessage()); }
            ShareCore.Remote rem = ShareCore.join("127.0.0.1", port, "acde-fh34", null, 5000);
            ok("b21 joining: a wrong code is refused (403), the right one gives the checked list (MAC with the code)", wrong && rem.m.items.size() == 2 && rem.sid().equals("a1b2c3d4e5f6") && rem.byUrl.get(uq).sha.equals(ShareCore.sha256(fq)), port);
            int c1, c2, c3; try (ShareCore.Resp x = ShareCore.get("127.0.0.1", port, "/f/" + rem.byUrl.get(up).sha, null, null, 5000)) { c1 = x.status; }
            try (ShareCore.Resp x = ShareCore.get("127.0.0.1", port, "/f/../../etc/passwd?t=" + rem.token, null, null, 5000)) { c2 = x.status; }
            try (ShareCore.Resp x = ShareCore.get("127.0.0.1", port, "/f/" + "0".repeat(64) + "?t=" + rem.token, null, null, 5000)) { c3 = x.status; }
            ok("b22 no token: 403; any other path or a file not in the list: 404", c1 == 403 && c2 == 404 && c3 == 404, c1 + " " + c2 + " " + c3);
            // the student's store: no internet at all; the lesson files come from the teacher's device, checked by SHA-256
            Net off = new Net(); off.on = false;
            LmsStore st = new LmsStore(sdir, off, "DuetStemLmsApp/test");
            // half of the video is already here from a broken transfer: it goes on with a byte range
            String qn = LmsStore.sha1(uq) + LmsStore.ext(uq);
            Files.write(new File(sdir, qn + ".part").toPath(), Arrays.copyOf(Q, 1_000_000)); Files.write(new File(sdir, qn + ".part.v").toPath(), ("sha256:" + rem.byUrl.get(uq).sha).getBytes("UTF-8"));
            long out0 = srv.bytes.get();
            st.setLan(rem);
            st.enqueue("L:act-bo", "Lesson", "{}", Arrays.asList(up, uq), false, rem.sid());
            waitSt(st, "L:act-bo", "done", 20000);
            LmsStore.Entry ep = st.get(up), eq = st.get(uq);
            ok("b23 with no internet both lesson files come from the teacher's device and are kept under their own addresses (right bytes, type)", "done".equals(st(st, "L:act-bo")) && ep != null && eq != null && same(st.fileOf(ep), P) && same(st.fileOf(eq), Q) && "video/mp4".equals(eq.type), st(st, "L:act-bo"));
            long sent = srv.bytes.get() - out0;
            ok("b24 a broken transfer goes on where it stopped (only the rest is sent: Range + If-Range with the SHA-256)", sent == P.length + (Q.length - 1_000_000), sent);
            // the teacher's file changed after the list was made: the student never keeps it
            Files.write(fp.toPath(), data(150_000, 99));
            LmsStore st2 = new LmsStore(Files.createTempDirectory("duet-share-s2").toFile(), off, "DuetStemLmsApp/test");
            st2.setLan(rem); st2.enqueue("L:act-l298", "Lesson", "{}", Arrays.asList(up), false, rem.sid());
            waitSt(st2, "L:act-l298", "err", 20000);
            ok("b25 a file that does not match its SHA-256 is never kept (the lesson says a file did not come)", st2.get(up) == null && "err".equals(st(st2, "L:act-l298")), st(st2, "L:act-l298"));
            // a busy teacher's device (all places taken): the student's app waits as asked, then gives up for now
            srv.maxClients = 0; LmsStore.lanWaitMs = 4000; Files.write(fp.toPath(), P);
            LmsStore st3 = new LmsStore(Files.createTempDirectory("duet-share-s3").toFile(), off, "DuetStemLmsApp/test");
            st3.setLan(rem); st3.enqueue("L:act-relay", "Lesson", "{}", Arrays.asList(up), false, rem.sid());
            waitSt(st3, "L:act-relay", "err", 30000);
            ok("b26 a busy teacher's device answers 503 + Retry-After; the student's app waits, then the lesson says try again", "err".equals(st(st3, "L:act-relay")) && st3.get(up) == null, st(st3, "L:act-relay"));
            srv.maxClients = ShareCore.MAX_CLIENTS;
            // 20 wrong tokens: that device is refused for the rest of the share
            for (int i = 0; i < 20; i++) try (ShareCore.Resp x = ShareCore.get("127.0.0.1", port, "/m?t=" + "0".repeat(32), null, null, 5000)) { /* refused */ }
            int c4; try (ShareCore.Resp x = ShareCore.get("127.0.0.1", port, "/m?t=" + rem.token, null, null, 5000)) { c4 = x.status; }
            ok("b27 a device that tried 20 wrong codes is refused for the rest of the share, even with the right one", c4 == 403, c4);
            // the list proves the code: a device without it cannot pass off its own list
            ShareCore.Server fake = new ShareCore.Server(m, "HJKMNPRT"); int fport = fake.start(java.net.InetAddress.getByName("127.0.0.1"), 0, 0);
            boolean refused; try { ShareCore.join("127.0.0.1", fport, "ACDEFH34", null, 5000); refused = false; } catch (java.io.IOException e) { refused = "code".equals(e.getMessage()); }
            fake.stop();
            ok("b28 another device with another code: the student's app refuses it", refused);
            srv.maxMs = 1; ok("b29 the share ends after its time (an hour in the app) or 20 idle minutes", srv.expired(System.currentTimeMillis() + 5) && "time".equals(srv.endWhy));
        } finally { srv.stop(); }
        boolean gone; try (ShareCore.Resp x = ShareCore.get("127.0.0.1", port, "/m", null, null, 2000)) { gone = false; } catch (java.io.IOException e) { gone = true; }
        ok("b30 a stopped share answers nothing any more", gone);
    }
    /* review r1 (#4, #1) */
    static void r1() throws Exception {
        String[] a = LmsCore.viewTarget("https://duetpower.in/lms/go/?l=act-relay", "p0", "p0"), b = LmsCore.viewTarget("https://duetpower.in/lms/", "p0", "p0"),
            c = LmsCore.viewTarget("https://duetpower.in/lms/go/?l=act-relay", "pbina01", "p0"), d = LmsCore.viewTarget("https://duetpower.in/lms/go/?l=act-relay", null, "p0"),
            e = LmsCore.viewTarget("https://duetpower.in/lms/", "pbina01", "p0");
        ok("b31 [review r1] a tapped reminder: a lesson reminder loads its lesson; a class-time reminder (no lesson) loads nothing, so an open app only comes to the front; another child's asks the page first",
            "https://duetpower.in/lms/?go=l.act-relay".equals(a[0]) && a[1] == null && b[0] == null && b[1] == null && c[0] == null && c[1].contains("\"pid\":\"pbina01\"") && c[1].contains("go=l.act-relay")
            && "https://duetpower.in/lms/?go=l.act-relay".equals(d[0]) && e[0] == null && e[1].contains("\"go\":\"\""), java.util.Arrays.toString(b) + java.util.Arrays.toString(c));
        // a guard on the activity's source (Android-only code): onDestroy stops a classroom share whatever the reason
        File src = new File("src/LmsActivity.java"); String code = src.isFile() ? new String(Files.readAllBytes(src.toPath()), "UTF-8") : "";
        int i = code.indexOf("protected void onDestroy()"), j = i < 0 ? -1 : code.indexOf("super.onDestroy()", i);
        String body = i < 0 || j < 0 ? "" : code.substring(i, j);
        ok("b32 [review r1] the screen's onDestroy always stops a classroom share (also when the screen is made again)", body.contains("sh.stop(\"away\")") && !body.contains("isChangingConfigurations"), src.isFile() ? body.length() : "no source");
    }
    static ShareCore.Item item(String url, File f, String type) throws java.io.IOException { ShareCore.Item it = new ShareCore.Item(); it.url = url; it.file = f; it.size = f.length(); it.type = type; it.sha = ShareCore.sha256(f); return it; }

    static void serve(HttpExchange x) throws java.io.IOException {
        String p = x.getRequestURI().getPath(); byte[] body; String type; String tag = null; boolean noTag = false;
        if (p.startsWith("/chg/")) { body = chg; type = "video/mp4"; tag = chgTag; }
        else if (p.startsWith("/nov/")) { body = V; type = "video/mp4"; noTag = true; }
        else if (p.startsWith("/huge/")) { body = HUGE; type = "video/mp4"; }
        else if (p.startsWith("/busy/")) {
            if (!"HEAD".equals(x.getRequestMethod()) && busyLeft.getAndDecrement() > 0) { x.getResponseHeaders().add("Retry-After", "1"); x.sendResponseHeaders(429, -1); x.close(); return; }
            body = A; type = "image/png"; }
        else if (p.startsWith("/flaky/")) { if (flaky) { x.sendResponseHeaders(404, -1); x.close(); return; } body = A; type = "image/png"; }
        else if (p.startsWith("/sp/")) { body = A; type = "image/png"; }
        else if (p.endsWith("three.min.js") || p.endsWith("jquery.min.js")) { body = A; type = "text/javascript"; }
        else if (p.startsWith("/slowhead/")) { body = A; type = "image/png"; if ("HEAD".equals(x.getRequestMethod())) try { Thread.sleep(3000); } catch (InterruptedException ie) { /* go on */ } }
        else if (p.endsWith("/a.png") || p.endsWith("/c2.png")) { body = A; type = "image/png"; }
        else if (p.endsWith("v.mp4") || p.endsWith("big.mp4")) { body = V; type = "video/mp4"; }
        else if (p.endsWith("/b.webp") || p.endsWith("/h.jpg")) { body = B; type = p.endsWith(".jpg") ? "image/jpeg" : "image/webp"; }
        else { x.sendResponseHeaders(404, -1); x.close(); return; }
        if ("HEAD".equals(x.getRequestMethod())) {
            headCalls.incrementAndGet();
            if (p.startsWith("/nohead/")) { x.sendResponseHeaders(405, -1); x.close(); return; }
            x.getResponseHeaders().add("Content-Type", type); x.getResponseHeaders().add("Content-Length", String.valueOf(body.length)); x.sendResponseHeaders(200, -1); x.close(); return;
        }
        String rh = x.getRequestHeaders().getFirst("Range"), ir = x.getRequestHeaders().getFirst("If-Range");
        if (tag == null && !noTag) tag = etag(body);
        if (tag != null) x.getResponseHeaders().add("ETag", tag);
        gets.add(p + "|" + (rh == null ? "-" : rh) + "|" + (ir == null ? "" : ir));
        if (ir != null) ifRanges.add(ir);
        if (rh != null && ir != null && !ir.equals(tag)) rh = null;          // If-Range: changed since → the whole file (200)
        int s = 0, e = body.length - 1, code = 200;
        if (rh != null) { ranges.add(rh); long[] r = LmsCore.range(rh, body.length); if (r == null) { x.sendResponseHeaders(416, -1); x.close(); return; } s = (int) r[0]; e = (int) r[1]; code = 206; x.getResponseHeaders().add("Content-Range", "bytes " + s + "-" + e + "/" + body.length); }
        x.getResponseHeaders().add("Content-Type", type);
        x.sendResponseHeaders(code, e - s + 1);
        try (OutputStream os = x.getResponseBody()) {
            for (int i = s; i <= e; i += 8192) { os.write(body, i, Math.min(8192, e - i + 1)); if (slowMs > 0 && p.startsWith("/slow/")) try { Thread.sleep(slowMs); } catch (InterruptedException ie) { return; } }
        } catch (java.io.IOException ignored) { /* the app stopped reading */ }
    }
}
