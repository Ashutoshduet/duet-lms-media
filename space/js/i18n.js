// Solar System 360: the app's screens in English, Hindi and Hinglish, the same way as the Drone Simulator's
// js/i18n.js. The page still writes its English; this file puts the chosen language in place of the menus, buttons,
// headings, labels, short hints and the names of the worlds as they appear. The long texts (the short answers, facts,
// mission notes, photo titles and captions, credits) stay in English in this version; the narration has its own
// Hindi and Hinglish. Language: the chooser in the top bar (kept on the device; the narration follows it).
(function () {
  // [English, हिन्दी, Hinglish]
  const WORDS = [
    ["Solar System", "सौरमंडल", "Solar System"],
    ["3D Orrery", "3D सौरमंडल मॉडल", "3D Orrery"],
    ["Planets", "ग्रह", "Planets"],
    ["Moons", "चंद्रमा (उपग्रह)", "Moons"],
    ["Stars", "तारे", "Stars"],
    ["Spacecraft", "अंतरिक्ष यान", "Spacecraft"],
    ["Landings", "लैंडिंग", "Landings"],
    ["Compare", "तुलना", "Compare"],
    ["Gallery", "गैलरी", "Gallery"],
    ["Missions", "मिशन", "Missions"],
    ["Tools", "टूल", "Tools"],
    ["Sun", "सूर्य", "Sun"],
    ["Mercury", "बुध", "Mercury"],
    ["Venus", "शुक्र", "Venus"],
    ["Earth", "पृथ्वी", "Earth"],
    ["Moon", "चंद्रमा", "Moon"],
    ["Mars", "मंगल", "Mars"],
    ["Jupiter", "बृहस्पति", "Jupiter"],
    ["Saturn", "शनि", "Saturn"],
    ["Uranus", "अरुण (यूरेनस)", "Uranus"],
    ["Neptune", "वरुण (नेप्च्यून)", "Neptune"],
    ["Pluto", "प्लूटो", "Pluto"],
    ["The Sun", "सूर्य", "The Sun"],
    ["The Moon", "चंद्रमा", "The Moon"],
    ["Live orrery · today's planet positions", "चलता सौरमंडल · आज ग्रह कहाँ हैं", "Live orrery · aaj planets kahan hain"],
    ["The Solar", "सौर", "The Solar"],
    ["System", "मंडल", "System"],
    ["Simulated date", "मॉडल की तारीख़", "Model ki date"],
    ["Pause", "रोकिए", "Pause"],
    ["Play", "चलाइए", "Play"],
    ["Orbits", "कक्षाएँ", "Orbits"],
    ["Labels", "नाम", "Labels"],
    ["Today", "आज", "Aaj"],
    ["Drag: rotate 360° · Scroll / pinch: zoom · Sizes exaggerated, distances compressed", "खींचिए: 360° घुमाइए · स्क्रॉल / दो उँगलियाँ: ज़ूम · आकार बढ़ाकर और दूरियाँ घटाकर दिखाई गई हैं", "Drag: 360° ghumaaiye · Scroll / pinch: zoom · sizes bade aur doori kam karke dikhaayi gayi hai"],
    ["Short answer", "छोटा जवाब", "Short answer"],
    ["Key specs", "मुख्य बातें", "Key specs"],
    ["Age", "आयु", "Umar"],
    ["Star", "तारा", "Star"],
    ["Dwarf planets", "बौने ग्रह", "Dwarf planets"],
    ["Known planetary moons", "ग्रहों के ज्ञात उपग्रह", "Planets ke known moons"],
    ["Sun's share of mass", "कुल द्रव्यमान में सूर्य का हिस्सा", "Mass mein Sun ka hissa"],
    ["Across Neptune's orbit", "वरुण की कक्षा के आर-पार", "Neptune ki orbit ke aar-paar"],
    ["Location", "स्थान", "Location"],
    ["One lap of the galaxy", "आकाशगंगा का एक चक्कर", "Galaxy ka ek chakkar"],
    ["Worlds", "दुनियाएँ", "Worlds"],
    ["Diameter", "व्यास", "Diameter"],
    ["Surface", "सतह", "Surface"],
    ["Mass", "द्रव्यमान", "Mass"],
    ["Rocky planet", "चट्टानी ग्रह", "Rocky planet"],
    ["From Sun", "सूर्य से दूरी", "Sun se doori"],
    ["From Earth", "पृथ्वी से दूरी", "Earth se doori"],
    ["Earth's natural satellite", "पृथ्वी का प्राकृतिक उपग्रह", "Earth ka natural satellite"],
    ["Gas giant", "गैसीय दानव ग्रह", "Gas giant"],
    ["Ice giant", "बर्फ़ीला दानव ग्रह", "Ice giant"],
    ["Dwarf planet", "बौना ग्रह", "Dwarf planet"],
    ["Asteroids", "क्षुद्रग्रह", "Asteroids"],
    ["& comets", "और धूमकेतु", "aur comets"],
    ["Small bodies", "छोटे पिंड", "Small bodies"],
    ["Photos", "फ़ोटो", "Photos"],
    ["Belt", "पट्टी", "Belt"],
    ["Largest", "सबसे बड़ा", "Sabse bada"],
    ["Size to scale", "सही अनुपात में आकार", "Scale par size"],
    ["Scroll sideways to see all worlds. Distances between them are not to scale.", "सारी दुनियाएँ देखने के लिए बगल में स्क्रॉल कीजिए। इनके बीच की दूरियाँ अनुपात में नहीं हैं।", "Saari worlds dekhne ke liye side mein scroll kijiye. Inke beech ki doori scale par nahi hai."],
    ["From the archive", "संग्रह से", "Archive se"],
    ["Asteroids & comets", "क्षुद्रग्रह और धूमकेतु", "Asteroids aur comets"],
    ["Now with AR and VR:", "अब AR और VR के साथ:", "Ab AR aur VR ke saath:"],
    ["try it in your room →", "अपने कमरे में आज़माइए →", "apne room mein try kijiye →"],
    ["Explore", "खोजिए", "Explore"],
    ["Milky Way & stars", "आकाशगंगा और तारे", "Milky Way aur stars"],
    ["Spacecraft 3D", "अंतरिक्ष यान 3D", "Spacecraft 3D"],
    ["Landings & real 360°", "लैंडिंग और असली 360°", "Landings aur asli 360°"],
    ["AR & VR", "AR और VR", "AR aur VR"],
    ["Compare worlds", "दुनियाओं की तुलना", "Worlds compare kijiye"],
    ["Astronomy gallery", "खगोल गैलरी", "Astronomy gallery"],
    ["Free tools", "मुफ़्त टूल", "Free tools"],
    ["Inner worlds", "भीतरी दुनियाएँ", "Inner worlds"],
    ["Outer worlds", "बाहरी दुनियाएँ", "Outer worlds"],
    ["Main", "मुख्य", "Main"],
    ["Join your class", "अपनी कक्षा से जुड़िए", "Apni class se judiye"],
    ["3D model of the Solar System. Drag to rotate, scroll to zoom.", "सौरमंडल का 3D मॉडल। घुमाने के लिए खींचिए, ज़ूम के लिए स्क्रॉल कीजिए।", "Solar System ka 3D model. Ghumaane ke liye drag, zoom ke liye scroll kijiye."],
    ["Simulation speed", "मॉडल की गति", "Model ki speed"],
    ["Spin", "घुमाइए", "Spin"],
    ["Reset view", "व्यू रीसेट कीजिए", "View reset kijiye"],
    ["Drag to turn 360° · scroll / pinch to zoom · tap a moon", "360° घुमाने के लिए खींचिए · ज़ूम के लिए स्क्रॉल / दो उँगलियाँ · किसी चंद्रमा को छूइए", "360° ghumaane ke liye drag · zoom ke liye scroll / pinch · kisi moon ko touch kijiye"],
    ["Drag to turn 360° · scroll or pinch to zoom", "360° घुमाने के लिए खींचिए · ज़ूम के लिए स्क्रॉल या दो उँगलियाँ", "360° ghumaane ke liye drag · zoom ke liye scroll ya pinch"],
    ["Drag to look 360° · scroll or pinch to zoom", "360° देखने के लिए खींचिए · ज़ूम के लिए स्क्रॉल या दो उँगलियाँ", "360° dekhne ke liye drag · zoom ke liye scroll ya pinch"],
    ["Drag to look 360° · scroll or pinch to zoom · tap a star", "360° देखने के लिए खींचिए · ज़ूम के लिए स्क्रॉल या दो उँगलियाँ · किसी तारे को छूइए", "360° dekhne ke liye drag · zoom ke liye scroll ya pinch · kisi star ko touch kijiye"],
    ["Drag to rotate · scroll to zoom · tap a star", "घुमाने के लिए खींचिए · ज़ूम के लिए स्क्रॉल · किसी तारे को छूइए", "Ghumaane ke liye drag · zoom ke liye scroll · kisi star ko touch kijiye"],
    ["Drag to rotate · scroll or pinch to zoom · tap a planet", "घुमाने के लिए खींचिए · ज़ूम के लिए स्क्रॉल या दो उँगलियाँ · किसी ग्रह को छूइए", "Ghumaane ke liye drag · zoom ke liye scroll ya pinch · kisi planet ko touch kijiye"],
    ["Type", "प्रकार", "Type"],
    ["Surface temperature", "सतह का तापमान", "Surface ka temperature"],
    ["Core temperature", "केंद्र का तापमान", "Core ka temperature"],
    ["Rotation", "घूर्णन (अपनी धुरी पर)", "Rotation"],
    ["Distance from Earth", "पृथ्वी से दूरी", "Earth se doori"],
    ["Surface gravity", "सतह पर गुरुत्व", "Surface gravity"],
    ["Composition", "बनावट", "Composition"],
    ["Featured photo", "ख़ास फ़ोटो", "Featured photo"],
    ["Quick facts", "झटपट तथ्य", "Quick facts"],
    ["Missions & milestones", "मिशन और ख़ास पड़ाव", "Missions aur milestones"],
    ["All photos →", "सारी फ़ोटो →", "Saari photos →"],
    ["← Previous", "← पिछला", "← Pichhla"],
    ["Next →", "अगला →", "Agla →"],
    ["Terrestrial (rocky) planet", "पार्थिव (चट्टानी) ग्रह", "Terrestrial (rocky) planet"],
    ["Position", "क्रम", "Position"],
    ["Distance from Sun", "सूर्य से दूरी", "Sun se doori"],
    ["Year", "वर्ष", "Saal"],
    ["Solar day", "सौर दिन", "Solar day"],
    ["Temperature", "तापमान", "Temperature"],
    ["Day", "दिन", "Din"],
    ["Mean temperature", "औसत तापमान", "Average temperature"],
    ["Moon & satellites", "चंद्रमा और उपग्रह", "Moon aur satellites"],
    ["Natural satellite of Earth", "पृथ्वी का प्राकृतिक उपग्रह", "Earth ka natural satellite"],
    ["Orbit around Earth", "पृथ्वी के चारों ओर कक्षा", "Earth ke chaaron taraf orbit"],
    ["Phase cycle", "कलाओं का चक्र", "Phases ka cycle"],
    ["Escape velocity", "पलायन वेग", "Escape velocity"],
    ["People who walked on it", "इस पर चले लोग", "Is par chale log"],
    ["Gravity at cloud tops", "बादलों के ऊपर गुरुत्व", "Cloud tops par gravity"],
    ["(cloud tops)", "(बादलों के ऊपर)", "(cloud tops)"],
    ["Density", "घनत्व", "Density"],
    ["(less than water)", "(पानी से कम)", "(paani se kam)"],
    ["Gravity", "गुरुत्व", "Gravity"],
    ["Axial tilt", "अक्ष का झुकाव", "Axial tilt"],
    ["Discovery", "खोज", "Discovery"],
    ["Rings discovered", "वलय मिले", "Rings mile"],
    ["Natural satellites", "प्राकृतिक उपग्रह", "Natural satellites"],
    ["Moons of the Solar System", "सौरमंडल के चंद्रमा", "Solar System ke moons"],
    ["Constellation lines", "तारामंडल की रेखाएँ", "Constellation lines"],
    ["Constellation names", "तारामंडलों के नाम", "Constellation names"],
    ["Star names", "तारों के नाम", "Stars ke naam"],
    ["Jump to", "सीधे जाइए", "Seedhe jaaiye"],
    ["Galactic Centre", "आकाशगंगा का केंद्र", "Galactic Centre"],
    ["Star details", "तारे की जानकारी", "Star ki details"],
    ["Tap a bright star in the sky to see what it is.", "आकाश में किसी चमकीले तारे को छूकर देखिए कि वह क्या है।", "Aasmaan mein kisi bright star ko touch karke dekhiye woh kya hai."],
    ["Tap a star to see what it is.", "किसी तारे को छूकर देखिए कि वह क्या है।", "Kisi star ko touch karke dekhiye woh kya hai."],
    ["Milky Way", "आकाशगंगा (मिल्की वे)", "Milky Way"],
    ["Barred spiral galaxy", "दंड-सर्पिल आकाशगंगा", "Barred spiral galaxy"],
    ["Central black hole", "बीच का ब्लैक होल", "Central black hole"],
    ["Sun's distance from centre", "केंद्र से सूर्य की दूरी", "Centre se Sun ki doori"],
    ["One lap of the Sun", "सूर्य का एक चक्कर", "Sun ka ek chakkar"],
    ["Sun's orbital speed", "सूर्य की कक्षीय गति", "Sun ki orbital speed"],
    ["Nearest large galaxy", "सबसे पास की बड़ी आकाशगंगा", "Sabse paas ki badi galaxy"],
    ["Home group", "हमारा समूह", "Home group"],
    ["You are here", "आप यहाँ हैं", "Aap yahan hain"],
    ["Where we are", "हम कहाँ हैं", "Hum kahan hain"],
    ["Show the Galactic Centre in the sky ↑", "आकाश में आकाशगंगा का केंद्र दिखाइए ↑", "Aasmaan mein Galactic Centre dikhaaiye ↑"],
    ["Our stellar neighbours", "हमारे पड़ोसी तारे", "Hamare padosi stars"],
    ["Distance", "दूरी", "Doori"],
    ["Seen from Earth", "पृथ्वी से कैसा दिखता है", "Earth se kaisa dikhta hai"],
    ["Beyond the Solar System", "सौरमंडल से आगे", "Solar System se aage"],
    ["Open in the gallery →", "गैलरी में खोलिए →", "Gallery mein kholiye →"],
    ["Milky Way & beyond", "आकाशगंगा और उससे आगे", "Milky Way aur usse aage"],
    ["Real photo", "असली फ़ोटो", "Asli photo"],
    ["Spacecraft & satellites in 3D", "3D में अंतरिक्ष यान और उपग्रह", "3D mein spacecraft aur satellites"],
    ["3D model", "3D मॉडल", "3D model"],
    ["Loading 3D model…", "3D मॉडल लोड हो रहा है…", "3D model load ho raha hai…"],
    ["Where it is", "यह कहाँ है", "Yeh kahan hai"],
    ["Real size", "असली आकार", "Asli size"],
    ["Real photos of the actual spacecraft", "असली यान की असली फ़ोटो", "Asli spacecraft ki asli photos"],
    ["View", "व्यू", "View"],
    ["Real footage only · no animation", "सिर्फ़ असली फ़ुटेज · कोई एनिमेशन नहीं", "Sirf asli footage · koi animation nahi"],
    ["How we land on other worlds", "दूसरी दुनियाओं पर हम कैसे उतरते हैं", "Doosri worlds par hum kaise land karte hain"],
    ["Landings explained here", "यहाँ समझाई गई लैंडिंग", "Yahan samjhaayi gayi landings"],
    ["missions,", "मिशन,", "missions,"],
    ["real videos,", "असली वीडियो,", "asli videos,"],
    ["real 360° views", "असली 360° दृश्य", "asli 360° views"],
    ["First on another planet", "किसी दूसरे ग्रह पर पहली बार", "Kisi doosre planet par pehli baar"],
    ["India's landing", "भारत की लैंडिंग", "India ki landing"],
    ["Farthest landing", "सबसे दूर की लैंडिंग", "Sabse door ki landing"],
    ["Longest drive", "सबसे लंबी ड्राइव", "Sabse lambi drive"],
    ["Stand on another world", "किसी दूसरी दुनिया पर खड़े होइए", "Kisi doosri world par khade hoiye"],
    ["Real 360° views", "असली 360° दृश्य", "Asli 360° views"],
    ["Loading real panorama…", "असली 360° चित्र लोड हो रहा है…", "Asli panorama load ho raha hai…"],
    ["View in VR headset", "VR हेडसेट में देखिए", "VR headset mein dekhiye"],
    ["Phone VR box", "फ़ोन VR बॉक्स", "Phone VR box"],
    ["✕ Exit", "✕ बाहर निकलें", "✕ Exit"],
    ["360° videos from NASA's rovers", "NASA के रोवरों से 360° वीडियो", "NASA ke rovers se 360° videos"],
    ["How it works", "यह कैसे होता है", "Yeh kaise hota hai"],
    ["Five ways to land", "उतरने के पाँच तरीक़े", "Land karne ke paanch tareeke"],
    ["Rockets that hover", "हवा में ठहरते रॉकेट", "Hover karne wale rockets"],
    ["Parachute + bouncing airbags", "पैराशूट + उछलते एयरबैग", "Parachute + uchhalte airbags"],
    ["Sky crane", "स्काई क्रेन", "Sky crane"],
    ["Air brake in thick air", "घनी हवा में एयर ब्रेक", "Ghani hawa mein air brake"],
    ["Touch-and-go", "छूकर लौटना", "Touch-and-go"],
    ["Every landing", "हर लैंडिंग", "Har landing"],
    ["The real footage, step by step", "असली फ़ुटेज, क़दम-दर-क़दम", "Asli footage, step by step"],
    ["Landed", "उतरा", "Land hua"],
    ["Where", "कहाँ", "Kahan"],
    ["Your browser cannot play this video.", "यह वीडियो इस ब्राउज़र में नहीं चल सकता।", "Yeh video is browser mein nahi chal sakta."],
    ["Real footage · plays from this site", "असली फ़ुटेज · इसी ऐप से चलता है", "Asli footage · isi app se chalta hai"],
    ["Red-cyan glasses", "लाल-नीले चश्मे", "Red-cyan glasses"],
    ["Left", "बायाँ", "Left"],
    ["right", "दायाँ", "right"],
    ["Real photos · tap to enlarge", "असली फ़ोटो · बड़ा करने के लिए छूइए", "Asli photos · bada karne ke liye touch kijiye"],
    ["Real landing photo", "लैंडिंग की असली फ़ोटो", "Landing ki asli photo"],
    ["How it landed", "यह कैसे उतरा", "Yeh kaise land hua"],
    ["Sensors on board", "यान पर लगे सेंसर", "Sensors on board"],
    ["How it moves", "यह कैसे चलता है", "Yeh kaise chalta hai"],
    ["Wheels", "पहिये", "Wheels"],
    ["Speed", "गति", "Speed"],
    ["Power", "बिजली", "Power"],
    ["Finding its way", "रास्ता कैसे ढूँढता है", "Raasta kaise dhoondhta hai"],
    ["The spacecraft", "अंतरिक्ष यान", "Spacecraft"],
    ["What happened", "क्या हुआ", "Kya hua"],
    ["Sources:", "स्रोत:", "Sources:"],
    ["Pick a world", "कोई दुनिया चुनिए", "Koi world chuniye"],
    ["Films of this landing are on YouTube.", "इस लैंडिंग की फ़िल्में YouTube पर हैं।", "Is landing ki films YouTube par hain."],
    ["How Ingenuity flies", "Ingenuity कैसे उड़ता है", "Ingenuity kaise udta hai"],
    ["Rotors", "रोटर", "Rotors"],
    ["First flight", "पहली उड़ान", "Pehli flight"],
    ["Record", "रिकॉर्ड", "Record"],
    ["Last flight", "आख़िरी उड़ान", "Aakhri flight"],
    ["Tool", "टूल", "Tool"],
    ["World A", "दुनिया A", "World A"],
    ["⇄ Swap", "⇄ अदला-बदली", "⇄ Swap"],
    ["World B", "दुनिया B", "World B"],
    ["would fit inside it.", "इसके अंदर समा जाएँगे।", "iske andar fit ho jaayenge."],
    ["Measure", "माप", "Measure"],
    ["Relative", "तुलना में", "Relative"],
    ["Bigger", "बड़ा", "Bada"],
    ["Earths", "पृथ्वियाँ", "Earths"],
    ["million km", "मिलियन किमी", "million km"],
    ["Year length", "वर्ष की लंबाई", "Saal ki lambai"],
    ["Earth days", "पृथ्वी के दिन", "Earth days"],
    ["Day length", "दिन की लंबाई", "Din ki lambai"],
    ["hours", "घंटे", "ghante"],
    ["Swap worlds", "दुनियाओं की अदला-बदली", "Worlds swap kijiye"],
    ["Photo archive", "फ़ोटो संग्रह", "Photo archive"],
    ["All", "सब", "Sab"],
    ["Filter photos", "फ़ोटो छाँटिए", "Photos filter kijiye"],
    ["Timeline", "समय-रेखा", "Timeline"],
    ["All agencies", "सारी एजेंसियाँ", "Saari agencies"],
    ["Filter by agency", "एजेंसी से छाँटिए", "Agency se filter kijiye"],
    ["Try it on other worlds", "दूसरी दुनियाओं पर आज़माइए", "Doosri worlds par try kijiye"],
    ["Your weight", "आपका वज़न", "Aapka weight"],
    ["Gravity changes what a scale shows. Your mass stays the same.", "गुरुत्व बदलने से तराज़ू पर वज़न बदल जाता है। आपका द्रव्यमान वही रहता है।", "Gravity badalne se scale par weight badal jaata hai. Aapka mass wahi rehta hai."],
    ["Weight on Earth (kg)", "पृथ्वी पर वज़न (kg)", "Earth par weight (kg)"],
    ["Your age", "आपकी आयु", "Aapki umar"],
    ["One \"year\" is one trip around the Sun, so it depends on the planet.", "एक \"वर्ष\" यानी सूर्य का एक चक्कर, इसलिए यह हर ग्रह पर अलग है।", "Ek \"saal\" matlab Sun ka ek chakkar, isliye yeh har planet par alag hai."],
    ["Date of birth (example)", "जन्म-तिथि (उदाहरण)", "Date of birth (example)"],
    ["Journey times from the Sun", "सूर्य से यात्रा का समय", "Sun se safar ka time"],
    ["World", "दुनिया", "World"],
    ["Light", "प्रकाश", "Light"],
    ["SUN", "सूर्य", "SUN"],
    ["MERCURY", "बुध", "MERCURY"],
    ["VENUS", "शुक्र", "VENUS"],
    ["EARTH", "पृथ्वी", "EARTH"],
    ["MARS", "मंगल", "MARS"],
    ["JUPITER", "बृहस्पति", "JUPITER"],
    ["SATURN", "शनि", "SATURN"],
    ["URANUS", "अरुण", "URANUS"],
    ["NEPTUNE", "वरुण", "NEPTUNE"],
    ["PLUTO", "प्लूटो", "PLUTO"],
    ["MOON", "चंद्रमा", "MOON"],
    ["Immersive mode", "पूरा डूबकर देखिए", "Immersive mode"],
    ["AR · Place on your floor", "AR · अपने फ़र्श पर रखिए", "AR · Apne floor par rakhiye"],
    ["Opens in Chrome (internet)", "Chrome में खुलता है (इंटरनेट)", "Chrome mein khulta hai (internet)"],
    ["VR headset", "VR हेडसेट", "VR headset"],
    ["In the app: use Phone VR box ↓", "ऐप में: फ़ोन VR बॉक्स इस्तेमाल कीजिए ↓", "App mein: Phone VR box use kijiye ↓"],
    ["Phone VR box · Space Lab", "फ़ोन VR बॉक्स · स्पेस लैब", "Phone VR box · Space Lab"],
    ["Ready", "तैयार", "Ready"],
    ["Camera AR · any phone", "कैमरा AR · कोई भी फ़ोन", "Camera AR · koi bhi phone"],
    ["Stand on Mars or the Moon in VR", "VR में मंगल या चंद्रमा पर खड़े होइए", "VR mein Mars ya Moon par khade hoiye"],
    ["How to use it", "इस्तेमाल कैसे करें", "Kaise use karein"],
    ["Android phone", "Android फ़ोन", "Android phone"],
    ["AR on your floor", "आपके फ़र्श पर AR", "Aapke floor par AR"],
    ["Tap \"AR · Place on your floor\".", "\"AR · अपने फ़र्श पर रखिए\" छूइए।", "\"AR · Apne floor par rakhiye\" touch kijiye."],
    ["Walk around the model and tap a planet for its facts.", "मॉडल के चारों ओर चलिए और किसी ग्रह को छूकर उसके तथ्य देखिए।", "Model ke chaaron taraf chaliye aur kisi planet ko touch karke uske facts dekhiye."],
    ["Meta Quest & headsets", "Meta Quest और हेडसेट", "Meta Quest aur headsets"],
    ["Open the site in the headset's browser.", "हेडसेट के ब्राउज़र में साइट खोलिए।", "Headset ke browser mein site kholiye."],
    ["Choose \"VR headset\" and allow the immersive view.", "\"VR हेडसेट\" चुनिए और पूरा दृश्य खोलने की अनुमति दीजिए।", "\"VR headset\" chuniye aur immersive view ki permission dijiye."],
    ["Any phone + VR box", "कोई भी फ़ोन + VR बॉक्स", "Koi bhi phone + VR box"],
    ["Slide it into a Cardboard-style viewer.", "इसे Cardboard जैसे व्यूअर में लगाइए।", "Ise Cardboard jaise viewer mein lagaaiye."],
    ["iPhone & Android", "iPhone और Android", "iPhone aur Android"],
    ["Camera AR", "कैमरा AR", "Camera AR"],
    ["Tap \"Camera AR\" and allow the camera and motion sensors.", "\"कैमरा AR\" छूइए और कैमरा व मोशन सेंसर की अनुमति दीजिए।", "\"Camera AR\" touch kijiye aur camera aur motion sensors ki permission dijiye."],
    ["Hold the phone up: the planets float in front of you.", "फ़ोन ऊपर उठाइए: ग्रह आपके सामने तैरते दिखेंगे।", "Phone upar uthaaiye: planets aapke saamne tairte dikhenge."],
    ["Turn around to find the outer planets.", "बाहरी ग्रह ढूँढने के लिए घूमिए।", "Outer planets dhoondhne ke liye ghoomiye."],
    ["Tap a planet for its facts.", "किसी ग्रह को छूकर उसके तथ्य देखिए।", "Kisi planet ko touch karke uske facts dekhiye."],
    ["Gamepad · keyboard · VR-box remote", "गेमपैड · कीबोर्ड · VR-बॉक्स रिमोट", "Gamepad · keyboard · VR-box remote"],
    ["Bluetooth controller", "ब्लूटूथ कंट्रोलर", "Bluetooth controller"],
    ["Open the site in Chrome on a phone with Google Play Services for AR.", "Google Play Services for AR वाले फ़ोन पर Chrome में साइट खोलिए।", "Google Play Services for AR wale phone par Chrome mein site kholiye."],
    ["Sweep the phone slowly over the floor until the ring appears, then tap to place.", "घेरा दिखने तक फ़ोन को फ़र्श के ऊपर धीरे-धीरे घुमाइए, फिर रखने के लिए छूइए।", "Ring dikhne tak phone ko floor ke upar dheere-dheere ghumaaiye, phir rakhne ke liye touch kijiye."],
    ["Point a controller at a planet and pull the trigger to open its card.", "कंट्रोलर से किसी ग्रह की ओर इशारा कीजिए और उसका कार्ड खोलने के लिए ट्रिगर दबाइए।", "Controller se kisi planet ki taraf point kijiye aur uska card kholne ke liye trigger dabaaiye."],
    ["Pair the controller in the Bluetooth settings of your Quest, phone or computer.", "अपने Quest, फ़ोन या कंप्यूटर की ब्लूटूथ सेटिंग में कंट्रोलर जोड़िए।", "Apne Quest, phone ya computer ki Bluetooth settings mein controller jodiye."],
    ["Open this site and press any button: a \"controller connected\" note appears.", "यह साइट खोलकर कोई भी बटन दबाइए: \"controller connected\" लिखा आएगा।", "Yeh site kholkar koi bhi button dabaaiye: \"controller connected\" likha aayega."],
    ["A opens or selects, B goes back, X changes the speed of time, Y resets the view.", "A खोलता या चुनता है, B पीछे जाता है, X समय की गति बदलता है, Y व्यू रीसेट करता है।", "A kholta ya chunta hai, B peeche jaata hai, X time ki speed badalta hai, Y view reset karta hai."],
    ["Full AR & VR: open the live site", "पूरा AR और VR: लाइव साइट खोलिए", "Poora AR aur VR: live site kholiye"],
    ["The live site runs every mode:", "लाइव साइट पर हर मोड चलता है:", "Live site par har mode chalta hai:"],
    ["On the Meta Quest (or phone), open the browser.", "Meta Quest (या फ़ोन) पर ब्राउज़र खोलिए।", "Meta Quest (ya phone) par browser kholiye."],
    ["Wait for \"Saved on this device · works offline\", then bookmark the page.", "\"Saved on this device · works offline\" आने तक रुकिए, फिर पेज बुकमार्क कर लीजिए।", "\"Saved on this device · works offline\" aane tak rukiye, phir page bookmark kar lijiye."],
    ["Open AR / VR and pick \"VR · Deep space\" or \"Mixed reality · Your room\".", "AR / VR खोलिए और \"VR · Deep space\" या \"Mixed reality · Your room\" चुनिए।", "AR / VR kholiye aur \"VR · Deep space\" ya \"Mixed reality · Your room\" chuniye."],
    ["Solar System 360 home", "Solar System 360 होम", "Solar System 360 home"],
    ["Yellow dwarf star (G2V)", "पीला बौना तारा (G2V)", "Yellow dwarf star (G2V)"],
    ["Earth's natural satellite · Orbits Earth", "पृथ्वी का प्राकृतिक उपग्रह · पृथ्वी की परिक्रमा करता है", "Earth ka natural satellite · Earth ki parikrama karta hai"],
    ["Yellow dwarf star (G2V) · Centre of the Solar System", "पीला बौना तारा (G2V) · सौरमंडल का केंद्र", "Yellow dwarf star (G2V) · Solar System ka centre"],
    ["Enlarge the sky-crane photo", "स्काई क्रेन की फ़ोटो बड़ी कीजिए", "Sky crane ki photo badi kijiye"],
    ["Open the Milky Way map full size", "आकाशगंगा का नक्शा पूरे आकार में खोलिए", "Milky Way ka map full size mein kholiye"],
    // AR & VR inside the Android app (Google Play 1.1.1) and the AR & VR page's own words
    ["Opens this lab's web page in Chrome, which puts the model on your floor. Needs Chrome with Google Play Services for AR, and the internet.", "इस लैब का वेब पेज Chrome में खुलता है, जो मॉडल को आपके फ़र्श पर रखता है। इसके लिए Google Play Services for AR वाला Chrome और इंटरनेट चाहिए।", "Is lab ka web page Chrome mein khulta hai, jo model ko aapke floor par rakhta hai. Iske liye Google Play Services for AR wala Chrome aur internet chahiye."],
    ["For Meta Quest and other headsets: open the lab's web page in the headset's browser. On this phone, use the Phone VR box.", "Meta Quest और दूसरे हेडसेट के लिए: लैब का वेब पेज हेडसेट के ब्राउज़र में खोलिए। इस फ़ोन पर फ़ोन VR बॉक्स इस्तेमाल कीजिए।", "Meta Quest aur doosre headsets ke liye: lab ka web page headset ke browser mein kholiye. Is phone par Phone VR box use kijiye."],
    ["Planets float in your room through this phone's camera. The picture stays on the phone: nothing is recorded or sent.", "इस फ़ोन के कैमरे से ग्रह आपके कमरे में तैरते दिखते हैं। तस्वीर फ़ोन पर ही रहती है: न कुछ रिकॉर्ड होता है, न कहीं भेजा जाता है।", "Is phone ke camera se planets aapke kamre mein tairte dikhte hain. Picture phone par hi rehti hai: na kuch record hota hai, na kahin bheja jaata hai."],
    ["The whole DUET Space Lab in split-screen 3D for any phone in a Cardboard-style VR box: Solar System, Rocket Shala, Chandrayaan-3. Look at a button to press it, or tap the screen.", "Cardboard जैसे VR बॉक्स में किसी भी फ़ोन के लिए दो हिस्सों वाली 3D स्क्रीन में पूरी DUET स्पेस लैब: सौरमंडल, रॉकेट शाला, चंद्रयान-3। किसी बटन को देखते रहिए तो वह दब जाता है, या स्क्रीन छूइए।", "Cardboard jaise VR box mein kisi bhi phone ke liye split-screen 3D mein poori DUET Space Lab: Solar System, Rocket Shala, Chandrayaan-3. Kisi button ko dekhte rahiye to wo dab jaata hai, ya screen touch kijiye."],
    ["Planets float in your room through the phone camera. Works on iPhone and Android.", "फ़ोन के कैमरे से ग्रह आपके कमरे में तैरते दिखते हैं। iPhone और Android पर चलता है।", "Phone ke camera se planets aapke kamre mein tairte dikhte hain. iPhone aur Android par chalta hai."],
    ["Android phone in Chrome with Google Play Services for AR, or a Meta Quest. The model sits in your room and you walk around it.", "Google Play Services for AR वाले Android फ़ोन पर Chrome में, या Meta Quest पर। मॉडल आपके कमरे में रहता है और आप उसके चारों ओर चलते हैं।", "Google Play Services for AR wale Android phone par Chrome mein, ya Meta Quest par. Model aapke kamre mein rehta hai aur aap uske chaaron taraf chalte hain."],
    ["Meta Quest and other WebXR headsets, in the headset's browser. Point and pull the trigger to open a planet's card.", "Meta Quest और दूसरे WebXR हेडसेट, हेडसेट के ब्राउज़र में। किसी ग्रह का कार्ड खोलने के लिए उसकी ओर इशारा करके ट्रिगर दबाइए।", "Meta Quest aur doosre WebXR headsets, headset ke browser mein. Kisi planet ka card kholne ke liye uski taraf point karke trigger dabaaiye."],
    ["Checking…", "जाँच रहे हैं…", "Check ho raha hai…"],
    ["Not on this device", "इस डिवाइस पर नहीं", "Is device par nahi"],
    ["Re-centre", "बीच में लाइए", "Re-centre"],
    ["Move model", "मॉडल खिसकाइए", "Model hilaaiye"],
    ["Turn your head to look around. Hold the centre ring on a planet to open its card.", "चारों ओर देखने के लिए सिर घुमाइए। किसी ग्रह का कार्ड खोलने के लिए बीच का घेरा उस पर टिकाए रखिए।", "Chaaron taraf dekhne ke liye sir ghumaaiye. Kisi planet ka card kholne ke liye beech ka ring uspar tikaaye rakhiye."],
    ["Move your phone to find the planets. Tap one for its facts.", "ग्रह ढूँढने के लिए फ़ोन घुमाइए। किसी ग्रह को छूकर उसके तथ्य देखिए।", "Planets dhoondhne ke liye phone ghumaaiye. Kisi planet ko touch karke uske facts dekhiye."],
    ["Motion sensors are off, so drag to look around. Tap a planet for its facts.", "मोशन सेंसर बंद हैं, इसलिए चारों ओर देखने के लिए उँगली से खींचिए। किसी ग्रह को छूकर उसके तथ्य देखिए।", "Motion sensors band hain, isliye chaaron taraf dekhne ke liye ungli se kheenchiye. Kisi planet ko touch karke uske facts dekhiye."],
    ["The camera was not allowed, so the 3D model stays on the screen. To use Camera AR, allow the camera for Solar System 360 in the phone's Settings → Apps.", "कैमरे की अनुमति नहीं मिली, इसलिए 3D मॉडल स्क्रीन पर ही रहेगा। कैमरा AR के लिए फ़ोन की Settings → Apps में Solar System 360 को कैमरे की अनुमति दीजिए।", "Camera ki permission nahi mili, isliye 3D model screen par hi rahega. Camera AR ke liye phone ki Settings → Apps mein Solar System 360 ko camera ki permission dijiye."],
    ["AR & VR in this app", "इस ऐप में AR और VR", "Is app mein AR aur VR"],
    ["Phone VR box, Camera AR and a Bluetooth controller work right here, without the internet.", "फ़ोन VR बॉक्स, कैमरा AR और ब्लूटूथ कंट्रोलर यहीं, बिना इंटरनेट के चलते हैं।", "Phone VR box, Camera AR aur Bluetooth controller yahin, bina internet ke chalte hain."],
    ["AR on your floor opens the lab's web page in Chrome: it needs Chrome with Google Play Services for AR, and the internet.", "फ़र्श पर AR के लिए लैब का वेब पेज Chrome में खुलता है: इसके लिए Google Play Services for AR वाला Chrome और इंटरनेट चाहिए।", "Floor par AR ke liye lab ka web page Chrome mein khulta hai: iske liye Google Play Services for AR wala Chrome aur internet chahiye."],
    ["AR on your floor needs Chrome with Google Play Services for AR: it is not on this phone.", "फ़र्श पर AR के लिए Google Play Services for AR वाला Chrome चाहिए: यह इस फ़ोन पर नहीं है।", "Floor par AR ke liye Google Play Services for AR wala Chrome chahiye: ye is phone par nahi hai."],
    ["A VR headset such as Meta Quest opens the same web page in its own browser.", "Meta Quest जैसा VR हेडसेट वही वेब पेज अपने ब्राउज़र में खोलता है।", "Meta Quest jaisa VR headset wahi web page apne browser mein kholta hai."],
    ["In this app, tap \"AR · Place on your floor\": the lab's web page opens in Chrome (it needs Google Play Services for AR and the internet).", "इस ऐप में \"AR · अपने फ़र्श पर रखिए\" छूइए: लैब का वेब पेज Chrome में खुलता है (इसके लिए Google Play Services for AR और इंटरनेट चाहिए)।", "Is app mein \"AR · Apne floor par rakhiye\" touch kijiye: lab ka web page Chrome mein khulta hai (iske liye Google Play Services for AR aur internet chahiye)."],
    ["In Chrome, tap \"AR · Place on your floor\" again.", "Chrome में फिर से \"AR · अपने फ़र्श पर रखिए\" छूइए।", "Chrome mein phir se \"AR · Apne floor par rakhiye\" touch kijiye."],
    ["This phone", "यह फ़ोन", "Yeh phone"],
    ["Tap \"Camera AR\" and allow the camera when the phone asks.", "\"कैमरा AR\" छूइए और फ़ोन पूछे तो कैमरे की अनुमति दीजिए।", "\"Camera AR\" touch kijiye aur phone pooche to camera ki permission dijiye."],
    ["Open this app and press any button: a \"controller connected\" note appears.", "यह ऐप खोलकर कोई भी बटन दबाइए: \"controller connected\" लिखा आएगा।", "Yeh app kholkar koi bhi button dabaaiye: \"controller connected\" likha aayega."],
    ["Controller guide", "कंट्रोलर गाइड", "Controller guide"],
    ["Button guide", "बटन गाइड", "Button guide"],
    ["Keyboard or Bluetooth remote", "कीबोर्ड या ब्लूटूथ रिमोट", "Keyboard ya Bluetooth remote"],
    ["Controller disconnected", "कंट्रोलर हट गया", "Controller disconnect ho gaya"],
    ["Close", "बंद कीजिए", "Band kijiye"],
    ["move between buttons and links", "बटनों और लिंक के बीच चलिए", "buttons aur links ke beech chaliye"],
    ["press the highlighted button", "चमकता बटन दबाइए", "highlight wala button dabaaiye"],
    ["go back or close", "पीछे जाइए या बंद कीजिए", "peeche jaaiye ya band kijiye"],
    ["AR & VR page", "AR और VR पेज", "AR aur VR page"],
    ["show or hide this guide", "यह गाइड दिखाइए या छिपाइए", "yeh guide dikhaaiye ya chhupaaiye"],
    ["turn the model", "मॉडल घुमाइए", "model ghumaaiye"],
    ["zoom in and out", "पास और दूर कीजिए", "zoom in aur out kijiye"],
    ["previous / next planet card", "पिछला / अगला ग्रह कार्ड", "pichhla / agla planet card"],
    ["open or close the card", "कार्ड खोलिए या बंद कीजिए", "card kholiye ya band kijiye"],
    ["reset the view", "दृश्य शुरू जैसा कीजिए", "view reset kijiye"],
    ["turn around", "चारों ओर घूमिए", "chaaron taraf ghoomiye"],
    ["bigger / smaller", "बड़ा / छोटा", "bada / chhota"],
    ["open the planet in the centre ring", "बीच के घेरे वाला ग्रह खोलिए", "beech ke ring wala planet kholiye"],
    ["re-centre", "बीच में लाइए", "re-centre"],
    ["leave this mode", "यह मोड छोड़िए", "yeh mode chhodiye"],
  ];
  const BLOCKS = [
    ["<b>Films of this landing are on YouTube.</b> YouTube is not shown inside this app; the real photos and the story of the landing are below.",
     "<b>इस लैंडिंग की फ़िल्में YouTube पर हैं।</b> इस ऐप के अंदर YouTube नहीं दिखाया जाता; लैंडिंग की असली फ़ोटो और उसकी कहानी नीचे हैं।",
     "<b>Is landing ki films YouTube par hain.</b> Is app ke andar YouTube nahi dikhaaya jaata; landing ki asli photos aur uski kahani neeche hain."],
  ];
  // the planets' names drawn on the 3D view (made when a view is built: a new language shows there after a restart)
  const CANVAS = ["SUN", "MERCURY", "VENUS", "EARTH", "MARS", "JUPITER", "SATURN", "URANUS", "NEPTUNE", "PLUTO", "MOON"];

  /* ---------- the engine ---------- */
  const LANGS = ['en', 'hi', 'hg'], NAMES = { en: 'English', hi: 'हिन्दी', hg: 'Hinglish' }, KEY = 'ss360-lang';
  let lang = 'en';
  try { let v = localStorage.getItem(KEY); if (!v) v = localStorage.getItem('ss360-narr'); if (LANGS.includes(v)) lang = v; } catch (e) { }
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
    [/^Open all (\d+) photos →$/, m => isHi() ? `सारी ${m[1]} फ़ोटो खोलिए →` : `Saari ${m[1]} photos kholiye →`],
    [/^(\d+) photos · (\d+) worlds$/, m => isHi() ? `${m[1]} फ़ोटो · ${m[2]} दुनियाएँ` : `${m[1]} photos · ${m[2]} worlds`],
    [/^\/ (.+)$/, m => T.has(m[1]) ? '/ ' + sub(m[1]) : null],
    [/^Open (.+) full size$/, m => isHi() ? `${m[1]}: पूरे आकार में खोलिए` : `${m[1]}: full size mein kholiye`],
    [/^(.+) connected\. Press View \/ Select \(or H\) for the button guide\.$/, m => isHi() ? `${m[1]} जुड़ गया। बटन गाइड के लिए View / Select (या H) दबाइए।` : `${m[1]} connect ho gaya. Button guide ke liye View / Select (ya H) dabaaiye.`],
    [/^Connected: (.+)$/, m => isHi() ? `जुड़ा है: ${m[1]}` : `Connected: ${m[1]}`],
    [/^Speed: (Paused|1 day\/s|1 week\/s|1 month\/s)$/, m => (isHi() ? 'गति: ' : 'Speed: ') + ({ Paused: isHi() ? 'रुका' : 'Ruka', '1 day/s': isHi() ? '1 दिन/सेकंड' : '1 din/sec', '1 week/s': isHi() ? '1 हफ़्ता/सेकंड' : '1 hafta/sec', '1 month/s': isHi() ? '1 महीना/सेकंड' : '1 mahina/sec' })[m[1]]],
    [/^Credit: (.+)$/, m => isHi() ? `श्रेय: ${m[1]}` : null],
    [/^Axial tilt ([\d.]+)° shown to scale$/, m => isHi() ? `अक्ष का झुकाव ${m[1]}°, सही अनुपात में` : `Axial tilt ${m[1]}°, scale par`],
  ];
  // on the drawn screen (OSD) only the words in CANVAS change, plus these labels of the mission markers
  const PATC = [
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

  /* ---------- page text: every text, button tip and picture name, as the page writes it ---------- */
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

  /* ---------- words drawn on canvases (only those in CANVAS) ---------- */
  const CP = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (CP) for (const k of ['fillText', 'strokeText', 'measureText']) {
    const f = CP[k]; CP[k] = function (s, ...a) { return f.call(this, lang === 'en' ? s : tr(s, true), ...a); };
  }

  /* ---------- the language buttons, and switching ---------- */
  const subs = [];
  function htmlLang() { document.documentElement.lang = lang === 'hi' ? 'hi' : lang === 'hg' ? 'hi-Latn' : 'en'; }
  function seg() {
    const el = document.getElementById('langSel'); if (!el) return;
    if (!el.options.length) { el.innerHTML = LANGS.map(l => `<option value="${l}" lang="${l === 'hi' ? 'hi' : 'en'}">${NAMES[l]}</option>`).join(''); el.addEventListener('change', () => set(el.value)); }
    el.value = lang;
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
