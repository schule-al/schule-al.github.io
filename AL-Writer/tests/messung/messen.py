"""Misst den Lektor an einer Fehlerliste: erkannt? richtiger Vorschlag? Dazu Fehlalarme in korrekten Saetzen.
Aufruf: python3 messen.py [fehler.tsv] [korrekt.txt]
Spaeter auch fuer das Litkey-Korpus nutzbar: Fehlerliste im selben Format (Kategorie|Satz|falsch|richtig)."""
import asyncio, sys, collections, os
from playwright.async_api import async_playwright
H = os.path.dirname(os.path.abspath(__file__)); L = os.path.join(H, '..', '..', 'app', 'lektor')
F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, 'fehler.tsv')
K = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'korrekt.txt')
SEITE = '<!doctype html><meta charset="utf-8"><script>var self=window;</script>' + ''.join('<script src="file://%s/%s"></script>' % (os.path.abspath(L), f) for f in
  ['hunspell-wasm.js', 'daten/de_CH_aff.js', 'daten/de_CH_dic.js', 'daten/zusatzwoerter.js', 'daten/lexikon.js', 'daten/thesaurus.js', 'lexikon-kern.js', 'grammatik-kern.js', 'lektor-kern.js'])
async def main():
    open('/tmp/messung.html', 'w').write(SEITE)
    fehler = [l.rstrip('\n').split('|') for l in open(F, encoding='utf-8') if l.strip() and not l.startswith('#')]
    korrekt = [l.strip() for l in open(K, encoding='utf-8') if l.strip()]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(); await pg.goto('file:///tmp/messung.html'); await pg.evaluate('LektorKern.start()')
        r = await pg.evaluate('''(F) => F.map(([kat, satz, falsch, richtig]) => {
            const r = LektorKern.pruefe(satz, {}), i = satz.indexOf(falsch), j = i + falsch.length;
            const m = r.meldungen.filter(m => m.bis > i && m.von < j && !m.allgemein);
            const ziel = richtig.replace(/^[,\\s]+|[,\\s]+$/g, '');
            const v = m.flatMap(x => (x.vorschlaege || []).slice(0, 1).concat(x.ersatz != null ? [x.ersatz] : [])).map(s => String(s).replace(/^[,\\s]+|[,\\s]+$/g, ''));
            return [kat, satz, m.length > 0, m.some(x => x.stufe === 'fehler'), v.includes(ziel) || (ziel === falsch && m.length > 0), m.map(x => x.art + (x.typ ? '/' + x.typ : '')).join(',')];
        })''', fehler)
        k = await pg.evaluate('''(K) => K.map(s => { const r = LektorKern.pruefe(s, {}); return [s, r.meldungen.filter(m => m.stufe === 'fehler').map(m => m.art + (m.typ ? '/' + m.typ : '') + ' «' + s.slice(m.von, m.bis) + '»'), r.meldungen.filter(m => m.stufe !== 'fehler').length, r.woerter]; })''', korrekt)
        await b.close()
    kat = collections.OrderedDict()
    for x in r:
        e = kat.setdefault(x[0], [0, 0, 0]); e[0] += 1; e[1] += x[2]; e[2] += x[4]
    print('%-18s %6s %9s %10s' % ('Kategorie', 'Fälle', 'erkannt', 'Vorschlag'))
    for n, (a, e, v) in kat.items(): print('%-18s %6d %8d%% %9d%%' % (n, a, round(100 * e / a), round(100 * v / a)))
    a = len(r); e = sum(x[2] for x in r); v = sum(x[4] for x in r)
    print('%-18s %6d %8d%% %9d%%' % ('GESAMT', a, round(100 * e / a), round(100 * v / a)))
    print('\nNicht erkannt:'); [print('  ', x[0], '|', x[1]) for x in r if not x[2]]
    w = sum(x[3] for x in k); fa = [(x[0], x[1]) for x in k if x[1]]
    print('\nKorrekte Sätze: %d Zeilen, %d Wörter, Fehlalarme: %d, Hinweise: %d' % (len(k), w, sum(len(x[1]) for x in k), sum(x[2] for x in k)))
    for s, m in fa: print('   FEHLALARM', m, '|', s[:90])
asyncio.run(main())
