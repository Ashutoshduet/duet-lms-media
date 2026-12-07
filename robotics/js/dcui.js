// DUET STEM Challenge (Build 9) in Robotics Lab 360: a task's card on the bench, "Check my work" (the checker of
// dccheck.js, on this device), and in a round of the challenge the submission to the DUET STEM LMS on duetpower.in.
//   ?dc=practice              the practice tasks (open to everyone, offline too: they are in the lab's offline copy)
//   ?dc=<task>                one practice task
//   ?dc=<task>&dr=<round>     a task of a round (duetpower.in only: the LMS sign-in is the same website's)
//   ?dcview=<submission>      a submission opened again on the bench (the student, their teacher, the organiser)
// A round's task starts on the server (its clock); a submission that cannot be sent (no internet) is kept on this
// device in the challenge's queue (localStorage "duet.dc.q", shared with DUETBlox and the challenge page on the same
// website) and sent when the internet is back: the server counts it only if the task was started before the round
// closed, gives it no time bonus, and shows the organiser when it came. Loaded only in challenge mode (main.js).
// Shared devices (a lab computer, a classroom panel): every queued submission, every draft of a round's task and the
// start of a task are kept under the LMS account that made them ("duet.dc.who" = the account last seen signed in on
// this browser); only that account's own items are ever sent, and the server refuses an item of another account.
// Checks run in a Web Worker with a time limit (dcrun.js), so a sketch that keeps the simulator busy cannot freeze the page.
import { LAB_TASKS, labTaskById } from './dctasks.js';
import { snapshot, loadInto, boardOf } from './dccheck.js';
import { checkSoon } from './dcrun.js';

const Q = new URLSearchParams(location.search);
const t3 = (en, hi, hg) => ({ en, hi, hg });
// Server answers of challenge.php in English, हिन्दी and Hinglish (Build 12): the server sends its error code (the same
// codes as always: older copies of this lab act on them) and, when that code covers more than one message, a key naming
// the exact one. Shown: the key's words, else the code's (written to fit every message of that code), else the server's
// own text – also when the words need a number the server did not send. Same rows as the LMS challenge page.
const E = {
  admins_only: t3("Admins only", "यह सिर्फ़ एडमिन के लिए है", "Yeh sirf admin ke liye hai"),
  bad_op: t3("Bad request id", "अनुरोध की पहचान ग़लत है", "Request ki ID galat hai"),
  band: t3("Check the band", "बैंड जाँचें", "Band check karo"),
  band_empty: t3("This round has no tasks for that band", "इस राउंड में उस बैंड के लिए कोई काम नहीं है", "Is round mein us band ke liye koi task nahi hai"),
  band_pick: t3("Which band? Nova (Class 3-5), Orbit (6-8) or Zenith (9-12)", "कौन-सा बैंड? नोवा (कक्षा 3-5), ऑर्बिट (6-8) या ज़ेनिथ (9-12)", "Kaun sa band? Nova (Class 3-5), Orbit (6-8) ya Zenith (9-12)"),
  certs: t3("The certificates of this round have been made", "इस राउंड के सर्टिफ़िकेट बन चुके हैं", "Is round ke certificates ban chuke hain"),
  certs_after: t3("Certificates are made after the round closes", "सर्टिफ़िकेट राउंड बंद होने के बाद बनते हैं", "Certificates round band hone ke baad bante hain"),
  certs_late: t3("The certificates of this round have been made: late work can no longer be decided", "इस राउंड के सर्टिफ़िकेट बन चुके हैं: अब देर से आए काम पर फ़ैसला नहीं हो सकता", "Is round ke certificates ban chuke hain: ab der se aaye kaam par faisla nahi ho sakta"),
  certs_sent: t3("The certificates of this round have been made: work sent now cannot count", "इस राउंड के सर्टिफ़िकेट बन चुके हैं: अब भेजा गया काम नहीं गिना जाएगा", "Is round ke certificates ban chuke hain: ab bheja gaya kaam nahi gina jayega"),
  circuit_bad: t3("Bad circuit", "सर्किट ठीक नहीं है", "Circuit theek nahi hai"),
  closed: t3("This round has closed", "यह राउंड बंद हो चुका है", "Yeh round band ho chuka hai"),
  code_long: t3("The code is too long", "कोड बहुत लंबा है", "Code bahut lamba hai"),
  csrf: t3("Session expired – please reload the page", "सत्र ख़त्म हो गया – कृपया पेज दोबारा खोलें", "Session khatam ho gaya – page reload karo"),
  data: t3("This work cannot be sent as it is – check it and try again", "यह काम ऐसे नहीं भेजा जा सकता – जाँचकर फिर कोशिश करें", "Yeh kaam aise nahi bheja ja sakta – check karke phir try karo"),
  data_big: t3("This submission is too big", "भेजा गया काम बहुत बड़ा है", "Bheja gaya kaam bahut bada hai"),
  data_empty: t3("Nothing to submit", "भेजने को कुछ नहीं है", "Bhejne ko kuch nahi hai"),
  dates: t3("Check the opening and closing times", "खुलने और बंद होने का समय जाँचें", "Khulne aur band hone ka time check karo"),
  db: t3("Database error", "डेटाबेस में गड़बड़ी", "Database mein gadbad"),
  decided: t3("This late work has already been decided", "देर से आए इस काम पर फ़ैसला हो चुका है", "Der se aaye is kaam par faisla ho chuka hai"),
  entry: t3("No such student in this round", "इस राउंड में ऐसा कोई छात्र नहीं है", "Is round mein aisa koi student nahi hai"),
  forbidden: t3("Not allowed", "इसकी अनुमति नहीं है", "Iski permission nahi hai"),
  join: t3("Join the round first", "पहले राउंड में शामिल हों", "Pehle round join karo"),
  json: t3("Bad request", "अनुरोध ठीक नहीं है", "Request theek nahi hai"),
  json_only: t3("JSON only", "सिर्फ़ JSON अनुरोध", "Sirf JSON request"),
  late: t3("Late work needs your decision first", "देर से आए काम पर पहले आपका फ़ैसला चाहिए", "Der se aaye kaam par pehle aapka faisla chahiye"),
  late_list: t3("Work sent after the close needs your decision in the list of late work", "बंद होने के बाद आए काम पर \"देर से भेजा काम\" सूची में आपका फ़ैसला चाहिए", "Band hone ke baad aaye kaam par \"Der se bheja kaam\" list mein aapka faisla chahiye"),
  late_wait: t3("{n} late submission(s) still wait for your decision (Organiser → late work)", "देर से भेजे {n} काम अभी आपके फ़ैसले का इंतज़ार कर रहे हैं (आयोजक → देर से भेजा काम)", "{n} late submissions abhi aapke faisle ka intezaar kar rahe hain (Organiser → Der se bheja kaam)"),
  login: t3("Login required", "पहले साइन इन करें", "Pehle sign in karo"),
  method: t3("POST only", "ग़लत तरह का अनुरोध (सिर्फ़ POST)", "Galat tarah ki request (sirf POST)"),
  name: t3("Give the round a name", "राउंड का नाम लिखें", "Round ka naam likho"),
  named: t3("Only teacher accounts created by the admin can see the school's results", "स्कूल के नतीजे सिर्फ़ एडमिन के बनाए टीचर अकाउंट देख सकते हैं", "School ke results sirf admin ke banaye teacher account dekh sakte hain"),
  no_school: t3("Your account has no school. Ask the admin to add your school to your account.", "आपके अकाउंट में कोई स्कूल नहीं है। एडमिन से अपना स्कूल जुड़वाएँ।", "Aapke account mein koi school nahi hai. Admin se apna school judwao."),
  not_allowed: t3("Not allowed", "इसकी अनुमति नहीं है", "Iski permission nahi hai"),
  not_installed: t3("Not installed", "LMS अभी इंस्टॉल नहीं हुआ है", "LMS abhi install nahi hua hai"),
  open: t3("The round has not closed yet", "राउंड अभी बंद नहीं हुआ है", "Round abhi band nahi hua hai"),
  open_after: t3("A student's work can be opened by their teacher once the round has closed", "राउंड बंद होने के बाद ही टीचर छात्र का काम खोल सकते हैं", "Round band hone ke baad hi teacher student ka kaam khol sakte hain"),
  origin: t3("Not allowed from this website", "इस वेबसाइट से इसकी अनुमति नहीं है", "Is website se iski permission nahi hai"),
  perm: t3("The server cannot write its files – check the folder permissions", "सर्वर अपनी फ़ाइलें नहीं लिख पा रहा – फ़ोल्डर की अनुमति जाँचें", "Server apni files nahi likh pa raha – folder ki permission check karo"),
  profile: t3("Please tell us who you are first", "पहले बताइए कि आप कौन हैं", "Pehle batao ki aap kaun ho"),
  rate: t3("Too many requests – please wait and try again", "बहुत ज़्यादा अनुरोध – थोड़ा रुककर फिर कोशिश करें", "Bahut zyada requests – thoda ruk kar phir try karo"),
  rate_day: t3("Too many submissions today", "आज बहुत बार भेजा जा चुका है", "Aaj bahut baar bheja ja chuka hai"),
  rate_lookup: t3("Too many look-ups – try again in a few minutes", "बहुत बार खोजा गया – कुछ मिनट बाद फिर कोशिश करें", "Bahut baar search hua – kuch minute baad phir try karo"),
  rate_wait: t3("Please wait a moment before sending again", "दोबारा भेजने से पहले थोड़ा रुकें", "Dobara bhejne se pehle thoda ruko"),
  round: t3("No such round", "ऐसा कोई राउंड नहीं है", "Aisa koi round nahi hai"),
  school: t3("No school is set – pick a school, or ask the admin to add one to your account", "कोई स्कूल तय नहीं है – स्कूल चुनें, या एडमिन से अपने अकाउंट में स्कूल जुड़वाएँ", "Koi school set nahi hai – school chuno, ya admin se apne account mein school judwao"),
  score: t3("Bad score", "स्कोर ठीक नहीं है", "Score theek nahi hai"),
  server: t3("Server error", "सर्वर में गड़बड़ी", "Server mein gadbad"),
  soon: t3("This round has not opened yet", "यह राउंड अभी खुला नहीं है", "Yeh round abhi khula nahi hai"),
  start: t3("Start this task from the challenge page first (it needs the internet to start)", "पहले चैलेंज पेज से यह काम शुरू करें (शुरू करने के लिए इंटरनेट चाहिए)", "Pehle challenge page se yeh task shuru karo (shuru karne ke liye internet chahiye)"),
  started_late: t3("This task was started after the round closed", "यह काम राउंड बंद होने के बाद शुरू हुआ था", "Yeh task round band hone ke baad shuru hua tha"),
  student: t3("Students take part; teachers see their school's results", "हिस्सा छात्र लेते हैं; टीचर अपने स्कूल के नतीजे देखते हैं", "Hissa students lete hain; teachers apne school ke results dekhte hain"),
  sub: t3("No such submission", "ऐसा कोई भेजा गया काम नहीं है", "Aisa koi bheja gaya kaam nahi hai"),
  task: t3("This task cannot be opened", "यह काम खोला नहीं जा सकता", "Yeh task khola nahi ja sakta"),
  task_band: t3("This task is not in your band of the round", "यह काम इस राउंड में आपके बैंड का नहीं है", "Yeh task is round mein aapke band ka nahi hai"),
  task_none: t3("No such task", "ऐसा कोई काम नहीं है", "Aisa koi task nahi hai"),
  tasks: t3("Check the tasks of the round", "राउंड के काम जाँचें", "Round ke tasks check karo"),
  tasks_max: t3("At most {n} tasks in a band", "एक बैंड में ज़्यादा से ज़्यादा {n} काम", "Ek band mein max {n} tasks"),
  tasks_pick: t3("Pick the tasks of at least one band", "कम से कम एक बैंड के काम चुनें", "Kam se kam ek band ke tasks chuno"),
  tasks_used: t3("A task with students' work in it cannot be taken out of the round", "जिस काम में छात्रों का काम जमा है, उसे राउंड से हटाया नहीं जा सकता", "Jis task mein students ka kaam jama hai, use round se hataya nahi ja sakta"),
  teachers_only: t3("Teachers only", "यह सिर्फ़ टीचर के लिए है", "Yeh sirf teacher ke liye hai"),
  tries: t3("Not possible with this number of tries", "मौक़ों की इस संख्या के साथ यह नहीं हो सकता", "Itne chances ke saath yeh nahi ho sakta"),
  tries_left: t3("No tries left for this task", "इस काम के लिए कोई मौक़ा नहीं बचा", "Is task ke liye koi chance nahi bacha"),
  tries_range: t3("Tries per task: 1 to {n}", "हर काम के मौक़े: 1 से {n}", "Har task ke chances: 1 se {n}"),
  type: t3("JSON only", "सिर्फ़ JSON अनुरोध", "Sirf JSON request"),
  unknown: t3("Unknown action", "सर्वर यह काम नहीं पहचानता", "Server yeh kaam nahi pehchanta"),
  which_school: t3("Which school?", "कौन-सा स्कूल?", "Kaun sa school?"),
  who: t3("This work belongs to another student: it is sent when they sign in", "यह किसी दूसरे छात्र का काम है: उनके साइन इन करने पर भेजा जाएगा", "Yeh kisi doosre student ka kaam hai: unke sign in karne par bheja jayega")
};
/** the words of a server key or code – own entries only (a code like "constructor" is not a word of ours: then the server's text) */
const ownE = (k) => (typeof k === 'string' && Object.prototype.hasOwnProperty.call(E, k) ? E[k] : undefined);
const W = {
  name: t3('DUET STEM Challenge', 'DUET STEM चैलेंज', 'DUET STEM Challenge'),
  band: { J: t3('Nova · Class 3–5', 'नोवा · कक्षा 3–5', 'Nova · Class 3–5'), M: t3('Orbit · Class 6–8', 'ऑर्बिट · कक्षा 6–8', 'Orbit · Class 6–8'), S: t3('Zenith · Class 9–12', 'ज़ेनिथ · कक्षा 9–12', 'Zenith · Class 9–12') },   // Build 12: the band names Nova / Orbit / Zenith (the owner's choice); codes J / M / S stay
  practice: t3('Practice', 'अभ्यास', 'Practice'),
  round: t3('Round', 'राउंड', 'Round'),
  pick: t3('Pick a practice task', 'अभ्यास का काम चुनिए', 'Practice ka kaam chuniye'),
  pickNote: t3('Practice works without internet too. The real rounds are on duetpower.in/lms/challenge.', 'अभ्यास बिना इंटरनेट के भी चलता है। असली राउंड duetpower.in/lms/challenge पर होते हैं।', 'Practice bina internet ke bhi chalta hai. Asli rounds duetpower.in/lms/challenge par hote hain.'),
  goal: t3('Your goal', 'आपका लक्ष्य', 'Aapka lakshya'),
  hint: t3('Hint {i}/{n}', 'संकेत {i}/{n}', 'Hint {i}/{n}'),
  noHint: t3('No more hints', 'और संकेत नहीं', 'Aur hint nahi'),
  check: t3('✔ Check my work', '✔ मेरा काम जाँचिए', '✔ Mera kaam jaanchiye'),
  checking: t3('Checking… (the checker runs your circuit and code on its own bench)', 'जाँच हो रही है… (जाँचने वाला आपका सर्किट और कोड अपनी बेंच पर चलाता है)', 'Jaanch ho rahi hai… (checker aapka circuit aur code apni bench par chalata hai)'),
  send: t3('📤 Submit', '📤 जमा कीजिए', '📤 Submit kijiye'),
  sending: t3('Sending…', 'भेज रहे हैं…', 'Bhej rahe hain…'),
  tasks: t3('☰ Tasks', '☰ काम', '☰ Tasks'),
  hub: t3('🏆 Challenge page', '🏆 चैलेंज पेज', '🏆 Challenge page'),
  leave: t3('✕ Leave the challenge', '✕ चैलेंज से बाहर', '✕ Challenge se bahar'),
  score: t3('{s} / 100', '{s} / 100', '{s} / 100'),
  allPass: t3('Every test passes. Well done!', 'सारे टेस्ट पास। शाबाश!', 'Saare test pass. Shabaash!'),
  some: t3('{k} of {n} tests pass.', '{n} में से {k} टेस्ट पास।', '{n} mein se {k} test pass.'),
  best: t3('Your best here: {s}', 'यहाँ आपका सबसे अच्छा: {s}', 'Yahan aapka best: {s}'),
  time: t3('⏱ {t} of {l}', '⏱ {l} में से {t}', '⏱ {l} mein se {t}'),
  bonusNow: t3('bonus now +{b}', 'अभी बोनस +{b}', 'abhi bonus +{b}'),
  tries: t3('{n} tries left', '{n} कोशिशें बाकी', '{n} tries baaki'),
  sent: t3('Sent: {p} points{best}. {left}', 'भेजा गया: {p} अंक{best}। {left}', 'Bhej diya: {p} points{best}. {left}'),
  sentBest: t3(' (your best so far)', ' (अब तक का सबसे अच्छा)', ' (ab tak ka best)'),
  prov: t3('Scores are provisional until the organiser re-checks them.', 'आयोजक के दोबारा जाँचने तक अंक अस्थायी हैं।', 'Organiser ke dobara jaanchne tak points provisional hain.'),
  queued: t3('No internet: your work is kept on this device and will be sent when the internet is back (no time bonus for work sent later).', 'इंटरनेट नहीं: आपका काम इस डिवाइस पर रखा है, इंटरनेट आने पर भेजा जाएगा (बाद में भेजे काम पर समय बोनस नहीं)।', 'Internet nahi: aapka kaam is device par rakha hai, internet aane par bhej diya jayega (baad mein bheje kaam par time bonus nahi).'),
  qn: t3('{n} submission(s) waiting to be sent.', '{n} जमा भेजने बाकी।', '{n} submission bhejna baaki.'),
  qsent: t3('Work kept on this device was sent.', 'इस डिवाइस पर रखा काम भेज दिया गया।', 'Is device par rakha kaam bhej diya gaya.'),
  signIn: t3('Sign in on the challenge page first, then open this task from there.', 'पहले चैलेंज पेज पर साइन इन कीजिए, फिर यह काम वहीं से खोलिए।', 'Pehle challenge page par sign in kijiye, phir yeh kaam wahin se kholiye.'),
  offSite: t3('Rounds run on duetpower.in. Here you can practise.', 'राउंड duetpower.in पर होते हैं। यहाँ आप अभ्यास कर सकते हैं।', 'Rounds duetpower.in par hote hain. Yahan aap practice kar sakte hain.'),
  offStart: t3('A round\'s task starts on the server: connect to the internet and open it again.', 'राउंड का काम सर्वर पर शुरू होता है: इंटरनेट से जुड़िए और फिर खोलिए।', 'Round ka kaam server par shuru hota hai: internet se judiye aur phir kholiye.'),
  view: t3('Replay', 'दोबारा देखिए', 'Replay'),
  viewOf: t3('{name} · sent {at} · score {s}{st}', '{name} · भेजा {at} · अंक {s}{st}', '{name} · bheja {at} · score {s}{st}'),
  stV: t3(' (verified)', ' (जाँचा गया)', ' (verified)'), stX: t3(' (lower on re-check)', ' (दोबारा जाँच में कम)', ' (dobara jaanch mein kam)'),
  checkAgain: t3('✔ Check again (same seed)', '✔ फिर जाँचिए (वही बीज)', '✔ Phir jaanchiye (wahi seed)'),
  draft: t3('Your work on this task is saved on this device.', 'इस काम पर आपका काम इस डिवाइस पर सहेजा है।', 'Is kaam par aapka kaam is device par saved hai.'),
  min: t3('Show or hide the task', 'काम दिखाइए या छिपाइए', 'Task dikhaiye ya chhupaiye'),
  err: t3('Could not open: {e}', 'नहीं खुला: {e}', 'Nahi khula: {e}'),
  unknown: t3('This task is not in the lab.', 'यह काम लैब में नहीं है।', 'Yeh kaam lab mein nahi hai.'),
  offWork: t3('No internet: keep working. Your submission will be kept on this device and sent when the internet is back (no time bonus for work sent later).', 'इंटरनेट नहीं: काम जारी रखिए। आपका जमा इस डिवाइस पर रखा जाएगा और इंटरनेट आने पर भेजा जाएगा (बाद में भेजे काम पर समय बोनस नहीं)।', 'Internet nahi: kaam jaari rakhiye. Aapka submission is device par rakha jayega aur internet aane par bheja jayega (baad mein bheje kaam par time bonus nahi).'),
  tooLong: t3('The check took too long and was stopped: does your sketch wait (delay) in loop()?', 'जाँच बहुत लंबी चली और रोक दी गई: क्या आपका स्केच loop() में रुकता (delay) है?', 'Jaanch bahut lambi chali aur rok di gayi: kya aapka sketch loop() mein rukta (delay) hai?'),
  other: t3('Work of another student is waiting on this device; it is sent when they sign in.', 'इस डिवाइस पर किसी दूसरे विद्यार्थी का काम रुका है; उनके साइन इन करने पर भेजा जाएगा।', 'Is device par kisi doosre student ka kaam ruka hai; unke sign in karne par bheja jayega.'),
};
const QKEY = 'duet.dc.q', WHO = 'duet.dc.who', STARTS = 'duet.dc.start';
const API = '/lms/api/';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private window: this visit only */ } } };
const jget = (k, d) => { try { const v = JSON.parse(ls.get(k)); return v == null ? d : v; } catch (e) { return d; } };
const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const qid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
/** the website of the challenge (rounds, sign-in): duetpower.in, or a local test copy of it */
export const onSite = () => /(^|\.)duetpower\.in$/.test(location.hostname) || /^(127\.0\.0\.1|localhost)$/.test(location.hostname);

/* ---------------------------------------------------------------- the challenge's server (same website) */
let tok = null;
/** who is signed in to the LMS on this browser now: their id ('' when nobody); remembered for offline use. "at" is when
    the request was sent: an older answer that arrives later never overwrites a newer one (the LMS's pages and the
    challenge page write it too, at every sign-in and sign-out); a time from the future (a clock put back) does not count */
async function whoNow() {
  const t = Date.now(), me = await api('me', {}, 'index.php');
  tok = me.csrf;
  const uid = me.user && me.user.role !== 'general' ? String(me.user.id) : '';
  const o = jget(WHO, null);
  if (!(o && o.at > t && o.at <= Date.now() + 300000)) ls.set(WHO, JSON.stringify({ uid, at: t }));
  return uid;
}
/** the account last seen signed in on this browser (without internet the session cookie is still theirs) */
const lastWho = () => String((jget(WHO, {}) || {}).uid || '');
async function api(a, body, file = 'challenge.php', again = true) {
  if (!tok && file === 'challenge.php') { const uid = await whoNow(); if (!uid) throw Object.assign(new Error('login'), { code: 'login', status: 401 }); }
  let r;
  try { r = await fetch(API + file + '?a=' + a, { method: 'POST', credentials: 'same-origin', headers: Object.assign({ 'content-type': 'application/json' }, tok ? { 'x-csrf': tok } : {}), body: JSON.stringify(body || {}) }); }
  catch (e) { throw Object.assign(new Error('offline'), { net: true }); }
  let j = null; try { j = await r.json(); } catch (e) { /* not JSON: a captive portal, a proxy page */ }
  if (again && file === 'challenge.php' && j && j.code === 'csrf') { tok = null; return api(a, body, file, false); } // (a new session since the token was read)
  if (!r.ok || !j) throw Object.assign(new Error((j && j.error) || 'HTTP ' + r.status), { status: r.status, code: j && j.code, key: j && j.key, txt: j && (ownE(j.key) || ownE(j.code)), args: j && j.args, net: !j && r.status >= 500 });
  return j;
}
/** sends the queued submissions of the account signed in now (oldest first) and leaves everyone else's waiting;
    stops at the first one that cannot go yet. Returns {sent, others} (items of other accounts still waiting). */
export async function flushQueue() {
  const q = jget(QKEY, []); if (!Array.isArray(q) || !q.length || !onSite()) return { sent: 0, others: 0 };
  let uid = '';
  try { uid = await whoNow(); } catch (e) { return { sent: 0, others: 0 }; }
  let sent = 0;
  for (const x of q.filter((y) => uid && y.uid === uid)) {
    try { await api('sub.save', Object.assign({}, x.body, { off: true, qid: x.qid, uid })); sent++; }
    catch (e) { if (e.net || e.status === 401 || e.status === 429 || e.status >= 500 || e.code === 'who') break; /* refused for good (closed, no tries…): dropped */ }
    ls.set(QKEY, JSON.stringify(jget(QKEY, []).filter((y) => y.qid !== x.qid)));
  }
  return { sent, others: jget(QKEY, []).filter((y) => y.uid !== uid).length };
}
/** a round task's start as the server gave it, kept per account (an offline reload can still time and queue the work) */
function keepStart(uid, rid, task, st) { const all = jget(STARTS, {}); all[uid + '|' + rid + '|' + task] = Object.assign({ at: Date.now() }, st); const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at); ls.set(STARTS, JSON.stringify(Object.fromEntries(keys.slice(0, 100).map((k) => [k, all[k]])))); }
const startOf = (uid, rid, task) => (uid ? jget(STARTS, {})[uid + '|' + rid + '|' + task] || null : null);

/* ---------------------------------------------------------------- the challenge on the bench */
export function installDC(app) {
  const tx = (o, a) => { const s = (o && (o[app.lang] || o.en)) || ''; return a ? s.replace(/\{(\w+)\}/g, (m, k) => (a[k] == null ? '' : typeof a[k] === 'object' ? (a[k][app.lang] || a[k].en || '') : a[k])) : s; };
  // a server answer in the lab's language; the server's own text when the words need a number it did not send
  const em = (e) => { const a = (e && e.args) || {}; const ok = e && e.txt && (e.txt.en.match(/\{\w+\}/g) || []).every((h) => a[h.slice(1, -1)] != null); return (ok ? tx(e.txt, a) : e && e.message) || ''; };
  const S = { task: null, rid: Q.get('dr') || '', uid: '', view: null, start: null, hints: 0, res: null, busy: false, msg: null, list: false, timer: 0, others: 0 };
  const practice = LAB_TASKS.filter((x) => x.practice);
  const origDrawer = app.drawerList.bind(app);
  app.drawerList = () => (app.mode === 'dc' && S.task ? S.task.drawer : origDrawer());

  // the panel (the lesson card's place on the bench; it folds away to watch the bench)
  const st = document.createElement('style');
  st.textContent = `#dcp{position:fixed;bottom:max(12px,env(safe-area-inset-bottom));left:calc(var(--drw) + 24px);right:calc(var(--side) + 24px);margin:0 auto;max-width:760px;padding:10px 14px;z-index:6;border-top:3px solid #f5a623;max-height:min(46vh,520px);overflow:auto}
#dcp .dc-h{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--mute)}#dcp .dc-h b{color:#f5a623}#dcp .dc-h .sp{flex:1}
#dcp .dc-time{font-variant-numeric:tabular-nums;font-weight:700;color:var(--ink,#fff)}#dcp h2{font-size:18px;margin:3px 0 4px}
#dcp p{margin:4px 0;line-height:1.45}#dcp .dc-goal{font-weight:600}#dcp .dc-hint{background:rgba(245,166,35,.12);border-left:3px solid #f5a623;padding:4px 8px;border-radius:4px}
#dcp .dc-b{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#dcp .dc-b .btn{min-height:40px}#dcp .dc-b .pri{background:#f5a623;color:#111;font-weight:700}
#dcp .dc-r{margin-top:6px}#dcp .dc-sc{font-size:22px;font-weight:800}#dcp .dc-sc.ok{color:#3fd28c}#dcp ul{list-style:none;margin:4px 0;padding:0}
#dcp li{padding:3px 0;border-top:1px solid rgba(255,255,255,.08);font-size:13.5px}#dcp li .y{color:#3fd28c}#dcp li .n{color:#ff7a7a}#dcp li small{display:block;color:var(--mute);margin-left:20px}
#dcp .dc-s{font-size:12.5px;color:var(--mute);margin-top:6px}#dcp .dc-s.bad{color:#ff9a7a}
#dcp .dc-list button{display:block;width:100%;text-align:left;margin:4px 0;min-height:44px}#dcp.min{max-height:none}#dcp.min>*:not(.dc-h){display:none}
#dcp .dc-min{min-width:40px;min-height:36px}
@media (max-width:820px){#dcp{left:8px;right:8px;bottom:max(6px,env(safe-area-inset-bottom));max-height:44vh;padding:8px 10px}#dcp h2{font-size:16px}}
@media (min-width:1800px){#dcp{max-width:900px;font-size:17px}#dcp h2{font-size:22px}#dcp li{font-size:16px}#dcp .dc-b .btn{min-height:52px;font-size:17px}}
body.in-vr #dcp{display:none}`;
  document.head.appendChild(st);
  const el = document.createElement('section'); el.id = 'dcp'; el.className = 'panel'; el.setAttribute('aria-live', 'polite');
  document.body.appendChild(el);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]'); if (!b) return;
    const d = b.dataset.do;
    if (d === 'min') { el.classList.toggle('min'); return; }
    if (d === 'hint') { S.hints = Math.min(S.task.hints.length, S.hints + 1); render(); return; }
    if (d === 'check') return check();
    if (d === 'send') return submit();
    if (d === 'again') return replayCheck();
    if (d === 'list') { S.list = !S.list; render(); return; }
    if (d === 'open') { S.list = false; open(b.dataset.id); return; }
    if (d === 'leave') { leave(); return; }
  });

  // the lab's own language buttons and lesson/free switches
  const setLang0 = app.setLang.bind(app); app.setLang = (l) => { setLang0(l); render(); };
  const lesson0 = app.openLesson.bind(app), free0 = app.openFree.bind(app);
  const off = () => { if (app.mode !== 'dc') return; el.remove(); document.body.classList.remove('dc'); clearInterval(S.timer); history.replaceState(null, '', location.pathname); };
  app.openLesson = (...a) => { off(); return lesson0(...a); };
  app.openFree = (...a) => { off(); return free0(...a); };
  const leave = () => { off(); free0(); };

  // the bench for a task: empty, the task's board and starting sketch (or the work saved on this device: a round's
  // work under the account that did it, so the next student on a shared computer starts afresh)
  const draftKey = () => 'rl360.dc.' + (S.rid ? S.uid + '.' + S.rid + '.' : '') + S.task.id;
  function bench(circuit, code) {
    app.mode = 'dc'; app.lessonId = null; document.body.classList.add('free', 'dc'); document.body.classList.remove('menu-open');
    app.closeCallout(); app.cancelDrag(); app.rt.lesson = null; app.lab.stop(); app.lab.clear(); app.lab.repair(); app.setWorld(null);
    if (app.switchBoard) app.switchBoard(boardOf(circuit), true);
    if (circuit) loadInto(app.lab, circuit);
    app.editor.value = code; app.ranSrc = null; app.clearErrs(); app.clearSerial();
    app.stage.userMoved = false; app.renderAll(); app.stage.setView('home'); app.updateGhosts();
  }
  async function open(id) {
    const T = labTaskById(id);
    if (!T || (!T.practice && !S.rid)) { S.task = null; S.msg = { bad: true, text: tx(W.unknown) }; pickList(); return; }
    if (S.rid && onSite()) { try { S.uid = await whoNow(); } catch (e) { S.uid = lastWho(); } }
    if (S.rid && !S.uid) { S.task = null; S.msg = { bad: true, text: tx(W.signIn) }; S.rid = ''; pickList(); return; }
    S.task = T; S.hints = 0; S.res = null; S.msg = null; S.start = null;
    const d = jget(draftKey(), null);
    bench(d && d.circuit, d && typeof d.code === 'string' ? d.code : T.code);
    if (d) S.msg = { text: tx(W.draft) };
    const u = new URL(location.href); u.searchParams.set('dc', id); if (S.rid) u.searchParams.set('dr', S.rid); u.searchParams.delete('dcview'); history.replaceState(null, '', u);
    render();
    if (S.rid) startRound();
  }
  function pickList() { S.list = true; if (app.mode !== 'dc') bench(null, app.editor.value); render(); }
  // the work is kept on this device while it is done (a reload, a flat battery)
  let saveT = 0;
  const saveNow = () => { clearTimeout(saveT); saveT = 0; if (app.mode === 'dc' && S.task && !S.view) ls.set(draftKey(), JSON.stringify({ circuit: snapshot(app.lab), code: app.code(), at: Date.now() })); };
  const keep = () => { if (app.mode !== 'dc' || !S.task || S.view) return; clearTimeout(saveT); saveT = setTimeout(saveNow, 700); };
  addEventListener('pagehide', () => { if (saveT) saveNow(); }); // (a reload or a closed tab never loses the last change)
  app.lab.on((type) => { if (type === 'parts' || type === 'wires') keep(); });
  const edit0 = app.onEdit.bind(app); app.onEdit = (v) => { edit0(v); keep(); };

  /* -------- a round: the server's clock */
  async function startRound() {
    if (!onSite()) { S.msg = { bad: true, text: tx(W.offSite) }; S.rid = ''; render(); return; }
    try {
      const r = await api('task.start', { rid: S.rid, task: S.task.id });
      S.start = { s0: r.s0, limit: r.limit, left: r.left, skew: Date.now() - r.now, closes: r.closes };
      keepStart(S.uid, S.rid, S.task.id, S.start);
    } catch (e) {
      // no internet: a task this account started before keeps its clock, and its submission waits on the device
      const kept = e.net ? startOf(S.uid, S.rid, S.task.id) : null;
      if (kept) { S.start = kept; S.msg = { bad: true, text: tx(W.offWork) }; }
      else S.msg = { bad: true, text: e.net ? tx(W.offStart) : e.code === 'login' || e.code === 'csrf' || e.code === 'profile' ? tx(W.signIn) : tx(W.err, { e: em(e) }) };
    }
    if (S.start) { clearInterval(S.timer); S.timer = setInterval(tick, 1000); tick(); }
    render();
  }
  function tick() {
    const n = el.querySelector('.dc-time'); if (!n || !S.start) return;
    const used = Date.now() - S.start.skew - S.start.s0, b = Math.round(S.task.bonus * Math.max(0, 1 - used / S.start.limit));
    n.textContent = tx(W.time, { t: mmss(used), l: mmss(S.start.limit) }) + (b > 0 ? ' · ' + tx(W.bonusNow, { b }) : '');
  }

  /* -------- checking and sending */
  const seed = () => 1 + Math.floor(Math.random() * 2147483000);
  async function check(sd) {
    if (S.busy) return null; S.busy = true; S.msg = { text: tx(W.checking) }; render();
    await new Promise((r) => setTimeout(r, 40)); // (the message is painted before the checker takes the page)
    const sub = { circuit: snapshot(app.lab), code: app.code() };
    let res = null, slow = false;
    try { res = await checkSoon(S.task.id, sub, sd || seed()); } catch (e) { slow = !!(e && e.timeout); if (!slow) console.warn('dc check', e); }
    S.busy = false; S.res = res; S.msg = slow ? { bad: true, text: tx(W.tooLong) } : null;
    if (res && !S.rid && !S.view) { const best = jget('rl360.dc.best', {}); if (!(best[S.task.id] >= res.score)) { best[S.task.id] = res.score; ls.set('rl360.dc.best', JSON.stringify(best)); } }
    render();
    return res ? { res, sub } : null;
  }
  async function submit() {
    if (!S.rid || !S.task || S.busy) return;
    const c = await check(); if (!c) return;
    const body = { rid: S.rid, task: S.task.id, uid: S.uid, data: c.sub, sc: c.res.score, tests: c.res.tests.map((x) => ({ id: x.id, ok: x.ok, pts: x.pts, max: x.max })), cv: c.res.cv, seed: c.res.seed, fin: Date.now() };
    const id = qid();
    S.busy = true; S.msg = { text: tx(W.sending) }; render();
    try {
      const send = () => api('sub.save', Object.assign({ qid: id }, body));
      // one submission every 3 seconds per student: a second one sent at once waits a moment and goes by itself
      const r = await send().catch((e) => (e.status === 429 && e.code === 'rate' && e.key !== 'rate_day' ? new Promise((ok) => setTimeout(ok, 3500)).then(send) : Promise.reject(e)));
      S.msg = { text: tx(W.sent, { p: r.pts, best: r.best ? tx(W.sentBest) : '', left: tx(W.tries, { n: r.left }) }) + ' ' + tx(W.prov) };
      if (S.start) { S.start.left = r.left; keepStart(S.uid, S.rid, S.task.id, S.start); }
    } catch (e) {
      if (e.net) { const q = jget(QKEY, []); q.push({ uid: S.uid, qid: id, body, at: Date.now() }); ls.set(QKEY, JSON.stringify(q.slice(-100))); S.msg = { bad: true, text: tx(W.queued) }; }
      else S.msg = { bad: true, text: e.code === 'login' || e.code === 'csrf' ? tx(W.signIn) : em(e) };
    }
    S.busy = false; render();
  }
  async function replayCheck() { if (!S.view) return; const c = await check(S.view.seed || 1); void c; }

  /* -------- the panel */
  function render() {
    if (app.mode !== 'dc') return;
    const L = app.lang, T = S.task;
    const head = `<div class="dc-h"><b>🏆 ${esc(tx(W.name))}</b><span>${T ? esc(tx(W.band[T.band])) + ' · ' + esc(S.view ? tx(W.view) : S.rid ? tx(W.round) : tx(W.practice)) : ''}</span><span class="sp"></span><span class="dc-time"></span><button type="button" class="btn dc-min" data-do="min" aria-label="${esc(tx(W.min))}" title="${esc(tx(W.min))}">▾</button></div>`;
    let h = head;
    if (S.list || !T) {
      h += `<h2>${esc(tx(W.pick))}</h2><p>${esc(tx(W.pickNote))}</p><div class="dc-list">` + practice.map((x) => `<button type="button" class="btn" data-do="open" data-id="${esc(x.id)}">${esc(tx(W.band[x.band]))} · <b>${esc(tx(x.title))}</b>${bestOf(x.id)}</button>`).join('') + '</div>';
    } else {
      h += `<h2>${esc(tx(T.title))}</h2>`;
      if (S.view) h += `<p>${esc(tx(W.viewOf, { name: S.view.name || '—', at: new Date(S.view.at).toLocaleString(L === 'en' ? 'en-IN' : 'hi-IN'), s: S.view.sc, st: S.view.st === 'v' ? tx(W.stV) : S.view.st === 'x' ? tx(W.stX) : '' }))}</p>`;
      h += `<p>${esc(tx(T.story))}</p><p class="dc-goal">🎯 ${esc(tx(W.goal))}: ${esc(tx(T.goal))}</p>`;
      for (let i = 0; i < S.hints; i++) h += `<p class="dc-hint">💡 ${esc(tx(T.hints[i]))}</p>`;
    }
    if (S.res && T && !S.list) {
      const r = S.res, k = r.tests.filter((x) => x.ok).length;
      h += `<div class="dc-r"><div class="dc-sc${r.score === 100 ? ' ok' : ''}">${esc(tx(W.score, { s: r.score }))}</div><p>${esc(r.score === 100 ? tx(W.allPass) : tx(W.some, { k, n: r.tests.length }))}</p><ul>`
        + r.tests.map((x) => `<li><span class="${x.ok ? 'y' : 'n'}">${x.ok ? '✓' : '✗'}</span> ${esc(tx(x.label))} <b>${x.pts}/${x.max}</b>${x.ok ? '' : `<small>${esc(tx(x.why))}</small>`}</li>`).join('') + '</ul></div>';
    }
    h += '<div class="dc-b">';
    if (T && !S.list) {
      h += `<button type="button" class="btn" data-do="${S.view ? 'again' : 'check'}"${S.busy ? ' disabled' : ''}>${esc(tx(S.view ? W.checkAgain : W.check))}</button>`;
      if (S.rid && !S.view) h += `<button type="button" class="btn pri" data-do="send"${S.busy || !S.start || S.start.left <= 0 ? ' disabled' : ''}>${esc(tx(W.send))}</button>`;
      if (!S.view) h += `<button type="button" class="btn" data-do="hint"${S.hints >= T.hints.length ? ' disabled' : ''}>💡 ${esc(S.hints >= T.hints.length ? tx(W.noHint) : tx(W.hint, { i: S.hints + 1, n: T.hints.length }))}</button>`;
      if (!S.rid && !S.view) h += `<button type="button" class="btn" data-do="list">${esc(tx(W.tasks))}</button>`;
    }
    if (onSite()) h += `<a class="btn" href="/lms/challenge/">${esc(tx(W.hub))}</a>`;
    h += `<button type="button" class="btn" data-do="leave">${esc(tx(W.leave))}</button></div>`;
    const q = jget(QKEY, []).filter((x) => x.uid === (S.uid || lastWho()));
    const msgs = [];
    if (S.msg) msgs.push(`<div class="dc-s${S.msg.bad ? ' bad' : ''}" role="status">${esc(S.msg.text)}</div>`);
    if (S.start && S.rid) msgs.push(`<div class="dc-s">${esc(tx(W.tries, { n: S.start.left }))}</div>`);
    if (Array.isArray(q) && q.length) msgs.push(`<div class="dc-s bad">${esc(tx(W.qn, { n: q.length }))}</div>`);
    if (S.others) msgs.push(`<div class="dc-s">${esc(tx(W.other))}</div>`);
    el.innerHTML = h + msgs.join('');
    tick();
  }
  const bestOf = (id) => { const b = jget('rl360.dc.best', {})[id]; return b >= 0 ? ` · ${esc(tx(W.best, { s: b }))}` : ''; };

  /* -------- start */
  const sendLater = async () => { try { const f = await flushQueue(); S.others = f.others; if (f.sent) S.msg = { text: tx(W.qsent) }; if (f.sent || f.others) render(); } catch (e) { /* next time */ } };
  addEventListener('online', sendLater);
  setTimeout(sendLater, 1500);
  app.dc = { open, check, state: () => S, render }; // (tests and the headset menu)
  const vid = Q.get('dcview');
  if (vid) {
    bench(null, '');
    api('sub.get', { id: vid }).then((r) => {
      const s = r.sub, T = labTaskById(s.task);
      if (!T || s.kind !== 'lab') throw new Error(tx(W.unknown));
      S.task = T; S.view = s; S.rid = '';
      bench(s.data && s.data.circuit, s.data && typeof s.data.code === 'string' ? s.data.code : '');
      render();
    }).catch((e) => { S.msg = { bad: true, text: e.code === 'login' || e.code === 'csrf' ? tx(W.signIn) : tx(W.err, { e: em(e) }) }; render(); });
    render();
    return;
  }
  const id = Q.get('dc');
  if (id && id !== 'practice') open(id); else pickList();
}
