// Hindi and Hinglish text for maths batch 22, keyed by the English sentence (same spoken style as exp_i18n_m21.js).
// Lines that are only maths (numbers and symbols) are not listed: they read the same in every language.
export const DICT_M22 = {
  // ---------------------------------------------------------------- labels
  "Border tiles": { hi: "किनारे की टाइलें", hg: "Border tiles" },
  "Rule": { hi: "नियम", hg: "Rule (niyam)" },
  "4 corners": { hi: "4 कोने", hg: "4 kone" },
  "n tiles on each side": { hi: "हर तरफ़ n टाइलें", hg: "Har taraf n tiles" },
  "Value on the tray": { hi: "ट्रे का मान", hg: "Tray ki value" },
  "6 zero pairs": { hi: "6 शून्य जोड़े (zero pairs)", hg: "6 zero pairs" },
  "No negative tokens to take away": { hi: "हटाने के लिए कोई ऋणात्मक टोकन नहीं", hg: "Hatane ke liye koi negative token nahin" },
  "Border tiles for a bed of side n": { hi: "भुजा n वाली क्यारी के किनारे की टाइलें", hg: "Side n wali kyaari ki border tiles" },
  "Product of two negative integers": { hi: "दो ऋणात्मक पूर्णांकों का गुणनफल", hg: "Do negative integers ka product (gunanphal)" },
  // ---------------------------------------------------------------- Class 7: border tiles
  "Tiles round a square flower bed: the rule 4n + 4": {
    hi: "चौकोर क्यारी के चारों ओर टाइलें: नियम 4n + 4",
    hg: "Square kyaari ke chaaron or tiles: rule 4n + 4" },
  "To lay borders of tiles round square flower beds of different sizes, count the tiles, and find a rule with the letter-number n that gives the border for a bed of any size.": {
    hi: "अलग-अलग साइज़ की चौकोर क्यारियों के चारों ओर टाइलों का किनारा बनाना, टाइलें गिनना, और अक्षर-संख्या (letter-number) n वाला ऐसा नियम खोजना जो किसी भी साइज़ की क्यारी का किनारा बता दे।",
    hg: "Alag-alag size ki square kyaariyon ke chaaron or tiles ka border banana, tiles ginna, aur letter-number n wala aisa rule khojna jo kisi bhi size ki kyaari ka border bata de." },
  "Finding a rule with a letter-number": { hi: "अक्षर-संख्या (letter-number) से नियम खोजना", hg: "Letter-number se rule khojna" },
  "A gardener makes square flower beds of green tiles. Lay three beds with 1, 2 and 3 green tiles along a side.": {
    hi: "एक माली हरी टाइलों से चौकोर क्यारियाँ बनाता है। तीन क्यारियाँ बिछाइए, जिनकी एक भुजा पर 1, 2 और 3 हरी टाइलें हों।",
    hg: "Ek maali hari tiles se square kyaariyan banata hai. Teen kyaariyan bichhaiye, jinki ek side par 1, 2 aur 3 hari tiles hon." },
  "The beds have 1, 4 and 9 green tiles. We call the number of green tiles along one side n.": {
    hi: "क्यारियों में 1, 4 और 9 हरी टाइलें हैं। एक भुजा पर जितनी हरी टाइलें हैं, उस संख्या को हम n कहते हैं।",
    hg: "Kyaariyon mein 1, 4 aur 9 hari tiles hain. Ek side par jitni hari tiles hain, us sankhya ko hum n kehte hain." },
  "Put yellow tiles all round the smallest bed, along its sides and at its corners. Count them.": {
    hi: "सबसे छोटी क्यारी के चारों ओर पीली टाइलें लगाइए, उसकी भुजाओं के साथ और कोनों पर भी। उन्हें गिनिए।",
    hg: "Sabse chhoti kyaari ke chaaron or peeli tiles lagaiye, uski sides ke saath aur konon par bhi. Unhe giniye." },
  "A bed of side 1 needs 8 yellow tiles round it.": {
    hi: "भुजा 1 वाली क्यारी के चारों ओर 8 पीली टाइलें लगती हैं।",
    hg: "Side 1 wali kyaari ke chaaron or 8 peeli tiles lagti hain." },
  "Now put a border round the beds of side 2 and side 3, and write the counts in the table.": {
    hi: "अब भुजा 2 और भुजा 3 वाली क्यारियों के चारों ओर किनारा बनाइए, और गिनती टेबल में लिखिए।",
    hg: "Ab side 2 aur side 3 wali kyaariyon ke chaaron or border banaiye, aur ginti table mein likhiye." },
  "The bed of side 2 needs 12 border tiles and the bed of side 3 needs 16. Each time the side grows by 1, the border needs 4 more tiles.": {
    hi: "भुजा 2 वाली क्यारी को 12 और भुजा 3 वाली को 16 टाइलें चाहिए। भुजा जितनी बार 1 बढ़ती है, किनारे में 4 टाइलें और लगती हैं।",
    hg: "Side 2 wali kyaari ko 12 aur side 3 wali ko 16 tiles chahiye. Side jitni baar 1 badhti hai, border mein 4 tiles aur lagti hain." },
  "Look for a rule that works for any bed. Colour the tiles along each side of the border blue and the corner tiles red.": {
    hi: "ऐसा नियम खोजिए जो हर क्यारी पर लागू हो। किनारे की हर भुजा वाली टाइलों को नीला और कोने की टाइलों को लाल रंगिए।",
    hg: "Aisa rule khojiye jo har kyaari par laagu ho. Border ki har side wali tiles ko neela aur kone ki tiles ko laal rangiye." },
  "Every border has 4 sides with n blue tiles each, and 4 red corners. So the number of border tiles is 4 × n + 4.": {
    hi: "हर किनारे में 4 भुजाएँ हैं, हर भुजा पर n नीली टाइलें, और 4 लाल कोने। तो किनारे की टाइलों की संख्या है 4 × n + 4।",
    hg: "Har border mein 4 sides hain, har side par n neeli tiles, aur 4 laal kone. To border tiles ki sankhya hai 4 × n + 4." },
  "The sides of the border grow with the bed, but there are always exactly 4 corners.": {
    hi: "क्यारी बड़ी होने पर किनारे की भुजाएँ भी बढ़ती हैं, पर कोने हमेशा ठीक 4 ही रहते हैं।",
    hg: "Kyaari badi hone par border ki sides bhi badhti hain, par kone hamesha theek 4 hi rehte hain." },
  "Write the rule with the letter-number n, and check it on all three beds.": {
    hi: "अक्षर-संख्या n से नियम लिखिए, और तीनों क्यारियों पर उसे जाँचिए।",
    hg: "Letter-number n se rule likhiye, aur teenon kyaariyon par use jaanchiye." },
  "4 × 1 + 4 = 8, 4 × 2 + 4 = 12 and 4 × 3 + 4 = 16. The rule gives every count in the table.": {
    hi: "4 × 1 + 4 = 8, 4 × 2 + 4 = 12 और 4 × 3 + 4 = 16। नियम से टेबल की हर गिनती मिल जाती है।",
    hg: "4 × 1 + 4 = 8, 4 × 2 + 4 = 12 aur 4 × 3 + 4 = 16. Rule se table ki har ginti mil jaati hai." },
  "Count the border in another way. With its border, a bed of side n is a big square with n + 2 tiles along a side. Take the green tiles away from it.": {
    hi: "किनारे को दूसरे तरीके से गिनिए। किनारे के साथ, भुजा n वाली क्यारी एक बड़ा वर्ग है जिसकी भुजा पर n + 2 टाइलें हैं। उसमें से हरी टाइलें घटाइए।",
    hg: "Border ko doosre tarike se giniye. Border ke saath, side n wali kyaari ek bada square hai jiski side par n + 2 tiles hain. Usme se hari tiles ghataiye." },
  "For n = 3 the big square has 25 tiles and the bed has 9, so the border has 25 − 9 = 16 tiles, the same as 4 × 3 + 4.": {
    hi: "n = 3 के लिए बड़े वर्ग में 25 टाइलें हैं और क्यारी में 9, तो किनारे में 25 − 9 = 16 टाइलें हैं, उतनी ही जितनी 4 × 3 + 4।",
    hg: "n = 3 ke liye bade square mein 25 tiles hain aur kyaari mein 9, to border mein 25 − 9 = 16 tiles hain, utni hi jitni 4 × 3 + 4." },
  "(n + 2) × (n + 2) − n × n and 4n + 4 look different, but they give the same number for every n. They are equal expressions.": {
    hi: "(n + 2) × (n + 2) − n × n और 4n + 4 अलग दिखते हैं, पर हर n के लिए एक ही संख्या देते हैं। ये बराबर व्यंजक (equal expressions) हैं।",
    hg: "(n + 2) × (n + 2) − n × n aur 4n + 4 alag dikhte hain, par har n ke liye ek hi sankhya dete hain. Ye equal expressions (barabar vyanjak) hain." },
  "Use the rule: how many border tiles does a bed with 10 green tiles along a side need?": {
    hi: "नियम का इस्तेमाल कीजिए: जिस क्यारी की भुजा पर 10 हरी टाइलें हैं, उसके किनारे में कितनी टाइलें लगेंगी?",
    hg: "Rule ka istemaal kijiye: jis kyaari ki side par 10 hari tiles hain, uske border mein kitni tiles lagengi?" },
  "4 × 10 + 4 = 44 border tiles. The rule gives the answer without laying a single tile.": {
    hi: "4 × 10 + 4 = 44 टाइलें। एक भी टाइल बिछाए बिना नियम से जवाब मिल गया।",
    hg: "4 × 10 + 4 = 44 tiles. Ek bhi tile bichhaaye bina rule se jawaab mil gaya." },
  "The beds of side 1, 2 and 3 needed 8, 12 and 16 border tiles. Each border was 4 sides of n tiles and 4 corner tiles.": {
    hi: "भुजा 1, 2 और 3 वाली क्यारियों को 8, 12 और 16 किनारे की टाइलें लगीं। हर किनारा n टाइलों की 4 भुजाएँ और 4 कोने की टाइलें था।",
    hg: "Side 1, 2 aur 3 wali kyaariyon ko 8, 12 aur 16 border tiles lagin. Har border n tiles ki 4 sides aur 4 kone ki tiles tha." },
  "The number of border tiles round a square bed of side n is 4n + 4. A letter-number lets one short expression give the answer for every size; for a bed of side 10 it gives 44 tiles.": {
    hi: "भुजा n वाली चौकोर क्यारी के किनारे की टाइलों की संख्या 4n + 4 है। अक्षर-संख्या से एक छोटा-सा व्यंजक (expression) हर साइज़ का जवाब दे देता है; भुजा 10 वाली क्यारी के लिए 44 टाइलें।",
    hg: "Side n wali square kyaari ki border tiles ki sankhya 4n + 4 hai. Letter-number se ek chhota-sa expression har size ka jawaab de deta hai; side 10 wali kyaari ke liye 44 tiles." },
  "Tiles can have sharp edges. Carry a few at a time and lay them down gently.": {
    hi: "टाइलों के किनारे तेज़ हो सकते हैं। एक बार में थोड़ी टाइलें उठाइए और धीरे से रखिए।",
    hg: "Tiles ke kinaare tez ho sakte hain. Ek baar mein thodi tiles uthaiye aur dheere se rakhiye." },
  "How many border tiles does a bed of side 25 need?": {
    hi: "भुजा 25 वाली क्यारी के किनारे में कितनी टाइलें लगेंगी?",
    hg: "Side 25 wali kyaari ke border mein kitni tiles lagengi?" },
  "4 × 25 + 4 = 104 tiles.": { hi: "4 × 25 + 4 = 104 टाइलें।", hg: "4 × 25 + 4 = 104 tiles." },
  "A border has 60 tiles. What is the side of the bed?": {
    hi: "एक किनारे में 60 टाइलें हैं। क्यारी की भुजा कितनी है?",
    hg: "Ek border mein 60 tiles hain. Kyaari ki side kitni hai?" },
  "4n + 4 = 60, so 4n = 56 and n = 14.": { hi: "4n + 4 = 60, तो 4n = 56 और n = 14।", hg: "4n + 4 = 60, to 4n = 56 aur n = 14." },
  "Why is the rule not simply 4 × n?": { hi: "नियम सिर्फ़ 4 × n क्यों नहीं है?", hg: "Rule sirf 4 × n kyon nahin hai?" },
  "4 × n counts only the tiles along the four sides. The 4 corner tiles are not on any side of the bed, so we add 4.": {
    hi: "4 × n सिर्फ़ चारों भुजाओं के साथ वाली टाइलें गिनता है। 4 कोने की टाइलें क्यारी की किसी भुजा के साथ नहीं हैं, इसलिए 4 जोड़ते हैं।",
    hg: "4 × n sirf chaaron sides ke saath wali tiles ginta hai. 4 kone ki tiles kyaari ki kisi side ke saath nahin hain, isliye 4 jodte hain." },
  // ---------------------------------------------------------------- Class 7: multiplying integers with tokens
  "Multiplying integers with tokens: 3 × (−2) and (−3) × (−2)": {
    hi: "टोकन से पूर्णांकों का गुणा: 3 × (−2) और (−3) × (−2)",
    hg: "Tokens se integers ka guna: 3 × (−2) aur (−3) × (−2)" },
  "To multiply integers with positive and negative tokens: a positive multiplier puts equal groups on the tray, and a negative multiplier takes equal groups away.": {
    hi: "धनात्मक और ऋणात्मक टोकन से पूर्णांकों (integers) का गुणा करना: धनात्मक गुणक ट्रे पर बराबर समूह रखता है, और ऋणात्मक गुणक बराबर समूह हटाता है।",
    hg: "Positive aur negative tokens se integers ka guna karna: positive multiplier tray par barabar groups rakhta hai, aur negative multiplier barabar groups hatata hai." },
  "Multiplying integers with a token model": { hi: "टोकन मॉडल से पूर्णांकों का गुणा", hg: "Token model se integers ka guna" },
  "Find 3 × (+2). Put 3 groups of 2 positive tokens on the tray.": {
    hi: "3 × (+2) निकालिए। ट्रे पर 2-2 धनात्मक टोकन के 3 समूह रखिए।",
    hg: "3 × (+2) nikaaliye. Tray par 2-2 positive tokens ke 3 groups rakhiye." },
  "There are 6 positive tokens, so 3 × (+2) = +6. Multiplying by 3 means putting the group on the tray 3 times.": {
    hi: "ट्रे पर 6 धनात्मक टोकन हैं, तो 3 × (+2) = +6। 3 से गुणा का मतलब है समूह को ट्रे पर 3 बार रखना।",
    hg: "Tray par 6 positive tokens hain, to 3 × (+2) = +6. 3 se guna ka matlab hai group ko tray par 3 baar rakhna." },
  "Clear the tray. Now find 3 × (−2): put 3 groups of 2 negative tokens on the tray.": {
    hi: "ट्रे खाली कीजिए। अब 3 × (−2) निकालिए: ट्रे पर 2-2 ऋणात्मक टोकन के 3 समूह रखिए।",
    hg: "Tray khaali kijiye. Ab 3 × (−2) nikaaliye: tray par 2-2 negative tokens ke 3 groups rakhiye." },
  "There are 6 negative tokens, so 3 × (−2) = −6.": {
    hi: "ट्रे पर 6 ऋणात्मक टोकन हैं, तो 3 × (−2) = −6।",
    hg: "Tray par 6 negative tokens hain, to 3 × (−2) = −6." },
  "Clear the tray again. A negative multiplier means taking groups away. For (−3) × (−2) we must take away 3 groups of 2 negative tokens.": {
    hi: "ट्रे फिर से खाली कीजिए। ऋणात्मक गुणक का मतलब है समूह हटाना। (−3) × (−2) के लिए हमें 2-2 ऋणात्मक टोकन के 3 समूह हटाने हैं।",
    hg: "Tray phir se khaali kijiye. Negative multiplier ka matlab hai groups hatana. (−3) × (−2) ke liye humein 2-2 negative tokens ke 3 groups hatane hain." },
  "The empty tray has a value of 0, and there are no negative tokens on it to take away.": {
    hi: "खाली ट्रे का मान 0 है, और उस पर हटाने के लिए कोई ऋणात्मक टोकन नहीं है।",
    hg: "Khaali tray ki value 0 hai, aur us par hatane ke liye koi negative token nahin hai." },
  "Put 6 zero pairs on the tray: 6 positive and 6 negative tokens.": {
    hi: "ट्रे पर 6 शून्य जोड़े (zero pairs) रखिए: 6 धनात्मक और 6 ऋणात्मक टोकन।",
    hg: "Tray par 6 zero pairs rakhiye: 6 positive aur 6 negative tokens." },
  "The value of the tray is still 0, because a positive and a negative token together make a zero pair.": {
    hi: "ट्रे का मान अब भी 0 है, क्योंकि एक धनात्मक और एक ऋणात्मक टोकन मिलकर शून्य जोड़ा बनाते हैं।",
    hg: "Tray ki value ab bhi 0 hai, kyonki ek positive aur ek negative token milkar zero pair banate hain." },
  "Now take away 3 groups of 2 negative tokens.": {
    hi: "अब 2-2 ऋणात्मक टोकन के 3 समूह हटाइए।",
    hg: "Ab 2-2 negative tokens ke 3 groups hataiye." },
  "6 positive tokens are left on the tray. So (−3) × (−2) = +6.": {
    hi: "ट्रे पर 6 धनात्मक टोकन बचे हैं। तो (−3) × (−2) = +6।",
    hg: "Tray par 6 positive tokens bache hain. To (−3) × (−2) = +6." },
  "Taking away negative tokens leaves their positive partners from the zero pairs behind, so the product of two negative integers is positive.": {
    hi: "ऋणात्मक टोकन हटाने पर शून्य जोड़ों के धनात्मक साथी पीछे रह जाते हैं, इसलिए दो ऋणात्मक पूर्णांकों का गुणनफल धनात्मक होता है।",
    hg: "Negative tokens hatane par zero pairs ke positive saathi peeche reh jaate hain, isliye do negative integers ka product positive hota hai." },
  "Last, find (−3) × (+2). Make 6 zero pairs again, then take away 3 groups of 2 positive tokens.": {
    hi: "आख़िर में (−3) × (+2) निकालिए। फिर से 6 शून्य जोड़े बनाइए, फिर 2-2 धनात्मक टोकन के 3 समूह हटाइए।",
    hg: "Aakhir mein (−3) × (+2) nikaaliye. Phir se 6 zero pairs banaiye, phir 2-2 positive tokens ke 3 groups hataiye." },
  "6 negative tokens are left, so (−3) × (+2) = −6. When both integers have the same sign the product is positive; when the signs are different it is negative.": {
    hi: "6 ऋणात्मक टोकन बचे, तो (−3) × (+2) = −6। जब दोनों पूर्णांकों का चिह्न एक जैसा हो तो गुणनफल धनात्मक होता है; चिह्न अलग हों तो ऋणात्मक।",
    hg: "6 negative tokens bache, to (−3) × (+2) = −6. Jab dono integers ka sign ek jaisa ho to product positive hota hai; sign alag hon to negative." },
  "3 × (+2) left 6 positive tokens and 3 × (−2) left 6 negative tokens. Taking 3 groups of 2 negative tokens away from 6 zero pairs left 6 positive tokens, and taking away 3 groups of 2 positive tokens left 6 negative tokens.": {
    hi: "3 × (+2) में 6 धनात्मक टोकन बने और 3 × (−2) में 6 ऋणात्मक टोकन। 6 शून्य जोड़ों में से 2-2 ऋणात्मक टोकन के 3 समूह हटाने पर 6 धनात्मक टोकन बचे, और 2-2 धनात्मक टोकन के 3 समूह हटाने पर 6 ऋणात्मक टोकन बचे।",
    hg: "3 × (+2) mein 6 positive tokens bane aur 3 × (−2) mein 6 negative tokens. 6 zero pairs mein se 2-2 negative tokens ke 3 groups hatane par 6 positive tokens bache, aur 2-2 positive tokens ke 3 groups hatane par 6 negative tokens bache." },
  "3 × (+2) = +6, 3 × (−2) = −6, (−3) × (+2) = −6 and (−3) × (−2) = +6. The product of two integers with the same sign is positive, and with different signs it is negative.": {
    hi: "3 × (+2) = +6, 3 × (−2) = −6, (−3) × (+2) = −6 और (−3) × (−2) = +6। एक जैसे चिह्न वाले दो पूर्णांकों का गुणनफल धनात्मक होता है, और अलग चिह्न वालों का ऋणात्मक।",
    hg: "3 × (+2) = +6, 3 × (−2) = −6, (−3) × (+2) = −6 aur (−3) × (−2) = +6. Ek jaise sign wale do integers ka product positive hota hai, aur alag sign walon ka negative." },
  "Small tokens can be bottle caps or paper circles marked + and −. Keep them away from your mouth and count them back into the box.": {
    hi: "छोटे टोकन बोतल के ढक्कन या + और − लिखे कागज़ के गोले हो सकते हैं। इन्हें मुँह से दूर रखिए और गिनकर वापस डिब्बे में रखिए।",
    hg: "Chhote tokens bottle ke dhakkan ya + aur − likhe kaagaz ke gole ho sakte hain. Inhe munh se door rakhiye aur ginkar wapas dibbe mein rakhiye." },
  "Find (−4) × (−3) with tokens.": { hi: "टोकन से (−4) × (−3) निकालिए।", hg: "Tokens se (−4) × (−3) nikaaliye." },
  "Put 12 zero pairs on the tray and take away 4 groups of 3 negative tokens. 12 positive tokens are left, so the answer is +12.": {
    hi: "ट्रे पर 12 शून्य जोड़े रखिए और 3-3 ऋणात्मक टोकन के 4 समूह हटाइए। 12 धनात्मक टोकन बचते हैं, तो जवाब +12 है।",
    hg: "Tray par 12 zero pairs rakhiye aur 3-3 negative tokens ke 4 groups hataiye. 12 positive tokens bachte hain, to jawaab +12 hai." },
  "Why do we put zero pairs on the tray before taking groups away?": {
    hi: "समूह हटाने से पहले हम ट्रे पर शून्य जोड़े क्यों रखते हैं?",
    hg: "Groups hatane se pehle hum tray par zero pairs kyon rakhte hain?" },
  "An empty tray has nothing to take away. Zero pairs add tokens without changing the value 0, so we can then take groups away.": {
    hi: "खाली ट्रे से हटाने को कुछ नहीं है। शून्य जोड़े मान 0 बदले बिना टोकन जोड़ देते हैं, फिर हम समूह हटा सकते हैं।",
    hg: "Khaali tray se hatane ko kuch nahin hai. Zero pairs value 0 badle bina tokens jod dete hain, phir hum groups hata sakte hain." },
  "Is (−5) × 2 the same as 2 × (−5)?": { hi: "क्या (−5) × 2 और 2 × (−5) बराबर हैं?", hg: "Kya (−5) × 2 aur 2 × (−5) barabar hain?" },
  "Yes. Both are −10: multiplying integers in either order gives the same product.": {
    hi: "हाँ। दोनों −10 हैं: पूर्णांकों को किसी भी क्रम में गुणा करें, गुणनफल वही रहता है।",
    hg: "Haan. Dono −10 hain: integers ko kisi bhi order mein guna karein, product wahi rehta hai." },
};
