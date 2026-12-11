#!/usr/bin/env python3
"""Baut das Wortformen-Lexikon fuer den Lektor (app/lektor/daten/lexikon.js).
Quelle: german-pos-dict von LanguageTool (CC BY-SA 4.0), ausgelesen als TSV (Form, Lemma, Merkmale),
Haeufigkeiten aus wordfreq (CC BY-SA 4.0), Wortauswahl: haeufigste 30'000 Grundformen (Langle-Liste, CC BY-SA 4.0).
Aufruf: python3 lexikon_bauen.py german.tsv freq.json ziel.js
Format pro Zeile: Form TAB Code. Code = Wortarten, dann Felder:
  /mfnx  Geschlecht Nomen     .nadgNADG Fall Nomen (klein = Einzahl, gross = Mehrzahl)
  *nm..  Begleiter: Fall+Zahl/Geschlecht (m f n = Einzahl, p = Mehrzahl)   !I/!D Begleiter-Art (ein-/der-Typ)
  +nmd.. Adjektiv attributiv: Fall, Zahl/Geschlecht, Deklination (d schwach, i gemischt, s stark)
  ~p1..  Verb finit: p/q Praesens Ein-/Mehrzahl, P/Q Praeteritum, Ziffer = Person
  S      Verbform nur im Nebensatz (mitteilte = teilte … mit)
  ^nadg  Praeposition: verlangter Fall     =lemma  Grundform (bei Verben)     #z  Haeufigkeit (Zipf, ganzzahlig)
"""
import json, collections, gzip, sys, base64
from wordfreq import zipf_frequency
src, freqf, ziel = sys.argv[1:4]
N = 30000
top = set(w.lower().replace('ß', 'ss') for w in json.load(open(freqf))[:N])
CL = {'SUB':'N','EIG':'E','VER':'V','ADJ':'A','ADV':'D','ART':'R','PRO':'O','PRP':'P','KON':'K','ZAL':'Z','INJ':'J','NEG':'D','PA2':'2','PA1':'1','ZUS':'U','ABK':'B'}
GEN = {'MAS':'m','FEM':'f','NEU':'n','NOG':'x','ALG':'x'}
KAS = {'NOM':'n','AKK':'a','DAT':'d','GEN':'g'}
EINTYP = {'ein','kein','mein','dein','sein','ihr','unser','euer'}
IMMER = ('PRO','ART','PRP','KON','ADV','ZAL','NEG','INJ','ZUS')
forms = collections.defaultdict(lambda: collections.defaultdict(set))
lem = collections.defaultdict(set)
for line in open(src, encoding='utf-8'):
    form, lemma, tag = line.rstrip('\n').split('\t')
    form = form.replace('ß', 'ss'); lemma = lemma.replace('ß', 'ss')
    p = tag.split(':'); c = p[0]
    if lemma.lower() not in top and c not in IMMER: continue
    if c in ('PA1', 'PA2') and 'PRD' not in p: continue
    if c == 'ADJ' and ('KOM' in p or 'SUP' in p) and 'PRD' not in p: continue
    k = CL.get(c)
    if not k: continue
    f = forms[form]; f[k]
    if c in ('SUB', 'EIG'):
        if len(p) > 3 and p[1] in KAS and p[3] in GEN:
            f['g'].add(GEN[p[3]]); f['k'].add(KAS[p[1]] if p[2] == 'SIN' else KAS[p[1]].upper())
        if c == 'SUB': lem[form].add(lemma)
    elif c == 'VER':
        if p[1] in ('1', '2', '3') and p[3] in ('PRÄ', 'PRT'):
            f['v'].add(('pq' if p[3] == 'PRÄ' else 'PQ')[0 if p[2] == 'SIN' else 1] + p[1])
            f['neb' if 'NEB' in p else 'haupt']
        elif p[1] == 'INF': f['i']
        elif p[1] == 'IMP': f['m']
        elif p[1] == 'PA2': f['2']
        if p[1] in ('1', '2', '3', 'INF', 'PA2'): lem[form].add(lemma)
    elif c == 'PRP':
        for x in p[1:]:
            for y in x.split('+'):
                if y in KAS: f['c'].add(KAS[y])
    elif c == 'ART' or (c == 'PRO' and ('BEG' in p or 'B/S' in p)):
        ka = next((x for x in p if x in KAS), None); nu = next((x for x in p if x in ('SIN', 'PLU')), None); ge = next((x for x in p if x in GEN), None)
        if ka and nu and ge:
            f['t'].add(KAS[ka] + ('p' if nu == 'PLU' else GEN[ge] if GEN[ge] != 'x' else 'm'))
            f['T'].add('I' if lemma.lower() in EINTYP else 'D')
    elif c == 'ADJ' and len(p) >= 6 and p[1] in KAS and p[5] in ('DEF', 'IND', 'SOL'):
        f['a'].add(KAS[p[1]] + ('p' if p[2] == 'PLU' else GEN.get(p[3], 'm')) + {'DEF':'d','IND':'i','SOL':'s'}[p[5]])
        lem[form].add(lemma)
out = []
for form in sorted(forms):
    f = forms[form]; s = ''
    for k in 'NEVADROPKZJ12Uim':
        if k in f: s += k
    if 'neb' in f and 'haupt' not in f: s += 'S'
    for k, pre in (('g', '/'), ('k', '.'), ('t', '*'), ('a', '+'), ('v', '~'), ('c', '^')):
        if f.get(k): s += pre + ''.join(sorted(f[k]))
    if f.get('T'): s += '!' + ''.join(sorted(f['T']))
    L = lem.get(form)
    if L and form not in L: s += '=' + '|'.join(sorted(L))
    z = int(zipf_frequency(form, 'de'))
    if z: s += '#' + str(z)
    out.append(form + '\t' + s)
txt = '\n'.join(out).encode('utf-8')
gz = gzip.compress(txt, 9)
with open(ziel, 'w', encoding='utf-8') as fh:
    fh.write('/* Wortformen-Lexikon fuer den Lektor. Daten: german-pos-dict (LanguageTool, CC BY-SA 4.0), Haeufigkeiten: wordfreq (CC BY-SA 4.0).\n'
             '   Gebaut mit werkzeuge/lexikon_bauen.py. gzip + base64. */\n')
    fh.write('self.LEKTOR_LEXIKON = "' + base64.b64encode(gz).decode() + '";\n')
print(len(out), 'Formen,', len(txt) // 1024, 'KB roh,', len(gz) // 1024, 'KB gz')
