#!/usr/bin/env python3
"""Schneidet die 45 Schreibkarten aus dem PDF «Schreibideen: Extrablatt» (IQES online) aus
und schreibt sie als WebP (base64) nach app/schreibkarten/bilder.js.
Die Karten sind Quadrate mit 10 pt farbigem Rand, 2 × 3 pro Seite, Seiten 1–8 (Seite 9 = Lernwegplaner, weggelassen).
Aufruf: python3 schreibkarten_bauen.py Schreibkarten.pdf ziel.js [pixel=640] [qualitaet=74]
Braucht: pip install pymupdf pillow"""
import sys, io, base64
import pymupdf as fitz
from PIL import Image
pdf, ziel = sys.argv[1:3]
px = int(sys.argv[3]) if len(sys.argv) > 3 else 640
q = int(sys.argv[4]) if len(sys.argv) > 4 else 74
d = fitz.open(pdf)
karten = []
for pn in range(min(8, len(d))):
    p = d[pn]; rects = {}
    for dr in p.get_drawings():
        r = dr['rect']
        if r.width > 200 and r.height > 200 and abs(r.width - r.height) < 5 and dr.get('width'):
            rects[(round(r.y0), round(r.x0))] = (r, dr['width'], dr['color'])
    for key in sorted(rects):
        r, w, c = rects[key]
        clip = fitz.Rect(r.x0 - w / 2, r.y0 - w / 2, r.x1 + w / 2, r.y1 + w / 2)
        pix = p.get_pixmap(clip=clip, dpi=300)
        im = Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB').resize((px, px), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
        farbe = '#%02x%02x%02x' % tuple(int(x * 255) for x in c)
        karten.append((farbe, 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()))
with open(ziel, 'w', encoding='utf-8') as f:
    f.write('/* Schreibkarten aus «45 Schreibideen» (Extrablatt), © IQES online, www.iqesonline.net. Nur für den Unterricht mit Lizenz. Gebaut mit werkzeuge/schreibkarten_bauen.py */\n')
    f.write('window.SCHREIBKARTEN_BILDER = [\n' + ',\n'.join('{f:"%s",b:"%s"}' % k for k in karten) + '\n];\n')
print(len(karten), 'Karten,', sum(len(k[1]) for k in karten) // 1024, 'KB')
