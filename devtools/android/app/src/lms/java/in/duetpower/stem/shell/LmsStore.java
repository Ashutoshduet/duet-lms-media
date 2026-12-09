package in.duetpower.stem.shell;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Future;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.LongSupplier;

/**
 * Lessons downloaded for offline use: their videos, photos, 3D models and 360° pictures, kept in the app's private
 * storage and answered by address (the same address the lesson asks for, so the LMS needs no change).
 * A "group" is one lesson's files; a file used by two lessons is kept once and removed only when no lesson needs it.
 * One worker downloads, file by file, streaming to disk, continuing a half-done file where it stopped, and only on
 * Wi-Fi when the person asked for that. Plain Java (java.net, java.io), so it is tested on a computer's JVM.
 * There is one store per app process (shared()): a screen made again (rotation, a crashed page process) uses the same
 * store and worker, so two workers never write the same files.
 */
final class LmsStore {
    interface Listener { void onGroup(String json); }
    interface Net { boolean online(); boolean unmetered(); }

    static final class Entry { String file, type; long size; }
    static final class Group {
        String id, title = "", data = "{}", st = "queued";
        List<String> urls = new ArrayList<>();
        int n, failed; long b, tb, at; boolean mobile;
        String via;            // Build 24: the classroom share these files come from (only while this app run has joined it)
    }

    static final long MAX_FILE = 1024L * 1024 * 1024;      // nothing a lesson uses is bigger than 1 GB
    static final int MAX_URLS = 3000;
    /** what downloads always leave free on the device (the LMS's own saved answers, the web view, the system) */
    static final long RESERVE = 50L * 1024 * 1024;
    /** the group of the 3D / 360° viewer libraries kept for offline use (not a lesson: the page does not list it) */
    static final String LIBS_GROUP = "lib:viewer";
    static long retryMs = 1500;                              // the pause before a second / third try (tests make it short)

    private static final Map<String, LmsStore> SHARED = new HashMap<>();
    /** the one store of this process for this folder (every screen of the app uses it) */
    static synchronized LmsStore shared(File dir, Net net, String agent) {
        String k = dir.getAbsolutePath();
        LmsStore s = SHARED.get(k);
        if (s == null) { s = new LmsStore(dir, net, agent); SHARED.put(k, s); }
        return s;
    }

    private final File dir, indexFile;
    private final Map<String, Entry> files = new LinkedHashMap<>();
    private final Map<String, Group> groups = new LinkedHashMap<>();
    private final Map<String, Long> sizes = new HashMap<>();   // sizes seen online (HEAD), for "size before downloading"
    private final ArrayDeque<String> queue = new ArrayDeque<>();
    private final Net net; private volatile Listener listener;
    volatile boolean wifiOnly = true;
    private Thread worker; private volatile String current; private volatile boolean stopCurrent;
    private final String agent;
    /** free space on the device (tests replace it) */
    LongSupplier freeSpace;
    /** checking sizes before a download: one small pool of at most 4 threads for the whole app, and only the newest
     *  request goes on (a course page left for another one stops asking) */
    private final ThreadPoolExecutor headPool;
    private final AtomicInteger sizesGen = new AtomicInteger();
    private final Map<HttpURLConnection, Integer> activeHeads = new java.util.concurrent.ConcurrentHashMap<>();
    final AtomicInteger headThreads = new AtomicInteger();

    LmsStore(File dir, Net net, String agent) {
        this.dir = dir; this.net = net; this.agent = agent;
        freeSpace = dir::getUsableSpace;
        headPool = new ThreadPoolExecutor(4, 4, 20, TimeUnit.SECONDS, new LinkedBlockingQueue<>(), (r) -> {
            Thread t = new Thread(r, "duet-lms-size"); t.setDaemon(true); t.setPriority(Thread.MIN_PRIORITY); headThreads.incrementAndGet(); return t; });
        headPool.allowCoreThreadTimeOut(true);
        dir.mkdirs(); indexFile = new File(dir, "index.tsv");
        load(); sweep();
        for (Group g : groups.values()) if (!"done".equals(g.st) && !"stopped".equals(g.st)) { g.st = "queued"; queue.add(g.id); }   // carried on after a restart
    }
    void setListener(Listener l) { listener = l; }
    /** a screen that closes lets go of the store (only if a newer screen has not already taken it) */
    synchronized void dropListener(Listener l) { if (listener == l) listener = null; }

    /* ------------------------------ what the page asks ------------------------------ */

    /** the stored file for an address, or null */
    synchronized Entry get(String url) { return files.get(LmsCore.key(url)); }
    File fileOf(Entry e) { return new File(dir, e.file); }

    synchronized String listJson() {
        StringBuilder b = new StringBuilder("{\"groups\":[");
        boolean first = true;
        for (Group g : groups.values()) { if (!first) b.append(','); first = false; b.append(groupJson(g)); }
        b.append("],\"stored\":[");
        first = true;
        for (String u : files.keySet()) { if (!first) b.append(','); first = false; b.append(LmsCore.q(u)); }
        return b.append("],\"used\":").append(used()).append(",\"free\":").append(free()).append('}').toString();
    }
    synchronized long used() { long s = 0; for (Entry e : files.values()) s += e.size; return s; }
    long free() { try { return freeSpace.getAsLong(); } catch (Exception e) { return Long.MAX_VALUE; } }

    /* ------------------------------ Build 24: classroom share ------------------------------ */
    /** the classroom share this device joined (a teacher's device on the local network), or null */
    private volatile ShareCore.Remote lan;
    void setLan(ShareCore.Remote r) { lan = r; kick(); }
    ShareCore.Remote lan() { return lan; }
    static long lanWaitMs = 20 * 60_000L;                    // how long one file may wait for a busy teacher's device in all
    private boolean viaLan(Group g) { ShareCore.Remote r = lan; return g != null && g.via != null && r != null && g.via.equals(r.sid()); }

    /** download (or finish downloading) one lesson's files */
    void enqueue(String id, String title, String dataJson, List<String> urls, boolean mobile) { enqueue(id, title, dataJson, urls, mobile, null); }
    /** … from the classroom share "via" (its files from the teacher's device, checked by SHA-256; none from the internet
     *  while there is no internet) */
    void enqueue(String id, String title, String dataJson, List<String> urls, boolean mobile, String via) {
        if (id == null || id.isEmpty() || id.length() > 200 || urls == null) throw new IllegalArgumentException("bad");
        List<String> ok = new ArrayList<>();
        for (String u : urls) if (u != null && u.startsWith("https://") && u.length() <= 2000 && ok.size() < MAX_URLS) ok.add(LmsCore.key(u));
        synchronized (this) {
            Group g = groups.get(id); if (g == null) { g = new Group(); g.id = id; groups.put(id, g); }
            g.title = title == null ? "" : title; g.data = dataJson == null || dataJson.isEmpty() ? "{}" : dataJson;
            g.urls = ok; g.mobile = mobile; g.at = System.currentTimeMillis(); g.failed = 0; g.st = "queued"; g.via = via;
            count(g);
            long tb = 0; for (String u : ok) { Entry e = files.get(u); Long z = sizes.get(u); tb += e != null ? e.size : z != null && z > 0 ? z : 0; } g.tb = tb;
            if (!queue.contains(id)) queue.add(id);
            save();
        }
        emit(id); kick();
    }

    /** stop downloading a lesson (what is already saved stays) */
    void stop(String id) {
        synchronized (this) {
            Group g = groups.get(id); if (g == null) return;
            queue.remove(id); if (!"done".equals(g.st)) g.st = "stopped";
            if (id.equals(current)) stopCurrent = true;
            if (id.equals(failedFor)) { failedNow.clear(); failedFor = null; }
            save();
        }
        emit(id);
    }

    /** forget lessons; their files go unless another kept lesson uses them. Returns the bytes freed. */
    long delete(Collection<String> ids) {
        List<File> gone = new ArrayList<>(); long freed = 0;
        synchronized (this) {
            for (String id : ids) { groups.remove(id); queue.remove(id); if (id.equals(current)) stopCurrent = true; if (id.equals(failedFor)) { failedNow.clear(); failedFor = null; } }
            Set<String> keep = new HashSet<>(); for (Group g : groups.values()) keep.addAll(g.urls);
            for (java.util.Iterator<Map.Entry<String, Entry>> it = files.entrySet().iterator(); it.hasNext(); ) {
                Map.Entry<String, Entry> x = it.next();
                if (!keep.contains(x.getKey())) { gone.add(new File(dir, x.getValue().file)); freed += x.getValue().size; it.remove(); }
            }
            save();
        }
        for (File f : gone) { f.delete(); new File(f.getPath() + ".part").delete(); }
        sweep();
        return freed;
    }

    /** files in the folder that no lesson needs any more (a half-done file of a deleted lesson, an old index) */
    private void sweep() {
        Set<String> keep = new HashSet<>();
        synchronized (this) {
            for (Entry e : files.values()) keep.add(e.file);
            for (Group g : groups.values()) for (String u : g.urls) { keep.add(sha1(u) + ext(u) + ".part"); keep.add(sha1(u) + ext(u) + ".part.v"); }
        }
        File[] all = dir.listFiles(); if (all == null) return;
        for (File f : all) { String n = f.getName(); if (f.isFile() && !n.equals("index.tsv") && !n.equals("index.tmp") && !keep.contains(n) && n.matches("[0-9a-f]{40}.*")) f.delete(); }
    }

    /** sizes of these addresses (stored ones from the store, the others asked from the internet, a few at a time) */
    Map<String, Long> sizes(List<String> urls, int timeoutMs) {
        Map<String, Long> out = new LinkedHashMap<>(); List<String> ask = new ArrayList<>();
        synchronized (this) {
            for (String u0 : urls) { String u = LmsCore.key(u0); Entry e = files.get(u); Long z = sizes.get(u);
                if (e != null) out.put(u0, e.size); else if (z != null) out.put(u0, z); else { out.put(u0, -1L); if (u.startsWith("https://") && ask.size() < MAX_URLS) ask.add(u0); } }
        }
        if (ask.isEmpty() || !net.online()) return out;
        int gen = sizesGen.incrementAndGet();          // an older request still waiting stops here (its answers are -1)
        for (Map.Entry<HttpURLConnection, Integer> c : activeHeads.entrySet()) if (c.getValue() != gen) { try { c.getKey().disconnect(); } catch (Exception ignored) { /* gone */ } }
        Map<String, Future<Long>> fs = new LinkedHashMap<>();
        for (String u : ask) fs.put(u, headPool.submit(() -> sizesGen.get() != gen ? -1L : head(LmsCore.key(u), gen)));
        long until = System.currentTimeMillis() + timeoutMs;
        for (Map.Entry<String, Future<Long>> f : fs.entrySet()) {
            long z = -1;
            // waits in small steps, so a newer request (another course page) stops this one at once
            while (sizesGen.get() == gen) {
                long left = until - System.currentTimeMillis(); if (left <= 0) break;
                try { z = f.getValue().get(Math.min(left, 250), TimeUnit.MILLISECONDS); break; }
                catch (java.util.concurrent.TimeoutException e) { /* still asking */ }
                catch (Exception e) { break; }
            }
            if (z < 0) f.getValue().cancel(true);
            out.put(f.getKey(), z);
            if (z >= 0) synchronized (this) { sizes.put(LmsCore.key(f.getKey()), z); }
        }
        return out;
    }

    /* ------------------------------ the download worker ------------------------------ */

    /** wake the worker (a new lesson, the network came back, Wi-Fi only switched off) */
    synchronized void kick() {
        if (worker != null && worker.isAlive()) { notifyAll(); return; }
        worker = new Thread(this::work, "duet-lms-download"); worker.setPriority(Thread.MIN_PRIORITY); worker.setDaemon(true); worker.start();
    }

    private void work() {
        while (true) {
            Group g; String url = null;
            synchronized (this) {
                String id = queue.peek();
                if (id == null) { worker = null; return; }
                g = groups.get(id);
                if (g == null) { queue.poll(); continue; }
                // a file that could not be had is skipped only for the lesson it failed in: the next lesson tries it again
                if (!id.equals(failedFor)) { failedNow.clear(); failedFor = id; }
                boolean lanOk = viaLan(g);
                if (!lanOk && (!net.online() || (wifiOnly && !g.mobile && !net.unmetered()))) {
                    String st = !net.online() ? "queued" : "wait-wifi";
                    if (!st.equals(g.st)) { g.st = st; save(); emitLater(g.id); }
                    try { wait(30000); } catch (InterruptedException e) { worker = null; return; }
                    continue;
                }
                if (!"run".equals(g.st)) { g.st = "run"; }
                for (String u : g.urls) if (!files.containsKey(u) && !failedNow.contains(u)) { url = u; break; }
                if (url == null) {                                 // every file is in (or could not be had)
                    queue.poll(); count(g);
                    g.failed = 0; for (String u : g.urls) if (!files.containsKey(u)) g.failed++;
                    g.st = g.failed > 0 ? "err" : "done"; failedNow.clear(); failedFor = null; save(); emitLater(g.id);
                    continue;
                }
                // before every file: the device keeps RESERVE free (and room for this file when its size is known)
                Long z = sizes.get(url);
                if (free() < RESERVE + (z != null && z > 0 ? z : 0)) { outOfSpace(); continue; }
                current = g.id; stopCurrent = false;
            }
            emit(g.id);
            Entry e; boolean full = false, lanTried = false;
            ShareCore.Remote r = lan; ShareCore.Item it = viaLan(g) && r != null ? r.byUrl.get(url) : null;
            try {
                if (it != null) { lanTried = true; e = fetchLan(url, g, r, it); }
                else e = net.online() ? fetch(url, g) : null;
            } catch (NoSpace x) { e = null; full = true; }
            synchronized (this) {
                current = null;
                if (full) { stopCurrent = false; outOfSpace(); continue; }
                if (e != null) { files.put(url, e); count(g); }
                else if (!stopCurrent && (net.online() || lanTried || viaLan(g))) failedNow.add(url);      // tried: the lesson finishes without it
                if (stopCurrent) { stopCurrent = false; }
                saveSoon();
            }
            emit(g.id);
        }
    }
    private final Set<String> failedNow = new HashSet<>();
    private String failedFor;

    /** the device is full: every waiting download stops at once ("space"); nothing is tried again until the person asks
     *  (or the app starts again). Called with the lock held. */
    private void outOfSpace() {
        List<String> ids = new ArrayList<>(queue); queue.clear();
        for (String id : ids) { Group x = groups.get(id); if (x != null && !"done".equals(x.st)) { x.st = "space"; count(x); } }
        failedNow.clear(); failedFor = null; save();
        for (String id : ids) emitLater(id);
    }
    static final class NoSpace extends IOException { NoSpace() { super("no space"); } }
    private static boolean noSpace(Throwable t) {
        for (; t != null; t = t.getCause()) { String m = t.getMessage(); if (m != null && (m.contains("ENOSPC") || m.contains("No space left"))) return true; }
        return false;
    }

    /** a viewer library (three.js, Pannellum) the page loaded online that the install does not carry: kept for offline
     *  use too (small files, any network) */
    void keepLib(String url) {
        if (!LmsCore.isViewerLib(url)) return;
        synchronized (this) {
            if (files.containsKey(url)) return;
            Group g = groups.get(LIBS_GROUP);
            if (g == null) { g = new Group(); g.id = LIBS_GROUP; g.title = "3D / 360 viewer"; g.mobile = true; g.data = "{\"lib\":1}"; groups.put(LIBS_GROUP, g); }
            if (g.urls.contains(url) || g.urls.size() >= 40) return;   // asked already (a failed one is tried again at the next start)
            g.urls.add(url); g.st = "queued"; g.at = System.currentTimeMillis(); g.mobile = true;
            if (!queue.contains(LIBS_GROUP)) queue.add(LIBS_GROUP);
            save();
        }
        kick();
    }

    /**
     * one file: to a .part file first, checked, then renamed into place. A broken download goes on with a byte range only
     * when the server proves the file is still the same one (If-Range with the ETag or Last-Modified kept with the .part);
     * otherwise it starts again from the first byte. A full device stops at once (NoSpace), without retries.
     */
    private Entry fetch(String url, Group g) throws NoSpace {
        String name = sha1(url) + ext(url);
        File out = new File(dir, name), part = new File(dir, name + ".part"), pv = new File(dir, name + ".part.v");
        int busy = 0;                                                  // 429 / 503 answers waited out so far
        for (int attempt = 0; attempt < 3 && !stopCurrent; attempt++) {
            HttpURLConnection c = null;
            try {
                long have = part.exists() ? part.length() : 0;
                String validator = have > 0 ? readValidator(pv) : null;
                if (have > 0 && validator == null) { part.delete(); have = 0; }        // a half file nobody can vouch for
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(20000); c.setReadTimeout(30000); c.setUseCaches(false); c.setInstanceFollowRedirects(true);
                c.setRequestProperty("User-Agent", agent); c.setRequestProperty("Accept-Encoding", "identity");
                if (have > 0) { c.setRequestProperty("Range", "bytes=" + have + "-"); c.setRequestProperty("If-Range", validator); }
                int code = c.getResponseCode();
                if ((code == 429 || code == 503) && busy < 4) {                // "too many requests": wait as asked, then again
                    long w = LmsCore.retryAfterMs(c.getHeaderField("Retry-After"), busy++);
                    c.disconnect(); c = null; attempt--;
                    if (!sleepUnlessStopped(w)) return null;
                    continue;
                }
                if (code == 416 && have > 0) { part.delete(); pv.delete(); continue; }
                boolean resumed = code == 206 && have > 0 && rangeStart(c.getHeaderField("Content-Range")) == have;
                if (code == 206 && !resumed) { part.delete(); pv.delete(); continue; }   // not the piece asked for: from the start
                if (code != 200 && !resumed) { if (code == 404 || code == 410 || code == 403) return null; throw new IOException("HTTP " + code); }
                long len = c.getContentLengthLong(), total = len < 0 ? -1 : resumed ? have + len : len;
                if (total > MAX_FILE) return null;
                if (total > 0 && free() < RESERVE + (total - (resumed ? have : 0))) throw new NoSpace();
                if (!resumed) { String v = validatorOf(c); if (v != null) writeValidator(pv, v); else pv.delete(); }   // 200: the file as it is now
                String type = c.getContentType(); if (type == null || type.isEmpty() || type.startsWith("application/octet-stream") || type.startsWith("text/plain")) type = LmsCore.mime(url);
                int semi = type.indexOf(';'); if (semi > 0 && !type.startsWith("text/")) type = type.substring(0, semi).trim();
                try (InputStream in = c.getInputStream(); OutputStream os = new FileOutputStream(part, resumed)) {
                    byte[] buf = new byte[65536]; int n; long got = resumed ? have : 0, lastEmit = 0, lastFree = got;
                    while ((n = in.read(buf)) > 0) {
                        if (stopCurrent) return null;
                        os.write(buf, 0, n); got += n;
                        if (got > MAX_FILE) return null;
                        if (got - lastFree > 4L * 1024 * 1024) { lastFree = got; if (free() < RESERVE) throw new NoSpace(); }
                        long now = System.currentTimeMillis();
                        if (now - lastEmit > 700) { lastEmit = now; synchronized (this) { g.b = sumStored(g) + got; } emit(g.id); }
                    }
                    if (total >= 0 && got != total) throw new IOException("short " + got + "/" + total);
                }
                out.delete();
                if (!part.renameTo(out)) throw new IOException("rename");
                pv.delete();
                Entry e = new Entry(); e.file = name; e.size = out.length(); e.type = type;
                synchronized (this) { sizes.put(url, e.size); }
                return e;
            } catch (NoSpace x) { throw x; }
            catch (Exception ex) {
                if (noSpace(ex)) throw new NoSpace();
                if (!net.online()) return null;
                try { Thread.sleep(retryMs * (attempt + 1)); } catch (InterruptedException ie) { return null; }
            } finally { if (c != null) c.disconnect(); }
        }
        return null;
    }
    /**
     * one file from the teacher's device of a classroom share: to a .part file, going on with a byte range when the .part
     * is of the same file (its SHA-256 is kept beside it), checked against the SHA-256 of the share's list before it is
     * kept under the file's own address (so the lesson finds it exactly as if it came from the internet). A busy teacher's
     * device (503) is waited for, as it asks, up to lanWaitMs in all.
     */
    private Entry fetchLan(String url, Group g, ShareCore.Remote r, ShareCore.Item it) throws NoSpace {
        if (!ShareCore.shareable(url) || it.size > MAX_FILE) return null;
        String name = sha1(url) + ext(url);
        File out = new File(dir, name), part = new File(dir, name + ".part"), pv = new File(dir, name + ".part.v");
        long waited = 0;
        for (int attempt = 0; attempt < 3 && !stopCurrent; attempt++) {
            ShareCore.Resp x = null;
            try {
                long have = part.exists() ? part.length() : 0;
                if (have > 0 && !("sha256:" + it.sha).equals(readValidator(pv))) { part.delete(); have = 0; }
                if (have > it.size) { part.delete(); have = 0; }
                if (free() < RESERVE + (it.size - have)) throw new NoSpace();
                Map<String, String> h = new HashMap<>();
                if (have > 0) { h.put("Range", "bytes=" + have + "-"); h.put("If-Range", "\"" + it.sha + "\""); }
                x = ShareCore.get(r.host, r.port, "/f/" + it.sha + "?t=" + r.token, h, r.sf, 20000);
                if (x.status == 503) {
                    long w = LmsCore.retryAfterMs(x.headers.get("retry-after"), 0) + (long) (Math.random() * 2000);
                    x.close(); x = null; attempt--;
                    if (waited + w > lanWaitMs || !sleepUnlessStopped(w)) return null;
                    waited += w; continue;
                }
                boolean resumed = x.status == 206 && have > 0 && rangeStart(x.headers.get("content-range")) == have;
                if (x.status != 200 && !resumed) { if (x.status == 403 || x.status == 404) return null; part.delete(); pv.delete(); continue; }
                if (!resumed) { have = 0; writeValidator(pv, "sha256:" + it.sha); }
                MessageDigest d = MessageDigest.getInstance("SHA-256");
                if (resumed) try (InputStream in0 = new FileInputStream(part)) { byte[] buf = new byte[65536]; int n; while ((n = in0.read(buf)) > 0) d.update(buf, 0, n); }
                try (OutputStream os = new FileOutputStream(part, resumed)) {
                    byte[] buf = new byte[65536]; int n; long got = have, lastEmit = 0, lastFree = got;
                    while ((n = x.body.read(buf)) > 0) {
                        if (stopCurrent) return null;
                        os.write(buf, 0, n); d.update(buf, 0, n); got += n;
                        if (got > it.size) throw new IOException("long");
                        if (got - lastFree > 4L * 1024 * 1024) { lastFree = got; if (free() < RESERVE) throw new NoSpace(); }
                        long now = System.currentTimeMillis();
                        if (now - lastEmit > 700) { lastEmit = now; synchronized (this) { g.b = sumStored(g) + got; } emit(g.id); }
                    }
                    if (got != it.size) throw new IOException("short " + got + "/" + it.size);
                }
                if (!ShareCore.hex(d.digest()).equals(it.sha)) { part.delete(); pv.delete(); return null; }   // not the file of the list: never kept
                out.delete();
                if (!part.renameTo(out)) throw new IOException("rename");
                pv.delete();
                Entry e = new Entry(); e.file = name; e.size = out.length(); e.type = it.type == null || it.type.isEmpty() ? LmsCore.mime(url) : it.type;
                synchronized (this) { sizes.put(url, e.size); }
                return e;
            } catch (NoSpace ns) { throw ns; }
            catch (Exception ex) {
                if (noSpace(ex)) throw new NoSpace();
                try { Thread.sleep(retryMs * (attempt + 1)); } catch (InterruptedException ie) { return null; }
            } finally { if (x != null) x.close(); }
        }
        return null;
    }
    /** the SHA-256 of a stored file, for a share's list (kept beside the index: name, size, time and hash; worked out once) */
    private final Map<String, String> shaCache = new HashMap<>();
    String sha256Of(Entry e) throws IOException {
        File f = fileOf(e); String k = e.file + "|" + f.length() + "|" + f.lastModified();
        synchronized (shaCache) { if (shaCache.isEmpty()) loadSha(); String v = shaCache.get(k); if (v != null) return v; }
        String v = ShareCore.sha256(f);
        synchronized (shaCache) { shaCache.put(k, v); saveSha(); }
        return v;
    }
    private void loadSha() {
        File f = new File(dir, "sha.tsv"); if (!f.isFile() || f.length() > 2_000_000) return;
        try { for (String line : new String(java.nio.file.Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8).split("\n")) { int t = line.indexOf('\t'); if (t > 0 && line.substring(t + 1).matches("[0-9a-f]{64}")) shaCache.put(line.substring(0, t), line.substring(t + 1)); } }
        catch (IOException ignored) { /* worked out again */ }
    }
    private void saveSha() {
        Set<String> live = new HashSet<>(); synchronized (this) { for (Entry e : files.values()) live.add(e.file); }
        StringBuilder b = new StringBuilder(); for (Map.Entry<String, String> x : shaCache.entrySet()) if (live.contains(x.getKey().split("\\|")[0])) b.append(x.getKey()).append('\t').append(x.getValue()).append('\n');
        File tmp = new File(dir, "sha.tmp");
        try (OutputStream os = new FileOutputStream(tmp)) { os.write(b.toString().getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { tmp.delete(); return; }
        if (!tmp.renameTo(new File(dir, "sha.tsv"))) tmp.delete();
    }

    /** waits ms, waking early when the lesson is stopped; false when it was stopped or interrupted */
    private boolean sleepUnlessStopped(long ms) {
        long end = System.currentTimeMillis() + ms;
        try { while (!stopCurrent && System.currentTimeMillis() < end) Thread.sleep(Math.min(250, Math.max(1, end - System.currentTimeMillis()))); }
        catch (InterruptedException e) { return false; }
        return !stopCurrent;
    }
    /** "bytes 1000-1999/5000" → 1000; -1 when it is not a range */
    static long rangeStart(String cr) {
        if (cr == null) return -1;
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("^\\s*bytes\\s+(\\d+)-\\d+/(\\d+|\\*)\\s*$").matcher(cr);
        return m.find() ? Long.parseLong(m.group(1)) : -1;
    }
    /** what proves a file did not change: a strong ETag, else Last-Modified (a weak ETag may not be used for ranges) */
    static String validatorOf(HttpURLConnection c) {
        String et = c.getHeaderField("ETag");
        if (et != null && !et.isEmpty() && !et.startsWith("W/") && et.length() < 200) return et;
        String lm = c.getHeaderField("Last-Modified");
        return lm != null && !lm.isEmpty() && lm.length() < 200 ? lm : null;
    }
    private static String readValidator(File f) {
        if (!f.isFile() || f.length() > 400) return null;
        try { String v = new String(java.nio.file.Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8).trim(); return v.isEmpty() || v.contains("\n") ? null : v; }
        catch (IOException e) { return null; }
    }
    private static void writeValidator(File f, String v) {
        try (OutputStream os = new FileOutputStream(f)) { os.write(v.getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { f.delete(); }
    }

    /** the size of one address (HEAD, else the first byte's Content-Range); its connection is closed at once when a
     *  newer size request starts (sizes()) */
    private long head(String url, int gen) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection(); activeHeads.put(c, gen);
            if (sizesGen.get() != gen) return -1;
            c.setRequestMethod("HEAD"); c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setRequestProperty("User-Agent", agent); c.setRequestProperty("Accept-Encoding", "identity");
            int code = c.getResponseCode();
            if (code == 200) { long n = c.getContentLengthLong(); if (n >= 0) return n; }
            activeHeads.remove(c); c.disconnect();
            if (sizesGen.get() != gen) return -1;
            // some servers do not answer HEAD: ask for the first byte and read the total from Content-Range
            c = (HttpURLConnection) new URL(url).openConnection(); activeHeads.put(c, gen);
            c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setRequestProperty("User-Agent", agent); c.setRequestProperty("Range", "bytes=0-0"); c.setRequestProperty("Accept-Encoding", "identity");
            code = c.getResponseCode();
            String cr = c.getHeaderField("Content-Range");
            if (code == 206 && cr != null && cr.contains("/")) { String t = cr.substring(cr.lastIndexOf('/') + 1).trim(); if (!t.equals("*")) return Long.parseLong(t); }
            if (code == 200) return c.getContentLengthLong();
            return -1;
        } catch (Exception e) { return -1; }
        finally { if (c != null) { activeHeads.remove(c); c.disconnect(); } }
    }

    /* ------------------------------ bookkeeping ------------------------------ */

    private void count(Group g) { int n = 0; for (String u : g.urls) if (files.containsKey(u)) n++; g.n = n; g.b = sumStored(g); }
    private long sumStored(Group g) { long s = 0; for (String u : g.urls) { Entry e = files.get(u); if (e != null) s += e.size; } return s; }

    synchronized String groupJson(String id) { Group g = groups.get(id); return g == null ? "{\"id\":" + LmsCore.q(id) + ",\"st\":\"gone\"}" : groupJson(g); }
    private String groupJson(Group g) {
        return "{\"id\":" + LmsCore.q(g.id) + ",\"title\":" + LmsCore.q(g.title) + ",\"st\":" + LmsCore.q(g.st) + ",\"n\":" + g.n + ",\"of\":" + g.urls.size()
            + ",\"b\":" + g.b + ",\"tb\":" + Math.max(g.tb, g.b) + ",\"failed\":" + g.failed + ",\"at\":" + g.at + ",\"mobile\":" + g.mobile + ",\"data\":" + (validJsonObject(g.data) ? g.data : "{}") + "}";
    }
    private static boolean validJsonObject(String s) { return s != null && s.startsWith("{") && s.endsWith("}") && !s.contains("</"); }

    private void emit(String id) { Listener l = listener; if (l != null) l.onGroup(groupJson(id)); }
    private void emitLater(String id) { new Thread(() -> emit(id)).start(); }

    private long lastSave = 0;
    private void saveSoon() { if (System.currentTimeMillis() - lastSave > 3000) save(); }

    /** the index: one line per file (F) and per lesson (G), tab separated, written to a new file and renamed */
    synchronized void save() {
        lastSave = System.currentTimeMillis();
        File tmp = new File(dir, "index.tmp");
        try (Writer w = new OutputStreamWriter(new FileOutputStream(tmp), StandardCharsets.UTF_8)) {
            w.write("duet-lms-store 1\n");
            for (Map.Entry<String, Entry> x : files.entrySet()) w.write("F\t" + esc(x.getKey()) + "\t" + x.getValue().file + "\t" + x.getValue().size + "\t" + esc(x.getValue().type) + "\n");
            for (Group g : groups.values()) {
                StringBuilder u = new StringBuilder(); for (String s : g.urls) { if (u.length() > 0) u.append('\u0001'); u.append(s); }
                w.write("G\t" + esc(g.id) + "\t" + esc(g.title) + "\t" + g.st + "\t" + g.tb + "\t" + g.failed + "\t" + (g.mobile ? 1 : 0) + "\t" + g.at + "\t" + esc(g.data) + "\t" + esc(u.toString()) + "\n");
            }
        } catch (IOException e) { tmp.delete(); return; }
        if (!tmp.renameTo(indexFile)) { indexFile.delete(); tmp.renameTo(indexFile); }
    }
    private void load() {
        if (!indexFile.exists()) return;
        try (BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(indexFile), StandardCharsets.UTF_8))) {
            String line = r.readLine();
            if (line == null || !line.startsWith("duet-lms-store")) return;
            while ((line = r.readLine()) != null) {
                String[] p = line.split("\t", -1);
                if (p[0].equals("F") && p.length >= 5) {
                    Entry e = new Entry(); e.file = p[2]; e.size = Long.parseLong(p[3]); e.type = unesc(p[4]);
                    File f = new File(dir, e.file);
                    if (f.isFile() && f.length() == e.size && e.file.matches("[0-9a-f]{40}(\\.[a-z0-9]{1,5})?")) files.put(unesc(p[1]), e);   // a file that is not complete is downloaded again
                } else if (p[0].equals("G") && p.length >= 10) {
                    Group g = new Group(); g.id = unesc(p[1]); g.title = unesc(p[2]); g.st = p[3]; g.tb = Long.parseLong(p[4]); g.failed = Integer.parseInt(p[5]);
                    g.mobile = p[6].equals("1"); g.at = Long.parseLong(p[7]); g.data = unesc(p[8]);
                    String us = unesc(p[9]); if (!us.isEmpty()) for (String s : us.split("\u0001")) g.urls.add(s);
                    groups.put(g.id, g);
                }
            }
        } catch (Exception e) { /* a damaged index: what could be read stays */ }
        for (Group g : groups.values()) count(g);
    }
    private static String esc(String s) { return s == null ? "" : s.replace("\\", "\\\\").replace("\t", "\\t").replace("\n", "\\n").replace("\r", "\\r"); }
    private static String unesc(String s) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '\\' && i + 1 < s.length()) { char n = s.charAt(++i); b.append(n == 't' ? '\t' : n == 'n' ? '\n' : n == 'r' ? '\r' : n); }
            else b.append(c);
        }
        return b.toString();
    }
    static String sha1(String s) {
        try { byte[] d = MessageDigest.getInstance("SHA-1").digest(s.getBytes(StandardCharsets.UTF_8)); StringBuilder b = new StringBuilder(); for (byte x : d) b.append(String.format("%02x", x)); return b.toString(); }
        catch (Exception e) { return Integer.toHexString(s.hashCode()); }
    }
    static String ext(String url) {
        String p = url; int q = p.indexOf('?'); if (q >= 0) p = p.substring(0, q);
        int d = p.lastIndexOf('.'), sl = p.lastIndexOf('/');
        if (d < 0 || d < sl) return "";
        String x = p.substring(d + 1).toLowerCase(java.util.Locale.ROOT);
        return x.matches("[a-z0-9]{1,5}") ? "." + x : "";
    }
}
