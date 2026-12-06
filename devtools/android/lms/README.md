# DUET STEM LMS – Android app (Build 8)

The live DUET STEM LMS (https://duetpower.in/lms/) as an Android app for phones, tablets, Android TV boxes and
65"/75" classroom panels, that keeps teaching with no internet for the lessons a person downloaded.
Package `in.duetpower.stem.lms`, name **DUET STEM LMS**, Android 8 (API 26) and newer, target API 36.
English, Hindi and Hinglish (the LMS's own languages; the app's few words follow them).

## How it works

| Piece | File | What it does |
|---|---|---|
| Activity | `app/src/lms/java/…/LmsActivity.java` | A web view on `https://duetpower.in/lms/` – the real address, so the LMS sign-in cookie and CSRF token work exactly as on the website. Back button, full-screen video, file chooser (camera app / gallery / files), reports to Downloads, printing, links out, network watch, text size. |
| Local answers | `LmsServer.java` | Before the network: the LMS front end from the copy inside the install (or the newer copy the Updater saved), with `duet-app.js` added as the first script of `index.html`; the 3D / 360° viewer libraries (three.js r128, its loaders, Pannellum 2.5.6 – MIT); downloaded lesson media (with byte ranges for video). Everything else – the LMS API, lessons not downloaded – goes to the network. |
| Downloads | `LmsStore.java` | Lesson videos, photos, 3D models and 360° pictures in the app's private storage, by address. One worker, file by file, streamed to disk, continued with a byte range after a break, Wi-Fi only unless the person says "use mobile data this time". Files shared by lessons are kept once. |
| Rules | `LmsCore.java` | Which addresses the app answers itself, ranges, which DUET app a link belongs to, safe file names. Plain Java, tested on a JVM. |
| Page layer | `lms/web/duet-app.js` | Runs in the LMS page, only in the app (does nothing on the website). Offline answers and the send-later queue for the LMS API, the download buttons and the Downloads panel, the online/offline bar, remote control (D-pad) focus, Android back, saving reports, printing, links out, sign-out wipe. |
| Bridge key | `LmsServer` / `LmsActivity.Bridge` | Android shows the bridge object to every frame of the page, also a YouTube, Sketchfab or PhET frame. Every request to the app carries a random key made at each start and given only to the LMS page (in `index.html`); without it nothing is done. |
| Updates | `Updater.java` (shared) | The LMS front end updates itself from `https://duetpower.in/lms/offline.json` (only changed files, on Wi-Fi), used from the next start. |
| Build | `build_android.py lms <versionCode> <versionName>`, `lms_mirror.py` | The front end comes from the deployed LMS build (`LMS_SRC`), plus files only on the live site (fonts, diagram texts, covers). No lesson media is bundled. |

### Offline

* Text, diagrams and quizzes of every lesson are inside the app (the LMS content files), so they always work offline.
  "Download" on a course or lesson page adds its videos, photos, 3D and 360° pictures, with the size shown first,
  progress, stop, delete, storage used and free, and "✓ Offline" on each ready lesson.
* Offline, the LMS still knows who is signed in, their progress, the lesson changes a teacher made, doubts and the
  last reports (copies kept per person). Lesson progress, quiz scores, time on the LMS, video watch time, the class a
  student picks, a teacher's attendance register and "teacher's marks seen" are saved on the device and sent when the
  internet is back: in order, progress merged with the server's (never overwritten), each request with a random id
  (`X-Duet-Op`) that the server does at most once (`api/lib/ops.php`), so a retry after a lost answer never counts twice.
  Time used offline counts for the day it was used (`act.ping` with `off` + `day`, up to 30 days back, at most 1 hour a
  request and 10 hours a day).
* Things that need the internet say so: signing in, the AI tutor, asking a doubt, handing in work, YouTube / Sketchfab /
  PhET parts (a note replaces them offline), lessons not downloaded.

### Shared school login and signing out (privacy choice)

The shared school login ("who are you?" → name + student/teacher) works as on the website. **Signing out removes that
person's data from the device**: the copies of their LMS data, their unsent work (sent first when online; if it cannot
be sent the person is asked "Stay signed in" / "Sign out and delete"), their lesson code (`duetlms.play.*`) and AI chat.
Offline, sign-out happens on the device at once and on the server as soon as the app is online. Downloaded lesson
media is not personal and stays for the next person. If someone's session simply ends without signing out, their
unsent work waits up to 14 days for them on that device, then goes.

## Data safety (for the Play Console form – nothing uploaded)

* **Collected and sent to DUET STEM's own server only** (duetpower.in, HTTPS): what the LMS website already collects –
  name, username/password at sign-in, school and class, lesson progress and quiz scores, time on the LMS and video watch
  time, doubts and AI-tutor questions, handed-in photos/files. Purpose: app functionality (the school's learning
  records). Not sold; no advertising. The app itself sends nothing to anyone else. Note for the form: when the LMS
  admin switches the AI tutor on, the DUET server passes a student's AI-tutor question to the AI service chosen in
  Settings (Google Gemini, Groq or Anthropic) – declare that as "shared" for the AI tutor.
* **Not collected:** location, contacts, device id or advertising id, phone number, microphone, camera stream, other apps.
  The app has **no analytics, crash-reporting or ads SDK** (dependencies: AndroidX core, activity, webkit only).
* **Permissions:** `INTERNET`, `ACCESS_NETWORK_STATE`. No camera, storage, location or notification permission: a hand-in
  photo is taken by the phone's camera app into this app's own folder (FileProvider), files come from the system picker,
  reports are written to Downloads through the system (Android 10+) or a "save as" screen (Android 8–9).
* **On the device:** the LMS front end, downloaded lesson media, and per person: copies of their LMS data and their unsent
  work. All in the app's private storage; excluded from cloud backup and device transfer (`allowBackup=false`,
  `lms_data_rules.xml`, `lms_backup.xml`). Deleted at sign-out (see above) or when the app is uninstalled.
* **Encryption in transit:** yes (HTTPS only, no clear text). **Deletion:** the school asks DUET STEM (the LMS admin deletes
  the account and its progress); on the device, sign out or "Delete all downloads".
* **Children:** the app is for school students; there are no ads, no third-party trackers and no public sharing.
  Web debugging is off in release builds.

## Server files (upload through Hestia; not done by the build)

* `lms-build/api/lib/ops.php` (new) → `public_html/lms/api/lib/ops.php`
* `lms-build/api/index.php` → `public_html/lms/api/index.php` (one `require` and one wrapped call)
* `lms-build/api/school.php` → `public_html/lms/api/school.php` (`require`, wrapped call, offline `act.ping`)
  – all three from the private `duet-lms-source` repo, branch `lms-app`. Backward compatible: requests without the new
  header work exactly as before; older apps and the website are unchanged.
* `offline.json` (made by `build_android.py lms`, in `<DUET_OUT>/lms/server/`) → `public_html/lms/offline.json`.
  After every later LMS front-end deploy, make a new one: `python3 devtools/android/lms_mirror.py <LMS build dir> /tmp/lmsapp`
  and upload `/tmp/lmsapp/offline.json` with the build, so installed apps update their copy.

## Tests (run on the owner's computer)

`lms/test/vm-run.sh` (setup, `php`, `e2e a…e`, `jvm`):
* `php-check.cjs` – the server side: request ids done once (also 6 copies at once), offline minutes for the right day, caps, refusals.
* `app-e2e.cjs` + `emu.cjs` – Chromium against a local LMS copy, with the app's native side emulated by the same rules:
  sign in, download a course, restart offline, lessons/photos/video from the device, quiz, time counted, back online with
  a lost answer – everything on the server exactly once; shared login and sign-out wipe; D-pad, back, reports, print,
  links, Wi-Fi only, text size, delete; phone and 1920×1080 panel.
* `jvm/LmsTest.java` – LmsCore and LmsStore on a JVM against a local web server.

A real phone / panel check is still needed (WebView, camera app, Downloads, printing, remote control on a panel).
