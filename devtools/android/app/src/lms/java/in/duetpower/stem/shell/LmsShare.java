package in.duetpower.stem.shell;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;

import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/**
 * Build 24 – classroom share on Android: the teacher's side (the list of a course's downloaded lesson files with their
 * SHA-256, ShareCore.Server on the local network, found by students' apps through DNS-SD "_duetlms._tcp"; status every few
 * seconds; ends after an hour, after 20 idle minutes, or when the teacher leaves the screen) and the student's side
 * (finding teachers' devices nearby, joining with the share code over the Wi-Fi network even when the phone also has
 * mobile data, then LmsStore takes the files from there). Works the same on phones, tablets and Android panels
 * (Android 8+); it needs the devices on one Wi-Fi network or the teacher's hotspot, and a network that lets devices
 * talk to each other (some school Wi-Fi keeps them apart: then the teacher's hotspot is the way).
 */
final class LmsShare {
    interface Out { void event(String name, String json); }
    private final Context ctx; private final LmsStore store; private final Out out;
    private final NsdManager nsd; private final ConnectivityManager cm;
    private ShareCore.Server server; private NsdManager.RegistrationListener reg; private Thread watch;
    private String title = "", course = "";
    private static final SecureRandom RND = new SecureRandom();

    LmsShare(Context ctx, LmsStore store, Out out) {
        this.ctx = ctx.getApplicationContext(); this.store = store; this.out = out;
        nsd = (NsdManager) this.ctx.getSystemService(Context.NSD_SERVICE);
        cm = (ConnectivityManager) this.ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
    }

    /* ---------------- the teacher's device ---------------- */
    /** starts sharing these stored lesson files (a course's), working out their SHA-256 first (progress: "share" hash) */
    synchronized String start(String course, String title, List<String> urls) throws IOException {
        stop("restart");
        ShareCore.Manifest m = new ShareCore.Manifest();
        byte[] sid = new byte[6]; RND.nextBytes(sid); m.sid = ShareCore.hex(sid); m.course = course; m.title = title;
        List<String> todo = new ArrayList<>();
        for (String u : urls) { String k = LmsCore.key(u); if (ShareCore.shareable(k) && !todo.contains(k) && todo.size() < ShareCore.MAX_FILES) todo.add(k); }
        long lastEmit = 0; int done = 0;
        for (String u : todo) {
            LmsStore.Entry e = store.get(u); done++;
            if (e == null) continue;
            ShareCore.Item it = new ShareCore.Item(); it.url = u; it.file = store.fileOf(e); it.size = it.file.length();
            it.type = e.type == null || e.type.isEmpty() ? LmsCore.mime(u) : e.type; int semi = it.type.indexOf(';'); if (semi > 0) it.type = it.type.substring(0, semi).trim();
            it.sha = store.sha256Of(e); m.items.add(it);
            long now = System.currentTimeMillis(); if (now - lastEmit > 500) { lastEmit = now; out.event("share", "{\"st\":\"hash\",\"n\":" + done + ",\"of\":" + todo.size() + "}"); }
        }
        if (m.items.isEmpty()) throw new IOException("nothing");
        this.title = title; this.course = course;
        ShareCore.Server s = new ShareCore.Server(m, ShareCore.newCode(RND));
        s.start(InetAddress.getByName("0.0.0.0"), ShareCore.PORT_FROM, ShareCore.PORT_TO);
        server = s;
        register(s, m);
        watch = new Thread(() -> {
            while (server == s && s.running) {
                try { Thread.sleep(3000); } catch (InterruptedException e) { return; }
                if (server != s) return;
                if (s.expired(System.currentTimeMillis())) { stop(s.endWhy); return; }
                out.event("share", status());
            }
        }, "duet-share-watch");
        watch.setDaemon(true); watch.start();
        return status();
    }
    private void register(ShareCore.Server s, ShareCore.Manifest m) {
        if (nsd == null) return;
        try {
            NsdServiceInfo si = new NsdServiceInfo();
            si.setServiceName("DUET LMS " + m.sid.substring(0, 4).toUpperCase(Locale.ROOT)); si.setServiceType(ShareCore.SERVICE); si.setPort(s.port());
            si.setAttribute("t", m.title.length() > 40 ? m.title.substring(0, 40) : m.title); si.setAttribute("v", "1");
            reg = new NsdManager.RegistrationListener() {
                @Override public void onRegistrationFailed(NsdServiceInfo i, int code) { reg = null; }
                @Override public void onUnregistrationFailed(NsdServiceInfo i, int code) { }
                @Override public void onServiceRegistered(NsdServiceInfo i) { }
                @Override public void onServiceUnregistered(NsdServiceInfo i) { }
            };
            nsd.registerService(si, NsdManager.PROTOCOL_DNS_SD, reg);
        } catch (Exception e) { reg = null; /* students type the address instead */ }
    }
    boolean sharing() { ShareCore.Server s = server; return s != null && s.running; }
    synchronized void stop(String why) {
        ShareCore.Server s = server; server = null;
        if (reg != null && nsd != null) { try { nsd.unregisterService(reg); } catch (Exception ignored) { /* gone */ } reg = null; }
        if (s != null) { s.stop(); out.event("share", "{\"on\":false,\"why\":" + LmsCore.q(why == null ? "" : why) + ",\"sent\":" + s.filesSent.get() + ",\"out\":" + s.bytes.get() + "}"); }
        if (watch != null) { watch.interrupt(); watch = null; }
    }
    String status() {
        ShareCore.Server s = server;
        if (s == null || !s.running) return "{\"on\":false}";
        long now = System.currentTimeMillis(), total = 0; for (ShareCore.Item it : s.m.items) total += it.size;
        StringBuilder a = new StringBuilder("[");
        for (String ip : localAddrs()) { if (a.length() > 1) a.append(','); a.append(LmsCore.q(ip + ":" + s.port())); }
        return "{\"on\":true,\"code\":" + LmsCore.q(ShareCore.showCode(s.code)) + ",\"raw\":" + LmsCore.q(s.code) + ",\"addr\":" + a.append(']') + ",\"port\":" + s.port()
            + ",\"files\":" + s.m.items.size() + ",\"bytes\":" + total + ",\"students\":" + s.students(now) + ",\"busy\":" + s.active.get() + ",\"sent\":" + s.filesSent.get()
            + ",\"out\":" + s.bytes.get() + ",\"until\":" + (s.started + s.maxMs) + ",\"c\":" + LmsCore.q(course) + ",\"t\":" + LmsCore.q(title) + ",\"nsd\":" + (reg != null) + "}";
    }
    /** this device's addresses on the local network (Wi-Fi, hotspot, Ethernet of a panel), the Wi-Fi / hotspot ones first */
    static List<String> localAddrs() {
        List<String> first = new ArrayList<>(), rest = new ArrayList<>();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                String n = ni.getName() == null ? "" : ni.getName().toLowerCase(Locale.ROOT);
                if (n.startsWith("rmnet") || n.startsWith("ccmni") || n.startsWith("tun") || n.startsWith("dummy")) continue;   // mobile data, VPN
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (!(a instanceof Inet4Address) || !ShareCore.localPeer(a) || a.isLoopbackAddress()) continue;
                    (n.startsWith("wlan") || n.startsWith("ap") || n.startsWith("swlan") || n.startsWith("eth") ? first : rest).add(a.getHostAddress());
                }
            }
        } catch (Exception ignored) { /* none known */ }
        first.addAll(rest); return first;
    }

    /* ---------------- a student's device ---------------- */
    /** the Wi-Fi network's sockets (a phone with mobile data may otherwise send these to the internet), or the default */
    javax.net.SocketFactory wifi() {
        try { for (Network n : cm.getAllNetworks()) { NetworkCapabilities c = cm.getNetworkCapabilities(n); if (c != null && (c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET))) return n.getSocketFactory(); } }
        catch (Exception ignored) { /* the default network then */ }
        return null;
    }
    /** teachers' devices sharing nearby (DNS-SD for ms milliseconds): [{name, host, port, t}] */
    String find(long ms) throws InterruptedException {
        List<String> found = Collections.synchronizedList(new ArrayList<>());
        if (nsd == null) return "[]";
        LinkedBlockingQueue<NsdServiceInfo> q = new LinkedBlockingQueue<>();
        NsdManager.DiscoveryListener dl = new NsdManager.DiscoveryListener() {
            @Override public void onStartDiscoveryFailed(String t, int c) { }
            @Override public void onStopDiscoveryFailed(String t, int c) { }
            @Override public void onDiscoveryStarted(String t) { }
            @Override public void onDiscoveryStopped(String t) { }
            @Override public void onServiceFound(NsdServiceInfo si) { if (si.getServiceType() != null && si.getServiceType().contains("_duetlms")) q.offer(si); }
            @Override public void onServiceLost(NsdServiceInfo si) { }
        };
        try { nsd.discoverServices(ShareCore.SERVICE, NsdManager.PROTOCOL_DNS_SD, dl); } catch (Exception e) { return "[]"; }
        long end = System.currentTimeMillis() + ms; List<String> seen = new ArrayList<>();
        try {
            while (System.currentTimeMillis() < end) {
                NsdServiceInfo si = q.poll(250, TimeUnit.MILLISECONDS); if (si == null || seen.contains(si.getServiceName())) continue;
                seen.add(si.getServiceName());
                CountDownLatch done = new CountDownLatch(1); NsdServiceInfo[] got = new NsdServiceInfo[1];
                try {
                    nsd.resolveService(si, new NsdManager.ResolveListener() {               // one at a time (older Android allows no more)
                        @Override public void onResolveFailed(NsdServiceInfo i, int c) { done.countDown(); }
                        @Override public void onServiceResolved(NsdServiceInfo i) { got[0] = i; done.countDown(); }
                    });
                } catch (Exception e) { continue; }
                done.await(3, TimeUnit.SECONDS);
                NsdServiceInfo r = got[0]; if (r == null || r.getHost() == null) continue;
                String t = ""; Map<String, byte[]> at = r.getAttributes(); if (at != null && at.get("t") != null) t = new String(at.get("t"), java.nio.charset.StandardCharsets.UTF_8);
                found.add("{\"name\":" + LmsCore.q(r.getServiceName()) + ",\"host\":" + LmsCore.q(r.getHost().getHostAddress()) + ",\"port\":" + r.getPort() + ",\"t\":" + LmsCore.q(t) + "}");
            }
        } finally { try { nsd.stopServiceDiscovery(dl); } catch (Exception ignored) { /* stopped */ } }
        return "[" + String.join(",", found) + "]";
    }
    /** joins a teacher's share (checks the code and the list), and the store takes lesson files from it from now on */
    ShareCore.Remote join(String host, int port, String code) throws IOException {
        if (host == null || !host.matches("(\\d{1,3}\\.){3}\\d{1,3}|[0-9a-fA-F:%.]{2,60}") || port < 1 || port > 65535) throw new IOException("addr");
        InetAddress a = InetAddress.getByName(host);
        if (!ShareCore.localPeer(a)) throw new IOException("addr");                // the local network only
        ShareCore.Remote r = ShareCore.join(a.getHostAddress(), port, code, wifi(), 8000);
        store.setLan(r);
        return r;
    }
    void leave() { store.setLan(null); }
}
