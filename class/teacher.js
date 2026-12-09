// DUET STEM Class — the teacher's page. One class at a time: a 4-digit code that students type in any of the six DUET apps
// (Science Lab 360, Maths Lab 360, Human Body 360, Space Lab, Drone Simulator, Robotics Lab 360), on a headset or a
// screen. Students' apps connect straight to this page (WebRTC through PeerJS; the free public PeerJS server only
// introduces them). When a school network keeps devices apart, they go through the DUET STEM relay instead (classnet.js,
// devtools/classrelay/relay.php): roll numbers, activity ids, numbers and the teacher's commands only.
// Everything the page learns is kept in this browser (localStorage): the class list, the names the teacher types for roll
// numbers (names never leave this browser), attendance and every result, so a report can be printed or exported later.
import { PRESETS, APPS, APP_NAMES, relay, relayDown, cleanRoll } from '../science/js/classnet.js';
import { makePlans } from './plans.js'; // (Build 23: Period Plans)

const PREFIX = 'duetstem-class-v1-';
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
const KEY = 'duet.teacher.v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t3 = (en, hi, hg) => ({ en, hi, hg });

const W = {
  classes: t3('Classes', 'क्लासें', 'Classes'),
  start: t3('Start a class', 'क्लास शुरू करें', 'Class shuru karein'),
  startSub: t3('Students join from any DUET app (Science Lab, Maths Lab, Human Body, Space Lab, Drone Simulator, Robotics Lab) with the class code and their roll number, in a headset or on a screen. You see where everyone is, open the same activity on every headset, pause the class, run quizzes and keep the results.',
    'विद्यार्थी किसी भी DUET ऐप (साइंस लैब, मैथ्स लैब, ह्यूमन बॉडी, स्पेस लैब, ड्रोन सिम्युलेटर, रोबोटिक्स लैब) से क्लास कोड और अपने रोल नंबर से जुड़ते हैं, हेडसेट में या स्क्रीन पर। आप देखते हैं कौन कहाँ है, हर हेडसेट पर एक ही गतिविधि खोलते हैं, क्लास रोकते हैं, क्विज़ कराते हैं और नतीजे रखते हैं।',
    'Students kisi bhi DUET app (Science Lab, Maths Lab, Human Body, Space Lab, Drone Simulator, Robotics Lab) se class code aur apne roll number se judte hain, headset mein ya screen par. Aap dekhte hain kaun kahan hai, har headset par ek hi activity kholte hain, class rokte hain, quiz karwate hain aur results rakhte hain.'),
  cname: t3('Class name', 'क्लास का नाम', 'Class ka naam'), cnameP: t3('e.g. 8 B · Science', 'जैसे 8 B · विज्ञान', 'jaise 8 B · Science'),
  go: t3('Start', 'शुरू करें', 'Shuru karein'), older: t3('Your earlier classes', 'आपकी पिछली क्लासें', 'Aapki pichhli classes'),
  codeL: t3('Class code', 'क्लास कोड', 'Class code'),
  how: t3('Students: open any DUET app → <em>👥 Class</em> → type <em>{c}</em> and their roll number. In a headset: the 👥 Class button on the app\'s menu.',
    'विद्यार्थी: कोई भी DUET ऐप खोलें → <em>👥 Class</em> → <em>{c}</em> और अपना रोल नंबर डालें। हेडसेट में: ऐप के मेन्यू पर 👥 Class बटन।',
    'Students: koi bhi DUET app kholo → <em>👥 Class</em> → <em>{c}</em> aur apna roll number daalo. Headset mein: app ke menu par 👥 Class button.'),
  ready: t3('Ready', 'तैयार', 'Ready'), connecting: t3('Connecting…', 'जुड़ रहा है…', 'Connect ho raha hai…'), offline: t3('No internet — trying again', 'इंटरनेट नहीं — फिर कोशिश', 'Internet nahi — phir try'),
  inUse: t3('This class is open in another tab or computer', 'यह क्लास किसी और टैब या कंप्यूटर में खुली है', 'Ye class kisi aur tab ya computer mein khuli hai'),
  relayOn: t3('Relay ready (for blocked networks)', 'रिले तैयार (रुके नेटवर्क के लिए)', 'Relay ready (blocked network ke liye)'), relayOff: t3('Relay not available: direct links only', 'रिले उपलब्ध नहीं: सिर्फ़ सीधा जुड़ाव', 'Relay available nahi: sirf direct link'),
  joined: t3('{n} joined', '{n} जुड़े', '{n} jude'),
  eyes: t3('Eyes on me', 'मेरी ओर देखो', 'Meri taraf dekho'), resume: t3('Resume', 'फिर शुरू', 'Phir shuru'),
  send: t3('Send to activity', 'गतिविधि पर भेजें', 'Activity par bhejo'), quiz: t3('Start quiz', 'क्विज़ शुरू करें', 'Quiz shuru karo'),
  msg: t3('Message', 'संदेश', 'Message'), lang: t3('Language', 'भाषा', 'Bhasha'),
  screens: t3('Live screens', 'लाइव स्क्रीन', 'Live screens'), lock: t3('Lock joining', 'जुड़ना बंद', 'Joining lock'), end: t3('End class', 'क्लास ख़त्म', 'Class khatam'),
  live: t3('Live', 'लाइव', 'Live'), results: t3('Results', 'नतीजे', 'Results'), att: t3('Attendance', 'हाज़िरी', 'Attendance'),
  none: t3('No students yet. Tell them the class code.', 'अभी कोई विद्यार्थी नहीं। उन्हें क्लास कोड बताइए।', 'Abhi koi student nahi. Unhe class code bataiye.'),
  roll: t3('Roll', 'रोल', 'Roll'), name: t3('Name', 'नाम', 'Naam'),
  step: t3('Step {i} of {n}', 'स्टेप {i} / {n}', 'Step {i} / {n}'), finished: t3('finished', 'पूरा', 'poora'),
  quizP: t3('Quiz {i}/{n} · {s} right', 'क्विज़ {i}/{n} · {s} सही', 'Quiz {i}/{n} · {s} sahi'), quizD: t3('Quiz done: {s}/{n}', 'क्विज़ पूरा: {s}/{n}', 'Quiz poora: {s}/{n}'),
  idle: t3('Choosing an activity', 'गतिविधि चुन रहे हैं', 'Activity chun rahe hain'),
  lower: t3('Lower hand', 'हाथ नीचे', 'Haath neeche'), watch: t3('Watch', 'देखें', 'Dekho'),
  screen: t3('Screen', 'स्क्रीन', 'Screen'), left: t3('left', 'गए', 'chale gaye'),
  everyone: t3('Everyone', 'सबको', 'Sabko'),
  search: t3('Search activities…', 'गतिविधि खोजें…', 'Activity khojo…'), all: t3('All', 'सभी', 'Sab'), cls: t3('Class', 'कक्षा', 'Class'),
  open: t3('Open', 'खोलें', 'Kholo'), chQuiz: t3('Chapter quiz', 'अध्याय क्विज़', 'Chapter quiz'),
  quizCur: t3('Quiz on what each student is doing now', 'हर विद्यार्थी जो कर रहा है, उसी पर क्विज़', 'Har student jo kar raha hai, usi par quiz'),
  quizOr: t3('or choose an activity or chapter below', 'या नीचे से कोई गतिविधि या अध्याय चुनें', 'ya neeche se koi activity ya chapter chuno'),
  quizApps: t3('Quizzes run in Science Lab, Maths Lab and Human Body.', 'क्विज़ साइंस लैब, मैथ्स लैब और ह्यूमन बॉडी में चलते हैं।', 'Quiz Science Lab, Maths Lab aur Human Body mein chalte hain.'),
  sendB: t3('Send', 'भेजें', 'Bhejo'), msgP: t3('Or type a message (direct links only)…', 'या संदेश लिखिए (सिर्फ़ सीधे जुड़े विद्यार्थियों को)…', 'Ya message likhiye (sirf direct jude students ko)…'),
  ready1: t3('Ready messages (each student sees them in their own language)', 'तैयार संदेश (हर विद्यार्थी अपनी भाषा में देखता है)', 'Ready messages (har student apni language mein dekhta hai)'),
  relayNote: t3('{n} students are connected through the relay: they get only the ready messages.', '{n} विद्यार्थी रिले से जुड़े हैं: उन्हें सिर्फ़ तैयार संदेश मिलते हैं।', '{n} students relay se jude hain: unhe sirf ready messages milte hain.'),
  eyesMsg: t3('A line on the "eyes on me" screen (optional)', '"मेरी ओर देखो" स्क्रीन पर एक पंक्ति (चाहें तो)', '"Meri taraf dekho" screen par ek line (optional)'),
  endQ: t3('End the class for everyone? Results are kept on this page.', 'सबके लिए क्लास ख़त्म करें? नतीजे इस पेज पर रहेंगे।', 'Sabke liye class khatam karein? Results is page par rahenge.'),
  today: t3('Today', 'आज', 'Aaj'), allTime: t3('All', 'सब', 'Sab'),
  csv: t3('Export CSV', 'CSV निकालें', 'CSV nikaalo'), print: t3('Print report', 'रिपोर्ट प्रिंट करें', 'Report print karo'),
  avg: t3('Class average', 'क्लास औसत', 'Class average'), noRes: t3('No results yet. Quizzes, finished activities, lessons, missions and games appear here.', 'अभी कोई नतीजा नहीं। क्विज़, पूरी हुई गतिविधियाँ, पाठ, मिशन और खेल यहाँ दिखेंगे।', 'Abhi koi result nahi. Quiz, poori hui activities, lessons, missions aur games yahan dikhenge.'),
  missed: t3('Questions most often missed', 'सबसे ज़्यादा ग़लत हुए प्रश्न', 'Sabse zyada galat hue questions'), wrongOf: t3('{w} of {n} wrong', '{n} में से {w} ग़लत', '{n} mein se {w} galat'),
  first: t3('First joined', 'पहली बार', 'Pehli baar'), lastSeen: t3('Last seen', 'आख़िरी बार', 'Last seen'), mins: t3('Minutes', 'मिनट', 'Minute'), app: t3('App', 'ऐप', 'App'), dev: t3('Device', 'डिवाइस', 'Device'), via: t3('Link', 'जुड़ाव', 'Link'),
  direct: t3('Direct', 'सीधा', 'Direct'), relay: t3('Relay', 'रिले', 'Relay'),
  answers: t3('Answers', 'उत्तर', 'Answers'), picked: t3('picked', 'चुना', 'chuna'), rightA: t3('right answer', 'सही उत्तर', 'sahi answer'),
  newClass: t3('New class', 'नई क्लास', 'Nayi class'), nobody: t3('No student is connected', 'कोई विद्यार्थी जुड़ा नहीं है', 'Koi student juda nahi hai'),
  sentTo: t3('Sent to {n}', '{n} को भेजा', '{n} ko bheja'),
  opened: t3('Opened on {n}', '{n} पर खोला', '{n} par khola'), askedApp: t3('{m} asked to open {a}', '{m} से {a} खोलने को कहा', '{m} ko {a} kholne ko kaha'),
  report: t3('Class report', 'क्लास रिपोर्ट', 'Class report'), total: t3('Average', 'औसत', 'Average'),
  wantsHelp: t3('needs help', 'को मदद चाहिए', 'ko help chahiye'),
  asked: t3('Questions students asked the tutor', 'विद्यार्थियों ने ट्यूटर से जो पूछा', 'Students ne tutor se jo poocha'), notAns: t3('not found in the app: answer it in class', 'ऐप में नहीं मिला: क्लास में बताइए', 'app mein nahi mila: class mein bataiye'),
  noApp: t3('Students in other apps get a message to open this app.', 'दूसरे ऐप वाले विद्यार्थियों को यह ऐप खोलने का संदेश जाएगा।', 'Doosre app wale students ko ye app kholne ka message jayega.'),
  target: t3('Class activity', 'क्लास की गतिविधि', 'Class activity'), targetSub: t3('students who join this app later go there too', 'बाद में जुड़ने वाले भी वहीं जाएँगे', 'baad mein judne wale bhi wahin jayenge'),
  clear: t3('Clear', 'हटाएँ', 'Hatao'), big: t3('Large text', 'बड़े अक्षर', 'Bade akshar'),
  courseOf: t3('Class {c} course', 'कक्षा {c} का कोर्स', 'Class {c} ka course'), more: t3('Type to search all {n}', 'सभी {n} में खोजने के लिए लिखिए', 'Sabhi {n} mein khojne ke liye likhiye'),
  game: t3('game', 'खेल', 'game'), lap: t3('lap', 'लैप', 'lap'),
  relayKey: t3('Relay: this code now belongs to another class. Students on blocked networks cannot join: start a new class.', 'रिले: यह कोड अब किसी और क्लास का है। रुके नेटवर्क वाले विद्यार्थी नहीं जुड़ पाएँगे: नई क्लास शुरू करें।', 'Relay: ye code ab kisi aur class ka hai. Blocked network wale students nahi jud paayenge: nayi class shuru karein.'),
  recoded: t3('Code {o} was already in use, so your class has the new code {c}.', 'कोड {o} पहले से इस्तेमाल में था, इसलिए आपकी क्लास का नया कोड {c} है।', 'Code {o} pehle se use mein tha, isliye aapki class ka naya code {c} hai.'),
  forget: t3('Remove from the list', 'सूची से हटाएँ', 'List se hatao'),
  remove: t3('Remove from the class', 'क्लास से हटाएँ', 'Class se hatao'),
  removeQ: t3('Remove roll {r} from the class? Their app leaves the class.', 'रोल {r} को क्लास से हटाएँ? उनका ऐप क्लास छोड़ देगा।', 'Roll {r} ko class se hatayein? Unka app class chhod dega.'),
  relayEyes: t3('{n} students are connected through the relay: they see the screen and a ready message, not a typed line.', '{n} विद्यार्थी रिले से जुड़े हैं: उन्हें स्क्रीन और तैयार संदेश दिखेगा, लिखी पंक्ति नहीं।', '{n} students relay se jude hain: unhe screen aur ready message dikhega, likhi line nahi.'),
  lowerAll: t3('Lower all hands', 'सबके हाथ नीचे', 'Sabke haath neeche'),
  del: t3('Delete', 'हटाएँ', 'Delete'),
  delQ: t3('Delete class {c} with its results and attendance from this browser? This cannot be undone.', 'क्लास {c} को उसके नतीजों और हाज़िरी के साथ इस ब्राउज़र से हटाएँ? यह वापस नहीं होगा।', 'Class {c} ko uske results aur attendance ke saath is browser se delete karein? Ye wapas nahi hoga.'),
  lowBatt: t3('Battery low', 'बैटरी कम', 'Battery kam'), close: t3('Close', 'बंद करें', 'Band karein'),
  // Build 23: On track (who is not in the class activity, and bring them back)
  onT: t3('{n} on track', '{n} सही राह पर', '{n} on track'), offT: t3('{n} off track', '{n} राह से हटे', '{n} off track'),
  offOnly: t3('Show only off track', 'सिर्फ़ राह से हटे दिखाएँ', 'Sirf off track dikhao'), allBack: t3('Bring everyone back', 'सबको वापस लाएँ', 'Sabko wapas laao'),
  back1: t3('Bring back', 'वापस लाएँ', 'Wapas laao'), backN: t3('Brought back {n}', '{n} को वापस लाया', '{n} ko wapas laaya'),
  trkApp: t3('In another app: {a}', 'दूसरे ऐप में: {a}', 'Doosre app mein: {a}'), trkAct: t3('Somewhere else in the app', 'ऐप में कहीं और', 'App mein kahin aur'),
  trkIdle: t3('No touch for {m} min', '{m} मिनट से कुछ नहीं छुआ', '{m} minute se kuch nahi chhua'), trkAway: t3('App in the background or headset off the face', 'ऐप पीछे है या हेडसेट चेहरे से हटा है', 'App peeche hai ya headset chehre se hata hai'),
  trkSleep: t3('No signal: headset off or asleep', 'सिग्नल नहीं: हेडसेट बंद है या सो गया है', 'Signal nahi: headset band hai ya so gaya hai'),
  trkWake: t3('Wake the headset (press its power button) and open the app: it joins again by itself.', 'हेडसेट जगाइए (पावर बटन दबाइए) और ऐप खोलिए: वह अपने आप फिर जुड़ जाएगा।', 'Headset jagaiye (power button dabaiye) aur app kholiye: wo apne aap phir jud jayega.'),
  trkNone: t3('Everyone is on track.', 'सब सही राह पर हैं।', 'Sab on track hain.'),
  trkRelay: t3('Through the relay: it cannot tell "no touch" or "in the background".', 'रिले से: "कुछ नहीं छुआ" या "पीछे है" पता नहीं चलता।', 'Relay se: "kuch nahi chhua" ya "peeche hai" pata nahi chalta.'),
  nudge: t3('Asked {n} to come back', '{n} से वापस आने को कहा', '{n} ko wapas aane ko kaha'),
  // Build 23: the classroom board (one headset's live picture, large)
  board: t3('Show on the board', 'बोर्ड पर दिखाएँ', 'Board par dikhao'), boardS: t3('Board', 'बोर्ड', 'Board'),
  boardOff: t3('Only on the direct link: the relay carries no pictures.', 'सिर्फ़ सीधे जुड़ाव पर: रिले तस्वीरें नहीं ले जाता।', 'Sirf direct link par: relay pictures nahi le jaata.'),
  boardWait: t3('Waiting for the picture…', 'तस्वीर का इंतज़ार…', 'Picture ka intezaar…'), boardNone: t3('No student on the direct link to show.', 'दिखाने के लिए सीधे जुड़ा कोई विद्यार्थी नहीं।', 'Dikhane ke liye direct juda koi student nahi.'),
  prev: t3('Previous', 'पिछला', 'Pichhla'), next: t3('Next', 'अगला', 'Agla'), cycle: t3('Change every 20 s', 'हर 20 सेकंड बदलें', 'Har 20 second badlo'),
  perSec: t3('{n} pictures a second', '{n} तस्वीरें प्रति सेकंड', '{n} pictures per second'), oldApp: t3('older app version: a slower picture', 'पुराना ऐप संस्करण: धीमी तस्वीर', 'purana app version: dheemi picture'),
  // Build 23: the Devices tab (the headsets and screens of this class) and the lab use report
  devs: t3('Devices', 'डिवाइस', 'Devices'), devT: t3('Device', 'डिवाइस', 'Device'), ver: t3('Version', 'संस्करण', 'Version'), batt: t3('Battery', 'बैटरी', 'Battery'),
  net: t3('Network', 'नेटवर्क', 'Network'), used: t3('Minutes in class', 'क्लास में मिनट', 'Class mein minute'), vrMin: t3('Minutes in VR', 'VR में मिनट', 'VR mein minute'),
  devN: t3('{n} devices', '{n} डिवाइस', '{n} devices'), updN: t3('{n} need an update', '{n} को अपडेट चाहिए', '{n} ko update chahiye'), lowN: t3('{n} battery low', '{n} की बैटरी कम', '{n} ki battery kam'),
  upToDate: t3('Up to date', 'नया संस्करण', 'Latest version'), updWait: t3('Update ready: open the app once with internet', 'अपडेट तैयार: ऐप एक बार इंटरनेट के साथ खोलिए', 'Update ready: app ek baar internet ke saath kholiye'),
  updOld: t3('Older app: needs an update', 'पुराना ऐप: अपडेट चाहिए', 'Purana app: update chahiye'), updStore: t3('Update it from the app store, or open the web app once with internet.', 'ऐप स्टोर से अपडेट कीजिए, या वेब ऐप एक बार इंटरनेट के साथ खोलिए।', 'App store se update kijiye, ya web app ek baar internet ke saath kholiye.'),
  saving: t3('Saving for offline: {n}%', 'ऑफ़लाइन के लिए सेव: {n}%', 'Offline ke liye save: {n}%'), unknownV: t3('Not known', 'पता नहीं', 'Pata nahi'),
  delay: t3('delay {n} ms', 'देरी {n} ms', 'delay {n} ms'), est: t3('browser estimate', 'ब्राउज़र का अनुमान', 'browser ka andaaza'),
  wifiNote: t3('Wi-Fi signal bars: no browser lets a web app read them. Shown instead: the delay of each link to this page (measured now) and, where the browser gives one (Chrome-based browsers, Meta Quest Browser), its own network estimate. Safari, Firefox and students on the relay show neither.',
    'Wi-Fi सिग्नल की डंडियाँ: कोई ब्राउज़र वेब ऐप को इन्हें पढ़ने नहीं देता। इसकी जगह: इस पेज तक हर जुड़ाव की देरी (अभी नापी गई) और, जहाँ ब्राउज़र देता है (Chrome वाले ब्राउज़र, Meta Quest Browser), उसका अपना नेटवर्क अनुमान। Safari, Firefox और रिले वाले विद्यार्थियों के लिए दोनों नहीं।',
    'Wi-Fi signal bars: koi browser web app ko inhe padhne nahi deta. Iski jagah: is page tak har link ki delay (abhi naapi gayi) aur, jahan browser deta hai (Chrome wale browsers, Meta Quest Browser), uska apna network andaaza. Safari, Firefox aur relay wale students ke liye dono nahi.'),
  idNote: t3('Device ids are random numbers each app makes for itself: no names, no serial numbers.', 'डिवाइस आईडी हर ऐप का अपना बनाया हुआ रैंडम नंबर है: कोई नाम नहीं, कोई सीरियल नंबर नहीं।', 'Device ID har app ka apna banaya hua random number hai: koi naam nahi, koi serial number nahi.'),
  usage: t3('Lab use report', 'लैब उपयोग रिपोर्ट', 'Lab use report'), usageCsv: t3('Usage CSV', 'उपयोग CSV', 'Usage CSV'),
  students: t3('Students', 'विद्यार्थी', 'Students'), totalMin: t3('Total minutes', 'कुल मिनट', 'Total minute'), perApp: t3('Minutes per app', 'हर ऐप में मिनट', 'Har app mein minute'),
  finishedN: t3('Activities finished', 'पूरी हुई गतिविधियाँ', 'Poori hui activities'), avgMin: t3('Average minutes a student', 'हर विद्यार्थी के औसत मिनट', 'Har student ke average minute'),
  days: t3('Days', 'दिन', 'Din'), range: t3('Dates', 'तारीख़ें', 'Dates'), kindQ: t3('Kind', 'प्रकार', 'Kind'),
  noDev: t3('No device has joined yet.', 'अभी कोई डिवाइस नहीं जुड़ा।', 'Abhi koi device nahi juda.'),
  proof: t3('Kept only in this browser. Roll numbers and device ids only; the names are the ones you typed on this page.', 'सिर्फ़ इसी ब्राउज़र में रखी है। सिर्फ़ रोल नंबर और डिवाइस आईडी; नाम वही जो आपने इस पेज पर लिखे।', 'Sirf isi browser mein rakhi hai. Sirf roll number aur device ID; naam wahi jo aapne is page par likhe.'),
  K_quest3: t3('Meta Quest 3', 'Meta Quest 3', 'Meta Quest 3'), K_quest3s: t3('Meta Quest 3S', 'Meta Quest 3S', 'Meta Quest 3S'), K_quest2: t3('Meta Quest 2', 'Meta Quest 2', 'Meta Quest 2'), K_questpro: t3('Meta Quest Pro', 'Meta Quest प्रो', 'Meta Quest Pro'),
  K_quest: t3('Meta Quest', 'Meta Quest', 'Meta Quest'), K_questapp: t3('Quest (Android app)', 'Quest (Android ऐप)', 'Quest (Android app)'), K_pico: t3('Pico headset', 'Pico हेडसेट', 'Pico headset'),
  K_ios: t3('iPhone / iPad', 'आईफ़ोन / आईपैड', 'iPhone / iPad'), K_phone: t3('Phone', 'फ़ोन', 'Phone'), K_tablet: t3('Tablet', 'टैबलेट', 'Tablet'), K_androidapp: t3('Android app', 'Android ऐप', 'Android app'),
  // Build 23: Lead the way (the teacher leads; every student follows to the same step, place or part)
  leadB: t3('Lead', 'साथ ले चलें', 'Saath le chalo'), leadH: t3('Lead the way', 'साथ ले चलें', 'Saath le chalo'),
  leadNone: t3('Send the class to an activity first: you lead inside it.', 'पहले क्लास को किसी गतिविधि पर भेजिए: आप उसी के अंदर साथ ले चलते हैं।', 'Pehle class ko kisi activity par bhejiye: aap usi ke andar saath le chalte hain.'),
  leadSteps: t3('Show everyone this step', 'सबको यह क़दम दिखाएँ', 'Sabko ye step dikhao'), leadParts: t3('Show everyone this part', 'सबको यह अंग दिखाएँ', 'Sabko ye part dikhao'), leadPlaces: t3('Take everyone to this place', 'सबको इस जगह ले चलें', 'Sabko is jagah le chalo'),
  leadOnly: t3('Lead in this activity (no step)', 'इस गतिविधि में साथ ले चलें (बिना क़दम)', 'Is activity mein saath le chalo (bina step)'), leadEnd: t3('End leading', 'साथ ले चलना बंद', 'Saath le chalna band'),
  leading: t3('Leading', 'साथ ले चल रहे हैं', 'Saath le chal rahe hain'), stepN: t3('Step {n}', 'क़दम {n}', 'Step {n}'),
  leadNo: t3('Drone Simulator cannot be led step by step: use Send to activity.', 'ड्रोन सिम्युलेटर में क़दम-दर-क़दम साथ नहीं ले जा सकते: "गतिविधि पर भेजें" इस्तेमाल कीजिए।', 'Drone Simulator mein step-by-step saath nahi le ja sakte: "Activity par bhejo" use kijiye.'),
  leadRelay: t3('Students on the relay are sent to the activity, without the step, the part or the arrow (direct link only).', 'रिले वाले विद्यार्थी गतिविधि पर भेजे जाते हैं, बिना क़दम, अंग या तीर के (सिर्फ़ सीधा जुड़ाव)।', 'Relay wale students activity par bheje jaate hain, bina step, part ya arrow ke (sirf direct link).'),
  leadHow: t3('Science Lab and Maths Lab: the same step, with an orange arrow over the item to use. Human Body: the same step or part. Robotics Lab: the same lesson step (its parts glow on the bench). Space Lab: the same place. Drone Simulator: not available.',
    'साइंस लैब और मैथ्स लैब: वही क़दम, इस्तेमाल होने वाली चीज़ पर नारंगी तीर के साथ। ह्यूमन बॉडी: वही क़दम या अंग। रोबोटिक्स लैब: पाठ का वही क़दम (उसके पुर्ज़े बेंच पर चमकते हैं)। स्पेस लैब: वही जगह। ड्रोन सिम्युलेटर: उपलब्ध नहीं।',
    'Science Lab aur Maths Lab: wahi step, use hone wali cheez par orange arrow ke saath. Human Body: wahi step ya part. Robotics Lab: lesson ka wahi step (uske parts bench par chamakte hain). Space Lab: wahi jagah. Drone Simulator: available nahi.'),
  following: t3('following you', 'आपके साथ', 'aapke saath'), K_computer: t3('Computer or panel', 'कंप्यूटर या पैनल', 'Computer ya panel'),
};
const SUBJ = { chemistry: t3('Chemistry', 'रसायन', 'Chemistry'), physics: t3('Physics', 'भौतिकी', 'Physics'), biology: t3('Biology', 'जीव विज्ञान', 'Biology'), maths: t3('Maths', 'गणित', 'Maths') };
const KIND = { journey: t3('Guided journeys', 'गाइडेड यात्राएँ', 'Guided journeys'), lab: t3('Organ lab', 'अंग प्रयोगशाला', 'Organ lab'), sys: t3('Body systems: name the parts', 'शरीर तंत्र: अंगों के नाम', 'Body systems: parts ke naam'), split: t3('Split an organ into its parts', 'अंग को हिस्सों में खोलें', 'Organ ko hisson mein kholo'),
  solar: t3('Solar System', 'सौरमंडल', 'Solar System'), rocket: t3('Rocket Shala', 'रॉकेट शाला', 'Rocket Shala'),
  basics: t3('Arduino basics', 'Arduino की शुरुआत', 'Arduino basics'), robots: t3('Robots', 'रोबोट', 'Robots'), boards: t3('More boards', 'और बोर्ड', 'Aur boards'), modules: t3('Modules', 'मॉड्यूल', 'Modules'), projects: t3('Projects', 'प्रोजेक्ट', 'Projects'), pi: t3('Raspberry Pi', 'रास्पबेरी पाई', 'Raspberry Pi'), circuits: t3('Battery circuits', 'बैटरी सर्किट', 'Battery circuits'), bank: t3('Project bank', 'प्रोजेक्ट बैंक', 'Project bank') };
const ICON = { science: '🧪', maths: '📐', body: '🫀', space: '🪐', drone: '🚁', robotics: '🤖' };
const QUIZ_APPS = ['science', 'maths', 'body'];

// ------------------------------------------------------------ saved state
const D = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
D.classes = D.classes || {}; D.lang = ['en', 'hi', 'hg'].includes(D.lang) ? D.lang : (navigator.language || '').startsWith('hi') ? 'hi' : 'en';
if (D.big == null) D.big = /OculusBrowser|Quest|Pico/i.test(navigator.userAgent); // in a headset's browser: large text from the start
let saveT = 0; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { toast('Storage full: export the results'); } }, 300); };
{ let had = false; for (const C of Object.values(D.classes)) for (const r of C.results || []) if (r && 'name' in r) { delete r.name; had = true; } // (older versions kept names sent by the apps)
  if (had) try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} } // (saved at once: the names are gone from this browser too)
const t = (k, v = {}) => { let s = W[k] ? (W[k][D.lang] || W[k].en) : k; for (const [a, b] of Object.entries(v)) s = s.split('{' + a + '}').join(b); return s; };
const L2 = (o) => (o ? o[D.lang] || (D.lang === 'hg' ? o.en : '') || o.en || '' : '');
const appName = (a) => L2(APP_NAMES[a]) || a || '';

// the list of every activity (catalog.json): loaded once; when that fails (no internet for a moment), tried again every 10 s
let CAT = null, catP = null, catT = 0;
function catLoad() {
  if (CAT) return Promise.resolve(CAT); if (catP) return catP;
  catP = fetch('catalog.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((c) => {
    CAT = c; CAT.by = {}; for (const a of APPS) { CAT.by[a] = new Map(); for (const it of c[a] || []) CAT.by[a].set(it.id, it); } catP = null; render(); return CAT;
  }).catch(() => { catP = null; clearTimeout(catT); catT = setTimeout(catLoad, 10000); return null; });
  return catP;
}
catLoad();
// (Maths Lab 360 has the Science Lab activities too, and Science Lab has some of the maths ones: look in both)
const itemOf = (app, id) => { if (!CAT || !id) return null; const base = String(id).replace(/^ch:/, ''); const a = app && CAT.by[app]; return (a && a.get(base)) || (app === 'maths' && CAT.by.science.get(base)) || (app === 'science' && CAT.by.maths.get(base)) || (!app && (CAT.by.science.get(base) || CAT.by.body.get(base))) || null; };
const titleOf = (id, fallback, app) => {
  if (!id) return fallback || ''; const ch = String(id).startsWith('ch:'); const it = itemOf(app, id);
  if (!it) return fallback || id; if (ch) return L2(it.ch) || L2(it.t); return app === 'drone' && it.ch ? `${L2(it.t)} · ${L2(it.ch)}` : L2(it.t);
};

// ------------------------------------------------------------ live state
const S = { peer: null, net: 'off', students: new Map(), tab: 'live', live: D.live !== false, frozen: null, locked: false, watching: null, resRange: 'today', inUseTries: 0, removed: {}, appF: '',
  board: null, offOnly: false, pingN: 0 }; // (Build 23: the roll number on the classroom board; only the students off track)
const RH = { ok: null, seq: 0, q: [], fail: 0, gen: 0 }; // the relay
const cls = () => (D.cur && D.classes[D.cur]) || null;
const randKey = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

function newCode() { let c; do { c = String(1000 + Math.floor(Math.random() * 9000)); } while (D.classes[c] && Date.now() - D.classes[c].last < 30 * 86400e3); return c; }
function startClass(name, want) { // (want: a code to try, for tests)
  const code = /^\d{4}$/.test(want || '') && !D.classes[want] ? want : newCode();
  D.classes[code] = { name: name || '', created: Date.now(), last: Date.now(), roster: {}, results: [], att: {}, tk: randKey() }; D.cur = code; S.fresh = code; S.target = null; save(); S.students.clear(); host(); render();
}
// the code of a class started a moment ago is taken (by another teacher's class, on PeerJS or on the relay): this class
// has nothing yet, so it simply moves to a new code. (A class opened again later keeps its code and says it is in use.)
function recode(old) {
  const C = D.classes[old]; if (D.cur !== old || S.fresh !== old || !C || C.results.length || Object.keys(C.att).length || S.students.size) return false;
  closeLinks(); delete D.classes[old]; const code = newCode(); D.classes[code] = { ...C, created: Date.now(), last: Date.now() }; D.cur = code; S.fresh = code; S.inUseTries = 0;
  save(); host(); render(); toast(t('recoded', { o: old, c: code })); return true;
}
function openClass(code) { if (!D.classes[code]) return; if (S.board) boardClose(); closeLinks(); D.cur = code; D.classes[code].last = Date.now(); save(); S.students.clear(); S.frozen = null; S.target = null; host(); render(); }
function closeLinks() { if (S.peer) { try { S.peer.destroy(); } catch (e) {} S.peer = null; } RH.gen++; RH.ok = null; RH.err = ''; RH.q = []; }

// ------------------------------------------------------------ the class's own peer: students connect to it
function loadPeer() { return window.peerjs ? Promise.resolve(window.peerjs) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../science/lib/peerjs.min.js'; s.onload = () => ok(window.peerjs); s.onerror = no; document.head.appendChild(s); }); }
function host() { const code = D.cur; if (!code) return; relayOpen(code); hostPeer(code); }
function hostPeer(code) {
  if (D.cur !== code) return; S.net = 'connecting'; renderNet();
  loadPeer().then((P) => {
    if (D.cur !== code) return;
    const peer = S.peer = new P.Peer(PREFIX + code, { config: ICE, debug: 0 });
    peer.on('open', () => { if (S.peer !== peer) return; S.net = 'ok'; S.inUseTries = 0; renderNet(); });
    peer.on('connection', (c) => { if (S.peer === peer) accept(c); });
    peer.on('disconnected', () => { if (S.peer !== peer) return; S.net = 'connecting'; renderNet(); setTimeout(() => { try { if (S.peer === peer && !peer.destroyed) peer.reconnect(); } catch (e) {} }, 2000); });
    peer.on('error', (e) => { if (S.peer !== peer) return;
      if (e.type === 'unavailable-id') { // the code is still held (this page was just reloaded) or open somewhere else
        try { peer.destroy(); } catch (x) {} S.peer = null; if (recode(code)) return;
        if (++S.inUseTries <= 4) { S.net = 'connecting'; renderNet(); setTimeout(() => hostPeer(code), 2500 * S.inUseTries); } else { S.net = 'inuse'; renderNet(); }
        return; }
      if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { S.net = 'offline'; renderNet(); setTimeout(() => { if (S.peer === peer) { try { peer.destroy(); } catch (x) {} S.peer = null; hostPeer(code); } }, 5000); } });
  }).catch(() => { S.net = 'offline'; renderNet(); setTimeout(() => hostPeer(code), 5000); });
}
function accept(c) {
  const meta = c.metadata || {}; const roll = cleanRoll(meta.roll);
  if (!roll || (S.locked && !S.students.has(roll))) { c.on('open', () => { try { c.send({ t: 'cmd', do: 'end' }); } catch (e) {} setTimeout(() => c.close(), 500); }); return; }
  c.on('open', () => {
    let s = S.students.get(roll); const old = s && s.conn; if (old && old !== c) { try { old.close(); } catch (e) {} }
    if (!s) { s = { roll, st: {}, img: null }; S.students.set(roll, s); }
    Object.assign(s, { conn: c, via: 'p2p', app: APPS.includes(meta.app) ? meta.app : s.app || '', online: true, seen: Date.now(), since: Date.now(), v: int(meta.v, 0, 99) || 0, rtt: null });
    // (a name sent by an older app version is not kept: names are typed on this page only)
    joined(s);
  });
  c.on('data', (m) => onData(roll, c, m));
  c.on('close', () => { const s = S.students.get(roll); if (s && s.conn === c) { s.conn = null; if (s.via === 'p2p') { s.online = false; tickAtt(s); } refreshStudents(); } });
  c.on('error', () => {});
}
// a student has come (either way): the welcome, attendance, and the class activity when they are in its app
function joined(s) {
  s.gone = false; const C = cls(); if (C) { const a = C.att[s.roll] || (C.att[s.roll] = { first: Date.now(), last: Date.now(), ms: 0 }); a.last = Date.now(); a.app = s.app; a.via = s.via; save(); }
  send(s, { t: 'welcome', name: (C && C.name) || '', watch: S.board === s.roll ? 700 : S.watching === s.roll ? 1500 : S.live ? 5000 : 0, big: S.board === s.roll ? 2 : S.watching === s.roll, frozen: S.frozen });
  s.waitTarget = !!S.target; refreshStudents(); // (the class activity: once the app has said where it is)
}
// the class activity for a student who has just joined: open it, unless the app is there already (a Wi-Fi drop must not
// restart it); a student in another app is reminded once to open that app
function followTarget(s) {
  const T = S.target; if (!T || !s.app || T.kind === 'eyes' || Date.now() - T.at > 3600e3) return; // (a talk: the welcome has paused the app already)
  if (S.lead && S.lead.app === T.app && S.lead.id === T.id && s.via === 'p2p' && canOpen(s, T.app, T.id)) { send(s, leadMsg()); return; } // (Build 23: the teacher is leading)
  if (T.kind === 'quiz' && canOpen(s, T.app, T.id)) { if (!(s.st && s.st.quiz && !s.st.quiz.done)) send(s, { t: 'cmd', do: 'quiz', id: T.id, app: T.app }); return; } // (Build 23: a Period Plan's quiz)
  if (s.app === T.app && (s.st || {}).act === T.id) return;
  if (!canOpen(s, T.app, T.id)) { if (s.askedFor === T.at) return; s.askedFor = T.at; }
  sendOpen1(s, T.app, T.id, T.title);
}
// a student came or went: only the student cards and the count change (the buttons above them stay, so a click on them is never lost)
function refreshStudents() { renderCount(); if (S.tab === 'live') { const g = $('#grid'); const ss = shown(); const ord = ss.map((s) => s.roll).join('|'); if (g && g.dataset.ord === ord) { for (const s of ss) renderCard(s); renderTrk(); } else renderTab(); } else if (S.tab === 'att') renderAtt(); if (S.board) boardHead(); }
const typing = () => { const a = document.activeElement; return !!(a && a.dataset && a.dataset.roster != null); };
function renderAtt() { if (!typing()) renderTab(); } // (a name being typed is never redrawn away)
function send(s, m) {
  if (!s) return false;
  if (s.via === 'relay') { if (!s.online) return false; const x = relayDown(m); if (!x) return false; relayQ(s.roll, x); return true; }
  if (!s.conn || !s.conn.open) return false;
  // a ready message goes as its number and, on the direct link, also as text in the student's own language (older app versions show only text)
  if (m.t === 'cmd' && (m.do === 'msg' || m.do === 'freeze') && PRESETS[m.p] && !m.text && !m.msg) { const tl = PRESETS[m.p][(s.st && s.st.lang) || 'en'] || PRESETS[m.p].en; m = { ...m, [m.do === 'msg' ? 'text' : 'msg']: tl }; }
  try { s.conn.send(m); return true; } catch (e) { return false; }
}
function onData(roll, c, m) { const s = S.students.get(roll); if (!s || s.conn !== c) return; handle(s, m); }
// a picture from an app: only a small JPEG/PNG/WebP made of base64 characters (nothing that could end an attribute)
const IMG_RX = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const okImg = (x) => typeof x === 'string' && x.length < 24000 && IMG_RX.test(x);
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const int = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : undefined);
// a student's status: known fields only, each of its kind (texts cut short, numbers whole and in range, yes/no)
function cleanSt(x) {
  if (!isObj(x)) return {}; const str = (v, k) => (typeof v === 'string' ? v.slice(0, k) : undefined);
  const o = { act: str(x.act, 80), title: str(x.title, 120), mode: str(x.mode, 40), step: int(x.step, 0, 999), of: int(x.of, 0, 999),
    state: typeof x.state === 'string' && /^[a-z]{1,12}$/.test(x.state) ? x.state : undefined, lang: typeof x.lang === 'string' && /^[a-z]{2}$/.test(x.lang) ? x.lang : undefined,
    vr: !!x.vr, help: !!x.help, frozen: !!x.frozen, idle: int(x.idle, 0, 3600) || undefined, away: int(x.away, 0, 2) || undefined, lead: x.lead === 1 || x.lead === true || undefined }; // (idle, away, lead: Build 23, direct link only)
  if (isObj(x.batt) && int(x.batt.l, 0, 100) !== undefined) o.batt = { l: int(x.batt.l, 0, 100), c: !!x.batt.c };
  if (isObj(x.quiz)) o.quiz = { i: int(x.quiz.i, 0, 99) || 0, n: int(x.quiz.n, 0, 99) || 0, score: int(x.quiz.score, 0, 99) || 0, done: !!x.quiz.done };
  for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o;
}
// Build 23: what an app tells the Devices tab (direct link only): a random id it made for itself, the kind of device, the
// version it has saved, how much of it is saved, the browser's own network estimate. Each field of its kind, or dropped.
const tokOf = (v, re) => (typeof v === 'string' && re.test(v) ? v : undefined);
function cleanInfo(x) {
  if (!isObj(x)) return {}; const n = isObj(x.net) ? x.net : null;
  const o = { dev: tokOf(x.dev, /^[a-z0-9]{10}$/), kind: tokOf(x.kind, /^[a-z0-9]{1,12}$/), ver: tokOf(x.ver, /^[a-z0-9]{2,16}-[a-f0-9]{6,16}$/), saved: int(x.saved, 0, 100),
    net: n ? { t: tokOf(n.t, /^[a-z]{1,12}$/), e: tokOf(n.e, /^[a-z0-9-]{1,8}$/), d: typeof n.d === 'number' && Number.isFinite(n.d) ? Math.max(0, Math.min(10000, Math.round(n.d * 10) / 10)) : undefined, r: int(n.r, 0, 60000) } : undefined };
  if (o.net) { for (const k of Object.keys(o.net)) if (o.net[k] === undefined) delete o.net[k]; if (!Object.keys(o.net).length) delete o.net; }
  for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o;
}
function handle(s, m) {
  if (!isObj(m)) return; s.seen = Date.now(); const C = cls(); const roll = s.roll;
  if (m.t === 'hello') { if (APPS.includes(m.app)) { if (s.app !== m.app) s.waitTarget = !!S.target; s.app = m.app; } s.sub = typeof m.sub === 'string' && /^[a-z]{1,12}$/.test(m.sub) ? m.sub : ''; s.v = int(m.v, 0, 99) || s.v || 0; renderCard(s); }
  else if (m.t === 'info') { s.info = cleanInfo(m); const a = C && C.att[roll]; if (a) { for (const k of ['dev', 'kind', 'ver']) if (s.info[k]) a[k] = s.info[k]; save(); } if (S.tab === 'dev') renderTab(); }
  else if (m.t === 'pong') { if (s.ping && m.n === s.ping.n) { const ms = Date.now() - s.ping.at; s.rtt = s.rtt == null ? ms : Math.round(s.rtt * 0.6 + ms * 0.4); s.ping = null; if (S.tab === 'dev') renderTab(); } }
  else if (m.t === 'st') { const was = !!(s.st && s.st.help); s.st = cleanSt(m.s); if (s.st.help && !was) { beep(); toast(`✋ ${t('roll')} ${roll}${nameOf(roll) ? ' · ' + nameOf(roll) : ''} ${t('wantsHelp')}`); }
    if (s.waitTarget) { s.waitTarget = false; followTarget(s); } if (!!s.st.help !== was && S.tab === 'live') renderTab(); else { renderCard(s); renderTrk(); } renderCount(); if (S.board === roll) boardHead(); if (S.lead) renderLead(); } // (a raised hand moves the card to the front)
  else if (m.t === 'snap') { if (okImg(m.img)) { s.img = m.img; s.imgAt = Date.now(); renderThumb(s); if (S.watching === roll) { const b = $('#bigimg'); if (b) b.src = m.img; } if (S.board === roll) boardPic(s); } }
  else if (m.t === 'res' && isObj(m.r) && C) { const r = sanitize(m.r, roll, s.app); if (!r.rid) return; // (checked first: the copy kept, shown and confirmed is the clean one)
    const had = C.results.find((x) => x.rid === r.rid); if (!had) { C.results.push(r); save(); if (S.tab === 'results') renderTab(); } send(s, { t: 'ack', rid: r.rid }); s.lastRes = had || r; renderCard(s); }
  else if (m.t === 'ask' && C && typeof m.q === 'string') { (C.asks || (C.asks = [])).push({ roll, q: m.q.slice(0, 300), found: !!m.found, at: Date.now() }); if (C.asks.length > 500) C.asks = C.asks.slice(-500); save(); if (S.tab === 'results') renderTab(); }
  else if (m.t === 'bye') { s.online = false; s.gone = true; tickAtt(s); refreshStudents(); }
}
function sanitize(r, roll, app) {
  const n = (x, hi = 1e6) => int(typeof x === 'string' && x.trim() !== '' ? +x : x, 0, hi) || 0; const str = (x, k = 400) => (typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, k) : '');
  return { rid: typeof r.rid === 'string' && /^[A-Za-z0-9_-]{4,40}$/.test(r.rid) ? r.rid : '', at: n(r.at, 9e12) || Date.now(), roll, kind: r.kind === 'quiz' ? 'quiz' : 'activity', id: str(r.id, 80), title: str(r.title, 200), app: APPS.includes(r.app) ? r.app : app || '',
    score: n(r.score), total: n(r.total), steps: n(r.steps, 999), done: n(r.done, 999), ok: !!r.ok, secs: n(r.secs, 86400), lang: typeof r.lang === 'string' && /^[a-z]{2}$/.test(r.lang) ? r.lang : '',
    stars: r.stars != null ? n(r.stars, 3) : undefined,
    items: Array.isArray(r.items) ? r.items.filter(isObj).slice(0, 40).map((i) => ({ q: str(i.q), pick: str(i.pick), right: str(i.right), ok: !!i.ok, lq: i.lq ? str(i.lq) : undefined, lpick: i.lpick ? str(i.lpick) : undefined, lright: i.lright ? str(i.lright) : undefined })) : [] };
}
// time in the class (Build 23: also per app, in VR and per day, for the lab use report; older saved classes have only ms)
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function addTime(a, s, ms, now) {
  if (!(ms > 0)) return;
  // a class saved before Build 23 has only a total: it becomes the day it was last used, so a report still counts it
  if (!a.days && a.ms > 0) { const old = a.apps || (a.app ? { [a.app]: a.ms } : {}); a.days = { [dayKey(a.last || a.first || now)]: [a.ms, a.vr || 0, { ...old }] }; if (!a.apps) a.apps = old; }
  a.ms = (a.ms || 0) + ms; a.last = now; const vr = !!(s.st && s.st.vr);
  if (s.app) (a.apps || (a.apps = {}))[s.app] = (a.apps[s.app] || 0) + ms; if (vr) a.vr = (a.vr || 0) + ms;
  const dk = dayKey(now), d = (a.days || (a.days = {}))[dk] || (a.days[dk] = [0, 0, {}]); d[0] += ms; if (vr) d[1] += ms; if (s.app) { d[2] = d[2] || {}; d[2][s.app] = (d[2][s.app] || 0) + ms; }
}
function tickAtt(s) { const C = cls(); if (!C || !s.since) return; const now = Date.now(); const a = C.att[s.roll] || (C.att[s.roll] = { first: s.since, last: now, ms: 0 }); addTime(a, s, now - s.since, now); s.since = 0; save(); }
setInterval(() => { const C = cls(); if (!C) return; const now = Date.now();
  for (const s of S.students.values()) if (s.online && s.since) { const a = C.att[s.roll]; if (a) addTime(a, s, now - s.since, now); s.since = now;
    // silent for 1.5 minutes: the direct link is dead even if it looks open (its close may never come): the student is away
    if (s.via === 'p2p' && now - s.seen > 90000) { const c = s.conn; s.conn = null; s.online = false; tickAtt(s); if (c) { try { c.close(); } catch (e) {} } } }
  save(); renderCount(); if (S.tab === 'live') refreshStudents(); if (S.tab === 'att') renderAtt(); else if (S.tab === 'dev') renderTab(); }, 10000);
// Build 23: the delay of each direct link (a ping every 15 s; an app of Build 23 or later answers at once, an older one never)
setInterval(() => { for (const s of S.students.values()) if (s.online && s.via === 'p2p' && s.conn && s.conn.open) { s.ping = { n: ++S.pingN, at: Date.now() }; send(s, { t: 'ping', n: s.ping.n }); } }, 15000);
const online = () => [...S.students.values()].filter((s) => s.online && (s.via === 'relay' || (s.conn && s.conn.open)));
const nameOf = (roll) => { const C = cls(); return (C && C.roster[roll]) || ''; };
// to everyone: each direct link gets it; the relay keeps one copy for all its students ("*"), however many there are
function broadcast(m, filter) {
  let n = 0, nr = 0; for (const s of online()) if (!filter || filter(s)) { if (s.via === 'relay' && !filter) nr++; else if (send(s, m)) n++; }
  const x = nr ? relayDown(m) : null; if (x) { relayQ('*', x); n += nr; } return n;
}
function relayQ(to, m) { RH.q.push({ to, m }); if (RH.q.length > 1000) RH.q.splice(0, RH.q.length - 1000); kickRelay(); }
function setLive(on) { S.live = on; D.live = on; save(); broadcast({ t: 'watch', every: on ? 5000 : 0 }, (s) => s.roll !== S.watching && s.roll !== S.board); render(); }

// ------------------------------------------------------------ the relay (only when the DUET STEM relay is there)
async function relayOpen(code, keepQ) {
  const g = ++RH.gen; RH.ok = null; RH.err = ''; if (!keepQ) RH.q = []; renderNet();
  if (!(await relay.available())) { if (g === RH.gen) { RH.ok = false; renderNet(); } return; }
  const C = cls(); if (!C || D.cur !== code || g !== RH.gen) return; if (!C.tk) { C.tk = randKey(); save(); }
  const r = await relay.post({ a: 'open', code, tk: C.tk }); if (g !== RH.gen) return;
  if (r && r.err === 'inuse') { if (recode(code)) return; RH.ok = false; S.net = 'inuse'; renderNet(); return; }
  RH.ok = !!(r && r.ok); RH.seq = 0; if (RH.ok) RH.opened = code; renderNet(); if (RH.ok) relayLoop(code, g); else setTimeout(() => g === RH.gen && relayOpen(code, true), 15000);
}
function kickRelay() { if (RH.wake) RH.wake(); }
// the commands waiting for the relay: up to 100 a request, and well under its 16 KB
function takeDown() { const out = []; let len = 0; while (RH.q.length && out.length < 100) { const l = JSON.stringify(RH.q[0]).length + 1; if (out.length && len + l > 12000) break; len += l; out.push(RH.q.shift()); } return out; }
async function relayLoop(code, g) {
  while (g === RH.gen && D.cur === code) {
    const C = cls(); const down = takeDown();
    const r = await relay.post({ a: 't', code, tk: C.tk, since: RH.seq, down, lock: S.locked });
    if (g !== RH.gen) return;
    if (!r) { RH.q.unshift(...down); RH.fail++; if (RH.fail >= 3 && RH.ok) { RH.ok = false; renderNet(); } await sleep(Math.min(15000, 2500 * RH.fail)); continue; }
    if (r.err === 'nocode') { RH.q.unshift(...down); relayOpen(code, true); return; } // (it had expired: open it again, same key, nothing lost)
    if (r.err === 'key') { RH.ok = false; RH.err = 'key'; renderNet(); return; } // (expired and taken by another class: say so)
    if (r.err) { RH.q.unshift(...down); await sleep(r.err === 'slow' ? 5000 : 3000); continue; } // (busy for a moment: the commands go with the next request)
    if (RH.fail || !RH.ok) { RH.fail = 0; RH.ok = true; renderNet(); }
    RH.seq = r.seq || RH.seq; const now = Date.now();
    for (const [roll, m] of r.up || []) relayMsg(roll, m);
    const ros = r.roster || {}; // each student on the relay, with the seconds since their app last asked
    for (const [roll, [app, age]] of Object.entries(ros)) { const s = S.students.get(roll), fresh = age < 25;
      if (s && s.via === 'relay') { if (fresh && !s.online) { s.online = true; s.since = now; s.seen = now; joined(s); } else if (!fresh && s.online) { s.online = false; tickAtt(s); refreshStudents(); } }
      else if (fresh && (!s || !s.online || (s.via === 'p2p' && now - (s.seen || 0) > 20000))) relayCome(roll, app); } // (a silent direct link loses to a live relay one)
    for (const s of S.students.values()) if (s.via === 'relay' && s.online && !ros[s.roll]) { s.online = false; tickAtt(s); refreshStudents(); }
    const n = [...S.students.values()].filter((s) => s.via === 'relay' && s.online).length;
    await new Promise((ok) => { RH.wake = () => { RH.wake = null; setTimeout(ok, 150); }; setTimeout(() => { RH.wake = null; ok(); }, n ? 1500 : 4000); });
  }
}
function relayCome(roll, app, hello) {
  roll = cleanRoll(roll); if (!roll) return null; let s = S.students.get(roll);
  // the direct link counts while it is alive; a hello on the relay, or a direct link silent for 12 s, means the app has moved
  if (s && s.online && s.via === 'p2p' && !hello && Date.now() - (s.seen || 0) < 12000) return null;
  if ((S.removed[roll] || 0) > Date.now()) return null; // (just removed by the teacher: their app is leaving)
  if (s && s.via === 'p2p') { const c = s.conn; s.conn = null; if (s.online) tickAtt(s); if (c) { try { c.close(); } catch (e) {} } }
  if (!s) { s = { roll, st: {}, img: null }; S.students.set(roll, s); }
  Object.assign(s, { conn: null, via: 'relay', app: APPS.includes(app) ? app : s.app || '', online: true, seen: Date.now(), since: Date.now(), img: null });
  joined(s); return s;
}
function relayMsg(roll, m) { let s = S.students.get(roll); if (!s || s.via !== 'relay' || !s.online) s = relayCome(roll, m && m.app, m && m.t === 'hello'); if (s) handle(s, m); }

// ------------------------------------------------------------ page
let tt = 0; function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 4200); }
function beep() { try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = 0.06; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.18); setTimeout(() => a.close(), 400); } catch (e) {} }
function render() {
  document.documentElement.lang = D.lang === 'hg' ? 'hi-Latn' : D.lang; /* Hinglish: Hindi in Latin letters (Build 12) */ document.body.classList.toggle('bigtext', !!D.big);
  document.querySelectorAll('#langs button').forEach((b) => b.classList.toggle('on', b.dataset.l === D.lang));
  $('#b-classes').textContent = '☰ ' + t('classes'); const bb = $('#b-big'); bb.textContent = 'A+'; bb.title = t('big'); bb.setAttribute('aria-label', t('big')); const dx = $('#dlg-x'); dx.title = t('close'); dx.setAttribute('aria-label', t('close')); bb.classList.toggle('on', !!D.big); bb.setAttribute('aria-pressed', String(!!D.big)); const lg = $('#langs'); if (lg) lg.setAttribute('aria-label', t('lang')); // (Build 12: the language group's screen-reader name too)
  const C = cls(); $('#cname').textContent = C ? (C.name || '') : '';
  const app = $('#app');
  if (!C) { app.innerHTML = setupHTML(); $('#c-name') && $('#c-name').focus(); return; }
  app.innerHTML = `<section class="codebar"><div class="code"><small>${esc(t('codeL'))}</small><b id="code">${esc(D.cur)}</b></div><p class="how">${t('how', { c: esc(D.cur) })}</p><div class="stat"><div class="net" id="net"></div><div class="net" id="rnet"></div><div class="count" id="count"></div><div class="apps" id="apps"></div></div></section>
    <div class="controls">
      <button class="btn ${S.frozen ? 'on' : ''}" data-a="eyes">${S.frozen ? '▶ ' + esc(t('resume')) : '👀 ' + esc(t('eyes'))}</button>
      <button class="btn pri" data-a="send">📤 ${esc(t('send'))}</button>
      <button class="btn" data-a="plan">⏱ ${esc(PLAN.word('plans'))}</button>
      <button class="btn ${S.lead ? 'on' : ''}" data-a="lead">🧭 ${esc(t('leadB'))}</button>
      <button class="btn" data-a="quiz">📝 ${esc(t('quiz'))}</button>
      <button class="btn" data-a="msg">💬 ${esc(t('msg'))}</button>
      <button class="btn" data-a="lang">🌐 ${esc(t('lang'))}</button>
      <button class="btn ${S.live ? 'on' : ''}" data-a="screens">🖼 ${esc(t('screens'))}</button>
      <button class="btn" data-a="board">📺 ${esc(t('boardS'))}</button>
      <button class="btn ${S.locked ? 'on' : ''}" data-a="lock">🔒 ${esc(t('lock'))}</button>
      <button class="btn bad" data-a="end">⏹ ${esc(t('end'))}</button>
    </div>
    <div id="run"></div><div id="lead"></div><div id="target"></div>
    <nav class="tabs"><button data-tab="live" class="${S.tab === 'live' ? 'on' : ''}">${esc(t('live'))}</button><button data-tab="results" class="${S.tab === 'results' ? 'on' : ''}">${esc(t('results'))}</button><button data-tab="att" class="${S.tab === 'att' ? 'on' : ''}">${esc(t('att'))}</button><button data-tab="dev" class="${S.tab === 'dev' ? 'on' : ''}">${esc(t('devs'))}</button></nav>
    <div id="tab"></div>`;
  renderNet(); renderCount(); PLAN.renderRun(); renderLead(); renderTarget(); renderTab();
}
function setupHTML() {
  const old = Object.entries(D.classes).sort((a, b) => b[1].last - a[1].last).slice(0, 12);
  return `<section class="setup"><h1>👥 ${esc(t('start'))}</h1><p style="color:var(--mute)">${esc(t('startSub'))}</p>
    <p class="appline">${APPS.map((a) => `<span>${ICON[a]} ${esc(appName(a))}</span>`).join('')}</p>
    <label for="c-name">${esc(t('cname'))}</label><input id="c-name" maxlength="60" placeholder="${esc(t('cnameP'))}">
    <div style="margin-top:16px"><button class="btn pri" data-a="create">${esc(t('go'))} ›</button></div>
    ${old.length ? `<div class="old"><b>${esc(t('older'))}</b>${old.map(([c, x]) => `<button class="btn" data-a="reopen" data-c="${esc(c)}">${esc(x.name || t('cls'))} · ${esc(c)} <span style="color:var(--mute);font-weight:500">· ${new Date(x.last).toLocaleDateString()} · ${x.results.length} ${esc(t('results'))}</span></button>`).join('')}</div>` : ''}</section>`;
}
function renderNet() {
  const el = $('#net'); if (el) { const k = S.net; el.className = 'net ' + (k === 'ok' ? 'ok' : k === 'offline' || k === 'inuse' ? 'bad' : ''); el.innerHTML = `<i></i>${esc(k === 'ok' ? t('ready') : k === 'inuse' ? t('inUse') : k === 'offline' ? t('offline') : t('connecting'))}`; }
  const rl = $('#rnet'); if (rl) { rl.className = 'net small ' + (RH.ok ? 'ok' : RH.err === 'key' ? 'bad' : ''); rl.innerHTML = RH.ok == null && !RH.err ? '' : `<i></i>${esc(RH.ok ? t('relayOn') : RH.err === 'key' ? t('relayKey') : t('relayOff'))}`; }
}
function renderCount() {
  const el = $('#count'); if (el) el.textContent = t('joined', { n: online().length });
  const ap = $('#apps'); if (ap) { const n = {}; for (const s of online()) if (s.app) n[s.app] = (n[s.app] || 0) + 1; ap.innerHTML = APPS.filter((a) => n[a]).map((a) => `<span title="${esc(appName(a))}">${ICON[a]} ${n[a]}</span>`).join(''); }
}
function renderTarget() {
  const el = $('#target'); if (!el) return; const T = S.target;
  el.innerHTML = T ? `<div class="target"><span>📌 <b>${esc(t('target'))}:</b> ${T.kind === 'eyes' ? '👀 ' + esc(T.title) : `${T.kind === 'quiz' ? '📝 ' : ''}${ICON[T.app]} ${esc(appName(T.app))} · ${esc(titleOf(T.id, T.title, T.app))} <small>(${esc(t('targetSub'))})</small>`}</span><button class="btn sm" data-a="untarget">✕ ${esc(t('clear'))}</button></div>` : '';
}
// the class activity changed: its bar, and who is on track (Build 23)
function targetChanged() { renderTarget(); refreshStudents(); }
function renderTab() { const el = $('#tab'); if (!el) return; if (S.tab === 'live') { el.innerHTML = liveHTML(); const g = $('#grid'); if (g) g.dataset.ord = shown().map((s) => s.roll).join('|'); } else if (S.tab === 'results') el.innerHTML = resultsHTML(); else if (S.tab === 'dev') { loadLatest(); el.innerHTML = devHTML(); } else el.innerHTML = attHTML(); }
const byRoll = (a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || String(a).localeCompare(String(b));
// raised hands first, then by roll number; only the app chosen above the cards (all when none)
const hand = (s) => !!(s.online && s.st && s.st.help);
const sorted = () => [...S.students.values()].sort((a, b) => hand(b) - hand(a) || byRoll(a.roll, b.roll));
const shown = () => sorted().filter((s) => (!S.appF || s.app === S.appF) && (!S.offOnly || offTrack(s)));
function liveHTML() {
  const all = [...S.students.values()]; if (!all.length) return `<div class="empty">${esc(t('none'))}</div>`;
  const n = {}; for (const s of all) if (s.app) n[s.app] = (n[s.app] || 0) + 1; if (S.appF && !n[S.appF]) S.appF = '';
  const hands = all.filter(hand).length; const apps = APPS.filter((a) => n[a]);
  const bar = `<div class="row filt">${apps.length > 1 ? `<div class="seg" role="group" aria-label="${esc(t('app'))}"><button data-a="appf" data-v="" class="${S.appF ? '' : 'on'}">${esc(t('all'))} ${all.length}</button>${apps.map((a) => `<button data-a="appf" data-v="${a}" class="${S.appF === a ? 'on' : ''}" aria-label="${esc(appName(a))} ${n[a]}">${ICON[a]} ${n[a]}</button>`).join('')}</div>` : ''}${hands ? `<button class="btn sm warn" data-a="lowerall">✋ ${esc(t('lowerAll'))} (${hands})</button>` : ''}</div>`;
  const ss = shown(); return bar + `<div id="trk">${trkHTML()}</div><div class="grid" id="grid">${ss.map(cardHTML).join('')}</div>`;
}
function stLine(s) {
  const st = s.st || {}; if (!s.online) return t('left') + ' · ' + ago(s.seen);
  if (st.act) { if (st.state === 'finished') return '✓ ' + t('finished'); if (st.of) return t('step', { i: Math.min((st.step || 0) + 1, st.of), n: st.of }) + (st.mode ? ' · ' + st.mode : ''); return st.mode || ''; }
  return st.mode ? st.mode : t('idle');
}
const ago = (ts) => { const s = Math.round((Date.now() - (ts || 0)) / 1000); return s < 60 ? `${s}s` : s < 3600 ? `${Math.round(s / 60)} min` : new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
function cardHTML(s) {
  const st = s.st || {}; const qz = st.quiz; const nm = nameOf(s.roll); const lr = s.lastRes; const who = `${t('roll')} ${s.roll}`; const why = offTrack(s);
  return `<article class="card ${st.help ? 'help' : ''} ${s.online ? '' : 'off'} ${why ? 'offtrk' : ''}" data-roll="${esc(s.roll)}">
    <div class="thumb">${okImg(s.img) && s.via !== 'relay' ? `<img src="${esc(s.img)}" alt="">` : `<span>${ICON[s.app] || '👤'}</span>`}<span class="b">${ICON[s.app] || ''} ${st.vr ? 'VR' : esc(t('screen'))}</span>${st.batt ? `<span class="b bt${st.batt.l < 20 && !st.batt.c ? ' low' : ''}"${st.batt.l < 20 && !st.batt.c ? ` title="${esc(t('lowBatt'))}"` : ''}>${st.batt.c ? '⚡' : '🔋'} ${esc(st.batt.l)}%</span>` : ''}${s.via === 'relay' ? `<span class="b rl">⇄ ${esc(t('relay'))}</span>` : ''}${st.help ? '<span class="hand">✋</span>' : ''}${st.frozen ? '<span class="frz">👀</span>' : ''}${st.lead && S.lead ? `<span class="b ld" title="${esc(t('following'))}">🧭</span>` : ''}</div>
    <div class="ci"><div class="who"><i></i>${esc(t('roll'))} ${esc(s.roll)}<span class="nm">${esc(nm)}</span></div>
      <div class="ap">${esc(appName(s.app))}${s.sub && s.sub !== s.app && s.sub !== 'science' ? ' · ' + esc(L2(SUBJ[s.sub]) || s.sub) : ''}</div>
      <div class="act">${esc(st.act ? titleOf(st.act, st.title, s.app) : st.title || '')}</div><div class="st">${esc(stLine(s))}</div>
      ${why ? `<div class="trk">⚠ ${esc(whyText(s, why))}</div>` : ''}
      ${qz ? `<div class="qz">📝 ${esc(qz.done ? t('quizD', { s: qz.score, n: qz.n }) : t('quizP', { i: Math.min(qz.i + 1, qz.n), n: qz.n, s: qz.score }))}</div>` : lr ? `<div class="qz" style="color:var(--mute)">${lr.kind === 'quiz' ? '📝' : '✓'} ${esc(titleOf(lr.id, lr.title, lr.app || s.app))}: ${esc(scTxt(lr))}</div>` : ''}</div>
    <div class="ca">${st.help ? `<button class="btn sm warn" data-a="lower">✋ ${esc(t('lower'))}</button>` : ''}${canBack(s, why) ? `<button class="btn sm pri" data-a="back1" title="${esc(t('back1'))}" aria-label="${esc(t('back1'))} · ${esc(who)}">↩ ${esc(t('back1'))}</button>` : ''}<button class="btn sm" data-a="watch" ${s.online && s.via !== 'relay' ? '' : 'disabled'} title="${esc(t('watch'))}">👁 ${esc(t('watch'))}</button><button class="btn sm" data-a="board1" ${s.online && s.via !== 'relay' ? '' : 'disabled'} title="${esc(s.via === 'relay' ? t('boardOff') : t('board'))}" aria-label="${esc(t('board'))} · ${esc(who)}">📺</button><button class="btn sm" data-a="msg1" ${s.online ? '' : 'disabled'} title="${esc(t('msg'))}" aria-label="${esc(t('msg'))} · ${esc(who)}">💬</button><button class="btn sm" data-a="send1" ${s.online ? '' : 'disabled'} title="${esc(t('send'))}" aria-label="${esc(t('send'))} · ${esc(who)}">📤</button>${QUIZ_APPS.includes(s.app) ? `<button class="btn sm" data-a="quiz1" ${s.online ? '' : 'disabled'} title="${esc(t('quiz'))}" aria-label="${esc(t('quiz'))} · ${esc(who)}">📝</button>` : ''}${s.online ? `<button class="btn sm" data-a="remove" title="${esc(t('remove'))}" aria-label="${esc(t('remove'))} · ${esc(who)}">⏏</button>` : `<button class="btn sm bad" data-a="forget" title="${esc(t('forget'))}" aria-label="${esc(t('forget'))} · ${esc(who)}">✕</button>`}</div></article>`;
}
// a card is patched part by part, and only where its text changed: a button being pressed is never replaced under the pointer
function renderCard(s) {
  if (S.tab !== 'live') return; const g = $('#grid'); if (!g) { renderTab(); return; } const el = g.querySelector(`[data-roll="${CSS.escape(s.roll)}"]`); if (!el) { renderTab(); return; }
  const tmp = document.createElement('div'); tmp.innerHTML = cardHTML(s); const nw = tmp.firstElementChild; if (el.className !== nw.className) el.className = nw.className;
  for (const sel of ['.ci', '.ca']) { const a = el.querySelector(sel), b = nw.querySelector(sel); if (a && b && a.innerHTML !== b.innerHTML) a.replaceWith(b); }
  const ta = el.querySelector('.thumb'), tb = nw.querySelector('.thumb'); // the picture stays; only the badges around it change
  if (ta && tb) { const keep = ta.querySelector('img'), img = tb.querySelector('img'); if (keep && img) { img.replaceWith(keep); } const sa = [...ta.children].filter((x) => x.tagName !== 'IMG').map((x) => x.outerHTML).join(''), sb = [...tb.children].filter((x) => x.tagName !== 'IMG').map((x) => x.outerHTML).join(''); if (sa !== sb || !!keep !== !!img) ta.replaceWith(tb); }
}
function renderThumb(s) { if (S.tab !== 'live') return; const el = document.querySelector(`[data-roll="${CSS.escape(s.roll)}"] .thumb`); if (!el) return; const im = el.querySelector('img'); if (im) im.src = s.img; else renderCard(s); }

// ------------------------------------------------------------ results and reports
function resList() { const C = cls(); if (!C) return []; const d0 = new Date(); d0.setHours(0, 0, 0, 0); return C.results.filter((r) => S.resRange === 'all' || r.at >= d0.getTime()); }
const pct = (r) => (r.kind === 'quiz' ? (r.total ? r.score / r.total : 0) : r.stars != null && r.ok ? Math.max(1, r.stars) / 3 : r.ok ? 1 : r.steps ? r.done / r.steps : 0);
const scTxt = (r) => (r.kind === 'quiz' ? `${r.score}/${r.total}` : r.stars ? '★'.repeat(r.stars) : r.ok ? '✓' : `${r.done}/${r.steps}`);
const scCls = (p) => (p >= 0.8 ? 'g' : p >= 0.5 ? 'm' : 'b');
function matrix() {
  const rs = resList(); const cols = []; const ci = new Map(); const rows = new Map();
  for (const r of rs) { const k = r.kind + '|' + (r.app || '') + '|' + r.id; if (!ci.has(k)) { ci.set(k, cols.length); cols.push({ k, kind: r.kind, id: r.id, app: r.app, title: titleOf(r.id, r.title, r.app) }); } if (!rows.has(r.roll)) rows.set(r.roll, new Map()); rows.get(r.roll).set(k, r); } // the latest result of each student per column
  const C = cls(); for (const roll of Object.keys((C && C.att) || {})) if (!rows.has(roll)) rows.set(roll, new Map());
  const order = [...rows.keys()].sort(byRoll);
  return { cols, rows, order };
}
function resultsHTML() {
  const { cols, rows, order } = matrix();
  const head = `<div class="row noprint"><div class="seg" id="range"><button data-r="today" class="${S.resRange === 'today' ? 'on' : ''}">${esc(t('today'))}</button><button data-r="all" class="${S.resRange === 'all' ? 'on' : ''}">${esc(t('allTime'))}</button></div><button class="btn sm" data-a="csv">⬇ ${esc(t('csv'))}</button><button class="btn sm" data-a="print">🖨 ${esc(t('print'))}</button></div>
    <div class="print-only"><h1 style="margin:0">${esc(t('report'))}: ${esc((cls() || {}).name || '')} · ${esc(D.cur)}</h1><p>${new Date().toLocaleString()}</p></div>`;
  if (!cols.length && !((cls() || {}).asks || []).length) return head + `<div class="empty">${esc(t('noRes'))}</div>`;
  const avg = (k) => { const v = order.map((r) => rows.get(r).get(k)).filter(Boolean); return v.length ? v.reduce((a, r) => a + pct(r), 0) / v.length : null; };
  const stAvg = (roll) => { const v = [...rows.get(roll).values()]; return v.length ? v.reduce((a, r) => a + pct(r), 0) / v.length : null; };
  const tbl = !cols.length ? '' : `<div class="mx"><table><thead><tr><th>${esc(t('roll'))}</th><th>${esc(t('name'))}</th>${cols.map((c) => `<th class="c">${c.kind === 'quiz' ? '📝' : ICON[c.app] || '🧪'} ${esc(c.title)}</th>`).join('')}<th>${esc(t('total'))}</th></tr></thead><tbody>
    ${order.map((roll) => { const m = rows.get(roll), a = stAvg(roll); return `<tr><td><b>${esc(roll)}</b></td><td>${esc(nameOf(roll))}</td>${cols.map((c) => { const r = m.get(c.k); return `<td>${r ? `<button class="sc ${scCls(pct(r))}" data-a="detail" data-rid="${esc(r.rid)}">${esc(scTxt(r))}</button>` : ''}</td>`; }).join('')}<td>${a == null ? '' : `<b>${Math.round(a * 100)}%</b>`}</td></tr>`; }).join('')}
    <tr><td colspan="2"><b>${esc(t('avg'))}</b></td>${cols.map((c) => { const a = avg(c.k); return `<td>${a == null ? '' : `<b>${Math.round(a * 100)}%</b>`}</td>`; }).join('')}<td></td></tr></tbody></table></div>`;
  // the questions most students got wrong: what to teach again
  const qs = new Map(); for (const r of resList()) if (r.kind === 'quiz') for (const it of r.items || []) { const k = it.q; const x = qs.get(k) || { q: it.q, right: it.right, n: 0, w: 0, quiz: titleOf(r.id, r.title, r.app) }; x.n++; if (!it.ok) x.w++; qs.set(k, x); }
  const miss = [...qs.values()].filter((x) => x.w > 0).sort((a, b) => b.w / b.n - a.w / a.n || b.w - a.w).slice(0, 12);
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const asks = ((cls() || {}).asks || []).filter((a) => S.resRange === 'all' || a.at >= d0.getTime()).slice(-40).reverse();
  const askH = asks.length ? `<h2>${esc(t('asked'))}</h2><ul class="ql">${asks.map((a) => `<li>${a.found ? '' : '❓ '}<b>${esc(a.q)}</b> <small style="color:var(--mute)">· ${esc(t('roll'))} ${esc(a.roll)}${nameOf(a.roll) ? ' ' + esc(nameOf(a.roll)) : ''} · ${new Date(a.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}${a.found ? '' : ' · ' + esc(t('notAns'))}</small></li>`).join('')}</ul>` : '';
  return head + tbl + askH + (miss.length ? `<h2>${esc(t('missed'))}</h2><ol class="miss">${miss.map((x) => `<li><b>${esc(x.q)}</b><br>✓ ${esc(x.right)}<br><small>${esc(x.quiz)} · ${esc(t('wrongOf', { w: x.w, n: x.n }))}</small></li>`).join('')}</ol>` : '');
}
function attHTML() {
  const C = cls(); const rolls = new Set([...Object.keys(C.att), ...S.students.keys()]); const rs = [...rolls].sort(byRoll);
  if (!rs.length) return `<div class="empty">${esc(t('none'))}</div>`;
  return `<div class="mx"><table><thead><tr><th>${esc(t('roll'))}</th><th>${esc(t('name'))}</th><th>${esc(t('first'))}</th><th>${esc(t('lastSeen'))}</th><th>${esc(t('mins'))}</th><th>${esc(t('app'))}</th><th>${esc(t('dev'))}</th><th>${esc(t('via'))}</th></tr></thead><tbody>
    ${rs.map((roll) => { const a = C.att[roll] || {}; const s = S.students.get(roll); const ms = (a.ms || 0) + (s && s.online && s.since ? Date.now() - s.since : 0); const via = (s && s.via) || a.via;
      return `<tr><td><b>${esc(roll)}</b></td><td><input data-roster="${esc(roll)}" value="${esc(nameOf(roll))}" aria-label="${esc(t('name'))} ${esc(roll)}" class="nmin"></td><td>${a.first ? new Date(a.first).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</td><td>${s && s.online ? '● ' + esc(t('live')) : a.last ? new Date(a.last).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</td><td>${Math.round(ms / 60000)}</td><td>${esc(appName((s && s.app) || a.app))}</td><td>${s && s.st ? (s.st.vr ? 'VR' : esc(t('screen'))) : ''}</td><td>${via ? esc(via === 'relay' ? t('relay') : t('direct')) : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function csv() {
  const rows = [['date', 'time', 'class', 'code', 'roll', 'name', 'app', 'kind', 'id', 'title', 'score', 'total', 'percent', 'stars', 'seconds', 'language']];
  const C = cls(); for (const r of resList()) { const d = new Date(r.at); rows.push([d.toLocaleDateString(), d.toLocaleTimeString(), C.name || '', D.cur, r.roll, nameOf(r.roll), r.app, r.kind, r.id, titleOf(r.id, r.title, r.app), r.kind === 'quiz' ? r.score : r.done, r.kind === 'quiz' ? r.total : r.steps, Math.round(pct(r) * 100), r.stars ?? '', r.secs, r.lang]); }
  download(`duet-class-${D.cur}-${new Date().toISOString().slice(0, 10)}.csv`, rows); // (Build 23: a cell that starts like a formula is kept as text)
}

// ------------------------------------------------------------ Build 23: On track – who is not in the class activity
// The class activity is what "Send to activity" or the running Period Plan chose (S.target). A student is off track when
// in another app, somewhere else in the app, not touching anything for 2 minutes, with the app in the background or the
// headset off the face (those two: direct link only), or when the app has gone silent (headset off or asleep).
const SIGNAL_MS = 25000;
function offTrack(s) {
  const st = s.st || {}; if (!s.online) return s.gone ? 'gone' : 'sleep';
  if (s.via === 'p2p' && Date.now() - (s.seen || 0) > SIGNAL_MS) return st.away ? 'away' : 'sleep'; // (an app in the background may go quiet: it said so first)
  if (!s.app || st.frozen) return '';
  if (st.away) return 'away';
  const T = S.target;
  if (T && T.kind !== 'eyes' && Date.now() - T.at < 3600e3) {
    if (T.app !== s.app && !canOpen(s, T.app, T.id)) return 'app';
    const base = String(T.id || '').replace(/^ch:/, '');
    if (T.kind === 'quiz' ? !(st.quiz && !st.quiz.done) && st.act !== base : base && st.act !== base) return 'act';
  }
  if ((st.idle || 0) >= 120) return 'idle';
  return '';
}
function whyText(s, why) {
  if (why === 'app') return t('trkApp', { a: appName(s.app) }); if (why === 'act') return t('trkAct'); if (why === 'idle') return t('trkIdle', { m: Math.floor(((s.st || {}).idle || 0) / 60) });
  if (why === 'away') return t('trkAway'); if (why === 'sleep') return t('trkSleep'); return t('left');
}
// a student off track who can be reached: brought back to the class activity, or (in the right place but idle or in the
// background) asked to come back – that call goes on the direct link only, an older app simply ignores it
const canBack = (s, why) => !!why && s.online && why !== 'sleep' && why !== 'gone' && ((why === 'app' || why === 'act') ? !!S.target : s.via === 'p2p');
function bringBack(s) {
  const why = offTrack(s); if (!canBack(s, why)) return ''; const T = S.target;
  if (T && (why === 'app' || why === 'act')) {
    if (T.kind === 'quiz' && canOpen(s, T.app, T.id)) return send(s, { t: 'cmd', do: 'quiz', id: T.id, app: T.app }) ? 'open' : '';
    return sendOpen1(s, T.app, T.id, T.title);
  }
  return send(s, { t: 'cmd', do: 'nudge' }) ? 'nudge' : '';
}
function bringAll() {
  let n = 0, m = 0, k = 0; for (const s of S.students.values()) { const r = bringBack(s); if (r === 'open') n++; else if (r === 'ask') m++; else if (r === 'nudge') k++; }
  if (!n && !m && !k) toast(t('nobody')); else toast([n ? t('backN', { n }) : '', m ? t('askedApp', { m, a: appName(S.target && S.target.app) }) : '', k ? t('nudge', { n: k }) : ''].filter(Boolean).join(' · '));
  refreshStudents();
}
function trkHTML() {
  const all = [...S.students.values()]; if (!all.length) return '';
  let on = 0; const off = []; for (const s of all) { const w = offTrack(s); if (w) off.push([s, w]); else if (s.online) on++; }
  if (!S.target && !off.length) return '';
  const relay = all.some((s) => s.online && s.via === 'relay'); const any = off.some(([s, w]) => canBack(s, w));
  return `<div class="trkbar" role="status"><span class="ok">✓ ${esc(t('onT', { n: on }))}</span>${off.length ? `<span class="bad">⚠ ${esc(t('offT', { n: off.length }))}</span>` : `<span class="mute">${esc(t('trkNone'))}</span>`}
    <button class="btn sm ${S.offOnly ? 'on' : ''}" data-a="offonly" aria-pressed="${S.offOnly}">${esc(t('offOnly'))}</button>${any ? `<button class="btn sm pri" data-a="allback">↩ ${esc(t('allBack'))}</button>` : ''}
    ${off.some(([, w]) => w === 'sleep') ? `<small class="mute">${esc(t('trkWake'))}</small>` : ''}${relay ? `<small class="mute">⇄ ${esc(t('trkRelay'))}</small>` : ''}</div>`;
}
function renderTrk() { const el = $('#trk'); if (!el || S.tab !== 'live') return; const h = trkHTML(); if (el.innerHTML !== h && !el.contains(document.activeElement)) el.innerHTML = h; else if (el.innerHTML !== h) { const keep = document.activeElement && document.activeElement.dataset.a; el.innerHTML = h; const b = keep && el.querySelector(`[data-a="${keep}"]`); if (b) b.focus(); } }

// ------------------------------------------------------------ Build 23: one headset on the classroom board
// The live picture of one roll number, as large as the screen (a 65"/75" panel), faster than the small pictures (every
// 0.7 s instead of 5 s; up to 640×360, each picture still under 16 000 characters). Direct link only: the relay never
// carries a picture. The board shows the roll number, the app and the activity – never a name.
const boardList = () => sorted().filter((s) => s.online && s.via === 'p2p' && s.conn && s.conn.open);
function watchBack(roll) { const s = S.students.get(roll); if (s) send(s, { t: 'watch', every: S.watching === roll ? 1500 : S.live ? 5000 : 0, big: S.watching === roll }); }
function boardOpen(roll) {
  const list = boardList(); if (!roll) roll = (list[0] || {}).roll; const s = roll && S.students.get(roll);
  if (!s) { toast(t('boardNone')); return; } if (s.via === 'relay') { toast(t('boardOff')); return; }
  if (S.board && S.board !== roll) watchBack(S.board);
  S.board = roll; S.boardF = { n: 0, t0: Date.now(), last: 0, max: 0 }; send(s, { t: 'watch', every: 700, big: 2 });
  let el = $('#board');
  if (!el) {
    el = document.createElement('div'); el.id = 'board'; el.className = 'board'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el);
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (!b) return; const a = b.dataset.b; if (a === 'close') boardClose(); else if (a === 'prev' || a === 'next') boardStep(a === 'next' ? 1 : -1); else if (a === 'cycle') { S.boardCycle = !S.boardCycle; boardHead(); } });
    try { if (document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* not allowed here */ }
  }
  el.innerHTML = `<div class="bh"><div class="bw" id="bwho"></div><div class="bt" id="bwhat"></div><div class="br" id="brate"></div>
    <div class="bb"><button class="btn" data-b="prev" aria-label="${esc(t('prev'))}" title="${esc(t('prev'))}">◀</button><button class="btn" data-b="next" aria-label="${esc(t('next'))}" title="${esc(t('next'))}">▶</button><button class="btn" data-b="cycle" id="bcyc" aria-pressed="false">⟳ ${esc(t('cycle'))}</button><button class="btn" data-b="close" aria-label="${esc(t('close'))}" title="${esc(t('close'))}">✕</button></div></div>
    <div class="bimg"><img id="boardimg" alt=""><p id="bwait">${esc(t('boardWait'))}</p></div>`;
  if (okImg(s.img)) boardPic(s, true); boardHead();
}
function boardPic(s, first) {
  const im = $('#boardimg'); if (!im) return; im.src = s.img; const w = $('#bwait'); if (w) w.hidden = true;
  if (first) return; const F = S.boardF; F.n++; F.last = Date.now(); F.max = Math.max(F.max, s.img.length); boardHead();
}
function boardHead() {
  const s = S.board && S.students.get(S.board); if (!s || !$('#board')) return; const st = s.st || {};
  const who = $('#bwho'), what = $('#bwhat'), rate = $('#brate'), cy = $('#bcyc');
  if (who) who.textContent = `${t('roll')} ${s.roll}`; // (the roll number only: the board is seen by the whole class)
  if (what) what.textContent = `${ICON[s.app] || ''} ${appName(s.app)} · ${titleOf(st.act, st.title, s.app) || ''} · ${s.online ? stLine(s) : t('trkSleep')}`;
  const F = S.boardF || { n: 0, t0: Date.now() }; const secs = Math.max(1, (Date.now() - F.t0) / 1000);
  if (rate) rate.textContent = F.n > 1 ? t('perSec', { n: (F.n / secs).toFixed(1) }) + ` · ≤ ${((F.max || 0) / 1000).toFixed(1)}k` + (s.v && s.v < 3 ? ' · ' + t('oldApp') : '') : '';
  if (cy) { cy.classList.toggle('on', !!S.boardCycle); cy.setAttribute('aria-pressed', String(!!S.boardCycle)); }
}
function boardStep(d) { const list = boardList(); if (!list.length) return; const i = list.findIndex((x) => x.roll === S.board); boardOpen(list[(i + d + list.length) % list.length].roll); }
function boardClose() {
  const r = S.board; S.board = null; S.boardCycle = false; if (r) watchBack(r); const el = $('#board'); if (el) el.remove();
  try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* none */ }
}
setInterval(() => { if (!S.board) return; if (S.boardCycle && Date.now() - S.boardF.t0 > 20000) boardStep(1); else boardHead(); }, 1000);
document.addEventListener('keydown', (e) => { if (!S.board) return; if (e.key === 'Escape') boardClose(); else if (e.key === 'ArrowRight') boardStep(1); else if (e.key === 'ArrowLeft') boardStep(-1); });

// ------------------------------------------------------------ Build 23: the Devices tab and the lab use report
// Each device of the class: its kind, a random id the app made for itself (never a name or a serial number), the app and
// whether it has the newest version saved, battery, the link (direct with its delay, or relay), VR or screen, the minutes
// in this class. The newest versions come from the website itself (the first bytes of each app's offline list).
const VER_DIR = { sl360: 'science', ml360: 'maths', pl360: 'physics', cl360: 'chemistry', bl360: 'biology', hb360: 'body', dsim: 'drone', rl360: 'robotics', solarsystem: 'space' };
const LATEST = {}; let latestAt = 0;
function loadLatest() {
  if (Date.now() - latestAt < 300000) return; latestAt = Date.now();
  for (const [pre, dir] of Object.entries(VER_DIR)) {
    fetch(dir === 'space' ? '../space/sw.js' : `../${dir}/offline.json`, { cache: 'no-cache', headers: { Range: 'bytes=0-1023' } }).then((r) => (r.ok ? r.text() : '')).then((tx) => {
      const m = tx.slice(0, 4096).match(dir === 'space' ? /const VERSION="([a-z0-9]{2,16}-[a-f0-9]{6,16})"/ : /"v":"([a-z0-9]{2,16}-[a-f0-9]{6,16})"/);
      if (m && LATEST[pre] !== m[1]) { LATEST[pre] = m[1]; if (S.tab === 'dev') renderTab(); }
    }).catch(() => {});
  }
}
// k: ok · wait (a newer version is published) · old (an app from before Build 23) · save (still saving for offline) · unk
function verState(v, ver, saved) {
  if (v && v < 3) return { k: 'old', txt: t('updOld') };
  if (!ver) return { k: 'unk', txt: t('unknownV') };
  const latest = LATEST[ver.split('-')[0]];
  if (latest && latest !== ver) return { k: 'wait', txt: t('updWait') };
  if (saved != null && saved < 100) return { k: 'save', txt: t('saving', { n: saved }) };
  return { k: latest ? 'ok' : 'unk', txt: latest ? t('upToDate') : ver };
}
function devRows() {
  const C = cls(); if (!C) return []; const rolls = new Set([...Object.keys(C.att), ...S.students.keys()]);
  return [...rolls].sort(byRoll).map((roll) => {
    const a = C.att[roll] || {}, s = S.students.get(roll), info = (s && s.info) || {};
    const ms = (a.ms || 0) + (s && s.online && s.since ? Date.now() - s.since : 0);
    return { roll, s, a, dev: info.dev || a.dev || '', kind: info.kind || a.kind || '', ver: info.ver || a.ver || '', saved: info.saved, v: (s && s.v) || 0, app: (s && s.app) || a.app || '', ms, vr: a.vr || 0, net: info.net, online: !!(s && s.online) };
  });
}
const kindName = (k) => (k && W['K_' + k] ? t('K_' + k) : '');
function netTxt(r) {
  const s = r.s; if (!s || !s.online) return ''; if (s.via === 'relay') return '⇄ ' + t('relay');
  const n = r.net; const est = n ? [n.t, n.e, n.d != null ? n.d + ' Mb/s' : ''].filter(Boolean).join(' ') : '';
  return `${t('direct')}${s.rtt != null ? ' · ' + t('delay', { n: s.rtt }) : ''}${est ? ` · ${t('est')}: ${est}` : ''}`;
}
function devHTML() {
  const rows = devRows(); if (!rows.length) return `<div class="empty">${esc(t('noDev'))}</div>`;
  const vs = rows.map((r) => verState(r.v, r.ver, r.saved)); const upd = vs.filter((v) => v.k === 'old' || v.k === 'wait').length;
  const low = rows.filter((r) => r.online && r.s.st && r.s.st.batt && r.s.st.batt.l < 20 && !r.s.st.batt.c).length;
  const ndev = new Set(rows.map((r) => r.dev || 'roll:' + r.roll)).size;
  const head = `<div class="row noprint"><div class="seg" id="range"><button data-r="today" class="${S.resRange === 'today' ? 'on' : ''}">${esc(t('today'))}</button><button data-r="all" class="${S.resRange === 'all' ? 'on' : ''}">${esc(t('allTime'))}</button></div>
    <span class="chip">📱 ${esc(t('devN', { n: ndev }))}</span>${upd ? `<span class="chip warn">⬆ ${esc(t('updN', { n: upd }))}</span>` : ''}${low ? `<span class="chip bad">🔋 ${esc(t('lowN', { n: low }))}</span>` : ''}
    <button class="btn sm" data-a="ucsv">⬇ ${esc(t('usageCsv'))}</button><button class="btn sm" data-a="uprint">🖨 ${esc(t('usage'))}</button></div>`;
  const tbl = `<div class="mx noprint"><table class="devt"><thead><tr><th>${esc(t('roll'))}</th><th>${esc(t('devT'))}</th><th>${esc(t('app'))}</th><th>${esc(t('ver'))}</th><th>${esc(t('batt'))}</th><th>${esc(t('net'))}</th><th>VR</th><th>${esc(t('used'))}</th><th>${esc(t('lastSeen'))}</th></tr></thead><tbody>
    ${rows.map((r, i) => { const st = (r.s && r.s.st) || {}, b = r.online && st.batt, v = vs[i];
      return `<tr class="${r.online ? '' : 'off'}" data-roll="${esc(r.roll)}"><td><b>${esc(r.roll)}</b></td><td>${esc(kindName(r.kind))}${r.dev ? ` <code title="${esc(t('idNote'))}">#${esc(r.dev.slice(-4))}</code>` : ''}</td><td>${ICON[r.app] || ''} ${esc(appName(r.app))}</td>
        <td><span class="vs ${v.k}" title="${esc(v.k === 'old' || v.k === 'wait' ? t('updStore') : r.ver)}">${esc(v.txt)}</span></td>
        <td>${b ? `<span class="${b.l < 20 && !b.c ? 'lowb' : ''}">${b.c ? '⚡' : '🔋'} ${esc(b.l)}%</span>` : ''}</td><td class="nt">${esc(netTxt(r))}</td><td>${r.online ? (st.vr ? 'VR' : esc(t('screen'))) : ''}</td>
        <td>${Math.round(r.ms / 60000)}</td><td>${r.online ? '● ' + esc(t('live')) : r.a.last ? esc(new Date(r.a.last).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : ''}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="mute small noprint">📶 ${esc(t('wifiNote'))}</p><p class="mute small noprint">🔒 ${esc(t('idNote'))}</p>`;
  return head + tbl + usageHTML();
}
// the lab use report (proof of use for a CSR lab): per student and day, from this browser's own records
function usageData() {
  const C = cls(); if (!C) return null; const today = dayKey(Date.now()); const all = S.resRange === 'all';
  const rows = []; const tot = { ms: 0, vr: 0, apps: {}, fin: 0, days: new Set(), devs: new Set(), rolls: new Set() };
  const fin = {}; for (const r of resList()) if (r.kind !== 'quiz' ? r.ok : true) { const k = r.roll + '|' + dayKey(r.at); fin[k] = (fin[k] || 0) + 1; }
  for (const [roll, a] of Object.entries(C.att).sort((x, y) => byRoll(x[0], y[0]))) {
    // older records (before Build 23) have only a total: it counts for the day the student was last seen
    const days = a.days && Object.keys(a.days).length ? a.days : { [dayKey(a.last || a.first || Date.now())]: [a.ms || 0, a.vr || 0, a.apps || (a.app ? { [a.app]: a.ms || 0 } : {})] };
    for (const [dk, d] of Object.entries(days)) { if (!all && dk !== today) continue; const [ms, vr, apps = {}] = d; if (!ms) continue;
      const f = fin[roll + '|' + dk] || 0; rows.push({ day: dk, roll, name: nameOf(roll), dev: a.dev || '', kind: a.kind || '', ms, vr, apps, fin: f });
      tot.ms += ms; tot.vr += vr; tot.fin += f; tot.days.add(dk); tot.rolls.add(roll); tot.devs.add(a.dev || 'roll:' + roll); for (const [ap, x] of Object.entries(apps)) tot.apps[ap] = (tot.apps[ap] || 0) + x; }
  }
  return { C, rows, tot };
}
const mins = (ms) => Math.round((ms || 0) / 60000);
function usageHTML() {
  const U = usageData(); if (!U) return ''; const { C, rows, tot } = U; const n = tot.rolls.size;
  const days = [...tot.days].sort(); const span = days.length ? (days[0] === days[days.length - 1] ? days[0] : `${days[0]} – ${days[days.length - 1]}`) : '';
  return `<section class="print-only usage"><h1>${esc(t('usage'))}: ${esc(C.name || '')} · ${esc(D.cur)}</h1><p>${esc(t('range'))}: ${esc(span)} · ${new Date().toLocaleString()}</p>
    <table class="sum"><tbody><tr><th>${esc(t('students'))}</th><td>${n}</td><th>${esc(t('devs'))}</th><td>${tot.devs.size}</td><th>${esc(t('days'))}</th><td>${tot.days.size}</td></tr>
    <tr><th>${esc(t('totalMin'))}</th><td>${mins(tot.ms)}</td><th>${esc(t('vrMin'))}</th><td>${mins(tot.vr)}</td><th>${esc(t('avgMin'))}</th><td>${n ? mins(tot.ms / n) : 0}</td></tr>
    <tr><th>${esc(t('finishedN'))}</th><td>${tot.fin}</td><th>${esc(t('perApp'))}</th><td colspan="3">${APPS.filter((a) => tot.apps[a]).map((a) => `${ICON[a]} ${esc(appName(a))} ${mins(tot.apps[a])}`).join(' · ')}</td></tr></tbody></table>
    <table><thead><tr><th>${esc(t('range'))}</th><th>${esc(t('roll'))}</th><th>${esc(t('name'))}</th><th>${esc(t('devT'))}</th><th>${esc(t('used'))}</th><th>${esc(t('vrMin'))}</th><th>${esc(t('perApp'))}</th><th>${esc(t('finishedN'))}</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${esc(r.day)}</td><td>${esc(r.roll)}</td><td>${esc(r.name)}</td><td>${esc(kindName(r.kind))}${r.dev ? ' #' + esc(r.dev.slice(-4)) : ''}</td><td>${mins(r.ms)}</td><td>${mins(r.vr)}</td><td>${APPS.filter((a) => r.apps[a]).map((a) => `${ICON[a]} ${mins(r.apps[a])}`).join(' ')}</td><td>${r.fin}</td></tr>`).join('')}</tbody></table>
    <p class="small">${esc(t('proof'))}</p></section>`;
}
// a cell that a spreadsheet would run as a formula (=, +, -, @ first) is kept as text
const csvCell = (x) => { let s = String(x ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function download(name, rows) {
  const txt = '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function usageCsv() {
  const U = usageData(); if (!U) return; const { C, rows } = U;
  const out = [['date', 'class', 'code', 'roll', 'name', 'device_id', 'device_kind', 'minutes', 'vr_minutes', ...APPS.map((a) => a + '_minutes'), 'activities_finished']];
  for (const r of rows) out.push([r.day, C.name || '', D.cur, r.roll, r.name, r.dev, r.kind, mins(r.ms), mins(r.vr), ...APPS.map((a) => mins(r.apps[a])), r.fin]);
  download(`duet-lab-use-${D.cur}-${new Date().toISOString().slice(0, 10)}.csv`, out); return out;
}


// ------------------------------------------------------------ Build 23: Lead the way – every student follows the teacher
// The teacher picks a step (Science, Maths, Human Body journeys and labs, Robotics lessons), a part (Human Body) or a place
// (Space Lab) inside the class activity; each app on the direct link goes there and shows that the teacher is leading
// (Science / Maths: an orange arrow over the item the step uses). "End leading" gives every student the controls back.
// Through the relay only the activity goes (the relay carries no new kinds of message). Drone Simulator: not available.
const LEAD_STEPS = ['science', 'maths', 'robotics'];
const leadMsg = () => { const L0 = S.lead; const m = { t: 'cmd', do: 'follow', app: L0.app, id: L0.id }; if (Number.isInteger(L0.step)) m.step = L0.step; if (L0.pt) m.pt = L0.pt; return m; };
function leadGo(L0) {
  if (!L0 || !L0.app || !L0.id) return; S.lead = { app: L0.app, id: L0.id, step: Number.isInteger(L0.step) ? L0.step : undefined, pt: L0.pt || undefined, at: Date.now() };
  if (!S.target || S.target.app !== L0.app || S.target.id !== L0.id) { S.target = { app: L0.app, id: L0.id, title: titleOf(L0.id, L0.id, L0.app), at: Date.now() }; }
  let n = 0, m = 0; const at = Date.now();
  for (const s of online()) {
    if (canOpen(s, L0.app, L0.id)) { if (s.via === 'p2p' ? send(s, leadMsg()) : (s.st || {}).act === L0.id || send(s, { t: 'cmd', do: 'open', id: L0.id, app: L0.app })) n++; }
    else if (s.askedFor !== S.target.at && sendOpen1(s, L0.app, L0.id, S.target.title) === 'ask') { m++; s.askedFor = S.target.at; }
  }
  void at; toast(t('opened', { n }) + (m ? ' · ' + t('askedApp', { m, a: appName(L0.app) }) : '')); render();
}
function leadStop() { if (!S.lead) return; S.lead = null; broadcast({ t: 'cmd', do: 'unfollow' }); render(); }
function leadSteps() { const L0 = S.lead || S.target; let n = 0; for (const s of online()) if (s.st && s.st.act === String(L0.id).replace(/^ch:/, '') && s.st.of) n = Math.max(n, s.st.of); return n || 10; }
function renderLead() {
  const el = $('#lead'); if (!el) return; const L0 = S.lead; if (!L0) { el.innerHTML = ''; return; }
  const part = L0.pt && ((itemOf(L0.app, L0.id) || {}).p || []).find((x) => x[0] === L0.pt); const pn = part ? (D.lang === 'hi' ? part[2] : D.lang === 'hg' ? part[3] : part[1]) : '';
  const steps = Number.isInteger(L0.step); const n = [...S.students.values()].filter((s) => s.online && s.st && s.st.lead).length;
  el.innerHTML = `<div class="runbar lead"><span class="rt">🧭</span><div class="ri"><b>${esc(t('leading'))}: ${ICON[L0.app] || ''} ${esc(appName(L0.app))} · ${esc(titleOf(L0.id, L0.id, L0.app))}</b>${steps ? ' · ' + esc(t('stepN', { n: L0.step + 1 })) : ''}${pn ? ' · ' + esc(pn) : ''}<small>🧭 ${n} ${esc(t('following'))}</small></div>
    <div class="rb">${steps ? `<button class="btn sm" data-a="ld-prev" ${L0.step > 0 ? '' : 'disabled'}>◀ ${esc(t('prev'))}</button><button class="btn sm pri" data-a="ld-next">${esc(t('next'))} ▶</button>` : ''}<button class="btn sm bad" data-a="ld-end">■ ${esc(t('leadEnd'))}</button></div></div>`;
}
function leadDlg() {
  const T = S.target; if (!T || T.kind === 'eyes' || !T.app) { openDlg('🧭 ' + t('leadH'), `<p>${esc(t('leadNone'))}</p><p class="mute small">${esc(t('leadHow'))}</p><button class="btn pri" data-x="send">📤 ${esc(t('send'))}</button>`, (x) => { if (x === 'send') picker('open'); }); return; }
  const it = itemOf(T.app, T.id) || {}; const base = String(T.id).replace(/^ch:/, ''); const nr = online().filter((s) => s.via === 'relay').length;
  let body = `<p><b>${ICON[T.app] || ''} ${esc(appName(T.app))} · ${esc(titleOf(T.id, T.title, T.app))}</b></p>`;
  if (T.app === 'drone') body += `<p class="warnline">${esc(t('leadNo'))}</p>`;
  else {
    body += `<button class="btn" data-x="only">🧭 ${esc(t('leadOnly'))}</button>`;
    const stepsOK = LEAD_STEPS.includes(T.app) || (T.app === 'body' && /^(journey|lab):/.test(base));
    if (stepsOK) { const n = leadSteps(); body += `<div class="chh">${esc(t('leadSteps'))}</div><div class="chips">${Array.from({ length: n }, (_, i) => `<button data-x="step" data-i="${i}" class="${S.lead && S.lead.step === i ? 'on' : ''}">${esc(t('stepN', { n: i + 1 }))}</button>`).join('')}</div>`; }
    if (T.app === 'body' && it.p && it.p.length) body += `<div class="chh">${esc(t('leadParts'))}</div><div class="chips">${it.p.map((x) => `<button data-x="part" data-v="${esc(x[0])}">${esc(D.lang === 'hi' ? x[2] : D.lang === 'hg' ? x[3] : x[1])}</button>`).join('')}</div>`;
    if (T.app === 'space' && CAT) body += `<div class="chh">${esc(t('leadPlaces'))}</div><div class="chips">${(CAT.space || []).map((x) => `<button data-x="place" data-v="${esc(x.id)}" class="${x.id === T.id ? 'on' : ''}">${esc(L2(x.t))}</button>`).join('')}</div>`;
    if (nr) body += `<p class="warnline">⇄ ${esc(t('leadRelay'))}</p>`;
  }
  body += `<p class="mute small">${esc(t('leadHow'))}</p>${S.lead ? `<button class="btn bad" data-x="end">■ ${esc(t('leadEnd'))}</button>` : ''}`;
  openDlg('🧭 ' + t('leadH'), body, (x, b) => {
    if (x === 'only') leadGo({ app: T.app, id: T.id }); else if (x === 'step') leadGo({ app: T.app, id: T.id, step: +b.dataset.i });
    else if (x === 'part') leadGo({ app: 'body', id: T.id, pt: b.dataset.v }); else if (x === 'place') leadGo({ app: 'space', id: b.dataset.v });
    else if (x === 'end') leadStop(); else return; closeDlg();
  });
}
// ------------------------------------------------------------ dialogs
const dlg = $('#dlg');
function openDlg(h, body, onClick) { $('#dlg-h').textContent = h; $('#dlg-b').innerHTML = body; dlg._click = onClick; dlg._input = null; dlg._picker = null; if (!dlg.open) dlg.showModal(); }
function closeDlg() { if (dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { if (dlg.open) return; /* (the close event comes a moment later: another dialog may be open by then) */ if (S.watching) { const s = S.students.get(S.watching); send(s, { t: 'watch', every: S.live ? 5000 : 0 }); S.watching = null; } dlg._click = null; });
$('#dlg-x').onclick = closeDlg;
$('#dlg-b').addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (b && dlg._click) dlg._click(b.dataset.x, b, e); });
$('#dlg-b').addEventListener('input', (e) => { if (e.target.id === 'q' && dlg._input) dlg._input(e.target.value); });
const targets = (roll) => (roll ? [S.students.get(roll)].filter(Boolean) : online());
const relayCount = (list) => list.filter((s) => s.via === 'relay').length;

// pick an activity (to open it or to quiz on it). Open: any app (students in other apps get "open this app");
// quiz: the apps with quizzes.
// Build 23: 'pick' / 'qpick' choose an activity (or a quiz) for a Period Plan step: onPick(app, id) instead of sending it
function picker(mode, roll, onPick) {
  const qz = mode === 'quiz' || mode === 'qpick', pick = mode === 'pick' || mode === 'qpick';
  const list = targets(roll); const apps = qz ? QUIZ_APPS : APPS;
  const counts = {}; for (const s of list) if (s.app) counts[s.app] = (counts[s.app] || 0) + 1;
  let app = (roll && apps.includes((S.students.get(roll) || {}).app) && S.students.get(roll).app) || [...apps].sort((a, b) => (counts[b] || 0) - (counts[a] || 0))[0];
  if (!counts[app] && S.lastApp && apps.includes(S.lastApp)) app = S.lastApp;
  let q = '', sub = 'all', cl = 0;
  const groupOf = (i) => (i.ch && (app === 'science' || app === 'maths') ? `${t('cls')} ${i.c} · ${L2(i.ch)}` : app === 'drone' ? L2(i.ch) : app === 'robotics' ? (i.c && sub === 'all' ? t('courseOf', { c: i.c }) : L2(KIND[i.g]) || i.g || '') : L2(KIND[i.k]) || '');
  const me = {}; const draw = (listOnly) => {
    if (!CAT) { $('#dlg-b').innerHTML = '…'; catLoad().then((c) => { if (c && dlg.open && dlg._picker === me) draw(); }); return; } // (loaded again if it failed before)
    const items = CAT[app] || []; const subKey = (i) => (app === 'robotics' ? 'g:' + (i.g || '') : i.s || i.k);
    const subs = app === 'drone' ? [] : [...new Set(items.map(subKey))].filter(Boolean); const clss = [...new Set(items.map((i) => i.c).filter(Boolean))].sort((a, b) => a - b);
    const ql = q.toLowerCase();
    let shown = items.filter((i) => (sub === 'all' || subKey(i) === sub) && (!cl || i.c === cl) && (!ql || (L2(i.t) + ' ' + (i.t.en || '') + ' ' + L2(i.ch) + ' ' + i.id).toLowerCase().includes(ql)) && (!qz || (app === 'body' ? i.k === 'sys' || i.k === 'lab' || i.k === 'split' : i.v > 0)));
    let more = 0; if (app === 'robotics' && !ql && sub === 'all') { const all = shown.length; shown = shown.filter((i) => i.c || i.g !== 'bank'); more = all; } // the project bank (thousands): found by search
    const groups = new Map(); for (const i of shown.slice(0, 400)) { const g = groupOf(i); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(i); }
    const gl = [...groups.entries()]; if (app === 'robotics') gl.sort((a, b) => (a[1][0].c || 99) - (b[1][0].c || 99));
    const listH = gl.map(([g, is]) => `<div class="chh">${esc(g)}${qz && is[0].ch && app !== 'body' ? ` <button class="btn sm" data-x="chq" data-id="${esc(is[0].id)}">📝 ${esc(t('chQuiz'))}</button>` : ''}</div>${is.map((i) => `<div class="it"><div class="t">${esc(L2(i.t))}${i.s ? `<small>${esc(L2(SUBJ[i.s]))}</small>` : i.g === 1 ? `<small>🎮 ${esc(t('game'))}</small>` : ''}</div><button class="btn sm ${qz ? '' : 'pri'}" data-x="${qz ? 'q1' : 'o1'}" data-id="${esc(i.id)}">${pick ? '＋ ' + esc(PLAN.word('add')) : qz ? '📝 ' + esc(t('quiz')) : esc(t('open')) + ' ›'}</button></div>`).join('')}`).join('')
      + (more > shown.length ? `<p class="mute">🔎 ${esc(t('more', { n: more }))}</p>` : '');
    if (listOnly && $('#items')) { $('#items').innerHTML = listH; return; }
    const others = list.filter((s) => s.app && s.app !== app && !(app === 'science' && s.app === 'maths') && !(app === 'maths' && s.app === 'science')).length;
    $('#dlg-b').innerHTML = `${mode === 'quiz' ? `<button class="btn pri wide" data-x="cur">📝 ${esc(t('quizCur'))}</button><p class="mute center">${esc(t('quizOr'))}</p>` : ''}${pick ? `<button class="btn sm" data-x="pback">‹ ${esc(PLAN.word('cancel'))}</button>` : ''}
      <div class="chips apps">${apps.map((a) => `<button data-x="app" data-v="${a}" class="${a === app ? 'on' : ''}">${ICON[a]} ${esc(appName(a))}${counts[a] ? ` <b>${counts[a]}</b>` : ''}</button>`).join('')}</div>
      <input type="search" id="q" placeholder="${esc(t('search'))}" value="${esc(q)}" aria-label="${esc(t('search'))}">
      ${subs.length > 1 ? `<div class="chips"><button data-x="sub" data-v="all" class="${sub === 'all' ? 'on' : ''}">${esc(t('all'))}</button>${subs.map((s) => `<button data-x="sub" data-v="${esc(s)}" class="${sub === s ? 'on' : ''}">${esc(L2(SUBJ[s] || KIND[s] || KIND[String(s).slice(2)]) || s)}</button>`).join('')}</div>` : ''}
      ${clss.length > 1 ? `<div class="chips"><button data-x="cls" data-v="0" class="${!cl ? 'on' : ''}">${esc(t('cls'))}: ${esc(t('all'))}</button>${clss.map((c) => `<button data-x="cls" data-v="${c}" class="${cl === c ? 'on' : ''}">${c}</button>`).join('')}</div>` : ''}
      ${qz ? `<p class="mute">${esc(t('quizApps'))}</p>` : others && !pick ? `<p class="warnline">📲 ${esc(t('noApp'))}</p>` : ''}
      <div id="items">${listH}</div>`;
    const qi = $('#q'); if (qi && document.activeElement !== qi && !matchMedia('(pointer:coarse)').matches) setTimeout(() => { if (qi.isConnected) { qi.focus(); const n = qi.value.length; qi.setSelectionRange(n, n); } }, 30);
  };
  const who = roll ? `${t('roll')} ${roll}` : t('everyone');
  openDlg(pick ? `⏱ ${PLAN.word('plans')} · ${qz ? '📝 ' + t('quiz') : '📤 ' + PLAN.word('addAct')}` : `${qz ? '📝 ' + t('quiz') : '📤 ' + t('send')} · ${who}`, '', (x, b) => {
    if (x === 'app') { app = b.dataset.v; S.lastApp = app; sub = 'all'; cl = 0; q = ''; draw(); }
    else if (x === 'sub') { sub = b.dataset.v; draw(); } else if (x === 'cls') { cl = +b.dataset.v; draw(); }
    else if (pick) { if (x === 'o1' || x === 'q1' || x === 'chq') onPick(app, (x === 'chq' ? 'ch:' : '') + b.dataset.id); else if (x === 'pback') onPick(null); }
    else if (x === 'o1') { sendOpen(roll, app, b.dataset.id); closeDlg(); }
    else if (x === 'q1' || x === 'chq') { const id = (x === 'chq' ? 'ch:' : '') + b.dataset.id; const n = sendTo(roll, { t: 'cmd', do: 'quiz', id, app }); toast(t('sentTo', { n })); closeDlg(); }
    else if (x === 'cur') { const n = sendTo(roll, { t: 'cmd', do: 'quiz' }, (s) => QUIZ_APPS.includes(s.app)); toast(t('sentTo', { n })); closeDlg(); }
  });
  dlg._input = (v) => { q = v; draw(true); }; // typing redraws only the list, never the box being typed in
  dlg._picker = me; draw();
}
// can a student's app open this activity? Maths Lab 360 also has the Science Lab's chemistry, physics and biology
// activities, and Science Lab has the maths ones; every other app only its own
function canOpen(s, app, id) {
  if (!s.app || !CAT) return false; const base = String(id || '').replace(/^ch:/, '');
  if (s.app === app) return !base || CAT.by[app].has(base);
  if (s.app === 'maths' && app === 'science') { const it = CAT.by.science.get(base); return !!(it && it.s !== 'maths'); }
  if (s.app === 'science' && app === 'maths') return CAT.by.maths.has(base) && CAT.by.science.has(base); // a maths activity that Science Lab also has
  return false;
}
// the same activity on every headset: students in its app open it; the others are asked to open that app
function sendOpen1(s, app, id, title) {
  if (canOpen(s, app, id)) return send(s, { t: 'cmd', do: 'open', id, app }) ? 'open' : '';
  return send(s, { t: 'cmd', do: 'goapp', app, id, title: titleOf(id, title, app) }) ? 'ask' : '';
}
function sendOpen(roll, app, id) {
  const title = titleOf(id, id, app); let n = 0, m = 0; const groups = new Map();
  const at = Date.now(); for (const s of targets(roll)) {
    if (!roll && s.via === 'relay' && s.app) { if (!groups.has(s.app)) groups.set(s.app, []); groups.get(s.app).push(s); continue; } // (the relay: one copy per app, below)
    const r = sendOpen1(s, app, id, title); if (r === 'open') n++; else if (r === 'ask') { m++; if (!roll) s.askedFor = at; } }
  for (const [a, list] of groups) { const open = canOpen(list[0], app, id); const x = relayDown(open ? { t: 'cmd', do: 'open', id, app } : { t: 'cmd', do: 'goapp', app, id });
    if (!x) continue; relayQ('@' + a, x); if (open) n += list.length; else { m += list.length; for (const s of list) s.askedFor = at; } }
  if (!roll) { S.target = { app, id, title, at }; targetChanged(); }
  if (!n && !m) toast(t('nobody')); else toast(t('opened', { n }) + (m ? ' · ' + t('askedApp', { m, a: appName(app) }) : ''));
}
function sendTo(roll, m, filter) { const list = targets(roll).filter((s) => (filter ? filter(s) : canOpen(s, m.app || s.app, m.id))); let n = 0; for (const s of list) if (send(s, m)) n++; if (!n) toast(t('nobody')); return n; }
function msgDlg(roll) {
  const who = roll ? `${t('roll')} ${roll}` : t('everyone'); const nr = relayCount(targets(roll));
  openDlg(`💬 ${t('msg')} · ${who}`, `<p class="mute">${esc(t('ready1'))}</p><div class="chips pre">${PRESETS.map((p, i) => `<button data-x="pre" data-i="${i}">${esc(L2(p))}</button>`).join('')}</div>
    <textarea id="mtxt" placeholder="${esc(t('msgP'))}" maxlength="300" aria-label="${esc(t('msg'))}"></textarea>${nr ? `<p class="warnline">⇄ ${esc(t('relayNote', { n: nr }))}</p>` : ''}<button class="btn pri" data-x="go">${esc(t('sendB'))} ›</button>`,
    (x, b) => {
      const go = (m) => { const n = roll ? sendTo(roll, m, () => true) : broadcast(m); if (!n) toast(t('nobody')); else toast(t('sentTo', { n })); closeDlg(); };
      if (x === 'pre') { go({ t: 'cmd', do: 'msg', p: +b.dataset.i }); return; }
      if (x === 'go') { const v = $('#mtxt').value.trim(); if (!v) return; const p = PRESETS.findIndex((x2) => Object.values(x2).includes(v)); go(p >= 0 ? { t: 'cmd', do: 'msg', p } : { t: 'cmd', do: 'msg', text: v }); } });
  setTimeout(() => { const m = $('#mtxt'); if (m && !matchMedia('(pointer:coarse)').matches) m.focus(); }, 30);
}
const LANG_ALL = [['en', 'English'], ['hi', 'हिंदी'], ['hg', 'Hinglish'], ['bn', 'বাংলা'], ['mr', 'मराठी'], ['ta', 'தமிழ்'], ['te', 'తెలుగు'], ['gu', 'ગુજરાતી'], ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം'], ['or', 'ଓଡ଼ିଆ']];
function langDlg() { openDlg('🌐 ' + t('lang'), `<div class="chips">${LANG_ALL.map(([l, n]) => `<button data-x="l" data-v="${l}">${n}</button>`).join('')}</div>`, (x, b) => { if (x === 'l') { const n = broadcast({ t: 'cmd', do: 'lang', l: b.dataset.v }); toast(t('sentTo', { n })); closeDlg(); } }); }
function eyesDlg() {
  let p = -1;
  const nr = relayCount(online());
  openDlg('👀 ' + t('eyes'), `<p class="mute">${esc(t('eyesMsg'))}</p><div class="chips pre">${PRESETS.map((x, i) => `<button data-x="pre" data-i="${i}">${esc(L2(x))}</button>`).join('')}</div><textarea id="etxt" maxlength="120" style="min-height:60px" aria-label="${esc(t('eyesMsg'))}"></textarea>${nr ? `<p class="warnline">⇄ ${esc(t('relayEyes', { n: nr }))}</p>` : ''}<div style="margin-top:10px"><button class="btn warn" data-x="go">👀 ${esc(t('eyes'))}</button></div>`,
    (x, b) => {
      if (x === 'pre') { p = +b.dataset.i; $('#etxt').value = L2(PRESETS[p]); document.querySelectorAll('#dlg-b .pre button').forEach((y) => y.classList.toggle('on', y === b)); return; }
      if (x === 'go') { const v = $('#etxt').value.trim(); const pp = p >= 0 && v === L2(PRESETS[p]) ? p : PRESETS.findIndex((y) => Object.values(y).includes(v));
        S.frozen = pp >= 0 ? { p: pp } : v ? { msg: v } : {}; broadcast({ t: 'cmd', do: 'freeze', ...S.frozen }); closeDlg(); render(); } });
}
function watchDlg(roll) {
  const s = S.students.get(roll); if (!s) return; if (S.watching && S.watching !== roll) send(S.students.get(S.watching), { t: 'watch', every: S.live ? 5000 : 0 });
  S.watching = roll; send(s, { t: 'watch', every: 1500, big: true });
  openDlg(`👁 ${t('roll')} ${roll}${nameOf(roll) ? ' · ' + nameOf(roll) : ''}`, `<div class="big">${okImg(s.img) ? `<img id="bigimg" src="${esc(s.img)}" alt="">` : `<img id="bigimg" alt="">`}</div><p id="bigst" style="margin:10px 0 0;font-weight:600">${ICON[s.app] || ''} ${esc(titleOf((s.st || {}).act, (s.st || {}).title, s.app))} · ${esc(stLine(s))}</p>
    <div class="row" style="margin-top:10px"><button class="btn" data-x="msg">💬 ${esc(t('msg'))}</button><button class="btn" data-x="send">📤 ${esc(t('send'))}</button>${QUIZ_APPS.includes(s.app) ? `<button class="btn" data-x="quiz">📝 ${esc(t('quiz'))}</button>` : ''}</div>`,
    (x) => { if (x === 'msg') msgDlg(roll); else if (x === 'send') picker('open', roll); else if (x === 'quiz') picker('quiz', roll); });
}
function detailDlg(rid) {
  const r = (cls() || { results: [] }).results.find((x) => x.rid === rid); if (!r) return;
  const loc = D.lang !== 'en' && r.lang === D.lang;
  openDlg(`${r.kind === 'quiz' ? '📝' : ICON[r.app] || '🧪'} ${titleOf(r.id, r.title, r.app)} · ${t('roll')} ${r.roll}`, `<p><b style="font-size:22px">${esc(scTxt(r))}</b> · ${new Date(r.at).toLocaleString()} · ${Math.round(r.secs / 60)} min · ${esc(appName(r.app))}</p>
    ${r.items && r.items.length ? `<ul class="ql">${r.items.map((i, k) => `<li><b>${k + 1}. ${esc(loc && i.lq ? i.lq : i.q)}</b><br><span class="${i.ok ? 'ok' : 'no'}">${i.ok ? '✓' : '✗'} ${esc(t('picked'))}: ${esc(loc && i.lpick ? i.lpick : i.pick || '—')}</span>${i.ok ? '' : `<br><span class="ok">✓ ${esc(t('rightA'))}: ${esc(loc && i.lright ? i.lright : i.right)}</span>`}</li>`).join('')}</ul>` : ''}`, null);
}
function classesDlg() {
  const all = Object.entries(D.classes).sort((a, b) => b[1].last - a[1].last);
  openDlg('☰ ' + t('classes'), `<button class="btn pri" data-x="new">＋ ${esc(t('newClass'))}</button>${all.map(([c, x]) => `<div class="it"><div class="t"><b>${esc(x.name || t('cls'))} · ${esc(c)}</b><small>${new Date(x.last).toLocaleString()} · ${x.results.length} ${esc(t('results'))}</small></div>${c === D.cur ? '' : `<button class="btn sm bad" data-x="del" data-c="${esc(c)}" title="${esc(t('del'))}" aria-label="${esc(t('del'))} · ${esc(x.name || t('cls'))} ${esc(c)}">🗑</button>`}<button class="btn sm" data-x="open" data-c="${esc(c)}">${esc(t('open'))} ›</button></div>`).join('')}`,
    (x, b) => { if (x === 'new') { closeDlg(); closeLinks(); D.cur = null; save(); S.students.clear(); render(); } else if (x === 'open') { closeDlg(); openClass(b.dataset.c); }
      else if (x === 'del') { const c = b.dataset.c; if (c !== D.cur && D.classes[c] && confirm(t('delQ', { c }))) { delete D.classes[c]; save(); classesDlg(); if (!D.cur) render(); } } });
}
async function endClass() {
  if (S.board) boardClose(); PLAN.stop(true); S.lead = null;
  broadcast({ t: 'cmd', do: 'end' }); for (const s of S.students.values()) tickAtt(s); S.frozen = null; S.target = null;
  const code = D.cur, C = cls(), useRelay = !!(C && C.tk && (RH.ok || RH.opened === code)); const left = RH.q.splice(0);
  const x = useRelay ? (RH.closing = { code, tk: C.tk, down: left, seq: RH.seq }) : null;
  await sleep(800); closeLinks(); D.cur = null; save(); S.students.clear(); render();
  if (!x) return;
  // on the relay: the "end" goes out now (a single copy for everyone), and the class is deleted once every app has had
  // time to read it; if this page is closed before that, it is deleted at once (pagehide, below)
  await relay.post({ a: 't', code, tk: x.tk, since: x.seq, down: x.down }); x.down = [];
  await sleep(6000); if (RH.closing === x) { RH.closing = null; if (D.cur !== code) relay.post({ a: 'close', code, tk: x.tk }, 8000, true); }
}
window.addEventListener('pagehide', () => { const x = RH.closing; if (!x) return; RH.closing = null;
  if (x.down.length) relay.post({ a: 't', code: x.code, tk: x.tk, since: x.seq, down: x.down }, 8000, true); relay.post({ a: 'close', code: x.code, tk: x.tk }, 8000, true); });

// ------------------------------------------------------------ clicks
document.addEventListener('click', (e) => {
  const lb = e.target.closest('#langs button'); if (lb) { D.lang = lb.dataset.l; save(); render(); return; }
  if (e.target.closest('#b-classes')) { classesDlg(); return; }
  if (e.target.closest('#b-big')) { D.big = !D.big; save(); render(); return; }
  const tb = e.target.closest('.tabs button'); if (tb) { S.tab = tb.dataset.tab; render(); return; }
  const rb = e.target.closest('#range button'); if (rb) { S.resRange = rb.dataset.r; renderTab(); return; }
  const b = e.target.closest('[data-a]'); if (!b || b.disabled || e.target.closest('dialog')) return; const a = b.dataset.a; const card = b.closest('.card'); const roll = card && card.dataset.roll;
  if (a === 'create') startClass(($('#c-name') || {}).value || '');
  else if (a === 'reopen') openClass(b.dataset.c);
  else if (a === 'eyes') { if (S.frozen) { S.frozen = null; broadcast({ t: 'cmd', do: 'unfreeze' }); render(); } else eyesDlg(); }
  else if (a === 'send') picker('open'); else if (a === 'quiz') picker('quiz'); else if (a === 'msg') msgDlg(); else if (a === 'lang') langDlg();
  else if (a === 'plan') PLAN.open(); else if (a.startsWith('pl-')) PLAN.click(a);
  else if (a === 'lead') leadDlg(); else if (a === 'ld-end') leadStop(); else if (a === 'ld-next' || a === 'ld-prev') leadGo({ ...S.lead, step: Math.max(0, (S.lead.step || 0) + (a === 'ld-next' ? 1 : -1)), pt: undefined }); else if (a === 'board') boardOpen(); else if (a === 'board1') boardOpen(roll);
  else if (a === 'back1') { const s = S.students.get(roll); const r = s && bringBack(s); toast(r === 'open' ? t('backN', { n: 1 }) : r === 'ask' ? t('askedApp', { m: 1, a: appName(S.target && S.target.app) }) : r === 'nudge' ? t('nudge', { n: 1 }) : t('nobody')); }
  else if (a === 'allback') bringAll(); else if (a === 'offonly') { S.offOnly = !S.offOnly; renderTab(); }
  else if (a === 'ucsv') usageCsv(); else if (a === 'uprint') window.print();
  else if (a === 'screens') setLive(!S.live);
  else if (a === 'lock') { S.locked = !S.locked; kickRelay(); render(); }
  else if (a === 'untarget') { S.target = null; targetChanged(); }
  else if (a === 'end') { if (confirm(t('endQ'))) endClass(); }
  else if (a === 'lower') { const s = S.students.get(roll); send(s, { t: 'cmd', do: 'help_off' }); if (s) { s.st.help = false; renderTab(); } } // (the whole tab: the 'Lower all hands (N)' count changes too)
  else if (a === 'watch') watchDlg(roll); else if (a === 'msg1') msgDlg(roll); else if (a === 'send1') picker('open', roll); else if (a === 'quiz1') picker('quiz', roll);
  else if (a === 'forget') { S.students.delete(roll); if (S.board === roll) boardClose(); renderTab(); }
  else if (a === 'remove') { const s = S.students.get(roll); if (!s || !confirm(t('removeQ', { r: roll }))) return; // (their app is told the class has ended for it)
    send(s, { t: 'cmd', do: 'end' }); tickAtt(s); S.students.delete(roll); if (S.board === roll) boardClose(); S.removed[roll] = Date.now() + 30000; /* (longer than the relay's 25 s 'fresh' window) */ const c = s.conn; if (c) setTimeout(() => { try { c.close(); } catch (x) {} }, 600); refreshStudents(); }
  else if (a === 'appf') { S.appF = b.dataset.v || ''; renderTab(); }
  else if (a === 'lowerall') { broadcast({ t: 'cmd', do: 'help_off' }); for (const s of S.students.values()) if (s.st) s.st.help = false; renderTab(); }
  else if (a === 'detail') detailDlg(b.dataset.rid);
  else if (a === 'csv') csv(); else if (a === 'print') window.print();
});
document.addEventListener('change', (e) => { const r = e.target.dataset && e.target.dataset.roster; if (r == null) return; const C = cls(); if (!C) return; C.roster[r] = e.target.value.trim().slice(0, 40); save(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'c-name') startClass(e.target.value); });
window.addEventListener('beforeunload', () => { for (const s of S.students.values()) tickAtt(s); try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} });

// Build 23: the Period Plans (class/plans.js) work through these
const PLAN = makePlans({ S, D, APPS, QUIZ_APPS, PRESETS, ICON, esc, L2, appName, t, save, toast, openDlg, closeDlg, picker, render, renderTarget: targetChanged, broadcast, send, sendOpen, sendOpen1, canOpen, online, cls, titleOf, itemOf, get CAT() { return CAT; } });
PLAN.onOpen();
render(); if (D.cur && D.classes[D.cur]) host();
setTimeout(() => PLAN.fromLink(), 300); // (a shared plan's link: #plan=…)
window.DUETCLASS = { S, D, RH, broadcast, cls, catLoad, sendOpen, canOpen, itemOf, handle, startClass, relayCome, online, endClass, get CAT() { return CAT; },
  PLAN, offTrack, bringBack, bringAll, boardOpen, boardClose, devRows, verState, usageData, usageCsv, LATEST, cleanInfo, leadGo, leadStop }; // for tests
