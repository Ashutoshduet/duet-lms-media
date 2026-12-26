// Hindi and Hinglish text for maths batch 23, keyed by the English sentence (same spoken style as exp_i18n_m22.js).
// Lines that are only maths (numbers and symbols) are not listed: they read the same in every language.
export const DICT_M23 = {
  // ---------------------------------------------------------------- labels
  "Make": { hi: "बनाइए:", hg: "Banaiye:" },
  "too small": { hi: "कम पड़ा", hg: "kam pada" },
  "too big": { hi: "ज़्यादा हो गया", hg: "zyada ho gaya" },
  "No staircase makes 8": { hi: "कोई भी सीढ़ी 8 नहीं बनाती", hg: "Koi bhi seedhi 8 nahin banati" },
  "No staircase makes 16": { hi: "कोई भी सीढ़ी 16 नहीं बनाती", hg: "Koi bhi seedhi 16 nahin banati" },
  "A is fuller": { hi: "A ज़्यादा भरा है", hg: "A zyada bhara hai" },
  "Now both are 75% full": { hi: "अब दोनों 75% भरे हैं", hg: "Ab dono 75% bhare hain" },
  "Sums of consecutive numbers": { hi: "क्रमागत संख्याओं (consecutive numbers) के योग", hg: "Consecutive numbers ke sum (kramagat sankhyaon ka yog)" },
  "Percentage": { hi: "प्रतिशत (percentage)", hg: "Percentage (pratishat)" },
  // ---------------------------------------------------------------- Class 8: staircases of cubes
  "Staircases of cubes: which numbers are sums of consecutive numbers?": {
    hi: "घनों की सीढ़ियाँ: कौन-सी संख्याएँ क्रमागत संख्याओं का योग हैं?",
    hg: "Cubes ki seedhiyan: kaun-si numbers consecutive numbers ka sum hain?" },
  "To build staircases of cube towers that grow by one cube at a time, find which numbers can be written as a sum of consecutive numbers, and find the numbers that never can.": {
    hi: "घनों के टावरों से ऐसी सीढ़ियाँ बनाना जो हर बार एक घन से बढ़ती हैं, पता करना कि कौन-सी संख्याएँ क्रमागत संख्याओं (consecutive numbers) के योग के रूप में लिखी जा सकती हैं, और वे संख्याएँ खोजना जो कभी नहीं लिखी जा सकतीं।",
    hg: "Cubes ke towers se aisi seedhiyan banana jo har baar ek cube se badhti hain, pata karna ki kaun-si numbers consecutive numbers ke sum ke roop mein likhi ja sakti hain, aur woh numbers khojna jo kabhi nahin likhi ja saktin." },
  "Make 7 as a sum of two consecutive numbers. Build a tower of 3 cubes and, next to it, a tower of 4 cubes.": {
    hi: "7 को दो क्रमागत संख्याओं के योग के रूप में बनाइए। 3 घनों का एक टावर बनाइए और उसके बगल में 4 घनों का टावर।",
    hg: "7 ko do consecutive numbers ke sum ke roop mein banaiye. 3 cubes ka ek tower banaiye aur uske bagal mein 4 cubes ka tower." },
  "The two towers make a staircase of 7 cubes. 3 and 4 are consecutive numbers, so 7 = 3 + 4.": {
    hi: "दोनों टावर मिलकर 7 घनों की सीढ़ी बनाते हैं। 3 और 4 क्रमागत संख्याएँ हैं, इसलिए 7 = 3 + 4।",
    hg: "Dono towers milkar 7 cubes ki seedhi banate hain. 3 aur 4 consecutive numbers hain, isliye 7 = 3 + 4." },
  "Now build 9 and 11 with two towers each, the second tower one cube taller than the first.": {
    hi: "अब 9 और 11 को दो-दो टावरों से बनाइए, दूसरा टावर पहले से एक घन ऊँचा हो।",
    hg: "Ab 9 aur 11 ko do-do towers se banaiye, doosra tower pehle se ek cube ooncha ho." },
  "9 = 4 + 5 and 11 = 5 + 6. Two towers of n and n + 1 cubes always make 2n + 1, so every odd number is a sum of two consecutive numbers.": {
    hi: "9 = 4 + 5 और 11 = 5 + 6। n और n + 1 घनों के दो टावर हमेशा 2n + 1 बनाते हैं, इसलिए हर विषम संख्या (odd number) दो क्रमागत संख्याओं का योग है।",
    hg: "9 = 4 + 5 aur 11 = 5 + 6. n aur n + 1 cubes ke do towers hamesha 2n + 1 banate hain, isliye har odd number do consecutive numbers ka sum hai." },
  "The two towers have the same n cubes each and one extra cube, and a number that is double a number plus 1 is odd.": {
    hi: "दोनों टावरों में n-n घन बराबर हैं और एक घन अलग से है, और किसी संख्या का दुगुना जमा 1 हमेशा विषम होता है।",
    hg: "Dono towers mein n-n cubes barabar hain aur ek cube alag se hai, aur kisi number ka double plus 1 hamesha odd hota hai." },
  "Can even numbers be made too? Clear the table, then build 10 with four towers and 12 with three towers.": {
    hi: "क्या सम संख्याएँ (even numbers) भी बन सकती हैं? टेबल खाली कीजिए, फिर 10 को चार टावरों से और 12 को तीन टावरों से बनाइए।",
    hg: "Kya even numbers bhi ban sakti hain? Table khaali kijiye, phir 10 ko chaar towers se aur 12 ko teen towers se banaiye." },
  "10 = 1 + 2 + 3 + 4 and 12 = 3 + 4 + 5. Some even numbers can be made, but they need three or more towers.": {
    hi: "10 = 1 + 2 + 3 + 4 और 12 = 3 + 4 + 5। कुछ सम संख्याएँ बन जाती हैं, पर उनके लिए तीन या ज़्यादा टावर चाहिए।",
    hg: "10 = 1 + 2 + 3 + 4 aur 12 = 3 + 4 + 5. Kuch even numbers ban jaati hain, par unke liye teen ya zyada towers chahiye." },
  "Make 15 in as many ways as you can: with two towers, with three towers and with five towers.": {
    hi: "15 को जितने तरीकों से हो सके बनाइए: दो टावरों से, तीन टावरों से और पाँच टावरों से।",
    hg: "15 ko jitne tareekon se ho sake banaiye: do towers se, teen towers se aur paanch towers se." },
  "15 = 7 + 8 = 4 + 5 + 6 = 1 + 2 + 3 + 4 + 5. The same number can be a sum of consecutive numbers in three different ways.": {
    hi: "15 = 7 + 8 = 4 + 5 + 6 = 1 + 2 + 3 + 4 + 5। एक ही संख्या तीन अलग-अलग तरीकों से क्रमागत संख्याओं का योग बन सकती है।",
    hg: "15 = 7 + 8 = 4 + 5 + 6 = 1 + 2 + 3 + 4 + 5. Ek hi number teen alag-alag tareekon se consecutive numbers ka sum ban sakta hai." },
  "Now try to make 8. Try two towers, three towers and four towers, starting at different heights.": {
    hi: "अब 8 बनाकर देखिए। दो, तीन और चार टावर आज़माइए, अलग-अलग ऊँचाई से शुरू करके।",
    hg: "Ab 8 banakar dekhiye. Do, teen aur chaar towers aazmaiye, alag-alag oonchai se shuru karke." },
  "Two towers give 7 or 9, three towers give 6 or 9, and four towers give at least 10. No staircase of consecutive towers makes 8.": {
    hi: "दो टावरों से 7 या 9 बनता है, तीन टावरों से 6 या 9, और चार टावरों से कम से कम 10। क्रमागत टावरों की कोई भी सीढ़ी 8 नहीं बनाती।",
    hg: "Do towers se 7 ya 9 banta hai, teen towers se 6 ya 9, aur chaar towers se kam se kam 10. Consecutive towers ki koi bhi seedhi 8 nahin banati." },
  "Try 16 in the same way. Then look at the numbers that could not be made: 2, 4, 8 and 16.": {
    hi: "इसी तरह 16 बनाकर देखिए। फिर उन संख्याओं को देखिए जो नहीं बन पाईं: 2, 4, 8 और 16।",
    hg: "Isi tarah 16 banakar dekhiye. Phir un numbers ko dekhiye jo nahin ban paayin: 2, 4, 8 aur 16." },
  "16 cannot be made either. 2, 4, 8 and 16 are all powers of 2, made only by doubling. Every number that is not a power of 2 can be built as a staircase of consecutive towers.": {
    hi: "16 भी नहीं बनता। 2, 4, 8 और 16 सब 2 की घातें (powers of 2) हैं, जो सिर्फ़ दुगुना करते जाने से बनती हैं। जो संख्या 2 की घात नहीं है, वह क्रमागत टावरों की सीढ़ी से बन सकती है।",
    hg: "16 bhi nahin banta. 2, 4, 8 aur 16 sab powers of 2 (2 ki ghaatein) hain, jo sirf double karte jaane se banti hain. Jo number 2 ki power nahin hai, woh consecutive towers ki seedhi se ban sakta hai." },
  "A sum of consecutive numbers always has an odd factor bigger than 1 hidden in it, and the powers of 2 have no odd factor except 1.": {
    hi: "क्रमागत संख्याओं के योग में हमेशा 1 से बड़ा कोई विषम गुणनखंड (odd factor) छिपा होता है, और 2 की घातों का 1 के सिवा कोई विषम गुणनखंड नहीं होता।",
    hg: "Consecutive numbers ke sum mein hamesha 1 se bada koi odd factor chhupa hota hai, aur powers of 2 ka 1 ke siva koi odd factor nahin hota." },
  "7, 9 and 11 were made with two towers, 10 with four towers, 12 with three towers and 15 in three ways. No staircase made 8 or 16.": {
    hi: "7, 9 और 11 दो टावरों से बने, 10 चार टावरों से, 12 तीन टावरों से और 15 तीन तरीकों से। कोई भी सीढ़ी 8 या 16 नहीं बना पाई।",
    hg: "7, 9 aur 11 do towers se bane, 10 chaar towers se, 12 teen towers se aur 15 teen tareekon se. Koi bhi seedhi 8 ya 16 nahin bana paayi." },
  "Every odd number is a sum of two consecutive numbers, and many even numbers are sums of three or more. The numbers that can never be written as a sum of consecutive numbers are the powers of 2: 2, 4, 8, 16 and so on.": {
    hi: "हर विषम संख्या दो क्रमागत संख्याओं का योग है, और कई सम संख्याएँ तीन या ज़्यादा क्रमागत संख्याओं का योग हैं। जो संख्याएँ कभी भी क्रमागत संख्याओं के योग के रूप में नहीं लिखी जा सकतीं, वे 2 की घातें हैं: 2, 4, 8, 16 और आगे।",
    hg: "Har odd number do consecutive numbers ka sum hai, aur kai even numbers teen ya zyada consecutive numbers ka sum hain. Jo numbers kabhi bhi consecutive numbers ke sum ke roop mein nahin likhi ja saktin, woh powers of 2 hain: 2, 4, 8, 16 aur aage." },
  "Build the towers on a flat table and keep the cubes in a box when you finish, so nobody steps on them.": {
    hi: "टावर समतल टेबल पर बनाइए और काम खत्म होने पर घन डिब्बे में रख दीजिए, ताकि किसी का पैर उन पर न पड़े।",
    hg: "Towers samtal table par banaiye aur kaam khatam hone par cubes dabbe mein rakh dijiye, taaki kisi ka pair un par na pade." },
  "Write 21 as a sum of consecutive numbers in two ways.": { hi: "21 को दो तरीकों से क्रमागत संख्याओं के योग के रूप में लिखिए।", hg: "21 ko do tareekon se consecutive numbers ke sum ke roop mein likhiye." },
  "21 = 10 + 11 and 21 = 6 + 7 + 8. Also 21 = 1 + 2 + 3 + 4 + 5 + 6.": { hi: "21 = 10 + 11 और 21 = 6 + 7 + 8। साथ ही 21 = 1 + 2 + 3 + 4 + 5 + 6।", hg: "21 = 10 + 11 aur 21 = 6 + 7 + 8. Saath hi 21 = 1 + 2 + 3 + 4 + 5 + 6." },
  "Can 32 be written as a sum of consecutive numbers?": { hi: "क्या 32 को क्रमागत संख्याओं के योग के रूप में लिखा जा सकता है?", hg: "Kya 32 ko consecutive numbers ke sum ke roop mein likha ja sakta hai?" },
  "No. 32 is 2 × 2 × 2 × 2 × 2, a power of 2.": { hi: "नहीं। 32 = 2 × 2 × 2 × 2 × 2, यह 2 की घात है।", hg: "Nahin. 32 = 2 × 2 × 2 × 2 × 2, yeh 2 ki power hai." },
  "Why does a sum of three consecutive numbers always divide by 3?": { hi: "तीन क्रमागत संख्याओं का योग हमेशा 3 से क्यों विभाजित होता है?", hg: "Teen consecutive numbers ka sum hamesha 3 se divide kyon hota hai?" },
  "(n − 1) + n + (n + 1) = 3n: the extra cube in the tallest tower fills the gap in the shortest, leaving three towers of n.": {
    hi: "(n − 1) + n + (n + 1) = 3n: सबसे ऊँचे टावर का एक्स्ट्रा घन सबसे छोटे टावर की कमी पूरी कर देता है, और n-n घनों के तीन टावर बचते हैं।",
    hg: "(n − 1) + n + (n + 1) = 3n: sabse oonche tower ka extra cube sabse chhote tower ki kami poori kar deta hai, aur n-n cubes ke teen towers bachte hain." },
  // ---------------------------------------------------------------- Class 8: which glass is fuller?
  "Which glass is fuller? Comparing with percentages": { hi: "कौन-सा गिलास ज़्यादा भरा है? प्रतिशत से तुलना", hg: "Kaun-sa glass zyada bhara hai? Percentage se tulna" },
  "To pour juice into a 200 mL glass and a 300 mL glass, write each amount as a fraction of its glass and as a percentage, and find which glass is fuller.": {
    hi: "200 mL और 300 mL के गिलासों में जूस डालना, हर मात्रा को उसके गिलास की भिन्न (fraction) और प्रतिशत (percentage) के रूप में लिखना, और पता करना कि कौन-सा गिलास ज़्यादा भरा है।",
    hg: "200 mL aur 300 mL ke glasses mein juice daalna, har maatra ko uske glass ke fraction aur percentage ke roop mein likhna, aur pata karna ki kaun-sa glass zyada bhara hai." },
  "Percentages to compare parts of different wholes": { hi: "अलग-अलग पूर्ण (whole) के हिस्सों की तुलना प्रतिशत से", hg: "Alag-alag whole ke hisson ki tulna percentage se" },
  "Look at the two glasses. Glass A holds 200 mL and glass B holds 300 mL. Both are 10 cm tall and have a per cent scale from 0 to 100.": {
    hi: "दोनों गिलास देखिए। गिलास A में 200 mL आता है और गिलास B में 300 mL। दोनों 10 cm ऊँचे हैं और दोनों पर 0 से 100 तक प्रतिशत का स्केल है।",
    hg: "Dono glass dekhiye. Glass A mein 200 mL aata hai aur glass B mein 300 mL. Dono 10 cm oonche hain aur dono par 0 se 100 tak percent ka scale hai." },
  "A full glass is 100 per cent of that glass, whatever its size.": {
    hi: "भरा हुआ गिलास उस गिलास का 100 प्रतिशत होता है, चाहे वह किसी भी साइज़ का हो।",
    hg: "Bhara hua glass us glass ka 100 percent hota hai, chahe woh kisi bhi size ka ho." },
  "Pour 150 mL of juice into glass A. Write it as a fraction of the glass and read the scale.": {
    hi: "गिलास A में 150 mL जूस डालिए। इसे गिलास की भिन्न के रूप में लिखिए और स्केल पढ़िए।",
    hg: "Glass A mein 150 mL juice daaliye. Ise glass ke fraction ke roop mein likhiye aur scale padhiye." },
  "150 out of 200 is three quarters, which is 75 out of 100. The juice reaches the 75 mark: glass A is 75 per cent full.": {
    hi: "200 में से 150 यानी तीन-चौथाई, जो 100 में से 75 के बराबर है। जूस 75 के निशान तक पहुँचता है: गिलास A 75 प्रतिशत भरा है।",
    hg: "200 mein se 150 yaani teen-chauthai, jo 100 mein se 75 ke barabar hai. Juice 75 ke nishaan tak pahunchta hai: glass A 75 percent bhara hai." },
  "Pour 210 mL of juice into glass B and do the same.": { hi: "गिलास B में 210 mL जूस डालिए और यही कीजिए।", hg: "Glass B mein 210 mL juice daaliye aur yahi kijiye." },
  "210 out of 300 is 7 out of 10, which is 70 out of 100. Glass B is 70 per cent full.": {
    hi: "300 में से 210 यानी 10 में से 7, जो 100 में से 70 के बराबर है। गिलास B 70 प्रतिशत भरा है।",
    hg: "300 mein se 210 yaani 10 mein se 7, jo 100 mein se 70 ke barabar hai. Glass B 70 percent bhara hai." },
  "Glass B has more juice. Which glass is fuller?": { hi: "गिलास B में जूस ज़्यादा है। तो कौन-सा गिलास ज़्यादा भरा है?", hg: "Glass B mein juice zyada hai. To kaun-sa glass zyada bhara hai?" },
  "Glass A is fuller, even though it has less juice: 75 per cent is more than 70 per cent.": {
    hi: "गिलास A ज़्यादा भरा है, भले ही उसमें जूस कम है: 75 प्रतिशत, 70 प्रतिशत से ज़्यादा है।",
    hg: "Glass A zyada bhara hai, bhale hi usmein juice kam hai: 75 percent, 70 percent se zyada hai." },
  "The two glasses are different wholes. A percentage turns each part into a part of 100, so parts of different wholes can be compared fairly.": {
    hi: "दोनों गिलास अलग-अलग पूर्ण (whole) हैं। प्रतिशत हर हिस्से को 100 का हिस्सा बना देता है, इसलिए अलग-अलग पूर्ण के हिस्सों की सही तुलना हो पाती है।",
    hg: "Dono glass alag-alag whole hain. Percentage har hisse ko 100 ka hissa bana deta hai, isliye alag-alag whole ke hisson ki sahi tulna ho paati hai." },
  "How much more juice must go into glass B to make it 75 per cent full, like glass A? Find 75 per cent of 300 mL and pour.": {
    hi: "गिलास B को गिलास A की तरह 75 प्रतिशत भरने के लिए उसमें और कितना जूस डालना होगा? 300 mL का 75 प्रतिशत निकालिए और डालिए।",
    hg: "Glass B ko glass A ki tarah 75 percent bharne ke liye usmein aur kitna juice daalna hoga? 300 mL ka 75 percent nikaaliye aur daaliye." },
  "75 per cent of 300 mL is 225 mL, so we pour 15 mL more. Now the juice stands at the same height in both glasses: both are three quarters full.": {
    hi: "300 mL का 75 प्रतिशत 225 mL है, इसलिए हम 15 mL और डालते हैं। अब दोनों गिलासों में जूस एक ही ऊँचाई पर है: दोनों तीन-चौथाई भरे हैं।",
    hg: "300 mL ka 75 percent 225 mL hai, isliye hum 15 mL aur daalte hain. Ab dono glasses mein juice ek hi oonchai par hai: dono teen-chauthai bhare hain." },
  "150 mL filled glass A to the 75 mark and 210 mL filled glass B only to the 70 mark. With 225 mL, glass B also reached 75.": {
    hi: "150 mL से गिलास A 75 के निशान तक भरा और 210 mL से गिलास B सिर्फ़ 70 के निशान तक। 225 mL होने पर गिलास B भी 75 तक पहुँच गया।",
    hg: "150 mL se glass A 75 ke nishaan tak bhara aur 210 mL se glass B sirf 70 ke nishaan tak. 225 mL hone par glass B bhi 75 tak pahunch gaya." },
  "A percentage is a fraction with 100 as the denominator. 150 out of 200 is 75 per cent and 210 out of 300 is 70 per cent, so glass A is fuller although it holds less juice. Percentages let us compare parts of wholes of different sizes.": {
    hi: "प्रतिशत ऐसी भिन्न है जिसका हर (denominator) 100 है। 200 में से 150 यानी 75 प्रतिशत और 300 में से 210 यानी 70 प्रतिशत, इसलिए गिलास A ज़्यादा भरा है, भले ही उसमें जूस कम है। प्रतिशत से हम अलग-अलग साइज़ के पूर्ण के हिस्सों की तुलना कर पाते हैं।",
    hg: "Percentage aisa fraction hai jiska denominator (har) 100 hai. 200 mein se 150 yaani 75 percent aur 300 mein se 210 yaani 70 percent, isliye glass A zyada bhara hai, bhale hi usmein juice kam hai. Percentage se hum alag-alag size ke whole ke hisson ki tulna kar paate hain." },
  "Pour slowly over a tray and wipe up spilt juice at once. Do not drink from glasses used in the lab.": {
    hi: "ट्रे के ऊपर धीरे-धीरे डालिए और गिरा हुआ जूस तुरंत पोंछ दीजिए। लैब में इस्तेमाल हुए गिलासों से कुछ मत पीजिए।",
    hg: "Tray ke upar dheere-dheere daaliye aur gira hua juice turant ponchh dijiye. Lab mein istemaal hue glasses se kuch mat peejiye." },
  "Riya scored 36 out of 40 and Amit scored 45 out of 50. Who did better?": {
    hi: "रिया को 40 में से 36 अंक मिले और अमित को 50 में से 45। किसने बेहतर किया?",
    hg: "Riya ko 40 mein se 36 marks mile aur Amit ko 50 mein se 45. Kisne behtar kiya?" },
  "Riya: 36 out of 40 is 90 per cent. Amit: 45 out of 50 is also 90 per cent. They did equally well.": {
    hi: "रिया: 40 में से 36 यानी 90 प्रतिशत। अमित: 50 में से 45 भी 90 प्रतिशत। दोनों ने बराबर अच्छा किया।",
    hg: "Riya: 40 mein se 36 yaani 90 percent. Amit: 50 mein se 45 bhi 90 percent. Dono ne barabar achha kiya." },
  "Write 3/5 as a percentage.": { hi: "3/5 को प्रतिशत में लिखिए।", hg: "3/5 ko percentage mein likhiye." },
  "What is 40% of 250 mL?": { hi: "250 mL का 40% कितना है?", hg: "250 mL ka 40% kitna hai?" },
};
