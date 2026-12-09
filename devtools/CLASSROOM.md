# Classroom: the teacher's class page for all six apps

One teacher, a class of students in headsets (or on screens), any of the six DUET apps: Science Lab 360 (also its
Physics, Chemistry and Biology entry points), Maths Lab 360, Human Body 360, Space Lab, Drone Simulator and
Robotics Lab 360. Build 7 (Dec 2026) brought Space Lab, Drone Simulator and Robotics Lab 360 in, added the relay for
networks that block WebRTC, Hinglish and large text on the teacher's page, and "the same activity on every headset".

## How a class runs
1. The teacher opens `class/` (https://ashutoshduet.github.io/duet-lms-media/class/) on a laptop, the board's computer or
   a headset's browser (large text comes on by itself there; **A+** switches it), names the class and gets a 4-digit code.
2. Each student opens an app → **👥 Class** → types the code and the roll number. No name: the teacher types names on the
   Attendance tab, and they stay in the teacher's browser. A roll number is 1–8 letters, digits or "-", with a digit and
   at most 2 letters ("12", "8B-12"), so a name typed there is refused. Where the button is:
   - Science / Maths: top bar; headset: top right of the step panel. Human Body: top bar; headset: beside "Walk around".
   - Space Lab: top bar; headset: the left-hand menu (**👥 Class** row) and the lobby's sound row; the class page then
     stands in front of the student. Drone Simulator: top bar; headset: the grip menu, beside ▶ Fly. Robotics Lab 360:
     top bar; headset: the **👥 Class** tab of the panel beside the bench.
   - In a headset the code and roll number are typed on a keypad (digits).
3. The teacher's page shows every student live: app, activity / lesson / VR place / mission and its step, VR or screen,
   battery, a raised hand (with a beep), quiz progress, the link (direct or relay) and a small picture of what they see
   (every 5 s; **Watch** gives a bigger one every 1.5 s; direct link only).
4. The teacher can: **Send to activity** (pick an app, then any of its activities: everyone in that app goes there; students
   in another app get "Your teacher has opened Drone Simulator … open the Drone Simulator app" — on a screen with a link to
   it, in a headset with "press the Meta button, open it from your Library and join with the same code". The choice stays
   as the **class activity**: a student who joins that app later is sent there too, unless already there),
   **Eyes on me** (every screen and headset goes dark with "Eyes on your teacher" and an optional line), **Start quiz**
   (Science, Maths, Human Body), **Message** (10 ready messages, shown in each student's own language, or typed text on the
   direct link), **Language** (switches every app: English, Hindi, Hinglish …), **Live screens**, **Lock joining**,
   **End class**. Cross-app launching on a Quest from a web page is not possible, so the other app is never opened by force.
5. Results: every quiz, finished activity, Robotics lesson (with its stars, score and time), Drone mission (inspection,
   rescue, training lesson, a best race lap) and Space game (planet puzzle, build a rocket) is kept on the student's
   device and sent to the teacher's page, again and again until the page confirms it. The Results tab: a student ×
   activity table with averages, the questions most often missed, each answer, CSV export, a printable report. The
   Attendance tab: who joined, when, for how long, on which app and device, direct or relay; the teacher types names here.
6. A student's app joins the class again by itself when it is reopened within 3 hours.

## Quest Class 2.0 (Build 23, Dec 2026)
- **Period Plans** (⏱, `class/plans.js`): a run of steps for one period – open an activity in any app, a quiz (Science, Maths,
  Human Body) or a talk ("Eyes on me" with a ready message) – each with its minutes (1–90). Running, the class moves on by
  itself; ⏸ pause, ⏭ skip, +1 min, ■ stop; a minute before a step ends the students on the direct link see "next activity in
  1 min". Students in another app get the usual "open the X app". Plans stay in the teacher's browser (`duet.teacher.v1`
  → `plans`); a running plan is kept with its class and waits, paused, when the page is opened again. Shared without any
  server: a code `DP1z-…` (the plan packed with deflate and written in base64url), a link `class/#plan=<code>` (the part after
  `#` never reaches a server; the page asks before keeping it) or a small `.json` file (`"format": "duet-period-plan"`).
  Every imported plan is checked field by field (known apps, ids like the catalogue's, quiz only in a quiz app, 1–90 min,
  ≤ 40 steps, ready message 0–9 or none). Three samples of our own.
- **On track**: who is not in the class activity (Send to activity, or the plan's step): in another app, elsewhere in the
  app, no touch for 2 min, the app in the background or the headset's own menu over it / off the face, no signal for 25 s
  (headset off or asleep), or left. ↩ Bring back (one, or everyone): the activity opened again, "open the X app", or – in
  the right place but idle or away – a call to come back (with two soft notes). "No touch" and "away" come only over the
  direct link (the relay drops them); through the relay bring back still opens the activity.
- **The classroom board** (📺): one roll number's live picture full screen on the panel (the roll number, the app and the
  activity; never a name), every 0.7 s instead of 1.5 s, up to 640×360 (WebP first, then JPEG, then 480×270) and always
  under 16 000 characters; a slow device spaces its pictures out (12× what one costs it, 20× in VR). ◀ ▶ and "change every
  20 s". Direct link only; an app older than Build 23 keeps its own 1.2 s / 480×270 picture.
- **Devices** tab: per device a random id the app makes for itself (`duet.class.dev`, 10 letters/digits; never a name or a
  serial number), the kind (Meta Quest 3, phone …), the app and whether its saved version is the newest on the website
  (the SW tells the page its version: `v` in its status message; the newest comes from the first bytes of each app's
  offline.json / space/sw.js), "older app: needs an update" (class version 2), battery, the link (direct with the delay the
  page measures with a ping every 15 s, plus the browser's own `navigator.connection` estimate where there is one – no
  browser gives a web page the Wi-Fi signal; relay), VR, minutes in this class. **Lab use report** (print) and **usage CSV**
  (formula-safe): per student and day – minutes, minutes in VR, minutes per app, activities finished.
- **Lead the way** (🧭): inside the class activity the teacher shows everyone a step (Science, Maths: fast-forwarded, with an
  orange arrow over the item the step uses; Robotics: the lesson step, whose parts glow on the bench; Human Body: a
  journey's or organ lab's step), a part (Human Body: the parts of a system come from `catalog.json`) or a place (Space Lab).
  The apps show "your teacher is leading" until "End leading". Drone Simulator: not available. Direct link only; relay
  students are only sent the activity.
- New messages (all direct link only; an older app or class page ignores them; relay.php is unchanged): app → page `info`
  {dev, kind, ver, saved, net}, `pong` {n}, status fields `idle` (s, steps of 30), `away` (1 hidden, 2 headset menu / off the
  face), `lead`; page → app `ping` {n}, `watch` with `big: 2`, cmds `soon` {s}, `nudge`, `follow` {app, id, step?, pt?},
  `unfollow`. `CLASS_VER` is 3 (it goes through the relay in `hello`, so the Devices tab knows an older app there too).
- Tests: `devtools/test/qc2-run.sh <part>` (`questclass2.mjs`; a PeerJS server on the computer, `peerlocal.mjs`; a light
  student page `devtools/test/qc2/student.html`; the class files of Build 22 under OLD for old/new together):
  t-track t-board t-dev t-plan t-run p2p-a p2p-b p2p-c lead relay compat-a compat-b xr shot-<app>[-hi|-hg] follow-<app>.
  `devtools/test/offlinecheck.mjs <repo>` checks every offline list. Build 7's `questclass-run.sh` uses the local PeerJS
  server when QC2_TOOLS is set. On the owner's computer (9 Dec 2026): Build 23 231 checks, Build 7's pieces again 385, all
  passed; no test reached the internet (a PeerJS server on the computer, every other request aborted).

## How it works
- `science/js/classnet.js` (all six apps, no imports): the link. WebRTC data channels through PeerJS (MIT,
  `lib/peerjs.min.js`, loaded only when a class is joined). The free public PeerJS server (0.peerjs.com) only introduces
  the teacher's page and the apps; the data goes directly between them, so in a school it stays on the school's Wi-Fi.
  The class's peer id is `duetstem-class-v1-<code>`. Status on a timer, results until confirmed, rejoin within 3 hours.
  PeerJS 1.5 drops a JSON message of 16 300 bytes or more, so the live pictures are kept under 16 000 characters.
- The relay (when the direct link does not open in 9 s, or the PeerJS server cannot be reached): `relayUp()` and
  `relayDown()` cut every message down to fixed words, activity ids and numbers; then it goes through
  `https://duetpower.in/classrelay/relay.php` (short HTTP requests: a student every 2.5 s, 1.2 s just after a command;
  the teacher's page every 1.5 s, 4 s while nobody uses the relay). Through the relay: no names, no typed messages (the
  10 ready messages go as a number), no pictures, no tutor questions, no quiz question texts (only scores). The apps ask
  `relay.php?ping=1` first; before the relay is uploaded the answer is no (one CORS line in the console) and everything
  stays direct. Robotics Lab 360 in a headset never uses the relay (its headset rule: no live class through a server).
- `science/js/classroom.js` + `classui.js` (Science, Maths, Human Body): quizzes, the picture of the view, the tutor, the
  class pages. `science/js/classlite.js` (Space, Drone, Robotics): the class pages on the screen and on the app's own
  headset panel (`drawVR` / `vrPress`), "eyes on your teacher" and messages in front of the eyes (with the app's THREE),
  the picture of the view, results (`done()`). Each app adapts it in a few lines: `space/index.html` (LIVE CLASS),
  `drone/index.html` (classStatus / classOpen), `robotics/js/classlive.js`.
- Copies: science/js is the master; the pre-commit hook copies classroom / classnet / classui / tutor … to `body/`, and
  classnet / classlite / peerjs to `space/`, `drone/`, `robotics/` (js/ and lib/). Edit the science copies only.
- `class/catalog.json` (written by `devtools/class/catalog.mjs` in the pre-commit hook) lists what the teacher's page can
  send students to: Science and Maths activities, Human Body journeys / labs / systems / splits, the Space Lab hub's
  places (`SOLAR` / `ROCKET` in space/index.html), the Drone maps × missions (`map:mission`), every Robotics lesson (with
  its class course from `curriculum.js`; the project bank only by search).
- The teacher's page keeps everything in its browser (localStorage `duet.teacher.v1`): classes, names, attendance,
  results, a random key per class for the relay. Nothing of it goes to any server of ours.

## The relay (`devtools/classrelay/`)
- `relay.php` (PHP 7.4+, no database): one JSON file per class, under a file lock. It stores the class code, a hash of
  the teacher page's key, roll numbers with their app and a random device id, and messages checked field by field
  (the same rules as classnet.js). Limits: 16 KB a request, 20 messages a request (the teacher's page: 100), 80 active
  students a class, 1 000 messages waiting, 3 000 classes, requests a minute per student (60), per teacher page (150)
  and per address (1 800: a whole school can share one address); the per-student and per-teacher counters are made only
  for a class that exists. A message for everyone (`"*"`) or for one app (`"@drone"`) is stored once.
  Forgets: a message after 10 min, a class 30 min after the teacher's page stops asking and 4 h after it was opened;
  **End class** deletes it at once (also when the page is closed during the 6 s wait: a keepalive request). A student
  who stops asking for 2 min is shown as away and no longer counts towards the 80, but keeps the place: back on Wi-Fi
  (even after a long drop, even when joining is locked) the app goes on. Another key may use a code only after its
  class has expired (30 min idle); a brand-new class whose code is taken moves to a new code by itself.
- The sweep (1 request in 25) takes each class file under the same lock as a request (skipped when busy) and deletes a
  file it cannot read only when nobody has written it for 30 minutes.
- No IP log: an address is only counted for a minute, as an HMAC with a key that changes every day; the counter file is
  deleted after 2 minutes. The script writes no log. (The web server's own access log on Hestia is not under the
  script's control: see "Upload" below.)
- CORS: only `https://ashutoshduet.github.io` and `https://duetpower.in`. A POST without one of them is refused.
- Upload (by a person, not done yet): `relay.php` and `.htaccess` to `duetpower.in/classrelay/`. It keeps its data in
  `../../private/classrelay` (outside the web folder; Hestia has `private/` next to `public_html/`). If that folder
  cannot be made or written, the relay answers 503 and stays off (nothing is ever kept in the web folder, so nginx
  needs no rule for it). Then `https://duetpower.in/classrelay/relay.php?ping=1`
  must answer `{"ok":1,"relay":1,"v":1}`; the apps and the class page use it from then on, with no new app version.
  Optional: switch off the access log for `/classrelay/` in the Hestia web template (nginx `access_log off;` in a
  `location /classrelay/` block), so no address is kept anywhere.

## The tutor (🤖 Ask)
- Students type a question, speak it (where the browser can listen) or tap one of the suggested questions for what
  they are doing; the answer can be read aloud. In the headset: the suggested questions on the panel.
- Offline (always): `tutor.js` (shared; BM25 search in English, Hindi and Hinglish; a question in Hindi script is
  answered in Hindi, whatever the app's language) over `tutordocs.js` (Science/Maths: every viva question and answer,
  what is seen at each step and why, conclusions, safety; Human Body: every part's job and working, every journey and
  organ-lab step). The activity open now counts higher. "Open it" jumps to the activity an answer came from.
- Online (when switched on): `devtools/tutor/worker.js` is a Cloudflare Worker that answers with Claude, grounded in the
  passages the offline search found. To switch it on: deploy the Worker with the secret `ANTHROPIC_API_KEY`, then add
  `tutor.json` at the site root: `{ "url": "https://<worker>.workers.dev" }`. Without it, everything stays offline.
- In a class, every question goes to the teacher's page too (Results tab: "Questions students asked the tutor";
  the ones the app could not answer are marked, to answer in class). Direct link only.

## Tests
On the owner's computer (Playwright 1.63 + headless Chromium, PHP 8.3 through WebAssembly in `$HOME/b5env`):
`devtools/test/questclass-run.sh <part> [port]` runs one piece (under 3 minutes) with its own PHP server and a temporary
site of links to this repo (`relay`, then `teacher p2p p2pb relayui relayc relayb relayd panels panels2 sci sci2 xr`;
screenshots in `/tmp/duet-questclass/shots`; `xr` needs `devtools/node_modules/iwer`, from `./devtools/setup.sh`).
- `node devtools/test/relaytest.mjs <docroot> <port>` with `node phpserve.mjs <docroot> <port>`: the relay through a real
  PHP server (CORS, input checks, names / typed text / pictures dropped, nothing with a name or an address stored,
  replaced device, lock, full class, rate limits, every time limit, End class, the sweep; review 1: the sweep never
  deletes a class being written, back after more than 2 minutes and in a locked class, only active students count
  towards 80, one message for 80 students ("*") and per app ("@drone"), 100 commands a request, no takeover before a
  class expires, no counter files for made-up classes, 503 when the data folder is in the web folder or missing). 90 checks.
- `PART=<part> BASE=http://127.0.0.1:<port> node devtools/test/questclass.mjs <shots>` with the site and `classrelay/relay.php`
  (and a `relay-test-config.php` allowing that origin) served by the same PHP server. Parts (each under 3 minutes):
  `teacher` (the page alone, six apps, Hindi / Hinglish / large text / a phone), `p2p` and `p2pb` (a teacher with
  Drone, Robotics and Space students over the real public PeerJS server), `relay`, `relayc`, `relayb` (the same through
  the relay), `panels` / `panels2` (the class pages on the headset panels), `xr` (WebXR on an emulated Quest 3, IWER:
  menu / tab / panel, "eyes on your teacher" in front of the eyes, the teacher's "open" in VR), `sci` (Science through
  the relay, a quiz), `sci2` (Science and Human Body over the direct link: quiz with answers, watch), `relayd` (light
  students, classnet.js alone in a page: one relay message for all / per app, joining a paused class, back after
  3 minutes away in a locked class, the relay switched off for one, auto-rejoin giving up, a code clash, the "key"
  error, End class when the page is closed at once). Review 1 also added: XSS payloads (pictures, status, results) on
  the teacher's page directly and over a real link, raised hands first, app filter, remove, delete old classes, labels,
  the catalogue loaded again, the drone / space paused against headset input, Robotics with an emulated Quest = no relay.
- The older `devtools/test/classtest.mjs` (puppeteer, Science / Maths / Human Body over PeerJS) still applies.

## Review (6 Dec 2026)
Google AI Studio (Gemini 4 Hydrogen, Thinking High), three rounds before going live: review 1 found 13 items (teacher-page
input checks, relay sweep locking and rejoin, big-class relay queues, the Robotics headset rule in desktop view / VR, paused
joins, code clashes, accessibility) – all fixed with tests; review 2 confirmed all 13 and gave 3 minor items, fixed as
suggested; review 3: "safe to publish". Final code: every test piece above re-run on the owner's computer, 384 checks, 0 failed.

## Live (6 Dec 2026)
GitHub Pages (main) live; the relay uploaded to duetpower.in/classrelay/ (relay.php + .htaccess; its data goes to
private/classrelay, outside public_html, made by the relay itself). Checked on the owner's computer against the live sites:
`devtools/test/relay-live.sh` (26/26: ping, other sites refused, CORS for GitHub Pages and duetpower.in, code takeover
refused, names / markup / typed text dropped, stars clamped, replaced device, too-big request, wrong key, End class deletes
the class, class files / test config / data never served) and `devtools/test/relay-live-web.mjs` (14/14: the teacher's page
and Science Lab on GitHub Pages with the PeerJS server blocked, as on a school network without WebRTC – join, activity,
eyes on me, quiz score with ack, End class, relay class deleted; no page errors).
