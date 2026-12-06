# DUET STEM LMS – Android app (Build 8)

The live DUET STEM LMS (https://duetpower.in/lms/) as an Android app for phones, tablets, Android TV boxes and
65"/75" classroom panels, that keeps teaching with no internet for the lessons a person downloaded.
Package `in.duetpower.stem.lms`, name **DUET STEM LMS**, Android 8 (API 26) and newer, target API 36.
English, Hindi and Hinglish (the LMS's own languages; the app's few words follow them).

## How it works

| Piece | File | What it does |
|---|---|---|
| Activity | `app/src/lms/java/…/LmsActivity.java` | A web view on `https://duetpower.in/lms/` – the real address, so the LMS sign-in cookie and CSRF token work exactly as on the website. Back button, full-screen video, file chooser (camera app / gallery / files), files to Downloads (an LMS file is fetched and streamed by the app itself with the page's sign-in; Android 8–9: a queue of "save as" pickers kept across screen changes), lesson PDFs / photos opened in the phone's viewer (from the device when downloaded), printing, links out, network watch, text size. A screen made again (rotation, text size, language, a crashed page process) keeps the one store of the app. |
| Local answers | `LmsServer.java` | Before the network: the LMS front end from the copy inside the install (or the newer copy the Updater saved), with `duet-app.js` added as the first script of `index.html`; the 3D / 360° viewer libraries the front end loads from CDNs (three.js, its loaders, Pannellum – MIT; the build reads the exact addresses from the front end into `shell/lib/libs.tsv`; a newer one a web update loads is kept by the store the first time it is loaded online); downloaded lesson media (with byte ranges for video); `/lms` without the slash goes to `/lms/`. Everything else – the LMS API, lessons not downloaded – goes to the network. |
| Downloads | `LmsStore.java` | Lesson videos, photos, 3D models and 360° pictures in the app's private storage, by address. One store and one worker per app process, file by file, streamed to disk; a broken file goes on with a byte range only when the server proves it is the same version (`If-Range` with the ETag / Last-Modified kept beside the `.part`), else from the start; 50 MB always left free (checked before every file and while writing: a full device stops every waiting lesson with "space", no retries); Wi-Fi only unless the person says "use mobile data this time". Files shared by lessons are kept once. Sizes are asked in one small pool (4 threads); a newer course page stops the older page's checks. |
| Rules | `LmsCore.java` | Which addresses the app answers itself, what a navigation does (stay, open a lesson file in a viewer, leave through the page's adult check, block), ranges, which DUET app a link belongs to, file types and names, the Android 8–9 save queue. Plain Java, tested on a JVM. |
| Page layer | `lms/web/duet-app.js` | Runs in the LMS page, only in the app (does nothing on the website). Offline answers and the send-later queue for the LMS API, the download buttons and the Downloads panel, the online/offline bar, remote control (D-pad) focus, Android back, saving reports, printing, links out, sign-out wipe. |
| Bridge key | `LmsServer` / `LmsActivity.Bridge` | Android shows the bridge object to every frame of the page, also a YouTube, Sketchfab or PhET frame. Every request to the app (also `info`) carries a random key made at each start and given only to the LMS page (in `index.html`); without it nothing is done and nothing is told. |
| Frames of other sites | `LmsCore.nav` | A YouTube / Sketchfab / PhET frame keeps its own loads and redirects inside the frame; only a tap in it that goes to another site, or a jump of the whole page to another site, is a way out – and the app hands it to the page, which asks first (below). |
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
  A saved write that went out once is marked "tried" and never changed under its id again: new time or watch seconds
  go into a new item, a new progress / class / register / "seen" gets a new id. The app's own requests (sending, who
  is signed in, signing out) give up after 15 s, so a dead connection never locks "Sync now".
* Time used offline counts for the day it was used (`act.ping` with `off` + `day` + a request id, from the app only –
  its User-Agent has `DuetStemLmsApp/`): at most 30 minutes from one request, at most 4 hours a day (today never more
  than the time since midnight), up to 14 days back. The server keeps it apart (`act.o`, a subset of `act.d`), and the
  class report gives `offMins` (sent later by the app, self-reported) beside `liveMins` (seen live by the server).
  This cannot be made unforgeable without device attestation; it is kept small and labelled instead.
* Things that need the internet say so: signing in, the AI tutor, asking a doubt, handing in work, YouTube / Sketchfab /
  PhET parts (a note replaces them offline), lessons not downloaded.

### Shared school login and signing out (privacy choice)

The shared school login ("who are you?" → name + student/teacher) works as on the website. **Signing out removes that
person's data from the device**: the copies of their LMS data, their unsent work (sent first when online; if it cannot
be sent the person is asked "Stay signed in" / "Sign out and delete"), their lesson code (`duetlms.play.*`), AI chat,
their "hand in" photos from the camera and files kept for viewing (`cache/camera`, `cache/view`). The device says
"signed out" at once (back to "who are you?" on a shared login), even if the network drops before the page asks
again, so the next child never finds the last person signed in. Offline, sign-out happens on the device at once and on
the server as soon as the app is online (the new session token is taken at once, so the next person signs in at once). Downloaded lesson
media is not personal and stays for the next person. If someone's session simply ends without signing out, their
unsent work waits up to 14 days for them on that device, then goes.

## Data safety (for the Play Console form – nothing uploaded)

* **Collected and sent to DUET STEM's own server only** (duetpower.in, HTTPS): what the LMS website already collects –
  name, username/password at sign-in, school and class, lesson progress and quiz scores, time on the LMS and video watch
  time, doubts and AI-tutor questions, handed-in work. Purpose: app functionality (the school's learning records).
  In the form declare these data types: **Personal info** (name; user IDs), **App activity** (app interactions: progress,
  quiz scores, time, watch time; other user-generated content: doubts, AI-tutor questions), **Photos and videos**
  (photos a student hands in for "Submit your build", taken with the camera app or picked from the gallery) and
  **Files and docs** (files handed in: PDF, code, Scratch, ZIP) – all "collected", "required for app functionality",
  not shared (except the AI-tutor note below), not optional for those features, deletable on request. Not sold; no advertising. The app itself sends nothing to anyone else. Note for the form: when the LMS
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
* **Children (Families policy):** the app is for school students; there are no ads, no third-party trackers and no
  public sharing. A **Privacy Policy** link is on the sign-in and "who are you?" screens and in the Downloads panel; it
  points to `https://duetpower.in/lms/privacy.html` (source: private `duet-lms-source`, `lms-build/privacy.html`; the same
  address goes into the Play Console). Leaving the app for any site that is not DUET's (a link in a lesson,
  a tap inside a YouTube / Sketchfab / PhET player) shows an **adult check** first (a times-table sum a teacher or
  parent answers; three wrong answers close it) for students and the shared login; admins and teacher accounts made by
  the admin go straight. Web debugging is off in release builds.

## Server files (upload through Hestia; not done by the build)

* `lms-build/api/lib/ops.php` (new) → `public_html/lms/api/lib/ops.php` (request ids only for the six writes the app queues)
* `lms-build/api/index.php` → `public_html/lms/api/index.php` (one `require` and one wrapped call)
* `lms-build/api/school.php` → `public_html/lms/api/school.php` (`require`, wrapped call, offline `act.ping` with its
  caps and `act.o`, `offMins` / `liveMins` / `offAct` in `report.get`)
  – all three from the private `duet-lms-source` repo, branch `lms-app`. Backward compatible: requests without the new
  header work exactly as before; older apps and the website are unchanged.
* `lms-build/privacy.html` → `public_html/lms/privacy.html` (the LMS privacy policy, English + Hindi summary).
* `offline.json` (made by `build_android.py lms`, in `<DUET_OUT>/lms/server/`) → `public_html/lms/offline.json`.
  After every later LMS front-end deploy, make a new one: `python3 devtools/android/lms_mirror.py <LMS build dir> /tmp/lmsapp`
  and upload `/tmp/lmsapp/offline.json` with the build, so installed apps update their copy.

## Tests (run on the owner's computer)

`lms/test/vm-run.sh` (setup, `php`, `e2e a…h`, `jvm`):
* `php-check.cjs` – the server side: request ids done once (also 6 copies at once), reads never answered "dup",
  offline minutes for the right day (app only, caps, window, kept apart, in the class report), refusals.
* `app-e2e.cjs` + `emu.cjs` – Chromium against a local LMS copy, with the app's native side emulated by the same rules:
  sign in, download a course, restart offline, lessons/photos/video from the device, quiz, time counted, back online with
  a lost answer – everything on the server exactly once; shared login and sign-out wipe; D-pad, back, reports, print,
  links, Wi-Fi only, text size, delete; phone and 1920×1080 panel. Parts f–h (Google AI Studio review 1): lost answers
  then new offline work (nothing lost, exactly once), a request that never answers, shared-login sign-out with the
  network dropping, offline sign-out then the next person, privacy link, adult check, lesson PDFs, every download link,
  big page files, remote OK on `div` options, video seeking, "Download all" skipping ready lessons, a full device.
  The test browser has a proxy that goes nowhere: everything is answered by the emulator and the local LMS, never by
  the real duetpower.in.
* `jvm/LmsTest.java` – LmsCore and LmsStore on a JVM against a local web server (also: navigation rules, viewer
  libraries, the bridge key, file names/types, the save queue, the sign-out wipe, a changed file while resuming, a full
  device, a failed shared file, the size-check pool, one store per process).

A real phone / panel check is still needed (WebView, camera app and hand-in upload, Downloads on Android 8–9 and 10+,
printing, the remote control on a panel, video `play()` after a tap that first loads something –
`setMediaPlaybackRequiresUserGesture(true)` – and the Privacy Policy page once it exists).

## Review record

Google AI Studio (Gemini 4 Hydrogen, thinking high), 4 rounds:
1. 18 findings (2 critical, 8 high, 6 medium, 2 low) – all fixed (059159d3 / lms-app 69332c8).
2. 17 confirmed fixed, 1 partly; 3 new (a tap inside a lesson's player could browse YouTube without the adult check;
   offline minutes pruned at 15 days; an Android 8–9 save answer after the screen was made again) – fixed (25c6816c / ea8ecf0).
3. All fixed, no new code bugs; notes on the privacy page (Tinkercad, content hosts, DPDP consent and grievances) – done.
4. Privacy page: nothing untrue, nothing blocking missing – **safe to publish** (after the owner's real-device checks
   for the Play release).

Owner's computer, final code: JVM 51/51, php-check 17/17, app-e2e 74/74.

