// DUET Drone Simulator: every word a student sees, in English, Hindi (spoken classroom Hindi, English technical
// words in Devanagari) and Hinglish, like the labs' i18n.js. The simulator's code still writes its English text;
// this file puts the chosen language in its place as the text appears: the page (menus, settings, help, short
// messages, button tips), and the words drawn on the flight screen. The keys on the remote and the OSD's short
// abbreviations (THR, RSSI, OA, GPS, the flight-mode names Angle, Horizon, Acro, ATTI, C·N·S) stay as on a real drone.
// The headset (VR) menu inside the Quest stays in English. Language: menu → English / हिन्दी / Hinglish, kept on this device.
(function () {
  // [English, हिन्दी, Hinglish]
  const WORDS = [
    ["Map around the drone", "ड्रोन के आसपास का नक्शा", "Drone ke aaspaas ka map"],
    ["Drone Simulator", "ड्रोन सिम्युलेटर", "Drone Simulator"],
    ["Village", "गाँव", "Village"],
    ["FPV Racer", "FPV रेसर", "FPV Racer"],
    ["Chase", "पीछे से", "Chase"],
    ["Touch", "टच", "Touch"],
    ["Keyboard", "कीबोर्ड", "Keyboard"],
    ["Join your class", "अपनी कक्षा से जुड़िए", "Apni class se judiye"],
    ["Change camera view (C)", "कैमरा व्यू बदलें (C)", "Camera view badlein (C)"],
    ["View", "व्यू", "View"],
    ["Watch a replay of this flight (V)", "इस उड़ान का रीप्ले देखें (V)", "Is flight ka replay dekhein (V)"],
    ["Replay", "रीप्ले", "Replay"],
    ["Photos and videos (Y)", "फ़ोटो और वीडियो (Y)", "Photos aur videos (Y)"],
    ["Gallery", "गैलरी", "Gallery"],
    ["Put the drone back on the pad (R)", "ड्रोन को वापस पैड पर रखें (R)", "Drone ko wapas pad par rakhein (R)"],
    ["Reset", "रीसेट", "Reset"],
    ["Drone sound on / off (M)", "ड्रोन की आवाज़ चालू / बंद (M)", "Drone ki awaaz on / off (M)"],
    ["Sound", "आवाज़", "Sound"],
    ["Settings", "सेटिंग्स", "Settings"],
    ["Fly in a VR headset", "VR हेडसेट में उड़ाएँ", "VR headset mein udaayein"],
    ["Full screen (F)", "पूरी स्क्रीन (F)", "Full screen (F)"],
    ["Full", "पूरी स्क्रीन", "Full"],
    ["Menu (Esc)", "मेन्यू (Esc)", "Menu (Esc)"],
    ["Menu", "मेन्यू", "Menu"],
    ["Training lesson", "ट्रेनिंग पाठ", "Training lesson"],
    ["Pause", "रोकें", "Pause"],
    ["Replay position", "रीप्ले की जगह", "Replay position"],
    ["Live", "लाइव", "Live"],
    ["THROTTLE · YAW", "थ्रॉटल · यॉ", "THROTTLE · YAW"],
    ["PITCH · ROLL", "पिच · रोल", "PITCH · ROLL"],
    ["PITCH · YAW", "पिच · यॉ", "PITCH · YAW"],
    ["THROTTLE · ROLL", "थ्रॉटल · रोल", "THROTTLE · ROLL"],
    ["ARM", "चालू", "ARM"],
    ["MODE", "मोड", "MODE"],
    ["VIEW", "व्यू", "VIEW"],
    ["PHOTO", "फ़ोटो", "PHOTO"],
    ["BEEP", "बीप", "BEEP"],
    ["Start menu", "शुरुआती मेन्यू", "Start menu"],
    ["DUET STEM · Flight Lab", "DUET STEM · फ़्लाइट लैब", "DUET STEM · Flight Lab"],
    ["Map", "नक्शा", "Map"],
    ["Village & Fields", "गाँव और खेत", "Gaon aur khet"],
    ["Farm plots, a village with a school and water tower, a pond, a small solar farm, power lines and hills. Race track around the home field.", "खेत, स्कूल और पानी की टंकी वाला गाँव, तालाब, एक छोटा सोलर फ़ार्म, बिजली की लाइनें और पहाड़ियाँ। घर वाले मैदान के चारों ओर रेस ट्रैक।", "Khet, school aur paani ki tanki wala gaon, talaab, ek chhota solar farm, bijli ki lines aur pahadiyaan. Ghar wale maidan ke chaaron taraf race track."],
    ["Solar Park & Substation", "सोलर पार्क और सबस्टेशन", "Solar Park aur Substation"],
    ["A 40 MW solar plant on dry plains: 4 blocks of panels, a 220 kV substation, a high-voltage line marching 1.6 km to the hills, 11 kV lines and a canal.", "सूखे मैदान पर 40 मेगावाट का सौर संयंत्र: पैनलों के 4 ब्लॉक, 220 kV सबस्टेशन, पहाड़ियों तक 1.6 किमी जाती हाई-वोल्टेज लाइन, 11 kV की लाइनें और एक नहर।", "Sookhe maidan par 40 MW ka solar plant: panels ke 4 blocks, 220 kV substation, pahadiyon tak 1.6 km jaati high-voltage line, 11 kV ki lines aur ek nahar."],
    ["Himalayan Valley", "हिमालय की घाटी", "Himalaya ki ghaati"],
    ["A river valley with steep pine slopes, a terraced stone village, a suspension footbridge and snow peaks. Ridges block the radio signal, just like in the hills.", "चीड़ की खड़ी ढलानों वाली नदी-घाटी, सीढ़ीदार खेतों वाला पत्थर का गाँव, झूला पुल और बर्फ़ीली चोटियाँ। पहाड़ों की तरह यहाँ भी चोटियाँ रेडियो सिग्नल रोक देती हैं।", "Cheed ki khadi dhalaanon wali nadi-ghaati, seedhidaar kheton wala patthar ka gaon, jhoola pul aur barfeeli chotiyaan. Pahadon ki tarah yahan bhi ridges radio signal rok deti hain."],
    ["Aircraft", "ड्रोन", "Drone"],
    ["FPV Racer 5″", "FPV रेसर 5″", "FPV Racer 5″"],
    ["650 g · 4S 1300 mAh · 2207 motors · 10:1 thrust", "650 ग्राम · 4S 1300 mAh · 2207 मोटर · 10:1 थ्रस्ट", "650 g · 4S 1300 mAh · 2207 motors · 10:1 thrust"],
    ["Fast and agile like a real freestyle quad. Fly in Acro for full control, Angle to learn.", "असली फ़्रीस्टाइल क्वाड जैसा तेज़ और फुर्तीला। पूरे नियंत्रण के लिए Acro में उड़ाएँ, सीखने के लिए Angle में।", "Asli freestyle quad jaisa tez aur furteela. Poore control ke liye Acro mein udaayein, seekhne ke liye Angle mein."],
    ["Camera Drone (GPS)", "कैमरा ड्रोन (GPS)", "Camera Drone (GPS)"],
    ["900 g · 3S 4500 mAh · GPS hold · ~20 min", "900 ग्राम · 3S 4500 mAh · GPS से ठहराव · ~20 मिनट", "900 g · 3S 4500 mAh · GPS hold · ~20 min"],
    ["Holds position and height on its own, like a DJI. Best for first flights and aerial photos.", "DJI की तरह अपने-आप जगह और ऊँचाई पर टिका रहता है। पहली उड़ानों और ऊपर से फ़ोटो के लिए सबसे अच्छा।", "DJI ki tarah apne-aap jagah aur oonchai par tika rehta hai. Pehli flights aur aerial photos ke liye best."],
    ["Tiny Whoop 65 mm", "टाइनी व्हूप 65 मिमी", "Tiny Whoop 65 mm"],
    ["32 g · 1S 450 mAh · ducted props", "32 ग्राम · 1S 450 mAh · ढके हुए प्रोपेलर", "32 g · 1S 450 mAh · ducted props"],
    ["Tiny and bouncy. Ducts let it survive bumps, but wind pushes it around.", "छोटा और उछलने वाला। ढके प्रोपेलर टक्कर झेल लेते हैं, लेकिन हवा इसे इधर-उधर धकेलती है।", "Chhota aur uchhalne wala. Ducts takkar jhel lete hain, lekin hawa ise idhar-udhar dhakelti hai."],
    ["Flight mode", "फ़्लाइट मोड", "Flight mode"],
    ["Self-levelling: release the sticks and the drone levels out. You still control height with the throttle.", "अपने-आप सीधा: स्टिक छोड़ें तो ड्रोन सीधा हो जाता है। ऊँचाई फिर भी आप थ्रॉटल से संभालते हैं।", "Apne-aap seedha: sticks chhodo to drone level ho jaata hai. Height phir bhi aap throttle se sambhalte ho."],
    ["Mission", "मिशन", "Mission"],
    ["Free flight", "फ़्री फ़्लाइट", "Free flight"],
    ["Race", "रेस", "Race"],
    ["Fly anywhere. Try flying far away using only the camera screen.", "कहीं भी उड़ाइए। केवल कैमरा स्क्रीन देखकर दूर तक उड़ाकर देखिए।", "Kahin bhi udaaiye. Sirf camera screen dekhkar door tak udaakar dekhiye."],
    ["Leaderboard", "सबसे अच्छे समय", "Leaderboard"],
    ["Pick a race, lesson, inspection or rescue mission to compete on time.", "समय से मुक़ाबला करने के लिए रेस, पाठ, निरीक्षण या बचाव मिशन चुनिए।", "Time se competition ke liye race, lesson, inspection ya rescue mission chuniye."],
    ["Fly", "उड़ाइए", "Fly"],
    ["Controls", "कंट्रोल", "Controls"],
    ["Touch sticks ready. A USB gamepad or RC transmitter can be plugged in any time.", "टच स्टिक तैयार हैं। USB गेमपैड या RC ट्रांसमीटर कभी भी लगाया जा सकता है।", "Touch sticks ready hain. USB gamepad ya RC transmitter kabhi bhi lagaya ja sakta hai."],
    ["How to fly", "कैसे उड़ाएँ", "Kaise udaayein"],
    ["Left stick = throttle and yaw, right stick = pitch and roll (Mode 2, common in India). Switch to Mode 1 in Settings. The remote drawn at the bottom of the screen shows your sticks and switches exactly like the real one.", "बायाँ स्टिक = थ्रॉटल और यॉ, दायाँ स्टिक = पिच और रोल (Mode 2, भारत में आम)। सेटिंग्स में Mode 1 चुन सकते हैं। स्क्रीन के नीचे बना रिमोट आपके स्टिक और स्विच ठीक असली रिमोट की तरह दिखाता है।", "Left stick = throttle aur yaw, right stick = pitch aur roll (Mode 2, India mein common). Settings mein Mode 1 chun sakte hain. Screen ke neeche bana remote aapke sticks aur switches bilkul asli remote ki tarah dikhata hai."],
    ["Keyboard (Mode 2)", "कीबोर्ड (Mode 2)", "Keyboard (Mode 2)"],
    ["Throttle up / down", "थ्रॉटल ऊपर / नीचे", "Throttle up / down"],
    ["Yaw left / right", "यॉ बाएँ / दाएँ", "Yaw left / right"],
    ["Pitch forward / back", "पिच आगे / पीछे", "Pitch aage / peeche"],
    ["Roll left / right", "रोल बाएँ / दाएँ", "Roll left / right"],
    ["Gentle stick input", "हल्का स्टिक", "Halka stick input"],
    ["hold Shift", "Shift दबाए रखें", "Shift dabaaye rakhein"],
    ["Arm / disarm (SA switch)", "मोटर चालू / बंद (SA स्विच)", "Arm / disarm (SA switch)"],
    ["Enter or E", "Enter या E", "Enter ya E"],
    ["Flight mode (SB / C·N·S switch)", "फ़्लाइट मोड (SB / C·N·S स्विच)", "Flight mode (SB / C·N·S switch)"],
    ["Auto take-off · land · return home", "अपने-आप उड़ान भरना · उतरना · घर लौटना", "Auto take-off · land · ghar wapas"],
    ["Pause / brake (camera drone)", "रोकें / ब्रेक (कैमरा ड्रोन)", "Pause / brake (camera drone)"],
    ["Space", "Space", "Space"],
    ["Camera view", "कैमरा व्यू", "Camera view"],
    ["Camera tilt down / up · zoom", "कैमरा नीचे / ऊपर झुकाएँ · ज़ूम", "Camera tilt neeche / upar · zoom"],
    ["Photo · record video · gallery", "फ़ोटो · वीडियो रिकॉर्ड · गैलरी", "Photo · video record · gallery"],
    ["Replay this flight", "इस उड़ान का रीप्ले", "Is flight ka replay"],
    ["Beeper (find a crashed drone)", "बीपर (गिरा हुआ ड्रोन ढूँढने के लिए)", "Beeper (gira hua drone dhoondhne ke liye)"],
    ["Turtle mode (flip over after a crash)", "टर्टल मोड (क्रैश के बाद पलटना)", "Turtle mode (crash ke baad palatna)"],
    ["Reset to pad", "वापस पैड पर", "Wapas pad par"],
    ["Picture-in-picture · remote · map · OSD", "पिक्चर-इन-पिक्चर · रिमोट · नक्शा · OSD", "Picture-in-picture · remote · map · OSD"],
    ["Pause the simulator · mute", "सिम्युलेटर रोकें · आवाज़ बंद", "Simulator rokein · mute"],
    ["Throttle like a real radio", "असली रेडियो जैसा थ्रॉटल", "Asli radio jaisa throttle"],
    ["On an FPV radio the throttle stick has no spring: it stays where you leave it and the bottom means motors at idle. That is the default here (Settings → Controls → Throttle). On the camera drone the left stick springs back to the middle and the drone holds its height, like a DJI remote.", "FPV रेडियो के थ्रॉटल स्टिक में स्प्रिंग नहीं होता: वह जहाँ छोड़ें वहीं रहता है, और सबसे नीचे का मतलब मोटर धीमी चाल पर। यहाँ भी यही शुरुआती सेटिंग है (सेटिंग्स → कंट्रोल → थ्रॉटल)। कैमरा ड्रोन में बायाँ स्टिक बीच में लौट आता है और ड्रोन अपनी ऊँचाई बनाए रखता है, DJI रिमोट की तरह।", "FPV radio ke throttle stick mein spring nahi hota: woh jahan chhodo wahin rehta hai, aur sabse neeche ka matlab motors idle par. Yahan bhi yahi default hai (Settings → Controls → Throttle). Camera drone mein left stick beech mein wapas aa jaata hai aur drone apni height banaaye rakhta hai, DJI remote ki tarah."],
    ["Flying far away with the camera", "कैमरा के सहारे दूर उड़ना", "Camera ke sahaare door udna"],
    ["Switch to the camera view (C) and fly using only the screen, like a real pilot 1 km away: watch the map, the home arrow, the distance (D), height (H) and the signal bars. Hills, buildings and trees between you and the drone weaken the signal. When the video breaks up, turn back or climb. If the link is lost, the camera drone flies home by itself; an FPV quad drops (failsafe).", "कैमरा व्यू (C) चुनिए और केवल स्क्रीन देखकर उड़ाइए, 1 किमी दूर के असली पायलट की तरह: नक्शा, घर का तीर, दूरी (D), ऊँचाई (H) और सिग्नल की पट्टियाँ देखते रहिए। आपके और ड्रोन के बीच पहाड़ियाँ, इमारतें और पेड़ सिग्नल कमज़ोर करते हैं। वीडियो टूटने लगे तो वापस मुड़िए या ऊपर चढ़िए। सिग्नल टूट जाए तो कैमरा ड्रोन अपने-आप घर लौटता है; FPV क्वाड नीचे गिर जाता है (फ़ेलसेफ़)।", "Camera view (C) chuniye aur sirf screen dekhkar udaaiye, 1 km door ke asli pilot ki tarah: map, home arrow, distance (D), height (H) aur signal bars dekhte rahiye. Aapke aur drone ke beech pahadiyaan, buildings aur ped signal kamzor karte hain. Video tootne lage to wapas mudiye ya upar chadhiye. Link toot jaaye to camera drone apne-aap ghar laut-ta hai; FPV quad neeche gir jaata hai (failsafe)."],
    ["PS5 / Xbox controller", "PS5 / Xbox कंट्रोलर", "PS5 / Xbox controller"],
    ["Connect by USB or Bluetooth and press any button. Left stick = throttle and yaw, right stick = pitch and roll. The sticks spring back, so the camera drone flies like a DJI remote; for FPV drones the default is centre = hover (Settings → Controls).", "USB या ब्लूटूथ से जोड़िए और कोई भी बटन दबाइए। बायाँ स्टिक = थ्रॉटल और यॉ, दायाँ स्टिक = पिच और रोल। स्टिक बीच में लौट आते हैं, इसलिए कैमरा ड्रोन DJI रिमोट की तरह उड़ता है; FPV ड्रोन के लिए शुरुआती सेटिंग है बीच = एक जगह ठहरना (सेटिंग्स → कंट्रोल)।", "USB ya Bluetooth se jodiye aur koi bhi button dabaaiye. Left stick = throttle aur yaw, right stick = pitch aur roll. Sticks beech mein wapas aa jaate hain, isliye camera drone DJI remote ki tarah udta hai; FPV drones ke liye default hai centre = hover (Settings → Controls)."],
    ["Arm · reset · view · mode", "चालू · रीसेट · व्यू · मोड", "Arm · reset · view · mode"],
    ["Camera tilt", "कैमरा झुकाव", "Camera tilt"],
    ["Photo · record", "फ़ोटो · रिकॉर्ड", "Photo · record"],
    ["Take-off · land · brake · home", "उड़ान · उतरना · ब्रेक · घर", "Take-off · land · brake · home"],
    ["Replay · beeper / turtle · zoom", "रीप्ले · बीपर / टर्टल · ज़ूम", "Replay · beeper / turtle · zoom"],
    ["DJI remote (RC-N1, RC-N2, RC-N3)", "DJI रिमोट (RC-N1, RC-N2, RC-N3)", "DJI remote (RC-N1, RC-N2, RC-N3)"],
    ["RC transmitter (most realistic)", "RC ट्रांसमीटर (सबसे असली अनुभव)", "RC transmitter (sabse realistic)"],
    ["Meta Quest", "Meta Quest", "Meta Quest"],
    ["Throttle + yaw · pitch + roll", "थ्रॉटल + यॉ · पिच + रोल", "Throttle + yaw · pitch + roll"],
    ["left stick · right stick", "बायाँ स्टिक · दायाँ स्टिक", "left stick · right stick"],
    ["Arm / disarm · reset", "चालू / बंद · रीसेट", "Arm / disarm · reset"],
    ["View (pilot on ground, drone camera, chase) · flight mode", "व्यू (ज़मीन पर पायलट, ड्रोन कैमरा, पीछे से) · फ़्लाइट मोड", "View (zameen par pilot, drone camera, chase) · flight mode"],
    ["Turn to face the drone (pilot on ground)", "ड्रोन की ओर मुड़ें (ज़मीन पर पायलट)", "Drone ki taraf mudein (zameen par pilot)"],
    ["thumbstick press", "थंबस्टिक दबाएँ", "thumbstick press"],
    ["Photo · return home / turtle", "फ़ोटो · घर लौटें / टर्टल", "Photo · ghar wapas / turtle"],
    ["right trigger · left trigger", "दायाँ ट्रिगर · बायाँ ट्रिगर", "right trigger · left trigger"],
    ["Menu and Exit", "मेन्यू और बाहर निकलें", "Menu aur Exit"],
    ["grip button", "ग्रिप बटन", "grip button"],
    ["A PS5 or Xbox controller paired with the Quest (Settings → Bluetooth) can be used instead: press a button on it and it takes over. A DJI remote cannot be used on the Quest.", "Quest से जुड़ा PS5 या Xbox कंट्रोलर भी इस्तेमाल हो सकता है (Settings → Bluetooth): उसका कोई बटन दबाइए और वह कंट्रोल ले लेता है। Quest पर DJI रिमोट इस्तेमाल नहीं हो सकता।", "Quest se juda PS5 ya Xbox controller bhi use ho sakta hai (Settings → Bluetooth): uska koi button dabaaiye aur woh control le leta hai. Quest par DJI remote use nahi ho sakta."],
    ["Got it", "समझ गए", "Samajh gaye"],
    ["Camera", "कैमरा", "Camera"],
    ["Photos and videos", "फ़ोटो और वीडियो", "Photos aur videos"],
    ["Photos come from the drone's own camera. Videos record the 3D view as you see it. They stay in the gallery until you close the app.", "फ़ोटो ड्रोन के अपने कैमरे से आती हैं। वीडियो 3D दृश्य को वैसे ही रिकॉर्ड करते हैं जैसा आप देखते हैं। ऐप बंद करने तक ये गैलरी में रहते हैं।", "Photos drone ke apne camera se aati hain. Videos 3D view ko waise hi record karte hain jaisa aap dekhte ho. App band karne tak ye gallery mein rehte hain."],
    ["Photos come from the drone's own camera. Videos record the 3D view as you see it. They stay until you close the page, so save the ones you want.", "फ़ोटो ड्रोन के अपने कैमरे से आती हैं। वीडियो 3D दृश्य को वैसे ही रिकॉर्ड करते हैं जैसा आप देखते हैं। पेज बंद करने तक ये रहते हैं, इसलिए जो चाहिए उन्हें सेव कर लीजिए।", "Photos drone ke apne camera se aati hain. Videos 3D view ko waise hi record karte hain jaisa aap dekhte ho. Page band karne tak ye rehte hain, isliye jo chahiye unhe save kar lijiye."],
    ["Close", "बंद करें", "Close"],
    ["Done", "हो गया", "Done"],
    ["Loading 3D engine…", "3D इंजन लोड हो रहा है…", "3D engine load ho raha hai…"],
    ["Could not load the 3D engine. Open this page once with internet so it can save itself, then reload.", "3D इंजन लोड नहीं हो सका। यह पेज एक बार इंटरनेट के साथ खोलिए ताकि यह ख़ुद को सेव कर ले, फिर दोबारा लोड कीजिए।", "3D engine load nahi ho saka. Yeh page ek baar internet ke saath kholiye taaki yeh khud ko save kar le, phir reload kijiye."],
    ["Horizon mode", "Horizon मोड", "Horizon mode"],
    ["Self-levelling near the centre, flips and rolls at full stick.", "बीच में अपने-आप सीधा, पूरे स्टिक पर पलटी और लुढ़कन।", "Centre ke paas apne-aap level, full stick par flips aur rolls."],
    ["Acro mode", "Acro मोड", "Acro mode"],
    ["No self-levelling. The drone keeps its angle until you move it back. This is how FPV pilots fly.", "अपने-आप सीधा नहीं होता। जब तक आप वापस न घुमाएँ, ड्रोन अपना झुकाव बनाए रखता है। FPV पायलट ऐसे ही उड़ाते हैं।", "Apne-aap level nahi hota. Jab tak aap wapas na ghumaao, drone apna angle banaaye rakhta hai. FPV pilots aise hi udaate hain."],
    ["8 gates around the field. The timer starts at gate 1. Race your best lap ghost.", "मैदान के चारों ओर 8 गेट। टाइमर गेट 1 से शुरू होता है। अपनी सबसे अच्छी लैप के घोस्ट से मुक़ाबला कीजिए।", "Maidan ke chaaron taraf 8 gates. Timer gate 1 se shuru hota hai. Apni best lap ke ghost se race kijiye."],
    ["Fly this mission to set your best time on this device.", "इस डिवाइस पर अपना सबसे अच्छा समय बनाने के लिए यह मिशन उड़ाइए।", "Is device par apna best time banaane ke liye yeh mission udaaiye."],
    ["Angle mode", "Angle मोड", "Angle mode"],
    ["Arm the motors", "मोटर चालू कीजिए", "Motors arm kijiye"],
    ["Take off above 3 m", "3 मीटर से ऊपर उड़िए", "3 m se upar udiye"],
    ["Hover in the yellow zone for 5 s", "पीले घेरे में 5 सेकंड ठहरिए", "Peele zone mein 5 second hover kijiye"],
    ["Turn a full circle", "पूरा एक चक्कर घूमिए", "Poora ek chakkar ghoomiye"],
    ["Land on blue pad B", "नीले पैड B पर उतरिए", "Neele pad B par utariye"],
    ["Fly home and land on H", "घर लौटिए और H पर उतरिए", "Ghar lautiye aur H par utariye"],
    ["Press Enter (or ARM). Throttle must be low.", "Enter (या चालू) दबाइए। थ्रॉटल नीचे होना चाहिए।", "Enter (ya ARM) dabaaiye. Throttle neeche hona chahiye."],
    ["Six guided tasks: arm, take off, hover, turn, fly to pad B and land, come home. Works with any aircraft; the camera drone is easiest.", "छह गाइडेड काम: मोटर चालू करना, उड़ान भरना, ठहरना, मुड़ना, पैड B तक उड़कर उतरना, घर लौटना। हर ड्रोन से हो सकता है; कैमरा ड्रोन से सबसे आसान।", "Chhe guided tasks: arm karna, take off, hover, turn, pad B tak udkar land karna, ghar wapas aana. Har drone se ho sakta hai; camera drone se sabse aasaan."],
    ["Six guided tasks: arm, take off, hover, turn, fly to pad B and land, come home.", "छह गाइडेड काम: मोटर चालू करना, उड़ान भरना, ठहरना, मुड़ना, पैड B तक उड़कर उतरना, घर लौटना।", "Chhe guided tasks: arm karna, take off, hover, turn, pad B tak udkar land karna, ghar wapas aana."],
    ["Flight", "उड़ान", "Flight"],
    ["Acro centre rate", "Acro बीच की दर", "Acro centre rate"],
    ["Acro max rate", "Acro अधिकतम दर", "Acro max rate"],
    ["Expo", "Expo", "Expo"],
    ["Video system", "वीडियो सिस्टम", "Video system"],
    ["Digital HD (DJI / Walksnail)", "डिजिटल HD (DJI / Walksnail)", "Digital HD (DJI / Walksnail)"],
    ["Analog 5.8 GHz", "एनालॉग 5.8 GHz", "Analog 5.8 GHz"],
    ["Angle limit (Angle / ATTI)", "झुकाव की सीमा (Angle / ATTI)", "Angle limit (Angle / ATTI)"],
    ["FPV camera uptilt", "FPV कैमरा का ऊपर झुकाव", "FPV camera uptilt"],
    ["Camera field of view", "कैमरा का दृश्य-कोण", "Camera field of view"],
    ["Crash detection", "क्रैश पहचान", "Crash detection"],
    ["Realistic", "असली जैसा", "Realistic"],
    ["Forgiving", "नरम", "Forgiving"],
    ["Off (bounce)", "बंद (उछलकर लौटे)", "Off (bounce)"],
    ["Unlimited battery", "असीमित बैटरी", "Unlimited battery"],
    ["Radio and video signal loss", "रेडियो और वीडियो सिग्नल का टूटना", "Radio aur video signal loss"],
    ["Stick mode", "स्टिक मोड", "Stick mode"],
    ["Mode 2 (throttle left)", "Mode 2 (थ्रॉटल बाएँ)", "Mode 2 (throttle left)"],
    ["Mode 1 (throttle right)", "Mode 1 (थ्रॉटल दाएँ)", "Mode 1 (throttle right)"],
    ["FPV throttle on keyboard and touch", "कीबोर्ड और टच पर FPV थ्रॉटल", "Keyboard aur touch par FPV throttle"],
    ["Real radio: stays where you leave it", "असली रेडियो: जहाँ छोड़ें वहीं रहे", "Asli radio: jahan chhodo wahin rahe"],
    ["Easy: centre = hover", "आसान: बीच = ठहराव", "Easy: centre = hover"],
    ["FPV throttle on PS5 / Xbox pads, Quest controllers and DJI remotes (their sticks spring back)", "PS5 / Xbox पैड, Quest कंट्रोलर और DJI रिमोट पर FPV थ्रॉटल (इनके स्टिक बीच में लौट आते हैं)", "PS5 / Xbox pads, Quest controllers aur DJI remotes par FPV throttle (inke sticks beech mein wapas aate hain)"],
    ["Centre = hover (recommended)", "बीच = ठहराव (सुझाया गया)", "Centre = hover (recommended)"],
    ["Full stick: centre = 50 %, bottom = idle", "पूरा स्टिक: बीच = 50 %, नीचे = धीमी चाल", "Full stick: centre = 50 %, neeche = idle"],
    ["Stick deadzone", "स्टिक डेडज़ोन", "Stick deadzone"],
    ["Show the remote controller on screen", "स्क्रीन पर रिमोट कंट्रोलर दिखाएँ", "Screen par remote controller dikhaayein"],
    ["Show all serial ports", "सारे सीरियल पोर्ट दिखाएँ", "Saare serial ports dikhaayein"],
    ["Yaw", "यॉ", "Yaw"],
    ["Thr", "थ्रॉ", "Thr"],
    ["Roll", "रोल", "Roll"],
    ["Pitch", "पिच", "Pitch"],
    ["Dial", "डायल", "Dial"],
    ["Radio / joystick mapping", "रेडियो / जॉयस्टिक मैपिंग", "Radio / joystick mapping"],
    ["No controller found. Connect an RC transmitter by USB and set it to joystick (HID) mode, or plug in a gamepad, then move a stick.", "कोई कंट्रोलर नहीं मिला। RC ट्रांसमीटर USB से जोड़कर उसे जॉयस्टिक (HID) मोड में कीजिए, या गेमपैड लगाइए, फिर एक स्टिक हिलाइए।", "Koi controller nahi mila. RC transmitter USB se jodkar use joystick (HID) mode mein kijiye, ya gamepad lagaaiye, phir ek stick hilaaiye."],
    ["World", "दुनिया", "World"],
    ["Wind speed", "हवा की गति", "Hawa ki speed"],
    ["Wind from", "हवा की दिशा", "Hawa kis taraf se"],
    ["Gusts and turbulence", "झोंके और हलचल", "Jhonke aur turbulence"],
    ["Time of day", "दिन का समय", "Din ka time"],
    ["Morning", "सुबह", "Subah"],
    ["Noon", "दोपहर", "Dopahar"],
    ["Golden hour", "सुनहरी शाम", "Golden hour"],
    ["Race ghost", "रेस घोस्ट", "Race ghost"],
    ["Display and sound", "स्क्रीन और आवाज़", "Display aur sound"],
    ["Graphics quality (reload to apply)", "ग्राफ़िक्स क्वालिटी (लागू करने के लिए दोबारा लोड करें)", "Graphics quality (apply karne ke liye reload karein)"],
    ["High (PC)", "ऊँची (PC)", "High (PC)"],
    ["Medium (laptops, tablets)", "मध्यम (लैपटॉप, टैबलेट)", "Medium (laptops, tablets)"],
    ["Light (phones)", "हल्की (फ़ोन)", "Light (phones)"],
    ["On-screen display", "स्क्रीन पर जानकारी (OSD)", "On-screen display"],
    ["Camera picture-in-picture (outside views)", "कैमरा पिक्चर-इन-पिक्चर (बाहर के व्यू में)", "Camera picture-in-picture (bahar ke views mein)"],
    ["Line-of-sight auto zoom", "लाइन ऑफ़ साइट में अपने-आप ज़ूम", "Line-of-sight auto zoom"],
    ["VR comfort (level horizon in FPV)", "VR आराम (FPV में क्षितिज सीधा)", "VR comfort (FPV mein horizon level)"],
    ["Volume", "आवाज़ का स्तर", "Volume"],
    ["Camera Drone", "कैमरा ड्रोन", "Camera Drone"],
    ["TAKE OFF", "उड़ान भरें", "TAKE OFF"],
    ["RTH", "घर लौटें", "RTH"],
    ["PAUSE", "रोकें", "PAUSE"],
    ["REC", "रिकॉर्ड", "REC"],
    ["STOP", "रोकें", "STOP"],
    ["LAND", "उतरें", "LAND"],
    ["DISARM", "बंद", "DISARM"],
    ["N on the remote. GPS holds position and height when you let go. 12 m/s, obstacle sensors brake for you.", "रिमोट पर N। स्टिक छोड़ने पर GPS जगह और ऊँचाई पकड़े रखता है। 12 मी/से, रुकावट देखकर सेंसर आपके लिए ब्रेक लगाते हैं।", "Remote par N. Sticks chhodne par GPS jagah aur height pakde rakhta hai. 12 m/s, obstacle sensors aapke liye brake lagaate hain."],
    ["C · Cine mode", "C · Cine मोड", "C · Cine mode"],
    ["C on the remote. GPS hold, slow and smooth: 3 m/s, gentle turns. For filming.", "रिमोट पर C। GPS से ठहराव, धीमा और सधा हुआ: 3 मी/से, हल्के मोड़। फ़िल्म बनाने के लिए।", "Remote par C. GPS hold, slow aur smooth: 3 m/s, gentle turns. Filming ke liye."],
    ["N · Normal mode", "N · Normal मोड", "N · Normal mode"],
    ["S · Sport mode · obstacle sensing off", "S · Sport मोड · रुकावट-पहचान बंद", "S · Sport mode · obstacle sensing off"],
    ["S on the remote. GPS hold but fast: 19 m/s and steep tilt. Obstacle sensors are OFF, like on a real DJI.", "रिमोट पर S। GPS से ठहराव पर तेज़: 19 मी/से और ज़्यादा झुकाव। रुकावट के सेंसर बंद रहते हैं, असली DJI की तरह।", "Remote par S. GPS hold par fast: 19 m/s aur zyada tilt. Obstacle sensors OFF rehte hain, asli DJI ki tarah."],
    ["ATTI mode", "ATTI मोड", "ATTI mode"],
    ["Holds height but not position, so wind makes it drift. Happens on real drones when GPS is lost.", "ऊँचाई पकड़े रखता है पर जगह नहीं, इसलिए हवा इसे बहा ले जाती है। असली ड्रोन में GPS खोने पर ऐसा होता है।", "Height pakde rakhta hai par jagah nahi, isliye hawa ise baha le jaati hai. Asli drones mein GPS khone par aisa hota hai."],
    ["Obstacle sensing and braking (C and N)", "रुकावट पहचान और ब्रेक (C और N)", "Obstacle sensing aur braking (C aur N)"],
    ["Return-home altitude", "घर लौटने की ऊँचाई", "Ghar lautne ki height"],
    ["Altitude limit 120 m (India: green zone)", "ऊँचाई-सीमा 120 मीटर (भारत: ग्रीन ज़ोन)", "Height limit 120 m (India: green zone)"],
    ["Gimbal pitch", "गिम्बल का झुकाव", "Gimbal pitch"],
    ["Tiny Whoop", "टाइनी व्हूप", "Tiny Whoop"],
    ["Solar Park", "सोलर पार्क", "Solar Park"],
    ["Solar inspection", "सोलर निरीक्षण", "Solar inspection"],
    ["Cracked glass, block A", "टूटा काँच, ब्लॉक A", "Toota kaanch, block A"],
    ["Bird droppings and dust, block B", "पक्षियों की बीट और धूल, ब्लॉक B", "Pakshiyon ki beet aur dhool, block B"],
    ["Burnt hot-spot, block C", "जला हुआ हॉट-स्पॉट, ब्लॉक C", "Jala hua hot-spot, block C"],
    ["Transformer 1: oil leak check", "ट्रांसफ़ॉर्मर 1: तेल रिसाव की जाँच", "Transformer 1: oil leak check"],
    ["Insulator string, tower 2 (top left)", "इंसुलेटर लड़ी, टावर 2 (ऊपर बाएँ)", "Insulator string, tower 2 (upar left)"],
    ["Fly to each red marker and take a photo (K or the shutter) from within about 30 m, with the fault in the middle of the frame. Watch the power lines: the sensors cannot see wires.", "हर लाल निशान तक उड़िए और लगभग 30 मीटर के अंदर से फ़ोटो लीजिए (K या शटर), ख़राबी फ़्रेम के बीच में हो। बिजली की लाइनों से बचिए: सेंसर तार नहीं देख पाते।", "Har laal marker tak udiye aur lagbhag 30 m ke andar se photo lijiye (K ya shutter), fault frame ke beech mein ho. Power lines se bachiye: sensors wires nahi dekh paate."],
    ["Photograph 5 faults: 3 damaged panel tables, a transformer and an insulator on a tower 550 m away. Watch the power lines. Works with any aircraft; the camera drone is easiest.", "5 ख़राबियों की फ़ोटो लीजिए: पैनलों की 3 ख़राब टेबल, एक ट्रांसफ़ॉर्मर और 550 मीटर दूर टावर पर एक इंसुलेटर। बिजली की लाइनों से बचिए। हर ड्रोन से हो सकता है; कैमरा ड्रोन से सबसे आसान।", "5 faults ki photo lijiye: panels ki 3 kharaab tables, ek transformer aur 550 m door tower par ek insulator. Power lines se bachiye. Har drone se ho sakta hai; camera drone se sabse aasaan."],
    ["Photograph 5 faults: 3 damaged panel tables, a transformer and an insulator on a tower 550 m away. Watch the power lines.", "5 ख़राबियों की फ़ोटो लीजिए: पैनलों की 3 ख़राब टेबल, एक ट्रांसफ़ॉर्मर और 550 मीटर दूर टावर पर एक इंसुलेटर। बिजली की लाइनों से बचिए।", "5 faults ki photo lijiye: panels ki 3 kharaab tables, ek transformer aur 550 m door tower par ek insulator. Power lines se bachiye."],
    ["Valley", "घाटी", "Valley"],
    ["Search and rescue", "खोज और बचाव", "Search aur rescue"],
    ["Fly to the blue search area", "नीले खोज-क्षेत्र तक उड़िए", "Neele search area tak udiye"],
    ["Find the trekker, take a photo", "ट्रेकर को ढूँढिए, फ़ोटो लीजिए", "Trekker ko dhoondhiye, photo lijiye"],
    ["Come home and land on H", "घर लौटिए और H पर उतरिए", "Ghar lautiye aur H par utariye"],
    ["The search area is about 1 km up the valley (blue circle on the map). Climb above the trees and watch your signal: ridges block it.", "खोज-क्षेत्र घाटी में लगभग 1 किमी ऊपर है (नक्शे पर नीला घेरा)। पेड़ों से ऊपर चढ़िए और सिग्नल पर नज़र रखिए: चोटियाँ उसे रोकती हैं।", "Search area ghaati mein lagbhag 1 km upar hai (map par neela gola). Pedon se upar chadhiye aur signal par nazar rakhiye: ridges use rokti hain."],
    ["A trekker is missing about 1 km up the valley. Search with the camera, photograph them, and come home before the battery runs out. Works with any aircraft; the camera drone is easiest.", "घाटी में लगभग 1 किमी ऊपर एक ट्रेकर लापता है। कैमरे से खोजिए, उसकी फ़ोटो लीजिए, और बैटरी ख़त्म होने से पहले लौट आइए। हर ड्रोन से हो सकता है; कैमरा ड्रोन से सबसे आसान।", "Ghaati mein lagbhag 1 km upar ek trekker laapata hai. Camera se dhoondhiye, uski photo lijiye, aur battery khatam hone se pehle laut aaiye. Har drone se ho sakta hai; camera drone se sabse aasaan."],
    ["A trekker is missing about 1 km up the valley. Search with the camera, photograph them, and come home before the battery runs out.", "घाटी में लगभग 1 किमी ऊपर एक ट्रेकर लापता है। कैमरे से खोजिए, उसकी फ़ोटो लीजिए, और बैटरी ख़त्म होने से पहले लौट आइए।", "Ghaati mein lagbhag 1 km upar ek trekker laapata hai. Camera se dhoondhiye, uski photo lijiye, aur battery khatam hone se pehle laut aaiye."],
    ["No photos or videos yet. Press K (or the shutter button) for a photo and J to record video.", "अभी कोई फ़ोटो या वीडियो नहीं। फ़ोटो के लिए K (या शटर बटन) और वीडियो रिकॉर्ड करने के लिए J दबाइए।", "Abhi koi photo ya video nahi. Photo ke liye K (ya shutter button) aur video record karne ke liye J dabaaiye."],
    ["Tap TAKE OFF", "\"उड़ान भरें\" दबाइए", "TAKE OFF dabaaiye"],
    ["DISARMED", "मोटर बंद", "DISARMED"],
    ["ARMED", "मोटर चालू", "ARMED"],
    ["Taking off", "उड़ान भर रहा है", "Take off ho raha hai"],
    ["New: throttle works like a real radio. Make it easier in Settings → Controls", "नया: थ्रॉटल असली रेडियो की तरह चलता है। सेटिंग्स → कंट्रोल में इसे आसान बनाइए", "Naya: throttle asli radio ki tarah chalta hai. Settings → Controls mein ise aasaan banaaiye"],
    ["Auto flight cancelled", "अपने-आप उड़ान रद्द", "Auto flight cancel"],
    ["Line of sight", "सीधी नज़र", "Line of sight"],
    ["Line of sight view", "सीधी नज़र वाला व्यू", "Line of sight view"],
    ["Free orbit", "मुक्त घुमाव", "Free orbit"],
    ["Free orbit view", "मुक्त घुमाव वाला व्यू", "Free orbit view"],
    ["Camera screen", "कैमरा स्क्रीन", "Camera screen"],
    ["Camera screen view", "कैमरा स्क्रीन वाला व्यू", "Camera screen view"],
    ["In flight (GPS)", "उड़ान में (GPS)", "Flight mein (GPS)"],
    ["Chase view", "पीछे से व्यू", "Chase view"],
    ["Recording the screen view", "स्क्रीन का दृश्य रिकॉर्ड हो रहा है", "Screen view record ho raha hai"],
    ["Video saved to the gallery (Y)", "वीडियो गैलरी में सेव हुआ (Y)", "Video gallery mein save hua (Y)"],
    ["Brake", "ब्रेक", "Brake"],
    ["Landing", "उतर रहा है", "Land ho raha hai"],
    ["Beeper ON: listen for the drone", "बीपर चालू: ड्रोन की आवाज़ सुनिए", "Beeper ON: drone ki awaaz suniye"],
    ["Beeper off", "बीपर बंद", "Beeper off"],
    ["Camera picture-in-picture on", "कैमरा पिक्चर-इन-पिक्चर चालू", "Camera picture-in-picture on"],
    ["Picture-in-picture off", "पिक्चर-इन-पिक्चर बंद", "Picture-in-picture off"],
    ["GIMBAL CAMERA", "गिम्बल कैमरा", "GIMBAL CAMERA"],
    ["FPV CAMERA", "FPV कैमरा", "FPV CAMERA"],
    ["Sound off", "आवाज़ बंद", "Sound off"],
    ["Muted", "आवाज़ बंद", "Mute"],
    ["Sound on", "आवाज़ चालू", "Sound on"],
    ["Paused", "रुका हुआ", "Paused"],
    ["PAUSED · P", "रुका हुआ · P", "PAUSED · P"],
    ["Resumed", "फिर से चालू", "Resume"],
    ["Camera drones have no turtle mode", "कैमरा ड्रोन में टर्टल मोड नहीं होता", "Camera drones mein turtle mode nahi hota"],
    ["Replay · V to return to live flight", "रीप्ले · लाइव उड़ान पर लौटने के लिए V", "Replay · live flight par lautne ke liye V"],
    ["Enter = start motors · T = auto take-off", "Enter = मोटर चालू · T = अपने-आप उड़ान", "Enter = motors start · T = auto take-off"],
    ["Disarmed", "मोटर बंद", "Disarmed"],
    ["Add throttle gently. Watch the height on screen.", "थ्रॉटल धीरे से बढ़ाइए। स्क्रीन पर ऊँचाई देखते रहिए।", "Throttle dheere se badhaaiye. Screen par height dekhte rahiye."],
    ["Small, early corrections work best.", "छोटे और जल्दी किए सुधार सबसे अच्छे रहते हैं।", "Chhote aur jaldi kiye correction sabse achhe rehte hain."],
    ["Throttle stick down, tap ARM, then push it up slowly", "थ्रॉटल स्टिक नीचे, \"चालू\" दबाइए, फिर उसे धीरे-धीरे ऊपर कीजिए", "Throttle stick neeche, ARM dabaaiye, phir use dheere-dheere upar kijiye"],
    ["Throttle down, then tap ARM", "थ्रॉटल नीचे, फिर \"चालू\" दबाइए", "Throttle neeche, phir ARM dabaaiye"],
    ["Press Enter to arm (throttle low)", "मोटर चालू करने के लिए Enter दबाइए (थ्रॉटल नीचे)", "Arm karne ke liye Enter dabaaiye (throttle neeche)"],
    ["Auto take-off, land and return home need GPS. Use the camera drone (C / N / S modes)", "अपने-आप उड़ान, उतरने और घर लौटने के लिए GPS चाहिए। कैमरा ड्रोन इस्तेमाल कीजिए (C / N / S मोड)", "Auto take-off, land aur return home ke liye GPS chahiye. Camera drone use kijiye (C / N / S modes)"],
    ["FPV goggles", "FPV गॉगल्स", "FPV goggles"],
    ["FPV goggles view", "FPV गॉगल्स वाला व्यू", "FPV goggles view"],
    ["Pause / brake works with GPS (camera drone)", "रोकना / ब्रेक GPS के साथ चलता है (कैमरा ड्रोन)", "Pause / brake GPS ke saath chalta hai (camera drone)"],
    ["BEEPER", "बीपर", "BEEPER"],
    ["FPV cameras have a fixed wide lens", "FPV कैमरों का लेंस चौड़ा और स्थिर होता है", "FPV cameras ka lens wide aur fixed hota hai"],
    ["Turtle mode flips a quad that is upside down", "टर्टल मोड उलटे पड़े क्वाड को सीधा करता है", "Turtle mode ulte pade quad ko seedha karta hai"],
    ["Real quadcopter physics, three places to fly, a camera screen like a real remote, radio signal that drops behind hills and buildings, replays, race ghosts and live pilots. Keyboard, gamepad, touch, a USB RC transmitter or a Meta Quest.", "असली क्वाडकॉप्टर जैसी उड़ान, उड़ाने की तीन जगहें, असली रिमोट जैसी कैमरा स्क्रीन, पहाड़ियों और इमारतों के पीछे टूटता रेडियो सिग्नल, रीप्ले, रेस घोस्ट और साथ उड़ते पायलट। कीबोर्ड, गेमपैड, टच, USB RC ट्रांसमीटर या Meta Quest से उड़ाइए।", "Asli quadcopter jaisi flying, udaane ki teen jagah, asli remote jaisi camera screen, pahadiyon aur buildings ke peeche tootta radio signal, replays, race ghosts aur live pilots. Keyboard, gamepad, touch, USB RC transmitter ya Meta Quest se udaaiye."],
    ["Real quadcopter physics, three places to fly, a camera screen like a real remote, radio signal that drops behind hills and buildings, replays and race ghosts.", "असली क्वाडकॉप्टर जैसी उड़ान, उड़ाने की तीन जगहें, असली रिमोट जैसी कैमरा स्क्रीन, पहाड़ियों और इमारतों के पीछे टूटता रेडियो सिग्नल, रीप्ले और रेस घोस्ट।", "Asli quadcopter jaisi flying, udaane ki teen jagah, asli remote jaisi camera screen, pahadiyon aur buildings ke peeche tootta radio signal, replays aur race ghosts."],
    ["Pilots on this map now", "इस नक्शे पर अभी के पायलट", "Is map par abhi ke pilots"],
    ["Live multiplayer works when the simulator is open inside claude.ai: everyone who opens it sees each other’s drones on the same map.", "साथ मिलकर उड़ाना (मल्टीप्लेयर) तभी चलता है जब सिम्युलेटर claude.ai के अंदर खुला हो: जो भी इसे खोलता है, वह एक ही नक्शे पर सबके ड्रोन देखता है।", "Live multiplayer tabhi chalta hai jab simulator claude.ai ke andar khula ho: jo bhi ise kholta hai, woh ek hi map par sabke drones dekhta hai."],
    ["Shared leaderboards appear when the simulator is open inside claude.ai.", "सबके साथ वाले लीडरबोर्ड तभी दिखते हैं जब सिम्युलेटर claude.ai के अंदर खुला हो।", "Shared leaderboards tabhi dikhte hain jab simulator claude.ai ke andar khula ho."],
    ["Your best:", "आपका सबसे अच्छा समय:", "Aapka best:"],
    ["Your best time on this device:", "इस डिवाइस पर आपका सबसे अच्छा समय:", "Is device par aapka best time:"],
    ["Stand in the field and fly, look all around", "मैदान में खड़े होकर उड़ाइए, चारों ओर देखिए", "Maidan mein khade hokar udaaiye, chaaron taraf dekhiye"],
    ["Fly in VR", "VR में उड़ाइए", "VR mein udaaiye"],
    ["The drone flies in your own room (passthrough)", "ड्रोन आपके अपने कमरे में उड़ता है (पासथ्रू)", "Drone aapke apne room mein udta hai (passthrough)"],
    ["Fly in AR", "AR में उड़ाइए", "AR mein udaaiye"],
    ["Connect DJI remote", "DJI रिमोट जोड़िए", "DJI remote connect kijiye"],
    ["Disconnect DJI remote", "DJI रिमोट हटाइए", "DJI remote disconnect kijiye"],
    ["Exit app", "ऐप से बाहर निकलें", "App se bahar niklein"],
    ["Keyboard ready.", "कीबोर्ड तैयार है।", "Keyboard ready hai."],
    ["Keyboard ready. Plug in a gamepad or a USB RC transmitter any time (press a button so the browser sees it).", "कीबोर्ड तैयार है। गेमपैड या USB RC ट्रांसमीटर कभी भी लगाइए (एक बटन दबाइए ताकि ब्राउज़र उसे पहचान ले)।", "Keyboard ready hai. Gamepad ya USB RC transmitter kabhi bhi lagaaiye (ek button dabaaiye taaki browser use pehchaan le)."],
    ["Standard gamepad detected: sticks are mapped automatically (Mode 2). The table below is for RC transmitters.", "सामान्य गेमपैड मिला: स्टिक अपने-आप सेट हो गए हैं (Mode 2)। नीचे की तालिका RC ट्रांसमीटर के लिए है।", "Standard gamepad mila: sticks apne-aap set ho gaye hain (Mode 2). Neeche ki table RC transmitters ke liye hai."],
    ["RC transmitter detected. Map each stick and switch below (use Detect and move it).", "RC ट्रांसमीटर मिला। नीचे हर स्टिक और स्विच सेट कीजिए (\"पहचानें\" दबाकर उसे हिलाइए)।", "RC transmitter mila. Neeche har stick aur switch set kijiye (Detect dabaakar use hilaaiye)."],
    ["Controller", "कंट्रोलर", "Controller"],
    ["none", "कोई नहीं", "koi nahi"],
    ["Detect", "पहचानें", "Detect"],
    ["Use defaults", "शुरुआती सेटिंग लगाइए", "Defaults lagaaiye"],
    ["Move it…", "उसे हिलाइए…", "Use hilaaiye…"],
    ["Throttle", "थ्रॉटल", "Throttle"],
    ["Arm (SA)", "आर्म (SA)", "Arm (SA)"],
    ["Mode (SB)", "मोड (SB)", "Mode (SB)"],
    ["Beeper (SC)", "बीपर (SC)", "Beeper (SC)"],
    ["Turtle (SD)", "टर्टल (SD)", "Turtle (SD)"],
    ["Move throttle from bottom to top", "थ्रॉटल नीचे से ऊपर तक ले जाइए", "Throttle neeche se upar tak le jaaiye"],
    ["Push yaw fully right", "यॉ पूरा दाएँ कीजिए", "Yaw poora right kijiye"],
    ["Push pitch fully up", "पिच पूरा ऊपर कीजिए", "Pitch poora upar kijiye"],
    ["Push roll fully right", "रोल पूरा दाएँ कीजिए", "Roll poora right kijiye"],
    ["Flip the switch to ARMED", "स्विच को ARMED पर कीजिए", "Switch ko ARMED par kijiye"],
    ["Move the 3-position switch", "3-पोज़िशन वाला स्विच हिलाइए", "3-position wala switch hilaaiye"],
    ["Flip the beeper switch", "बीपर स्विच पलटिए", "Beeper switch flip kijiye"],
    ["Flip the turtle switch", "टर्टल स्विच पलटिए", "Turtle switch flip kijiye"],
    ["Needs Chrome or Edge on a Windows or Mac computer, with the remote connected by its bottom USB-C port. Phones, tablets and the Quest cannot read a DJI remote.", "इसके लिए Windows या Mac कंप्यूटर पर Chrome या Edge चाहिए, और रिमोट उसके नीचे वाले USB-C पोर्ट से जुड़ा हो। फ़ोन, टैबलेट और Quest, DJI रिमोट को नहीं पढ़ सकते।", "Iske liye Windows ya Mac computer par Chrome ya Edge chahiye, aur remote uske neeche wale USB-C port se juda ho. Phones, tablets aur Quest DJI remote ko nahi padh sakte."],
    ["This copy of the page is not allowed to use USB. Open the simulator from its own web address in Chrome or Edge: https://ashutoshduet.github.io/duet-lms-media/drone/", "पेज की इस कॉपी को USB इस्तेमाल करने की अनुमति नहीं है। सिम्युलेटर को Chrome या Edge में उसके अपने वेब पते से खोलिए: https://ashutoshduet.github.io/duet-lms-media/drone/", "Page ki is copy ko USB use karne ki permission nahi hai. Simulator ko Chrome ya Edge mein uske apne web address se kholiye: https://ashutoshduet.github.io/duet-lms-media/drone/"],
    ["Save", "सेव करें", "Save"],
    ["Crashed. Press R to reset", "क्रैश हो गया। रीसेट के लिए R दबाइए", "Crash ho gaya. Reset ke liye R dabaaiye"],
    ["No RC link. Fly closer or press R", "RC लिंक नहीं है। पास उड़ाइए या R दबाइए", "RC link nahi hai. Paas udaaiye ya R dabaaiye"],
    ["Arming blocked: throttle not low", "मोटर चालू नहीं हुई: थ्रॉटल नीचे नहीं है", "Arming blocked: throttle neeche nahi hai"],
    ["Centre or lower the throttle to arm", "मोटर चालू करने के लिए थ्रॉटल बीच में या नीचे लाइए", "Arm karne ke liye throttle beech mein ya neeche laaiye"],
    ["Arming blocked: not level", "मोटर चालू नहीं हुई: ड्रोन सीधा नहीं है", "Arming blocked: drone level nahi hai"],
    ["Battery empty. Press R for a fresh pack", "बैटरी ख़त्म। नई बैटरी के लिए R दबाइए", "Battery khatam. Nayi battery ke liye R dabaaiye"],
    ["Crash too hard: props broken. Press R", "टक्कर बहुत ज़ोर की थी: प्रोपेलर टूट गए। R दबाइए", "Crash bahut zor ka tha: props toot gaye. R dabaaiye"],
    ["Upright. Arm again", "सीधा हो गया। मोटर फिर चालू कीजिए", "Seedha ho gaya. Phir se arm kijiye"],
    ["Turtle mode: flipping over", "टर्टल मोड: पलट रहा है", "Turtle mode: palat raha hai"],
    ["Hovering", "एक जगह ठहरा है", "Hover kar raha hai"],
    ["Flipped back. Arm again", "वापस सीधा हो गया। मोटर फिर चालू कीजिए", "Wapas seedha ho gaya. Phir se arm kijiye"],
    ["A DJI remote needs Chrome or Edge on a computer (USB cable)", "DJI रिमोट के लिए कंप्यूटर पर Chrome या Edge चाहिए (USB केबल से)", "DJI remote ke liye computer par Chrome ya Edge chahiye (USB cable se)"],
    ["Open the simulator from its own web address to connect a DJI remote (see Controls)", "DJI रिमोट जोड़ने के लिए सिम्युलेटर उसके अपने वेब पते से खोलिए (कंट्रोल देखिए)", "DJI remote jodne ke liye simulator uske apne web address se kholiye (Controls dekhiye)"],
    ["This page is not allowed to use USB serial here. Open the simulator from its own web address", "यहाँ इस पेज को USB सीरियल इस्तेमाल करने की अनुमति नहीं है। सिम्युलेटर उसके अपने वेब पते से खोलिए", "Yahan is page ko USB serial use karne ki permission nahi hai. Simulator uske apne web address se kholiye"],
    ["Could not open the remote. Close DJI Assistant or other apps using it, then try again", "रिमोट नहीं खुल सका। DJI Assistant या उसे इस्तेमाल कर रहे दूसरे ऐप बंद कीजिए, फिर दोबारा कोशिश कीजिए", "Remote nahi khul saka. DJI Assistant ya use chala rahe doosre apps band kijiye, phir dobara try kijiye"],
    ["DJI remote connected. Move the sticks", "DJI रिमोट जुड़ गया। स्टिक हिलाइए", "DJI remote jud gaya. Sticks hilaaiye"],
    ["No stick data. Choose \"DJI USB VCOM For Protocol\" (the other DJI port), and keep the drone switched off", "स्टिक का डेटा नहीं आ रहा। \"DJI USB VCOM For Protocol\" (दूसरा DJI पोर्ट) चुनिए, और ड्रोन बंद रखिए", "Stick ka data nahi aa raha. \"DJI USB VCOM For Protocol\" (doosra DJI port) chuniye, aur drone band rakhiye"],
    ["Already flying", "पहले से उड़ रहा है", "Pehle se ud raha hai"],
    ["Take off first", "पहले उड़ान भरिए", "Pehle take off kijiye"],
    ["Auto flight paused. Hovering", "अपने-आप उड़ान रुकी। एक जगह ठहरा है", "Auto flight ruki. Hover kar raha hai"],
    ["Controller disconnected", "कंट्रोलर हट गया", "Controller disconnect ho gaya"],
    ["Gamepad connected", "गेमपैड जुड़ गया", "Gamepad connect ho gaya"],
    ["RC transmitter connected", "RC ट्रांसमीटर जुड़ गया", "RC transmitter connect ho gaya"],
    ["Signal back", "सिग्नल वापस आ गया", "Signal wapas aa gaya"],
    ["Critical battery: landing now", "बैटरी बहुत कम: अभी उतर रहा है", "Battery bahut kam: abhi land ho raha hai"],
    ["Low battery: returning home in 10 s. Press Pause to cancel", "बैटरी कम: 10 सेकंड में घर लौटेगा। रद्द करने के लिए \"रोकें\" दबाइए", "Battery kam: 10 second mein ghar lautega. Cancel karne ke liye Pause dabaaiye"],
    ["All faults recorded. Fly home and land on H", "सारी ख़राबियाँ दर्ज हो गईं। घर लौटिए और H पर उतरिए", "Saare faults record ho gaye. Ghar lautiye aur H par utariye"],
    ["Trekker found! Location sent. Now fly home and land", "ट्रेकर मिल गया! जगह भेज दी गई। अब घर लौटकर उतरिए", "Trekker mil gaya! Location bhej di gayi. Ab ghar laut kar land kijiye"],
    ["Go!", "चलिए!", "Go!"],
    ["In the search area. Look for an orange tent and smoke", "खोज-क्षेत्र में पहुँच गए। नारंगी तंबू और धुआँ ढूँढिए", "Search area mein aa gaye. Orange tent aur dhuaan dhoondhiye"],
    ["Nothing to replay yet. Fly first", "अभी रीप्ले के लिए कुछ नहीं है। पहले उड़ाइए", "Abhi replay ke liye kuch nahi hai. Pehle udaaiye"],
    ["No video link: photo saved on the drone only", "वीडियो लिंक नहीं: फ़ोटो सिर्फ़ ड्रोन में सेव हुई", "Video link nahi: photo sirf drone mein save hui"],
    ["Video recording is not supported in this browser", "इस ब्राउज़र में वीडियो रिकॉर्डिंग नहीं होती", "Is browser mein video recording nahi hoti"],
    ["Could not start recording here", "यहाँ रिकॉर्डिंग शुरू नहीं हो सकी", "Yahan recording shuru nahi ho saki"],
    ["Saved", "सेव हो गया", "Save ho gaya"],
    ["Mixed reality: you watch the drone in your room", "मिक्स्ड रियलिटी: आप ड्रोन को अपने कमरे में देखते हैं", "Mixed reality: aap drone ko apne room mein dekhte ho"],
    ["Motors can only be stopped on the ground", "मोटर सिर्फ़ ज़मीन पर ही बंद हो सकती हैं", "Motors sirf zameen par hi band ho sakti hain"],
    ["Full screen is not available here", "यहाँ पूरी स्क्रीन नहीं हो सकती", "Yahan full screen nahi ho sakti"],
    ["Default mapping", "शुरुआती मैपिंग", "Default mapping"],
    ["No movement found. Try again", "कोई हलचल नहीं मिली। फिर कोशिश कीजिए", "Koi movement nahi mili. Phir try kijiye"],
    ["You moved away from your spot: the room is showing. Step back.", "आप अपनी जगह से हट गए: कमरा दिख रहा है। वापस आइए।", "Aap apni jagah se hat gaye: room dikh raha hai. Wapas aaiye."],
    ["Tap ARM, then push the left stick up", "\"चालू\" दबाइए, फिर बायाँ स्टिक ऊपर कीजिए", "ARM dabaaiye, phir left stick upar kijiye"],
    ["Flip the arm switch with throttle down", "थ्रॉटल नीचे रखकर आर्म स्विच पलटिए", "Throttle neeche rakhkar arm switch flip kijiye"],
    ["Enter to arm. W/S move the throttle and it stays there, like a real radio", "मोटर चालू करने के लिए Enter। W/S से थ्रॉटल बदलता है और वहीं रहता है, असली रेडियो की तरह", "Arm ke liye Enter. W/S se throttle badalta hai aur wahin rehta hai, asli radio ki tarah"],
    ["Press Enter to arm, then W for throttle", "मोटर चालू करने के लिए Enter दबाइए, फिर थ्रॉटल के लिए W", "Arm ke liye Enter dabaaiye, phir throttle ke liye W"],
    ["Press T for auto take-off, or Enter then W", "अपने-आप उड़ान के लिए T दबाइए, या Enter फिर W", "Auto take-off ke liye T dabaaiye, ya Enter phir W"],
    ["RC LINK LOST: failsafe!", "RC लिंक टूटा: फ़ेलसेफ़!", "RC LINK LOST: failsafe!"],
    ["Remote controller signal lost", "रिमोट कंट्रोलर का सिग्नल टूट गया", "Remote controller ka signal toot gaya"],
    ["Splash! The drone fell in the water. Press R", "छपाक! ड्रोन पानी में गिर गया। R दबाइए", "Splash! Drone paani mein gir gaya. R dabaaiye"],
    ["Hit a wire! Props tangled. Press R", "तार से टकरा गया! प्रोपेलर उलझ गए। R दबाइए", "Wire se takra gaya! Props ulajh gaye. R dabaaiye"],
    ["CRASH! Press R to reset", "क्रैश! रीसेट के लिए R दबाइए", "CRASH! Reset ke liye R dabaaiye"],
    ["DJI remote disconnected", "DJI रिमोट हट गया", "DJI remote disconnect ho gaya"],
    ["DJI remote released", "DJI रिमोट छोड़ दिया गया", "DJI remote release ho gaya"],
    ["Mixed reality could not start here", "यहाँ मिक्स्ड रियलिटी शुरू नहीं हो सकी", "Yahan mixed reality shuru nahi ho saki"],
    ["VR could not start here. Open it in the Meta Quest Browser", "यहाँ VR शुरू नहीं हो सका। इसे Meta Quest Browser में खोलिए", "Yahan VR shuru nahi ho saka. Ise Meta Quest Browser mein kholiye"],
    ["Your room: the drone is on the floor in front of you", "आपका कमरा: ड्रोन आपके सामने फ़र्श पर है", "Aapka room: drone aapke saamne floor par hai"],
    ["Pilot on the ground. A = arm, left stick up = take off", "ज़मीन पर पायलट। A = मोटर चालू, बायाँ स्टिक ऊपर = उड़ान", "Zameen par pilot. A = arm, left stick upar = take off"],
    ["Water crash: reset with R", "पानी में क्रैश: R से रीसेट कीजिए", "Paani mein crash: R se reset kijiye"],
    ["Signal lost. Returning home", "सिग्नल टूट गया। घर लौट रहा है", "Signal toot gaya. Ghar laut raha hai"],
    ["Low battery: returning home", "बैटरी कम: घर लौट रहा है", "Battery kam: ghar laut raha hai"],
    ["S · Sport mode", "S · Sport मोड", "S · Sport mode"],
    ["Cine mode", "Cine मोड", "Cine mode"],
    ["Normal mode", "Normal मोड", "Normal mode"],
    ["Sport mode", "Sport मोड", "Sport mode"],
    ["Max altitude 120 m reached", "अधिकतम ऊँचाई 120 मीटर पहुँच गई", "Max height 120 m pahunch gayi"],
    ["Strong wind. Fly with caution", "तेज़ हवा। सावधानी से उड़ाइए", "Tez hawa. Dhyan se udaaiye"],
    ["Weak signal. Fly closer", "सिग्नल कमज़ोर है। पास उड़ाइए", "Signal kamzor hai. Paas udaaiye"],
    ["Signal lost", "सिग्नल टूट गया", "Signal toot gaya"],
    ["Video signal lost", "वीडियो सिग्नल टूट गया", "Video signal toot gaya"],
    ["Motors stopped", "मोटर बंद हो गईं", "Motors band ho gayi"],
    ["Returning to home", "घर लौट रहा है", "Ghar laut raha hai"],
    ["Ready to go (GPS)", "उड़ने को तैयार (GPS)", "Udne ko ready (GPS)"],
    ["ATTI mode: drone drifts with wind", "ATTI मोड: ड्रोन हवा के साथ बहता है", "ATTI mode: drone hawa ke saath behta hai"],
    ["Upside down? X = turtle mode to flip over", "उलटा पड़ा है? पलटने के लिए X = टर्टल मोड", "Ulta pada hai? Palatne ke liye X = turtle mode"],
    ["V = watch the replay", "V = रीप्ले देखिए", "V = replay dekhiye"],
    ["Flip your arm switch (throttle low)", "आर्म स्विच पलटिए (थ्रॉटल नीचे)", "Arm switch flip kijiye (throttle neeche)"],
    ["Return before the battery runs low. Smart RTH will warn you.", "बैटरी कम होने से पहले लौट आइए। Smart RTH आपको चेतावनी देगा।", "Battery kam hone se pehle laut aaiye. Smart RTH aapko warning dega."],
    ["Fly slow, tilt the camera down ([ and ]), zoom with Z. Look for an orange tent and smoke.", "धीरे उड़ाइए, कैमरा नीचे झुकाइए ([ और ]), Z से ज़ूम कीजिए। नारंगी तंबू और धुआँ ढूँढिए।", "Dheere udaaiye, camera neeche jhukaaiye ([ aur ]), Z se zoom kijiye. Orange tent aur dhuaan dhoondhiye."],
    ["Rescue complete. Press R for a new search.", "बचाव पूरा हुआ। नई खोज के लिए R दबाइए।", "Rescue complete. Nayi search ke liye R dabaaiye."],
    ["Inspection report complete. Press R to fly it again.", "निरीक्षण रिपोर्ट पूरी हुई। फिर से उड़ाने के लिए R दबाइए।", "Inspection report complete. Phir se udaane ke liye R dabaaiye."],
    ["All six tasks done. Press R to try again, or pick another mission from the menu.", "छहों काम पूरे हुए। फिर से करने के लिए R दबाइए, या मेन्यू से कोई और मिशन चुनिए।", "Chhahon tasks ho gaye. Phir se karne ke liye R dabaaiye, ya menu se koi aur mission chuniye."],
    ["Use yaw (A / D) while holding height.", "ऊँचाई बनाए रखते हुए यॉ (A / D) से घुमाइए।", "Height banaaye rakhte hue yaw (A / D) se ghumaaiye."],
    ["Pad B is north-west of home. Land softly.", "पैड B घर से उत्तर-पश्चिम में है। धीरे से उतरिए।", "Pad B ghar se north-west mein hai. Dheere se utariye."],
    ["Take off again and land on the H pad.", "फिर से उड़ान भरिए और H पैड पर उतरिए।", "Phir se take off kijiye aur H pad par utariye."],
    ["Race: best lap", "रेस: सबसे अच्छी लैप", "Race: best lap"],
    ["Search area", "खोज-क्षेत्र", "Search area"],
    ["DJI remote", "DJI रिमोट", "DJI remote"],
    ["Show other pilots (multiplayer)", "दूसरे पायलट दिखाएँ (मल्टीप्लेयर)", "Doosre pilots dikhaayein (multiplayer)"],
    ["Drone camera", "ड्रोन कैमरा", "Drone camera"],
    ["Pilot on ground", "ज़मीन पर पायलट", "Zameen par pilot"],
    ["Gimbal camera", "गिम्बल कैमरा", "Gimbal camera"],
    ["FPV camera", "FPV कैमरा", "FPV camera"],
    ["PS5 controller", "PS5 कंट्रोलर", "PS5 controller"],
    ["Xbox controller", "Xbox कंट्रोलर", "Xbox controller"],
    ["PlayStation controller", "PlayStation कंट्रोलर", "PlayStation controller"],
    ["Switch Pro controller", "Switch Pro कंट्रोलर", "Switch Pro controller"],
    ["Quest controllers", "Quest कंट्रोलर", "Quest controllers"],
    ["DJI-style remote", "DJI जैसा रिमोट", "DJI jaisa remote"],
    ["RC radio", "RC रेडियो", "RC radio"],
    ["FPV radio", "FPV रेडियो", "FPV radio"],
    ["Gamepad", "गेमपैड", "Gamepad"],
    ["THR · ROLL", "थ्रॉ · रोल", "THR · ROLL"],
    ["THR · YAW", "थ्रॉ · यॉ", "THR · YAW"],
    ["NO SIGNAL", "सिग्नल नहीं", "NO SIGNAL"],
    ["NO VIDEO", "वीडियो नहीं", "NO VIDEO"],
    ["NO LINK", "लिंक नहीं", "NO LINK"],
    ["LAND NOW", "अभी उतरिए", "LAND NOW"],
    ["LOW BATTERY", "बैटरी कम", "LOW BATTERY"],
    ["RETURN TO HOME", "घर लौट रहा है", "RETURN TO HOME"],
    ["AUTO LANDING", "अपने-आप उतर रहा है", "AUTO LANDING"],
    ["AUTO TAKE-OFF", "अपने-आप उड़ान", "AUTO TAKE-OFF"],
    ["CRASH  ·  R TO RESET", "क्रैश  ·  रीसेट के लिए R", "CRASH  ·  R TO RESET"],
    ["SPLASH  ·  R TO RESET", "पानी में गिरा  ·  रीसेट के लिए R", "SPLASH  ·  R TO RESET"],
    ["WIRE STRIKE  ·  R TO RESET", "तार से टक्कर  ·  रीसेट के लिए R", "WIRE STRIKE  ·  R TO RESET"],
    ["PAUSED  ·  P", "रुका हुआ  ·  P", "PAUSED  ·  P"],
    ["FAILSAFE: RC link lost, motors stopped", "फ़ेलसेफ़: RC लिंक टूटा, मोटर बंद", "FAILSAFE: RC link lost, motors stopped"],
    ["Press A to arm", "मोटर चालू करने के लिए A दबाइए", "Arm ke liye A dabaaiye"],
    ["In flight (ATTI)", "उड़ान में (ATTI)", "Flight mein (ATTI)"],
  ];
  // whole paragraphs that have bold words in them
  const BLOCKS = [
    ["Works in Chrome or Edge on a Windows or Mac computer, opened from the simulator's own address (ashutoshduet.github.io/duet-lms-media/drone). Switch the remote on with the drone off, connect its bottom USB-C port, press <b>Connect DJI remote</b> and pick <b>DJI USB VCOM For Protocol</b>. Sticks and the gimbal dial work; start or stop the motors with both sticks down and in, like on the real remote. On Windows, if no DJI port appears, install DJI Assistant 2 once. Screen remotes (DJI RC Pro, Smart Controller) do not send stick data over USB.",
     "यह Windows या Mac कंप्यूटर पर Chrome या Edge में चलता है, जब सिम्युलेटर उसके अपने पते (ashutoshduet.github.io/duet-lms-media/drone) से खुला हो। ड्रोन बंद रखकर रिमोट चालू कीजिए, उसका नीचे वाला USB-C पोर्ट जोड़िए, <b>DJI रिमोट जोड़िए</b> दबाइए और <b>DJI USB VCOM For Protocol</b> चुनिए। स्टिक और गिम्बल डायल काम करते हैं; मोटर चालू या बंद करने के लिए दोनों स्टिक नीचे और अंदर कीजिए, असली रिमोट की तरह। Windows पर कोई DJI पोर्ट न दिखे, तो एक बार DJI Assistant 2 इंस्टॉल कर लीजिए। स्क्रीन वाले रिमोट (DJI RC Pro, Smart Controller) USB से स्टिक का डेटा नहीं भेजते।",
     "Yeh Windows ya Mac computer par Chrome ya Edge mein chalta hai, jab simulator uske apne address (ashutoshduet.github.io/duet-lms-media/drone) se khula ho. Drone band rakhkar remote on kijiye, uska neeche wala USB-C port jodiye, <b>DJI remote connect kijiye</b> dabaaiye aur <b>DJI USB VCOM For Protocol</b> chuniye. Sticks aur gimbal dial kaam karte hain; motors start ya stop karne ke liye dono sticks neeche aur andar kijiye, asli remote ki tarah. Windows par koi DJI port na dikhe, to ek baar DJI Assistant 2 install kar lijiye. Screen wale remotes (DJI RC Pro, Smart Controller) USB se stick data nahi bhejte."],
    ["Connect a Radiomaster, FrSky, Jumper or similar radio by USB and choose <b>USB Joystick (HID)</b> on the radio. Open Settings → Radio to map each stick, the arm switch (SA), the flight-mode switch (SB), the beeper (SC) and turtle mode (SD).",
     "Radiomaster, FrSky, Jumper या ऐसा कोई रेडियो USB से जोड़िए और रेडियो पर <b>USB Joystick (HID)</b> चुनिए। फिर सेटिंग्स → रेडियो खोलकर हर स्टिक, आर्म स्विच (SA), फ़्लाइट-मोड स्विच (SB), बीपर (SC) और टर्टल मोड (SD) सेट कीजिए।",
     "Radiomaster, FrSky, Jumper ya aisa koi radio USB se jodiye aur radio par <b>USB Joystick (HID)</b> chuniye. Phir Settings → Radio kholkar har stick, arm switch (SA), flight-mode switch (SB), beeper (SC) aur turtle mode (SD) set kijiye."],
    ["The DUET Drone Simulator app opens straight into the headset. In the Quest Browser press <b>Fly in VR</b> or <b>Fly in AR</b>. <b>VR</b>: you stand on the ground behind the pad like a real pilot and look all around (360°); the drone camera and chase views are in the menu. With the sticks in the middle the drone holds its height. <b>AR (mixed reality)</b>: the drone takes off from your floor and flies in your own room; the Tiny Whoop is the best size indoors. The <b>grip button</b> opens the headset menu: VR or AR, map, aircraft, view, flight mode, reset and <b>Exit</b>. Point at a button and pull the trigger.",
     "DUET Drone Simulator ऐप सीधे हेडसेट में खुलता है। Quest Browser में <b>VR में उड़ाइए</b> या <b>AR में उड़ाइए</b> दबाइए। <b>VR</b>: आप असली पायलट की तरह पैड के पीछे ज़मीन पर खड़े होते हैं और चारों ओर देख सकते हैं (360°); ड्रोन कैमरा और पीछे से वाले व्यू मेन्यू में हैं। स्टिक बीच में हों, तो ड्रोन अपनी ऊँचाई बनाए रखता है। <b>AR (मिक्स्ड रियलिटी)</b>: ड्रोन आपके फ़र्श से उड़ान भरता है और आपके अपने कमरे में उड़ता है; कमरे के अंदर Tiny Whoop सबसे सही आकार है। <b>ग्रिप बटन</b> हेडसेट का मेन्यू खोलता है: VR या AR, नक्शा, ड्रोन, व्यू, फ़्लाइट मोड, रीसेट और <b>Exit</b>। हेडसेट का मेन्यू अंग्रेज़ी में है। किसी बटन की ओर इशारा करके ट्रिगर दबाइए।",
     "DUET Drone Simulator app seedha headset mein khulta hai. Quest Browser mein <b>VR mein udaaiye</b> ya <b>AR mein udaaiye</b> dabaaiye. <b>VR</b>: aap asli pilot ki tarah pad ke peeche zameen par khade hote ho aur chaaron taraf dekh sakte ho (360°); drone camera aur chase views menu mein hain. Sticks beech mein hon, to drone apni height banaaye rakhta hai. <b>AR (mixed reality)</b>: drone aapke floor se take off karta hai aur aapke apne room mein udta hai; room ke andar Tiny Whoop sabse sahi size hai. <b>Grip button</b> headset ka menu kholta hai: VR ya AR, map, drone, view, flight mode, reset aur <b>Exit</b>. Headset ka menu English mein hai. Kisi button ki taraf point karke trigger dabaaiye."],
    ["Switch the remote on (drone off), connect its bottom USB-C port to the computer, then press Connect and pick <b>DJI USB VCOM For Protocol</b>. On Windows, if nothing appears, install DJI Assistant 2 once (it adds the driver) and close it before connecting. Start or stop motors like on the real remote: both sticks down and in (or out).",
     "रिमोट चालू कीजिए (ड्रोन बंद रखिए), उसका नीचे वाला USB-C पोर्ट कंप्यूटर से जोड़िए, फिर \"DJI रिमोट जोड़िए\" दबाकर <b>DJI USB VCOM For Protocol</b> चुनिए। Windows पर कुछ न दिखे, तो एक बार DJI Assistant 2 इंस्टॉल कीजिए (वह ड्राइवर जोड़ देता है) और जोड़ने से पहले उसे बंद कर दीजिए। मोटर असली रिमोट की तरह चालू या बंद कीजिए: दोनों स्टिक नीचे और अंदर (या बाहर)।",
     "Remote on kijiye (drone band rakhiye), uska neeche wala USB-C port computer se jodiye, phir \"DJI remote connect kijiye\" dabaakar <b>DJI USB VCOM For Protocol</b> chuniye. Windows par kuch na dikhe, to ek baar DJI Assistant 2 install kijiye (woh driver jod deta hai) aur connect karne se pehle use band kar dijiye. Motors asli remote ki tarah start ya stop kijiye: dono sticks neeche aur andar (ya bahar)."],
  ];
  // words on the flight screen (OSD) that change language
  const CANVAS = ["PHOTO", "DISARMED", "ARMED", "In flight (GPS)", "In flight (ATTI)", "GIMBAL CAMERA", "FPV CAMERA", "PAUSED · P", "PAUSED  ·  P", "Enter = start motors · T = auto take-off", "Throttle down, then tap ARM", "BEEPER", "Press Enter to arm (throttle low)", "Press A to arm", "Tap TAKE OFF", "Taking off", "Landing", "Returning to home", "Ready to go (GPS)", "Signal lost", "Signal lost. Returning home", "Low battery: returning home", "ATTI mode: drone drifts with wind", "Upside down? X = turtle mode to flip over", "V = watch the replay", "Max altitude 120 m reached", "Strong wind. Fly with caution", "Weak signal. Fly closer", "Video signal lost", "Flip your arm switch (throttle low)", "NO SIGNAL", "NO VIDEO", "NO LINK", "LAND NOW", "LOW BATTERY", "RETURN TO HOME", "AUTO LANDING", "AUTO TAKE-OFF", "CRASH  ·  R TO RESET", "SPLASH  ·  R TO RESET", "WIRE STRIKE  ·  R TO RESET", "FAILSAFE: RC link lost, motors stopped", "Search area"];

  /* ---------- the engine ---------- */
  const LANGS = ['en', 'hi', 'hg'], NAMES = { en: 'English', hi: 'हिन्दी', hg: 'Hinglish' }, KEY = 'dsim.lang';
  let lang = 'en';
  try { const v = localStorage.getItem(KEY); if (LANGS.includes(v)) lang = v; } catch (e) { }
  const T = new Map(); for (const [en, hi, hg] of WORDS) T.set(en, [hi, hg]);
  const HB = new Map(); for (const [en, hi, hg] of BLOCKS) HB.set(norm(en), [hi, hg]);
  const CV = new Set(CANVAS);
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  const pick = (v) => v ? v[lang === 'hi' ? 0 : 1] : null;
  const look = (s) => pick(T.get(s));
  const isHi = () => lang === 'hi';
  // texts with numbers in them: [pattern, (match) => text in the current language, or null to leave it]
  const sub = (s) => look(s) ?? s;
  const PAT = [
    [/^Gallery (\d+)$/, m => (isHi() ? 'गैलरी ' : 'Gallery ') + m[1]],
    [/^Photo (\d+)$/, m => (isHi() ? 'फ़ोटो ' : 'Photo ') + m[1]],
    [/^Axis (\d+)$/, m => (isHi() ? 'अक्ष ' : 'Axis ') + m[1]],
    [/^Zoom (\d+)×( \(digital zoom\)| \(tele camera\))?$/, m => isHi() ? `ज़ूम ${m[1]}×` + (m[2] ? (m[2].includes('tele') ? ' (टेली कैमरा)' : ' (डिजिटल ज़ूम)') : '') : null],
    [/^Camera uptilt (-?\d+)°$/, m => isHi() ? `कैमरा का ऊपर झुकाव ${m[1]}°` : null],
    [/^Returning home · RTH altitude (\d+) m$/, m => isHi() ? `घर लौट रहा है · RTH ऊँचाई ${m[1]} मीटर` : `Ghar laut raha hai · RTH height ${m[1]} m`],
    [/^(.+) done$/, m => T.has(m[1]) ? sub(m[1]) + (isHi() ? ': हो गया' : ': ho gaya') : null],
    [/^(Inspection|Rescue|Lesson) complete in ([\d:.]+)( · new best)?$/, m => (isHi() ? { Inspection: 'निरीक्षण पूरा', Rescue: 'बचाव पूरा', Lesson: 'पाठ पूरा' }[m[1]] : { Inspection: 'Inspection complete', Rescue: 'Rescue complete', Lesson: 'Lesson complete' }[m[1]]) + ': ' + m[2] + (m[3] ? (isHi() ? ' · नया रिकॉर्ड' : ' · naya record') : '')],
    [/^New best lap ([\d:.]+)$/, m => (isHi() ? 'नई सबसे अच्छी लैप: ' : 'Naya best lap: ') + m[1]],
    [/^Lap ([\d:.]+)$/, m => (isHi() ? 'लैप ' : 'Lap ') + m[1]],
    [/^Fault (\d+)\/(\d+) recorded$/, m => isHi() ? `ख़राबी ${m[1]}/${m[2]} दर्ज हुई` : `Fault ${m[1]}/${m[2]} record hua`],
    [/^(.+) → axis (\d+)( \(inverted\))?$/, m => sub(m[1]) + (isHi() ? ` → अक्ष ${m[2]}` + (m[3] ? ' (उलटा)' : '') : ` → axis ${m[2]}` + (m[3] ? ' (inverted)' : ''))],
    [/^Building (.+)…$/, m => sub(m[1]) + (isHi() ? ' तैयार हो रहा है…' : ' ban raha hai…')],
  ];
  // on the drawn screen (OSD) only the words in CANVAS change, plus these labels of the mission markers
  const PATC = [
    [/^(Panel|Transformer|Insulator|Search area)( · | )(\d[\d.]* k?m)$/, m => isHi() ? { Panel: 'पैनल', Transformer: 'ट्रांसफ़ॉर्मर', Insulator: 'इंसुलेटर', 'Search area': 'खोज-क्षेत्र' }[m[1]] + m[2] + m[3].replace(/ km$/, ' किमी').replace(/ m$/, ' मी') : null],
    [/^Low battery RTH in (\d+) s$/, m => isHi() ? `बैटरी कम: ${m[1]} सेकंड में घर वापसी` : `Battery kam: ${m[1]} s mein RTH`],
    [/^(\d+) other pilots? here$/, m => isHi() ? `यहाँ ${m[1]} और पायलट` : `Yahan ${m[1]} aur pilots`],
  ];
  let cache = new Map(), cacheC = new Map();
  function core(s, canvas) {
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), c = m[2]; if (!c) return s;
    let r = null;
    if (canvas) {
      if (CV.has(c)) r = look(c);
      if (r == null) for (const [re, f] of PATC) { const x = re.exec(c); if (x) { r = f(x); break; } }
    } else {
      r = look(c);
      if (r == null) for (const [re, f] of PAT) { const x = re.exec(c); if (x) { r = f(x); break; } }
      if (r == null) { const lp = /^([.,:;·!?]\s*)([\s\S]+)$/.exec(c); if (lp) { const x = look(lp[2]); if (x != null) r = lp[1] + x; } }
      if (r == null && c.includes(' · ')) { const parts = c.split(' · '), tp = parts.map(look); if (tp.some(x => x != null)) r = parts.map((p, i) => tp[i] ?? p).join(' · '); }
    }
    return r == null ? s : m[1] + r + m[3];
  }
  // the text in the current language (English comes back unchanged)
  function tr(s, canvas) {
    if (lang === 'en' || typeof s !== 'string' || !s) return s;
    const C = canvas ? cacheC : cache; let r = C.get(s); if (r !== undefined) return r;
    r = core(s, canvas); if (C.size > 4000) C.clear(); C.set(s, r); return r;
  }

  /* ---------- page text: every text, button tip and picture name, as the simulator writes it ---------- */
  const ORIG = new WeakMap(), WROTE = new WeakMap(); // text node -> its English, and what this file last put there
  const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'KBD']);
  function skip(el) { return !el || SKIP.has(el.nodeName) || (el.closest && el.closest('[data-noi18n],[data-i18nb]')); }
  function doText(n) {
    const p = n.parentNode; if (!p || skip(p)) return;
    const cur = n.nodeValue; if (!WROTE.has(n) && !/[A-Za-z]/.test(cur)) return; let en;
    if (WROTE.has(n) && WROTE.get(n) === cur) en = ORIG.get(n); else { en = cur; ORIG.set(n, en); }
    const out = tr(en); if (out !== cur) n.nodeValue = out; WROTE.set(n, out);
  }
  const AORIG = new WeakMap();
  function doAttr(el, a) {
    if (skip(el)) return; const cur = el.getAttribute(a); if (cur == null) return;
    let o = AORIG.get(el); if (!o) { o = {}; AORIG.set(el, o); }
    let en; if (o[a] && o[a][1] === cur) en = o[a][0]; else en = cur;
    const out = tr(en); o[a] = [en, out]; if (out !== cur) el.setAttribute(a, out);
  }
  // paragraphs with bold words in them are swapped as a whole, so the words stay in a natural order
  const BORIG = new WeakMap(), BWROTE = new WeakMap();
  function doBlock(el) {
    if (el.innerHTML !== BWROTE.get(el)) { BORIG.set(el, el.innerHTML); } // first look, or the simulator rewrote it
    const en = BORIG.get(el), v = HB.get(norm(en));
    if (!v) { el.removeAttribute('data-i18nb'); BWROTE.delete(el); return false; }
    el.setAttribute('data-i18nb', '');
    const out = lang === 'en' ? en : pick(v); if (el.innerHTML !== out) el.innerHTML = out;
    BWROTE.set(el, el.innerHTML); return true;
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIP.has(root.nodeName) || (root.closest && root.closest('[data-noi18n]'))) return;
    const blocks = root.querySelectorAll ? root.querySelectorAll('p,li,[data-i18nb]') : [];
    if (root.matches && root.matches('p,li') && root.querySelector('b,strong,em,a')) doBlock(root);
    for (const b of blocks) if (b.querySelector('b,strong,em,a') || b.hasAttribute('data-i18nb')) doBlock(b);
    for (const a of ATTRS) { if (root.hasAttribute && root.hasAttribute(a)) doAttr(root, a); for (const e of root.querySelectorAll('[' + a + ']')) doAttr(e, a); }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) doText(n);
  }
  let mo = null;
  function watch() {
    if (mo) return;
    mo = new MutationObserver((recs) => {
      for (const r of recs) {
        if (r.type === 'characterData') doText(r.target);
        else if (r.type === 'attributes') doAttr(r.target, r.attributeName);
        else {
          const b = r.target.closest && r.target.closest('[data-i18nb]');
          if (b) { if (!doBlock(b)) scan(b); continue; }
          for (const n of r.addedNodes) scan(n);
        }
      }
    });
    mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  /* ---------- the drawn screen: the simulator's own on-screen display ---------- */
  const CP = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (CP) for (const k of ['fillText', 'strokeText', 'measureText']) {
    const f = CP[k]; CP[k] = function (s, ...a) { return f.call(this, lang === 'en' ? s : tr(s, true), ...a); };
  }

  /* ---------- the language buttons, and switching ---------- */
  const subs = [];
  function htmlLang() { document.documentElement.lang = lang === 'hi' ? 'hi' : lang === 'hg' ? 'hi-Latn' : 'en'; }
  function seg() {
    const el = document.getElementById('langSeg'); if (!el) return;
    el.innerHTML = LANGS.map(l => `<button type="button" data-l="${l}" lang="${l === 'hi' ? 'hi' : 'en'}" aria-pressed="${l === lang}">${NAMES[l]}</button>`).join('');
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => set(b.dataset.l)));
  }
  function set(l) {
    if (!LANGS.includes(l) || l === lang) return;
    lang = l; cache = new Map(); cacheC = new Map();
    try { localStorage.setItem(KEY, l); } catch (e) { }
    htmlLang(); seg();
    if (document.body) { for (const b of document.querySelectorAll('[data-i18nb]')) doBlock(b); scan(document.documentElement); }
    for (const f of subs) { try { f(l); } catch (e) { } }
  }
  htmlLang(); watch();
  const start = () => { seg(); scan(document.documentElement); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.DuetI18n = { LANGS, NAMES, get lang() { return lang; }, set, tr: (s) => tr(s), onChange: (f) => subs.push(f) };
})();
