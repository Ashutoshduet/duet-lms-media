package in.duetpower.stem.shell;

import java.util.Locale;

/**
 * Where a link that a DUET app's page opens goes (plain Java, no Android classes, so that
 * devtools/android/test/jvm/LinksTest.java can check it on a computer's JVM). Only the app's own pages ever load inside
 * the web view. MainActivity hands only three kinds to the phone: an e-mail link to a mail app (ACTION_SENDTO), a phone
 * number to the dialler (ACTION_DIAL) and a web page to the browser (ACTION_VIEW). Everything else – intent: links that
 * would open another app, javascript:, file:, content:, data:, blob:, market: … – is ignored (Google Play review, Dec 2026:
 * the DUET apps' pages never need to open another app).
 */
final class Links {
    private Links() {}

    static final int IN_APP = 0, WEB = 1, MAIL = 2, PHONE = 3, NONE = 5;

    /** what kind of link this is for an app whose own pages are served at https://ownHost/ */
    static int kind(String url, String ownHost) {
        if (url == null) return NONE;
        String u = url.trim(), l = u.toLowerCase(Locale.ROOT);
        if (l.startsWith("https://") || l.startsWith("http://")) {
            String host = hostOf(u);
            if (host.isEmpty()) return NONE;
            if (host.equalsIgnoreCase(ownHost)) return l.startsWith("https://") ? IN_APP : NONE;
            return WEB;
        }
        if (l.startsWith("mailto:")) return u.length() > "mailto:".length() ? MAIL : NONE;
        if (l.startsWith("tel:")) return u.length() > "tel:".length() ? PHONE : NONE;
        return NONE;
    }

    /** the host of an http(s) address ("" when there is none) */
    static String hostOf(String url) {
        int s = url.indexOf("://"); if (s < 0) return "";
        int e = url.length();
        for (char c : new char[]{'/', '?', '#', '\\'}) { int i = url.indexOf(c, s + 3); if (i >= 0 && i < e) e = i; }
        String h = url.substring(s + 3, e);
        int at = h.lastIndexOf('@'); if (at >= 0) h = h.substring(at + 1);
        int colon = h.lastIndexOf(':'); if (colon >= 0 && h.indexOf(']') < colon) h = h.substring(0, colon);
        return h.toLowerCase(Locale.ROOT);
    }
}
