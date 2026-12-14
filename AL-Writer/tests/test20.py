"""Test 20: Kinder exportieren (mit Passwort), bei einer anderen Lehrperson importieren, Datei beim Kind öffnen, neues Gerät annehmen, Weitergabe (entfernen)."""
import asyncio, os, json
from playwright.async_api import async_playwright
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
LP = 'file://' + WURZEL + '/dist/AL-Writer-Lehrperson.html'
FAKE = open(WURZEL + '/tests/fake_peer.js').read()
PW = 'geheim-123'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        fehler = []
        lctx = await b.new_context(viewport={'width': 1366, 'height': 850}, accept_downloads=True); await lctx.add_init_script(FAKE)
        lp = await lctx.new_page(); lp.on('pageerror', lambda e: fehler.append('lp: ' + str(e)))
        AKT = [None]
        async def l_sendet(d): await AKT[0].evaluate('d => window.__antwort(d)', d)
        await lp.expose_function('__senden', l_sendet)
        async def neues_kind(name):
            c = await b.new_context(viewport={'width': 1280, 'height': 720}); await c.add_init_script(FAKE)
            if name: await c.add_init_script("if(!localStorage.getItem('alwriter.profil.name'))localStorage.setItem('alwriter.profil.name', JSON.stringify(%s))" % json.dumps(name))
            k = await c.new_page(); k.on('pageerror', lambda e: fehler.append('kind: ' + str(e)))
            async def k_sendet(d): await lp.evaluate('d => window.__eingang(d)', d)
            await k.expose_function('__senden', k_sendet); await k.goto(KIND); await k.wait_for_timeout(400)
            return k
        await lp.goto(LP); await lp.wait_for_timeout(300)
        code = (await lp.inner_text('#lp-code')).strip()
        async def verbinden(k):
            AKT[0] = k
            await k.click('#pk-verbinden'); await k.fill('#vb-code', code); await k.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
            await k.wait_for_selector('#vb-status.ok, #vb-status.fehler', timeout=30000)
            st = await k.inner_text('#vb-status'); await k.click('.dialog-knoepfe .knopf:has-text("Schliessen")'); await k.wait_for_timeout(600); return st.split('\n')[0]
        async def schreibe(k, titel, text):
            await k.click('#neu-knopf'); await k.wait_for_selector('.tf-raster'); await k.click('[data-tf="frei"]'); await k.wait_for_timeout(200)
            await k.click('.feld-titel textarea'); await k.keyboard.type(titel); await k.keyboard.press('Enter'); await k.keyboard.insert_text(text)
            await k.wait_for_timeout(300); await k.evaluate('W.app.speichernJetzt()'); await k.click('#zur-ablage'); await k.wait_for_timeout(200)
        mia = await neues_kind('Mia'); await schreibe(mia, 'Der Ausflug', 'Am Montag gingen wir in den Wald. Es war kalt. Wir fanden einen Pilz.'); await schreibe(mia, 'Der Hund', 'Unser Hund heisst Bello. Er bellt laut.')
        leo = await neues_kind('Leo'); await schreibe(leo, 'Fussball', 'Ich spiele gern Fussball. Am Samstag haben wir gewonnen.')
        print('VERBINDEN Mia:', await verbinden(mia), '| Leo:', await verbinden(leo))
        # Export beider Kinder, für das Kind
        await lp.click('[data-tab="daten"]'); await lp.click('#kinder-export'); await lp.wait_for_selector('.ex-auswahl')
        print('AUSWAHL:', await lp.evaluate("[...document.querySelectorAll('[data-ex]')].map(b => b.parentNode.textContent.trim() + (b.checked ? '*' : ''))"))
        await lp.fill('#ex-pw1', PW); await lp.fill('#ex-pw2', PW); await lp.check('#ex-kind')
        await lp.screenshot(path=WURZEL + '/tests/e1-export.png')
        dateien = []
        lp.on('download', lambda d: dateien.append(d))
        await lp.click('.dialog-knoepfe .knopf:has-text("Exportieren")'); await lp.wait_for_timeout(3000)
        pfade = []
        for d in dateien: pf = WURZEL + '/tests/' + d.suggested_filename; await d.save_as(pf); pfade.append(pf)
        print('EXPORT:', [os.path.basename(x) + ' ' + json.load(open(x))['format'] for x in pfade])
        inhalt = open(pfade[0]).read(); print('Klartext in Datei?', 'Ausflug' in inhalt or 'Fussball' in inhalt)
        # Andere Lehrperson importiert
        l2ctx = await b.new_context(viewport={'width': 1366, 'height': 850}); await l2ctx.add_init_script(FAKE)
        lp2 = await l2ctx.new_page(); lp2.on('pageerror', lambda e: fehler.append('lp2: ' + str(e)))
        await lp2.expose_function('__senden', l_sendet); await lp2.goto(LP); await lp2.wait_for_timeout(300)
        await lp2.click('[data-tab="daten"]'); await lp2.set_input_files('#kinder-import-in', pfade); await lp2.wait_for_selector('#im-pw')
        await lp2.fill('#im-pw', 'falsch!!'); await lp2.keyboard.press('Enter'); await lp2.wait_for_timeout(1500)
        print('FALSCH -> fragt nach:', await lp2.locator('.dialog:has-text("passt nicht")').count())
        await lp2.fill('#im-pw', PW); await lp2.keyboard.press('Enter'); await lp2.wait_for_timeout(2500)
        print('LP2 Kinder:', await lp2.evaluate("Object.values(JSON.parse(localStorage.getItem('alwriter-lp.kinder')||'{}')).map(k => k.name)"),
              '| Texte:', await lp2.evaluate("""new Promise(ok => { const r = indexedDB.open('alwriter-lehrer'); r.onsuccess = () => { const q = r.result.transaction('texte').objectStore('texte').getAll(); q.onsuccess = () => ok(q.result.map(t => t.doc.titel)); }; })"""))
        await lp2.click('[data-tab="klasse"]'); await lp2.wait_for_timeout(200); await lp2.screenshot(path=WURZEL + '/tests/e2-importiert.png')
        # Kind öffnet die Datei auf einem neuen Gerät
        neu = await neues_kind(None)
        if await neu.locator('#kind-name').count(): await neu.fill('#kind-name', 'Mia'); await neu.click('.dialog-knoepfe .knopf:has-text("Weiter")')
        if await neu.locator('.dialog:has-text("Deine Datei")').count(): await neu.click('.dialog-knoepfe .knopf:has-text("Später")')
        mia_datei = [x for x in pfade if 'Mia' in x][0]
        await neu.set_input_files('#laden-datei', mia_datei); await neu.wait_for_selector('#pk-pw')
        await neu.screenshot(path=WURZEL + '/tests/e3-kind-passwort.png')
        await neu.fill('#pk-pw', PW); await neu.keyboard.press('Enter'); await neu.wait_for_timeout(1200)
        print('KIND öffnet Datei:', (await neu.inner_text('.dialog:has-text("Alles wieder da")')).replace('\n', ' '))
        await neu.click('.dialog-knoepfe .knopf:has-text("Super")'); await neu.wait_for_timeout(200)
        for i in range(3): await neu.keyboard.press('Escape')
        print('KIND Texte:', await neu.evaluate("JSON.parse(localStorage.getItem('alwriter.liste')).map(x => x.titel)"), '| id gleich:', await neu.evaluate("W.profil.id()") == await mia.evaluate("W.profil.id()"))
        await neu.screenshot(path=WURZEL + '/tests/e4-kind-zurueck.png')
        print('NEUES GERÄT verbindet (Export für Kind):', await verbinden(neu))
        # Weitergabe: Leo exportieren und entfernen
        await lp.click('[data-tab="daten"]'); await lp.click('#kinder-export'); await lp.wait_for_selector('.ex-auswahl')
        await lp.uncheck('#ex-alle'); await lp.check('[data-ex] >> nth=0') if False else None
        await lp.evaluate("document.querySelectorAll('[data-ex]').forEach(b => b.checked = b.parentNode.textContent.includes('Leo'))")
        await lp.fill('#ex-pw1', PW); await lp.fill('#ex-pw2', PW); await lp.check('#ex-weg')
        lp.once('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await lp.click('.dialog-knoepfe .knopf:has-text("Exportieren")'); await lp.wait_for_timeout(2500)
        print('NACH WEITERGABE LP1 Kinder:', await lp.evaluate("Object.values(JSON.parse(localStorage.getItem('alwriter-lp.kinder'))).map(k => k.name)"),
              '| Texte:', await lp.evaluate("""new Promise(ok => { const r = indexedDB.open('alwriter-lehrer'); r.onsuccess = () => { const q = r.result.transaction('texte').objectStore('texte').getAll(); q.onsuccess = () => ok(q.result.map(t => t.doc.titel)); }; })"""))
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
