// Hindi and Hinglish text for maths batch 17, keyed by the English sentence (same spoken style as exp_i18n_m16.js).
// Lines that are only maths (numbers and symbols) are not listed: they read the same in every language.
export const DICT_M17 = {
  // ---------------------------------------------------------------- labels
  "An end: only one neighbour": { hi: "किनारा: सिर्फ़ एक पड़ोसी", hg: "Kinaara: sirf ek padosi" },
  "The tallest: always 0": { hi: "सबसे लंबी: हमेशा 0", hg: "Sabse lambi: hamesha 0" },
  "The shortest: never 0": { hi: "सबसे छोटी: कभी 0 नहीं", hg: "Sabse chhoti: kabhi 0 nahin" },
  "At an end: never 2": { hi: "किनारे पर: कभी 2 नहीं", hg: "Kinaare par: kabhi 2 nahin" },
  "Left to cut": { hi: "काटना बाकी", hg: "Kaatna baaki" },
  "Nothing left over": { hi: "कुछ नहीं बचा", hg: "Kuch nahin bacha" },
  "Numbers can tell us things": { hi: "संख्याएँ हमें बातें बताती हैं", hg: "Numbers hamein baatein bataate hain" },
  "Euclid's algorithm": { hi: "यूक्लिड का एल्गोरिदम (Euclid's algorithm)", hg: "Euclid ka algorithm" },
  // ---------------------------------------------------------------- Class 6: how many neighbours are taller?
  "How many neighbours are taller? Numbers that tell us things": { hi: "कितने पड़ोसी लंबे हैं? संख्याएँ जो बातें बताती हैं", hg: "Kitne padosi lambe hain? Numbers jo baatein bataate hain" },
  "To stand six children of different heights in a line, let each say how many of their neighbours are taller, and find out by rearranging them which lists of numbers are possible and which are not.": {
    hi: "अलग-अलग लंबाई के छह बच्चों को एक लाइन में खड़ा करना, हर बच्चे से यह कहलवाना कि उसके कितने पड़ोसी उससे लंबे हैं, और उनकी जगह बदल-बदलकर पता करना कि संख्याओं की कौन-सी लिस्ट बन सकती है और कौन-सी नहीं।",
    hg: "Alag-alag height ke chhah bachchon ko ek line mein khada karna, har bachche se yeh kehlwaana ki uske kitne padosi usse lambe hain, aur unki jagah badal-badalkar pata karna ki numbers ki kaun-si list ban sakti hai aur kaun-si nahin." },
  "Six children of different heights stand in a line. Each child looks at the children just next to them and holds up the number of neighbours who are taller.": {
    hi: "अलग-अलग लंबाई के छह बच्चे एक लाइन में खड़े हैं। हर बच्चा अपने ठीक बगल वाले बच्चों को देखता है और कार्ड पर दिखाता है कि कितने पड़ोसी उससे लंबे हैं।",
    hg: "Alag-alag height ke chhah bachche ek line mein khade hain. Har bachcha apne theek bagal wale bachchon ko dekhta hai aur card par dikhaata hai ki kitne padosi usse lambe hain." },
  "The cards say 1, 0, 2, 0, 2, 0. A child at either end has only one neighbour, so can say only 0 or 1. A child in the middle has two neighbours and can say 0, 1 or 2.": {
    hi: "कार्ड पर 1, 0, 2, 0, 2, 0 है। किसी भी किनारे वाले बच्चे का सिर्फ़ एक पड़ोसी है, इसलिए वह सिर्फ़ 0 या 1 बोल सकता है। बीच वाले बच्चे के दो पड़ोसी हैं, वह 0, 1 या 2 बोल सकता है।",
    hg: "Card par 1, 0, 2, 0, 2, 0 hai. Kisi bhi kinaare wale bachche ka sirf ek padosi hai, isliye woh sirf 0 ya 1 bol sakta hai. Beech wale bachche ke do padosi hain, woh 0, 1 ya 2 bol sakta hai." },
  "Now ask the children to stand from the shortest to the tallest.": {
    hi: "अब बच्चों से कहिए कि सबसे छोटे से लेकर सबसे लंबे तक, क्रम से खड़े हों।",
    hg: "Ab bachchon se kahiye ki sabse chhote se lekar sabse lambe tak, kram se khade hon." },
  "Each child except the tallest says 1, because the next child in the line is taller. The tallest child, at the end, says 0.": {
    hi: "सबसे लंबे बच्चे को छोड़कर हर बच्चा 1 बोलता है, क्योंकि लाइन में अगला बच्चा उससे लंबा है। आख़िर में खड़ा सबसे लंबा बच्चा 0 बोलता है।",
    hg: "Sabse lambe bachche ko chhodkar har bachcha 1 bolta hai, kyunki line mein agla bachcha usse lamba hai. Aakhir mein khada sabse lamba bachcha 0 bolta hai." },
  "Can all six children say 1? Move the tallest child into the middle of the line and look at her card.": {
    hi: "क्या छहों बच्चे 1 बोल सकते हैं? सबसे लंबी बच्ची को लाइन के बीच में लाइए और उसका कार्ड देखिए।",
    hg: "Kya chhahon bachche 1 bol sakte hain? Sabse lambi bachchi ko line ke beech mein laaiye aur uska card dekhiye." },
  "The cards now say 1, 1, 0, 2, 1, 0. Wherever the tallest child stands, nobody next to her is taller, so she always says 0. So 1, 1, 1, 1, 1, 1 is not possible.": {
    hi: "अब कार्ड पर 1, 1, 0, 2, 1, 0 है। सबसे लंबी बच्ची कहीं भी खड़ी हो, उसके बगल में कोई उससे लंबा नहीं होता, इसलिए वह हमेशा 0 बोलती है। इसलिए 1, 1, 1, 1, 1, 1 नहीं हो सकता।",
    hg: "Ab card par 1, 1, 0, 2, 1, 0 hai. Sabse lambi bachchi kahin bhi khadi ho, uske bagal mein koi usse lamba nahin hota, isliye woh hamesha 0 bolti hai. Isliye 1, 1, 1, 1, 1, 1 nahin ho sakta." },
  "The tallest child has no taller neighbour anywhere in the line.": {
    hi: "लाइन में कहीं भी, सबसे लंबे बच्चे का कोई पड़ोसी उससे लंबा नहीं होता।",
    hg: "Line mein kahin bhi, sabse lambe bachche ka koi padosi usse lamba nahin hota." },
  "Can all six children say 0? Look at the shortest child.": {
    hi: "क्या छहों बच्चे 0 बोल सकते हैं? सबसे छोटी बच्ची को देखिए।",
    hg: "Kya chhahon bachche 0 bol sakte hain? Sabse chhoti bachchi ko dekhiye." },
  "Every other child is taller than the shortest child, so her neighbour is always taller. She says 1 or 2, never 0. So 0, 0, 0, 0, 0, 0 is not possible either.": {
    hi: "बाकी सब बच्चे सबसे छोटी बच्ची से लंबे हैं, इसलिए उसका पड़ोसी हमेशा उससे लंबा होता है। वह 1 या 2 बोलती है, कभी 0 नहीं। इसलिए 0, 0, 0, 0, 0, 0 भी नहीं हो सकता।",
    hg: "Baaki sab bachche sabse chhoti bachchi se lambe hain, isliye uska padosi hamesha usse lamba hota hai. Woh 1 ya 2 bolti hai, kabhi 0 nahin. Isliye 0, 0, 0, 0, 0, 0 bhi nahin ho sakta." },
  "Make the children stand tall, short, tall, short, tall, short, so that the most children say 2.": {
    hi: "बच्चों को लंबा, छोटा, लंबा, छोटा, लंबा, छोटा, इस तरह खड़ा कीजिए, ताकि ज़्यादा से ज़्यादा बच्चे 2 बोलें।",
    hg: "Bachchon ko lamba, chhota, lamba, chhota, lamba, chhota, is tarah khada kijiye, taaki zyada se zyada bachche 2 bolein." },
  "The cards say 0, 2, 0, 2, 0, 1. Each short child in the middle has a taller child on both sides and says 2. The short child at the end has only one neighbour, so the list cannot end in 2.": {
    hi: "कार्ड पर 0, 2, 0, 2, 0, 1 है। बीच में खड़े हर छोटे बच्चे के दोनों तरफ़ लंबा बच्चा है, इसलिए वह 2 बोलता है। आख़िर वाले छोटे बच्चे का सिर्फ़ एक पड़ोसी है, इसलिए लिस्ट 2 पर ख़त्म नहीं हो सकती।",
    hg: "Card par 0, 2, 0, 2, 0, 1 hai. Beech mein khade har chhote bachche ke dono taraf lamba bachcha hai, isliye woh 2 bolta hai. Aakhir wale chhote bachche ka sirf ek padosi hai, isliye list 2 par khatam nahin ho sakti." },
  "The number a child says depends only on who is just next to them, so we can work out from the numbers how the line must look, without seeing it.": {
    hi: "बच्चा जो संख्या बोलता है, वह सिर्फ़ उसके ठीक बगल वालों पर निर्भर है, इसलिए लाइन को देखे बिना भी, संख्याओं से पता लगा सकते हैं कि लाइन कैसी होगी।",
    hg: "Bachcha jo number bolta hai, woh sirf uske theek bagal waalon par depend karta hai, isliye line ko dekhe bina bhi, numbers se pata laga sakte hain ki line kaisi hogi." },
  "Shortest to tallest, the cards said 1, 1, 1, 1, 1, 0. The tallest child always said 0 and the shortest child never said 0. Children at the ends said only 0 or 1.": {
    hi: "सबसे छोटे से सबसे लंबे के क्रम में कार्ड पर 1, 1, 1, 1, 1, 0 था। सबसे लंबे बच्चे ने हमेशा 0 बोला और सबसे छोटे ने कभी 0 नहीं बोला। किनारों वाले बच्चों ने सिर्फ़ 0 या 1 बोला।",
    hg: "Sabse chhote se sabse lambe ke kram mein card par 1, 1, 1, 1, 1, 0 tha. Sabse lambe bachche ne hamesha 0 bola aur sabse chhote ne kabhi 0 nahin bola. Kinaaron wale bachchon ne sirf 0 ya 1 bola." },
  "In any line of children of different heights, at least one child says 0 and at least one child says 1 or 2, and the children at the ends never say 2. So some lists of numbers are possible and some can never happen.": {
    hi: "अलग-अलग लंबाई के बच्चों की किसी भी लाइन में कम से कम एक बच्चा 0 बोलता है और कम से कम एक बच्चा 1 या 2 बोलता है, और किनारों वाले बच्चे कभी 2 नहीं बोलते। इसलिए संख्याओं की कुछ लिस्ट बन सकती हैं और कुछ कभी नहीं बन सकतीं।",
    hg: "Alag-alag height ke bachchon ki kisi bhi line mein kam se kam ek bachcha 0 bolta hai aur kam se kam ek bachcha 1 ya 2 bolta hai, aur kinaaron wale bachche kabhi 2 nahin bolte. Isliye numbers ki kuch list ban sakti hain aur kuch kabhi nahin ban saktin." },
  "When children change places in a real line, walk slowly and do not push.": {
    hi: "जब असली लाइन में बच्चे जगह बदलें, तो धीरे चलें और धक्का न दें।",
    hg: "Jab asli line mein bachche jagah badlein, to dheere chalein aur dhakka na dein." },
  "Can the child at an end of the line say 2?": { hi: "क्या लाइन के किनारे वाला बच्चा 2 बोल सकता है?", hg: "Kya line ke kinaare wala bachcha 2 bol sakta hai?" },
  "No. A child at an end has only one neighbour, so at most one neighbour can be taller.": {
    hi: "नहीं। किनारे वाले बच्चे का सिर्फ़ एक पड़ोसी है, इसलिए ज़्यादा से ज़्यादा एक ही पड़ोसी लंबा हो सकता है।",
    hg: "Nahin. Kinaare wale bachche ka sirf ek padosi hai, isliye zyada se zyada ek hi padosi lamba ho sakta hai." },
  "Five children of different heights say 1, 1, 1, 1, 0. How are they standing?": {
    hi: "अलग-अलग लंबाई के पाँच बच्चे 1, 1, 1, 1, 0 बोलते हैं। वे कैसे खड़े हैं?",
    hg: "Alag-alag height ke paanch bachche 1, 1, 1, 1, 0 bolte hain. Woh kaise khade hain?" },
  "From the shortest to the tallest, with the tallest at the end that says 0.": {
    hi: "सबसे छोटे से सबसे लंबे के क्रम में, और सबसे लंबा उस किनारे पर है जो 0 बोलता है।",
    hg: "Sabse chhote se sabse lambe ke kram mein, aur sabse lamba us kinaare par hai jo 0 bolta hai." },
  "Why can everyone not say 1?": { hi: "सब बच्चे 1 क्यों नहीं बोल सकते?", hg: "Sab bachche 1 kyun nahin bol sakte?" },
  "The tallest child has no taller neighbour, so she always says 0.": {
    hi: "सबसे लंबी बच्ची का कोई पड़ोसी उससे लंबा नहीं होता, इसलिए वह हमेशा 0 बोलती है।",
    hg: "Sabse lambi bachchi ka koi padosi usse lamba nahin hota, isliye woh hamesha 0 bolti hai." },
  // ---------------------------------------------------------------- Class 9: Euclid's algorithm with squares
  "Cutting the biggest squares: Euclid's algorithm for the HCF": { hi: "सबसे बड़े वर्ग काटना: HCF के लिए यूक्लिड का एल्गोरिदम", hg: "Sabse bade squares kaatna: HCF ke liye Euclid ka algorithm" },
  "To cut a paper rectangle 60 cm by 16 cm into the biggest possible squares, again and again until nothing is left, and see that the side of the last square is the HCF of 60 and 16.": {
    hi: "60 cm × 16 cm के कागज़ के आयत से बार-बार सबसे बड़ा हो सकने वाला वर्ग काटना, जब तक कुछ न बचे, और देखना कि आख़िरी वर्ग की भुजा 60 और 16 का HCF (महत्तम समापवर्तक) है।",
    hg: "60 cm × 16 cm ke kaagaz ke rectangle se baar-baar sabse bada ho sakne wala square kaatna, jab tak kuch na bache, aur dekhna ki aakhri square ki side 60 aur 16 ka HCF hai." },
  "Look at the paper rectangle. It is 60 cm long and 16 cm wide. The rule is: cut off the biggest square you can, and repeat with the piece that is left, until nothing is left.": {
    hi: "कागज़ के इस आयत को देखिए। यह 60 cm लंबा और 16 cm चौड़ा है। नियम यह है: जितना बड़ा वर्ग काट सकें, काट लीजिए, और जो टुकड़ा बचे उसके साथ यही दोहराइए, जब तक कुछ न बचे।",
    hg: "Kaagaz ke is rectangle ko dekhiye. Yeh 60 cm lamba aur 16 cm chauda hai. Niyam yeh hai: jitna bada square kaat sakein, kaat lijiye, aur jo tukda bache uske saath yahi dohraaiye, jab tak kuch na bache." },
  "The biggest square we can cut has a side equal to the shorter side, 16 cm.": {
    hi: "सबसे बड़े वर्ग की भुजा छोटी भुजा के बराबर होगी, यानी 16 cm।",
    hg: "Sabse bade square ki side chhoti side ke barabar hogi, yaani 16 cm." },
  "Mark and cut off squares of side 16 cm from the long side, as many as you can.": {
    hi: "लंबी तरफ़ से 16 cm भुजा वाले वर्ग निशान लगाकर काटिए, जितने कट सकें।",
    hg: "Lambi taraf se 16 cm side wale squares nishaan lagaakar kaatiye, jitne kat sakein." },
  "Three squares of 16 cm come off, and a rectangle 16 cm by 12 cm is left.": {
    hi: "16 cm के तीन वर्ग कट जाते हैं, और 16 cm × 12 cm का आयत बचता है।",
    hg: "16 cm ke teen squares kat jaate hain, aur 16 cm × 12 cm ka rectangle bachta hai." },
  "This is repeated subtraction: 60 minus 16, three times, leaves 12. In one line, 60 = 16 × 3 + 12.": {
    hi: "यह बार-बार घटाना (repeated subtraction) है: 60 में से 16 तीन बार घटाने पर 12 बचता है। एक लाइन में, 60 = 16 × 3 + 12।",
    hg: "Yeh repeated subtraction hai: 60 mein se 16 teen baar ghataane par 12 bachta hai. Ek line mein, 60 = 16 × 3 + 12." },
  "Now the piece left is 16 cm by 12 cm. Cut off the biggest square from it.": {
    hi: "अब बचा हुआ टुकड़ा 16 cm × 12 cm का है। इसमें से सबसे बड़ा वर्ग काटिए।",
    hg: "Ab bacha hua tukda 16 cm × 12 cm ka hai. Ismein se sabse bada square kaatiye." },
  "One square of 12 cm comes off, and a strip 12 cm by 4 cm is left. 16 = 12 × 1 + 4.": {
    hi: "12 cm का एक वर्ग कटता है, और 12 cm × 4 cm की पट्टी बचती है। 16 = 12 × 1 + 4।",
    hg: "12 cm ka ek square katta hai, aur 12 cm × 4 cm ki patti bachti hai. 16 = 12 × 1 + 4." },
  "Cut the 12 cm by 4 cm strip into squares of side 4 cm.": {
    hi: "12 cm × 4 cm की पट्टी को 4 cm भुजा वाले वर्गों में काटिए।",
    hg: "12 cm × 4 cm ki patti ko 4 cm side wale squares mein kaatiye." },
  "Exactly three squares of 4 cm come off, and nothing is left over. The algorithm stops here. The last square has a side of 4 cm.": {
    hi: "4 cm के ठीक तीन वर्ग कटते हैं, और कुछ नहीं बचता। एल्गोरिदम यहीं रुक जाता है। आख़िरी वर्ग की भुजा 4 cm है।",
    hg: "4 cm ke theek teen squares katte hain, aur kuch nahin bachta. Algorithm yahin ruk jaata hai. Aakhri square ki side 4 cm hai." },
  "Check: draw a grid of 4 cm squares over the whole rectangle.": {
    hi: "जाँचिए: पूरे आयत पर 4 cm के वर्गों का ग्रिड बनाइए।",
    hg: "Jaanchiye: poore rectangle par 4 cm ke squares ka grid banaaiye." },
  "The 4 cm squares fill every piece exactly, so they fill the whole rectangle: 15 along the length and 4 along the width. So 4 divides both 60 and 16, and it is their HCF.": {
    hi: "4 cm के वर्ग हर टुकड़े को पूरा-पूरा भरते हैं, इसलिए पूरे आयत को भी भरते हैं: लंबाई में 15 और चौड़ाई में 4। यानी 4 से 60 और 16 दोनों पूरे-पूरे बँटते हैं, और 4 ही इनका HCF है।",
    hg: "4 cm ke squares har tukde ko poora-poora bharte hain, isliye poore rectangle ko bhi bharte hain: lambai mein 15 aur chaudai mein 4. Yaani 4 se 60 aur 16 dono poore-poore bant-te hain, aur 4 hi inka HCF hai." },
  "A square that fills the whole rectangle also fills each piece that is left after cutting, and the other way round. So the HCF stays the same at every step: HCF(60, 16) = HCF(16, 12) = HCF(12, 4) = 4.": {
    hi: "जो वर्ग पूरे आयत को भरता है, वह काटने के बाद बचे हर टुकड़े को भी भरता है, और उल्टा भी सही है। इसलिए हर कदम पर HCF वही रहता है: HCF(60, 16) = HCF(16, 12) = HCF(12, 4) = 4।",
    hg: "Jo square poore rectangle ko bharta hai, woh kaatne ke baad bache har tukde ko bhi bharta hai, aur ulta bhi sahi hai. Isliye har step par HCF wahi rehta hai: HCF(60, 16) = HCF(16, 12) = HCF(12, 4) = 4." },
  "Count the squares of each size: 3 of 16 cm, 1 of 12 cm, 3 of 4 cm. Write each cut as a division.": {
    hi: "हर साइज़ के वर्ग गिनिए: 16 cm के 3, 12 cm का 1, 4 cm के 3। हर कटाई को भाग (division) के रूप में लिखिए।",
    hg: "Har size ke squares giniye: 16 cm ke 3, 12 cm ka 1, 4 cm ke 3. Har kataai ko division ke roop mein likhiye." },
  "The number of squares of each size is the quotient, and the piece left over is the remainder. Dividing in place of subtracting again and again makes the algorithm faster.": {
    hi: "हर साइज़ के वर्गों की गिनती भागफल (quotient) है, और बचा हुआ टुकड़ा शेषफल (remainder) है। बार-बार घटाने की जगह भाग देने से एल्गोरिदम जल्दी पूरा होता है।",
    hg: "Har size ke squares ki ginti quotient (bhaagphal) hai, aur bacha hua tukda remainder (sheshphal) hai. Baar-baar ghataane ki jagah divide karne se algorithm jaldi poora hota hai." },
  "This faster way, where the larger number is replaced by its remainder, is the division algorithm that Āryabhaṭa used. Both ways always stop, because the pieces keep getting smaller.": {
    hi: "यह तेज़ तरीका, जिसमें बड़ी संख्या की जगह उसका शेषफल रख देते हैं, वही भाग वाला एल्गोरिदम है जो आर्यभट ने इस्तेमाल किया। दोनों तरीके हमेशा रुकते हैं, क्योंकि टुकड़े छोटे होते जाते हैं।",
    hg: "Yeh tez tareeka, jismein badi sankhya ki jagah uska remainder rakh dete hain, wahi division wala algorithm hai jo Aryabhata ne istemaal kiya. Dono tareeke hamesha rukte hain, kyunki tukde chhote hote jaate hain." },
  "From the 60 cm by 16 cm rectangle we cut three squares of 16 cm, one square of 12 cm and three squares of 4 cm, with nothing left over. A grid of 4 cm squares filled the whole rectangle.": {
    hi: "60 cm × 16 cm के आयत से हमने 16 cm के तीन वर्ग, 12 cm का एक वर्ग और 4 cm के तीन वर्ग काटे, और कुछ नहीं बचा। 4 cm के वर्गों का ग्रिड पूरे आयत को भर गया।",
    hg: "60 cm × 16 cm ke rectangle se humne 16 cm ke teen squares, 12 cm ka ek square aur 4 cm ke teen squares kaate, aur kuch nahin bacha. 4 cm ke squares ka grid poore rectangle ko bhar gaya." },
  "Cutting off the biggest square again and again is Euclid's algorithm. It always stops, and the side of the last square is the HCF of the two sides: here HCF(60, 16) = 4.": {
    hi: "बार-बार सबसे बड़ा वर्ग काटना ही यूक्लिड का एल्गोरिदम है। यह हमेशा रुकता है, और आख़िरी वर्ग की भुजा दोनों भुजाओं का HCF होती है: यहाँ HCF(60, 16) = 4।",
    hg: "Baar-baar sabse bada square kaatna hi Euclid ka algorithm hai. Yeh hamesha rukta hai, aur aakhri square ki side dono sides ka HCF hoti hai: yahan HCF(60, 16) = 4." },
  "Use scissors with round tips and cut away from your fingers.": {
    hi: "गोल नोक वाली कैंची इस्तेमाल कीजिए और उँगलियों से दूर की तरफ़ काटिए।",
    hg: "Gol nok wali kainchi istemaal kijiye aur ungliyon se door ki taraf kaatiye." },
  "Why does the HCF not change when we cut off a square?": { hi: "वर्ग काटने पर HCF क्यों नहीं बदलता?", hg: "Square kaatne par HCF kyun nahin badalta?" },
  "Any number that divides both sides also divides their difference, and the other way round, so the two pairs have the same common factors.": {
    hi: "जो संख्या दोनों भुजाओं को पूरा-पूरा बाँटती है, वह उनके अंतर को भी बाँटती है, और उल्टा भी, इसलिए दोनों जोड़ों के सार्व गुणनखंड (common factors) एक जैसे होते हैं।",
    hg: "Jo number dono sides ko poora-poora baant-ta hai, woh unke antar ko bhi baant-ta hai, aur ulta bhi, isliye dono pairs ke common factors ek jaise hote hain." },
  "Use the same method for a rectangle 21 cm by 6 cm.": { hi: "यही तरीका 21 cm × 6 cm के आयत पर लगाइए।", hg: "Yahi tareeka 21 cm × 6 cm ke rectangle par lagaaiye." },
  "Three squares of 6 cm leave 6 by 3; two squares of 3 cm leave nothing. So the HCF of 21 and 6 is 3.": {
    hi: "6 cm के तीन वर्ग काटने पर 6 × 3 बचता है; 3 cm के दो वर्ग काटने पर कुछ नहीं बचता। इसलिए 21 और 6 का HCF 3 है।",
    hg: "6 cm ke teen squares kaatne par 6 × 3 bachta hai; 3 cm ke do squares kaatne par kuch nahin bachta. Isliye 21 aur 6 ka HCF 3 hai." },
  "What do we get if the two sides have no common factor except 1?": {
    hi: "अगर दोनों भुजाओं का 1 के सिवा कोई सार्व गुणनखंड न हो, तो क्या मिलेगा?",
    hg: "Agar dono sides ka 1 ke siva koi common factor na ho, to kya milega?" },
  "The cutting goes on until the last squares are of side 1 cm, so the HCF is 1.": {
    hi: "काटना तब तक चलता है जब तक आख़िरी वर्ग 1 cm भुजा के न हो जाएँ, इसलिए HCF 1 होता है।",
    hg: "Kaatna tab tak chalta hai jab tak aakhri squares 1 cm side ke na ho jaayein, isliye HCF 1 hota hai." },
};
