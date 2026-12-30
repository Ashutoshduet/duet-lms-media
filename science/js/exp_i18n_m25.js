// Hindi and Hinglish text for maths batch 25, keyed by the English sentence (same spoken style as exp_i18n_m24.js).
// Lines that are only maths (numbers and symbols) are not listed: they read the same in every language.
export const DICT_M25 = {
  // ---------------------------------------------------------------- labels
  "Square": { hi: "वर्ग (square)", hg: "Square (varg)" },
  "Rectangle: equal diagonals, not a square": { hi: "आयत: विकर्ण बराबर, पर वर्ग नहीं", hg: "Rectangle: diagonals barabar, par square nahin" },
  "Parallelogram": { hi: "समांतर चतुर्भुज (parallelogram)", hg: "Parallelogram (samantar chaturbhuj)" },
  "Not a parallelogram": { hi: "समांतर चतुर्भुज नहीं", hg: "Parallelogram nahin" },
  "Rhombus": { hi: "समचतुर्भुज (rhombus)", hg: "Rhombus (samchaturbhuj)" },
  "Counterexample": { hi: "प्रति-उदाहरण (counterexample)", hg: "Counterexample (prati-udaharan)" },
  "AP: 3, 5, 7, 9, 11": { hi: "AP: 3, 5, 7, 9, 11", hg: "AP: 3, 5, 7, 9, 11" },
  "Not an AP: 1, 2, 4, 8": { hi: "AP नहीं: 1, 2, 4, 8", hg: "AP nahin: 1, 2, 4, 8" },
  "Tops on a straight line": { hi: "सिरे एक सीधी रेखा पर", hg: "Sire ek seedhi line par" },
  "Tops bend upwards": { hi: "सिरे ऊपर की ओर मुड़ते हैं", hg: "Sire upar ki taraf mudte hain" },
  "Sides": { hi: "भुजाएँ", hg: "Bhujayen" },
  "Diagonals": { hi: "विकर्ण", hg: "Diagonals" },
  "Converse": { hi: "विलोम (converse)", hg: "Converse (vilom)" },
  "nth term of an AP": { hi: "AP का nवाँ पद (nth term)", hg: "AP ka nth term (nvaan pad)" },
  "Propositions and converses": { hi: "प्रतिज्ञप्तियाँ (propositions) और विलोम (converse)", hg: "Propositions aur converse (vilom)" },
  "Arithmetic progression with paper strips": { hi: "काग़ज़ की पट्टियों से समांतर श्रेढ़ी (AP)", hg: "Kaagaz ki pattiyon se arithmetic progression (AP)" },
  // ---------------------------------------------------------------- Class 9: diagonals, propositions and converses
  "Two sticks and a thread: testing a proposition and its converse with the diagonals of a quadrilateral": {
    hi: "दो डंडियाँ और एक धागा: चतुर्भुज के विकर्णों से एक प्रतिज्ञप्ति और उसके विलोम को परखना",
    hg: "Do dandiyan aur ek dhaaga: quadrilateral ke diagonals se ek proposition aur uske converse ko parakhna" },
  "To test two propositions about the diagonals of a quadrilateral, and their converses, by crossing two sticks and tying a thread round their ends, and to see that a true proposition can have a false converse.": {
    hi: "दो डंडियों को एक-दूसरे के ऊपर काटते हुए रखकर और उनके सिरों पर धागा बाँधकर, चतुर्भुज के विकर्णों (diagonals) के बारे में दो प्रतिज्ञप्तियों (propositions) और उनके विलोमों (converse) को परखना, और देखना कि एक सच्ची प्रतिज्ञप्ति का विलोम झूठा भी हो सकता है।",
    hg: "Do dandiyon ko ek-doosre ke upar kaatte hue rakhkar aur unke siron par dhaaga baandhkar, quadrilateral ke diagonals ke baare mein do propositions aur unke converse ko parakhna, aur dekhna ki ek sach proposition ka converse jhootha bhi ho sakta hai." },
  "Proposition P: if a quadrilateral is a square, its diagonals are equal. Cross two 20 cm sticks at their middles, at right angles, and tie a thread round their four ends.": {
    hi: "प्रतिज्ञप्ति P: अगर कोई चतुर्भुज वर्ग है, तो उसके विकर्ण बराबर होते हैं। 20 cm की दो डंडियों को उनके बीचों-बीच, समकोण (right angle) पर काटते हुए रखिए, और उनके चारों सिरों पर एक धागा बाँधिए।",
    hg: "Proposition P: agar koi quadrilateral square hai, to uske diagonals barabar hote hain. 20 cm ki do dandiyon ko unke beechon-beech, right angle par kaatte hue rakhiye, aur unke chaaron siron par ek dhaaga baandhiye." },
  "The thread makes a square ABCD: all four sides are 14.1 cm and all four angles are 90°. Its diagonals are the two sticks, both 20 cm long, so P is true.": {
    hi: "धागा एक वर्ग ABCD बनाता है: चारों भुजाएँ 14.1 cm हैं और चारों कोण 90° हैं। इसके विकर्ण वही दो डंडियाँ हैं, दोनों 20 cm लंबी, इसलिए P सच है।",
    hg: "Dhaaga ek square ABCD banata hai: chaaron sides 14.1 cm hain aur chaaron angles 90° hain. Iske diagonals wahi do dandiyan hain, dono 20 cm lambi, isliye P sach hai." },
  "Now its converse Q: if the diagonals of a quadrilateral are equal, it is a square. Keep the sticks crossed at their middles and turn one until they meet at 55°.": {
    hi: "अब इसका विलोम Q: अगर किसी चतुर्भुज के विकर्ण बराबर हैं, तो वह वर्ग है। डंडियों को बीचों-बीच से जुड़ा रखिए और एक को तब तक घुमाइए जब तक उनके बीच का कोण 55° न हो जाए।",
    hg: "Ab iska converse Q: agar kisi quadrilateral ke diagonals barabar hain, to woh square hai. Dandiyon ko beechon-beech se juda rakhiye aur ek ko tab tak ghumaiye jab tak unke beech ka angle 55° na ho jaaye." },
  "The diagonals are still both 20 cm, but the thread now makes a rectangle with sides 9.2 cm and 17.7 cm. It is not a square. One counterexample is enough: the converse Q is false.": {
    hi: "विकर्ण अब भी दोनों 20 cm हैं, लेकिन धागा अब 9.2 cm और 17.7 cm भुजाओं वाला आयत (rectangle) बनाता है। यह वर्ग नहीं है। एक प्रति-उदाहरण (counterexample) काफ़ी है: विलोम Q झूठा है।",
    hg: "Diagonals ab bhi dono 20 cm hain, lekin dhaaga ab 9.2 cm aur 17.7 cm sides wala rectangle banata hai. Yeh square nahin hai. Ek counterexample kaafi hai: converse Q jhootha hai." },
  "A proposition and its converse are different statements. Proving one does not prove the other, and a true proposition can have a false converse.": {
    hi: "प्रतिज्ञप्ति और उसका विलोम अलग-अलग कथन हैं। एक को सिद्ध करने से दूसरा सिद्ध नहीं होता, और एक सच्ची प्रतिज्ञप्ति का विलोम झूठा हो सकता है।",
    hg: "Proposition aur uska converse alag-alag statements hain. Ek ko prove karne se doosra prove nahin hota, aur ek sach proposition ka converse jhootha ho sakta hai." },
  "Proposition R: if a quadrilateral is a parallelogram, its diagonals bisect each other. Test its converse: cross a 22 cm stick and a 13 cm stick at their middles, and turn one of them.": {
    hi: "प्रतिज्ञप्ति R: अगर कोई चतुर्भुज समांतर चतुर्भुज (parallelogram) है, तो उसके विकर्ण एक-दूसरे को समद्विभाजित (bisect) करते हैं। इसके विलोम को परखिए: 22 cm और 13 cm की डंडियों को उनके बीचों-बीच काटते हुए रखिए, और एक को घुमाइए।",
    hg: "Proposition R: agar koi quadrilateral parallelogram hai, to uske diagonals ek-doosre ko bisect karte hain. Iske converse ko parakhiye: 22 cm aur 13 cm ki dandiyon ko unke beechon-beech kaatte hue rakhiye, aur ek ko ghumaiye." },
  "At every angle the thread makes a parallelogram: the opposite sides stay equal and the opposite angles stay equal. If the diagonals bisect each other, the quadrilateral is a parallelogram, so this converse is true.": {
    hi: "हर कोण पर धागा एक समांतर चतुर्भुज बनाता है: सम्मुख भुजाएँ (opposite sides) बराबर रहती हैं और सम्मुख कोण भी बराबर रहते हैं। अगर विकर्ण एक-दूसरे को समद्विभाजित करते हैं, तो चतुर्भुज समांतर चतुर्भुज है, इसलिए यह विलोम सच है।",
    hg: "Har angle par dhaaga ek parallelogram banata hai: opposite sides barabar rehti hain aur opposite angles bhi barabar rehte hain. Agar diagonals ek-doosre ko bisect karte hain, to quadrilateral parallelogram hai, isliye yeh converse sach hai." },
  "Triangles AOB and COD are congruent by SAS: OA = OC, OB = OD, and the vertically opposite angles at O are equal. So AB = CD, and AB is parallel to CD. Trying a few angles only suggests this; the proof shows it for every quadrilateral.": {
    hi: "त्रिभुज AOB और COD, SAS से सर्वांगसम (congruent) हैं: OA = OC, OB = OD, और O पर शीर्षाभिमुख कोण (vertically opposite angles) बराबर हैं। इसलिए AB = CD, और AB, CD के समांतर है। कुछ कोण आज़माने से सिर्फ़ अंदाज़ा मिलता है; उपपत्ति (proof) इसे हर चतुर्भुज के लिए दिखाती है।",
    hg: "Triangles AOB aur COD, SAS se congruent hain: OA = OC, OB = OD, aur O par vertically opposite angles barabar hain. Isliye AB = CD, aur AB, CD ke parallel hai. Kuch angles try karne se sirf andaaza milta hai; proof ise har quadrilateral ke liye dikhata hai." },
  "Slide the short stick along so that O is no longer its middle: OB becomes 2.6 cm and OD becomes 10.4 cm.": {
    hi: "छोटी डंडी को खिसकाइए ताकि O उसका बीच न रहे: OB 2.6 cm और OD 10.4 cm हो जाता है।",
    hg: "Chhoti dandi ko khiskaiye taaki O uska beech na rahe: OB 2.6 cm aur OD 10.4 cm ho jaata hai." },
  "The opposite sides are no longer equal, so the thread does not make a parallelogram any more. Crossing is not enough: each diagonal must cut the other in half.": {
    hi: "अब सम्मुख भुजाएँ बराबर नहीं हैं, इसलिए धागा अब समांतर चतुर्भुज नहीं बनाता। सिर्फ़ काटना काफ़ी नहीं है: हर विकर्ण को दूसरे को ठीक आधे में काटना चाहिए।",
    hg: "Ab opposite sides barabar nahin hain, isliye dhaaga ab parallelogram nahin banata. Sirf kaatna kaafi nahin hai: har diagonal ko doosre ko theek aadhe mein kaatna chahiye." },
  "Can the false converse Q be made true by adding conditions? Put O back at the middle of both sticks and turn them to 90°. Then swap in the two 20 cm sticks.": {
    hi: "क्या कुछ शर्तें जोड़कर झूठे विलोम Q को सच बनाया जा सकता है? O को फिर से दोनों डंडियों के बीच में लाइए और उन्हें 90° पर घुमाइए। फिर 20 cm वाली दोनों डंडियाँ लगाइए।",
    hg: "Kya kuch conditions jodkar jhoothe converse Q ko sach banaya ja sakta hai? O ko phir se dono dandiyon ke beech mein laaiye aur unhe 90° par ghumaiye. Phir 20 cm wali dono dandiyan lagaiye." },
  "Diagonals that bisect each other at right angles make a rhombus. When they are also equal, the thread makes a square again. If the diagonals of a quadrilateral are equal, bisect each other and are at right angles, it is a square: that statement is true.": {
    hi: "जो विकर्ण एक-दूसरे को समकोण पर समद्विभाजित करते हैं, वे समचतुर्भुज (rhombus) बनाते हैं। जब वे बराबर भी हों, तो धागा फिर से वर्ग बनाता है। अगर किसी चतुर्भुज के विकर्ण बराबर हों, एक-दूसरे को समद्विभाजित करें और समकोण पर हों, तो वह वर्ग है: यह कथन सच है।",
    hg: "Jo diagonals ek-doosre ko right angle par bisect karte hain, woh rhombus banate hain. Jab woh barabar bhi hon, to dhaaga phir se square banata hai. Agar kisi quadrilateral ke diagonals barabar hon, ek-doosre ko bisect karein aur right angle par hon, to woh square hai: yeh statement sach hai." },
  "Equal diagonals gave a square only when they also bisected each other at right angles; at 55° they gave a rectangle. Diagonals that bisected each other always gave a parallelogram, at every angle, and stopped doing so when one stick was slid off its middle.": {
    hi: "बराबर विकर्णों से वर्ग तभी बना जब वे एक-दूसरे को समकोण पर समद्विभाजित भी करते थे; 55° पर आयत बना। एक-दूसरे को समद्विभाजित करने वाले विकर्णों से हर कोण पर समांतर चतुर्भुज बना, और एक डंडी को बीच से खिसकाते ही यह बंद हो गया।",
    hg: "Barabar diagonals se square tabhi bana jab woh ek-doosre ko right angle par bisect bhi karte the; 55° par rectangle bana. Ek-doosre ko bisect karne wale diagonals se har angle par parallelogram bana, aur ek dandi ko beech se khiskaate hi yeh band ho gaya." },
  "The converse of a proposition swaps what is given with what is concluded. \"A square has equal diagonals\" is true, but its converse \"a quadrilateral with equal diagonals is a square\" is false: a rectangle is a counterexample. \"A parallelogram has diagonals that bisect each other\" and its converse are both true.": {
    hi: "किसी प्रतिज्ञप्ति का विलोम, जो दिया गया है और जो निष्कर्ष है, उन्हें आपस में बदल देता है। \"वर्ग के विकर्ण बराबर होते हैं\" सच है, लेकिन इसका विलोम \"बराबर विकर्णों वाला चतुर्भुज वर्ग होता है\" झूठा है: आयत इसका प्रति-उदाहरण है। \"समांतर चतुर्भुज के विकर्ण एक-दूसरे को समद्विभाजित करते हैं\" और इसका विलोम, दोनों सच हैं।",
    hg: "Kisi proposition ka converse, jo diya gaya hai aur jo conclusion hai, unhe aapas mein badal deta hai. \"Square ke diagonals barabar hote hain\" sach hai, lekin iska converse \"barabar diagonals wala quadrilateral square hota hai\" jhootha hai: rectangle iska counterexample hai. \"Parallelogram ke diagonals ek-doosre ko bisect karte hain\" aur iska converse, dono sach hain." },
  "Use sticks with smooth, rounded ends, and keep them low on the table so they do not poke anyone.": {
    hi: "चिकने, गोल सिरों वाली डंडियाँ लीजिए, और उन्हें मेज़ पर नीचे ही रखिए ताकि किसी को चुभें नहीं।",
    hg: "Chikne, gol siron wali dandiyan lijiye, aur unhe mez par neeche hi rakhiye taaki kisi ko chubhein nahin." },
  "What is the converse of \"if a quadrilateral is a rectangle, its diagonals are equal\"? Is it true?": {
    hi: "\"अगर कोई चतुर्भुज आयत है, तो उसके विकर्ण बराबर होते हैं\" का विलोम क्या है? क्या वह सच है?",
    hg: "\"Agar koi quadrilateral rectangle hai, to uske diagonals barabar hote hain\" ka converse kya hai? Kya woh sach hai?" },
  "\"If the diagonals of a quadrilateral are equal, it is a rectangle.\" It is false: an isosceles trapezium also has equal diagonals.": {
    hi: "\"अगर किसी चतुर्भुज के विकर्ण बराबर हैं, तो वह आयत है।\" यह झूठा है: समद्विबाहु समलंब (isosceles trapezium) के विकर्ण भी बराबर होते हैं।",
    hg: "\"Agar kisi quadrilateral ke diagonals barabar hain, to woh rectangle hai.\" Yeh jhootha hai: isosceles trapezium ke diagonals bhi barabar hote hain." },
  "How many counterexamples do you need to show that a statement is false?": {
    hi: "किसी कथन को झूठा दिखाने के लिए कितने प्रति-उदाहरण चाहिए?",
    hg: "Kisi statement ko jhootha dikhane ke liye kitne counterexamples chahiye?" },
  "Just one.": { hi: "सिर्फ़ एक।", hg: "Sirf ek." },
  "Diagonals of a quadrilateral bisect each other at right angles. What can you say about it?": {
    hi: "किसी चतुर्भुज के विकर्ण एक-दूसरे को समकोण पर समद्विभाजित करते हैं। उसके बारे में आप क्या कह सकते हैं?",
    hg: "Kisi quadrilateral ke diagonals ek-doosre ko right angle par bisect karte hain. Uske baare mein aap kya keh sakte hain?" },
  "It is a rhombus: all four sides are equal.": { hi: "वह समचतुर्भुज (rhombus) है: उसकी चारों भुजाएँ बराबर हैं।", hg: "Woh rhombus hai: uski chaaron sides barabar hain." },
  // ---------------------------------------------------------------- Class 10: AP with paper strips
  "Paper strips on squared paper: checking whether a list of numbers is an AP": {
    hi: "ग्राफ़ पेपर पर काग़ज़ की पट्टियाँ: जाँचना कि संख्याओं की सूची AP है या नहीं",
    hg: "Graph paper par kaagaz ki pattiyan: jaanchna ki numbers ki list AP hai ya nahin" },
  "To check whether a list of numbers forms an arithmetic progression by pasting paper strips of those lengths side by side, and to find a later term with the formula aₙ = a + (n − 1)d.": {
    hi: "उतनी ही लंबाई की काग़ज़ की पट्टियाँ साथ-साथ चिपकाकर जाँचना कि संख्याओं की सूची समांतर श्रेढ़ी (arithmetic progression) बनाती है या नहीं, और सूत्र aₙ = a + (n − 1)d से आगे का कोई पद (term) निकालना।",
    hg: "Utni hi lambai ki kaagaz ki pattiyan saath-saath chipkaakar jaanchna ki numbers ki list arithmetic progression banati hai ya nahin, aur formula aₙ = a + (n − 1)d se aage ka koi term nikaalna." },
  "Cut paper strips 2 cm wide and 3, 5, 7, 9 and 11 cm long. Paste them side by side on squared paper, all standing on the same base line.": {
    hi: "2 cm चौड़ी और 3, 5, 7, 9 और 11 cm लंबी काग़ज़ की पट्टियाँ काटिए। उन्हें ग्राफ़ पेपर पर साथ-साथ चिपकाइए, सब एक ही आधार रेखा (base line) पर खड़ी हों।",
    hg: "2 cm chaudi aur 3, 5, 7, 9 aur 11 cm lambi kaagaz ki pattiyan kaatiye. Unhe graph paper par saath-saath chipkaiye, sab ek hi base line par khadi hon." },
  "The strips make a staircase that climbs from left to right.": {
    hi: "पट्टियाँ एक सीढ़ी बनाती हैं जो बाएँ से दाएँ ऊपर चढ़ती है।",
    hg: "Pattiyan ek seedhi banati hain jo baayen se daayen upar chadhti hai." },
  "Look at the piece of each strip that sticks out above the strip before it. Colour that piece yellow and measure it.": {
    hi: "हर पट्टी का वह हिस्सा देखिए जो उससे पहले वाली पट्टी से ऊपर निकला हुआ है। उस हिस्से को पीला रंगिए और उसे नापिए।",
    hg: "Har patti ka woh hissa dekhiye jo usse pehle wali patti se upar nikla hua hai. Us hisse ko peela rangiye aur use naapiye." },
  "Every yellow piece is 2 cm: each term is 2 more than the term before it. The difference is the same all along, so 3, 5, 7, 9, 11 is an arithmetic progression with first term a = 3 and common difference d = 2.": {
    hi: "हर पीला हिस्सा 2 cm है: हर पद अपने पहले वाले पद से 2 ज़्यादा है। अंतर हर जगह एक ही है, इसलिए 3, 5, 7, 9, 11 एक समांतर श्रेढ़ी (AP) है, जिसका पहला पद a = 3 और सार्व अंतर (common difference) d = 2 है।",
    hg: "Har peela hissa 2 cm hai: har term apne pehle wale term se 2 zyada hai. Difference har jagah ek hi hai, isliye 3, 5, 7, 9, 11 ek arithmetic progression hai, jiska first term a = 3 aur common difference d = 2 hai." },
  "Lay a ruler along the tops of the strips.": {
    hi: "पट्टियों के ऊपरी सिरों के साथ-साथ एक रूलर रखिए।",
    hg: "Pattiyon ke upari siron ke saath-saath ek ruler rakhiye." },
  "The tops of all five strips lie on one straight line, because every step goes one strip across and 2 cm up.": {
    hi: "पाँचों पट्टियों के ऊपरी सिरे एक ही सीधी रेखा पर हैं, क्योंकि हर सीढ़ी एक पट्टी आगे और 2 cm ऊपर जाती है।",
    hg: "Paanchon pattiyon ke upari sire ek hi seedhi line par hain, kyunki har seedhi ek patti aage aur 2 cm upar jaati hai." },
  "Now paste strips 1, 2, 4 and 8 cm long next to them, and colour their pieces that stick out in the same way.": {
    hi: "अब उनके बगल में 1, 2, 4 और 8 cm लंबी पट्टियाँ चिपकाइए, और उनके ऊपर निकले हिस्सों को भी वैसे ही रंगिए।",
    hg: "Ab unke bagal mein 1, 2, 4 aur 8 cm lambi pattiyan chipkaiye, aur unke upar nikle hisson ko bhi waise hi rangiye." },
  "The pieces that stick out are 1, 2 and 4 cm: they keep growing, and the tops bend upwards instead of lying on a straight line. The differences are not equal, so 1, 2, 4, 8 is not an AP.": {
    hi: "ऊपर निकले हिस्से 1, 2 और 4 cm हैं: वे बढ़ते जाते हैं, और सिरे सीधी रेखा पर होने के बजाय ऊपर की ओर मुड़ते हैं। अंतर बराबर नहीं हैं, इसलिए 1, 2, 4, 8 AP नहीं है।",
    hg: "Upar nikle hisse 1, 2 aur 4 cm hain: woh badhte jaate hain, aur sire seedhi line par hone ke bajaay upar ki taraf mudte hain. Differences barabar nahin hain, isliye 1, 2, 4, 8 AP nahin hai." },
  "Without cutting any more strips, find how long the 10th strip of the AP would be.": {
    hi: "और पट्टियाँ काटे बिना पता कीजिए कि AP की 10वीं पट्टी कितनी लंबी होगी।",
    hg: "Aur pattiyan kaate bina pata kijiye ki AP ki 10th patti kitni lambi hogi." },
  "a₁₀ is 3 plus 9 times 2, which is 21. The 10th strip would be 21 cm long: the first strip and 9 equal pieces of 2 cm on top of it.": {
    hi: "a₁₀ है 3 जमा 9 गुना 2, यानी 21। 10वीं पट्टी 21 cm लंबी होगी: पहली पट्टी और उसके ऊपर 2 cm के 9 बराबर हिस्से।",
    hg: "a₁₀ hai 3 plus 9 times 2, yaani 21. 10th patti 21 cm lambi hogi: pehli patti aur uske upar 2 cm ke 9 barabar hisse." },
  "Each strip of 3, 5, 7, 9 and 11 cm stuck out 2 cm above the one before, and the tops were in a straight line. The strips of 1, 2, 4 and 8 cm stuck out by 1, 2 and 4 cm, and their tops bent upwards.": {
    hi: "3, 5, 7, 9 और 11 cm की हर पट्टी अपनी पहले वाली से 2 cm ऊपर निकली थी, और सिरे एक सीधी रेखा में थे। 1, 2, 4 और 8 cm की पट्टियाँ 1, 2 और 4 cm ऊपर निकलीं, और उनके सिरे ऊपर की ओर मुड़ गए।",
    hg: "3, 5, 7, 9 aur 11 cm ki har patti apni pehle wali se 2 cm upar nikli thi, aur sire ek seedhi line mein the. 1, 2, 4 aur 8 cm ki pattiyan 1, 2 aur 4 cm upar niklin, aur unke sire upar ki taraf mud gaye." },
  "A list of numbers is an arithmetic progression when every term differs from the one before it by the same amount, the common difference d. Then the strips rise in equal steps, and the nth term is a + (n − 1)d.": {
    hi: "संख्याओं की सूची समांतर श्रेढ़ी तब होती है जब हर पद अपने पहले वाले पद से एक ही मात्रा से अलग हो, यानी सार्व अंतर d से। तब पट्टियाँ बराबर सीढ़ियों में ऊपर उठती हैं, और nवाँ पद a + (n − 1)d होता है।",
    hg: "Numbers ki list arithmetic progression tab hoti hai jab har term apne pehle wale term se ek hi amount se alag ho, yaani common difference d se. Tab pattiyan barabar seedhiyon mein upar uthti hain, aur nth term a + (n − 1)d hota hai." },
  "Cut the strips with blunt-ended scissors, cutting away from your hand, and wipe off any extra glue.": {
    hi: "पट्टियाँ गोल नोक वाली कैंची से काटिए, कैंची हाथ से दूर की ओर चलाइए, और ज़्यादा गोंद पोंछ दीजिए।",
    hg: "Pattiyan gol nok wali kainchi se kaatiye, kainchi haath se door ki taraf chalaiye, aur zyada gond ponchh dijiye." },
  "Is 2, 6, 10, 14 an AP? What is d?": { hi: "क्या 2, 6, 10, 14 एक AP है? d क्या है?", hg: "Kya 2, 6, 10, 14 ek AP hai? d kya hai?" },
  "Yes. Each term is 4 more than the one before, so d = 4.": { hi: "हाँ। हर पद अपने पहले वाले से 4 ज़्यादा है, इसलिए d = 4।", hg: "Haan. Har term apne pehle wale se 4 zyada hai, isliye d = 4." },
  "Strips of 15, 12, 9 and 6 cm are pasted in that order. Is it an AP?": {
    hi: "15, 12, 9 और 6 cm की पट्टियाँ इसी क्रम में चिपकाई गई हैं। क्या यह AP है?",
    hg: "15, 12, 9 aur 6 cm ki pattiyan isi kram mein chipkaai gayi hain. Kya yeh AP hai?" },
  "Yes, with d = −3. The staircase goes down in equal steps.": {
    hi: "हाँ, d = −3 के साथ। सीढ़ी बराबर सीढ़ियों में नीचे उतरती है।",
    hg: "Haan, d = −3 ke saath. Seedhi barabar steps mein neeche utarti hai." },
  "Find the 20th term of 3, 5, 7, 9, …": { hi: "3, 5, 7, 9, … का 20वाँ पद निकालिए।", hg: "3, 5, 7, 9, … ka 20th term nikaaliye." },
};
