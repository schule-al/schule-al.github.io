"""Baut aus src/ die eine Datei dist/AL-Tafel.html. Aufruf: python3 build.py"""
from pathlib import Path
import re, json
h = Path(__file__).parent; L = lambda n: (h/'src'/n).read_text(encoding='utf-8')
app = L('core.js') + '\n' + L('widgets.js') + '\n' + L('abstimmen.js') + '\n' + L('start.js')
names = json.loads(L('icons.json')); ic = {}
for n in names:
    s = re.sub(r'<!--.*?-->', '', L(f'icons/{n}.svg'), flags=re.S)
    ic[n] = re.sub(r'\s+', ' ', re.search(r'<svg[^>]*>(.*)</svg>', s, re.S).group(1)).strip()
safe = lambda s: s.replace('</script', '<\\/script')
p = L('page.html')
for k, v in {'/*FONTS*/': L('schrift.css'), '<!--LOGO-->': L('logo.svg'), '/*NETZ*/': safe(L('netz.js')), '/*QR*/': safe(L('lib/qrcode.js')), '/*PDF*/': safe(L('lib/pdflesen.js')), '/*ICONS*/': json.dumps(ic).replace('</', '<\\/'), '/*APP*/': safe(app)}.items():
    assert k in p, k; p = p.replace(k, v, 1)
(h/'dist/AL-Tafel.html').write_text(p, encoding='utf-8'); print(len(p)//1024, 'KB')

k = L('kind.html'); ki = {n: ic[n] for n in ('laugh','smile','meh','frown','angry','check','x')}
for a, v in {'/*FONTS*/': L('schrift.css'), '<!--LOGO-->': L('logo.svg'), '/*NETZ*/': safe(L('netz.js')), '/*ICONS*/': json.dumps(ki).replace('</', '<\\/')}.items():
    assert a in k, a; k = k.replace(a, v, 1)
(h/'dist/AL-Abstimmen.html').write_text(k, encoding='utf-8'); print('Kinder', len(k)//1024, 'KB')
