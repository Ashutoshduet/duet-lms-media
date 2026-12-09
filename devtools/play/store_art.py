#!/usr/bin/env python3
"""Google Play graphics for a DUET STEM app, made only from the official DUET STEM logo file as supplied
(robotics/brand/duet-stem-logo-light.png: light letters for dark backgrounds) – never redrawn, recoloured or stretched;
only scaled evenly. The emblem (the orange circle with flask, DNA and atoms) is cut out of that same file.
usage: store_art.py <app> <out dir> [front, back phone screenshots for English] [front, back for Hindi]
Writes icon-512.png (32-bit PNG: the dark-letter logo on white), feature-1024x500-en.png and feature-1024x500-hi.png (24-bit PNG, no alpha)."""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'android'))
os.environ.setdefault('DUET_REPO', os.path.abspath(os.path.join(HERE, '..', '..')))
import build_android as B
FONT = '/usr/share/fonts/truetype/google-fonts/Poppins-%s.ttf'   # Poppins (OFL): Latin + Devanagari
TEXT = {
  'lms': {'bg': '#1B2A41',
          'en': ('LMS', 'Lessons, quizzes and class reports', 'Works offline  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('LMS', 'पाठ, क्विज़ और कक्षा की रिपोर्ट', 'बिना इंटरनेट भी  ·  English  ·  हिन्दी  ·  Hinglish')},
  'physics': {'bg': '#3B1E5E',
          'en': ('Physics Lab 360', 'Light, sound, force, motion, electricity and magnets in 3D', 'Classes 6–10  ·  Works offline  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('Physics Lab 360', 'प्रकाश, ध्वनि, बल, गति, विद्युत और चुंबक – 3D में', 'कक्षा 6–10  ·  बिना इंटरनेट भी  ·  English  ·  हिन्दी  ·  Hinglish')},
  'biology': {'bg': '#2E5E2A',
          'en': ('Biology Lab 360', 'Cells, plants, animals and their homes in 3D', 'Classes 6–10  ·  Works offline  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('Biology Lab 360', 'कोशिकाएँ, पौधे, जंतु और उनके आवास – 3D में', 'कक्षा 6–10  ·  बिना इंटरनेट भी  ·  English  ·  हिन्दी  ·  Hinglish')},
  'chemistry': {'bg': '#0B4A57',
          'en': ('Chemistry Lab 360', 'Acids, bases, salts, metals and reactions in 3D', 'Classes 6–10  ·  Works offline  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('Chemistry Lab 360', 'अम्ल, क्षारक, लवण, धातु और अभिक्रियाएँ – 3D में', 'कक्षा 6–10  ·  बिना इंटरनेट भी  ·  English  ·  हिन्दी  ·  Hinglish')},
  'maths': {'bg': '#5C1F33',
          'en': ('Maths Lab 360', 'Do maths with your own hands, in real places, in 3D', 'Classes 3–10  ·  Works offline  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('Maths Lab 360', 'असली जगहों में अपने हाथों से गणित – 3D में', 'कक्षा 3–10  ·  बिना इंटरनेट भी  ·  English  ·  हिन्दी  ·  Hinglish')},
  'science': {'bg': '#0F3460',
          'en': ('Science Lab 360', 'Chemistry, physics, biology and maths experiments in 3D', 'Classes 6–10  ·  Works offline  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('Science Lab 360', 'रसायन, भौतिकी, जीवविज्ञान और गणित के प्रयोग 3D में', 'कक्षा 6–10  ·  बिना इंटरनेट भी  ·  English  ·  हिन्दी  ·  Hinglish')},
  'drone': {'bg': '#14424F',
          'en': ('Drone Simulator', 'Fly a camera drone, an FPV racer or a tiny whoop with real flight physics', 'Free demo  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('Drone Simulator', 'असली उड़ान-भौतिकी के साथ कैमरा ड्रोन, FPV रेसर और टाइनी व्हूप उड़ाइए', 'मुफ़्त डेमो  ·  English  ·  हिन्दी  ·  Hinglish')},
  'body': {'bg': '#6A2C1A',
          'en': ('Human Body 360', 'Organs, bones and body systems in 3D – take them apart and see them work', 'Works offline  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('Human Body 360', 'अंग, हड्डियाँ और शरीर के तंत्र 3D में – खोलकर देखिए, काम करते देखिए', 'बिना इंटरनेट भी  ·  English  ·  हिन्दी  ·  Hinglish')},
  'space': {'bg': '#0B0D2A',
          'en': ('Solar System 360', 'Planets, moons, stars, spacecraft and real landings in 3D and 360°', 'Works offline  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('Solar System 360', 'ग्रह, चंद्रमा, तारे, अंतरिक्ष यान और असली लैंडिंग – 3D और 360° में', 'बिना इंटरनेट भी  ·  English  ·  हिन्दी  ·  Hinglish')},
  # Build 27: DUET Jugnu – the Jugnu green of its website (#146956)
  'jugnu': {'bg': '#146956',
          'en': ('DUET Jugnu', 'Code with blocks, Python and AI', 'Free demo  ·  Offline  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('DUET जुगनू', 'चित्र-ब्लॉक, Python और AI से कोडिंग', 'मुफ़्त डेमो  ·  बिना इंटरनेट भी  ·  English  ·  हिन्दी  ·  Hinglish')},  # (short lines: the phone pictures start at x 628)
  'robotics': {'bg': '#0E3A2F',
          'en': ('Robotics Lab 360', 'Build circuits, write code and watch them work in 3D', 'Classes 1–12  ·  Works offline  ·  English  ·  हिन्दी  ·  Hinglish'),
          'hi': ('Robotics Lab 360', 'सर्किट बनाइए, कोड लिखिए और 3D में चलता देखिए', 'कक्षा 1–12  ·  बिना इंटरनेट भी  ·  English  ·  हिन्दी  ·  Hinglish')},
}
def wrap(d, text, f, width):
    if d.textlength(text, font=f) <= width: return [text]   # as written (keeps the wide gaps around the dots)
    lines = []; sep = '  ·  ' if '  ·  ' in text else ' '   # a list "a  ·  b  ·  c" breaks only between its items
    for w in text.split(sep):
        t = (lines[-1] + sep + w) if lines else w
        if lines and d.textlength(t, font=f) <= width: lines[-1] = t
        else: lines.append(w)
    return lines
def font(w, s): return ImageFont.truetype(FONT % w, s, layout_engine=ImageFont.Layout.RAQM)
def icon(app, out):
    # owner's decision, 8 Dec 2026: the full DUET STEM logo with dark letters (brand/duet-stem-logo-dark.png, as on
    # duetstem.com) about 440 px wide on white, the same for every app; the feature graphics keep the app's colour
    n = 512; im = B.logo_icon(n, 440 / n)
    # Play: a 32-bit PNG, full-bleed and fully opaque (Play rounds the corners itself): every pixel's alpha is 255
    assert im.getchannel('A').getextrema() == (255, 255), 'the store icon must be fully opaque'
    im.save(os.path.join(out, 'icon-512.png'))
def rounded(img, r):
    m = Image.new('L', img.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, img.size[0] - 1, img.size[1] - 1), r, fill=255)
    o = img.convert('RGBA'); o.putalpha(m); return o
def feature(app, out, lang, shots):
    t = TEXT[app]; W, H = 1024, 500; bg = Image.new('RGBA', (W, H), t['bg']); d = ImageDraw.Draw(bg)
    land = bool(shots and shots[0] and Image.open(shots[0]).size[0] > Image.open(shots[0]).size[1]); top0 = 78 if land else 120
    # a quiet backdrop: two soft circles in a lighter navy (drawn here, no picture of anyone else's)
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    g.ellipse((560, -260, 1300, 480), fill=(255, 255, 255, 14)); g.ellipse((-260, 300, 360, 900), fill=(255, 255, 255, 10))
    bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(2)))
    logo = Image.open(B.LOGO).convert('RGBA'); lw = 440 if land else 470; logo = logo.resize((lw, round(logo.size[1] * lw / logo.size[0])), Image.LANCZOS)
    x0 = 64; bg.alpha_composite(logo, (x0, top0))
    tag, l1, l2 = t[lang]; y = top0 + logo.size[1] + 26
    f0 = font('Medium', 26); tw = d.textlength(tag, font=f0)
    d.rounded_rectangle((x0, y, x0 + tw + 34, y + 44), 22, fill='#D95200'); d.text((x0 + 17, y + 5), tag, font=f0, fill='#ffffff')
    f1 = font('Medium', 31); y += 66
    for ln in wrap(d, l1, f1, 470 if land else 900): d.text((x0, y), ln, font=f1, fill='#F4F1EA'); y += 44
    y += 6; f2 = font('Regular', 21 if not land else 19)
    for ln in wrap(d, l2, f2, 470 if land else 900): d.text((x0, y), ln, font=f2, fill='#C9D3E0'); y += 30
    # the real app: phone screenshots in plain rounded frames (no device frame)
    # the second screenshot behind on the right, the first in front of it (phone screens upright; landscape apps lying)
    spots = ((shots[1], 610, 40, 209), (shots[0], 548, 196, 243)) if land else ((shots[1], 778, 34, 420), (shots[0], 628, 64, 412))
    for p, x, top, h in spots:
        if not p: continue
        sh = Image.open(p).convert('RGB'); w = round(sh.size[0] * h / sh.size[1]); sh = rounded(sh.resize((w, h), Image.LANCZOS), 22)
        shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(shadow).rounded_rectangle((x + 6, top + 10, x + w + 6, top + h + 10), 24, fill=(0, 0, 0, 110))
        bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(10)))
        ring = Image.new('RGBA', (w + 8, h + 8), (0, 0, 0, 0)); ImageDraw.Draw(ring).rounded_rectangle((0, 0, w + 7, h + 7), 26, fill='#2C3E5C')
        bg.alpha_composite(ring, (x - 4, top - 4)); bg.alpha_composite(sh, (x, top))
    bg.convert('RGB').save(os.path.join(out, f'feature-1024x500-{lang}.png'))
if __name__ == '__main__':
    app, out = sys.argv[1], sys.argv[2]; a = sys.argv[3:7] + [None] * (4 - len(sys.argv[3:7])); os.makedirs(out, exist_ok=True)
    icon(app, out)
    feature(app, out, 'en', a[0:2]); feature(app, out, 'hi', [a[2] or a[0], a[3] or a[1]])
    print('done', sorted(os.listdir(out)))
