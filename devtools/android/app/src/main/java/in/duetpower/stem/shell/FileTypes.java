package in.duetpower.stem.shell;

import java.util.LinkedHashSet;
import java.util.Locale;

/**
 * Files for a page's "choose a file" button and its downloads (plain Java, checked by LinksTest on a computer's JVM).
 * DUET Jugnu (app.properties io=true, Google Play, Dec 2026): <input type=file accept=…> opens Android's own file picker
 * (no storage permission). Pictures and sounds are filtered by type; anything else (.duet and .sb3 projects, .py, .csv,
 * .json …) shows every file, because phones often do not know those types and would hide the student's own project.
 */
final class FileTypes {
    private FileTypes() {}

    /** the picker's MIME types for an accept list; an empty array means "every file" */
    static String[] mimes(String[] accept) {
        if (accept == null) return new String[0];
        LinkedHashSet<String> out = new LinkedHashSet<>();
        for (String a : accept) {
            if (a == null) continue;
            for (String t : a.split(",")) {
                t = t.trim().toLowerCase(Locale.ROOT);
                if (t.isEmpty()) continue;
                String m = t.startsWith(".") ? ofExtension(t) : (t.matches("(image|audio|video)/[a-z0-9.+*-]+") ? t : null);
                if (m == null) return new String[0];                 // a type a phone may not know: every file
                out.add(m);
            }
        }
        return out.toArray(new String[0]);
    }

    static String ofExtension(String ext) {
        switch (ext) {
            case ".png": return "image/png";
            case ".jpg": case ".jpeg": return "image/jpeg";
            case ".gif": return "image/gif";
            case ".webp": return "image/webp";
            case ".bmp": return "image/bmp";
            case ".svg": return "image/svg+xml";
            case ".wav": return "audio/wav";
            case ".mp3": return "audio/mpeg";
            case ".ogg": return "audio/ogg";
            default: return null;
        }
    }

    /** a file name for Android's "save to" screen: no folders, no characters a file system refuses, at most 120 long */
    static String saveName(String name) {
        String n = name == null ? "" : name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "").trim();
        while (n.startsWith(".")) n = n.substring(1);
        if (n.length() > 120) n = n.substring(0, 120);
        return n.isEmpty() ? "DUET Jugnu file" : n;
    }

    /** a MIME type for the saved file (an unknown or odd one becomes application/octet-stream) */
    static String saveMime(String mime) {
        String m = mime == null ? "" : mime.trim().toLowerCase(Locale.ROOT);
        int semi = m.indexOf(';'); if (semi >= 0) m = m.substring(0, semi).trim();
        return m.matches("[a-z]+/[a-z0-9.+-]+") ? m : "application/octet-stream";
    }
}
