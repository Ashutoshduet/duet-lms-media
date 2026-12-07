package in.duetpower.stem.shell;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;

/**
 * DUET app shell (MainActivity, the nine lab apps) – where links go, checked on a computer's JVM (no Android needed).
 * Google Play review, Dec 2026: an e-mail link (the code screen's "Help or a complaint? Write to info@duetpower.in") must
 * open the phone's mail app and never load inside the web view (ERR_UNKNOWN_URL_SCHEME); phone and intent: links likewise.
 *   l1  the app's own pages stay in the app; nothing else does
 *   l2  mailto: → mail app, tel: → dialler, http(s) → browser, intent: → only as a browser would (fallback page)
 *   l3  javascript:, file:, content:, data:, blob:, market:, about: and empty links are ignored
 *   l4  look-alike hosts are not the app (appassets.androidplatform.net.evil.example, user@host, http://)
 *   l5  an intent: link's fallback page is used only when it is an https page
 *   l6  MainActivity sends every navigation and openExternal() through Links, with ACTION_SENDTO / ACTION_DIAL /
 *       ACTION_VIEW, and the camera only to the app's own pages after Android's runtime permission (source check)
 * usage: javac -d out Links.java LinksTest.java && java -cp out in.duetpower.stem.shell.LinksTest <MainActivity.java>
 */
public final class LinksTest {
    static int pass, fail;
    static void ok(String name, boolean c) { if (c) pass++; else fail++; System.out.println((c ? "PASS  " : "FAIL  ") + name); }

    public static void main(String[] a) throws Exception {
        final String H = "appassets.androidplatform.net";
        ok("l1 the app's own pages stay in the app",
            Links.kind("https://appassets.androidplatform.net/app/index.html?lang=hi&lesson=meet", H) == Links.IN_APP
            && Links.kind("https://APPASSETS.androidplatform.net/app/teacher.html", H) == Links.IN_APP
            && Links.kind("https://duetpower.in/apps/privacy.html", H) == Links.WEB);
        ok("l2 mail, phone, web and intent links leave the app to the right place",
            Links.kind("mailto:info@duetpower.in?subject=DUET%20STEM%20app%20%E2%80%93%20help", H) == Links.MAIL
            && Links.kind("MAILTO:info@duetpower.in", H) == Links.MAIL
            && Links.kind("tel:+918383068030", H) == Links.PHONE
            && Links.kind("http://example.org/x", H) == Links.WEB
            && Links.kind("https://duetpower.in/duetblox/", H) == Links.WEB
            && Links.kind("intent://scan/#Intent;scheme=zxing;package=com.example;end", H) == Links.INTENT);
        ok("l3 other schemes and empty links are ignored",
            Links.kind("javascript:alert(1)", H) == Links.NONE && Links.kind("file:///sdcard/x.html", H) == Links.NONE
            && Links.kind("content://x/y", H) == Links.NONE && Links.kind("data:text/html,hi", H) == Links.NONE
            && Links.kind("blob:https://appassets.androidplatform.net/1234", H) == Links.NONE
            && Links.kind("market://details?id=x", H) == Links.NONE && Links.kind("about:blank", H) == Links.NONE
            && Links.kind("mailto:", H) == Links.NONE && Links.kind("tel:", H) == Links.NONE
            && Links.kind("", H) == Links.NONE && Links.kind(null, H) == Links.NONE && Links.kind("https:///x", H) == Links.NONE);
        ok("l4 look-alike hosts are not the app",
            Links.kind("https://appassets.androidplatform.net.evil.example/app/", H) == Links.WEB
            && Links.kind("https://appassets.androidplatform.net@evil.example/app/", H) == Links.WEB
            && Links.kind("https://evil.example\\@appassets.androidplatform.net/", H) == Links.WEB
            && Links.kind("http://appassets.androidplatform.net/app/index.html", H) == Links.NONE
            && Links.kind("https://appassets.androidplatform.net:443/app/index.html", H) == Links.IN_APP
            && Links.hostOf("https://user:pw@Duetpower.IN:8443/x?y#z").equals("duetpower.in"));
        ok("l5 an intent: link's fallback page only when it is https",
            "https://duetpower.in/x?a=1".equals(Links.intentFallback("intent://x#Intent;scheme=duet;S.browser_fallback_url=https%3A%2F%2Fduetpower.in%2Fx%3Fa%3D1;end"))
            && Links.intentFallback("intent://x#Intent;scheme=duet;S.browser_fallback_url=javascript%3Aalert(1);end") == null
            && Links.intentFallback("intent://x#Intent;scheme=duet;S.browser_fallback_url=http%3A%2F%2Fduetpower.in%2F;end") == null
            && Links.intentFallback("intent://x#Intent;scheme=duet;end") == null && Links.intentFallback(null) == null);
        if (a.length > 0) {
            String m = new String(Files.readAllBytes(Paths.get(a[0])), StandardCharsets.UTF_8);
            String nav = m.substring(m.indexOf("shouldOverrideUrlLoading"), m.indexOf("setContentView(web)"));
            ok("l6 MainActivity: every navigation and openExternal() go through Links; mail = ACTION_SENDTO, phone = ACTION_DIAL, web = ACTION_VIEW; the camera only for the app's own pages, after Android's permission",
                nav.contains("Links.kind(u, ContentServer.HOST) == Links.IN_APP) return false;") && nav.contains("openOutside(u);")
                && nav.contains("return true;") && !nav.contains("loadUrl(")
                && m.contains("case Links.MAIL: i = new Intent(Intent.ACTION_SENDTO") && m.contains("case Links.PHONE: i = new Intent(Intent.ACTION_DIAL")
                && m.contains("case Links.WEB: i = new Intent(Intent.ACTION_VIEW") && m.contains("i.setComponent(null); i.setSelector(null);")
                && m.contains("runOnUiThread(() -> openOutside(url));")
                && m.contains("PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)") && m.contains("!ContentServer.HOST.equals(r.getOrigin().getHost())")
                && m.contains("checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA)") && m.contains("askCamera.launch(Manifest.permission.CAMERA)")
                && m.contains("if (ok) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else r.deny();"));
        }
        System.out.println(pass + " passed, " + fail + " failed  [LinksTest]");
        if (fail > 0) System.exit(1);
    }
}
