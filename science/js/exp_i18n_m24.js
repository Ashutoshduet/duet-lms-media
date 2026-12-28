// Hindi and Hinglish text for maths batch 24, keyed by the English sentence (same spoken style as exp_i18n_m23.js).
// Lines that are only maths (numbers and symbols) are not listed: they read the same in every language.
export const DICT_M24 = {
  // ---------------------------------------------------------------- labels
  "1: neither prime nor composite": { hi: "1: न अभाज्य, न भाज्य", hg: "1: na prime, na composite" },
  "15 primes from 1 to 50": { hi: "1 से 50 तक 15 अभाज्य संख्याएँ", hg: "1 se 50 tak 15 prime numbers" },
  "beyond 50": { hi: "50 से आगे", hg: "50 se aage" },
  "Similar triangles: 2 : 4 = 1 : 2": { hi: "समरूप त्रिभुज: 2 : 4 = 1 : 2", hg: "Similar triangles: 2 : 4 = 1 : 2" },
  "Same point as the knot": { hi: "वही बिंदु जहाँ गाँठ है", hg: "Wahi point jahan gaanth hai" },
  "Sieve of Eratosthenes": { hi: "इरैटोस्थनीज़ की छलनी (Sieve of Eratosthenes)", hg: "Sieve of Eratosthenes (Eratosthenes ki chhalni)" },
  "Section formula": { hi: "विभाजन सूत्र (section formula)", hg: "Section formula (vibhajan sootra)" },
  "Prime numbers with a sieve": { hi: "छलनी से अभाज्य संख्याएँ (prime numbers)", hg: "Chhalni se prime numbers (abhajya sankhyayen)" },
  // ---------------------------------------------------------------- Class 6: Sieve of Eratosthenes
  "The Sieve of Eratosthenes: finding the primes up to 50 with number tiles": {
    hi: "इरैटोस्थनीज़ की छलनी: संख्या टाइलों से 50 तक की अभाज्य संख्याएँ खोजना",
    hg: "Eratosthenes ki chhalni: number tiles se 50 tak ke primes khojna" },
  "To find all the prime numbers from 1 to 50 by pushing down the multiples of 2, 3, 5 and 7 on a board of number tiles, the way Eratosthenes did more than 2,000 years ago.": {
    hi: "संख्या टाइलों के बोर्ड पर 2, 3, 5 और 7 के गुणजों (multiples) को नीचे दबाकर 1 से 50 तक की सारी अभाज्य संख्याएँ (prime numbers) खोजना, जैसे इरैटोस्थनीज़ ने 2,000 से भी ज़्यादा साल पहले किया था।",
    hg: "Number tiles ke board par 2, 3, 5 aur 7 ke multiples ko neeche dabakar 1 se 50 tak ke saare prime numbers khojna, jaise Eratosthenes ne 2,000 se bhi zyada saal pehle kiya tha." },
  "Look at the board of tiles from 1 to 50. 1 has only one factor, itself, so turn tile 1 grey.": {
    hi: "1 से 50 तक की टाइलों वाला बोर्ड देखिए। 1 का सिर्फ़ एक ही गुणनखंड (factor) है, ख़ुद 1, इसलिए टाइल 1 को ग्रे कर दीजिए।",
    hg: "1 se 50 tak ki tiles wala board dekhiye. 1 ka sirf ek hi factor hai, khud 1, isliye tile 1 ko grey kar dijiye." },
  "Tile 1 goes down. 1 is neither prime nor composite, because a prime has exactly two factors: 1 and itself.": {
    hi: "टाइल 1 नीचे चली जाती है। 1 न अभाज्य है न भाज्य (composite), क्योंकि अभाज्य संख्या के ठीक दो गुणनखंड होते हैं: 1 और वह संख्या ख़ुद।",
    hg: "Tile 1 neeche chali jaati hai. 1 na prime hai na composite, kyunki prime number ke theek do factors hote hain: 1 aur woh number khud." },
  "2 is the first prime. Ring tile 2, then push down every multiple of 2 after it: 4, 6, 8 and so on up to 50.": {
    hi: "2 पहली अभाज्य संख्या है। टाइल 2 पर घेरा बनाइए, फिर उसके बाद 2 के हर गुणज को नीचे दबाइए: 4, 6, 8, ऐसे ही 50 तक।",
    hg: "2 pehla prime hai. Tile 2 par ghera banaiye, phir uske baad 2 ke har multiple ko neeche dabaiye: 4, 6, 8, aise hi 50 tak." },
  "24 tiles go down with a blue cross. Every even number after 2 has 2 as a factor, so none of them is prime.": {
    hi: "24 टाइलें नीले क्रॉस के साथ नीचे चली जाती हैं। 2 के बाद हर सम संख्या (even number) का एक गुणनखंड 2 है, इसलिए उनमें से कोई भी अभाज्य नहीं है।",
    hg: "24 tiles neele cross ke saath neeche chali jaati hain. 2 ke baad har even number ka ek factor 2 hai, isliye unmein se koi bhi prime nahin hai." },
  "The next tile still standing is 3. Ring it, then push down the multiples of 3 that are still standing.": {
    hi: "अब जो अगली टाइल खड़ी है वह 3 है। उस पर घेरा बनाइए, फिर 3 के जो गुणज अभी खड़े हैं उन्हें नीचे दबाइए।",
    hg: "Ab jo agli tile khadi hai woh 3 hai. Us par ghera banaiye, phir 3 ke jo multiples abhi khade hain unhein neeche dabaiye." },
  "6, 12 and 18 were already down, because they are also multiples of 2. Only 7 more tiles go down in orange: 9, 15, 21, 27, 33, 39 and 45.": {
    hi: "6, 12 और 18 पहले से नीचे थीं, क्योंकि वे 2 के भी गुणज हैं। सिर्फ़ 7 और टाइलें नारंगी रंग में नीचे जाती हैं: 9, 15, 21, 27, 33, 39 और 45।",
    hg: "6, 12 aur 18 pehle se neeche thin, kyunki woh 2 ke bhi multiples hain. Sirf 7 aur tiles orange rang mein neeche jaati hain: 9, 15, 21, 27, 33, 39 aur 45." },
  "The next tile standing is 5. Ring it and push down its multiples that are left. Then do the same with 7.": {
    hi: "अगली खड़ी टाइल 5 है। उस पर घेरा बनाइए और उसके बचे हुए गुणज नीचे दबाइए। फिर 7 के साथ भी ऐसा ही कीजिए।",
    hg: "Agli khadi tile 5 hai. Us par ghera banaiye aur uske bache hue multiples neeche dabaiye. Phir 7 ke saath bhi aisa hi kijiye." },
  "5 pushes down only 25 and 35, and 7 pushes down only 49. All their other multiples had already gone down with a smaller factor.": {
    hi: "5 सिर्फ़ 25 और 35 को नीचे दबाता है, और 7 सिर्फ़ 49 को। उनके बाक़ी सारे गुणज किसी छोटे गुणनखंड के साथ पहले ही नीचे जा चुके थे।",
    hg: "5 sirf 25 aur 35 ko neeche dabata hai, aur 7 sirf 49 ko. Unke baaki saare multiples kisi chhote factor ke saath pehle hi neeche ja chuke the." },
  "The next tile standing is 11. Are any multiples of 11 still standing? Then ring every tile that is still standing.": {
    hi: "अगली खड़ी टाइल 11 है। क्या 11 का कोई गुणज अभी भी खड़ा है? फिर जो भी टाइल अभी खड़ी है, हर एक पर घेरा बनाइए।",
    hg: "Agli khadi tile 11 hai. Kya 11 ka koi multiple abhi bhi khada hai? Phir jo bhi tile abhi khadi hai, har ek par ghera banaiye." },
  "22, 33 and 44 are already down, and 11 × 11 = 121 is more than 50, so nothing is left to cross. The 15 tiles still standing are the primes from 1 to 50. 2 is the only even prime.": {
    hi: "22, 33 और 44 पहले से नीचे हैं, और 11 × 11 = 121 है जो 50 से ज़्यादा है, इसलिए काटने को कुछ नहीं बचा। जो 15 टाइलें अभी खड़ी हैं, वही 1 से 50 तक की अभाज्य संख्याएँ हैं। 2 अकेली सम अभाज्य संख्या है।",
    hg: "22, 33 aur 44 pehle se neeche hain, aur 11 × 11 = 121 hai jo 50 se zyada hai, isliye kaatne ko kuch nahin bacha. Jo 15 tiles abhi khadi hain, wahi 1 se 50 tak ke primes hain. 2 akela even prime hai." },
  "A composite number up to 50 always has a factor of 7 or less, since 11 × 11 = 121. So the multiples of 2, 3, 5 and 7 remove them all.": {
    hi: "50 तक की हर भाज्य संख्या का कोई गुणनखंड 7 या उससे छोटा होता है, क्योंकि 11 × 11 = 121। इसलिए 2, 3, 5 और 7 के गुणज सबको हटा देते हैं।",
    hg: "50 tak ke har composite number ka koi factor 7 ya usse chhota hota hai, kyunki 11 × 11 = 121. Isliye 2, 3, 5 aur 7 ke multiples sabko hata dete hain." },
  "2 pushed down 24 tiles, 3 pushed down 7, 5 pushed down 2 and 7 pushed down 1. With tile 1, that is 35 tiles down and 15 tiles left standing.": {
    hi: "2 ने 24 टाइलें नीचे कीं, 3 ने 7, 5 ने 2 और 7 ने 1। टाइल 1 को मिलाकर 35 टाइलें नीचे गईं और 15 टाइलें खड़ी रहीं।",
    hg: "2 ne 24 tiles neeche kin, 3 ne 7, 5 ne 2 aur 7 ne 1. Tile 1 ko milakar 35 tiles neeche gayin aur 15 tiles khadi rahin." },
  "Crossing out the multiples of each prime in turn leaves only the primes. There are 15 primes from 1 to 50: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43 and 47. 1 is neither prime nor composite, and 2 is the only even prime.": {
    hi: "हर अभाज्य संख्या के गुणजों को बारी-बारी से काटने पर सिर्फ़ अभाज्य संख्याएँ बचती हैं। 1 से 50 तक 15 अभाज्य संख्याएँ हैं: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43 और 47। 1 न अभाज्य है न भाज्य, और 2 अकेली सम अभाज्य संख्या है।",
    hg: "Har prime ke multiples ko baari-baari se kaatne par sirf primes bachte hain. 1 se 50 tak 15 primes hain: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43 aur 47. 1 na prime hai na composite, aur 2 akela even prime hai." },
  "Keep the small tiles away from very young children, and put them back in their box after the activity.": {
    hi: "छोटी टाइलों को बहुत छोटे बच्चों से दूर रखिए, और गतिविधि के बाद उन्हें उनके डिब्बे में वापस रख दीजिए।",
    hg: "Chhoti tiles ko bahut chhote bachchon se door rakhiye, aur activity ke baad unhein unke dibbe mein wapas rakh dijiye." },
  "Why do we not need to cross the multiples of 11 on a board up to 50?": {
    hi: "50 तक के बोर्ड पर 11 के गुणज काटने की ज़रूरत क्यों नहीं पड़ती?",
    hg: "50 tak ke board par 11 ke multiples kaatne ki zaroorat kyon nahin padti?" },
  "Its smaller multiples 22, 33 and 44 are already crossed by 2 or 3, and 11 × 11 = 121 is beyond 50.": {
    hi: "उसके छोटे गुणज 22, 33 और 44 पहले ही 2 या 3 से कट चुके हैं, और 11 × 11 = 121 तो 50 से आगे है।",
    hg: "Uske chhote multiples 22, 33 aur 44 pehle hi 2 ya 3 se kat chuke hain, aur 11 × 11 = 121 to 50 se aage hai." },
  "Find two pairs of primes from the board that differ by 2.": {
    hi: "बोर्ड से अभाज्य संख्याओं के ऐसे दो जोड़े खोजिए जिनमें 2 का अंतर हो।",
    hg: "Board se primes ke aise do jode khojiye jinmein 2 ka antar ho." },
  "3 and 5, 5 and 7, 11 and 13, 17 and 19, 29 and 31, 41 and 43. These are called twin primes.": {
    hi: "3 और 5, 5 और 7, 11 और 13, 17 और 19, 29 और 31, 41 और 43। इन्हें जुड़वाँ अभाज्य (twin primes) कहते हैं।",
    hg: "3 aur 5, 5 aur 7, 11 aur 13, 17 aur 19, 29 aur 31, 41 aur 43. Inhein twin primes (judwan abhajya) kehte hain." },
  "Up to 100, which primes would you need to cross out multiples of?": {
    hi: "100 तक के लिए किन अभाज्य संख्याओं के गुणज काटने पड़ेंगे?",
    hg: "100 tak ke liye kin primes ke multiples kaatne padenge?" },
  "Only 2, 3, 5 and 7, because 11 × 11 = 121 is more than 100.": {
    hi: "सिर्फ़ 2, 3, 5 और 7 के, क्योंकि 11 × 11 = 121 है जो 100 से ज़्यादा है।",
    hg: "Sirf 2, 3, 5 aur 7 ke, kyunki 11 × 11 = 121 hai jo 100 se zyada hai." },
  // ---------------------------------------------------------------- Class 10: section formula
  "A string between two pegs on a grid: dividing it in the ratio 1 : 2 with the section formula": {
    hi: "ग्रिड पर दो खूँटियों के बीच डोरी: विभाजन सूत्र से उसे 1 : 2 के अनुपात में बाँटना",
    hg: "Grid par do khoontiyon ke beech dori: section formula se use 1 : 2 ke ratio mein baantna" },
  "To divide a string stretched from A(1, 1) to B(7, 4) on a coordinate pegboard into three equal parts, read the point that divides it in the ratio 1 : 2, and check it with the section formula.": {
    hi: "निर्देशांक (coordinate) पेगबोर्ड पर A(1, 1) से B(7, 4) तक तनी डोरी को तीन बराबर भागों में बाँटना, उस बिंदु को पढ़ना जो उसे 1 : 2 के अनुपात में बाँटता है, और विभाजन सूत्र (section formula) से उसकी जाँच करना।",
    hg: "Coordinate pegboard par A(1, 1) se B(7, 4) tak tani dori ko teen barabar bhaagon mein baantna, us point ko padhna jo use 1 : 2 ke ratio mein baantta hai, aur section formula se uski jaanch karna." },
  "Fix a peg at A(1, 1) and another at B(7, 4) on the pegboard, and stretch a string from A to B.": {
    hi: "पेगबोर्ड पर A(1, 1) पर एक खूँटी लगाइए और B(7, 4) पर दूसरी, और A से B तक एक डोरी तान दीजिए।",
    hg: "Pegboard par A(1, 1) par ek khoonti lagaiye aur B(7, 4) par doosri, aur A se B tak ek dori taan dijiye." },
  "The string makes the line segment AB, which rises 3 units while it goes 6 units to the right.": {
    hi: "डोरी रेखाखंड (line segment) AB बनाती है, जो दाईं ओर 6 इकाई चलते हुए 3 इकाई ऊपर उठता है।",
    hg: "Dori line segment AB banati hai, jo right ki taraf 6 units chalte hue 3 units upar uthta hai." },
  "The string has two knots that cut it into three equal parts. Call the knot nearer A, P, and the other knot, Q.": {
    hi: "डोरी पर दो गाँठें हैं जो उसे तीन बराबर भागों में बाँटती हैं। A के पास वाली गाँठ को P कहिए, और दूसरी को Q।",
    hg: "Dori par do gaanthen hain jo use teen barabar bhaagon mein baantti hain. A ke paas wali gaanth ko P kahiye, aur doosri ko Q." },
  "P sits at (3, 2) and Q at (5, 3). AP is one part and PB is two parts, so P divides AB in the ratio 1 : 2. Q divides it in the ratio 2 : 1.": {
    hi: "P बिंदु (3, 2) पर है और Q बिंदु (5, 3) पर। AP एक भाग है और PB दो भाग, इसलिए P, AB को 1 : 2 के अनुपात में बाँटता है। Q उसे 2 : 1 के अनुपात में बाँटता है।",
    hg: "P point (3, 2) par hai aur Q point (5, 3) par. AP ek bhaag hai aur PB do bhaag, isliye P, AB ko 1 : 2 ke ratio mein baantta hai. Q use 2 : 1 ke ratio mein baantta hai." },
  "Draw steps under the string from A to P and from P to B: first along the x-axis, then straight up.": {
    hi: "डोरी के नीचे A से P तक और P से B तक सीढ़ियाँ बनाइए: पहले x-अक्ष (x-axis) की दिशा में, फिर सीधे ऊपर।",
    hg: "Dori ke neeche A se P tak aur P se B tak seedhiyan banaiye: pehle x-axis ki disha mein, phir seedhe upar." },
  "From A to P the string goes 2 across and 1 up. From P to B it goes 4 across and 2 up, exactly double. The two step triangles are similar, with sides in the ratio 1 : 2.": {
    hi: "A से P तक डोरी 2 आगे और 1 ऊपर जाती है। P से B तक वह 4 आगे और 2 ऊपर जाती है, ठीक दुगुना। सीढ़ी वाले दोनों त्रिभुज समरूप (similar) हैं, उनकी भुजाएँ 1 : 2 के अनुपात में हैं।",
    hg: "A se P tak dori 2 aage aur 1 upar jaati hai. P se B tak woh 4 aage aur 2 upar jaati hai, theek double. Seedhi wale dono triangles similar hain, unki sides 1 : 2 ke ratio mein hain." },
  "The string has the same slope all along, so the two triangles have the same angles. Similar triangles have their sides in the same ratio as AP to PB.": {
    hi: "डोरी का ढलान पूरे रास्ते एक जैसा है, इसलिए दोनों त्रिभुजों के कोण बराबर हैं। समरूप त्रिभुजों की भुजाएँ उसी अनुपात में होती हैं जिसमें AP और PB हैं।",
    hg: "Dori ka dhalaan (slope) poore raaste ek jaisa hai, isliye dono triangles ke angles barabar hain. Similar triangles ki sides usi ratio mein hoti hain jismein AP aur PB hain." },
  "Now find P with the section formula, using the ratio 1 : 2 and the points A(1, 1) and B(7, 4).": {
    hi: "अब विभाजन सूत्र से P निकालिए, अनुपात 1 : 2 और बिंदु A(1, 1) और B(7, 4) लेकर।",
    hg: "Ab section formula se P nikaliye, ratio 1 : 2 aur points A(1, 1) aur B(7, 4) lekar." },
  "x is 1 × 7 plus 2 × 1, divided by 3, which is 3. y is 1 × 4 plus 2 × 1, divided by 3, which is 2. The formula gives P(3, 2), the same point as the knot.": {
    hi: "x बराबर 1 × 7 जमा 2 × 1, भाग 3, यानी 3। y बराबर 1 × 4 जमा 2 × 1, भाग 3, यानी 2। सूत्र से P(3, 2) मिलता है, ठीक वही बिंदु जहाँ गाँठ है।",
    hg: "x barabar 1 × 7 plus 2 × 1, divided by 3, yaani 3. y barabar 1 × 4 plus 2 × 1, divided by 3, yaani 2. Formula se P(3, 2) milta hai, theek wahi point jahan gaanth hai." },
  "Find the mid-point M of AB: fold the string in half, or use the section formula with the ratio 1 : 1.": {
    hi: "AB का मध्य-बिंदु (mid-point) M निकालिए: डोरी को आधा मोड़िए, या अनुपात 1 : 1 लेकर विभाजन सूत्र लगाइए।",
    hg: "AB ka mid-point M nikaliye: dori ko aadha modiye, ya ratio 1 : 1 lekar section formula lagaiye." },
  "The middle of the string is at (4, 2.5), between P and Q. With the ratio 1 : 1 the section formula becomes the mid-point formula: the average of the x-coordinates and the average of the y-coordinates.": {
    hi: "डोरी का बीच (4, 2.5) पर है, P और Q के बीच में। अनुपात 1 : 1 पर विभाजन सूत्र मध्य-बिंदु सूत्र बन जाता है: x-निर्देशांकों का औसत और y-निर्देशांकों का औसत।",
    hg: "Dori ka beech (4, 2.5) par hai, P aur Q ke beech mein. Ratio 1 : 1 par section formula mid-point formula ban jaata hai: x-coordinates ka average aur y-coordinates ka average." },
  "The knots fell at P(3, 2) and Q(5, 3) and the middle of the string at M(4, 2.5). The steps under AP were 2 and 1, and under PB they were 4 and 2.": {
    hi: "गाँठें P(3, 2) और Q(5, 3) पर आईं और डोरी का बीच M(4, 2.5) पर। AP के नीचे सीढ़ियाँ 2 और 1 थीं, और PB के नीचे 4 और 2।",
    hg: "Gaanthen P(3, 2) aur Q(5, 3) par aayin aur dori ka beech M(4, 2.5) par. AP ke neeche seedhiyan 2 aur 1 thin, aur PB ke neeche 4 aur 2." },
  "The point that divides the segment from (x₁, y₁) to (x₂, y₂) in the ratio m₁ : m₂ is found with the section formula. For A(1, 1), B(7, 4) and the ratio 1 : 2 it gives P(3, 2), exactly where the knot is. For the ratio 1 : 1 it gives the mid-point.": {
    hi: "(x₁, y₁) से (x₂, y₂) तक के रेखाखंड को m₁ : m₂ के अनुपात में बाँटने वाला बिंदु विभाजन सूत्र से मिलता है। A(1, 1), B(7, 4) और अनुपात 1 : 2 के लिए यह P(3, 2) देता है, ठीक वहीं जहाँ गाँठ है। अनुपात 1 : 1 के लिए यह मध्य-बिंदु देता है।",
    hg: "(x₁, y₁) se (x₂, y₂) tak ke line segment ko m₁ : m₂ ke ratio mein baantne wala point section formula se milta hai. A(1, 1), B(7, 4) aur ratio 1 : 2 ke liye yeh P(3, 2) deta hai, theek wahin jahan gaanth hai. Ratio 1 : 1 ke liye yeh mid-point deta hai." },
  "Push the pegs in gently with your palm, not your thumb, and keep the string short so nobody trips over it.": {
    hi: "खूँटियों को अँगूठे से नहीं, हथेली से धीरे से दबाइए, और डोरी छोटी रखिए ताकि कोई उसमें उलझकर न गिरे।",
    hg: "Khoontiyon ko angoothe se nahin, hatheli se dheere se dabaiye, aur dori chhoti rakhiye taaki koi usmein ulajhkar na gire." },
  "Find the point that divides the segment from A(1, 1) to B(7, 4) in the ratio 2 : 1.": {
    hi: "A(1, 1) से B(7, 4) तक के रेखाखंड को 2 : 1 के अनुपात में बाँटने वाला बिंदु निकालिए।",
    hg: "A(1, 1) se B(7, 4) tak ke line segment ko 2 : 1 ke ratio mein baantne wala point nikaliye." },
  "x = (2 × 7 + 1 × 1)/3 = 5 and y = (2 × 4 + 1 × 1)/3 = 3, so the point is Q(5, 3).": {
    hi: "x = (2 × 7 + 1 × 1)/3 = 5 और y = (2 × 4 + 1 × 1)/3 = 3, इसलिए बिंदु Q(5, 3) है।",
    hg: "x = (2 × 7 + 1 × 1)/3 = 5 aur y = (2 × 4 + 1 × 1)/3 = 3, isliye point Q(5, 3) hai." },
  "What are the coordinates of the mid-point of (2, 6) and (8, 2)?": {
    hi: "(2, 6) और (8, 2) के मध्य-बिंदु के निर्देशांक क्या हैं?",
    hg: "(2, 6) aur (8, 2) ke mid-point ke coordinates kya hain?" },
  "Why are the two step triangles under the string similar?": {
    hi: "डोरी के नीचे के सीढ़ी वाले दोनों त्रिभुज समरूप क्यों हैं?",
    hg: "Dori ke neeche ke seedhi wale dono triangles similar kyon hain?" },
  "Their angles are equal: both have a right angle, and the string makes the same angle with the horizontal step in both.": {
    hi: "उनके कोण बराबर हैं: दोनों में एक समकोण है, और दोनों में डोरी क्षैतिज सीढ़ी के साथ एक जैसा कोण बनाती है।",
    hg: "Unke angles barabar hain: dono mein ek right angle hai, aur dono mein dori horizontal seedhi ke saath ek jaisa angle banati hai." },
};
