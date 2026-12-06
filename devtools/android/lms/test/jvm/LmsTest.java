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
 */
public class LmsTest {
    static int pass, fail;
    static void ok(String n, boolean c, Object x) { if (c) pass++; else fail++; System.out.println((c ? "PASS  " : "FAIL  ") + n + (x == null ? "" : "  " + String.valueOf(x).replace('\n', ' '))); }
    static void ok(String n, boolean c) { ok(n, c, null); }

    static byte[] data(int n, int seed) { byte[] b = new byte[n]; for (int i = 0; i < n; i++) b[i] = (byte) ((i * 31 + seed * 7) ^ (i >> 8)); return b; }
    static final byte[] A = data(10_000, 1), V = data(400_000, 2), B = data(25_000, 3);
    static final AtomicInteger headCalls = new AtomicInteger(), rangeCalls = new AtomicInteger();
    static final List<String> ranges = new CopyOnWriteArrayList<>();
    static volatile int slowMs = 0;

    public static void main(String[] args) throws Exception {
        core();
        HttpServer srv = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        srv.createContext("/", LmsTest::serve); srv.start();
        // the store accepts https only; the test server is http, so the test reaches it through this little door:
        // addresses keep "https://" in the store and the connection itself is made by a URL handler for that host
        int port = srv.getAddress().getPort();
        java.net.URL.setURLStreamHandlerFactory((proto) -> "https".equals(proto) ? new java.net.URLStreamHandler() {
            @Override protected java.net.URLConnection openConnection(java.net.URL u) throws java.io.IOException {
                return new java.net.URL("http", "127.0.0.1", port, u.getFile()).openConnection();
            }
        } : null);
        try { store(); } finally { srv.stop(0); }
        System.out.println(pass + " passed, " + fail + " failed  [jvm]");
        System.exit(fail == 0 ? 0 : 1);
    }

    static void core() {
        ok("c1 the LMS page and its files are answered by the app", "index.html".equals(LmsCore.frontRel("https://duetpower.in/lms/")) && "index.html".equals(LmsCore.frontRel("https://duetpower.in/lms/#/course/act"))
            && "assets/index--Y7NmtF0.kit1.js".equals(LmsCore.frontRel("https://duetpower.in/lms/assets/index--Y7NmtF0.kit1.js")) && "content/hng.json".equals(LmsCore.frontRel("https://duetpower.in/lms/content/hng.json?v=kit1"))
            && "media/covers/kc-arm.svg".equals(LmsCore.frontRel("https://duetpower.in/lms/media/covers/kc-arm.svg")) && "js/duet-app.js".equals(LmsCore.frontRel("https://duetpower.in/lms/js/duet-app.js?v=a1")));
        ok("c2 the API, lesson media, other folders and other sites go to the network", LmsCore.frontRel("https://duetpower.in/lms/api/index.php?a=me") == null && LmsCore.frontRel("https://duetpower.in/lms/media/library/act-bo.mp4?v=3") == null
            && LmsCore.frontRel("https://duetpower.in/robotics/lab/") == null && LmsCore.frontRel("https://evil.example/lms/index.html") == null && LmsCore.frontRel("https://duetpower.in/lms/assets/../api/x") == null
            && LmsCore.frontRel("https://duetpower.in/lms/content/sub/x.json") == null && LmsCore.frontRel("https://duetpower.in/lmsx/index.html") == null);
        ok("c3 3D and 360° viewer libraries come from the install", "shell/lib/three.min.js".equals(LmsCore.libAsset("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js")) && LmsCore.libAsset("https://cdnjs.cloudflare.com/ajax/libs/three.js/r150/three.min.js") == null && LmsCore.libs().size() == 5);
        long[] r1 = LmsCore.range("bytes=100-199", 1000), r2 = LmsCore.range("bytes=900-", 1000), r3 = LmsCore.range("bytes=-50", 1000), r4 = LmsCore.range("bytes=0-5000", 1000);
        ok("c4 video byte ranges", Arrays.equals(r1, new long[]{100, 199}) && Arrays.equals(r2, new long[]{900, 999}) && Arrays.equals(r3, new long[]{950, 999}) && Arrays.equals(r4, new long[]{0, 999})
            && LmsCore.range("bytes=1000-", 1000) == null && LmsCore.range("bytes=5-2", 1000) == null && LmsCore.range("items=1-2", 1000) == null && LmsCore.range(null, 1000) == null && LmsCore.range("bytes=-", 1000) == null);
        ok("c5 links to other DUET apps open the app", "in.duetpower.stem.roboticslab".equals(LmsCore.appFor("https://duetpower.in/robotics/lab/?lesson=arm1&lang=hg")) && "in.duetpower.stem.solarsystem".equals(LmsCore.appFor("https://ashutoshduet.github.io/duet-lms-media/space/"))
            && "in.duetpower.stem.mathslab".equals(LmsCore.appFor("https://duetpower.in/maths/")) && LmsCore.appFor("https://duetpower.in/lms/#/x") == null && LmsCore.appFor("https://www.youtube.com/") == null && LmsCore.DUET_APPS.length == 9);
        ok("c6 only web, mail and phone links may leave the app", LmsCore.openable("https://x.org") && LmsCore.openable("mailto:a@b.c") && !LmsCore.openable("intent://x#Intent;end") && !LmsCore.openable("file:///sdcard/x") && !LmsCore.openable("javascript:alert(1)") && !LmsCore.openable(null));
        ok("c7 LMS pages stay in the app, the API and media do not count as pages", LmsCore.isLmsPage("https://duetpower.in/lms/#/lesson/act-bo") && LmsCore.isLmsPage("https://duetpower.in/lms") && !LmsCore.isLmsPage("https://duetpower.in/lms/api/school.php?a=sub.file&id=x") && !LmsCore.isLmsPage("https://duetpower.in/robotics/lab/"));
        String inj = LmsCore.inject("<!doctype html>\n<html lang=\"en-IN\">\n<head>\n  <meta charset=\"utf-8\" />\n<script type=\"module\" src=\"./assets/index.js\"></script></head>", "k123");
        ok("c8 the app's layer (with this run's key) is the first script in <head>", inj.indexOf("<head><script>window.__duetKey=\"k123\"</script><script src=\"./js/duet-app.js?v=a1\"></script>") > 0 && inj.indexOf("duet-app.js") < inj.indexOf("type=\"module\""), inj.substring(0, Math.min(160, inj.length())));
        ok("c9 safe file names for Downloads", LmsCore.safeName("DUET-STEM-class-report-all-2026-12-06.csv").equals("DUET-STEM-class-report-all-2026-12-06.csv") && LmsCore.safeName("../../etc/passwd").equals("_.._etc_passwd") && LmsCore.safeName("..").equals("DUET-STEM-file")
            && LmsCore.safeName("a\u0000b:c?.pdf").equals("a_b_c_.pdf") && LmsCore.safeName(new String(new char[300]).replace('\0', 'x') + ".pdf").length() == 100, LmsCore.safeName("../../etc/passwd"));
        ok("c10 JSON text is safe inside the page", LmsCore.q("a\"b\\c</script>\n ").equals("\"a\\\"b\\\\c\\u003c/script>\\n\\u2028\"") && LmsCore.q(null).equals("null"));
        ok("c11 file types", LmsCore.mime("x.mp4").equals("video/mp4") && LmsCore.mime("a/b.webp").equals("image/webp") && LmsCore.mime("m.glb").equals("model/gltf-binary") && LmsCore.mime("y.json").equals("application/json") && LmsCore.mime("z.unknown").equals("application/octet-stream"));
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

    static void serve(HttpExchange x) throws java.io.IOException {
        String p = x.getRequestURI().getPath(); byte[] body; String type;
        if (p.endsWith("/a.png") || p.endsWith("/c2.png")) { body = A; type = "image/png"; }
        else if (p.endsWith("v.mp4") || p.endsWith("big.mp4")) { body = V; type = "video/mp4"; }
        else if (p.endsWith("/b.webp") || p.endsWith("/h.jpg")) { body = B; type = p.endsWith(".jpg") ? "image/jpeg" : "image/webp"; }
        else { x.sendResponseHeaders(404, -1); x.close(); return; }
        if ("HEAD".equals(x.getRequestMethod())) {
            headCalls.incrementAndGet();
            if (p.startsWith("/nohead/")) { x.sendResponseHeaders(405, -1); x.close(); return; }
            x.getResponseHeaders().add("Content-Type", type); x.getResponseHeaders().add("Content-Length", String.valueOf(body.length)); x.sendResponseHeaders(200, -1); x.close(); return;
        }
        String rh = x.getRequestHeaders().getFirst("Range");
        int s = 0, e = body.length - 1, code = 200;
        if (rh != null) { ranges.add(rh); long[] r = LmsCore.range(rh, body.length); if (r == null) { x.sendResponseHeaders(416, -1); x.close(); return; } s = (int) r[0]; e = (int) r[1]; code = 206; x.getResponseHeaders().add("Content-Range", "bytes " + s + "-" + e + "/" + body.length); }
        x.getResponseHeaders().add("Content-Type", type);
        x.sendResponseHeaders(code, e - s + 1);
        try (OutputStream os = x.getResponseBody()) {
            for (int i = s; i <= e; i += 8192) { os.write(body, i, Math.min(8192, e - i + 1)); if (slowMs > 0 && p.startsWith("/slow/")) try { Thread.sleep(slowMs); } catch (InterruptedException ie) { return; } }
        } catch (java.io.IOException ignored) { /* the app stopped reading */ }
    }
}
