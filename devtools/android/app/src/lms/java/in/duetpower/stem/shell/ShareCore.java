package in.duetpower.stem.shell;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.File;
import java.io.FileInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Pattern;

/**
 * Classroom share (Build 24): a teacher's device that has downloaded a course passes its lesson files to the class's
 * devices over the school Wi-Fi or the teacher's hotspot – the local network only, no internet needed.
 *  - The teacher's device runs a very small web server (Server) that answers only two things: the share's list of files
 *    (/m: address, size, SHA-256 and type of each lesson file) and those files themselves (/f/<sha-256>), with byte
 *    ranges so a broken transfer goes on where it stopped. Every request carries a token made from the share code the
 *    teacher's screen shows (8 signs, about 36 bits, new for every share); without it the answer is 403, and a device that
 *    tries 20 wrong tokens is refused for the rest of the share. Only devices on the local network are answered
 *    (private, link-local and loopback addresses). At most MAX_CLIENTS files go out at once; more students are asked to wait
 *    (503 + Retry-After) and their app tries again. The share ends after an hour, after 20 minutes with no request, or
 *    when the teacher leaves the share screen (the app stops it).
 *  - The list comes with a MAC (HMAC-SHA256 with the share code), so a student's device knows it comes from the device
 *    whose code the student typed; every file is checked against its SHA-256 before the app keeps it (LmsStore).
 *  - Only lesson media go this way (pictures, video, sound, 3D models, PDF – never a page, a script or an SVG), and only
 *    addresses the student's own app lists for that course's lessons are asked for. No personal data is sent: students'
 *    work still goes to the DUET STEM server, from each student's own device.
 * Plain Java (java.net sockets; the app's no-clear-text rule is for web traffic of the web view and HTTPS clients, and
 * these lesson files are public and checked by hash), so all of it is tested on a computer's JVM.
 */
final class ShareCore {
    private ShareCore() {}

    static final String ALPHA = "ACDEFHJKMNPRTUVWXY234679";   // 24 signs that are hard to mix up (as the sheet codes)
    static final int CODE_LEN = 8;
    static final String SERVICE = "_duetlms._tcp";               // how a student's app finds the teacher (DNS-SD on the local network)
    static final int PORT_FROM = 8765, PORT_TO = 8784;
    static final int MAX_CLIENTS = 8;
    static final long MAX_MS = 60 * 60_000L, IDLE_MS = 20 * 60_000L;
    static final int MAX_FILES = 3000;
    static final long MAX_FILE = 1L << 30;
    private static final Pattern SHAREABLE = Pattern.compile("^https://[a-z0-9.-]+(:\\d+)?/[^\\s#]*\\.(jpe?g|png|webp|gif|avif|mp4|m4v|webm|ogv|mp3|ogg|oga|wav|m4a|glb|gltf|bin|hdr|pdf|vtt)(\\?[^\\s#]*)?$", Pattern.CASE_INSENSITIVE);
    private static final Pattern SHA = Pattern.compile("[0-9a-f]{64}");

    /* ---------------- codes, tokens, checks ---------------- */
    static String newCode(SecureRandom r) { StringBuilder b = new StringBuilder(); for (int i = 0; i < CODE_LEN; i++) b.append(ALPHA.charAt(r.nextInt(ALPHA.length()))); return b.toString(); }
    /** a typed share code (any case, with a dash or spaces; G read as 6, Z as 2) → the code, or null */
    static String normCode(String s) {
        if (s == null) return null;
        String c = s.toUpperCase(Locale.ROOT).replaceAll("[\\s\\-–·.]", "").replace('G', '6').replace('Z', '2');
        if (c.length() != CODE_LEN) return null;
        for (int i = 0; i < c.length(); i++) if (ALPHA.indexOf(c.charAt(i)) < 0) return null;
        return c;
    }
    static String showCode(String c) { return c == null || c.length() != CODE_LEN ? "" : c.substring(0, 4) + "-" + c.substring(4); }
    static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }
    static String hmacHex(String key, String msg) {
        try {
            javax.crypto.Mac m = javax.crypto.Mac.getInstance("HmacSHA256");
            m.init(new javax.crypto.spec.SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return hex(m.doFinal(msg.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) { throw new IllegalStateException("hmac", e); }
    }
    /** what every request carries: made from the share code, so only devices whose person typed the code are answered */
    static String token(String code) { return hmacHex(code, "duet-share-v1|t").substring(0, 32); }
    /** the list's proof that it comes from the device with this code */
    static String mac(String code, String manifest) { return hmacHex(code, "duet-share-v1|m|" + manifest); }
    /** a lesson file that may be shared: an https address of a picture, video, sound, 3D model or PDF (never a page, a
     *  script, JSON of the LMS or an SVG, which could carry a script) */
    static boolean shareable(String url) { return url != null && url.length() <= 1000 && !url.contains("..") && SHAREABLE.matcher(url).matches(); }
    /** a device on the local network (or this device): private IPv4, link-local, IPv6 unique-local / link-local, loopback */
    static boolean localPeer(InetAddress a) {
        if (a == null) return false;
        if (a.isLoopbackAddress() || a.isSiteLocalAddress() || a.isLinkLocalAddress()) return true;
        if (a instanceof Inet6Address) { byte b0 = a.getAddress()[0]; return (b0 & 0xfe) == 0xfc; }
        if (a instanceof Inet4Address) { byte[] b = a.getAddress(); return (b[0] & 0xff) == 100 && (b[1] & 0xc0) == 64; }   // 100.64/10 (some hotspots)
        return false;
    }
    static String sha256(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) {
            MessageDigest d = MessageDigest.getInstance("SHA-256"); byte[] buf = new byte[65536]; int n;
            while ((n = in.read(buf)) > 0) d.update(buf, 0, n);
            return hex(d.digest());
        } catch (java.security.NoSuchAlgorithmException e) { throw new IOException(e); }
    }

    /* ---------------- the list of shared files ---------------- */
    static final class Item { String url = "", sha = "", type = ""; long size; File file; }
    static final class Manifest { String sid = "", course = "", title = ""; final List<Item> items = new ArrayList<>(); }
    static String manifestJson(Manifest m) {
        StringBuilder b = new StringBuilder("{\"v\":1,\"sid\":").append(LmsCore.q(m.sid)).append(",\"c\":").append(LmsCore.q(m.course)).append(",\"t\":").append(LmsCore.q(m.title)).append(",\"files\":[");
        for (int i = 0; i < m.items.size(); i++) { Item it = m.items.get(i); if (i > 0) b.append(','); b.append("{\"u\":").append(LmsCore.q(it.url)).append(",\"z\":").append(it.size).append(",\"h\":").append(LmsCore.q(it.sha)).append(",\"y\":").append(LmsCore.q(it.type)).append('}'); }
        return b.append("]}").toString();
    }
    @SuppressWarnings("unchecked")
    static Manifest manifestParse(String json) throws IOException {
        Object o = json(json); if (!(o instanceof Map)) throw new IOException("list");
        Map<String, Object> j = (Map<String, Object>) o; Manifest m = new Manifest();
        if (!Double.valueOf(1).equals(j.get("v"))) throw new IOException("version");
        m.sid = str(j.get("sid"), 40); m.course = str(j.get("c"), 80); m.title = str(j.get("t"), 200);
        Object fs = j.get("files"); if (!(fs instanceof List)) throw new IOException("list");
        for (Object x : (List<Object>) fs) {
            if (!(x instanceof Map) || m.items.size() >= MAX_FILES) continue;
            Map<String, Object> f = (Map<String, Object>) x; Item it = new Item();
            it.url = str(f.get("u"), 1000); it.sha = str(f.get("h"), 64); it.type = str(f.get("y"), 100);
            it.size = f.get("z") instanceof Double ? ((Double) f.get("z")).longValue() : -1;
            if (shareable(it.url) && SHA.matcher(it.sha).matches() && it.size >= 0 && it.size <= MAX_FILE) m.items.add(it);   // anything else is left out
        }
        return m;
    }
    private static String str(Object o, int max) { String s = o instanceof String ? (String) o : ""; return s.length() > max ? s.substring(0, max) : s; }

    /** a small JSON reader (objects, arrays, strings, numbers as Double, true / false / null) for the share list */
    static Object json(String s) throws IOException { int[] i = {0}; Object v = val(s, i, 0); ws(s, i); if (i[0] != s.length()) throw new IOException("json"); return v; }
    private static void ws(String s, int[] i) { while (i[0] < s.length() && " \t\r\n".indexOf(s.charAt(i[0])) >= 0) i[0]++; }
    private static Object val(String s, int[] i, int depth) throws IOException {
        if (depth > 20) throw new IOException("json"); ws(s, i); if (i[0] >= s.length()) throw new IOException("json");
        char c = s.charAt(i[0]);
        if (c == '{') {
            i[0]++; Map<String, Object> m = new LinkedHashMap<>(); ws(s, i);
            if (i[0] < s.length() && s.charAt(i[0]) == '}') { i[0]++; return m; }
            while (true) { ws(s, i); if (i[0] >= s.length() || s.charAt(i[0]) != '"') throw new IOException("json"); String k = strv(s, i); ws(s, i); if (i[0] >= s.length() || s.charAt(i[0]++) != ':') throw new IOException("json"); m.put(k, val(s, i, depth + 1)); ws(s, i); if (i[0] >= s.length()) throw new IOException("json"); char e = s.charAt(i[0]++); if (e == '}') return m; if (e != ',') throw new IOException("json"); }
        }
        if (c == '[') {
            i[0]++; List<Object> l = new ArrayList<>(); ws(s, i);
            if (i[0] < s.length() && s.charAt(i[0]) == ']') { i[0]++; return l; }
            while (true) { l.add(val(s, i, depth + 1)); ws(s, i); if (i[0] >= s.length()) throw new IOException("json"); char e = s.charAt(i[0]++); if (e == ']') return l; if (e != ',') throw new IOException("json"); }
        }
        if (c == '"') return strv(s, i);
        if (s.startsWith("true", i[0])) { i[0] += 4; return Boolean.TRUE; }
        if (s.startsWith("false", i[0])) { i[0] += 5; return Boolean.FALSE; }
        if (s.startsWith("null", i[0])) { i[0] += 4; return null; }
        int st = i[0]; while (i[0] < s.length() && "+-0123456789.eE".indexOf(s.charAt(i[0])) >= 0) i[0]++;
        if (st == i[0]) throw new IOException("json");
        try { return Double.parseDouble(s.substring(st, i[0])); } catch (NumberFormatException e) { throw new IOException("json"); }
    }
    private static String strv(String s, int[] i) throws IOException {
        StringBuilder b = new StringBuilder(); i[0]++;
        while (i[0] < s.length()) {
            char c = s.charAt(i[0]++);
            if (c == '"') return b.toString();
            if (c != '\\') { b.append(c); continue; }
            if (i[0] >= s.length()) break;
            char e = s.charAt(i[0]++);
            switch (e) {
                case 'n': b.append('\n'); break; case 't': b.append('\t'); break; case 'r': b.append('\r'); break; case 'b': b.append('\b'); break; case 'f': b.append('\f'); break;
                case 'u': if (i[0] + 4 > s.length()) throw new IOException("json"); try { b.append((char) Integer.parseInt(s.substring(i[0], i[0] + 4), 16)); } catch (NumberFormatException x) { throw new IOException("json"); } i[0] += 4; break;
                default: b.append(e);
            }
        }
        throw new IOException("json");
    }

    /* ---------------- HTTP/1.1, just enough of it ---------------- */
    /** the head of a request or an answer, up to the empty line (at most max bytes) */
    static String readHead(InputStream in, int max) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream(); int st = 0, c;
        while ((c = in.read()) >= 0) {
            b.write(c); if (b.size() > max) throw new IOException("head");
            st = (c == '\r' && (st == 0 || st == 2)) ? st + 1 : (c == '\n' && (st == 1 || st == 3)) ? st + 1 : 0;
            if (st == 4) return b.toString("ISO-8859-1");
        }
        throw new IOException("eof");
    }
    static Map<String, String> headers(String head) {
        Map<String, String> h = new HashMap<>(); String[] lines = head.split("\r\n");
        for (int k = 1; k < lines.length; k++) { int c = lines[k].indexOf(':'); if (c > 0) h.put(lines[k].substring(0, c).trim().toLowerCase(Locale.ROOT), lines[k].substring(c + 1).trim()); }
        return h;
    }
    static final class Limited extends FilterInputStream {
        private long left; Limited(InputStream in, long n) { super(in); left = n; }
        @Override public int read() throws IOException { if (left <= 0) return -1; int b = super.read(); if (b >= 0) left--; return b; }
        @Override public int read(byte[] b, int off, int len) throws IOException { if (left <= 0) return -1; int n = super.read(b, off, (int) Math.min(len, left)); if (n > 0) left -= n; return n; }
    }

    /* ---------------- the teacher's device ---------------- */
    static final class Server {
        final Manifest m; final String code, token, body; final Map<String, Item> bySha = new HashMap<>();
        private ServerSocket ss; private final ThreadPoolExecutor pool;
        final AtomicInteger active = new AtomicInteger(), filesSent = new AtomicInteger(), refused = new AtomicInteger();
        final AtomicLong bytes = new AtomicLong();
        final Map<String, Long> peers = new ConcurrentHashMap<>(); private final Map<String, Integer> bad = new ConcurrentHashMap<>();
        private final Set<Socket> open = ConcurrentHashMap.newKeySet();
        volatile long started, last; volatile boolean running; volatile String endWhy = "";
        long maxMs = MAX_MS, idleMs = IDLE_MS; int maxClients = MAX_CLIENTS;

        Server(Manifest m, String code) {
            this.m = m; this.code = code; this.token = token(code);
            for (Item it : m.items) bySha.put(it.sha, it);
            String js = manifestJson(m); body = "{\"m\":" + LmsCore.q(js) + ",\"mac\":" + LmsCore.q(mac(code, js)) + "}";
            pool = new ThreadPoolExecutor(1, MAX_CLIENTS, 30, TimeUnit.SECONDS, new SynchronousQueue<>(), (r) -> { Thread t = new Thread(r, "duet-share-send"); t.setDaemon(true); return t; });
        }
        /** listens on the first free port of PORT_FROM…PORT_TO (easy to type), else on any free port; returns the port */
        int start(InetAddress bind, int from, int to) throws IOException {
            for (int p = from; p <= to && ss == null; p++) { ServerSocket x = new ServerSocket(); try { x.setReuseAddress(true); x.bind(new InetSocketAddress(bind, p), 50); ss = x; } catch (IOException e) { try { x.close(); } catch (IOException ignored) { /* none */ } } }
            if (ss == null) ss = new ServerSocket(0, 50, bind);
            running = true; started = last = System.currentTimeMillis();
            Thread a = new Thread(this::acceptLoop, "duet-share-accept"); a.setDaemon(true); a.start();
            return ss.getLocalPort();
        }
        int port() { return ss == null ? 0 : ss.getLocalPort(); }
        boolean expired(long now) { if (now - started > maxMs) { endWhy = "time"; return true; } if (now - last > idleMs) { endWhy = "idle"; return true; } return false; }
        /** students seen in the last two minutes */
        int students(long now) { int n = 0; for (Long t : peers.values()) if (now - t < 120_000L) n++; return n; }
        void stop() {
            running = false;
            try { if (ss != null) ss.close(); } catch (IOException ignored) { /* closed */ }
            for (Socket s : open) closeQ(s);
            pool.shutdownNow();
        }
        private void acceptLoop() {
            while (running) {
                Socket s; try { s = ss.accept(); } catch (IOException e) { break; }
                if (!localPeer(s.getInetAddress())) { refused.incrementAndGet(); closeQ(s); continue; }
                if (active.get() >= maxClients) { busy(s); continue; }
                active.incrementAndGet(); open.add(s);
                try { pool.execute(() -> { try { handle(s); } catch (Exception ignored) { /* the student's app tries again */ } finally { active.decrementAndGet(); open.remove(s); closeQ(s); } }); }
                catch (RejectedExecutionException e) { active.decrementAndGet(); open.remove(s); busy(s); }
            }
        }
        private static void busy(Socket s) { try { s.setSoTimeout(2000); OutputStream o = s.getOutputStream(); o.write("HTTP/1.1 503 Busy\r\nRetry-After: 3\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".getBytes(StandardCharsets.ISO_8859_1)); o.flush(); } catch (IOException ignored) { /* gone */ } closeQ(s); }
        private static void answer(OutputStream o, int code, String msg, String type, long len, String extra) throws IOException {
            String h = "HTTP/1.1 " + code + " " + msg + "\r\nContent-Type: " + type + "\r\nContent-Length: " + len + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n" + (extra == null ? "" : extra) + "\r\n";
            o.write(h.getBytes(StandardCharsets.ISO_8859_1));
        }
        private static void small(OutputStream o, int code, String msg) throws IOException { answer(o, code, msg, "text/plain", 0, null); o.flush(); }
        private void handle(Socket s) throws IOException {
            s.setSoTimeout(15000);
            InputStream in = new BufferedInputStream(s.getInputStream()); OutputStream o = s.getOutputStream();
            String head; try { head = readHead(in, 8192); } catch (IOException e) { return; }
            String[] rl = head.substring(0, head.indexOf("\r\n")).split(" ");
            if (rl.length != 3 || !rl[2].startsWith("HTTP/1.")) { small(o, 400, "Bad Request"); return; }
            boolean headOnly = rl[0].equals("HEAD");
            if (!rl[0].equals("GET") && !headOnly) { small(o, 405, "Method Not Allowed"); return; }
            String ip = s.getInetAddress().getHostAddress();
            if (bad.getOrDefault(ip, 0) >= 20) { small(o, 403, "Forbidden"); return; }
            String target = rl[1], path = target, tok = "";
            int qi = target.indexOf('?'); if (qi >= 0) { path = target.substring(0, qi); for (String kv : target.substring(qi + 1).split("&")) if (kv.startsWith("t=")) tok = kv.substring(2); }
            if (!LmsCore.keyOk(tok, token)) { bad.merge(ip, 1, Integer::sum); small(o, 403, "Forbidden"); return; }
            long now = System.currentTimeMillis(); last = now; peers.put(ip, now);
            if (path.equals("/m")) {
                byte[] b = body.getBytes(StandardCharsets.UTF_8);
                answer(o, 200, "OK", "application/json; charset=utf-8", b.length, null); if (!headOnly) o.write(b); o.flush(); return;
            }
            if (!path.startsWith("/f/") || !SHA.matcher(path.substring(3)).matches()) { small(o, 404, "Not Found"); return; }
            Item it = bySha.get(path.substring(3));
            if (it == null || it.file == null || !it.file.isFile() || it.file.length() != it.size) { small(o, 404, "Not Found"); return; }
            Map<String, String> h = headers(head);
            String etag = "\"" + it.sha + "\"", ir = h.get("if-range");
            long[] r = ir == null || ir.equals(etag) ? LmsCore.range(h.get("range"), it.size) : null;
            long from = r == null ? 0 : r[0], to = r == null ? it.size - 1 : r[1], len = Math.max(0, to - from + 1);
            String type = it.type == null || it.type.isEmpty() || !it.type.matches("[a-z0-9.+-]+/[a-z0-9.+-]+") ? "application/octet-stream" : it.type;
            if (r != null) answer(o, 206, "Partial Content", type, len, "ETag: " + etag + "\r\nAccept-Ranges: bytes\r\nContent-Range: bytes " + from + "-" + to + "/" + it.size + "\r\n");
            else answer(o, 200, "OK", type, it.size, "ETag: " + etag + "\r\nAccept-Ranges: bytes\r\n");
            if (headOnly) { o.flush(); return; }
            s.setSoTimeout(60000);
            try (InputStream f = new FileInputStream(it.file)) {
                long skipped = 0; while (skipped < from) { long k = f.skip(from - skipped); if (k <= 0) break; skipped += k; }
                byte[] buf = new byte[65536]; long left = len; int n;
                while (left > 0 && running && (n = f.read(buf, 0, (int) Math.min(buf.length, left))) > 0) { o.write(buf, 0, n); left -= n; bytes.addAndGet(n); last = System.currentTimeMillis(); }
                o.flush();
                if (left == 0 && to == it.size - 1) filesSent.incrementAndGet();
            }
        }
    }
    static void closeQ(Closeable c) { try { if (c != null) c.close(); } catch (IOException ignored) { /* closed */ } }

    /* ---------------- a student's device ---------------- */
    /** one answer from the teacher's device: status, headers and the body (as long as Content-Length says) */
    static final class Resp implements Closeable {
        int status; Map<String, String> headers = new HashMap<>(); InputStream body; private Socket sock;
        long length() { try { return Long.parseLong(headers.getOrDefault("content-length", "-1")); } catch (NumberFormatException e) { return -1; } }
        @Override public void close() { closeQ(sock); }
    }
    static Resp get(String host, int port, String pathQuery, Map<String, String> hdr, javax.net.SocketFactory sf, int timeoutMs) throws IOException {
        Socket s = sf != null ? sf.createSocket() : new Socket();
        try {
            s.connect(new InetSocketAddress(host, port), timeoutMs); s.setSoTimeout(timeoutMs);
            StringBuilder q = new StringBuilder("GET ").append(pathQuery).append(" HTTP/1.1\r\nHost: ").append(host).append(':').append(port).append("\r\nUser-Agent: DuetStemLmsApp-share\r\nConnection: close\r\n");
            if (hdr != null) for (Map.Entry<String, String> e : hdr.entrySet()) q.append(e.getKey()).append(": ").append(e.getValue()).append("\r\n");
            OutputStream o = s.getOutputStream(); o.write(q.append("\r\n").toString().getBytes(StandardCharsets.ISO_8859_1)); o.flush();
            InputStream in = new BufferedInputStream(s.getInputStream(), 65536);
            String head = readHead(in, 16384); String[] st = head.substring(0, head.indexOf("\r\n")).split(" ", 3);
            Resp r = new Resp(); r.sock = s; r.status = Integer.parseInt(st[1]); r.headers = headers(head);
            long n = r.length(); r.body = n >= 0 ? new Limited(in, n) : in;
            return r;
        } catch (IOException | RuntimeException e) { closeQ(s); throw e instanceof IOException ? (IOException) e : new IOException("answer"); }
    }
    /** a share a student's device joined: where it is, its token and its checked list of files */
    static final class Remote {
        final String host, code, token; final int port; final javax.net.SocketFactory sf; Manifest m; final Map<String, Item> byUrl = new HashMap<>();
        Remote(String host, int port, String code, javax.net.SocketFactory sf) { this.host = host; this.port = port; this.code = code; this.token = token(code); this.sf = sf; }
        String sid() { return m == null ? "" : m.sid; }
    }
    /** asks the teacher's device for its list and checks it came from the device with this code ("code": wrong code,
     *  "proof": the list does not carry the code's proof, "net": no answer) */
    static Remote join(String host, int port, String code, javax.net.SocketFactory sf, int timeoutMs) throws IOException {
        String c = normCode(code); if (c == null) throw new IOException("code");
        Remote r = new Remote(host, port, c, sf);
        String text;
        try (Resp x = get(host, port, "/m?t=" + r.token, null, sf, timeoutMs)) {
            if (x.status == 403) throw new IOException("code");
            if (x.status == 503) throw new IOException("busy");
            if (x.status != 200) throw new IOException("http");
            long n = x.length(); if (n < 0 || n > 8_000_000) throw new IOException("list");
            ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] buf = new byte[65536]; int k;
            while ((k = x.body.read(buf)) > 0) b.write(buf, 0, k);
            if (b.size() != n) throw new IOException("net");
            text = b.toString("UTF-8");
        } catch (java.net.SocketTimeoutException | java.net.ConnectException | java.net.NoRouteToHostException e) { throw new IOException("net"); }
        Object o = json(text); if (!(o instanceof Map)) throw new IOException("list");
        Object ms = ((Map<?, ?>) o).get("m"), mac = ((Map<?, ?>) o).get("mac");
        if (!(ms instanceof String) || !(mac instanceof String) || !LmsCore.keyOk((String) mac, mac(c, (String) ms))) throw new IOException("proof");
        r.m = manifestParse((String) ms);
        for (Item it : r.m.items) r.byUrl.put(it.url, it);
        return r;
    }
}
