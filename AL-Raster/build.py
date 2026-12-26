"""Baut dist/AL-Raster.html: eine einzige Datei. Aufruf im Ordner AL-Raster: python3 build.py"""
import base64, hashlib, os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
lies = lambda p: open('src/' + p, encoding='utf-8').read()
h = lies('index.html')
js = '\n'.join(lies(n + '.js') for n in ('kern', 'dateien', 'ui'))
lib = lies('lib/pdflesen.js')
assert '</script' not in (js + lib).lower()
schrift = ''
for w in (400, 600, 700):
    b = base64.b64encode(open(f'src/fonts/atkinson-hyperlegible-next-latin-{w}-normal.woff2', 'rb').read()).decode()
    schrift += '@font-face{font-family:"Atkinson Hyperlegible Next";font-weight:%d;src:url(data:font/woff2;base64,%s) format("woff2")}\n' % (w, b)
h = h.replace('/*__FONTS__*/', '/* Schrift: Atkinson Hyperlegible Next, SIL Open Font License */\n' + schrift)
h = h.replace('/*__LOGO__*/', lies('schullogo.svg').strip().replace('<svg ', '<svg aria-hidden="true" ', 1))
h = h.replace('/*__APP__*/', js).replace('/*__LIB__*/', '/* PDF.js, Mozilla, Apache-Lizenz 2.0 */' + lib)
# Sicherheitsregel: nur die eigenen Skripte (per Prüfsumme), keine Verbindung nach aussen
pruef = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'" for s in re.findall(r'<script>(.*?)</script>', h, re.S))
csp = ("default-src 'none'; script-src " + pruef + "; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; "
       "frame-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'")
h = h.replace('<!--__CSP__-->', '<meta http-equiv="Content-Security-Policy" content="' + csp + '">')
os.makedirs('dist', exist_ok=True)
open('dist/AL-Raster.html', 'w', encoding='utf-8').write(h)
print('dist/AL-Raster.html', len(h.encode()) // 1024, 'KB')
