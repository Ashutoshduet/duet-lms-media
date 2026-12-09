package in.duetpower.stem.shell;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TimeZone;

/**
 * Build 24 – local reminders of the DUET STEM LMS app, with no push server: "Work due tomorrow", "Teacher checked your
 * work" (worked out by the page layer from what the app last synced: the student's own hand-ins and their class's due
 * dates, school.php sub.mine) and "Class starts in 10 minutes" (from the class times typed on the device). Off until a
 * person turns them on (Android 13 and newer then ask for the notification permission); quiet hours (21:00–07:00 unless
 * changed) hold the reminders back until they end – a class reminder in the quiet hours is left out. Each child on the
 * phone has their own plan; a reminder names the child when the phone has more than one. On a locked screen only
 * "DUET STEM LMS – reminder" shows. One alarm at a time (the next reminder of all), set again after a restart (Boot,
 * enabled only while reminders are on).
 */
public final class LmsNotify {
    private LmsNotify() {}
    static final String PREFS = "lmsrem", CH = "rem", ACTION = "in.duetpower.stem.lms.REMIND";
    static final int Q_FROM = 21 * 60, Q_TO = 7 * 60;

    static SharedPreferences p(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }
    private static SharedPreferences lms(Context c) { return c.getSharedPreferences("lms", Context.MODE_PRIVATE); }
    static boolean on(Context c) { return p(c).getBoolean("on", false); }
    /** may the app show notifications at all (Android 13+: the permission; every version: not switched off in Settings) */
    static boolean permitted(Context c) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        return NotificationManagerCompat.from(c).areNotificationsEnabled();
    }
    static String stateJson(Context c) {
        SharedPreferences s = p(c);
        return "{\"on\":" + on(c) + ",\"perm\":" + permitted(c) + ",\"ask\":" + (Build.VERSION.SDK_INT >= 33) + ",\"qOn\":" + s.getBoolean("qOn", true)
            + ",\"qFrom\":" + s.getInt("qFrom", Q_FROM) + ",\"qTo\":" + s.getInt("qTo", Q_TO) + "}";
    }
    static void setOn(Context c, boolean on) {
        p(c).edit().putBoolean("on", on).apply();
        // the start-up receiver works only while reminders are on (nothing of the app runs at start-up otherwise)
        try { c.getPackageManager().setComponentEnabledSetting(new ComponentName(c, Boot.class), on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP); }
        catch (Exception ignored) { /* the alarm still works while the phone runs */ }
        schedule(c);
    }
    static void setQuiet(Context c, boolean qOn, int from, int to) {
        SharedPreferences.Editor e = p(c).edit().putBoolean("qOn", qOn);
        if (from >= 0 && from < 1440) e.putInt("qFrom", from);
        if (to >= 0 && to < 1440) e.putInt("qTo", to);
        e.apply(); schedule(c);
    }
    /** a child's plan (LmsCore.planEncode): their due / marked reminders and their week's classes */
    static void setPlan(Context c, String pid, String plan) { p(c).edit().putString("plan." + pid, plan).apply(); schedule(c); }
    static String plan(Context c, String pid) { return p(c).getString("plan." + pid, ""); }
    /** a child removed from the phone (or signed out): their plan and what was shown to them go */
    static void dropProfile(Context c, String pid) {
        SharedPreferences s = p(c); StringBuilder keep = new StringBuilder();
        for (String line : s.getString("fired", "").split("\n")) if (!line.isEmpty() && !line.startsWith(pid + "|")) keep.append(line).append('\n');
        s.edit().remove("plan." + pid).putString("fired", keep.toString()).apply();
        NotificationManagerCompat.from(c).cancelAll();
        schedule(c);
    }
    private static Map<String, String> words(Context c) { return LmsCore.wordsDecode(lms(c).getString("words", "")); }
    private static List<LmsCore.Prof> profs(Context c) { return LmsCore.profsDecode(lms(c).getString("prof.list", "")); }
    /** "pid|id" of the reminders already shown (kept 10 days) */
    private static Set<String> fired(Context c) {
        Set<String> f = new HashSet<>(); long old = System.currentTimeMillis() - 10 * 86_400_000L;
        for (String line : p(c).getString("fired", "").split("\n")) { int t = line.lastIndexOf('\t'); if (t > 0) try { if (Long.parseLong(line.substring(t + 1)) > old) f.add(line.substring(0, t)); } catch (NumberFormatException ignored) { /* left out */ } }
        return f;
    }
    private static void markFired(Context c, List<LmsCore.Rem> rs) {
        if (rs.isEmpty()) return;
        long now = System.currentTimeMillis(), old = now - 10 * 86_400_000L; StringBuilder b = new StringBuilder();
        for (String line : p(c).getString("fired", "").split("\n")) { int t = line.lastIndexOf('\t'); if (t > 0) try { if (Long.parseLong(line.substring(t + 1)) > old) b.append(line).append('\n'); } catch (NumberFormatException ignored) { /* dropped */ } }
        for (LmsCore.Rem r : rs) b.append(r.pid).append('|').append(r.id).append('\t').append(now).append('\n');
        String s = b.toString(); if (s.length() > 60000) { s = s.substring(s.length() - 60000); s = s.substring(s.indexOf('\n') + 1); }
        p(c).edit().putString("fired", s).apply();
    }
    /** every child's reminders worked out for now: the ones to show now (outNow) and the time of the next one (0: none) */
    static long compute(Context c, long now, List<LmsCore.Rem> outNow) {
        SharedPreferences s = p(c); TimeZone tz = TimeZone.getDefault(); List<LmsCore.Rem> all = new ArrayList<>();
        String tpl = words(c).get("nRemClass");
        for (LmsCore.Prof pr : profs(c)) {
            List<LmsCore.Rem> rems = new ArrayList<>(); List<LmsCore.Slot> tt = new ArrayList<>();
            LmsCore.planDecode(pr.id, s.getString("plan." + pr.id, ""), rems, tt);
            all.addAll(rems); all.addAll(LmsCore.classRems(pr.id, tt, now, tz, 2, tpl));
        }
        return LmsCore.due(all, fired(c), now, s.getBoolean("qOn", true), s.getInt("qFrom", Q_FROM), s.getInt("qTo", Q_TO), tz, outNow);
    }
    /** the one alarm: the next reminder of every child on the phone (none while reminders are off) */
    static void schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE); if (am == null) return;
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, new Intent(c, Alarm.class).setAction(ACTION), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        long now = System.currentTimeMillis();
        if (!on(c)) { am.cancel(pi); return; }
        List<LmsCore.Rem> nowList = new ArrayList<>();
        long next = compute(c, now, nowList);
        if (!nowList.isEmpty()) next = now + 2000;                       // one is due already: show it in a moment
        if (next <= 0) { am.cancel(pi); return; }
        // inexact but allowed in Doze: no "exact alarm" permission; a class reminder may come a minute or two late
        try { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi); } catch (Exception e) { am.set(AlarmManager.RTC_WAKEUP, next, pi); }
    }
    /** the alarm rang: show what is due, then set the next one */
    static void fire(Context c) {
        if (!on(c)) { schedule(c); return; }
        List<LmsCore.Rem> now = new ArrayList<>(); compute(c, System.currentTimeMillis(), now);
        if (!now.isEmpty()) {
            boolean can = permitted(c); List<LmsCore.Prof> ps = profs(c); Map<String, String> names = new HashMap<>();
            for (LmsCore.Prof p : ps) names.put(p.id, p.name);
            if (can) for (LmsCore.Rem r : now) post(c, r, ps.size() > 1 ? names.get(r.pid) : null);
            markFired(c, now);                                            // not shown when notifications are off: not kept for later
        }
        schedule(c);
    }
    static void channel(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE); if (nm == null) return;
        String name = words(c).get("nRemCh"); if (name == null || name.isEmpty()) name = c.getString(R.string.lms_rem_channel);
        NotificationChannel ch = new NotificationChannel(CH, name, NotificationManager.IMPORTANCE_DEFAULT);   // the same id again: only its name follows the language
        ch.setShowBadge(true); ch.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        nm.createNotificationChannel(ch);
    }
    private static void post(Context c, LmsCore.Rem r, String who) {
        try {
            channel(c);
            Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse(r.go.isEmpty() ? LmsCore.START : r.go)).setClass(c, LmsActivity.class)
                .putExtra("duet.prof", r.pid).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pi = PendingIntent.getActivity(c, (r.pid + "|" + r.id).hashCode(), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            String pub = words(c).get("nRemPub"); if (pub == null || pub.isEmpty()) pub = c.getString(R.string.lms_rem_public);
            Notification publicOne = new NotificationCompat.Builder(c, CH).setSmallIcon(R.drawable.ic_stat_lms).setContentTitle("DUET STEM LMS").setContentText(pub).build();
            String title = who != null && !who.isEmpty() ? who + " · " + r.title : r.title;
            NotificationCompat.Builder b = new NotificationCompat.Builder(c, CH).setSmallIcon(R.drawable.ic_stat_lms).setContentTitle(title).setContentText(r.text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(r.text)).setAutoCancel(true).setContentIntent(pi)
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE).setPublicVersion(publicOne)
                .setCategory(r.isClass() ? NotificationCompat.CATEGORY_EVENT : NotificationCompat.CATEGORY_REMINDER).setPriority(NotificationCompat.PRIORITY_DEFAULT);
            NotificationManagerCompat.from(c).notify("rem", (r.pid + "|" + r.id).hashCode(), b.build());
        } catch (SecurityException e) { /* the permission was taken back meanwhile */ }
    }

    /** the reminders' alarm (only this app sends it) */
    public static final class Alarm extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) {
            if (!ACTION.equals(i.getAction())) return;
            PendingResult pr = goAsync();
            new Thread(() -> { try { fire(c.getApplicationContext()); } finally { pr.finish(); } }, "duet-remind").start();
        }
    }
    /** after the phone started (or the app was updated): set the next reminder again; enabled only while reminders are on */
    public static final class Boot extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) {
            String a = i.getAction();
            if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) schedule(c.getApplicationContext());
        }
    }
}
