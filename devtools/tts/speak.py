"""How a narration line is said: symbols, formulas and units become words (the screen text is unchanged).
Shared by gen.py (Piper, English) and gen_gcloud.py (Google Cloud Text-to-Speech, Hindi)."""
import re
# words the voices say badly: spell them for speech only (the screen text is unchanged)
FIX = {'en': [('pH', 'P H'), ('mL', 'millilitres'), ('°C', 'degrees Celsius'), ('→', 'gives'), ('·', ','), ('—', ','), ('NaOH', 'sodium hydroxide'), ('HCl', 'H C L'), ('CO₂', 'C O 2'), ('KMnO₄', 'potassium permanganate'), ('CuSO₄·5H₂O', 'copper sulphate penta-hydrate'), ('CuSO₄', 'copper sulphate'), ('NH₄Cl', 'ammonium chloride'), ('H₂', 'hydrogen'), ('HCF', 'H C F')],
       'hi': [('pH', 'पी एच'), ('mL', 'मिलीलीटर'), ('°C', 'डिग्री सेल्सियस'), ('→', 'से'), ('·', ','), ('—', ','), ('CO₂', 'सी ओ टू'), ('CuSO₄·5H₂O', 'कॉपर सल्फेट पेंटाहाइड्रेट'), ('CuSO₄', 'कॉपर सल्फेट'), ('NaOH', 'सोडियम हाइड्रॉक्साइड'), ('HCl', 'एच सी एल'), ('KMnO₄', 'पोटैशियम परमैंगनेट'), ('NH₄Cl', 'अमोनियम क्लोराइड'), ('HCF', 'एच सी एफ')]}
# particle-view captions are full of formulas and ion symbols: say their names instead
IONS = {'en': [('FeS', 'iron sulphide'), ('H₂S', 'hydrogen sulphide'), ('Na₂S₂O₃', 'sodium thiosulphate'), ('CuSO₄·5H₂O', 'copper sulphate crystals'), ('2H₂O → 2H₂ + O₂', 'two water molecules give two hydrogen molecules and one oxygen molecule'), ('e⁻', 'electron'), ('C₆H₁₂O₆', 'glucose'), ('C₂H₅OH', 'alcohol'), ('C₁₀H₈', 'naphthalene'), ('H₂SO₄', 'sulphuric acid'), ('SO₄²⁻', 'sulphate ion'), ('CO₃²⁻', 'carbonate ion'), ('HCO₃⁻', 'hydrogen carbonate ion'), ('NO₃⁻', 'nitrate ion'), ('MnO₄⁻', 'permanganate ion'), ('OH⁻', 'hydroxide ion'), ('Cl⁻', 'chloride ion'), ('I⁻', 'iodide ion'), ('H⁺', 'hydrogen ion'), ('Na⁺', 'sodium ion'), ('K⁺', 'potassium ion'), ('Pb²⁺', 'lead ion'), ('Cu²⁺', 'copper ion'), ('Ba²⁺', 'barium ion'), ('Fe²⁺', 'iron ion'), ('Fe³⁺', 'iron ion'), ('Zn²⁺', 'zinc ion'), ('Ca²⁺', 'calcium ion'), ('Mg²⁺', 'magnesium ion'), ('Al³⁺', 'aluminium ion'),
              ('Pb(NO₃)₂', 'lead nitrate'), ('PbI₂', 'lead iodide'), ('PbO', 'lead oxide'), ('Na₂ZnO₂', 'sodium zincate'), ('Ca(OH)₂', 'calcium hydroxide'), ('CaCO₃', 'calcium carbonate'), ('CaO', 'calcium oxide'), ('BaSO₄', 'barium sulphate'), ('FeSO₄', 'iron sulphate'), ('Fe₂O₃·xH₂O', 'hydrated iron oxide'), ('Fe₂O₃', 'iron oxide'), ('xH₂O', 'water'), ('H₂O', 'water'), ('NaCl', 'sodium chloride'), ('MgO', 'magnesium oxide'), ('NO₂', 'nitrogen dioxide'), ('O₂', 'oxygen'), ('CO₃', 'carbonate'), ('SO₄', 'sulphate')],
        'hi': [('FeS', 'आयरन सल्फ़ाइड'), ('H₂S', 'हाइड्रोजन सल्फ़ाइड'), ('Na₂S₂O₃', 'सोडियम थायोसल्फ़ेट'), ('CuSO₄·5H₂O', 'कॉपर सल्फ़ेट के क्रिस्टल'), ('2H₂O → 2H₂ + O₂', 'पानी के दो अणु, हाइड्रोजन के दो अणु और ऑक्सीजन का एक अणु देते हैं'), ('e⁻', 'इलेक्ट्रॉन'), ('C₆H₁₂O₆', 'ग्लूकोज़'), ('C₂H₅OH', 'ऐल्कोहॉल'), ('C₁₀H₈', 'नैफ़्थलीन'), ('H₂SO₄', 'सल्फ्यूरिक अम्ल'), ('SO₄²⁻', 'सल्फेट आयन'), ('CO₃²⁻', 'कार्बोनेट आयन'), ('HCO₃⁻', 'हाइड्रोजन कार्बोनेट आयन'), ('NO₃⁻', 'नाइट्रेट आयन'), ('MnO₄⁻', 'परमैंगनेट आयन'), ('OH⁻', 'हाइड्रॉक्साइड आयन'), ('Cl⁻', 'क्लोराइड आयन'), ('I⁻', 'आयोडाइड आयन'), ('H⁺', 'हाइड्रोजन आयन'), ('Na⁺', 'सोडियम आयन'), ('K⁺', 'पोटैशियम आयन'), ('Pb²⁺', 'लेड आयन'), ('Cu²⁺', 'कॉपर आयन'), ('Ba²⁺', 'बेरियम आयन'), ('Fe²⁺', 'आयरन आयन'), ('Fe³⁺', 'आयरन आयन'), ('Zn²⁺', 'ज़िंक आयन'), ('Ca²⁺', 'कैल्शियम आयन'), ('Mg²⁺', 'मैग्नीशियम आयन'), ('Al³⁺', 'एल्युमिनियम आयन'),
              ('Pb(NO₃)₂', 'लेड नाइट्रेट'), ('PbI₂', 'लेड आयोडाइड'), ('PbO', 'लेड ऑक्साइड'), ('Na₂ZnO₂', 'सोडियम ज़िंकेट'), ('Ca(OH)₂', 'कैल्शियम हाइड्रॉक्साइड'), ('CaCO₃', 'कैल्शियम कार्बोनेट'), ('CaO', 'कैल्शियम ऑक्साइड'), ('BaSO₄', 'बेरियम सल्फेट'), ('FeSO₄', 'आयरन सल्फेट'), ('Fe₂O₃·xH₂O', 'जलयुक्त आयरन ऑक्साइड'), ('Fe₂O₃', 'आयरन ऑक्साइड'), ('xH₂O', 'पानी'), ('H₂O', 'पानी'), ('NaCl', 'सोडियम क्लोराइड'), ('MgO', 'मैग्नीशियम ऑक्साइड'), ('NO₂', 'नाइट्रोजन डाइऑक्साइड'), ('O₂', 'ऑक्सीजन'), ('CO₃', 'कार्बोनेट'), ('SO₄', 'सल्फेट')]}
ATOMS = {'en': {'Mg': 'magnesium', 'O': 'oxygen', 'H': 'hydrogen', 'Fe': 'iron', 'Cu': 'copper', 'Zn': 'zinc', 'Al': 'aluminium', 'Pb': 'lead', 'C': 'carbon', 'Na': 'sodium', 'Cl': 'chlorine', 'I': 'iodine', 'K': 'potassium', 'Ba': 'barium', 'Ca': 'calcium', 'S': 'sulphur', 'N': 'nitrogen'},
         'hi': {'Mg': 'मैग्नीशियम', 'O': 'ऑक्सीजन', 'H': 'हाइड्रोजन', 'Fe': 'आयरन', 'Cu': 'कॉपर', 'Zn': 'ज़िंक', 'Al': 'एल्युमिनियम', 'Pb': 'लेड', 'C': 'कार्बन', 'Na': 'सोडियम', 'Cl': 'क्लोरीन', 'I': 'आयोडीन', 'K': 'पोटैशियम', 'Ba': 'बेरियम', 'Ca': 'कैल्शियम', 'S': 'सल्फर', 'N': 'नाइट्रोजन'}}
FORMULA_IN_PARENS = re.compile(r'\s*\((?:[A-Z][a-z]?|[₀-₉²³⁺⁻()·x])+\)')

# physics symbols and units, said as words (numbers stay numbers)
PHYS = {'en': [(r'Ω m\b', ' ohm metre'), (r'(\d)\s*Ω', r'\1 ohms'), (r'Ω', ' ohm'), (r'(\d)\s*kPa\b', r'\1 kilopascals'), (r'(\d)\s*Hz\b', r'\1 hertz'), (r'(\d)\s*N\b', r'\1 newtons'), (r'(\d)\s*A\b', r'\1 amperes'), (r'(\d)\s*V\b', r'\1 volts'), (r'(\d)\s*D\b', r'\1 dioptres'),
               (r'(\d)\s*cm³', r'\1 cubic centimetres'), (r'g/cm³', 'grams per cubic centimetre'), (r'kg/m³', 'kilograms per cubic metre'), (r's²/m', 'seconds squared per metre'), (r'm/s²', 'metres per second squared'), (r'(\d)\s*cm\b', r'\1 centimetres'), (r'(\d)\s*mm\b', r'\1 millimetres'), (r'(\d)\s*kg\b', r'\1 kilograms'), (r'(\d)\s*g\b', r'\1 grams'), (r'(\d)\s*s\b', r'\1 seconds'), (r'(\d)\s*m\b', r'\1 metres'),
               (r'∠', 'angle '), (r'²', ' squared'), (r'³', ' cubed'), (r'≈', ' about '), (r'−', ' minus '), (r'×', ' times '), (r'÷', ' divided by '), (r'°', ' degrees'), (r'₁', ' 1'), (r'₂', ' 2'), (r'₃', ' 3'), (r'′', ' dash'), (r'…', ' to '), (r'√', 'square root of ')],
        'hi': [(r'Ω m\b', ' ओम मीटर'), (r'(\d)\s*Ω', r'\1 ओम'), (r'Ω', ' ओम'), (r'(\d)\s*kPa\b', r'\1 किलोपास्कल'), (r'(\d)\s*Hz\b', r'\1 हर्ट्ज़'), (r'(\d)\s*N\b', r'\1 न्यूटन'), (r'(\d)\s*A\b', r'\1 ऐम्पियर'), (r'(\d)\s*V\b', r'\1 वोल्ट'), (r'(\d)\s*D\b', r'\1 डायॉप्टर'),
               (r'(\d)\s*cm³', r'\1 घन सेंटीमीटर'), (r'g/cm³', 'ग्राम प्रति घन सेंटीमीटर'), (r'kg/m³', 'किलोग्राम प्रति घन मीटर'), (r's²/m', 'वर्ग सेकंड प्रति मीटर'), (r'm/s²', 'मीटर प्रति वर्ग सेकंड'), (r'(\d)\s*kg m/s\b', r'\1 किलोग्राम मीटर प्रति सेकंड'), (r'(\d)\s*m/s\b', r'\1 मीटर प्रति सेकंड'), (r'(\d)\s*s²', r'\1 वर्ग सेकंड'),
               (r'(\d)\s*kJ\b', r'\1 किलोजूल'), (r'(\d)\s*km\b', r'\1 किलोमीटर'), (r'(\d)\s*min\b', r'\1 मिनट'), (r'(\d)\s*J\b', r'\1 जूल'), (r'(\d)\s*W\b', r'\1 वॉट'), (r'°C', ' डिग्री सेल्सियस'),  # Dec 2026 labs re-voice: before '°' and the single letters (was 'डिग्रीसी', 'kJ', 'मीटर/s')
               (r'(\d)\s*cm\b', r'\1 सेंटीमीटर'), (r'(\d)\s*mm\b', r'\1 मिलीमीटर'), (r'(\d)\s*kg\b', r'\1 किलोग्राम'), (r'(\d)\s*g\b', r'\1 ग्राम'), (r'(\d)\s*s\b', r'\1 सेकंड'), (r'(\d)\s*m\b', r'\1 मीटर'),
               (r'(\d)\s*सेमी', r'\1 सेंटीमीटर'), (r'∠', 'कोण '), (r'²', ' वर्ग'), (r'³', ' घन'), (r'≈', ' लगभग '), (r'−', ' माइनस '), (r'×', ' गुणा '), (r'÷', ' भाग '), (r'°', ' डिग्री'), (r'₁', ' 1'), (r'₂', ' 2'), (r'₃', ' 3'), (r'′', ' डैश'), (r'…', ' से '), (r'√', 'वर्गमूल ')]}
# maths: symbols said as words (applied before the physics list)
MATH = {'en': [(r'(\d) :: (\d)', r'\1, as, \2'), (r'(\d) : (\d)', r'\1 to \2'), (r'⅔ × ', 'two thirds of '), (r'⅔', 'two thirds'), (r'4/3', 'four thirds'), (r'(\d)ab\b', r'\1 a b'), (r'\bab\b', 'a b'), (r'θ', 'theta'), (r'⅓ πr²h', 'one third pi r squared h'), (r'πr²h', 'pi r squared h'), (r'πr²', 'pi r squared'), (r'πr', 'pi r'), (r'π', 'pi'), (r'⅓', 'one third'), (r'½', 'one half'), (r'¾', 'three quarters'), (r'¼', 'one quarter'), (r'⅛', 'one eighth'), (r'\)/\(', ') by ('), (r'(\d+)/(\d+)', r'\1 by \2'),
               (r'(\d)\s*cm²', r'\1 square centimetres'), (r'\bn³', 'n cubed'), (r' \+ ', ' plus '), (r' = ', ' equals '), (r'…\s*', ', and so on. ')],
        'hi': [(r'(\d) :: (\d)', r'\1, वैसे ही जैसे, \2'), (r'(\d) : (\d)', r'\1 अनुपात \2'), (r'⅔', 'दो-तिहाई'), (r'4/3', 'चार-तिहाई'), (r'(\d)ab\b', r'\1 ए बी'), (r'\bab\b', 'ए बी'), (r'θ', 'थीटा'), (r'\btan\b', 'टैन'), (r'⅓ πr²h', 'एक-तिहाई पाई आर वर्ग एच'), (r'πr²h', 'पाई आर वर्ग एच'), (r'πr²', 'पाई आर वर्ग'), (r'πr', 'पाई आर'), (r'π', 'पाई'), (r'⅓', 'एक-तिहाई'), (r'½', 'एक बटा दो'), (r'¾', 'तीन बटा चार'), (r'¼', 'एक बटा चार'), (r'⅛', 'एक बटा आठ'), (r'\)/\(', ') बटा ('), (r'(\d+)/(\d+)', r'\1 बटा \2'),
               (r'(\d)\s*cm²', r'\1 वर्ग सेंटीमीटर'), (r' \+ ', ' प्लस '), (r' = ', ' बराबर '), (r'…\s*', ', इसी तरह आगे। ')]}
LETTERS_HI = {'a': 'ए', 'b': 'बी', 'c': 'सी', 'd': 'डी', 'x': 'एक्स', 'y': 'वाई', 'h': 'एच', 'l': 'एल', 'm': 'एम', 'n': 'एन', 'r': 'आर', 't': 'टी', 'A': 'ए', 'B': 'बी', 'C': 'सी', 'D': 'डी', 'H': 'एच', 'O': 'ओ', 'P': 'पी', 'Q': 'क्यू', 'V': 'वी'}
W = r'[\w\u0900-\u097F]'
# a formula said as its name right after that name ("लेड आयोडाइड PbI₂", "ज़िंक Zn²⁺" -> "ज़िंक आयन"): the name is said once.
# The names put in are marked (\x01 … \x02) so only words right before them are dropped, never a word said twice on purpose.
NAMED = re.compile(rf'(?<!{W})({W}+(?: {W}+)?) \x01(?=\1(?!{W}))')
def unmark(t): return NAMED.sub('\x01', t).replace('\x01', '').replace('\x02', '')


# ---- Hindi only (Google voice, listening review of the labs, 10 Dec 2026): what the reviewer heard said wrong ----
LETTER_NAMES = {'A': 'ए', 'B': 'बी', 'C': 'सी', 'D': 'डी', 'E': 'ई', 'F': 'एफ', 'G': 'जी', 'H': 'एच', 'I': 'आई', 'J': 'जे', 'K': 'के', 'L': 'एल', 'M': 'एम',
                'N': 'एन', 'O': 'ओ', 'P': 'पी', 'Q': 'क्यू', 'R': 'आर', 'S': 'एस', 'T': 'टी', 'U': 'यू', 'V': 'वी', 'W': 'डब्ल्यू', 'X': 'एक्स', 'Y': 'वाई', 'Z': 'ज़ेड'}
SUBS = str.maketrans('₀₁₂₃₄₅₆₇₈₉', '0123456789')
# a formula given in brackets after its name ("हाइड्रोजन क्लोराइड (HCl)") is left out; brackets that are part of a formula
# (Ca(OH)₂, Pb(NO₃)₂, Al₂(SO₄)₃, (NH₄)₂SO₄: a letter before "(" or a subscript after ")") stay, so the formula is read whole
FORMULA_GLOSS_HI = re.compile(r'(?<![A-Za-z₀-₉)])\s*\(–?(?:[A-Z][a-z]?|[₀-₉²³⁺⁻·x]|\((?:[A-Z][a-z]?|[₀-₉])+\))+\)(?![₀-₉²³⁺⁻A-Za-z(])')
FTOK = r'\d*(?:[A-Z][a-z]?|[₀-₉])+'
EQUATION = re.compile(rf'(?<![A-Za-z\d₀-₉]){FTOK}(?:\s*[+→]\s*{FTOK})+(?![A-Za-z₀-₉⁺⁻²³(])')
ELEMENTS = set('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Ti Cr Mn Fe Co Ni Cu Zn Br Ag Sn I Ba Pt Au Hg Pb'.split())
FORMULA_TOKEN = re.compile(r'(?<![A-Za-z\u0900-\u097F])(\d*)((?:[A-Z][a-z]?[₀-₉]*)+)(?![A-Za-z])')

def spell(tok):
    """a formula said letter by letter: 2AgCl -> "2 ए जी सी एल", Cl₂ -> "सी एल 2" (Ag, Na, Fe … are never said as a syllable)"""
    m = re.match(r'(\d*)(.*)', tok); out = [m.group(1)] if m.group(1) else []
    for ch in m.group(2):
        if ch.isalpha(): out.append(LETTER_NAMES[ch.upper()])
        elif ch in '₀₁₂₃₄₅₆₇₈₉': out.append(ch.translate(SUBS))
    return ' '.join(out)

def is_formula(body):
    parts = re.findall(r'[A-Z][a-z]?', body)
    return bool(parts) and all(p in ELEMENTS for p in parts) and (any(len(p) == 2 for p in parts) or re.search('[₀-₉]', body))

def prep_hi(t):
    """before the formulas and symbols are turned into words"""
    # ions given in brackets after the name ("सोडियम एथॉक्साइड (C₂H₅O⁻ Na⁺)") are left out like a single formula
    t = re.sub(r'(?<=[\u0900-\u097F])\s*\((?:[A-Z][a-z]?|[₀-₉²³⁺⁻·])+(?: (?:[A-Z][a-z]?|[₀-₉²³⁺⁻·])+)+\)', '', t)
    for f, n in LAB_NAMES_HI: t = t.replace(f, '\x01' + n + '\x02')
    t = t.replace('±', ' प्लस-माइनस ')
    t = re.sub(r'(?<![A-Za-z])([A-Za-z])\(([A-Za-z])\)', r'\1 \2', t)                                    # p(x), P(E) -> "पी एक्स", "पी ई"
    t = re.sub(r'(?<![A-Za-z])R([sp])(?![A-Za-z])', r'R \1', t)                                            # Rs, Rp -> "आर एस", "आर पी"
    t = t.replace('ₙ', ' n')                                                                                # aₙ -> "ए एन"
    t = re.sub(r'([0-9A-Za-z)])([⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ⁻]+)(?![⁺⁻²³])', power, t)                                        # 2⁴ -> "2 की घात 4"
    t = re.sub(r'(?<![\d,.])\d{1,3}(?:,\d{2,3})*,\d{3}(?!\d|,\d)', lambda m: m.group(0).replace(',', ''), t)   # 99,985 -> 99985 (said as one number)
    t = re.sub(r'₹\s*(\d+(?:\.\d+)?)', r'\1 रुपये', t)                                                      # ₹735 -> 735 रुपये (a comma after it stays a comma)
    # a sum that ends in rupees: the last "रुपये" is not the last word (review round 2: the voice swallowed it there)
    t = re.sub(r'(\d) रुपये = (\d+(?:\.\d+)?) रुपये(\s*[।.!?])', r'\1 रुपये, = \2 रुपये हैं\3', t)
    t = re.sub(r'(?<=, )(\d+(?:\.\d+)?) रुपये([।.])\s*$', r'\1 रुपये का\2', t)                              # "10 टिकट, 100 रुपये।" -> "… 100 रुपये का।"
    # letters joined by a dash are two names, not a minus: "T² – L ग्राफ़" -> "T² और L का ग्राफ़"; N–S -> N-S
    t = re.sub(r'(?<![A-Za-z])([A-Za-z][²³]?)\s*–\s*([A-Za-z][²³]?)(?![A-Za-z])(\s*ग्राफ़)', r'\1 और \2 का\3', t)
    t = re.sub(r'(?<![A-Za-z])([A-Za-z])–([A-Za-z])(?![A-Za-z])', r'\1-\2', t)
    t = re.sub(r'(?<!\S)–(?=[A-Z])', '', t)                                                                      # "–OH ग्रुप" -> "OH ग्रुप" (not a minus)
    if '√(' not in t:
        # a bracket to a power: (a + b)² -> "a + b पूरे का वर्ग"; brackets side by side are multiplied: "(a + b), गुणा, (a − b)"
        t = re.sub(r'\(([^()]+)\)([²³])(\s*=)?', lambda m: m.group(1) + (' पूरे का वर्ग' if m.group(2) == '²' else ' पूरे का घन') + (', =' if m.group(3) else ''), t)
        t = re.sub(r'\)\s*(?:×\s*)?\(', '), गुणा, (', t)
    t = t.replace('एक H₂O ', 'पानी के एक अणु ')
    # a name in Latin letters right after the same name in Devanagari ("रियो (Rhoeo)") is said once
    t = re.sub(r'([\u0900-\u097F]+)\s*\(([A-Z][a-z]{2,})\)', lambda m: m.group(1) if m.group(1)[0] in INITIAL.get(m.group(2)[0].lower(), '') else m.group(0), t)
    # an equation whose formulas have no names here is said letter by letter, the same way all through:
    # "2AgCl → 2Ag + Cl₂" -> "2 ए जी सी एल से 2 ए जी प्लस सी एल 2" (equations with names, as in IONS, are left to IONS)
    names = dict(IONS['hi'])
    def eq(m):
        x = m.group(0)
        if '→' not in x or x in names: return x
        toks = re.findall(FTOK, x)
        if all(re.sub(r'^\d+', '', k) in names for k in toks): return x
        return re.sub(FTOK, lambda k: spell(k.group(0)), x).replace('→', 'से').replace('+', 'प्लस')
    return EQUATION.sub(eq, t)

# the Devanagari letters a Latin name can start with ("रियो (Rhoeo)": the same name twice)
INITIAL = {'a': 'अआऐए', 'b': 'ब', 'c': 'कसच', 'd': 'डद', 'e': 'एइई', 'f': 'फ', 'g': 'गज', 'h': 'ह', 'i': 'इई', 'j': 'ज', 'k': 'क', 'l': 'ल', 'm': 'म',
           'n': 'न', 'o': 'ओऑ', 'p': 'पफ', 'q': 'क', 'r': 'र', 's': 'सश', 't': 'टतथ', 'u': 'उऊय', 'v': 'वब', 'w': 'व', 'x': 'ज़', 'y': 'य', 'z': 'ज़ज'}

def power(m):
    """a power written small: 2⁴, 2¹⁰, rⁿ⁻¹ -> "2 की घात 4", "r की घात n − 1" (², ³ alone are वर्ग / घन; ion charges stay)"""
    e = m.group(2)
    if e in ('²', '³') or e[0] == '⁻' or e[-1] == '⁻': return m.group(0)
    return m.group(1) + ' की घात ' + e.translate(str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ', '0123456789n')).replace('⁻', ' − ')

# formulas the labs' lines use that IONS has no name for (or that IONS would read wrong: CO₂ as "सी" + O₂ = "सीऑक्सीजन",
# FeSO₄ as FeS + "ओ₄"); NaHCO₃ is spelled as the line spells its name, so "…हाइड्रोजनकार्बोनेट, NaHCO₃" says it once
LAB_NAMES_HI = [('H₃O⁺', 'हाइड्रोनियम आयन'), ('C₂H₅O⁻', 'एथॉक्साइड आयन'), ('NaHCO₃', 'सोडियम हाइड्रोजनकार्बोनेट'), ('FeSO₄', 'आयरन सल्फ़ेट'),
                ('MnO₂', 'मैंगनीज़ डाइऑक्साइड'), ('CuO', 'कॉपर ऑक्साइड'), ('CO₂', 'सी ओ टू')]

CAPS_WORDS = {'TARE', 'RAVI'}
LN = '|'.join(sorted(set(LETTER_NAMES.values()), key=len, reverse=True))

def post_hi(t):
    """after the formulas and symbols are words: what is still in Latin letters"""
    # a formula left (no name here) is spelled: AgCl -> ए जी सी एल
    t = FORMULA_TOKEN.sub(lambda m: apart(m, spell(m.group(0))) if is_formula(m.group(2)) else m.group(0), t)
    # "/" between letters or words is "बटा": T वर्ग/L -> टी वर्ग बटा एल, AD/DB -> AD बटा DB
    t = re.sub(r'(?<=[A-Za-z\u0900-\u097F²³)\d])\s*/\s*(?=[A-Za-z(])|(?<=[A-Za-z)])\s*/\s*(?=[\u0900-\u097F\d])', ' बटा ', t)
    # "/" between letters already said by their names: सी/ए -> सी बटा ए
    t = re.sub(rf'(?<![\u0900-\u097F])({LN})\s*/\s*(?=(?:{LN})(?![\u0900-\u097F])|\d|\()', r'\1 बटा ', t)
    # two variables written together in algebra (3ab, 4ac, bd) are said letter by letter
    t = re.sub(r'(?<![A-Za-z])(ab|ac|ad|bc|bd|cd|xy|ax|bx|ay|by)(?![A-Za-z])', lambda m: apart(m, ' '.join(LETTER_NAMES[c.upper()] for c in m.group(1))), t)
    # capital letters are points or short forms, said letter by letter (AD, ON, IN, UP would be read as English words):
    # AD -> ए डी, ADE -> ए डी ई, LED -> एल ई डी, ABCD -> ए बी सी डी; real words in capitals (TARE, RAVI) stay words
    t = re.sub(r'(?<![A-Za-z])([A-Z]{2,4})(?![A-Za-z])', lambda m: m.group(0) if m.group(1) in CAPS_WORDS else apart(m, ' '.join(LETTER_NAMES[c] for c in m.group(1))), t)
    # a single Latin letter (a variable or a point) is said by its name, apart from the words around it: T -> टी, 2F -> 2 एफ
    t = re.sub(r'(?<![A-Za-z])([A-Za-z])(?![A-Za-z])', lambda m: apart(m, LETTER_NAMES[m.group(1).upper()]), t)
    return re.sub(r'  +', ' ', t)

def apart(m, word):
    """word in place of m, with a space before / after it only where it would touch a letter or digit"""
    s = m.string; a = s[m.start() - 1] if m.start() else ' '; b = s[m.end()] if m.end() < len(s) else ' '
    w = r'[\w\u0900-\u0963\u0966-\u097F]'  # a letter or digit (not the danda । ॥)
    return (' ' if re.match(w, a) else '') + word + (' ' if re.match(w, b) else '')

NAMED_AFTER = re.compile(rf'(?<!{W})({W}+ {W}+), \x01[^\x01\x02]*?\1\x02')  # "पानी वाला आयरन ऑक्साइड, Fe₂O₃·xH₂O" -> the name once


def speak(t, L, lab=False):
    """lab=True: a line of the labs (Science, Physics, Chemistry, Biology, Maths Lab 360); the Hindi rules of the labs'
    listening review (prep_hi / post_hi) apply to their lines only, so Human Body 360's Hindi is said as before"""
    MULT = '×' in t; H = L == 'hi' and lab
    if H: t = prep_hi(t)
    t = (FORMULA_GLOSS_HI if H else FORMULA_IN_PARENS).sub('', t)  # "oxygen molecules (O₂)" -> "oxygen molecules"
    for a, b in IONS[L]: t = t.replace(a, '\x01' + b + '\x02')
    if H: t = NAMED_AFTER.sub(r'\1', t)
    t = unmark(t)
    for a, b in MATH[L]: t = re.sub(a, b, t)
    t = re.sub(r'10⁻([⁰¹²³⁴⁵⁶⁷⁸⁹]+)', lambda m: ('10 to the power minus ' if L == 'en' else '10 की घात माइनस ') + m.group(1).translate(str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹', '0123456789')), t)
    for a, b in PHYS[L]: t = re.sub(a, b, t)
    t = re.sub(r'\s+', ' ', t).strip()
    for a, b in FIX[L]: t = t.replace(a, b)
    if L == 'hi': t = re.sub(r'(?<![A-Za-z])ABC(?![A-Za-z])', (lambda m: apart(m, 'ए बी सी')) if H else 'ए बी सी', t); t = re.sub(r'(?<![A-Za-z])([abcdxyhlmnrtABCDHOPQV])(?![A-Za-z])', lambda m: apart(m, LETTERS_HI[m.group(1)]) if H else LETTERS_HI[m.group(1)], t)
    AT = lambda m: '\x01' + ATOMS[L][m.group(1)] + '\x02'
    if L == 'en': t = re.sub(r'(?<![A-Za-z])(Mg|Fe|Cu|Zn|Al|Pb|Na|Cl|Ba|Ca|[OHCIKSN])(?![A-Za-z₀-₉])', AT, t) if re.search(r'\b(?:atoms?|ions?|molecules?)\b', t) else t
    else: t = re.sub(r'(?<![A-Za-z])(Mg|Fe|Cu|Zn|Al|Pb|Na|Cl|Ba|Ca|[OHCIKSN])(?![A-Za-z₀-₉])', AT, t) if re.search(r'(परमाणु|आयन|अणु|एटम|मॉलिक्यूल|आयनों)', t) else re.sub(r'(?<![A-Za-z])(Mg|Fe|Cu|Zn|Al|Pb|Na|Cl|Ba|Ca)(?![A-Za-z₀-₉])', AT, t) # single letters (I, N, O, S, C …) are physics symbols unless atoms are being talked about
    t = unmark(t)
    t = re.sub(r'\bion (ions?)\b', r'\1', t); t = t.replace('आयन आयनों', 'आयनों').replace('आयन आयन', 'आयन')
    # "lead iodide, lead iodide" -> once; only a repeat after a comma and a space is joined: words said twice on purpose
    # (धीरे-धीरे, अलग अलग, छोटे छोटे, साथ साथ, बार बार, एक एक, "smaller and smaller") and Indian numbers (1,00,00,000)
    # stay as they are; not in sums like 3 × 3 × 8
    if not MULT: t = re.sub(rf'(?<!{W})({W}+(?: {W}+)?),\s+\1(?!{W})', r'\1', t)
    if H: t = post_hi(t)
    return t
