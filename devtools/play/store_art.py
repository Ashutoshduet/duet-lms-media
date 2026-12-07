#!/usr/bin/env python3
"""Google Play graphics for a DUET STEM app, made only from the official DUET STEM logo file as supplied
(robotics/brand/duet-stem-logo-light.png: light letters for dark backgrounds) – never redrawn, recoloured or stretched;
only scaled evenly. The emblem (the orange circle with flask, DNA and atoms) is cut out of that same file.
usage: store_art.py <app> <out dir> [front, back phone screenshots for English] [front, back for Hindi]
Writes icon-512.png (32-bit PNG), feature-1024x500-en.png and feature-1024x500-hi.png (24-bit PNG, no alpha)."""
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
}
def font(w, s): return ImageFont.truetype(FONT % w, s, layout_engine=ImageFont.Layout.RAQM)
def icon(app, out):
    t = TEXT[app]; n = 512; im = Image.new('RGBA', (n, n), t['bg'])
    s = int(n * 0.74); em = B.emblem().resize((s, s), Image.LANCZOS); im.alpha_composite(em, ((n - s) // 2, (n - s) // 2))
    im.save(os.path.join(out, 'icon-512.png'))
def rounded(img, r):
    m = Image.new('L', img.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, img.size[0] - 1, img.size[1] - 1), r, fill=255)
    o = img.convert('RGBA'); o.putalpha(m); return o
def feature(app, out, lang, shots):
    t = TEXT[app]; W, H = 1024, 500; bg = Image.new('RGBA', (W, H), t['bg']); d = ImageDraw.Draw(bg)
    # a quiet backdrop: two soft circles in a lighter navy (drawn here, no picture of anyone else's)
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    g.ellipse((560, -260, 1300, 480), fill=(255, 255, 255, 14)); g.ellipse((-260, 300, 360, 900), fill=(255, 255, 255, 10))
    bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(2)))
    logo = Image.open(B.LOGO).convert('RGBA'); lw = 470; logo = logo.resize((lw, round(logo.size[1] * lw / logo.size[0])), Image.LANCZOS)
    x0 = 64; bg.alpha_composite(logo, (x0, 120))
    tag, l1, l2 = t[lang]; y = 120 + logo.size[1] + 26
    f0 = font('Medium', 26); tw = d.textlength(tag, font=f0)
    d.rounded_rectangle((x0, y, x0 + tw + 34, y + 44), 22, fill='#FE6601'); d.text((x0 + 17, y + 5), tag, font=f0, fill='#ffffff')
    y += 66; d.text((x0, y), l1, font=font('Medium', 31), fill='#F4F1EA'); y += 50
    d.text((x0, y), l2, font=font('Regular', 21), fill='#C9D3E0')
    # the real app: phone screenshots in plain rounded frames (no device frame)
    # the second screenshot behind on the right, the first in front of it
    for p, x, top, h in ((shots[1], 778, 34, 420), (shots[0], 628, 64, 412)):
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
