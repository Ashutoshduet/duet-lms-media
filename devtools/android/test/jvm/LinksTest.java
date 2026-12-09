package in.duetpower.stem.shell;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;

/**
 * DUET app shell (MainActivity, the nine lab apps) – where links go, checked on a computer's JVM (no Android needed).
 * Google Play review, Dec 2026: an e-mail link (the code screen's "Help or a complaint? Write to info@duetpower.in") must
 * open the phone's mail app and never load inside the web view (ERR_UNKNOWN_URL_SCHEME); phone links likewise; intent:
 * links (another app) are ignored.
 *   l1  the app's own pages stay in the app; nothing else does
 *   l2  mailto: → mail app, tel: → dialler, http(s) → browser
 *   l3  intent:, javascript:, file:, content:, data:, blob:, market:, about: and empty links are ignored
 *   l4  look-alike hosts are not the app (appassets.androidplatform.net.evil.example, user@host, http://)
 *   l5  MainActivity sends every navigation and openExternal() through Links, with ACTION_SENDTO / ACTION_DIAL /
 *       ACTION_VIEW only (no other app is ever started from a link), and the camera only to the app's own pages after
 *       Android's runtime permission (source check)
 *   c1  the camera (CamRule): only a request for video from https://<the app's own host>; the grant is the video only
 *   c2  everything else is refused: no video in the request, another host or a look-alike, http, no request at all
 *   c3  MainActivity asks CamRule for every page request and grants only CamRule.grant() (also after Android's question);
 *       the Bridge's hasChrome() only looks at Chrome, and AndroidManifest.xml lets the app see that one package (source check)
 * usage: javac -d out Links.java CamRule.java LinksTest.java && java -cp out in.duetpower.stem.shell.LinksTest <MainActivity.java> [AndroidManifest.xml]
 */
public final class LinksTest {
    static int pass, fail;
    static void ok(String name, boolean c) { if (c) pass++; else fail++; System.out.println((c ? "PASS  " : "FAIL  ") + name); }

    static int count(String s, String w) { int n = 0; for (int i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) n++; return n; }

    public static void main(String[] a) throws Exception {
        final String H = "appassets.androidplatform.net";
        ok("l1 the app's own pages stay in the app",
            Links.kind("https://appassets.androidplatform.net/app/index.html?lang=hi&lesson=meet", H) == Links.IN_APP
            && Links.kind("https://APPASSETS.androidplatform.net/app/teacher.html", H) == Links.IN_APP
            && Links.kind("https://duetpower.in/apps/privacy.html", H) == Links.WEB);
        ok("l2 mail, phone and web links leave the app to the right place",
            Links.kind("mailto:info@duetpower.in?subject=DUET%20STEM%20app%20%E2%80%93%20help", H) == Links.MAIL
            && Links.kind("MAILTO:info@duetpower.in", H) == Links.MAIL
            && Links.kind("tel:+918383068030", H) == Links.PHONE
            && Links.kind("http://example.org/x", H) == Links.WEB
            && Links.kind("https://duetpower.in/duetblox/", H) == Links.WEB);
        ok("l3 intent: links (another app), other schemes and empty links are ignored",
            Links.kind("intent://scan/#Intent;scheme=zxing;package=com.example;end", H) == Links.NONE
            && Links.kind("INTENT://x#Intent;S.browser_fallback_url=https%3A%2F%2Fduetpower.in%2F;end", H) == Links.NONE
            && Links.kind("javascript:alert(1)", H) == Links.NONE && Links.kind("file:///sdcard/x.html", H) == Links.NONE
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
        if (a.length > 0) {
            String m = new String(Files.readAllBytes(Paths.get(a[0])), StandardCharsets.UTF_8);
            String nav = m.substring(m.indexOf("shouldOverrideUrlLoading"), m.indexOf("setContentView(web)"));
            ok("l5 MainActivity: every navigation and openExternal() go through Links; mail = ACTION_SENDTO, phone = ACTION_DIAL, web = ACTION_VIEW, nothing else starts another app; the camera only for the app's own pages, after Android's permission",
                nav.contains("Links.kind(u, ContentServer.HOST) == Links.IN_APP) return false;") && nav.contains("openOutside(u);")
                && nav.contains("return true;") && !nav.contains("loadUrl(")
                && m.contains("case Links.MAIL: i = new Intent(Intent.ACTION_SENDTO") && m.contains("case Links.PHONE: i = new Intent(Intent.ACTION_DIAL")
                && m.contains("case Links.WEB: i = new Intent(Intent.ACTION_VIEW") && !m.contains("parseUri") && !m.contains("Links.INTENT")
                // the only other way out: openChrome() (AR in Chrome), https addresses only – 3 startActivity calls in all
                && count(m, "startActivity(") == 3 && m.contains("if (url == null || !url.startsWith(\"https://\")) return;")
                && m.contains("runOnUiThread(() -> openOutside(url));")
                && m.contains("if (!CamRule.allow(r.getResources(), r.getOrigin().getScheme(), r.getOrigin().getHost(), ContentServer.HOST)) { r.deny(); return; }")
                && m.contains("checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA)") && m.contains("askCamera.launch(Manifest.permission.CAMERA)")
                && m.contains("if (ok) r.grant(CamRule.grant()); else r.deny();"));
        }
        final String V = "android.webkit.resource.VIDEO_CAPTURE", A = "android.webkit.resource.AUDIO_CAPTURE";
        ok("c1 the camera: only a request for video from https://<the app's own host>; the grant is the video only",
            CamRule.allow(new String[]{V}, "https", H, H) && CamRule.allow(new String[]{A, V}, "HTTPS", "APPASSETS.androidplatform.net", H)
            && CamRule.grant().length == 1 && CamRule.grant()[0].equals(V) && CamRule.VIDEO.equals(V));
        ok("c2 everything else is refused (no video, another host, a look-alike, http, nothing)",
            !CamRule.allow(new String[]{A}, "https", H, H) && !CamRule.allow(new String[]{"android.webkit.resource.PROTECTED_MEDIA_ID"}, "https", H, H)
            && !CamRule.allow(new String[]{V}, "https", "duetpower.in", H) && !CamRule.allow(new String[]{V}, "https", H + ".evil.example", H)
            && !CamRule.allow(new String[]{V}, "http", H, H) && !CamRule.allow(new String[]{V}, null, H, H) && !CamRule.allow(new String[]{V}, "https", null, H)
            && !CamRule.allow(null, "https", H, H) && !CamRule.allow(new String[]{}, "https", H, H));
        if (a.length > 0) {
            String m = new String(Files.readAllBytes(Paths.get(a[0])), StandardCharsets.UTF_8);
            String man = a.length > 1 ? new String(Files.readAllBytes(Paths.get(a[1])), StandardCharsets.UTF_8) : "";
            int hc = m.indexOf("public boolean hasChrome()"); String hcb = hc < 0 ? "" : m.substring(hc, m.indexOf('}', m.indexOf("catch", hc)) + 1);
            ok("c3 MainActivity grants only CamRule.grant() (both places) and asks CamRule first; hasChrome() looks only at Chrome; the manifest lets the app see only com.android.chrome",
                count(m, "r.grant(") == 2 && count(m, "r.grant(CamRule.grant())") == 2 && !m.contains("RESOURCE_AUDIO_CAPTURE") && !m.contains("RESOURCE_PROTECTED_MEDIA_ID")
                && hcb.contains("getApplicationInfo(\"com.android.chrome\", 0).enabled") && !hcb.contains("startActivity")
                && (man.isEmpty() || (count(man, "<queries>") == 1 && count(man, "<package android:name=") == 1 && man.contains("<package android:name=\"com.android.chrome\" />")
                    && !man.contains("QUERY_ALL_PACKAGES") && !man.contains("<intent>"))));
        }
        System.out.println(pass + " passed, " + fail + " failed  [LinksTest]");
        if (fail > 0) System.exit(1);
    }
}
