// DUET Robotics Lab 360: "Build it for real" — how to make the same project with real parts, for every lesson: the parts
// to buy (the project card's list), the wiring (the diagram's pin table), the code to copy or download, how to put it on
// the real board (Arduino IDE for the Uno and ESP32, Thonny for the Pico and the Raspberry Pi), the libraries the code
// needs (read from the code itself), and what the real project should do (the lesson's own "you will see" lines).
import { tx } from './i18n.js';

const t3 = (en, hi, hg) => ({ en, hi, hg });
export const RB = {
  tab: t3('🛠 Build it for real', '🛠 असली में बनाइए', '🛠 Asli mein banaiye'),
  intro: t3('Everything you did on the bench works the same with real parts. Follow these steps.', 'बेंच पर जो किया, असली पुर्ज़ों से भी वैसे ही चलता है। ये क़दम अपनाइए।', 'Bench par jo kiya, asli parts se bhi waise hi chalta hai. Ye steps follow kijiye.'),
  parts: t3('1. Get the parts', '1. पुर्ज़े लीजिए', '1. Parts lijiye'),
  wire: t3('2. Wire it (USB unplugged)', '2. तार जोड़िए (USB निकाला हुआ)', '2. Wire jodiye (USB nikala hua)'),
  wireTip: t3('Same places as on the bench. Check every wire against this table, then plug in the USB.', 'बेंच जैसी ही जगहें। हर तार इस तालिका से मिलाइए, फिर USB लगाइए।', 'Bench jaisi hi jagah. Har wire is table se milaiye, phir USB lagaiye.'),
  code: t3('3. The code', '3. कोड', '3. Code'),
  copy: t3('📋 Copy the code', '📋 कोड कॉपी कीजिए', '📋 Code copy kijiye'), copied: t3('✓ Copied', '✓ कॉपी हो गया', '✓ Copy ho gaya'),
  dl: t3('⬇ Download {f}', '⬇ {f} डाउनलोड कीजिए', '⬇ {f} download kijiye'),
  upload: t3('4. Put it on the board', '4. बोर्ड पर डालिए', '4. Board par daaliye'),
  libs: t3('Libraries this code needs', 'इस कोड को ये लाइब्रेरी चाहिए', 'Is code ko ye libraries chahiye'),
  libsNone: t3('No extra library: everything it uses comes with the software.', 'कोई अलग लाइब्रेरी नहीं: सब सॉफ़्टवेयर के साथ आता है।', 'Koi alag library nahi: sab software ke saath aata hai.'),
  see: t3('5. What the real project does', '5. असली प्रोजेक्ट क्या करेगा', '5. Asli project kya karega'),
  trouble: t3('If it does not work', 'अगर न चले', 'Agar na chale'),
  noCode: t3('This project has no program: it is a circuit with a battery and switches. Build it on a breadboard the same way.', 'इस प्रोजेक्ट में प्रोग्राम नहीं: यह बैटरी और स्विच वाला सर्किट है। ब्रेडबोर्ड पर ऐसे ही बनाइए।', 'Is project mein program nahi: yeh battery aur switch wala circuit hai. Breadboard par aise hi banaiye.'),
  builtin: t3('comes with the software', 'सॉफ़्टवेयर के साथ आती है', 'software ke saath aati hai'),
};

// how to put the code on each board
const STEPS = {
  arduino: [
    t3('Install the Arduino IDE (free) from arduino.cc/en/software and open it.', 'arduino.cc/en/software से Arduino IDE (मुफ़्त) इंस्टॉल करके खोलिए।', 'arduino.cc/en/software se Arduino IDE (free) install karke kholiye.'),
    t3('Plug the board into the computer with its USB cable.', 'बोर्ड को उसकी USB केबल से कंप्यूटर में लगाइए।', 'Board ko uski USB cable se computer mein lagaiye.'),
    t3('Tools → Board → {board}. Tools → Port → the port that appeared when you plugged it in (COM3, /dev/ttyUSB0 …).', 'Tools → Board → {board}। Tools → Port → वह पोर्ट जो बोर्ड लगाते ही आया (COM3, /dev/ttyUSB0 …)।', 'Tools → Board → {board}. Tools → Port → woh port jo board lagate hi aaya (COM3, /dev/ttyUSB0 …).'),
    t3('Install the libraries below: Sketch → Include Library → Manage Libraries, search the name, Install.', 'नीचे की लाइब्रेरी इंस्टॉल कीजिए: Sketch → Include Library → Manage Libraries, नाम खोजिए, Install।', 'Neeche ki libraries install kijiye: Sketch → Include Library → Manage Libraries, naam search kijiye, Install.'),
    t3('Paste the code into a new sketch and press Upload (→). Wait for "Done uploading".', 'कोड को नए स्केच में पेस्ट करके Upload (→) दबाइए। "Done uploading" का इंतज़ार कीजिए।', 'Code ko naye sketch mein paste karke Upload (→) dabaiye. "Done uploading" ka intezaar kijiye.'),
    t3('Open Tools → Serial Monitor and set it to {baud} baud to see what the board prints.', 'Tools → Serial Monitor खोलिए और {baud} baud चुनिए, बोर्ड जो छापे वह दिखेगा।', 'Tools → Serial Monitor kholiye aur {baud} baud chuniye, board jo print kare woh dikhega.'),
  ],
  esp32: [
    t3('Install the Arduino IDE (free) from arduino.cc/en/software.', 'arduino.cc/en/software से Arduino IDE (मुफ़्त) इंस्टॉल कीजिए।', 'arduino.cc/en/software se Arduino IDE (free) install kijiye.'),
    t3('Add the ESP32 boards once: File → Preferences → "Additional boards manager URLs": https://espressif.github.io/arduino-esp32/package_esp32_index.json, then Tools → Board → Boards Manager → install "esp32 by Espressif".', 'ESP32 बोर्ड एक बार जोड़िए: File → Preferences → "Additional boards manager URLs" में https://espressif.github.io/arduino-esp32/package_esp32_index.json, फिर Tools → Board → Boards Manager → "esp32 by Espressif" इंस्टॉल।', 'ESP32 boards ek baar jodiye: File → Preferences → "Additional boards manager URLs" mein https://espressif.github.io/arduino-esp32/package_esp32_index.json, phir Tools → Board → Boards Manager → "esp32 by Espressif" install.'),
    t3('Tools → Board → esp32 → "ESP32 Dev Module". Plug in the board and choose its port under Tools → Port.', 'Tools → Board → esp32 → "ESP32 Dev Module"। बोर्ड लगाकर Tools → Port में उसका पोर्ट चुनिए।', 'Tools → Board → esp32 → "ESP32 Dev Module". Board lagakar Tools → Port mein uska port chuniye.'),
    t3('Install the libraries below (Sketch → Include Library → Manage Libraries).', 'नीचे की लाइब्रेरी इंस्टॉल कीजिए (Sketch → Include Library → Manage Libraries)।', 'Neeche ki libraries install kijiye (Sketch → Include Library → Manage Libraries).'),
    t3('Paste the code and press Upload (→). If it stops at "Connecting…", hold the board\'s BOOT button for 2 seconds.', 'कोड पेस्ट करके Upload (→) दबाइए। अगर "Connecting…" पर रुके, तो बोर्ड का BOOT बटन 2 सेकंड दबाए रखिए।', 'Code paste karke Upload (→) dabaiye. Agar "Connecting…" par ruke, to board ka BOOT button 2 second dabaye rakhiye.'),
    t3('Open Tools → Serial Monitor at {baud} baud (press the board\'s EN button to start again).', 'Tools → Serial Monitor को {baud} baud पर खोलिए (दोबारा शुरू करने के लिए बोर्ड का EN बटन दबाइए)।', 'Tools → Serial Monitor ko {baud} baud par kholiye (dobara shuru karne ke liye board ka EN button dabaiye).'),
  ],
  pico: [
    t3('Install Thonny (free) from thonny.org.', 'thonny.org से Thonny (मुफ़्त) इंस्टॉल कीजिए।', 'thonny.org se Thonny (free) install kijiye.'),
    t3('The first time: hold the Pico\'s BOOTSEL button while plugging in its USB. In Thonny: Run → Configure interpreter → "MicroPython (Raspberry Pi Pico)" → Install or update MicroPython.', 'पहली बार: Pico का BOOTSEL बटन दबाए रखकर USB लगाइए। Thonny में: Run → Configure interpreter → "MicroPython (Raspberry Pi Pico)" → Install or update MicroPython।', 'Pehli baar: Pico ka BOOTSEL button dabaye rakhkar USB lagaiye. Thonny mein: Run → Configure interpreter → "MicroPython (Raspberry Pi Pico)" → Install or update MicroPython.'),
    t3('If the code imports a driver (listed below), add it to the Pico once: Tools → Manage packages, search the name, Install (or save the driver file onto the Pico).', 'अगर कोड कोई ड्राइवर इम्पोर्ट करता है (नीचे), उसे एक बार Pico पर डालिए: Tools → Manage packages, नाम खोजिए, Install (या ड्राइवर फ़ाइल Pico पर सेव कीजिए)।', 'Agar code koi driver import karta hai (neeche), use ek baar Pico par daaliye: Tools → Manage packages, naam search kijiye, Install (ya driver file Pico par save kijiye).'),
    t3('Paste the code, then File → Save as → Raspberry Pi Pico → name it main.py (it then runs by itself every time the Pico gets power).', 'कोड पेस्ट कीजिए, फिर File → Save as → Raspberry Pi Pico → नाम main.py (फिर हर बार बिजली मिलते ही अपने-आप चलेगा)।', 'Code paste kijiye, phir File → Save as → Raspberry Pi Pico → naam main.py (phir har baar power milte hi apne aap chalega).'),
    t3('Press Run (▶). What the Pico prints shows in Thonny\'s Shell.', 'Run (▶) दबाइए। Pico जो छापे वह Thonny के Shell में दिखेगा।', 'Run (▶) dabaiye. Pico jo print kare woh Thonny ke Shell mein dikhega.'),
  ],
  pi4: [
    t3('Use Raspberry Pi OS (it has Python and Thonny). Shut the Pi down before you wire anything to its pins.', 'Raspberry Pi OS चलाइए (इसमें Python और Thonny हैं)। पिन पर कुछ जोड़ने से पहले Pi बंद कीजिए।', 'Raspberry Pi OS chalaiye (ismein Python aur Thonny hain). Pin par kuch jodne se pehle Pi band kijiye.'),
    t3('For a screen, sensor or reader on I2C or SPI: Menu → Preferences → Raspberry Pi Configuration → Interfaces → turn on I2C / SPI, then restart.', 'I2C या SPI वाली स्क्रीन, सेंसर या रीडर के लिए: Menu → Preferences → Raspberry Pi Configuration → Interfaces → I2C / SPI चालू करके रीस्टार्ट।', 'I2C ya SPI wali screen, sensor ya reader ke liye: Menu → Preferences → Raspberry Pi Configuration → Interfaces → I2C / SPI chalu karke restart.'),
    t3('Install the packages below in the Terminal (on Raspberry Pi OS Bookworm add --break-system-packages, or use a virtual environment).', 'नीचे के पैकेज Terminal में इंस्टॉल कीजिए (Raspberry Pi OS Bookworm पर --break-system-packages जोड़िए, या virtual environment)।', 'Neeche ke packages Terminal mein install kijiye (Raspberry Pi OS Bookworm par --break-system-packages jodiye, ya virtual environment).'),
    t3('Open Thonny (Menu → Programming), paste the code, save it (for example project.py) and press Run (▶).', 'Thonny खोलिए (Menu → Programming), कोड पेस्ट करके सेव कीजिए (जैसे project.py) और Run (▶) दबाइए।', 'Thonny kholiye (Menu → Programming), code paste karke save kijiye (jaise project.py) aur Run (▶) dabaiye.'),
  ],
};
const TROUBLE = {
  arduino: [t3('No port in Tools → Port: try another USB cable (some only charge) or install the CH340 driver for clone boards.', 'Tools → Port में पोर्ट नहीं: दूसरी USB केबल आज़माइए (कुछ सिर्फ़ चार्ज करती हैं) या क्लोन बोर्ड के लिए CH340 ड्राइवर डालिए।', 'Tools → Port mein port nahi: doosri USB cable try kijiye (kuch sirf charge karti hain) ya clone board ke liye CH340 driver daaliye.'),
    t3('Nothing happens: compare every wire with the table again, and the pin numbers in the code with the pins you used.', 'कुछ नहीं होता: हर तार तालिका से फिर मिलाइए, और कोड के पिन नंबर उन पिनों से जो आपने लगाए।', 'Kuch nahi hota: har wire table se phir milaiye, aur code ke pin number un pins se jo aapne lagaye.'),
    t3('Strange letters in the Serial Monitor: set it to the same baud as Serial.begin() in the code.', 'सीरियल मॉनिटर में अजीब अक्षर: उसे वही baud दीजिए जो कोड में Serial.begin() में है।', 'Serial Monitor mein ajeeb letters: use wahi baud dijiye jo code mein Serial.begin() mein hai.')],
  pico: [t3('"Device not connected" in Thonny: choose the Pico\'s port at the bottom right of Thonny, or unplug and plug it in again.', 'Thonny में "Device not connected": Thonny के नीचे दाईं ओर Pico का पोर्ट चुनिए, या निकालकर फिर लगाइए।', 'Thonny mein "Device not connected": Thonny ke neeche daayi taraf Pico ka port chuniye, ya nikaal kar phir lagaiye.'),
    t3('"ImportError: no module named …": that driver is not on the Pico yet (step 3).', '"ImportError: no module named …": वह ड्राइवर अभी Pico पर नहीं है (क़दम 3)।', '"ImportError: no module named …": woh driver abhi Pico par nahi hai (step 3).')],
  pi4: [t3('"ModuleNotFoundError": install that package (step 3).', '"ModuleNotFoundError": वह पैकेज इंस्टॉल कीजिए (क़दम 3)।', '"ModuleNotFoundError": woh package install kijiye (step 3).'),
    t3('An I2C screen shows nothing: run i2cdetect -y 1 in the Terminal; its address must appear (often 27 or 3c).', 'I2C स्क्रीन पर कुछ नहीं: Terminal में i2cdetect -y 1 चलाइए; उसका पता दिखना चाहिए (अक्सर 27 या 3c)।', 'I2C screen par kuch nahi: Terminal mein i2cdetect -y 1 chalaiye; uska address dikhna chahiye (aksar 27 ya 3c).')],
};
TROUBLE.esp32 = TROUBLE.arduino;

// the libraries a sketch / program needs: [what the code uses, what to install (or '' when it comes with the software)]
const ARD = {
  'Servo.h': '', 'Wire.h': '', 'SPI.h': '', 'SoftwareSerial.h': '', 'Stepper.h': '', 'WiFi.h': '', 'WebServer.h': '', 'BluetoothSerial.h': '', 'HTTPClient.h': '',
  'ESP32Servo.h': 'ESP32Servo (Kevin Harrington)', 'LiquidCrystal_I2C.h': 'LiquidCrystal I2C (Frank de Brabander)', 'DHT.h': 'DHT sensor library (Adafruit) + Adafruit Unified Sensor',
  'IRremote.hpp': 'IRremote', 'MFRC522.h': 'MFRC522 (GithubCommunity)', 'Adafruit_GFX.h': 'Adafruit GFX Library', 'Adafruit_SSD1306.h': 'Adafruit SSD1306',
  'Keypad.h': 'Keypad (Mark Stanley, Alexander Brevig)', 'MPU6050_light.h': 'MPU6050_light (rfetick)', 'Adafruit_BMP085.h': 'Adafruit BMP085 Library', 'HX711.h': 'HX711 Arduino Library (Bogdan Necula)',
  'Adafruit_NeoPixel.h': 'Adafruit NeoPixel', 'RTClib.h': 'RTClib (Adafruit)', 'BH1750.h': 'BH1750 (Christopher Laws)', 'OneWire.h': 'OneWire', 'DallasTemperature.h': 'DallasTemperature (Miles Burton)', 'VL53L0X.h': 'VL53L0X (Pololu)',
};
const PICO = { machine: '', time: '', dht: '', random: '', ssd1306: 'ssd1306 (micropython-lib: Tools → Manage packages → "ssd1306")', mfrc522: 'mfrc522 driver file (mfrc522.py) saved onto the Pico', pico_i2c_lcd: 'lcd_api.py + pico_i2c_lcd.py (the Pico I2C LCD driver files) saved onto the Pico' };
const PI = { time: '', random: '', csv: '', os: '', statistics: '', signal: '', gpiozero: '', 'RPi.GPIO': '', picamera2: '', PIL: '',
  adafruit_dht: 'pip3 install adafruit-circuitpython-dht  (and: sudo apt install libgpiod2)', board: '', flask: 'pip3 install flask', 'matplotlib.pyplot': 'pip3 install matplotlib',
  mfrc522: 'pip3 install mfrc522', ultralytics: 'pip3 install ultralytics', cv2: 'pip3 install opencv-python', 'RPLCD.i2c': 'pip3 install RPLCD smbus2',
  'luma.core.interface.serial': 'pip3 install luma.oled', 'luma.core.render': '', 'luma.oled.device': '' };

export function kindOf(L) { const b = L.board || 'uno'; return b === 'esp32' ? 'esp32' : b === 'pico' ? 'pico' : b === 'pi4' ? 'pi4' : 'arduino'; }
const BOARD_NAME = { uno: 'Arduino Uno', nano: 'Arduino Nano (Processor: ATmega328P, or "Old Bootloader" for many clones)', mega: 'Arduino Mega or Mega 2560' };
export function libsOf(L, code) {
  const k = kindOf(L); const out = []; const seen = new Set();
  if (k === 'arduino' || k === 'esp32') for (const m of code.matchAll(/#include\s*<([^>]+)>/g)) { const n = m[1]; if (seen.has(n)) continue; seen.add(n); out.push([n, ARD[n] === undefined ? n.replace(/\.h(pp)?$/, '') : ARD[n]]); }
  else { const T = k === 'pico' ? PICO : PI; for (const m of code.matchAll(/^\s*(?:from|import)\s+([\w.]+)/gm)) { const n = m[1]; if (seen.has(n)) continue; seen.add(n); out.push([n, T[n] === undefined ? (k === 'pi4' ? 'pip3 install ' + n.split('.')[0] : n + '.py') : T[n]]); } }
  return out;
}
export function uploadSteps(L, code) {
  const k = kindOf(L); const baud = (/Serial\.begin\((\d+)\)/.exec(code) || [, '9600'])[1];
  return STEPS[k].map((s) => tx(s, { board: BOARD_NAME[L.board || 'uno'] || 'Arduino Uno', baud }));
}
export function troubleFor(L) { return (TROUBLE[kindOf(L)] || []).map((s) => tx(s)); }
export function fileName(L) { const base = String(L.id || 'project').replace(/[^\w-]/g, '_'); const k = kindOf(L); return k === 'pico' ? 'main.py' : k === 'pi4' ? base + '.py' : base + '.ino'; }
export function expected(L) { // the lesson's "you will see" lines, in order, without repeats
  const out = []; for (const s of L.steps || []) { if (!['run', 'act', 'watch'].includes(s.k)) continue; const v = tx(s.see); if (v && !out.includes(v)) out.push(v); } return out;
}
