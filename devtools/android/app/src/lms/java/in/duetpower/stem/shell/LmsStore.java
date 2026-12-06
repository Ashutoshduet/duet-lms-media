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
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

/**
 * Lessons downloaded for offline use: their videos, photos, 3D models and 360° pictures, kept in the app's private
 * storage and answered by address (the same address the lesson asks for, so the LMS needs no change).
 * A "group" is one lesson's files; a file used by two lessons is kept once and removed only when no lesson needs it.
 * One worker downloads, file by file, streaming to disk, continuing a half-done file where it stopped, and only on
 * Wi-Fi when the person asked for that. Plain Java (java.net, java.io), so it is tested on a computer's JVM.
 */
final class LmsStore {
    interface Listener { void onGroup(String json); }
    interface Net { boolean online(); boolean unmetered(); }

    static final class Entry { String file, type; long size; }
    static final class Group {
        String id, title = "", data = "{}", st = "queued";
        List<String> urls = new ArrayList<>();
        int n, failed; long b, tb, at; boolean mobile;
    }

    static final long MAX_FILE = 1024L * 1024 * 1024;      // nothing a lesson uses is bigger than 1 GB
    static final int MAX_URLS = 3000;

    private final File dir, indexFile;
    private final Map<String, Entry> files = new LinkedHashMap<>();
    private final Map<String, Group> groups = new LinkedHashMap<>();
    private final Map<String, Long> sizes = new HashMap<>();   // sizes seen online (HEAD), for "size before downloading"
    private final ArrayDeque<String> queue = new ArrayDeque<>();
    private final Net net; private volatile Listener listener;
    volatile boolean wifiOnly = true;
    private Thread worker; private volatile String current; private volatile boolean stopCurrent;
    private final String agent;

    LmsStore(File dir, Net net, String agent) {
        this.dir = dir; this.net = net; this.agent = agent;
        dir.mkdirs(); indexFile = new File(dir, "index.tsv");
        load(); sweep();
        for (Group g : groups.values()) if (!"done".equals(g.st) && !"stopped".equals(g.st)) { g.st = "queued"; queue.add(g.id); }   // carried on after a restart
    }
    void setListener(Listener l) { listener = l; }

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
    long free() { return dir.getUsableSpace(); }

    /** download (or finish downloading) one lesson's files */
    void enqueue(String id, String title, String dataJson, List<String> urls, boolean mobile) {
        if (id == null || id.isEmpty() || id.length() > 200 || urls == null) throw new IllegalArgumentException("bad");
        List<String> ok = new ArrayList<>();
        for (String u : urls) if (u != null && u.startsWith("https://") && u.length() <= 2000 && ok.size() < MAX_URLS) ok.add(LmsCore.key(u));
        synchronized (this) {
            Group g = groups.get(id); if (g == null) { g = new Group(); g.id = id; groups.put(id, g); }
            g.title = title == null ? "" : title; g.data = dataJson == null || dataJson.isEmpty() ? "{}" : dataJson;
            g.urls = ok; g.mobile = mobile; g.at = System.currentTimeMillis(); g.failed = 0; g.st = "queued";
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
            save();
        }
        emit(id);
    }

    /** forget lessons; their files go unless another kept lesson uses them. Returns the bytes freed. */
    long delete(Collection<String> ids) {
        List<File> gone = new ArrayList<>(); long freed = 0;
        synchronized (this) {
            for (String id : ids) { groups.remove(id); queue.remove(id); if (id.equals(current)) stopCurrent = true; }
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
            for (Group g : groups.values()) for (String u : g.urls) keep.add(sha1(u) + ext(u) + ".part");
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
        ExecutorService pool = Executors.newFixedThreadPool(4);
        Map<String, Future<Long>> fs = new LinkedHashMap<>();
        for (String u : ask) fs.put(u, pool.submit(() -> head(LmsCore.key(u))));
        pool.shutdown();
        long until = System.currentTimeMillis() + timeoutMs;
        for (Map.Entry<String, Future<Long>> f : fs.entrySet()) {
            long z = -1;
            try { z = f.getValue().get(Math.max(1, until - System.currentTimeMillis()), TimeUnit.MILLISECONDS); } catch (Exception e) { f.getValue().cancel(true); }
            out.put(f.getKey(), z);
            if (z >= 0) synchronized (this) { sizes.put(LmsCore.key(f.getKey()), z); }
        }
        pool.shutdownNow();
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
                if (!net.online() || (wifiOnly && !g.mobile && !net.unmetered())) {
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
                    g.st = g.failed > 0 ? "err" : "done"; failedNow.clear(); save(); emitLater(g.id);
                    continue;
                }
                current = g.id; stopCurrent = false;
            }
            emit(g.id);
            Entry e = fetch(url, g);
            synchronized (this) {
                current = null;
                if (e != null) { files.put(url, e); count(g); }
                else if (!stopCurrent && net.online()) failedNow.add(url);      // tried 3 times: the lesson finishes without it
                if (stopCurrent) { stopCurrent = false; }
                saveSoon();
            }
            emit(g.id);
        }
    }
    private final Set<String> failedNow = new HashSet<>();

    /** one file: to a .part file first (continued with a byte range after a break), checked, then renamed into place */
    private Entry fetch(String url, Group g) {
        String name = sha1(url) + ext(url);
        File out = new File(dir, name), part = new File(dir, name + ".part");
        for (int attempt = 0; attempt < 3 && !stopCurrent; attempt++) {
            HttpURLConnection c = null;
            try {
                long have = part.exists() ? part.length() : 0;
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(20000); c.setReadTimeout(30000); c.setUseCaches(false); c.setInstanceFollowRedirects(true);
                c.setRequestProperty("User-Agent", agent); c.setRequestProperty("Accept-Encoding", "identity");
                if (have > 0) c.setRequestProperty("Range", "bytes=" + have + "-");
                int code = c.getResponseCode();
                if (code == 416 && have > 0) { part.delete(); continue; }
                boolean resumed = code == 206 && have > 0;
                if (code != 200 && !resumed) { if (code == 404 || code == 410 || code == 403) return null; throw new IOException("HTTP " + code); }
                long len = c.getContentLengthLong(), total = len < 0 ? -1 : resumed ? have + len : len;
                if (total > MAX_FILE) return null;
                String type = c.getContentType(); if (type == null || type.isEmpty() || type.startsWith("application/octet-stream") || type.startsWith("text/plain")) type = LmsCore.mime(url);
                int semi = type.indexOf(';'); if (semi > 0 && !type.startsWith("text/")) type = type.substring(0, semi).trim();
                try (InputStream in = c.getInputStream(); OutputStream os = new FileOutputStream(part, resumed)) {
                    byte[] buf = new byte[65536]; int n; long got = resumed ? have : 0, lastEmit = 0;
                    while ((n = in.read(buf)) > 0) {
                        if (stopCurrent) return null;
                        os.write(buf, 0, n); got += n;
                        if (got > MAX_FILE) return null;
                        long now = System.currentTimeMillis();
                        if (now - lastEmit > 700) { lastEmit = now; synchronized (this) { g.b = sumStored(g) + got; } emit(g.id); }
                    }
                    if (total >= 0 && got != total) throw new IOException("short " + got + "/" + total);
                }
                out.delete();
                if (!part.renameTo(out)) throw new IOException("rename");
                Entry e = new Entry(); e.file = name; e.size = out.length(); e.type = type;
                synchronized (this) { sizes.put(url, e.size); }
                return e;
            } catch (Exception ex) {
                if (!net.online()) return null;
                try { Thread.sleep(1500L * (attempt + 1)); } catch (InterruptedException ie) { return null; }
            } finally { if (c != null) c.disconnect(); }
        }
        return null;
    }

    private long head(String url) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setRequestMethod("HEAD"); c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setRequestProperty("User-Agent", agent); c.setRequestProperty("Accept-Encoding", "identity");
            int code = c.getResponseCode();
            if (code == 200) { long n = c.getContentLengthLong(); if (n >= 0) return n; }
            c.disconnect();
            // some servers do not answer HEAD: ask for the first byte and read the total from Content-Range
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setRequestProperty("User-Agent", agent); c.setRequestProperty("Range", "bytes=0-0"); c.setRequestProperty("Accept-Encoding", "identity");
            code = c.getResponseCode();
            String cr = c.getHeaderField("Content-Range");
            if (code == 206 && cr != null && cr.contains("/")) { String t = cr.substring(cr.lastIndexOf('/') + 1).trim(); if (!t.equals("*")) return Long.parseLong(t); }
            if (code == 200) return c.getContentLengthLong();
            return -1;
        } catch (Exception e) { return -1; }
        finally { if (c != null) c.disconnect(); }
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
    private static String ext(String url) {
        String p = url; int q = p.indexOf('?'); if (q >= 0) p = p.substring(0, q);
        int d = p.lastIndexOf('.'), sl = p.lastIndexOf('/');
        if (d < 0 || d < sl) return "";
        String x = p.substring(d + 1).toLowerCase(java.util.Locale.ROOT);
        return x.matches("[a-z0-9]{1,5}") ? "." + x : "";
    }
}
