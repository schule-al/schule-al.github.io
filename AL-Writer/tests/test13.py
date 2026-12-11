import asyncio, json
from playwright.async_api import async_playwright
import os
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # Ordner AL-Writer
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
LP = 'file://' + WURZEL + '/dist/AL-Writer-Lehrperson.html'
FAKE = open(WURZEL + '/tests/fake_peer.js').read()
draht = []   # alles, was zwischen den Geraeten uebertragen wird
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        kctx = await b.new_context(); lctx = await b.new_context(); l2ctx = await b.new_context()
        for c in (kctx, lctx, l2ctx): await c.add_init_script(FAKE)
        await kctx.add_init_script("if(!localStorage.getItem('alwriter.profil.name'))localStorage.setItem('alwriter.profil.name', JSON.stringify('Mia Muster'))")
        kind = await kctx.new_page(); lp = await lctx.new_page(); lp2 = await l2ctx.new_page()
        fehler = []
        for name, pg in (('kind', kind), ('lp', lp), ('lp2', lp2)):
            pg.on('pageerror', lambda e, n=name: fehler.append(n + ': ' + str(e)))
        ziel = {'lp': lp}
        async def k_sendet(d):
            draht.append(('kind>lp', d)); await ziel['lp'].evaluate('d => window.__eingang(d)', d)
        async def l_sendet(d):
            draht.append(('lp>kind', d)); await kind.evaluate('d => window.__antwort(d)', d)
        await kind.expose_function('__senden', k_sendet)
        await lp.expose_function('__senden', l_sendet)
        await lp2.expose_function('__senden', l_sendet)
        await kind.goto(KIND); await lp.goto(LP); await lp2.goto(LP)
        await lp.wait_for_timeout(500)
        code = (await lp.inner_text('#lp-code')).strip()
        verb = lambda c, o=None: kind.evaluate("([c, o]) => W.profil.verbinden(c, null, o).then(r => 'OK ' + r.fingerabdruck + ' ' + JSON.stringify(r.lernziele), e => 'FEHLER ' + (e.art||'') + ' ' + e.message)", [c, o])
        # 1) normale Verbindung
        print('1 Verbinden:', await verb(code))
        print('   Lehrer sieht:', await lp.evaluate("JSON.stringify(Object.values(W.lehrer.kinder()).map(k => [k.name, !!k.geraet]))"))
        klartext = [d for d in draht if 'Mia' in json.dumps(d, ensure_ascii=False)]
        print('   Nachrichten:', len(draht), '| mit Namen im Klartext:', len(klartext), '| Typen:', sorted(set(d[1].get('typ') for d in draht)))
        print('   Beispiel:', json.dumps(draht[-2][1])[:160])
        # 2) Lehrperson setzt Ziel, Kind verbindet erneut
        kid = await lp.evaluate("Object.keys(W.lehrer.kinder())[0]")
        await lp.evaluate("(id) => { const a = JSON.parse(localStorage.getItem('alwriter-lp.kinder')); a[id].ausstehend = { lernziele: ['A3'] }; localStorage.setItem('alwriter-lp.kinder', JSON.stringify(a)); }", kid)
        print('2 Ziel A3:', await verb(code))
        # 3) falscher Code (gleicher Kanal im Test): Lehrer kann nicht entschlüsseln
        n0 = len(draht)
        await kind.evaluate("() => { window.__kurz = true; }")
        print('3 Falscher Code:', await verb('ZZZZZ'))
        print('   Lehrer hat angenommen:', await lp.evaluate("Object.values(W.lehrer.kinder())[0].verbindungen"), 'Verbindungen (vorher 2)')
        # 4) fremde Lehrer-App mit gleichem Code: Kind lehnt ab
        await lp2.evaluate("(c) => { localStorage.setItem('alwriter-lp.code', JSON.stringify(c)); W.lehrer.neuVerbinden(); }", code)
        await lp2.wait_for_timeout(500)
        ziel['lp'] = lp2
        print('4 Fremde Lehrer-App:', await verb(code))
        print('   Fremde App hat Namen erhalten:', await lp2.evaluate("Object.keys(W.lehrer.kinder()).length"), 'Kinder')
        ziel['lp'] = lp
        # 5) anderes Geraet gibt sich als Mia aus (gleiche id, anderer Schluessel)
        await kind.evaluate("() => localStorage.removeItem('alwriter.profil.schluessel')")
        print('5 Fremdes Gerät:', await verb(code))
        # 6) alte Fassung schickt unverschluesselt
        draht.clear()
        r = await kind.evaluate("""(c) => new Promise(ok => { W.sicher.raumId(c).then(raum => { const p = new Peer(); p.on('open', () => { const conn = p.connect(raum); conn.on('open', () => conn.send({ typ: 'hallo', version: 1, daten: { id: 'x', name: 'Alt' } })); conn.on('data', d => ok(JSON.stringify(d))); }); }); })""", code)
        print('6 Alte Fassung:', r)
        # 7) verschluesselte Sicherung
        box = await lp.evaluate("W.sicher.mitPasswort({ kinder: W.lehrer.kinder() }, 'geheim123', 'al-writer-klasse-verschluesselt').then(b => JSON.stringify(b))")
        print('7 Sicherung enthält Namen?', 'Mia' in box, '| Länge', len(box))
        print('   Falsches Passwort:', await lp.evaluate("(b) => W.sicher.ohnePasswort(JSON.parse(b), 'falsch').then(() => 'offen', () => 'abgelehnt')", box))
        print('   Richtiges Passwort:', await lp.evaluate("(b) => W.sicher.ohnePasswort(JSON.parse(b), 'geheim123').then(j => Object.values(j.kinder)[0].name)", box))
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
