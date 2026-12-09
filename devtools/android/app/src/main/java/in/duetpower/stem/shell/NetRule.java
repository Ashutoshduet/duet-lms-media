package in.duetpower.stem.shell;

import java.util.Locale;

/**
 * Which addresses the web view of a DUET app may load (plain Java, no Android classes, so that
 * devtools/android/test/jvm/LinksTest.java can check it on a computer's JVM). An app built with app.properties
 * netAllow=host1,host2 (DUET Jugnu, Google Play, Dec 2026) loads only its own pages (https://ownHost/, served from
 * inside the install) and https:// addresses on those hosts (the DUET STEM code register); every other request of the
 * page is answered "blocked" without reaching the internet, so nothing a child types or makes leaves the phone. The
 * school-code list is read by the app itself (ContentServer), not by the page. Links a person taps still open outside
 * the app (Links / MainActivity.openOutside). An app without netAllow (the other DUET apps) is not limited here.
 */
final class NetRule {
    private NetRule() {}

    /** may the page load this address? allow: comma-separated host names ("" = no limit) */
    static boolean allowed(String url, String ownHost, String allow) {
        if (allow == null || allow.trim().isEmpty()) return true;
        if (url == null) return false;
        String u = url.trim(), l = u.toLowerCase(Locale.ROOT);
        if (l.startsWith("data:") || l.startsWith("blob:")) return true;   // made inside the page itself
        if (!l.startsWith("https://")) return false;                       // http:, ws:, file:, content: … never
        String host = Links.hostOf(u);
        if (host.isEmpty()) return false;
        if (ownHost != null && host.equalsIgnoreCase(ownHost)) return true;
        for (String h : allow.split(",")) if (!h.trim().isEmpty() && host.equals(h.trim().toLowerCase(Locale.ROOT))) return true;
        return false;
    }
}
