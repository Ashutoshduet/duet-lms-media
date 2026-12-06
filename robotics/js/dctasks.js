// DUET STEM Challenge (Build 9): the Robotics Lab 360 tasks of season 1 and the practice set. Our own tasks and words.
// Each task: id, band (J = Class 3-5, M = 6-8, S = 9-12), practice (true = always open, offline too), v (its checker's
// version), pts (100 for all tests), bonus (most extra points for a full score done quickly), mins (time limit),
// title / story / goal / hints (English, Hindi, Hinglish), board, drawer (the parts offered), code (the starting
// sketch), tests ([{id, pts, label, run(K) -> null when it passes, or why it failed}]; K: dccheck.js Ctx).
// The tests' points add up to 100. A test that needs the sketch fails with the compiler's own message when it does not
// build. Solutions are NOT here (they live with the tests in the private LMS repository).
import { t3, runs, near, at, lastOf, setInput, press } from './dccheck.js';

const BLANK = 'void setup() {\n  \n}\n\nvoid loop() {\n  \n}\n';
const SERVO = '#include <Servo.h>\n\nvoid setup() {\n  \n}\n\nvoid loop() {\n  \n}\n';
const SONAR = '// HC-SR04: trig on pin 9, echo on pin 10\nconst int trig = 9, echo = 10;\n\nlong distanceCm() {\n  digitalWrite(trig, LOW);\n  delayMicroseconds(2);\n  digitalWrite(trig, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(trig, LOW);\n  long t = pulseIn(echo, HIGH, 30000);\n  if (t == 0) return 400;   // no echo: nothing near\n  return t * 0.034 / 2;\n}\n\nvoid setup() {\n  pinMode(trig, OUTPUT);\n  pinMode(echo, INPUT);\n}\n\nvoid loop() {\n  long cm = distanceCm();\n  \n}\n';

/* ---------------------------------------------------------------- shared wiring tests */
const W = {
  led: (pin, color) => ({
    label: color ? t3(`A ${color} LED on pin ${pin}`, `पिन ${pin} पर ${hiColour(color)} LED`, `Pin ${pin} par ${color} LED`) : t3(`An LED on pin ${pin}`, `पिन ${pin} पर एक LED`, `Pin ${pin} par ek LED`),
    run: (K) => {
      if (K.led(pin, color) >= 0) return null;
      if (K.ledBurns(pin)) return t3(`The LED on pin ${pin} burns out: put a 220 Ω resistor in its path.`, `पिन ${pin} वाली LED जल जाती है: उसके रास्ते में 220 Ω का रेज़िस्टर लगाइए।`, `Pin ${pin} wali LED jal jaati hai: uske raaste mein 220 Ω resistor lagaiye.`);
      if (color && K.led(pin) >= 0) return t3(`An LED lights on pin ${pin}, but it is not ${color}.`, `पिन ${pin} पर LED जलती है, पर वह ${hiColour(color)} नहीं है।`, `Pin ${pin} par LED jalti hai, par woh ${color} nahi hai.`);
      return t3(`No LED lights when pin ${pin} is HIGH. Long leg (+) to pin ${pin}, short leg to GND through a resistor.`, `पिन ${pin} HIGH होने पर कोई LED नहीं जलती। लंबा पैर (+) पिन ${pin} से, छोटा पैर रेज़िस्टर से होकर GND से।`, `Pin ${pin} HIGH hone par koi LED nahi jalti. Lamba pair (+) pin ${pin} se, chhota pair resistor se hokar GND se.`);
    },
  }),
  buzzer: (pin) => ({
    label: t3(`The buzzer on pin ${pin}`, `पिन ${pin} पर बज़र`, `Pin ${pin} par buzzer`),
    run: (K) => (K.buzzer(pin) ? null : t3(`No buzzer sounds when pin ${pin} plays a tone. Buzzer + to pin ${pin}, − to GND.`, `पिन ${pin} पर tone बजाने से कोई बज़र नहीं बजता। बज़र का + पिन ${pin} से, − GND से।`, `Pin ${pin} par tone bajane se koi buzzer nahi bajta. Buzzer ka + pin ${pin} se, − GND se.`)),
  }),
  servo: (pin) => ({
    label: t3(`The servo on pin ${pin}`, `पिन ${pin} पर सर्वो`, `Pin ${pin} par servo`),
    run: (K) => (K.servo(pin) >= 0 ? null : t3(`No servo follows pin ${pin}. Orange wire to pin ${pin}, red to 5V, brown to GND.`, `कोई सर्वो पिन ${pin} की बात नहीं मानता। नारंगी तार पिन ${pin} से, लाल 5V से, भूरा GND से।`, `Koi servo pin ${pin} ki baat nahi maanta. Orange wire pin ${pin} se, red 5V se, brown GND se.`)),
  }),
  button: (pin) => ({
    label: t3(`The push button on pin ${pin}`, `पिन ${pin} पर पुश बटन`, `Pin ${pin} par push button`),
    run: (K) => (K.button(pin) >= 0 ? null : t3(`Pressing the button does not change pin ${pin}. Wire one side to pin ${pin} and the other side (across the button) to GND.`, `बटन दबाने से पिन ${pin} नहीं बदलता। बटन की एक तरफ़ पिन ${pin} से और दूसरी तरफ़ (बटन के पार) GND से जोड़िए।`, `Button dabane se pin ${pin} nahi badalta. Button ki ek taraf pin ${pin} se aur doosri taraf (button ke paar) GND se jodiye.`)),
  }),
  sonar: (trig, echo) => ({
    label: t3(`The HC-SR04 (trig ${trig}, echo ${echo})`, `HC-SR04 (trig ${trig}, echo ${echo})`, `HC-SR04 (trig ${trig}, echo ${echo})`),
    run: (K) => (K.sonar(trig, echo) ? null : t3(`The HC-SR04 does not measure: VCC to 5V, Trig to pin ${trig}, Echo to pin ${echo}, GND to GND.`, `HC-SR04 दूरी नहीं नापता: VCC को 5V, Trig को पिन ${trig}, Echo को पिन ${echo}, GND को GND से।`, `HC-SR04 doori nahi naapta: VCC ko 5V, Trig ko pin ${trig}, Echo ko pin ${echo}, GND ko GND se.`)),
  }),
  analog: (ach, kind, lo, hi, minDiff, what) => ({
    label: t3(`The ${what.en} on ${ach}`, `${ach} पर ${what.hi}`, `${ach} par ${what.hg}`),
    run: (K) => {
      const r = K.analog(ach, kind, [lo, hi]);
      if (r && (kind === 'pot' ? Math.abs(r[1].v - r[0].v) : r[1].v - r[0].v) >= minDiff) return null; // (a knob may be wired either way round)
      return t3(`${ach} does not follow the ${what.en}. Check its three wires: 5V, ${ach} and GND.`, `${ach}, ${what.hi} के साथ नहीं बदलता। उसके तार देखिए: 5V, ${ach} और GND।`, `${ach}, ${what.hg} ke saath nahi badalta. Uske wire dekhiye: 5V, ${ach} aur GND.`);
    },
  }),
};
function hiColour(c) { return { red: 'लाल', yellow: 'पीली', green: 'हरी', blue: 'नीली', white: 'सफ़ेद' }[c] || c; }
const NO_RUN = t3('The sketch stopped with an error while it ran.', 'स्केच चलते-चलते गड़बड़ी से रुक गया।', 'Sketch chalte-chalte error se ruk gaya.');
const NEED = (what) => t3(`First wire the ${what.en} (see the test above).`, `पहले ${what.hi} जोड़िए (ऊपर वाला टेस्ट देखिए)।`, `Pehle ${what.hg} jodiye (upar wala test dekhiye).`);
const LED_W = { en: 'LED', hi: 'LED', hg: 'LED' };
const T = (id, pts, w) => Object.assign({ id, pts }, w);

/* ---------------------------------------------------------------- the tasks */
export const LAB_TASKS = [
  // ============================== Junior (Class 3-5)
  { id: 'j-lab-diya', band: 'J', practice: true, v: 1, pts: 100, bonus: 20, mins: 20, board: 'uno', drawer: ['led', 'resistor'], code: BLANK,
    title: t3('Light the diya', 'दीया जलाइए', 'Diya jalaiye'),
    story: t3('Diwali is coming and the class wants an electric diya that never blows out.', 'दिवाली आ रही है और कक्षा को ऐसा बिजली का दीया चाहिए जो कभी न बुझे।', 'Diwali aa rahi hai aur class ko aisa bijli ka diya chahiye jo kabhi na bujhe.'),
    goal: t3('Wire an LED with a 220 Ω resistor to pin 13 and keep it on.', 'एक LED को 220 Ω रेज़िस्टर के साथ पिन 13 से जोड़िए और उसे जलाए रखिए।', 'Ek LED ko 220 Ω resistor ke saath pin 13 se jodiye aur use jalaye rakhiye.'),
    hints: [t3('The long leg of the LED goes towards pin 13.', 'LED का लंबा पैर पिन 13 की तरफ़ जाता है।', 'LED ka lamba pair pin 13 ki taraf jaata hai.'), t3('In setup: pinMode(13, OUTPUT); then digitalWrite(13, HIGH);', 'setup में: pinMode(13, OUTPUT); फिर digitalWrite(13, HIGH);', 'setup mein: pinMode(13, OUTPUT); phir digitalWrite(13, HIGH);')],
    tests: [T('wire', 40, W.led(13)),
      T('on', 60, { label: t3('The diya stays lit', 'दीया जलता रहता है', 'Diya jalta rehta hai'), run: (K) => { const i = K.led(13); if (i < 0) return NEED(LED_W); const r = K.run(3000); if (!r.ok) return NO_RUN; return r.frames.filter((f) => f.t > 500).every((f) => f.led[i]) ? null : t3('The LED does not stay on: set pin 13 HIGH and leave it HIGH.', 'LED जलती नहीं रहती: पिन 13 को HIGH करके HIGH ही रहने दीजिए।', 'LED jalti nahi rehti: pin 13 ko HIGH karke HIGH hi rehne dijiye.'); } })] },

  { id: 'j-lab-lighthouse', band: 'J', v: 1, pts: 100, bonus: 20, mins: 20, board: 'uno', drawer: ['led', 'resistor'], code: BLANK,
    title: t3('Lighthouse', 'लाइटहाउस', 'Lighthouse'),
    story: t3('Fishing boats near the coast need a lighthouse that flashes slowly so they can find the harbour at night.', 'तट के पास मछली पकड़ने वाली नावों को लाइटहाउस चाहिए जो धीरे-धीरे चमके, ताकि रात में बंदरगाह मिल जाए।', 'Coast ke paas machhli pakadne wali naavon ko lighthouse chahiye jo dheere-dheere chamke, taaki raat mein bandargah mil jaaye.'),
    goal: t3('An LED on pin 9 blinks for ever: 1 second on, 1 second off.', 'पिन 9 पर एक LED हमेशा टिमटिमाए: 1 सेकंड जली, 1 सेकंड बुझी।', 'Pin 9 par ek LED hamesha timtimaye: 1 second jali, 1 second bujhi.'),
    hints: [t3('delay(1000) waits one second.', 'delay(1000) एक सेकंड रुकता है।', 'delay(1000) ek second rukta hai.'), t3('loop() repeats by itself: HIGH, wait, LOW, wait.', 'loop() अपने-आप दोहराता है: HIGH, रुको, LOW, रुको।', 'loop() apne-aap dohrata hai: HIGH, ruko, LOW, ruko.')],
    tests: [T('wire', 30, W.led(9)),
      T('blink', 30, { label: t3('It blinks again and again', 'यह बार-बार टिमटिमाती है', 'Yeh baar-baar timtimati hai'), run: (K) => { const i = K.led(9); if (i < 0) return NEED(LED_W); const r = K.memo('lh', () => K.run(6500)); if (!r.ok) return NO_RUN; return runs(r.frames, (f) => f.led[i]).filter((x) => x.v).length >= 3 ? null : t3('The LED does not blink: switch it on and off in loop().', 'LED टिमटिमाती नहीं: loop() में उसे जलाइए और बुझाइए।', 'LED timtimati nahi: loop() mein use jalaiye aur bujhaiye.'); } }),
      T('time', 40, { label: t3('1 s on, 1 s off', '1 सेकंड जली, 1 सेकंड बुझी', '1 s jali, 1 s bujhi'), run: (K) => { const i = K.led(9); if (i < 0) return NEED(LED_W); const r = K.memo('lh', () => K.run(6500)); if (!r.ok) return NO_RUN; const rs = runs(r.frames, (f) => f.led[i]).slice(1, -1); return rs.length >= 3 && rs.every((x) => near(x.t1 - x.t0, 1000, 150)) ? null : t3('The flashes are not 1 second on and 1 second off.', 'चमक 1 सेकंड जली और 1 सेकंड बुझी नहीं है।', 'Chamak 1 second jali aur 1 second bujhi nahi hai.'); } })] },

  { id: 'j-lab-count3', band: 'J', v: 1, pts: 100, bonus: 20, mins: 20, board: 'uno', drawer: ['led', 'resistor'], code: BLANK,
    title: t3('Ready, steady, go!', 'तैयार, सावधान, चलो!', 'Taiyaar, saavdhaan, chalo!'),
    story: t3('The school race needs a start light: it blinks three times, then stays on – go!', 'स्कूल की दौड़ के लिए स्टार्ट लाइट चाहिए: तीन बार टिमटिमाए, फिर जलती रहे – चलो!', 'School ki race ke liye start light chahiye: teen baar timtimaye, phir jalti rahe – chalo!'),
    goal: t3('An LED on pin 8 blinks 3 times (0.5 s on, 0.5 s off) and then stays on.', 'पिन 8 पर LED 3 बार टिमटिमाए (0.5 सेकंड जली, 0.5 सेकंड बुझी) और फिर जलती रहे।', 'Pin 8 par LED 3 baar timtimaye (0.5 s jali, 0.5 s bujhi) aur phir jalti rahe.'),
    hints: [t3('Put the blinking in setup(): it runs only once.', 'टिमटिमाना setup() में रखिए: वह एक ही बार चलता है।', 'Timtimana setup() mein rakhiye: woh ek hi baar chalta hai.'), t3('A for loop or a "repeat 3" block saves writing it three times.', 'for लूप या "3 बार दोहराओ" ब्लॉक से तीन बार लिखना नहीं पड़ता।', 'for loop ya "repeat 3" block se teen baar likhna nahi padta.')],
    tests: [T('wire', 25, W.led(8)),
      T('three', 40, { label: t3('Exactly 3 blinks first', 'पहले ठीक 3 बार टिमटिमाना', 'Pehle theek 3 baar timtimana'), run: (K) => { const i = K.led(8); if (i < 0) return NEED(LED_W); const r = K.memo('c3', () => K.run(9000)); if (!r.ok) return NO_RUN; const on = runs(r.frames, (f) => f.led[i]).filter((x) => x.v); const n = on.length - 1; return n === 3 && on.slice(0, 3).every((x) => near(x.t1 - x.t0, 500, 120)) ? null : t3(`It blinks ${Math.max(0, n)} times (each 0.5 s) before staying on: it should be 3.`, `जलते रहने से पहले यह ${Math.max(0, n)} बार (हर बार 0.5 सेकंड) टिमटिमाती है: 3 बार होना चाहिए।`, `Jalte rehne se pehle yeh ${Math.max(0, n)} baar (har baar 0.5 s) timtimati hai: 3 baar hona chahiye.`); } }),
      T('stay', 35, { label: t3('Then it stays on', 'फिर जलती रहती है', 'Phir jalti rehti hai'), run: (K) => { const i = K.led(8); if (i < 0) return NEED(LED_W); const r = K.memo('c3', () => K.run(9000)); if (!r.ok) return NO_RUN; return lastOf(r.frames, 2500).every((f) => f.led[i]) ? null : t3('At the end the LED does not stay on.', 'आख़िर में LED जलती नहीं रहती।', 'Aakhir mein LED jalti nahi rehti.'); } })] },

  { id: 'j-lab-doorbell', band: 'J', v: 2, pts: 100, bonus: 20, mins: 20, board: 'uno', drawer: ['button', 'buzzer', 'resistor'], code: BLANK,
    title: t3('Doorbell for Dadi', 'दादी के लिए घंटी', 'Dadi ke liye ghanti'),
    story: t3('Dadi cannot hear knocks on the door. Make a doorbell that rings only while the button is pressed.', 'दादी को दरवाज़े की खटखट सुनाई नहीं देती। ऐसी घंटी बनाइए जो सिर्फ़ बटन दबे रहने तक बजे।', 'Dadi ko darwaze ki khatkhat sunai nahi deti. Aisi ghanti banaiye jo sirf button dabe rehne tak baje.'),
    goal: t3('Button on pin 2 (INPUT_PULLUP), buzzer on pin 8: pressed → tone, released → quiet.', 'बटन पिन 2 पर (INPUT_PULLUP), बज़र पिन 8 पर: दबाया → आवाज़, छोड़ा → चुप।', 'Button pin 2 par (INPUT_PULLUP), buzzer pin 8 par: dabaya → awaaz, chhoda → chup.'),
    hints: [t3('With INPUT_PULLUP the pin reads LOW while the button is pressed.', 'INPUT_PULLUP के साथ बटन दबा हो तो पिन LOW पढ़ता है।', 'INPUT_PULLUP ke saath button daba ho to pin LOW padhta hai.'), t3('tone(8, 880) starts the sound, noTone(8) stops it.', 'tone(8, 880) आवाज़ शुरू करता है, noTone(8) रोकता है।', 'tone(8, 880) awaaz shuru karta hai, noTone(8) rokta hai.')],
    tests: [T('wbz', 20, W.buzzer(8)), T('wbt', 20, W.button(2)),
      T('ring', 30, { label: t3('Pressed: it rings', 'दबाने पर बजती है', 'Dabane par bajti hai'), run: (K) => { const d = bellRun(K); if (d.need) return d.need; if (!d.r.ok) return NO_RUN; return d.presses.every(([a, z]) => d.r.frames.some((f) => f.t > a + 100 && f.t < z && f.tone > 0)) ? null : t3('Pressing the button does not ring the buzzer (each time it is pressed).', 'बटन दबाने से बज़र नहीं बजता (हर बार दबाने पर)।', 'Button dabane se buzzer nahi bajta (har baar dabane par).'); } }),
      T('quiet', 30, { label: t3('Released: it is quiet', 'छोड़ने पर चुप', 'Chhodne par chup'), run: (K) => { const d = bellRun(K); if (d.need) return d.need; if (!d.r.ok) return NO_RUN; return d.r.frames.some((f) => f.tone > 0 && !d.presses.some(([a, z]) => f.t > a - 50 && f.t < z + 300)) ? t3('The buzzer rings when the button is not pressed: it must be quiet then.', 'बटन न दबा हो तब भी बज़र बजता है: तब चुप रहना चाहिए।', 'Button na daba ho tab bhi buzzer bajta hai: tab chup rehna chahiye.') : null; } })] },

  { id: 'j-lab-traffic', band: 'J', v: 1, pts: 100, bonus: 20, mins: 20, board: 'uno', drawer: ['led', 'resistor'], code: BLANK,
    title: t3('Traffic light at the school gate', 'स्कूल गेट की ट्रैफ़िक लाइट', 'School gate ki traffic light'),
    story: t3('Children cross the road at the school gate. A traffic light keeps them safe (SDG 11: safe cities).', 'बच्चे स्कूल गेट पर सड़क पार करते हैं। ट्रैफ़िक लाइट उन्हें सुरक्षित रखती है (SDG 11: सुरक्षित शहर)।', 'Bachche school gate par sadak paar karte hain. Traffic light unhe surakshit rakhti hai (SDG 11: surakshit shehar).'),
    goal: t3('Red LED pin 10, yellow pin 11, green pin 12. Green 3 s → yellow 1 s → red 3 s, again and again. One light at a time.', 'लाल LED पिन 10, पीली पिन 11, हरी पिन 12। हरी 3 सेकंड → पीली 1 सेकंड → लाल 3 सेकंड, बार-बार। एक बार में एक ही बत्ती।', 'Red LED pin 10, yellow pin 11, green pin 12. Green 3 s → yellow 1 s → red 3 s, baar-baar. Ek baar mein ek hi batti.'),
    hints: [t3('Pick each LED\'s colour in its box before placing it.', 'हर LED रखने से पहले उसका रंग चुनिए।', 'Har LED rakhne se pehle uska rang chuniye.'), t3('Switch the old light OFF before the next one comes ON.', 'अगली बत्ती जलाने से पहले पुरानी बुझाइए।', 'Agli batti jalane se pehle purani bujhaiye.')],
    tests: [T('wr', 10, W.led(10, 'red')), T('wy', 10, W.led(11, 'yellow')), T('wg', 10, W.led(12, 'green')),
      T('order', 40, { label: t3('Green → yellow → red, one at a time', 'हरी → पीली → लाल, एक बार में एक', 'Green → yellow → red, ek baar mein ek'), run: (K) => { const s = trafficSeq(K); if (!s) return NEED(t3('three LEDs', 'तीनों LED', 'teeno LED')); if (s.two) return t3('Two lights are on together.', 'दो बत्तियाँ एक साथ जलती हैं।', 'Do battiyan ek saath jalti hain.'); const seq = s.list.map((x) => x.c).join(''); return /GYRG|YRGY|RGYR/.test(seq) ? null : t3('The order is not green → yellow → red.', 'क्रम हरी → पीली → लाल नहीं है।', 'Kram green → yellow → red nahi hai.'); } }),
      T('time', 30, { label: t3('3 s, 1 s, 3 s', '3 सेकंड, 1 सेकंड, 3 सेकंड', '3 s, 1 s, 3 s'), run: (K) => { const s = trafficSeq(K); if (!s) return NEED(t3('three LEDs', 'तीनों LED', 'teeno LED')); const full = s.list.slice(1, -1); const want = { G: 3000, Y: 1000, R: 3000 }; return full.length >= 2 && full.every((x) => want[x.c] && near(x.d, want[x.c], 250)) ? null : t3('The times are not green 3 s, yellow 1 s, red 3 s.', 'समय हरी 3 सेकंड, पीली 1 सेकंड, लाल 3 सेकंड नहीं है।', 'Time green 3 s, yellow 1 s, red 3 s nahi hai.'); } })] },

  { id: 'j-lab-nightlamp', band: 'J', v: 1, pts: 100, bonus: 20, mins: 20, board: 'uno', drawer: ['ldr', 'resistor', 'led'], code: BLANK,
    title: t3('Night lamp that saves power', 'बिजली बचाने वाला रात का लैंप', 'Bijli bachane wala raat ka lamp'),
    story: t3('A lamp left on all day wastes electricity (SDG 7: clean energy). This one switches on only when it gets dark.', 'दिन भर जलता लैंप बिजली बर्बाद करता है (SDG 7: स्वच्छ ऊर्जा)। यह लैंप सिर्फ़ अँधेरा होने पर जलता है।', 'Din bhar jalta lamp bijli barbaad karta hai (SDG 7: swachh urja). Yeh lamp sirf andhera hone par jalta hai.'),
    goal: t3('LDR from 5V to A0, 10 kΩ from A0 to GND. LED on pin 9: on in the dark, off in bright light (use the Room light slider).', 'LDR 5V से A0 तक, 10 kΩ A0 से GND तक। पिन 9 पर LED: अँधेरे में जले, तेज़ रोशनी में बुझे (रूम लाइट स्लाइडर से देखिए)।', 'LDR 5V se A0 tak, 10 kΩ A0 se GND tak. Pin 9 par LED: andhere mein jale, tez roshni mein bujhe (Room light slider se dekhiye).'),
    hints: [t3('analogRead(A0) is small in the dark and big in bright light.', 'analogRead(A0) अँधेरे में छोटा और तेज़ रोशनी में बड़ा होता है।', 'analogRead(A0) andhere mein chhota aur tez roshni mein bada hota hai.'), t3('Print the value with Serial.println and move the slider to choose your number.', 'Serial.println से मान छापिए और स्लाइडर हिलाकर अपना नंबर चुनिए।', 'Serial.println se value chhapiye aur slider hila kar apna number chuniye.')],
    tests: [T('wled', 20, W.led(9)), T('wldr', 20, W.analog('A0', 'light', 0.05, 0.95, 150, t3('light sensor', 'रोशनी सेंसर', 'light sensor'))),
      T('dark', 30, { label: t3('Dark: the lamp is on', 'अँधेरा: लैंप जलता है', 'Andhera: lamp jalta hai'), run: (K) => lampAt(K, 9, 0.05, true) }),
      T('bright', 30, { label: t3('Bright: the lamp is off', 'तेज़ रोशनी: लैंप बुझा', 'Tez roshni: lamp bujha'), run: (K) => lampAt(K, 9, 0.95, false) })] },

  // ============================== Middle (Class 6-8)
  { id: 'm-lab-dimmer', band: 'M', practice: true, v: 1, pts: 100, bonus: 20, mins: 25, board: 'uno', drawer: ['pot', 'led', 'resistor'], code: BLANK,
    title: t3('Study lamp dimmer', 'पढ़ाई के लैंप का डिमर', 'Padhai ke lamp ka dimmer'),
    story: t3('Riya studies late and wants her lamp bright for reading and dim for sleeping.', 'रिया देर तक पढ़ती है; उसे पढ़ने के लिए तेज़ और सोने के लिए धीमी रोशनी चाहिए।', 'Riya der tak padhti hai; use padhne ke liye tez aur sone ke liye dheemi roshni chahiye.'),
    goal: t3('A knob (potentiometer) on A0 sets the brightness of an LED on pin 9: turn up, brighter.', 'A0 पर नॉब (पोटेंशियोमीटर) पिन 9 की LED की चमक तय करे: घुमाइए तो तेज़।', 'A0 par knob (potentiometer) pin 9 ki LED ki chamak tay kare: ghumaiye to tez.'),
    hints: [t3('analogRead gives 0-1023, analogWrite takes 0-255: divide by 4.', 'analogRead 0-1023 देता है, analogWrite 0-255 लेता है: 4 से भाग दीजिए।', 'analogRead 0-1023 deta hai, analogWrite 0-255 leta hai: 4 se bhaag dijiye.'), t3('Pin 9 has a ~ mark: it can dim (PWM).', 'पिन 9 पर ~ का निशान है: वह धीमा कर सकता है (PWM)।', 'Pin 9 par ~ ka nishaan hai: woh dheema kar sakta hai (PWM).')],
    tests: [T('wpot', 20, W.analog('A0', 'pot', 0.1, 0.9, 500, t3('knob', 'नॉब', 'knob'))), T('wled', 20, W.led(9)),
      T('follow', 60, { label: t3('Brightness follows the knob', 'चमक नॉब के साथ बदलती है', 'Chamak knob ke saath badalti hai'), run: (K) => { const i = K.led(9); if (i < 0) return NEED(LED_W); const b = []; for (const x of [0.15, 0.5, 0.95]) { const r = K.run(800, null, (lab) => setInput(lab, 'pot', K.knob('A0', x))); if (!r.ok) return NO_RUN; b.push(r.frames[r.frames.length - 1].ledb[i]); } return b[0] < b[1] - 0.05 && b[1] < b[2] - 0.05 && b[2] > 0.6 ? null : t3('Turning the knob up does not make the LED brighter step by step.', 'नॉब बढ़ाने पर LED धीरे-धीरे तेज़ नहीं होती।', 'Knob badhane par LED dheere-dheere tez nahi hoti.'); } })] },

  { id: 'm-lab-parking', band: 'M', v: 1, pts: 100, bonus: 20, mins: 25, board: 'uno', drawer: ['hcsr04', 'buzzer'], code: SONAR,
    title: t3('Parking helper', 'पार्किंग मददगार', 'Parking madadgaar'),
    story: t3('The school van keeps bumping the wall while parking. A sensor at the back can warn the driver.', 'स्कूल वैन पार्क करते समय दीवार से टकरा जाती है। पीछे लगा सेंसर ड्राइवर को चेतावनी दे सकता है।', 'School van park karte samay deewar se takra jaati hai. Peeche laga sensor driver ko chetawani de sakta hai.'),
    goal: t3('HC-SR04 trig 9, echo 10; buzzer on pin 8 beeps when something is closer than 20 cm, and is quiet otherwise.', 'HC-SR04 trig 9, echo 10; पिन 8 का बज़र तब बजे जब कुछ 20 cm से पास हो, वरना चुप।', 'HC-SR04 trig 9, echo 10; pin 8 ka buzzer tab baje jab kuch 20 cm se paas ho, warna chup.'),
    hints: [t3('distanceCm() is already written for you.', 'distanceCm() पहले से लिखा है।', 'distanceCm() pehle se likha hai.'), t3('if (cm < 20) { tone(8, 1500); } else { noTone(8); }', 'if (cm < 20) { tone(8, 1500); } else { noTone(8); }', 'if (cm < 20) { tone(8, 1500); } else { noTone(8); }')],
    tests: [T('wso', 20, W.sonar(9, 10)), T('wbz', 15, W.buzzer(8)),
      T('near', 25, { label: t3('Close: it beeps', 'पास: बजता है', 'Paas: bajta hai'), run: (K) => beepAt(K, K.between(5, 15), true) }),
      T('far', 25, { label: t3('Far: it is quiet', 'दूर: चुप', 'Door: chup'), run: (K) => beepAt(K, K.between(40, 120), false) }),
      T('edge', 15, { label: t3('25 cm is not too close', '25 cm बहुत पास नहीं है', '25 cm bahut paas nahi hai'), run: (K) => beepAt(K, 25, false) })] },

  { id: 'm-lab-gate', band: 'M', v: 1, pts: 100, bonus: 20, mins: 25, board: 'uno', drawer: ['hcsr04', 'servo'], code: '#include <Servo.h>\n' + SONAR,
    title: t3('Automatic gate', 'अपने-आप खुलने वाला गेट', 'Apne-aap khulne wala gate'),
    story: t3('At the cowshed gate, hands are always full. The gate should open by itself when someone comes close.', 'गौशाला के गेट पर हाथ हमेशा भरे रहते हैं। कोई पास आए तो गेट अपने-आप खुल जाए।', 'Gaushala ke gate par haath hamesha bhare rehte hain. Koi paas aaye to gate apne-aap khul jaaye.'),
    goal: t3('HC-SR04 trig 9, echo 10; servo on pin 6. Closer than 20 cm: servo to 90° (open). Otherwise 0° (shut).', 'HC-SR04 trig 9, echo 10; सर्वो पिन 6 पर। 20 cm से पास: सर्वो 90° (खुला)। वरना 0° (बंद)।', 'HC-SR04 trig 9, echo 10; servo pin 6 par. 20 cm se paas: servo 90° (khula). Warna 0° (band).'),
    hints: [t3('Servo gate; then gate.attach(6); in setup().', 'Servo gate; फिर setup() में gate.attach(6);', 'Servo gate; phir setup() mein gate.attach(6);'), t3('gate.write(90) opens, gate.write(0) shuts.', 'gate.write(90) खोलता है, gate.write(0) बंद करता है।', 'gate.write(90) kholta hai, gate.write(0) band karta hai.')],
    tests: [T('wsv', 20, W.servo(6)), T('wso', 20, W.sonar(9, 10)),
      T('open', 30, { label: t3('Someone close: it opens to 90°', 'कोई पास: 90° तक खुलता है', 'Koi paas: 90° tak khulta hai'), run: (K) => gateRun(K, 'open') }),
      T('shut', 30, { label: t3('They leave: it shuts to 0°', 'वे चले गए: 0° पर बंद', 'Woh chale gaye: 0° par band'), run: (K) => gateRun(K, 'shut') })] },

  { id: 'm-lab-fever', band: 'M', v: 1, pts: 100, bonus: 20, mins: 25, board: 'uno', drawer: ['lm35', 'led', 'resistor'], code: BLANK,
    title: t3('Fever check at the health camp', 'स्वास्थ्य शिविर में बुख़ार जाँच', 'Health camp mein bukhaar jaanch'),
    story: t3('At the village health camp (SDG 3: good health) a quick light shows who may have a fever.', 'गाँव के स्वास्थ्य शिविर में (SDG 3: अच्छा स्वास्थ्य) एक बत्ती जल्दी बताती है कि किसे बुख़ार हो सकता है।', 'Gaon ke health camp mein (SDG 3: achchha swasthya) ek batti jaldi batati hai ki kise bukhaar ho sakta hai.'),
    goal: t3('LM35 on A0. 38 °C or more: red LED on pin 12. Below 38 °C: green LED on pin 11. Never both.', 'LM35, A0 पर। 38 °C या ज़्यादा: पिन 12 की लाल LED। 38 °C से कम: पिन 11 की हरी LED। दोनों कभी नहीं।', 'LM35, A0 par. 38 °C ya zyada: pin 12 ki red LED. 38 °C se kam: pin 11 ki green LED. Dono kabhi nahi.'),
    hints: [t3('°C = analogRead(A0) × 500.0 / 1023 (10 mV for each °C).', '°C = analogRead(A0) × 500.0 / 1023 (हर °C पर 10 mV)।', '°C = analogRead(A0) × 500.0 / 1023 (har °C par 10 mV).'), t3('Click the LM35 to warm or cool it.', 'LM35 पर क्लिक करके उसे गरम या ठंडा कीजिए।', 'LM35 par click karke use garam ya thanda kijiye.')],
    tests: [T('wlm', 20, W.analog('A0', 'temp', 30, 40, 12, t3('LM35', 'LM35', 'LM35'))), T('wr', 10, W.led(12, 'red')), T('wg', 10, W.led(11, 'green')),
      T('ok', 30, { label: t3('Normal: green only', 'सामान्य: सिर्फ़ हरी', 'Normal: sirf green'), run: (K) => feverAt(K, K.between(340, 370) / 10, false) }),
      T('fever', 30, { label: t3('Fever: red only', 'बुख़ार: सिर्फ़ लाल', 'Bukhaar: sirf red'), run: (K) => feverAt(K, K.between(390, 415) / 10, true) })] },

  { id: 'm-lab-sos', band: 'M', v: 1, pts: 100, bonus: 20, mins: 25, board: 'uno', drawer: ['led', 'resistor'], code: BLANK,
    title: t3('SOS from the flood', 'बाढ़ से SOS', 'Baadh se SOS'),
    story: t3('A family is stuck on a roof after a flood. Their torch can send SOS in Morse code: · · · – – – · · ·', 'बाढ़ के बाद एक परिवार छत पर फँसा है। उनकी टॉर्च मोर्स कोड में SOS भेज सकती है: · · · – – – · · ·', 'Baadh ke baad ek parivaar chhat par phansa hai. Unki torch Morse code mein SOS bhej sakti hai: · · · – – – · · ·'),
    goal: t3('LED on pin 7 flashes S O S: dot = 200 ms on, dash = 600 ms on, 200 ms off between flashes, then 1.5 s off and again.', 'पिन 7 की LED S O S चमकाए: बिंदु = 200 ms, डैश = 600 ms, चमकों के बीच 200 ms बंद, फिर 1.5 सेकंड बंद और फिर से।', 'Pin 7 ki LED S O S chamkaye: dot = 200 ms, dash = 600 ms, chamakon ke beech 200 ms band, phir 1.5 s band aur phir se.'),
    hints: [t3('Write a function dot() and a function dash().', 'एक फ़ंक्शन dot() और एक dash() लिखिए।', 'Ek function dot() aur ek dash() likhiye.'), t3('S is three dots, O is three dashes.', 'S तीन बिंदु है, O तीन डैश।', 'S teen dot hai, O teen dash.')],
    tests: [T('wire', 20, W.led(7)),
      T('nine', 40, { label: t3('9 flashes, then a long pause', '9 चमक, फिर लंबा विराम', '9 chamak, phir lamba viraam'), run: (K) => { const g = sosGroups(K); if (!g) return NEED(LED_W); return g.ok9 ? null : t3(`A group has ${g.n} flashes before the long pause: SOS has 9.`, `लंबे विराम से पहले ${g.n} चमक हैं: SOS में 9 होती हैं।`, `Lambe viraam se pehle ${g.n} chamak hain: SOS mein 9 hoti hain.`); } }),
      T('morse', 40, { label: t3('Short short short, long long long, short short short', 'छोटा ×3, लंबा ×3, छोटा ×3', 'Chhota ×3, lamba ×3, chhota ×3'), run: (K) => { const g = sosGroups(K); if (!g) return NEED(LED_W); return g.pattern === 'SSSLLLSSS' ? null : t3('The flashes are not dot-dot-dot, dash-dash-dash, dot-dot-dot (200 ms and 600 ms).', 'चमक बिंदु-बिंदु-बिंदु, डैश-डैश-डैश, बिंदु-बिंदु-बिंदु (200 ms और 600 ms) नहीं हैं।', 'Chamak dot-dot-dot, dash-dash-dash, dot-dot-dot (200 ms aur 600 ms) nahi hain.'); } })] },

  { id: 'm-lab-rgb', band: 'M', v: 1, pts: 100, bonus: 20, mins: 25, board: 'uno', drawer: ['rgb', 'resistor'], code: BLANK,
    title: t3('Festival colour light', 'त्योहार की रंगीन बत्ती', 'Tyohaar ki rangeen batti'),
    story: t3('Holi decorations: one RGB LED shows three colours in turn.', 'होली की सजावट: एक RGB LED बारी-बारी से तीन रंग दिखाती है।', 'Holi ki sajawat: ek RGB LED baari-baari se teen rang dikhati hai.'),
    goal: t3('RGB LED with R on pin 9, G on pin 10, B on pin 11 (a resistor on each). Red 1 s → green 1 s → blue 1 s, again and again.', 'RGB LED: R पिन 9, G पिन 10, B पिन 11 (हर एक पर रेज़िस्टर)। लाल 1 सेकंड → हरा 1 सेकंड → नीला 1 सेकंड, बार-बार।', 'RGB LED: R pin 9, G pin 10, B pin 11 (har ek par resistor). Red 1 s → green 1 s → blue 1 s, baar-baar.'),
    hints: [t3('The longest leg is the common cathode: it goes to GND.', 'सबसे लंबा पैर कॉमन कैथोड है: वह GND पर जाता है।', 'Sabse lamba pair common cathode hai: woh GND par jaata hai.'), t3('Only one colour pin HIGH at a time.', 'एक बार में एक ही रंग का पिन HIGH।', 'Ek baar mein ek hi rang ka pin HIGH.')],
    tests: [T('wr', 10, rgbWire('R', 9)), T('wg', 10, rgbWire('G', 10)), T('wb', 10, rgbWire('B', 11)),
      T('order', 40, { label: t3('Red → green → blue', 'लाल → हरा → नीला', 'Red → green → blue'), run: (K) => { const s = rgbSeq(K); if (!s) return NEED(t3('RGB LED', 'RGB LED', 'RGB LED')); return /RGBR|GBRG|BRGB/.test(s.list.map((x) => x.c).join('')) ? null : t3('The colours do not go red → green → blue.', 'रंग लाल → हरा → नीला क्रम में नहीं आते।', 'Rang red → green → blue kram mein nahi aate.'); } }),
      T('one', 30, { label: t3('One colour at a time, 1 s each', 'एक बार में एक रंग, हर एक 1 सेकंड', 'Ek baar mein ek rang, har ek 1 s'), run: (K) => { const s = rgbSeq(K); if (!s) return NEED(t3('RGB LED', 'RGB LED', 'RGB LED')); if (s.mixed) return t3('Two colours are on together.', 'दो रंग एक साथ जलते हैं।', 'Do rang ek saath jalte hain.'); const full = s.list.slice(1, -1); return full.length >= 3 && full.every((x) => near(x.d, 1000, 150)) ? null : t3('Each colour should stay 1 second.', 'हर रंग 1 सेकंड रहना चाहिए।', 'Har rang 1 second rehna chahiye.'); } })] },

  // ============================== Senior (Class 9-12)
  { id: 's-lab-thermo', band: 'S', practice: true, v: 1, pts: 100, bonus: 20, mins: 30, board: 'uno', drawer: ['lm35'], code: BLANK,
    title: t3('Classroom thermometer', 'कक्षा का थर्मामीटर', 'Classroom thermometer'),
    story: t3('In May the classroom gets very hot. Log the temperature so the school can plan shade and fans.', 'मई में कक्षा बहुत गरम हो जाती है। तापमान लिखते रहिए ताकि स्कूल छाया और पंखों की योजना बना सके।', 'May mein class bahut garam ho jaati hai. Temperature likhte rahiye taaki school chhaya aur pankhon ki yojana bana sake.'),
    goal: t3('LM35 on A0. Every second, print the temperature in °C on the Serial Monitor (e.g. "Temp: 27.4").', 'LM35, A0 पर। हर सेकंड Serial Monitor पर तापमान °C में छापिए (जैसे "Temp: 27.4")।', 'LM35, A0 par. Har second Serial Monitor par temperature °C mein chhapiye (jaise "Temp: 27.4").'),
    hints: [t3('Serial.begin(9600) in setup().', 'setup() में Serial.begin(9600)।', 'setup() mein Serial.begin(9600).'), t3('Use a float: analogRead(A0) * 500.0 / 1023.', 'float लीजिए: analogRead(A0) * 500.0 / 1023।', 'float lijiye: analogRead(A0) * 500.0 / 1023.')],
    tests: [T('wlm', 20, W.analog('A0', 'temp', 30, 40, 12, t3('LM35', 'LM35', 'LM35'))),
      T('rate', 20, { label: t3('A line every second', 'हर सेकंड एक लाइन', 'Har second ek line'), run: (K) => { const r = K.run(5200, null, (lab) => setInput(lab, 'temp', 30)); if (!r.ok) return NO_RUN; const n = numbersIn(r.serial).length; return n >= 4 && n <= 6 ? null : t3(`${n} readings in 5 seconds: print one each second.`, `5 सेकंड में ${n} रीडिंग: हर सेकंड एक छापिए।`, `5 second mein ${n} reading: har second ek chhapiye.`); } }),
      T('value', 60, { label: t3('The value is right (±1 °C)', 'मान सही है (±1 °C)', 'Value sahi hai (±1 °C)'), run: (K) => { const x = K.between(220, 440) / 10; const r = K.run(3200, null, (lab) => setInput(lab, 'temp', x)); if (!r.ok) return NO_RUN; const v = numbersIn(r.serial).pop(); return v !== undefined && near(v, x, 1) ? null : { t: t3('At {x} °C it prints {v}.', '{x} °C पर यह {v} छापता है।', '{x} °C par yeh {v} chhapta hai.'), a: { x, v: v === undefined ? '—' : v } }; } })] },

  { id: 's-lab-streetlight', band: 'S', v: 1, pts: 100, bonus: 20, mins: 30, board: 'uno', drawer: ['ldr', 'resistor', 'led'], code: BLANK,
    title: t3('Street light that does not flicker', 'न टिमटिमाने वाली स्ट्रीट लाइट', 'Na timtimane wali street light'),
    story: t3('At dusk the village street light keeps flicking on and off as clouds pass. Engineers fix this with two limits (hysteresis).', 'शाम को बादल गुज़रते समय गाँव की स्ट्रीट लाइट बार-बार जलती-बुझती है। इंजीनियर इसे दो सीमाओं (हिस्टैरिसीस) से ठीक करते हैं।', 'Shaam ko baadal guzarte samay gaon ki street light baar-baar jalti-bujhti hai. Engineer ise do seemaon (hysteresis) se theek karte hain.'),
    goal: t3('LDR 5V→A0, 10 kΩ A0→GND, LED pin 9. On when the room light is below 20 %, off above 50 %; in between it keeps what it was.', 'LDR 5V→A0, 10 kΩ A0→GND, LED पिन 9। रूम लाइट 20 % से कम हो तो जले, 50 % से ज़्यादा हो तो बुझे; बीच में जैसी थी वैसी रहे।', 'LDR 5V→A0, 10 kΩ A0→GND, LED pin 9. Room light 20 % se kam ho to jale, 50 % se zyada ho to bujhe; beech mein jaisi thi waisi rahe.'),
    hints: [t3('Print analogRead(A0) and set the slider to 20 % and 50 % to find your two numbers.', 'analogRead(A0) छापिए और स्लाइडर 20 % और 50 % पर रखकर अपने दो नंबर ढूँढिए।', 'analogRead(A0) chhapiye aur slider 20 % aur 50 % par rakh kar apne do number dhoondhiye.'), t3('Keep the lamp\'s state in a variable: only change it beyond a limit.', 'लैंप की हालत एक वेरिएबल में रखिए: सीमा पार होने पर ही बदलिए।', 'Lamp ki haalat ek variable mein rakhiye: seema paar hone par hi badaliye.')],
    tests: [T('wled', 10, W.led(9)), T('wldr', 10, W.analog('A0', 'light', 0.05, 0.95, 150, t3('light sensor', 'रोशनी सेंसर', 'light sensor'))),
      T('dark', 20, { label: t3('Dark: on', 'अँधेरा: जलती है', 'Andhera: jalti hai'), run: (K) => lampAt(K, 9, 0.1, true) }),
      T('bright', 20, { label: t3('Bright: off', 'तेज़ रोशनी: बुझी', 'Tez roshni: bujhi'), run: (K) => lampAt(K, 9, 0.8, false) }),
      T('hold', 40, { label: t3('In between, it keeps its state', 'बीच में, हालत वही रहती है', 'Beech mein, haalat wahi rehti hai'), run: (K) => { const i = K.led(9); if (i < 0) return NEED(LED_W); const mid = K.between(28, 42) / 100; const a = K.run(3000, (lab, t) => { if (t === 0) setInput(lab, 'light', 0.08); if (t === 1500) setInput(lab, 'light', mid); }); const b = K.run(3000, (lab, t) => { if (t === 0) setInput(lab, 'light', 0.85); if (t === 1500) setInput(lab, 'light', mid); }); if (!a.ok || !b.ok) return NO_RUN; const onA = a.frames[a.frames.length - 1].led[i], onB = b.frames[b.frames.length - 1].led[i]; return onA && !onB ? null : { t: t3('At {p} % light the lamp should stay as it was (on after dark, off after bright).', '{p} % रोशनी पर लैंप जैसा था वैसा रहना चाहिए (अँधेरे के बाद जला, तेज़ रोशनी के बाद बुझा)।', '{p} % roshni par lamp jaisa tha waisa rehna chahiye (andhere ke baad jala, tez roshni ke baad bujha).'), a: { p: Math.round(mid * 100) } }; } })] },

  { id: 's-lab-dustbin', band: 'S', v: 2, pts: 100, bonus: 20, mins: 30, board: 'uno', drawer: ['hcsr04', 'servo'], code: '#include <Servo.h>\n' + SONAR,
    title: t3('No-touch dustbin', 'बिना छुए खुलने वाला कूड़ेदान', 'Bina chhue khulne wala kooda-daan'),
    story: t3('Swachh Bharat in the canteen: the lid opens when a hand comes close, and closes 2 seconds after it leaves.', 'कैंटीन में स्वच्छ भारत: हाथ पास आने पर ढक्कन खुले, और हाथ हटने के 2 सेकंड बाद बंद हो।', 'Canteen mein Swachh Bharat: haath paas aane par dhakkan khule, aur haath hatne ke 2 second baad band ho.'),
    goal: t3('HC-SR04 trig 9, echo 10; servo on pin 3. Hand closer than 15 cm → 90° (open). 2 s after the hand has gone → 0° (shut).', 'HC-SR04 trig 9, echo 10; सर्वो पिन 3 पर। हाथ 15 cm से पास → 90° (खुला)। हाथ हटने के 2 सेकंड बाद → 0° (बंद)।', 'HC-SR04 trig 9, echo 10; servo pin 3 par. Haath 15 cm se paas → 90° (khula). Haath hatne ke 2 second baad → 0° (band).'),
    hints: [t3('millis() tells the time since start: remember when the hand was last seen.', 'millis() शुरू से बीता समय बताता है: हाथ आख़िरी बार कब दिखा, याद रखिए।', 'millis() shuru se beeta time batata hai: haath aakhri baar kab dikha, yaad rakhiye.'), t3('Shut when millis() - lastSeen > 2000.', 'जब millis() - lastSeen > 2000 हो, बंद कीजिए।', 'Jab millis() - lastSeen > 2000 ho, band kijiye.')],
    tests: [T('wsv', 10, W.servo(3)), T('wso', 10, W.sonar(9, 10)),
      T('open', 25, { label: t3('A hand opens the lid', 'हाथ से ढक्कन खुलता है', 'Haath se dhakkan khulta hai'), run: (K) => binRun(K, 'open') }),
      T('wait', 30, { label: t3('It stays open after the hand leaves', 'हाथ हटने के बाद भी खुला रहता है', 'Haath hatne ke baad bhi khula rehta hai'), run: (K) => binRun(K, 'wait') }),
      T('shut', 25, { label: t3('Then it shuts by itself', 'फिर अपने-आप बंद होता है', 'Phir apne-aap band hota hai'), run: (K) => binRun(K, 'shut') })] },

  { id: 's-lab-fan', band: 'S', v: 1, pts: 100, bonus: 20, mins: 30, board: 'uno', drawer: ['motor', 'npn', 'diode', 'resistor', 'pot'], code: BLANK,
    title: t3('Fan speed controller', 'पंखे की रफ़्तार नियंत्रक', 'Pankhe ki raftaar niyantrak'),
    story: t3('A small fan for the school\'s seedling shed: a knob sets its speed, and it must not damage the Arduino.', 'स्कूल की पौधशाला के लिए छोटा पंखा: नॉब उसकी रफ़्तार तय करे, और Arduino को नुक़सान न हो।', 'School ki paudhshala ke liye chhota pankha: knob uski raftaar tay kare, aur Arduino ko nuksaan na ho.'),
    goal: t3('Motor switched by an NPN transistor from pin 9 (1 kΩ to the base), a diode across the motor, knob on A0: knob at 0 → stopped, more knob → faster.', 'पिन 9 से NPN ट्रांज़िस्टर (बेस पर 1 kΩ) मोटर चलाए, मोटर के पार डायोड, A0 पर नॉब: नॉब 0 → रुका, ज़्यादा नॉब → तेज़।', 'Pin 9 se NPN transistor (base par 1 kΩ) motor chalaye, motor ke paar diode, A0 par knob: knob 0 → ruka, zyada knob → tez.'),
    hints: [t3('Motor + to 5V, motor − to the collector; emitter to GND.', 'मोटर + को 5V, मोटर − को कलेक्टर; एमिटर GND पर।', 'Motor + ko 5V, motor − ko collector; emitter GND par.'), t3('The diode\'s band (cathode) faces the motor\'s + side.', 'डायोड की पट्टी (कैथोड) मोटर के + की तरफ़।', 'Diode ki patti (cathode) motor ke + ki taraf.')],
    tests: [T('wmo', 25, { label: t3('The motor runs from pin 9', 'मोटर पिन 9 से चलती है', 'Motor pin 9 se chalti hai'), run: (K) => (K.motor(9) >= 0 ? null : t3('Pin 9 HIGH does not spin the motor. Use the transistor: base through 1 kΩ to pin 9, collector to motor −, emitter to GND, motor + to 5V.', 'पिन 9 HIGH से मोटर नहीं घूमती। ट्रांज़िस्टर लगाइए: बेस 1 kΩ से पिन 9, कलेक्टर मोटर − से, एमिटर GND, मोटर + को 5V।', 'Pin 9 HIGH se motor nahi ghoomti. Transistor lagaiye: base 1 kΩ se pin 9, collector motor − se, emitter GND, motor + ko 5V.')) }),
      T('diode', 15, { label: t3('A diode protects the transistor', 'डायोड ट्रांज़िस्टर को बचाता है', 'Diode transistor ko bachata hai'), run: (K) => (flyback(K) ? null : t3('Put the diode across the motor: band (cathode) to the motor\'s +, the other end to its −.', 'डायोड मोटर के पार लगाइए: पट्टी (कैथोड) मोटर के + पर, दूसरा सिरा − पर।', 'Diode motor ke paar lagaiye: patti (cathode) motor ke + par, doosra sira − par.')) }),
      T('stop', 20, { label: t3('Knob at 0: the fan stops', 'नॉब 0: पंखा रुकता है', 'Knob 0: pankha rukta hai'), run: (K) => { const m = K.motor(9); if (m < 0) return NEED(t3('motor', 'मोटर', 'motor')); const r = K.run(2000, null, (lab) => setInput(lab, 'pot', K.knob('A0', 0))); if (!r.ok) return NO_RUN; return r.frames[r.frames.length - 1].motor[m] < 40 ? null : t3('With the knob at 0 the fan still turns.', 'नॉब 0 पर भी पंखा घूमता है।', 'Knob 0 par bhi pankha ghoomta hai.'); } }),
      T('speed', 40, { label: t3('More knob, faster fan', 'ज़्यादा नॉब, तेज़ पंखा', 'Zyada knob, tez pankha'), run: (K) => { const m = K.motor(9); if (m < 0) return NEED(t3('motor', 'मोटर', 'motor')); const w = []; for (const x of [0.35, 0.95]) { const r = K.run(2500, null, (lab) => setInput(lab, 'pot', K.knob('A0', x))); if (!r.ok) return NO_RUN; w.push(r.frames[r.frames.length - 1].motor[m]); } return w[0] > 60 && w[1] > w[0] * 1.25 ? null : t3('The fan does not go faster as the knob turns up (use analogWrite on pin 9).', 'नॉब बढ़ाने पर पंखा तेज़ नहीं होता (पिन 9 पर analogWrite लगाइए)।', 'Knob badhane par pankha tez nahi hota (pin 9 par analogWrite lagaiye).'); } })] },

  { id: 's-lab-tank', band: 'S', v: 1, pts: 100, bonus: 20, mins: 30, board: 'uno', drawer: ['hcsr04', 'buzzer'], code: SONAR,
    title: t3('Water tank level meter', 'पानी की टंकी का लेवल मीटर', 'Paani ki tanki ka level meter'),
    story: t3('The school\'s overhead tank overflows every morning (SDG 6: clean water). A sensor at the top of the 100 cm deep tank can stop the waste.', 'स्कूल की छत वाली टंकी हर सुबह भरकर बहती है (SDG 6: स्वच्छ पानी)। 100 cm गहरी टंकी के ऊपर लगा सेंसर बर्बादी रोक सकता है।', 'School ki chhat wali tanki har subah bhar kar behti hai (SDG 6: swachh paani). 100 cm gehri tanki ke upar laga sensor barbaadi rok sakta hai.'),
    goal: t3('HC-SR04 at the top (trig 9, echo 10). Print "Level: N%" (N = 100 − distance in cm). Buzzer on pin 8 sounds when the level is 90 % or more.', 'ऊपर HC-SR04 (trig 9, echo 10)। "Level: N%" छापिए (N = 100 − दूरी cm में)। लेवल 90 % या ज़्यादा हो तो पिन 8 का बज़र बजे।', 'Upar HC-SR04 (trig 9, echo 10). "Level: N%" chhapiye (N = 100 − doori cm mein). Level 90 % ya zyada ho to pin 8 ka buzzer baje.'),
    hints: [t3('Water near the top = a small distance = a high level.', 'पानी ऊपर के पास = छोटी दूरी = ऊँचा लेवल।', 'Paani upar ke paas = chhoti doori = ooncha level.'), t3('constrain(level, 0, 100) keeps it between 0 and 100.', 'constrain(level, 0, 100) उसे 0 और 100 के बीच रखता है।', 'constrain(level, 0, 100) use 0 aur 100 ke beech rakhta hai.')],
    tests: [T('wso', 10, W.sonar(9, 10)), T('wbz', 10, W.buzzer(8)),
      T('level', 40, { label: t3('The level is printed right (±3 %)', 'लेवल सही छपता है (±3 %)', 'Level sahi chhapta hai (±3 %)'), run: (K) => { const d = K.between(20, 75); const r = K.run(2500, null, (lab) => setInput(lab, 'dist', d)); if (!r.ok) return NO_RUN; const v = numbersIn(r.serial.split(/\r?\n/).filter((l) => /level/i.test(l)).join('\n')).pop(); return v !== undefined && near(v, 100 - d, 3) ? null : { t: t3('Water {d} cm below the sensor: it prints {v}, the level is {w} %.', 'पानी सेंसर से {d} cm नीचे: यह {v} छापता है, लेवल {w} % है।', 'Paani sensor se {d} cm neeche: yeh {v} chhapta hai, level {w} % hai.'), a: { d, v: v === undefined ? '—' : v, w: 100 - d } }; } }),
      T('full', 20, { label: t3('Nearly full: the alarm sounds', 'लगभग भरी: अलार्म बजता है', 'Lagbhag bhari: alarm bajta hai'), run: (K) => beepAt(K, K.between(4, 8), true) }),
      T('quiet', 20, { label: t3('Not full: no alarm', 'भरी नहीं: अलार्म नहीं', 'Bhari nahi: alarm nahi'), run: (K) => beepAt(K, K.between(30, 60), false) })] },

  { id: 's-lab-reaction', band: 'S', v: 1, pts: 100, bonus: 20, mins: 30, board: 'uno', drawer: ['led', 'resistor', 'button'], code: BLANK,
    title: t3('Reaction-time game', 'प्रतिक्रिया समय का खेल', 'Reaction time ka khel'),
    story: t3('For the science fair: how fast are you? Wait for the light, then press as fast as you can.', 'विज्ञान मेले के लिए: आप कितने तेज़ हैं? बत्ती का इंतज़ार कीजिए, फिर जितनी जल्दी हो सके दबाइए।', 'Science fair ke liye: aap kitne tez hain? Batti ka intezaar kijiye, phir jitni jaldi ho sake dabaiye.'),
    goal: t3('LED pin 12, button pin 2. Wait 2-4 s (random), LED on, print the milliseconds until the button press. A press before the light: print "Too soon".', 'LED पिन 12, बटन पिन 2। 2-4 सेकंड (रैंडम) रुकिए, LED जलाइए, बटन दबने तक के मिलीसेकंड छापिए। बत्ती से पहले दबाया: "Too soon" छापिए।', 'LED pin 12, button pin 2. 2-4 s (random) rukiye, LED jalaiye, button dabne tak ke milliseconds chhapiye. Batti se pehle dabaya: "Too soon" chhapiye.'),
    hints: [t3('random(2000, 4000) gives the wait; check the button while you wait.', 'random(2000, 4000) इंतज़ार देता है; इंतज़ार के दौरान बटन देखते रहिए।', 'random(2000, 4000) intezaar deta hai; intezaar ke dauraan button dekhte rahiye.'), t3('start = millis() when the LED comes on; millis() - start when pressed.', 'LED जलते समय start = millis(); दबने पर millis() - start।', 'LED jalte samay start = millis(); dabne par millis() - start.')],
    tests: [T('wled', 10, W.led(12)), T('wbt', 10, W.button(2)),
      T('light', 20, { label: t3('The light comes on after a wait', 'इंतज़ार के बाद बत्ती जलती है', 'Intezaar ke baad batti jalti hai'), run: (K) => { const i = K.led(12); if (i < 0) return NEED(LED_W); const r = K.run(6000); if (!r.ok) return NO_RUN; const on = r.frames.find((f) => f.led[i]); return on && on.t >= 1500 ? null : t3('The LED should come on after a wait of 2-4 seconds.', 'LED 2-4 सेकंड के इंतज़ार के बाद जलनी चाहिए।', 'LED 2-4 second ke intezaar ke baad jalni chahiye.'); } }),
      T('time', 40, { label: t3('The reaction time is right (±40 ms)', 'प्रतिक्रिया समय सही (±40 ms)', 'Reaction time sahi (±40 ms)'), run: (K) => { const i = K.led(12), b = K.button(2); if (i < 0 || b < 0) return NEED(t3('LED and the button', 'LED और बटन', 'LED aur button')); const react = K.between(25, 45) * 10; let onAt = -1; const r = K.run(7000, (lab, t) => { const o = lab.obs.leds[lab.parts[i].uid]; if (onAt < 0 && o && o.on) onAt = t; press(lab, b, onAt >= 0 && t >= onAt + react && t < onAt + react + 150); }); if (!r.ok) return NO_RUN; const v = numbersIn(r.serial).pop(); return v !== undefined && near(v, react, 40) ? null : { t: t3('Pressed {m} ms after the light: it printed {v}.', 'बत्ती के {m} ms बाद दबाया: इसने {v} छापा।', 'Batti ke {m} ms baad dabaya: isne {v} chhapa.'), a: { m: react, v: v === undefined ? '—' : v } }; } }),
      T('soon', 20, { label: t3('Too early: "Too soon"', 'बहुत जल्दी: "Too soon"', 'Bahut jaldi: "Too soon"'), run: (K) => { const b = K.button(2); if (b < 0) return NEED(t3('button', 'बटन', 'button')); const p0 = K.between(4, 9) * 100; const r = K.run(2500, (lab, t) => press(lab, b, t >= p0 && t < p0 + 200)); if (!r.ok) return NO_RUN; return /too\s*soon/i.test(r.serial) ? null : t3('A press before the light does not print "Too soon".', 'बत्ती से पहले दबाने पर "Too soon" नहीं छपता।', 'Batti se pehle dabane par "Too soon" nahi chhapta.'); } })] },
];

/* ---------------------------------------------------------------- helpers of the tests */
function trafficSeq(K) {
  const ids = { R: K.led(10, 'red'), Y: K.led(11, 'yellow'), G: K.led(12, 'green') };
  if (Object.values(ids).some((i) => i < 0)) return null;
  return K.memo('traffic', () => {
    const r = K.run(12000); if (!r.ok) return { list: [], two: false };
    let two = false; const list = [];
    for (const f of r.frames) {
      const on = Object.entries(ids).filter(([, i]) => f.led[i]).map(([c]) => c);
      if (on.length > 1 && f.t > 100) two = true;
      const c = on.length === 1 ? on[0] : '-';
      const last = list[list.length - 1];
      if (last && last.c === c) last.d += 10; else list.push({ c, d: 10 });
    }
    return { list: list.filter((x) => x.c !== '-' || x.d > 60).filter((x) => x.c !== '-'), two };
  });
}
function rgbWire(c, pin) {
  return { label: t3(`RGB ${c} on pin ${pin}`, `RGB का ${c} पिन ${pin} पर`, `RGB ka ${c} pin ${pin} par`),
    run: (K) => (K.rgb({ R: 9, G: 10, B: 11 })[c] >= 0 ? null : t3(`Pin ${pin} does not light only the ${c} of an RGB LED. Its leg goes through a resistor to pin ${pin}; the longest leg to GND.`, `पिन ${pin} से RGB LED का सिर्फ़ ${c} नहीं जलता। उसका पैर रेज़िस्टर से पिन ${pin} पर; सबसे लंबा पैर GND पर।`, `Pin ${pin} se RGB LED ka sirf ${c} nahi jalta. Uska pair resistor se pin ${pin} par; sabse lamba pair GND par.`)) };
}
function rgbSeq(K) {
  const w = K.rgb({ R: 9, G: 10, B: 11 }); if (w.R < 0 || w.G < 0 || w.B < 0) return null;
  return K.memo('rgbseq', () => {
    const r = K.run(7000); if (!r.ok) return { list: [], mixed: false };
    let mixed = false; const list = [];
    for (const f of r.frames) {
      const ch = f.rgb[w.R] || {}; const on = ['R', 'G', 'B'].filter((c) => ch[c]);
      if (on.length > 1 && f.t > 100) mixed = true;
      const c = on.length === 1 ? on[0] : '-'; const last = list[list.length - 1];
      if (last && last.c === c) last.d += 10; else list.push({ c, d: 10 });
    }
    return { list: list.filter((x) => x.c !== '-'), mixed };
  });
}
function lampAt(K, pin, light, want) {
  const i = K.led(pin); if (i < 0) return NEED(LED_W);
  const r = K.run(2000, null, (lab) => setInput(lab, 'light', light)); if (!r.ok) return NO_RUN;
  const on = !!r.frames[r.frames.length - 1].led[i];
  if (on === want) return null;
  return want ? t3('In the dark the lamp stays off.', 'अँधेरे में लैंप बुझा रहता है।', 'Andhere mein lamp bujha rehta hai.') : t3('In bright light the lamp is still on: it wastes power.', 'तेज़ रोशनी में भी लैंप जलता है: बिजली बर्बाद।', 'Tez roshni mein bhi lamp jalta hai: bijli barbaad.');
}
function beepAt(K, cm, want) {
  if (!K.sonar(9, 10) || !K.buzzer(8)) return NEED(t3('sensor and the buzzer', 'सेंसर और बज़र', 'sensor aur buzzer'));
  const r = K.run(2500, null, (lab) => setInput(lab, 'dist', cm)); if (!r.ok) return NO_RUN;
  const beeps = r.frames.some((f) => f.t > 400 && f.tone > 0);
  if (beeps === want) return null;
  return want ? { t: t3('At {cm} cm the buzzer is quiet.', '{cm} cm पर बज़र चुप है।', '{cm} cm par buzzer chup hai.'), a: { cm } } : { t: t3('At {cm} cm the buzzer still sounds.', '{cm} cm पर भी बज़र बजता है।', '{cm} cm par bhi buzzer bajta hai.'), a: { cm } };
}
function gateRun(K, part) {
  const s = K.servo(6); if (s < 0 || !K.sonar(9, 10)) return NEED(t3('servo and the sensor', 'सर्वो और सेंसर', 'servo aur sensor'));
  const near1 = K.between(5, 15), far1 = K.between(35, 90);
  const r = K.memo('gate', () => K.run(6000, (lab, t) => { if (t === 0) setInput(lab, 'dist', far1); if (t === 2000) setInput(lab, 'dist', near1); if (t === 4000) setInput(lab, 'dist', far1); }));
  if (!r.ok) return NO_RUN;
  const a = (ms) => at(r.frames, ms).servo[s];
  if (part === 'open') return near(a(3900), 90, 6) ? null : { t: t3('Someone at {cm} cm: the gate is at {a}°, not 90°.', '{cm} cm पर कोई: गेट {a}° पर है, 90° पर नहीं।', '{cm} cm par koi: gate {a}° par hai, 90° par nahi.'), a: { cm: near1, a: Math.round(a(3900)) } };
  return near(a(1900), 0, 6) && near(a(5900), 0, 6) ? null : t3('With nobody near, the gate does not stay shut at 0°.', 'कोई पास न हो तो गेट 0° पर बंद नहीं रहता।', 'Koi paas na ho to gate 0° par band nahi rehta.');
}
function feverAt(K, temp, fever) {
  const r0 = K.led(12, 'red'), g0 = K.led(11, 'green'); if (r0 < 0 || g0 < 0) return NEED(t3('two LEDs', 'दोनों LED', 'dono LED'));
  const r = K.run(2000, null, (lab) => setInput(lab, 'temp', temp)); if (!r.ok) return NO_RUN;
  const f = r.frames[r.frames.length - 1]; const red = !!f.led[r0], green = !!f.led[g0];
  if (red === fever && green === !fever) return null;
  return { t: t3('At {x} °C: red {r}, green {g}.', '{x} °C पर: लाल {r}, हरी {g}।', '{x} °C par: red {r}, green {g}.'), a: { x: temp, r: red ? t3('on', 'जली', 'on') : t3('off', 'बुझी', 'off'), g: green ? t3('on', 'जली', 'on') : t3('off', 'बुझी', 'off') } };
}
function sosGroups(K) {
  const i = K.led(7); if (i < 0) return null;
  return K.memo('sos', () => {
    const r = K.run(12000); if (!r.ok) return { n: 0, ok9: false, pattern: '' };
    const rs = runs(r.frames, (f) => f.led[i]);
    // groups of flashes split by a pause of 1 s or more; the first whole group is judged
    const groups = []; let cur = [];
    for (const x of rs) { const d = x.t1 - x.t0; if (x.v) cur.push(d); else if (d >= 1000) { if (cur.length) groups.push(cur); cur = []; } }
    const g = groups[0] || cur;
    return { n: g.length, ok9: g.length === 9, pattern: g.map((d) => (d < 400 ? 'S' : 'L')).join('') + (g.every((d) => near(d, 200, 60) || near(d, 600, 100)) ? '' : '?') };
  });
}
/** the doorbell's run: the button is pressed twice, at times that change with the seed (so a sketch has to read it) */
function bellRun(K) {
  const b = K.button(2); if (b < 0 || !K.buzzer(8)) return { need: NEED(t3('button and the buzzer', 'बटन और बज़र', 'button aur buzzer')) };
  return K.memo('bell', () => {
    const a1 = K.between(600, 1400), z1 = a1 + K.between(700, 1200), a2 = z1 + K.between(700, 1200), z2 = a2 + K.between(500, 900);
    const presses = [[a1, z1], [a2, z2]];
    const r = K.run(z2 + 900, (lab, t) => press(lab, b, presses.some(([a, z]) => t >= a && t < z)));
    return { r, presses };
  });
}
/** the dustbin's run: a hand comes and goes twice, at times that change with the seed (so a sketch has to measure) */
function binRun(K, part) {
  const s = K.servo(3); if (s < 0 || !K.sonar(9, 10)) return NEED(t3('servo and the sensor', 'सर्वो और सेंसर', 'servo aur sensor'));
  const { r, visits } = K.memo('bin', () => {
    const ten = (a, b) => 10 * Math.round(K.between(a, b) / 10);
    const t1 = ten(800, 1600), t2 = t1 + ten(1500, 2200), t3 = t2 + ten(4300, 5000), t4 = t3 + ten(1500, 2200);
    const visits = [[t1, t2], [t3, t4]];
    return { visits, r: K.run(t4 + 4600, (lab, t) => { if (t === 0) setInput(lab, 'dist', 60); for (const [a, z] of visits) { if (t === a) setInput(lab, 'dist', 8); if (t === z) setInput(lab, 'dist', 60); } }) };
  });
  if (!r.ok) return NO_RUN;
  const a = (ms) => at(r.frames, ms).servo[s];
  const all = (fn) => visits.every(([t1, t2]) => fn(t1, t2));
  if (part === 'open') return all((t1) => near(a(t1 + 1400), 90, 6) && near(a(t1 - 100), 0, 6)) ? null : t3('A hand at 8 cm does not open the lid to 90° (or it was not shut at 0° before).', '8 cm पर हाथ से ढक्कन 90° तक नहीं खुलता (या पहले 0° पर बंद नहीं था)।', '8 cm par haath se dhakkan 90° tak nahi khulta (ya pehle 0° par band nahi tha).');
  if (part === 'wait') return all((t1, t2) => near(a(t2 + 1500), 90, 6)) ? null : t3('The lid shuts too soon: keep it open for 2 seconds after the hand leaves.', 'ढक्कन बहुत जल्दी बंद होता है: हाथ हटने के बाद 2 सेकंड खुला रखिए।', 'Dhakkan bahut jaldi band hota hai: haath hatne ke baad 2 second khula rakhiye.');
  return all((t1, t2) => near(a(t2 + 4000), 0, 6)) ? null : t3('The lid does not shut again after the hand has gone.', 'हाथ हटने के बाद ढक्कन फिर बंद नहीं होता।', 'Haath hatne ke baad dhakkan phir band nahi hota.');
}
function flyback(K) {
  const lab = K.fresh(); const d = lab.parts.filter((p) => p.type === 'diode'), m = lab.parts.filter((p) => p.type === 'motor');
  return d.some((x) => m.some((y) => lab.conn(x.ep.K, y.ep.P) && lab.conn(x.ep.A, y.ep.N)));
}
/** every number printed, in order */
export function numbersIn(s) { return (String(s).match(/-?\d+(?:\.\d+)?/g) || []).map(Number); }

export const labTaskById = (id) => LAB_TASKS.find((x) => x.id === id) || null;
