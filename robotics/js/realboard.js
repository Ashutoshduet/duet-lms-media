// DUET Robotics Lab 360 – "Send to my real board" (Build 22). A program that passed on the 360 bench runs on a real
// Arduino Uno R3, classic Arduino Nano (ATmega328P) or ESP32-WROOM DevKit, over the USB cable (Web Serial: Chrome or Edge
// on a computer). How: once per board the student puts DUET's live-link program on it (rbflash.js, the same firmware as
// DUET Jugnu, from fw/<board>.json); after that, "Run on my real board" keeps the program running here in the lab and the
// board's pins follow it over the cable (rblink.js): every pin the program sets is set on the real board, and every
// digitalRead / analogRead reads the real board's pin. Stop, unplugging, a hidden tab or closing the page puts every pin
// back to LOW / input (the board's own 4-second watchdog does it too if the cable or the page goes quiet).
// Before it starts: the pin-check (pins the real board keeps for itself, input-only and boot pins, analog pins, PWM, the
// servo / tone timers, at most 4 servos) and the feature check (what the live link cannot do: pulseIn, shiftOut, I²C
// screens, Wi-Fi … – those need the program compiled for the board, which the lab cannot do yet). Nothing is ever claimed
// for a board we did not build for: Uno R4, Nano Every / 33 / ESP32, ESP32-S2 / S3 / C3 and the Mega are refused by name.
// Where it cannot work (phones, tablets, Quest, Safari, Firefox without Web Serial, the Android app), the button explains why.
import { tx, L } from './i18n.js';
import { sheet, closeSheet, esc, t3 } from './schoolkit.js';
import { LiveLink, LinkError, realBoard, pinRule, REAL } from './rblink.js';
import { BoardInstaller } from './rbflash.js';

export const S = {
  btn: t3('🔌 Real board', '🔌 असली बोर्ड', '🔌 Asli board'),
  btnTitle: t3('Send to my real board (USB cable)', 'मेरे असली बोर्ड पर भेजिए (USB केबल)', 'Mere asli board par bhejiye (USB cable)'),
  title: t3('Send to my real board', 'मेरे असली बोर्ड पर भेजिए', 'Mere asli board par bhejiye'),
  intro: t3('Your program keeps running here in the lab, and the real board\'s pins follow it over the USB cable: an LED on pin 13 of your bench lights on pin 13 of your board, and a sensor on your board is read by your program.', 'आपका प्रोग्राम यहीं लैब में चलता रहता है, और असली बोर्ड के पिन USB केबल से उसके साथ चलते हैं: बेंच के पिन 13 वाली LED आपके बोर्ड के पिन 13 पर जलती है, और बोर्ड पर लगा सेंसर आपका प्रोग्राम पढ़ता है।', 'Aapka program yahin lab mein chalta rehta hai, aur asli board ke pins USB cable se uske saath chalte hain: bench ke pin 13 wali LED aapke board ke pin 13 par jalti hai, aur board par laga sensor aapka program padhta hai.'),
  whereH: t3('Where it works', 'यह कहाँ चलता है', 'Ye kahan chalta hai'),
  where: t3('Chrome or Edge on a laptop or desktop (Windows, Mac, Linux or a Chromebook) with a USB data cable. It does not work on phones, tablets, Meta Quest, the DUET Android app, Safari, Firefox without serial support, or a school panel without a USB port.', 'लैपटॉप या डेस्कटॉप (Windows, Mac, Linux या Chromebook) पर Chrome या Edge, और USB डेटा केबल। यह फ़ोन, टैबलेट, Meta Quest, DUET Android ऐप, Safari, सीरियल के बिना Firefox, या बिना USB पोर्ट वाले स्कूल पैनल पर नहीं चलता।', 'Laptop ya desktop (Windows, Mac, Linux ya Chromebook) par Chrome ya Edge, aur USB data cable. Ye phone, tablet, Meta Quest, DUET Android app, Safari, serial ke bina Firefox, ya bina USB port wale school panel par nahi chalta.'),
  noSerial: t3('This browser cannot talk to a USB board. Open Robotics Lab 360 in Chrome or Edge on a computer, plug the board in with a USB cable and try again.', 'यह ब्राउज़र USB बोर्ड से बात नहीं कर सकता। कंप्यूटर पर Chrome या Edge में Robotics Lab 360 खोलिए, बोर्ड को USB केबल से जोड़िए और फिर कोशिश कीजिए।', 'Ye browser USB board se baat nahi kar sakta. Computer par Chrome ya Edge mein Robotics Lab 360 kholiye, board ko USB cable se jodiye aur phir koshish kijiye.'),
  noSecure: t3('The page must be opened from https:// (or from this computer) to use a USB board.', 'USB बोर्ड के लिए पेज https:// से (या इसी कंप्यूटर से) खुला होना चाहिए।', 'USB board ke liye page https:// se (ya isi computer se) khula hona chahiye.'),
  inApp: t3('The DUET app cannot use a USB board. Open the lab in Chrome or Edge on a computer.', 'DUET ऐप USB बोर्ड इस्तेमाल नहीं कर सकता। कंप्यूटर पर Chrome या Edge में लैब खोलिए।', 'DUET app USB board use nahi kar sakta. Computer par Chrome ya Edge mein lab kholiye.'),
  inXR: t3('Take the headset off: a real board works from Chrome or Edge on a computer.', 'हेडसेट उतारिए: असली बोर्ड कंप्यूटर पर Chrome या Edge से चलता है।', 'Headset utaariye: asli board computer par Chrome ya Edge se chalta hai.'),
  benchBoard: t3('The board on your bench is {b}. The real-board link is made for the Arduino Uno R3, the classic Arduino Nano (ATmega328P) and the ESP32-WROOM DevKit: put one of those on the bench (Board) to use it.', 'आपकी बेंच पर बोर्ड {b} है। असली-बोर्ड लिंक Arduino Uno R3, पुराने (classic) Arduino Nano (ATmega328P) और ESP32-WROOM DevKit के लिए बना है: इनमें से एक बोर्ड बेंच पर लगाइए (Board)।', 'Aapki bench par board {b} hai. Asli-board link Arduino Uno R3, classic Arduino Nano (ATmega328P) aur ESP32-WROOM DevKit ke liye bana hai: inme se ek board bench par lagaiye (Board).'),
  notFor: t3('Not for: Uno R4, Nano Every, Nano 33, Nano ESP32, ESP32-S2 / S3 / C3, ESP32-CAM or the Mega (they are different chips; nothing is sent to them).', 'इनके लिए नहीं: Uno R4, Nano Every, Nano 33, Nano ESP32, ESP32-S2 / S3 / C3, ESP32-CAM या Mega (ये अलग चिप हैं; इन्हें कुछ नहीं भेजा जाता)।', 'Inke liye nahi: Uno R4, Nano Every, Nano 33, Nano ESP32, ESP32-S2 / S3 / C3, ESP32-CAM ya Mega (ye alag chip hain; inhe kuch nahi bheja jata).'),
  yourBoard: t3('Your board', 'आपका बोर्ड', 'Aapka board'),
  nanoNew: t3('Nano – new bootloader (most boards since 2018)', 'Nano – नया bootloader (2018 के बाद के ज़्यादातर बोर्ड)', 'Nano – naya bootloader (2018 ke baad ke zyadatar board)'),
  nanoOld: t3('Nano – old bootloader (many clone boards)', 'Nano – पुराना bootloader (कई क्लोन बोर्ड)', 'Nano – purana bootloader (kai clone board)'),
  step1: t3('1 · Check on the bench', '1 · बेंच पर जाँच', '1 · Bench par jaanch'),
  step2: t3('2 · Put DUET\'s link program on the board (once per board)', '2 · बोर्ड पर DUET का लिंक प्रोग्राम डालिए (हर बोर्ड पर एक बार)', '2 · Board par DUET ka link program daaliye (har board par ek baar)'),
  step2why: t3('This replaces the program now on the board with DUET\'s small link program. Do it once; after that every lab program runs on this board without installing again. (A program you upload with another tool replaces it: then install it again.)', 'यह बोर्ड पर अभी के प्रोग्राम की जगह DUET का छोटा लिंक प्रोग्राम डाल देता है। एक बार कीजिए; उसके बाद लैब का हर प्रोग्राम दोबारा डाले बिना इस बोर्ड पर चलता है। (किसी दूसरे टूल से अपलोड किया प्रोग्राम इसकी जगह ले लेता है: तब इसे फिर से डालिए।)', 'Ye board par abhi ke program ki jagah DUET ka chhota link program daal deta hai. Ek baar kijiye; uske baad lab ka har program dobara daale bina is board par chalta hai. (Kisi doosre tool se upload kiya program iski jagah le leta hai: tab ise phir se daaliye.)'),
  install: t3('Install on my board', 'मेरे बोर्ड पर डालिए', 'Mere board par daaliye'),
  installing: t3('Installing… {p}% – keep the cable in', 'डाल रहे हैं… {p}% – केबल लगी रहने दीजिए', 'Daal rahe hain… {p}% – cable lagi rehne dijiye'),
  checking: t3('Checking the program file…', 'प्रोग्राम फ़ाइल जाँच रहे हैं…', 'Program file jaanch rahe hain…'),
  espConnect: t3('Waking the ESP32\'s bootloader… (if it waits here, hold BOOT, tap EN, let go of BOOT)', 'ESP32 का bootloader जगा रहे हैं… (अगर यहीं रुक जाए: BOOT दबाए रखिए, EN दबाकर छोड़िए, फिर BOOT छोड़िए)', 'ESP32 ka bootloader jaga rahe hain… (agar yahin ruk jaye: BOOT dabaye rakhiye, EN daba ke chhodiye, phir BOOT chhodiye)'),
  installed: t3('Done ✓ DUET\'s link program is on the board. Now press "Run on my real board".', 'हो गया ✓ DUET का लिंक प्रोग्राम बोर्ड पर है। अब "मेरे असली बोर्ड पर चलाइए" दबाइए।', 'Ho gaya ✓ DUET ka link program board par hai. Ab "Mere asli board par chalaiye" dabaiye.'),
  cancel: t3('Cancel', 'रद्द कीजिए', 'Cancel kijiye'),
  step3: t3('3 · Run on the real board', '3 · असली बोर्ड पर चलाइए', '3 · Asli board par chalaiye'),
  run: t3('▶ Run on my real board', '▶ मेरे असली बोर्ड पर चलाइए', '▶ Mere asli board par chalaiye'),
  connecting: t3('Choose your board\'s port in the box the browser shows…', 'ब्राउज़र जो बॉक्स दिखाता है उसमें अपने बोर्ड का पोर्ट चुनिए…', 'Browser jo box dikhata hai usme apne board ka port chuniye…'),
  live: t3('● Live on {b}', '● {b} पर लाइव', '● {b} par live'),
  liveNote: t3('Your board follows the program. Stop sets every pin back to LOW.', 'आपका बोर्ड प्रोग्राम के साथ चल रहा है। Stop हर पिन को वापस LOW कर देता है।', 'Aapka board program ke saath chal raha hai. Stop har pin ko wapas LOW kar deta hai.'),
  ready: t3('● {b} connected – pins LOW', '● {b} जुड़ा है – पिन LOW', '● {b} juda hai – pins LOW'),
  runShort: t3('▶ Run on board', '▶ बोर्ड पर चलाइए', '▶ Board par chalaiye'),
  stopBoard: t3('■ Stop real board', '■ असली बोर्ड रोकिए', '■ Asli board rokiye'),
  disconnect: t3('Disconnect', 'डिस्कनेक्ट कीजिए', 'Disconnect kijiye'),
  stoppedSafe: t3('The real board stopped: every pin is LOW again.', 'असली बोर्ड रुक गया: हर पिन फिर से LOW है।', 'Asli board ruk gaya: har pin phir se LOW hai.'),
  stopped: t3('Stopped: {why}', 'रुक गया: {why}', 'Ruk gaya: {why}'),
  hidden: t3('This tab was hidden, so the real board stopped (pins LOW). Press Run on my real board again.', 'यह टैब छिप गया था, इसलिए असली बोर्ड रुक गया (पिन LOW)। फिर से "मेरे असली बोर्ड पर चलाइए" दबाइए।', 'Ye tab chhip gaya tha, isliye asli board ruk gaya (pins LOW). Phir se "Mere asli board par chalaiye" dabaiye.'),
  benchChanged: t3('The bench changed (another lesson or board), so the real board stopped.', 'बेंच बदल गई (दूसरा पाठ या बोर्ड), इसलिए असली बोर्ड रुक गया।', 'Bench badal gayi (doosra lesson ya board), isliye asli board ruk gaya.'),
  okRun: t3('Passed on the bench ✓', 'बेंच पर पास ✓', 'Bench par pass ✓'),
  okPins: t3('Pins fit the real {b} ✓', 'पिन असली {b} पर ठीक हैं ✓', 'Pins asli {b} par theek hain ✓'),
  okFeat: t3('Everything the program uses works over the cable ✓', 'प्रोग्राम जो कुछ इस्तेमाल करता है, सब केबल से चलता है ✓', 'Program jo kuch use karta hai, sab cable se chalta hai ✓'),
  lessonTodo: t3('The lesson\'s own check is not done yet – you can still try your board.', 'पाठ की अपनी जाँच अभी बाकी है – फिर भी आप अपना बोर्ड आज़मा सकते हैं।', 'Lesson ki apni jaanch abhi baaki hai – phir bhi aap apna board aazma sakte hain.'),
  pinsUsed: t3('Pins your program used on the bench: {list}', 'बेंच पर आपके प्रोग्राम ने ये पिन इस्तेमाल किए: {list}', 'Bench par aapke program ne ye pins use kiye: {list}'),
  none: t3('none yet', 'अभी कोई नहीं', 'abhi koi nahi'),
  helpH: t3('Help: cable, driver, port, buttons', 'मदद: केबल, ड्राइवर, पोर्ट, बटन', 'Madad: cable, driver, port, buttons'),
  hCable: t3('Use a USB data cable. Many phone cables only charge: if no port appears, try another cable.', 'USB डेटा केबल लगाइए। कई फ़ोन केबल सिर्फ़ चार्ज करती हैं: अगर कोई पोर्ट नहीं दिखे, तो दूसरी केबल आज़माइए।', 'USB data cable lagaiye. Kai phone cable sirf charge karti hain: agar koi port na dikhe, to doosri cable aazmaiye.'),
  hDriver: t3('Clone boards use a CH340 or CP2102 USB chip. Windows and Mac usually find it by themselves; if the board does not appear, your teacher installs the maker\'s driver for that chip once (CH340: WCH, CP2102: Silicon Labs) and restarts the browser.', 'क्लोन बोर्ड में CH340 या CP2102 USB चिप होती है। Windows और Mac इसे आमतौर पर ख़ुद पहचान लेते हैं; अगर बोर्ड नहीं दिखता, तो आपके शिक्षक उस चिप के निर्माता का ड्राइवर एक बार डालें (CH340: WCH, CP2102: Silicon Labs) और ब्राउज़र दोबारा खोलें।', 'Clone board mein CH340 ya CP2102 USB chip hoti hai. Windows aur Mac ise aam taur par khud pehchaan lete hain; agar board nahi dikhta, to aapke teacher us chip ke maker ka driver ek baar daalein (CH340: WCH, CP2102: Silicon Labs) aur browser dobara kholein.'),
  hPort: t3('Which port? Unplug the board and look at the list, plug it in and look again: the new one is your board (Windows: COM3, COM4 …; Mac: cu.usbserial… or cu.usbmodem…; Linux: ttyUSB0 or ttyACM0). Close any other program that uses the board first.', 'कौन-सा पोर्ट? बोर्ड निकालकर सूची देखिए, फिर लगाकर दोबारा देखिए: जो नया आया वही आपका बोर्ड है (Windows: COM3, COM4 …; Mac: cu.usbserial… या cu.usbmodem…; Linux: ttyUSB0 या ttyACM0)। पहले कोई दूसरा प्रोग्राम जो बोर्ड इस्तेमाल कर रहा हो, उसे बंद कीजिए।', 'Kaun sa port? Board nikaal ke list dekhiye, phir laga ke dobara dekhiye: jo naya aaya wahi aapka board hai (Windows: COM3, COM4 …; Mac: cu.usbserial… ya cu.usbmodem…; Linux: ttyUSB0 ya ttyACM0). Pehle koi doosra program jo board use kar raha ho, use band kijiye.'),
  hNano: t3('Nano and "not in sync": many clone Nanos have the old bootloader. Pick "Nano – old bootloader" above and install again.', 'Nano और "not in sync": कई क्लोन Nano में पुराना bootloader होता है। ऊपर "Nano – पुराना bootloader" चुनिए और फिर से डालिए।', 'Nano aur "not in sync": kai clone Nano mein purana bootloader hota hai. Upar "Nano – purana bootloader" chuniye aur phir se daaliye.'),
  hEsp: t3('ESP32 that will not start installing: hold the BOOT button, tap EN (or RST), let go of BOOT, then press Install again. Its pins are 3.3 V: never connect a 5 V signal straight to an ESP32 pin.', 'ESP32 पर डालना शुरू न हो: BOOT बटन दबाए रखिए, EN (या RST) दबाकर छोड़िए, BOOT छोड़िए, फिर "डालिए" दोबारा दबाइए। इसके पिन 3.3 V के हैं: 5 V का सिग्नल कभी सीधे ESP32 के पिन से मत जोड़िए।', 'ESP32 par daalna shuru na ho: BOOT button dabaye rakhiye, EN (ya RST) daba ke chhodiye, BOOT chhodiye, phir "Daaliye" dobara dabaiye. Iske pins 3.3 V ke hain: 5 V ka signal kabhi seedhe ESP32 ke pin se mat jodiye.'),
  hSafe: t3('Safety: build and change the circuit with the cable out. Motors, pumps and servos need their own power, never the board\'s pin. The same circuit as on the bench: if a part burnt on the bench, it would burn for real too.', 'सुरक्षा: सर्किट केबल निकालकर बनाइए और बदलिए। मोटर, पंप और सर्वो को अपनी अलग बिजली चाहिए, बोर्ड का पिन नहीं। बेंच जैसा ही सर्किट: अगर बेंच पर कोई पुर्ज़ा जला, तो असल में भी जलेगा।', 'Suraksha: circuit cable nikaal ke banaiye aur badliye. Motor, pump aur servo ko apni alag power chahiye, board ka pin nahi. Bench jaisa hi circuit: agar bench par koi part jala, to asal mein bhi jalega.'),
  standalone: t3('The board follows the lab while the cable is in. A board that runs the program on its own, without the computer, needs the program compiled for it – the lab cannot do that yet.', 'केबल लगी रहने तक बोर्ड लैब के साथ चलता है। कंप्यूटर के बिना अपने-आप प्रोग्राम चलाने के लिए प्रोग्राम को उस बोर्ड के लिए compile करना पड़ता है – लैब अभी यह नहीं कर सकती।', 'Cable lagi rehne tak board lab ke saath chalta hai. Computer ke bina apne aap program chalane ke liye program ko us board ke liye compile karna padta hai – lab abhi ye nahi kar sakti.'),
  // the reasons (pin-check, feature check, the link and the installer)
  r_not_run: t3('Run the program on the bench first (green Run) and let it work for a moment.', 'पहले प्रोग्राम को बेंच पर चलाइए (हरा Run) और थोड़ी देर चलने दीजिए।', 'Pehle program ko bench par chalaiye (hara Run) aur thodi der chalne dijiye.'),
  r_edited: t3('You changed the code after the last run: press Run on the bench again.', 'आपने पिछली बार चलाने के बाद कोड बदला: बेंच पर फिर से Run दबाइए।', 'Aapne pichhli baar chalane ke baad code badla: bench par phir se Run dabaiye.'),
  r_run_error: t3('The program stopped with an error on the bench: fix it first.', 'प्रोग्राम बेंच पर एक त्रुटि के साथ रुक गया: पहले उसे ठीक कीजिए।', 'Program bench par ek error ke saath ruk gaya: pehle use theek kijiye.'),
  r_burnt: t3('A part burnt or the board\'s fuse tripped on the bench. On a real board that damages parts: fix the circuit first.', 'बेंच पर कोई पुर्ज़ा जल गया या बोर्ड का फ़्यूज़ उड़ गया। असली बोर्ड पर इससे पुर्ज़े ख़राब होते हैं: पहले सर्किट ठीक कीजिए।', 'Bench par koi part jal gaya ya board ka fuse ud gaya. Asli board par isse parts kharab hote hain: pehle circuit theek kijiye.'),
  r_python: t3('This is a Python board. The real-board link is for Arduino C++ programs on the Uno, Nano and ESP32.', 'यह Python बोर्ड है। असली-बोर्ड लिंक Uno, Nano और ESP32 के Arduino C++ प्रोग्रामों के लिए है।', 'Ye Python board hai. Asli-board link Uno, Nano aur ESP32 ke Arduino C++ programs ke liye hai.'),
  r_unsupported: t3('{fn} needs exact timing on the board itself, which the cable link cannot give. This program needs to be compiled for the board.', '{fn} को बोर्ड पर ही बिल्कुल सही समय चाहिए, जो केबल लिंक नहीं दे सकता। इस प्रोग्राम को बोर्ड के लिए compile करना होगा।', '{fn} ko board par hi bilkul sahi time chahiye, jo cable link nahi de sakta. Is program ko board ke liye compile karna hoga.'),
  r_library: t3('The library {lib} talks to its module by itself (I²C, SPI, one-wire, Wi-Fi …). The cable link only sets and reads pins: this program needs to be compiled for the board.', 'लाइब्रेरी {lib} अपने मॉड्यूल से ख़ुद बात करती है (I²C, SPI, one-wire, Wi-Fi …)। केबल लिंक सिर्फ़ पिन सेट करता और पढ़ता है: इस प्रोग्राम को बोर्ड के लिए compile करना होगा।', 'Library {lib} apne module se khud baat karti hai (I²C, SPI, one-wire, Wi-Fi …). Cable link sirf pins set karta aur padhta hai: is program ko board ke liye compile karna hoga.'),
  r_micro_us: t3('delayMicroseconds: the board follows within a few milliseconds, not microseconds.', 'delayMicroseconds: बोर्ड कुछ मिलीसेकंड में साथ चलता है, माइक्रोसेकंड में नहीं।', 'delayMicroseconds: board kuch milliseconds mein saath chalta hai, microseconds mein nahi.'),
  r_esp_volt: t3('ESP32 pins give and take 3.3 V: a 5 V sensor\'s signal needs a divider before it reaches a pin.', 'ESP32 के पिन 3.3 V देते और लेते हैं: 5 V सेंसर का सिग्नल पिन तक पहुँचने से पहले divider से होकर जाए।', 'ESP32 ke pins 3.3 V dete aur lete hain: 5 V sensor ka signal pin tak pahunchne se pehle divider se hokar jaye.'),
  r_serial_pin: t3('Pin {pin} is the board\'s USB serial line (pins 0 and 1): the cable link needs it. Use pins 2–13.', 'पिन {pin} बोर्ड की USB सीरियल लाइन है (पिन 0 और 1): केबल लिंक को इसकी ज़रूरत है। पिन 2–13 इस्तेमाल कीजिए।', 'Pin {pin} board ki USB serial line hai (pins 0 aur 1): cable link ko iski zaroorat hai. Pins 2–13 use kijiye.'),
  r_a_digital: t3('Pin {pin} is an analog pin (A0–A7). Over the cable it can only be read with analogRead; for on/off use pins 2–13.', 'पिन {pin} एक analog पिन है (A0–A7)। केबल से इसे सिर्फ़ analogRead से पढ़ सकते हैं; on/off के लिए पिन 2–13 लीजिए।', 'Pin {pin} ek analog pin hai (A0–A7). Cable se ise sirf analogRead se padh sakte hain; on/off ke liye pins 2–13 lijiye.'),
  r_pin: t3('Pin {pin} is not one the real board lets the link use.', 'पिन {pin} ऐसा पिन नहीं है जो असली बोर्ड लिंक को इस्तेमाल करने दे।', 'Pin {pin} aisa pin nahi hai jo asli board link ko use karne de.'),
  r_esp_boot: t3('GPIO {pin} is one of the ESP32\'s boot, flash or USB pins (0, 1, 2, 3, 5, 6–12, 15): the link keeps it free so the board always starts. Use GPIO 4, 13, 14, 16–19, 21–23, 25–27, 32 or 33.', 'GPIO {pin} ESP32 के boot, flash या USB पिनों में से है (0, 1, 2, 3, 5, 6–12, 15): लिंक इसे ख़ाली रखता है ताकि बोर्ड हमेशा चालू हो। GPIO 4, 13, 14, 16–19, 21–23, 25–27, 32 या 33 लीजिए।', 'GPIO {pin} ESP32 ke boot, flash ya USB pins mein se hai (0, 1, 2, 3, 5, 6–12, 15): link ise khali rakhta hai taki board hamesha start ho. GPIO 4, 13, 14, 16–19, 21–23, 25–27, 32 ya 33 lijiye.'),
  r_esp_pin: t3('GPIO {pin} cannot be used by the link on an ESP32-WROOM DevKit.', 'ESP32-WROOM DevKit पर लिंक GPIO {pin} इस्तेमाल नहीं कर सकता।', 'ESP32-WROOM DevKit par link GPIO {pin} use nahi kar sakta.'),
  r_input_only: t3('GPIO {pin} is input-only on the ESP32 (34, 35, 36, 39): it cannot drive an LED, a buzzer or a servo.', 'ESP32 पर GPIO {pin} सिर्फ़ इनपुट है (34, 35, 36, 39): यह LED, बज़र या सर्वो नहीं चला सकता।', 'ESP32 par GPIO {pin} sirf input hai (34, 35, 36, 39): ye LED, buzzer ya servo nahi chala sakta.'),
  r_no_pullup: t3('GPIO {pin} has no pull-up inside: use INPUT and a 10 kΩ resistor.', 'GPIO {pin} के अंदर pull-up नहीं है: INPUT और 10 kΩ रेज़िस्टर लगाइए।', 'GPIO {pin} ke andar pull-up nahi hai: INPUT aur 10 kΩ resistor lagaiye.'),
  r_analog_pin: t3('analogRead({pin}): on this board only A0–A5 (Nano: A0–A7) can be read as analog.', 'analogRead({pin}): इस बोर्ड पर सिर्फ़ A0–A5 (Nano: A0–A7) analog पढ़े जा सकते हैं।', 'analogRead({pin}): is board par sirf A0–A5 (Nano: A0–A7) analog padhe ja sakte hain.'),
  r_esp_adc: t3('analogRead({pin}): the link reads the ESP32\'s ADC1 pins only (GPIO 32, 33, 34, 35, 36, 39) – ADC2 stops working when Wi-Fi is on.', 'analogRead({pin}): लिंक ESP32 के सिर्फ़ ADC1 पिन पढ़ता है (GPIO 32, 33, 34, 35, 36, 39) – Wi-Fi चालू होने पर ADC2 काम नहीं करता।', 'analogRead({pin}): link ESP32 ke sirf ADC1 pins padhta hai (GPIO 32, 33, 34, 35, 36, 39) – Wi-Fi on hone par ADC2 kaam nahi karta.'),
  r_no_pwm: t3('Pin {pin} has no PWM (~) on this board: analogWrite works on 3, 5, 6, 9, 10, 11.', 'इस बोर्ड पर पिन {pin} में PWM (~) नहीं है: analogWrite 3, 5, 6, 9, 10, 11 पर चलता है।', 'Is board par pin {pin} mein PWM (~) nahi hai: analogWrite 3, 5, 6, 9, 10, 11 par chalta hai.'),
  r_tone_range: t3('tone on pin {pin}: the real board plays 31–20000 Hz.', 'पिन {pin} पर tone: असली बोर्ड 31–20000 Hz बजाता है।', 'Pin {pin} par tone: asli board 31–20000 Hz bajata hai.'),
  r_timer_servo: t3('A servo uses the timer of PWM pins 9 and 10 on this board: analogWrite on pin {pin} cannot work at the same time. Move it to 3, 5, 6 or 11.', 'इस बोर्ड पर सर्वो, PWM पिन 9 और 10 का टाइमर लेता है: पिन {pin} पर analogWrite साथ में नहीं चल सकता। उसे 3, 5, 6 या 11 पर लगाइए।', 'Is board par servo, PWM pins 9 aur 10 ka timer leta hai: pin {pin} par analogWrite saath mein nahi chal sakta. Use 3, 5, 6 ya 11 par lagaiye.'),
  r_timer_tone: t3('tone uses the timer of PWM pins 3 and 11 on this board: analogWrite on pin {pin} cannot work at the same time. Move it to 5, 6, 9 or 10.', 'इस बोर्ड पर tone, PWM पिन 3 और 11 का टाइमर लेता है: पिन {pin} पर analogWrite साथ में नहीं चल सकता। उसे 5, 6, 9 या 10 पर लगाइए।', 'Is board par tone, PWM pins 3 aur 11 ka timer leta hai: pin {pin} par analogWrite saath mein nahi chal sakta. Use 5, 6, 9 ya 10 par lagaiye.'),
  r_servo_many: t3('The link drives at most 4 servos at a time; this program uses {n}.', 'लिंक एक साथ ज़्यादा से ज़्यादा 4 सर्वो चलाता है; यह प्रोग्राम {n} इस्तेमाल करता है।', 'Link ek saath zyada se zyada 4 servo chalata hai; ye program {n} use karta hai.'),
  r_no_serial: t3('This browser cannot open USB ports (Web Serial). Use Chrome or Edge on a computer.', 'यह ब्राउज़र USB पोर्ट नहीं खोल सकता (Web Serial)। कंप्यूटर पर Chrome या Edge इस्तेमाल कीजिए।', 'Ye browser USB ports nahi khol sakta (Web Serial). Computer par Chrome ya Edge use kijiye.'),
  r_busy: t3('Wait: the board is still busy with the last step.', 'रुकिए: बोर्ड अभी पिछले काम में लगा है।', 'Rukiye: board abhi pichhle kaam mein laga hai.'),
  r_board: t3('This board is not one the link is made for.', 'यह बोर्ड वैसा नहीं है जिसके लिए लिंक बना है।', 'Ye board waisa nahi hai jiske liye link bana hai.'),
  r_port: t3('The port could not be opened. Unplug the board, plug it in again and try once more.', 'पोर्ट नहीं खुला। बोर्ड निकालिए, फिर से लगाइए और एक बार और कोशिश कीजिए।', 'Port nahi khula. Board nikaaliye, phir se lagaiye aur ek baar aur koshish kijiye.'),
  r_port_busy: t3('Another program is using this port (another tab, the Arduino software, a serial window). Close it and try again.', 'कोई दूसरा प्रोग्राम यह पोर्ट इस्तेमाल कर रहा है (दूसरा टैब, Arduino सॉफ़्टवेयर, कोई सीरियल विंडो)। उसे बंद करके फिर कोशिश कीजिए।', 'Koi doosra program ye port use kar raha hai (doosra tab, Arduino software, koi serial window). Use band karke phir koshish kijiye.'),
  r_removed: t3('The board was unplugged (or its cable moved). Plug it in and press Run on my real board again.', 'बोर्ड निकल गया (या उसकी केबल हिल गई)। उसे लगाइए और फिर से "मेरे असली बोर्ड पर चलाइए" दबाइए।', 'Board nikal gaya (ya uski cable hil gayi). Use lagaiye aur phir se "Mere asli board par chalaiye" dabaiye.'),
  r_ended: t3('The board stopped answering. Plug it in again and reconnect.', 'बोर्ड ने जवाब देना बंद कर दिया। उसे फिर से लगाइए और दोबारा जोड़िए।', 'Board ne jawab dena band kar diya. Use phir se lagaiye aur dobara jodiye.'),
  r_closed: t3('The connection was closed.', 'कनेक्शन बंद हो गया।', 'Connection band ho gaya.'),
  r_not_connected: t3('The board is not connected.', 'बोर्ड जुड़ा नहीं है।', 'Board juda nahi hai.'),
  r_queue_full: t3('Too many changes at once for the cable: add a delay() in loop().', 'केबल के लिए एक साथ बहुत सारे बदलाव: loop() में delay() जोड़िए।', 'Cable ke liye ek saath bahut saare badlaav: loop() mein delay() jodiye.'),
  r_timeout: t3('The board did not answer in time.', 'बोर्ड ने समय पर जवाब नहीं दिया।', 'Board ne time par jawab nahi diya.'),
  r_rejected: t3('The board refused a command ({why}).', 'बोर्ड ने एक आदेश मना कर दिया ({why})।', 'Board ne ek command mana kar diya ({why}).'),
  r_no_firmware: t3('No answer from DUET\'s link program. Install it on this board first (step 2), or check that you picked the right port.', 'DUET के लिंक प्रोग्राम से कोई जवाब नहीं। पहले इसे इस बोर्ड पर डालिए (क़दम 2), या जाँचिए कि आपने सही पोर्ट चुना।', 'DUET ke link program se koi jawab nahi. Pehle ise is board par daaliye (step 2), ya jaanchiye ki aapne sahi port chuna.'),
  r_old_firmware: t3('This board has a different link program. Install DUET\'s link program again (step 2).', 'इस बोर्ड पर कोई दूसरा लिंक प्रोग्राम है। DUET का लिंक प्रोग्राम फिर से डालिए (क़दम 2)।', 'Is board par koi doosra link program hai. DUET ka link program phir se daaliye (step 2).'),
  r_wrong_board: t3('The board says it is {got}, but the bench has {want}. Put the same board on the bench (or install again for this board).', 'बोर्ड कहता है कि वह {got} है, पर बेंच पर {want} है। बेंच पर वही बोर्ड लगाइए (या इस बोर्ड के लिए फिर से डालिए)।', 'Board kehta hai ki woh {got} hai, par bench par {want} hai. Bench par wahi board lagaiye (ya is board ke liye phir se daaliye).'),
  r_bad_reading: t3('The board sent a reading that makes no sense.', 'बोर्ड ने ऐसी रीडिंग भेजी जिसका कोई मतलब नहीं।', 'Board ne aisi reading bheji jiska koi matlab nahi.'),
  r_watchdog: t3('The board heard nothing for 4 seconds, so it set every pin LOW to be safe. Press Run on my real board again.', 'बोर्ड ने 4 सेकंड तक कुछ नहीं सुना, इसलिए सुरक्षा के लिए उसने हर पिन LOW कर दिया। फिर से "मेरे असली बोर्ड पर चलाइए" दबाइए।', 'Board ne 4 second tak kuch nahi suna, isliye suraksha ke liye usne har pin LOW kar diya. Phir se "Mere asli board par chalaiye" dabaiye.'),
  r_proto: t3('A command could not be built.', 'आदेश बन नहीं पाया।', 'Command ban nahi paya.'),
  r_disposed: t3('The link was closed. Reload the page.', 'लिंक बंद हो गया। पेज दोबारा खोलिए।', 'Link band ho gaya. Page dobara kholiye.'),
  r_cancelled: t3('Cancelled.', 'रद्द हो गया।', 'Cancel ho gaya.'),
  r_fw_bad: t3('The firmware file is damaged. Reload the page (with internet) and try again.', 'फ़र्मवेयर फ़ाइल ख़राब है। पेज दोबारा खोलिए (इंटरनेट के साथ) और फिर कोशिश कीजिए।', 'Firmware file kharab hai. Page dobara kholiye (internet ke saath) aur phir koshish kijiye.'),
  r_fw_too_big: t3('The firmware does not fit this board.', 'फ़र्मवेयर इस बोर्ड में नहीं समाता।', 'Firmware is board mein nahi samata.'),
  r_fw_board: t3('This firmware is for another board.', 'यह फ़र्मवेयर किसी दूसरे बोर्ड का है।', 'Ye firmware kisi doosre board ka hai.'),
  r_fw_checksum: t3('The firmware file failed its check (SHA-256). Reload the page and try again.', 'फ़र्मवेयर फ़ाइल अपनी जाँच (SHA-256) में फ़ेल हुई। पेज दोबारा खोलिए और फिर कोशिश कीजिए।', 'Firmware file apni jaanch (SHA-256) mein fail hui. Page dobara kholiye aur phir koshish kijiye.'),
  r_fw_fetch: t3('The firmware file could not be loaded. Open the lab once with internet, then it also works offline.', 'फ़र्मवेयर फ़ाइल लोड नहीं हुई। लैब एक बार इंटरनेट के साथ खोलिए, फिर यह ऑफ़लाइन भी चलेगा।', 'Firmware file load nahi hui. Lab ek baar internet ke saath kholiye, phir ye offline bhi chalega.'),
  r_esp_chip: t3('This is an {chip}, not a classic ESP32. Nothing was written: the link is only made for the ESP32-WROOM DevKit.', 'यह {chip} है, classic ESP32 नहीं। कुछ नहीं लिखा गया: लिंक सिर्फ़ ESP32-WROOM DevKit के लिए बना है।', 'Ye {chip} hai, classic ESP32 nahi. Kuch nahi likha gaya: link sirf ESP32-WROOM DevKit ke liye bana hai.'),
  r_sig: t3('The chip on this board is not an ATmega328P (Uno R4, Nano Every or another board?). Nothing was written.', 'इस बोर्ड की चिप ATmega328P नहीं है (Uno R4, Nano Every या कोई और बोर्ड?)। कुछ नहीं लिखा गया।', 'Is board ki chip ATmega328P nahi hai (Uno R4, Nano Every ya koi aur board?). Kuch nahi likha gaya.'),
  r_avr_sync: t3('The board\'s bootloader did not answer. Check the port; for a Nano try "Nano – old bootloader"; press the board\'s RESET once and try again.', 'बोर्ड के bootloader ने जवाब नहीं दिया। पोर्ट जाँचिए; Nano के लिए "Nano – पुराना bootloader" आज़माइए; बोर्ड का RESET एक बार दबाइए और फिर कोशिश कीजिए।', 'Board ke bootloader ne jawab nahi diya. Port jaanchiye; Nano ke liye "Nano – purana bootloader" aazmaiye; board ka RESET ek baar dabaiye aur phir koshish kijiye.'),
  r_esp_sync: t3('The ESP32 did not enter its bootloader. Hold BOOT, tap EN, let go of BOOT, and press Install again.', 'ESP32 अपने bootloader में नहीं गया। BOOT दबाए रखिए, EN दबाकर छोड़िए, BOOT छोड़िए, और फिर "डालिए" दबाइए।', 'ESP32 apne bootloader mein nahi gaya. BOOT dabaye rakhiye, EN daba ke chhodiye, BOOT chhodiye, aur phir "Daaliye" dabaiye.'),
  r_verify: t3('What was written does not read back the same. Try another USB cable or port and install again.', 'जो लिखा गया वह वापस पढ़ने पर वैसा नहीं निकला। दूसरी USB केबल या पोर्ट आज़माइए और फिर से डालिए।', 'Jo likha gaya woh wapas padhne par waisa nahi nikla. Doosri USB cable ya port aazmaiye aur phir se daaliye.'),
  r_install_failed: t3('Installing did not finish. Unplug the board, plug it in again and try once more.', 'डालना पूरा नहीं हुआ। बोर्ड निकालिए, फिर लगाइए और एक बार और कोशिश कीजिए।', 'Daalna poora nahi hua. Board nikaaliye, phir lagaiye aur ek baar aur koshish kijiye.'),
  r_overflow: t3('The board sent too much unexpected data. Press RESET and try again.', 'बोर्ड ने बहुत ज़्यादा अनचाहा डेटा भेजा। RESET दबाइए और फिर कोशिश कीजिए।', 'Board ne bahut zyada anchaaha data bheja. RESET dabaiye aur phir koshish kijiye.'),
  r_cleanup: t3('The port did not close in time. Unplug the board and plug it in again before the next try.', 'पोर्ट समय पर बंद नहीं हुआ। अगली कोशिश से पहले बोर्ड निकालकर फिर लगाइए।', 'Port time par band nahi hua. Agli koshish se pehle board nikaal ke phir lagaiye.'),
};
const WHY = (code, args) => { const row = S['r_' + code]; let s = row ? tx(row) : tx(S.r_port); for (const k in (args || {})) s = s.split('{' + k + '}').join(String(args[k])); return s; };
export const reasonText = WHY;

// ------------------------------------------------------------ the feature check (what the cable link can do)
// functions that need the board's own exact timing or a bus the link does not carry; #include names allowed
const NEEDS_COMPILE = ['pulseIn', 'pulseInLong', 'shiftOut', 'shiftIn', 'attachInterrupt', 'detachInterrupt', 'touchRead', 'hallRead', 'analogReadMilliVolts', 'dacWrite', 'noInterrupts', 'interrupts'];
const NEEDS_COMPILE_OBJ = ['Wire', 'SPI', 'Serial1', 'Serial2', 'Serial3', 'WiFi', 'EEPROM', 'SerialBT', 'Preferences', 'HTTPClient', 'WebServer', 'ThingSpeak'];
const LIB_OK = ['Arduino.h', 'Servo.h', 'ESP32Servo.h'];
/** strip comments and strings, so a word in a comment or a printed text is not a call */
export function codeOnly(src) {
  return String(src || '').replace(/^[ \t]*#[^\n]*/gm, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ').replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
}
/** [{code, args, level: 'stop' | 'warn'}] for a C++ sketch on this real board */
export function featureCheck(src, boardId) {
  const out = [], code = codeOnly(src), seen = new Set();
  const add = (c, args, level = 'stop') => { const k = c + JSON.stringify(args); if (!seen.has(k)) { seen.add(k); out.push({ code: c, args, level }); } };
  for (const m of String(src || '').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ').matchAll(/#\s*include\s*[<"]([^>"]+)[>"]/g)) if (!LIB_OK.includes(m[1].trim())) add('library', { lib: m[1].trim() });
  for (const fn of NEEDS_COMPILE) if (new RegExp(`\\b${fn}\\s*\\(`).test(code)) add('unsupported', { fn: fn + '()' });
  for (const ob of NEEDS_COMPILE_OBJ) if (new RegExp(`\\b${ob}\\s*\\.`).test(code)) add('unsupported', { fn: ob });
  if (/\bdelayMicroseconds\s*\(/.test(code)) add('micro_us', {}, 'warn');
  if (boardId === 'esp32') add('esp_volt', {}, 'warn');
  return out;
}

// ------------------------------------------------------------ the pins the program used on the bench (a recorder)
/** Watches the bench's microcontroller from the last Run: which pins the program set up or drove, which it read. */
export class PinRecorder {
  constructor() { this.reset(); }
  reset() { this.touched = new Set(); this.readD = new Set(); this.readA = new Set(); this.uses = new Map(); this.servos = new Set(); this.tone = false; }
  /** what pin i of the bench's mcu does now (from its own state) */
  static useOf(P, i) {
    if (!P) return 'in';
    if (P.servo && P.servo.pin === i) return 'servo';
    if (P.tone > 0) return 'tone';
    if (P.mode === 1) return P.pwm >= 0 ? 'pwm' : 'out';
    return P.mode === 2 ? 'pullup' : 'in';
  }
  touch(mcu, i) {
    this.touched.add(i); const u = PinRecorder.useOf(mcu.pins[i], i); const was = this.uses.get(i) || new Set(); was.add(u); this.uses.set(i, was);
    if (u === 'servo') this.servos.add(i); if (u === 'tone') this.tone = true;
  }
}
/** the pin-check: every pin the bench run used, against the real board's limits → [{code, args, level}] */
export function pinCheck(rec, boardId) {
  const B = realBoard(boardId), out = [], seen = new Set(); if (!B) return [{ code: 'board', args: {}, level: 'stop' }];
  const add = (c, args) => { const k = c + JSON.stringify(args); if (!seen.has(k)) { seen.add(k); out.push({ code: c, args, level: 'stop' }); } };
  const name = (p) => (B.id !== 'esp32' && p >= 14 ? 'A' + (p - 14) : String(p));
  for (const [p, uses] of rec.uses) for (const u of uses) { const why = pinRule(B, p, u === 'pullup' ? 'pullup' : u === 'in' ? 'digital' : u === 'pwm' ? 'pwm' : u); if (why) add(why, { pin: name(p) }); }
  for (const p of rec.readD) { const why = pinRule(B, p, 'digital'); if (why) add(why, { pin: name(p) }); }
  for (const p of rec.readA) { const why = pinRule(B, p, 'analog'); if (why) add(why, { pin: name(p) }); }
  const pwmPins = [...rec.uses].filter(([, u]) => u.has('pwm')).map(([p]) => p);
  if (rec.servos.size) for (const p of pwmPins) if (B.servoTimer.includes(p)) add('timer_servo', { pin: name(p) });
  if (rec.tone) for (const p of pwmPins) if (B.toneTimer.includes(p)) add('timer_tone', { pin: name(p) });
  if (rec.servos.size > B.servos) add('servo_many', { n: rec.servos.size });
  return out;
}

// ------------------------------------------------------------ the live mirror: the bench's pins → the real board
export const POLL_MS = 40, INFLIGHT = 4;
const same = (a, b) => !!a && !!b && a.k === b.k && a.v === b.v;
/** what the real board's pin i should do now, from the bench mcu's pin state */
export function desiredOf(P, i, t, board) {
  const u = PinRecorder.useOf(P, i);
  if (u === 'servo') return P.servo.wrote ? { k: 'servo', v: Math.max(0, Math.min(180, Math.round(P.servo.read()))) } : null;
  if (u === 'tone') { if (P.toneEnd && t >= P.toneEnd) return { k: 'out', v: 0 }; return { k: 'tone', v: Math.max(31, Math.min(20000, Math.round(P.tone))) }; }
  if (u === 'pwm') return board.pwm.includes(i) ? { k: 'pwm', v: Math.max(0, Math.min(255, Math.round(P.pwm))) } : { k: 'out', v: P.pwm >= 128 ? 1 : 0 };
  if (u === 'out') return { k: 'out', v: P.level >= 0.5 ? 1 : 0 };
  return { k: u === 'pullup' ? 'pull' : 'in', v: 0 };
}
/** Keeps a real board's pins equal to the bench program's: a few commands in flight at a time, the newest state per pin
    wins (a pin that changes 100 times in a frame sends its last value), reads are polled every POLL_MS and cached. */
export class Mirror {
  constructor(link, board, { onStop = () => {}, now = () => Date.now() } = {}) {
    this.link = link; this.board = board; this.onStop = onStop; this.now = now;
    this.want = new Map(); this.sent = new Map(); this.reads = new Map(); this.wantR = new Set(); this.inflight = 0; this.alive = true; this.order = []; this.rr = 0; this.sends = 0;
  }
  /** after each bench frame: the touched pins' wanted states */
  sync(mcu, touched) { if (!this.alive) return; for (const i of touched) { const d = desiredOf(mcu.pins[i], i, mcu.t, this.board); if (d) this.want.set(i, d); } this.pump(); }
  /** the real reading of a pin the program reads (null until the first answer) */
  read(kind, pin) { const k = kind + pin; this.wantR.add(k); const r = this.reads.get(k); return r ? r.v : null; }
  nextWrite() { for (const [i, d] of this.want) if (!same(d, this.sent.get(i))) return i; return -1; }
  nextRead() {
    const keys = [...this.wantR]; if (!keys.length) return null; const t = this.now();
    for (let n = 0; n < keys.length; n++) { const k = keys[(this.rr + n) % keys.length], r = this.reads.get(k); if (!r || (!r.busy && t - r.at >= POLL_MS)) { this.rr = (this.rr + n + 1) % keys.length; return k; } }
    return null;
  }
  pump() {
    while (this.alive && this.inflight < INFLIGHT) {
      const i = this.nextWrite();
      if (i >= 0) { this.write(i, this.want.get(i)); continue; }
      const k = this.nextRead(); if (!k) break; this.poll(k);
    }
  }
  write(i, d) {
    const old = this.sent.get(i); this.sent.set(i, d); this.sends++;
    const L = this.link, steps = [];
    if (old && old.k === 'servo' && d.k !== 'servo') steps.push(() => L.servoDetach(i));
    if (old && old.k === 'tone' && d.k !== 'tone') steps.push(() => L.noTone(i));
    if (d.k === 'out') steps.push(() => L.digitalWrite(i, d.v));
    else if (d.k === 'pwm') steps.push(() => L.analogWrite(i, d.v));
    else if (d.k === 'tone') steps.push(() => L.tone(i, d.v, 0));
    else if (d.k === 'servo') steps.push(() => L.servoWrite(i, d.v));
    else steps.push(() => L.setPinMode(i, d.k === 'pull' ? 'INPUT_PULLUP' : 'INPUT'));
    this.inflight++;
    (async () => { for (const s of steps) await s(); })().then(() => { this.inflight--; this.pump(); }, (e) => { this.inflight--; this.fail(e, i); });
  }
  poll(k) {
    const kind = k[0], pin = +k.slice(1), r = this.reads.get(k) || { v: null, at: 0 }; r.busy = true; this.reads.set(k, r); this.inflight++;
    (kind === 'a' ? this.link.readAnalog(pin) : this.link.readDigital(pin)).then((v) => { r.v = v; r.at = this.now(); r.busy = false; this.inflight--; this.pump(); }, (e) => { r.busy = false; this.inflight--; this.fail(e, pin); });
  }
  fail(e, pin) {
    if (!this.alive) return; this.alive = false;
    const code = (e && e.code) || 'port'; const args = Object.assign({}, (e && e.args) || {}); if (args.pin === undefined && pin !== undefined) args.pin = pin;
    this.onStop({ code, args });
  }
  stop() { this.alive = false; }
}

// ------------------------------------------------------------ the lab's side: button, dialog, the run
const SUPPORTED = Object.keys(REAL);
const benchBoardName = (def) => (def && (def.short || def.id)) || '?';
export function serialSupport(w = globalThis) {
  const nav = w.navigator || {};
  if (w.DUET_NATIVE || w.DuetNative || (w.location && w.location.host === 'appassets.androidplatform.net')) return 'inApp';
  if (!('serial' in nav) || !nav.serial) return 'noSerial';
  if (w.isSecureContext === false) return 'noSecure';
  return '';
}

export function installRealBoard(app) {
  const runbar = document.getElementById('runbar'); if (!runbar) return null;
  const btn = document.createElement('button'); btn.id = 'b-realboard'; btn.className = 'btn'; btn.type = 'button';
  const hand = document.getElementById('b-handin'); (hand || document.getElementById('b-reset')).after(btn);
  const chip = document.createElement('div'); chip.id = 'rb-chip'; chip.hidden = true; chip.setAttribute('role', 'status');
  runbar.after(chip);
  const st = document.createElement('style'); st.textContent = `
#rb-chip{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 8px;background:rgba(63,174,90,.14);border-top:1px solid rgba(63,174,90,.45);font-size:12.5px;font-weight:700;color:#bff0c8}
#rb-chip[hidden]{display:none}#rb-chip .sp{flex:1}#rb-chip .btn{padding:5px 9px;font-size:12px}
.sk .rb-steps{display:grid;gap:8px}.sk .rb-step{border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:10px 12px;background:rgba(255,255,255,.035)}
.sk .rb-step.off{opacity:.55}.sk .rb-step h3{margin:0 0 6px;letter-spacing:0;text-transform:none;font-size:14px;color:#f2ede4}
.sk .rb-li{display:flex;gap:6px;font-size:13.5px;line-height:1.45;margin:3px 0}.sk .rb-li b{flex:none;width:18px}
.sk .rb-prog{height:8px;border-radius:5px;background:rgba(255,255,255,.1);overflow:hidden;margin:6px 0}.sk .rb-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#f0a65a,#9fd17a);transition:width .25s}
.sk details{margin-top:10px}.sk summary{cursor:pointer;font-weight:700;font-size:13.5px;color:#7fd1ff}.sk details p{font-size:13px}
.sk .rb-why{border-left:3px solid #f0a65a;padding:6px 10px;background:rgba(240,166,90,.08);border-radius:6px;font-size:13.5px}
@media (max-width:640px){.sk .rb-step{padding:9px}.sk .rb-li{font-size:13px}}`;
  document.head.appendChild(st);

  const rec = new PinRecorder(); let recMcu = null;
  // the recorder hooks the bench's pins all the time (cheap: a Set add per pin change) and starts again at every Run
  const io = app.lab.mcuIO, onPin0 = io.onPin;
  io.onPin = (p, t) => { if (onPin0) onPin0(p, t); try { const m = app.lab.mcu; if (m !== recMcu) { recMcu = m; } rec.touch(m, p); } catch (e) { /* never in the bench's way */ } };
  const wrapReads = (m) => {
    if (!m || m.__rbWrapped) return; m.__rbWrapped = true;
    const dr0 = Object.getPrototypeOf(m).dr, ar0 = Object.getPrototypeOf(m).ar;
    m.dr = function (p) { rec.readD.add(p); if (R.mirror && R.mirror.alive && m === R.mcu) { const P = this.pins[p]; if (!(P && P.mode === 1 && P.pwm < 0)) { const v = R.mirror.read('d', p); if (v !== null) { this.t += 3.8; return v; } } } return dr0.call(this, p); };
    m.ar = function (p) {
      const B = R.board || realBoard(app.lab.def.id); const pin = B && B.id !== 'esp32' && p >= 0 && p < 8 ? 14 + p : p; rec.readA.add(pin);
      if (R.mirror && R.mirror.alive && m === R.mcu && B && B.chan(pin) >= 0) { const v = R.mirror.read('a', pin); if (v !== null) { this.t += B.id === 'esp32' ? 40 : 112; if (B.id === 'esp32') { const b = this.adcBits || 12; return b >= 12 ? v << (b - 12) : v >> (12 - b); } return v; } }
      return ar0.call(this, p);
    };
  };
  const run0 = app.run.bind(app);
  app.run = function () {
    rec.reset(); if (R.mirror) R.mirror.stop();
    const ok = run0(); wrapReads(app.lab.mcu); recMcu = app.lab.mcu;
    // a new run starts from a board with every pin LOW (STOP), so a pin the old program used and the new one does not is not left on
    if (ok && R.state === 'live') safeStop().then(() => { if (R.state === 'live' && app.lab.mcu.state === 'running') startMirror(); }); else if (R.state === 'live') stopLive('', null);
    return ok;
  };
  for (const f of ['openLesson', 'openFree']) if (typeof app[f] === 'function') { const f0 = app[f].bind(app); app[f] = function (...a) { if (R.mirror) stopLive('benchChanged', null); return f0(...a); }; }
  const stop0 = app.stop.bind(app);
  app.stop = function () { stop0(); if (R.mirror) stopLive('', null, true); };
  const reset0 = app.resetBoard.bind(app);
  app.resetBoard = function () { reset0(); if (R.mirror && R.mirror.alive) { R.mirror.stop(); safeStop().then(() => { if (R.state === 'live') startMirror(); }); } };
  const frame0 = app.frame.bind(app);
  app.frame = function (dt) {
    frame0(dt);
    if (R.mirror && R.mirror.alive) {
      if (app.lab.mcu !== R.mcu || app.lab.def.id !== R.board.id) { stopLive('benchChanged', null); return; }
      try { R.mirror.sync(app.lab.mcu, rec.touched); } catch (e) { stopLive('', { code: 'port' }); }
    }
  };
  const renderAll0 = app.renderAll.bind(app);
  app.renderAll = function () { renderAll0(); label(); };

  const R = { state: 'off', link: null, mirror: null, mcu: null, board: null, variant: '', installer: null, msg: '' };
  function label() {
    btn.textContent = tx(S.btn); btn.title = tx(S.btnTitle); btn.setAttribute('aria-label', tx(S.btnTitle));
    if (!chip.hidden) drawChip();
  }
  function drawChip() {
    const B = R.board, live = R.state === 'live';
    chip.innerHTML = `<span>${esc((live ? tx(S.live) : tx(S.ready)).replace('{b}', B ? B.name : ''))}</span><span class="sp"></span>${live ? `<button class="btn" data-a="stop">${esc(tx(S.stopBoard))}</button>` : `<button class="btn go" data-a="go">${esc(tx(S.runShort))}</button>`}<button class="btn" data-a="disc">${esc(tx(S.disconnect))}</button>`;
    const b1 = chip.querySelector('[data-a=stop]'); if (b1) b1.onclick = () => { app.stop(); };
    const b2 = chip.querySelector('[data-a=go]'); if (b2) b2.onclick = () => { if (!benchState().go || !R.link || R.link.state.status !== 'connected') { open(); return; } R.state = 'live'; app.run(); };
    chip.querySelector('[data-a=disc]').onclick = () => { disconnect(); };
  }
  function showChip() { chip.hidden = !(R.state === 'live' || R.state === 'ready'); if (!chip.hidden) drawChip(); if (app.layout) app.layout(); }
  function linkFor(boardId) {
    if (R.link && R.link.boardId === boardId && !R.link.disposed) return R.link;
    if (R.link) R.link.dispose().catch(() => {});
    R.link = new LiveLink({ boardId, onEvent: (ev) => { if (ev.type === 'watchdog' && R.state === 'live') stopLive('', { code: 'watchdog' }); },
      onState: (s) => { if (s.status === 'error' && R.state === 'live') stopLive('', { code: s.code || 'removed' }); else if ((s.status === 'error' || s.status === 'disconnected') && R.state === 'ready') { R.state = 'off'; showChip(); } } });
    return R.link;
  }
  async function safeStop() { try { if (R.link && R.link.state.status === 'connected') await R.link.stop(); } catch (e) { /* the watchdog does it */ } }
  function startMirror() {
    if (R.mirror) R.mirror.stop();
    R.mcu = app.lab.mcu; wrapReads(R.mcu);
    R.mirror = new Mirror(R.link, R.board, { onStop: (why) => stopLive('', why) });
    showChip();
  }
  /** end the live run: STOP on the board (all pins LOW / input); keep the connection unless it is gone */
  function stopLive(key, why, quiet) {
    const was = R.mirror; if (was) was.stop(); R.mirror = null;
    if (R.state === 'live' || R.state === 'ready') R.state = R.link && R.link.state.status === 'connected' ? 'ready' : 'off';
    showChip();
    safeStop();
    if (key) app.toast(tx(S[key]), 'bad', 7000);
    else if (why && why.code) app.toast(tx(S.stopped).replace('{why}', WHY(why.code, why.args)), 'bad', 9000);
    else if (was && !quiet) app.toast(tx(S.stoppedSafe), '', 4000);
    else if (was && quiet) app.toast(tx(S.stoppedSafe), '', 3000);
  }
  async function disconnect() { stopLive('', null, true); R.state = 'off'; showChip(); if (R.link) { try { await R.link.disconnect(); } catch (e) { /* */ } } }
  // page close, hidden tab: STOP now (the board's watchdog covers the rest)
  addEventListener('pagehide', () => { if (R.link) R.link.sendNow('STOP'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && R.mirror) { R.link && R.link.sendNow('STOP'); stopLive('hidden', null); } });

  // ---- the dialog
  /** everything the bench says about the program now: [{ok, text}] and whether it may go */
  function benchState() {
    const lab = app.lab, m = lab.mcu, def = lab.def, items = []; let go = true;
    const B = realBoard(def.id);
    if (!B) return { items: [{ ok: false, text: tx(/^(pico|pi4)$/.test(def.id) || app.world ? S.r_python : S.benchBoard).replace('{b}', benchBoardName(def)) }], go: false, B: null };
    const ran = app.ranSrc !== null && app.ranSrc !== undefined;
    if (!ran) { items.push({ ok: false, text: WHY('not_run') }); go = false; }
    else if (app.ranSrc !== app.code()) { items.push({ ok: false, text: WHY('edited') }); go = false; }
    else if (m.state === 'error') { items.push({ ok: false, text: WHY('run_error') }); go = false; }
    else if (lab.parts.some((p) => p.state && p.state.burnt) || lab.board.tripped) { items.push({ ok: false, text: WHY('burnt') }); go = false; }
    else if (m.state === 'running' && m.t < 1e6) { items.push({ ok: false, text: WHY('not_run') }); go = false; }
    else items.push({ ok: true, text: tx(S.okRun) });
    if (ran) {
      const feat = featureCheck(app.code(), B.id), pins = pinCheck(rec, B.id);
      const stops = feat.filter((x) => x.level === 'stop').concat(pins);
      for (const x of stops) items.push({ ok: false, text: WHY(x.code, x.args) });
      if (stops.length) go = false;
      else { items.push({ ok: true, text: tx(S.okFeat) }); items.push({ ok: true, text: tx(S.okPins).replace('{b}', B.name) }); }
      for (const x of feat.filter((y) => y.level === 'warn')) items.push({ ok: null, text: WHY(x.code, x.args) });
      const used = [...rec.touched].concat([...rec.readD], [...rec.readA]).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b).map((p) => (B.id !== 'esp32' && p >= 14 ? 'A' + (p - 14) : String(p)));
      items.push({ ok: null, text: tx(S.pinsUsed).replace('{list}', used.length ? used.join(', ') : tx(S.none)) });
      if (app.mode === 'lesson' && app.rt && !app.rt.complete && go) items.push({ ok: null, text: tx(S.lessonTodo) });
    }
    return { items, go, B };
  }
  function open() {
    if (app.xr && app.xr.session) { app.toast(tx(S.inXR), 'bad', 6000); return; }
    const sup = serialSupport();
    const def = app.lab.def, B = realBoard(def.id);
    const head = `<h2>🔌 ${esc(tx(S.title))}</h2><p>${esc(tx(S.intro))}</p>`;
    const help = `<details><summary>${esc(tx(S.helpH))}</summary><p>• ${esc(tx(S.hCable))}</p><p>• ${esc(tx(S.hDriver))}</p><p>• ${esc(tx(S.hPort))}</p><p>• ${esc(tx(S.hNano))}</p><p>• ${esc(tx(S.hEsp))}</p><p>• ${esc(tx(S.hSafe))}</p><p class="mute">${esc(tx(S.standalone))}</p></details>`;
    const where = `<h3>${esc(tx(S.whereH))}</h3><p class="mute">${esc(tx(S.where))}</p><p class="mute">${esc(tx(S.notFor))}</p>`;
    if (sup) { sheet(`${head}<p class="rb-why" id="rb-nosup">${esc(tx(S[sup]))}</p>${where}${help}`); return; }
    const box = sheet(`${head}<div class="rb-steps">
      <div class="rb-step" id="rb-s1"><h3>${esc(tx(S.step1))}</h3><div id="rb-bench"></div></div>
      <div class="rb-step" id="rb-s2"><h3>${esc(tx(S.step2))}</h3><p class="mute">${esc(tx(S.step2why))}</p>
        <div class="row"><label class="f">${esc(tx(S.yourBoard))}<select id="rb-var"></select></label></div>
        <div class="row"><button class="btn pri" id="rb-inst">${esc(tx(S.install))}</button><button class="btn" id="rb-icancel" hidden>${esc(tx(S.cancel))}</button></div>
        <div class="rb-prog" id="rb-prog" hidden><i></i></div><p class="mute" id="rb-imsg" aria-live="polite"></p></div>
      <div class="rb-step" id="rb-s3"><h3>${esc(tx(S.step3))}</h3>
        <div class="row"><button class="btn go" id="rb-go">${esc(tx(S.run))}</button></div><p class="mute" id="rb-gmsg" aria-live="polite"></p></div>
      </div>${where}${help}`, { wide: true });
    const sel = box.querySelector('#rb-var');
    const opts = !B ? [] : B.id === 'nano' ? [['', tx(S.nanoNew)], ['old', tx(S.nanoOld)]] : [['', B.name]];
    sel.innerHTML = opts.map(([v, n]) => `<option value="${v}"${v === R.variant ? ' selected' : ''}>${esc(n)}</option>`).join('');
    sel.onchange = () => { R.variant = sel.value; };
    const bs = benchState();
    box.querySelector('#rb-bench').innerHTML = bs.items.map((x) => `<div class="rb-li"><b class="${x.ok ? 'ok' : x.ok === false ? 'bad' : ''}">${x.ok ? '✓' : x.ok === false ? '✗' : 'ⓘ'}</b><span>${esc(x.text)}</span></div>`).join('');
    const inst = box.querySelector('#rb-inst'), icancel = box.querySelector('#rb-icancel'), prog = box.querySelector('#rb-prog'), imsg = box.querySelector('#rb-imsg'), go = box.querySelector('#rb-go'), gmsg = box.querySelector('#rb-gmsg');
    if (!B) { box.querySelector('#rb-s2').classList.add('off'); box.querySelector('#rb-s3').classList.add('off'); inst.disabled = true; go.disabled = true; sel.disabled = true; return; }
    go.disabled = !bs.go; if (!bs.go) box.querySelector('#rb-s3').classList.add('off');
    inst.onclick = async () => {
      if (R.state === 'live') stopLive('', null, true);
      if (R.link && R.link.state.status !== 'disconnected') { try { await R.link.disconnect(); } catch (e) { /* */ } R.state = 'off'; }
      const ins = R.installer = new BoardInstaller({ onProgress: (p) => { prog.hidden = false; prog.firstChild.style.width = (p.pct || 0) + '%'; imsg.textContent = p.stage === 'check' ? tx(S.checking) : p.stage === 'connect' ? tx(S.espConnect) : tx(S.installing).replace('{p}', String(p.pct || 0)); }, onLog: () => {} });
      inst.disabled = true; go.disabled = true; icancel.hidden = false; imsg.textContent = tx(S.connecting);
      try { await ins.install(B.id, { variant: R.variant }); imsg.textContent = tx(S.installed); prog.firstChild.style.width = '100%'; }
      catch (e) { prog.hidden = true; imsg.textContent = e && e.code === 'cancelled' ? tx(S.r_cancelled) : WHY((e && e.code) || 'install_failed', e && e.args); }
      finally { inst.disabled = false; go.disabled = !benchState().go; icancel.hidden = true; R.installer = null; }
    };
    icancel.onclick = () => { if (R.installer) R.installer.cancel(); };
    go.onclick = async () => {
      const now = benchState(); if (!now.go) { gmsg.textContent = now.items.filter((x) => x.ok === false).map((x) => x.text).join(' '); return; }
      go.disabled = true; inst.disabled = true; gmsg.textContent = tx(S.connecting);
      const link = linkFor(B.id);
      try {
        if (link.state.status !== 'connected') await link.connect({ boardId: B.id });
        R.board = B; R.state = 'live';
        closeSheet();
        app.run();   // the bench starts the program again from the top, and the board follows from its first line
        app.toast(tx(S.liveNote), '', 6000);
      } catch (e) {
        R.state = 'off'; gmsg.textContent = e && e.code === 'cancelled' ? tx(S.r_cancelled) : WHY((e && e.code) || 'port', e && e.args);
        go.disabled = false; inst.disabled = false;
      }
    };
  }
  btn.onclick = () => open();
  label();
  const api = { open, state: () => ({ state: R.state, link: R.link ? R.link.getState() : null, inflight: R.mirror ? R.mirror.inflight : 0, sends: R.mirror ? R.mirror.sends : 0, board: R.board && R.board.id }),
    rec, benchState, stop: () => stopLive('', null, true), disconnect, _R: R, SUPPORTED };
  app.realBoard = api;
  return api;
}
