#!/usr/bin/env python3
"""Baut aus src/planer.html zwei Apps: dist/AL-Planer.html (Lehrperson und Beamer) und dist/AL-Planer-Kinder.html.
Teile zwischen KIND- und LEHR-Marken kommen nur in die jeweilige App, alles andere in beide."""
import re
from pathlib import Path
H=Path(__file__).resolve().parent
s=(H/'src/planer.html').read_text('utf-8')
def app(weg,bleibt):
    t=re.sub(rf'<!--{weg}-->.*?<!--/{weg}-->\n?|/\*{weg}\*/.*?/\*/{weg}\*/\n?','',s,flags=re.S)
    t=re.sub(rf'<!--/?{bleibt}-->\n?|/\*/?{bleibt}\*/\n?','',t)
    assert 'KIND-->' not in t and 'LEHR-->' not in t
    return t
(H/'dist/AL-Planer.html').write_text(app('KIND','LEHR'),'utf-8')
(H/'dist/AL-Planer-Kinder.html').write_text(app('LEHR','KIND'),'utf-8')
for f in ('AL-Planer','AL-Planer-Kinder'):print(f,(H/f'dist/{f}.html').stat().st_size//1024,'KB')
