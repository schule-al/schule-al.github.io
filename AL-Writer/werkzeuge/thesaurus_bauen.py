#!/usr/bin/env python3
"""Baut den Synonym-Thesaurus fuer den Lektor (app/lektor/daten/thesaurus.js).
Quelle: OpenThesaurus (www.openthesaurus.de, Daniel Naber), Textversion, LGPL 2.1.
Gefiltert fuer Kinder: keine Umgangssprache, derben, veralteten oder Fachwoerter; nur haeufige Woerter (wordfreq, Zipf).
Aufruf: python3 thesaurus_bauen.py openthesaurus.txt ziel.js"""
import re, sys, gzip, base64
from wordfreq import zipf_frequency as z
src, ziel = sys.argv[1:3]
WEG = re.compile(r'\((?:[^)]*\b(?:ugs|derb|vulg|abwertend|veraltet|fachspr|österr|engl|salopp|Jargon|regional|Amtsdeutsch|amtssprachlich|scherzh|lat|fig|ironisch|bildungssprachlich|altertümlich|Slang|norddeutsch|süddeutsch|bayr|landschaftlich|militärisch|Jugendsprache|selten|franz|ital|span|medizinisch|biologisch|technisch|juristisch|historisch|Anglizismus|Neologismus|vulgär|zynisch|euphemistisch|Gaunersprache|rheinisch|berlinerisch|schwäbisch|sächsisch|DDR|Kinderspr|kindersprachlich|pejorativ|abschätzig|Soldatensprache|Schülersprache|Studentensprache|Seemannssprache|Sprichwort|Redensart|Zitat)\b[^)]*)\)')
OK_MARK = re.compile(r'\s*\((?:geh\.|schweiz\.)\)')
saetze, gesehen = [], set()
for line in open(src, encoding='utf-8'):
    if line.startswith('#') or not line.strip(): continue
    terme = []
    for t in line.strip().split(';'):
        t = t.strip()
        if WEG.search(t): continue
        t = OK_MARK.sub('', t).strip()
        if '(' in t or ')' in t or '/' in t or '.' in t or "'" in t or not t: continue
        t = t.replace('ß', 'ss')
        teile = t.split()
        if len(teile) > 2: continue
        if len(teile) == 1:
            if z(t, 'de') < 2.4: continue
        elif min(z(x, 'de') for x in teile) < 3.0: continue
        if t not in terme: terme.append(t)
    if len(terme) < 2: continue
    terme.sort(key=lambda w: -z(w, 'de'))
    k = ';'.join(terme)
    if k in gesehen: continue
    gesehen.add(k); saetze.append(k)
txt = '\n'.join(saetze).encode('utf-8'); gz = gzip.compress(txt, 9)
with open(ziel, 'w', encoding='utf-8') as fh:
    fh.write('/* Synonyme aus OpenThesaurus (www.openthesaurus.de, Daniel Naber), LGPL 2.1. Fuer Kinder gefiltert mit werkzeuge/thesaurus_bauen.py. gzip + base64. */\n')
    fh.write('self.LEKTOR_THESAURUS = "' + base64.b64encode(gz).decode() + '";\n')
print(len(saetze), 'Gruppen,', len(txt) // 1024, 'KB roh,', len(gz) // 1024, 'KB gz')
