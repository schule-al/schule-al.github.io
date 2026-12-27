#!/usr/bin/env python3
"""Baut AL-Writer zu EINER HTML-Datei, die offline funktioniert (auch per Doppelklick).
   Neue Module: Datei in src/module/ anlegen und unten in MODULE eintragen."""
import base64, os, re, sys

HIER = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HIER, 'src')
LEKTOR = os.path.join(HIER, 'app', 'lektor')
NM = os.path.join(HIER, 'node_modules', '@fontsource')

KERN = ['kern/hilfen.js', 'kern/meldung.js', 'kern/sicher.js', 'daten/verben.js', 'daten/wortschatz.js', 'daten/lehrpersonen.js', 'kern/speicher.js', 'kern/verlauf.js', 'kern/editor.js', 'kern/module.js', 'kern/textsorte.js', 'kern/lektor.js',
        'kompetenzen/katalog.js', 'kompetenzen/tipps.js', 'kompetenzen/wesen-daten.js', 'kompetenzen/wesen-bilder.js', 'kompetenzen/abzeichen.js', 'kompetenzen/uebersicht.js']
MODULE = ['module/rechtschreibung.js', 'module/adjektive.js', 'module/synonyme.js', 'module/maerchen.js', 'module/bericht.js', 'module/textsorten-weitere.js',
          'module/regeln-woerter.js', 'module/regeln-kontext.js', 'module/schreibkarten.js']
ENDE = ['kompetenzen/pruefer.js', 'kompetenzen/profil.js', 'kompetenzen/kind-ui.js', 'kern/schreibkarten-ui.js', 'kern/lehrpersonen.js', 'kern/app.js']
# Schreibkarten (© IQES online): nur verschlüsselt in der App. Die Lehrperson schaltet sie mit ihrem Passwort frei.
# Die lesbaren Quellen (karten.js, bilder.js, passwort.txt) bleiben lokal; auf GitHub liegt nur karten-geschuetzt.js.
# «python3 build.py --ohne-karten» baut die App ganz ohne Karten.
SKORDNER = os.path.join(HIER, 'app', 'schreibkarten')
KARTEN = os.path.join(SKORDNER, 'karten-geschuetzt.js')

def kartenVerschluesseln():
    quellen = [os.path.join(SKORDNER, f) for f in ('karten.js', 'bilder.js')]
    if not all(os.path.exists(q) for q in quellen): return
    if not (os.environ.get('SK_PASSWORT') or os.path.exists(os.path.join(SKORDNER, 'passwort.txt'))): return
    if os.path.exists(KARTEN) and os.path.getmtime(KARTEN) > max(os.path.getmtime(q) for q in quellen): return
    import subprocess
    subprocess.run(['node', os.path.join(HIER, 'werkzeuge', 'schreibkarten_verschluesseln.mjs')], check=True)

def kartenPruef():
    # Nur Salz und Prüfwert für die Lehrer-App (damit sie das Passwort prüfen kann), ohne Karten
    import json
    s = lies(KARTEN)
    g = json.loads(s[s.index('=') + 1:].strip().rstrip(';'))
    return '<script>window.SCHREIBKARTEN_PRUEF = ' + json.dumps({k: g[k] for k in ('v', 'salz', 'runden', 'pruefIv', 'pruef')}) + ';</script>'
# Lehrer-App
LEHRER = ['kern/hilfen.js', 'kern/sicher.js', 'kompetenzen/katalog.js', 'kompetenzen/tipps.js', 'kompetenzen/wesen-daten.js', 'kompetenzen/wesen-bilder.js', 'kompetenzen/abzeichen.js', 'kompetenzen/uebersicht.js', 'kern/meldung.js', 'kern/verlauf.js', 'lehrer/lehrer.js']
PEER = os.path.join(HIER, 'node_modules', 'peerjs', 'dist', 'peerjs.min.js')

def version():
    # Versionsnummer aus dem obersten Eintrag in CHANGELOG.md, z. B. «## Alpha 0.1 – 11.12.2026»
    import re
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'CHANGELOG.md')
    if not os.path.exists(p): return 'Entwicklung'
    m = re.search(r'^##\s+((?:Alpha|Beta)\s+\d+\.\d+(?:\.\d+)?)', open(p, encoding='utf-8').read(), re.M)
    return m.group(1) if m else 'Entwicklung'

def lies(p):
    with open(p, encoding='utf-8') as f:
        return f.read()

def schrift(familie, datei, gewicht=400):
    b = base64.b64encode(open(os.path.join(NM, datei), 'rb').read()).decode()
    return "@font-face{font-family:'%s';src:url(data:font/woff2;base64,%s) format('woff2');font-weight:%d;font-style:normal;font-display:swap}\n" % (familie, b, gewicht)

def main():
    html = lies(os.path.join(SRC, 'index.html'))
    schriften = (schrift('Special Elite', 'special-elite/files/special-elite-latin-400-normal.woff2') +
                 schrift('Courier Prime', 'courier-prime/files/courier-prime-latin-400-normal.woff2') +
                 schrift('Courier Prime', 'courier-prime/files/courier-prime-latin-700-normal.woff2', 700) +
                 schrift('Atkinson Hyperlegible', 'atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2') +
                 schrift('Atkinson Hyperlegible', 'atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2', 700))
    html = html.replace('/*{{SCHRIFTEN}}*/', schriften).replace('/*{{CSS}}*/', lies(os.path.join(SRC, 'stil.css')))

    # Lektor (Rechtschreibung) als Quelltext fuer einen Web Worker; wird erst geladen, wenn das Modul eingeschaltet wird
    worker = '\n;\n'.join(lies(os.path.join(LEKTOR, f)) for f in
                          ['hunspell-wasm.js', 'daten/de_CH_aff.js', 'daten/de_CH_dic.js', 'daten/zusatzwoerter.js', 'daten/lexikon.js', 'daten/thesaurus.js',
                           'lexikon-kern.js', 'grammatik-kern.js', 'lektor-kern.js'])
    handler = lies(os.path.join(LEKTOR, 'lektor-worker.js'))
    handler = re.sub(r"importScripts\([^)]*\);", '', handler)
    worker += '\n;\n' + handler
    for boese in ('</script', '<!--', '<script'):
        if boese in worker.lower():
            sys.exit('Lektor enthaelt ' + boese)

    teile = []
    teile.append('<script type="text/plain" id="lektor-quelle">' + worker + '</script>')
    teile.append(peerSkript())
    mitKarten = '--ohne-karten' not in sys.argv
    if mitKarten: kartenVerschluesseln()
    mitKarten = mitKarten and os.path.exists(KARTEN)
    if mitKarten:
        teile.append('<script>/* app/schreibkarten/karten-geschuetzt.js */\n' + lies(KARTEN) + '\n</script>')
        print('mit Schreibkarten')
    else:
        print('ohne Schreibkarten')
    for f in KERN + MODULE + ENDE:
        code = lies(os.path.join(SRC, f))
        if '</script' in code.lower():
            sys.exit(f + ' enthaelt </script')
        teile.append('<script>/* ' + f + ' */\n' + code + '\n</script>')
    html = html.replace('<!--{{SKRIPTE}}-->', '\n'.join(teile))
    os.makedirs(os.path.join(HIER, 'dist'), exist_ok=True)
    ziel = os.path.join(HIER, 'dist', 'AL-Writer.html')
    html = html.replace('%%VERSION%%', version())
    with open(ziel, 'w', encoding='utf-8') as f:
        f.write(html)
    print(ziel, round(os.path.getsize(ziel) / 1e6, 2), 'MB')

    # ---- Lehrer-App ----
    lh = lies(os.path.join(SRC, 'lehrer', 'index.html'))
    lh = lh.replace('/*{{SCHRIFTEN}}*/', schriften).replace('/*{{CSS}}*/', lies(os.path.join(SRC, 'stil.css')) + '\n' + lies(os.path.join(SRC, 'lehrer', 'lehrer.css')))
    lt = [peerSkript()] + ([kartenPruef()] if mitKarten else [])
    for f in LEHRER:
        code = lies(os.path.join(SRC, f))
        if '</script' in code.lower():
            sys.exit(f + ' enthaelt </script')
        lt.append('<script>/* ' + f + ' */\n' + code + '\n</script>')
    lh = lh.replace('<!--{{SKRIPTE}}-->', '\n'.join(lt))
    ziel2 = os.path.join(HIER, 'dist', 'AL-Writer-Lehrperson.html')
    lh = lh.replace('%%VERSION%%', version())
    with open(ziel2, 'w', encoding='utf-8') as f:
        f.write(lh)
    print(ziel2, round(os.path.getsize(ziel2) / 1e6, 2), 'MB')

def peerSkript():
    code = lies(PEER)
    if '</script' in code.lower():
        sys.exit('peerjs enthaelt </script')
    return '<script>/* PeerJS 1.5.4 (MIT) */\n' + code + '\n</script>'

if __name__ == '__main__':
    main()
