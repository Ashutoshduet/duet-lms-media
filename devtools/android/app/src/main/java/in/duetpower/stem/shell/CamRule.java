package in.duetpower.stem.shell;

/**
 * When a DUET app's page may have the phone camera (plain Java, no Android classes, so that
 * devtools/android/test/jvm/LinksTest.java can check it on a computer's JVM). Solar System 360's "Camera AR" and Robotics
 * Lab 360's class-code "Scan" ask for it with getUserMedia; the web view passes that to MainActivity.onPermissionRequest.
 * Only the app's own pages (https://ownHost/), only video – never the microphone or anything else – and only after
 * Android's own camera permission, which is asked the first time the student taps the button (Google Play, Dec 2026).
 * The picture stays inside the web view: nothing records, saves or sends it.
 */
final class CamRule {
    private CamRule() {}

    /** android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE */
    static final String VIDEO = "android.webkit.resource.VIDEO_CAPTURE";

    /** what is granted when the camera is allowed: the video capture only (an audio part of the same request is not) */
    static String[] grant() { return new String[]{VIDEO}; }

    /** the request may get the camera: it asks for video, from https://ownHost (the app's own pages) */
    static boolean allow(String[] resources, String scheme, String host, String ownHost) {
        if (resources == null || ownHost == null || host == null || !"https".equalsIgnoreCase(scheme)) return false;
        if (!host.equalsIgnoreCase(ownHost)) return false;
        for (String r : resources) if (VIDEO.equals(r)) return true;
        return false;
    }
}
