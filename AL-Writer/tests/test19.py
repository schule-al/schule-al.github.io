"""Test 19: Texte an die Lehrperson (Abgleich), privater Text, Daten zurückgeben auf ein neues Gerät, Sicherung mit Texten."""
import asyncio, os, json
from playwright.async_api import async_playwright
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
LP = 'file://' + WURZEL + '/dist/AL-Writer-Lehrperson.html'
FAKE = open(WURZEL + '/tests/fake_peer.js').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        lctx = await b.new_context(viewport={'width': 1366, 'height': 850}, accept_downloads=True)
        await lctx.add_init_script(FAKE); await lctx.add_init_script('delete window.showSaveFilePicker')
        lp = await lctx.new_page()
        fehler = []
        lp.on('pageerror', lambda e: fehler.append('lp: ' + str(e)))
        async def neues_kind(name):
            c = await b.new_context(viewport={'width': 1280, 'height': 720}); await c.add_init_script(FAKE)
            await c.add_init_script("if(!localStorage.getItem('alwriter.profil.name'))localStorage.setItem('alwriter.profil.name', JSON.stringify(%s))" % json.dumps(name))
            k = await c.new_page(); k.on('pageerror', lambda e: fehler.append('kind: ' + str(e)))
            async def k_sendet(d): await lp.evaluate('d => window.__eingang(d)', d)
            await k.expose_function('__senden', k_sendet)
            return k
        kind = await neues_kind('Mia')
        async def l_sendet(d): await AKT[0].evaluate('d => window.__antwort(d)', d)
        AKT = [kind]
        await lp.expose_function('__senden', l_sendet)
        await lp.goto(LP); await kind.goto(KIND); await lp.wait_for_timeout(300)
        code = (await lp.inner_text('#lp-code')).strip()
        async def schreibe(k, titel, text):
            if await k.locator('#zur-ablage').is_visible(): await k.click('#zur-ablage'); await k.wait_for_timeout(200)
            await k.click('#neu-knopf'); await k.wait_for_selector('.tf-raster'); await k.click('[data-tf="frei"]'); await k.wait_for_timeout(200)
            await k.click('.feld-titel textarea'); await k.keyboard.type(titel); await k.keyboard.press('Enter'); await k.keyboard.insert_text(text)
            await k.wait_for_timeout(300); await k.evaluate('W.app.speichernJetzt()')
        async def verbinden(k):
            AKT[0] = k
            if await k.locator('#zur-ablage').is_visible(): await k.click('#zur-ablage'); await k.wait_for_timeout(200)
            await k.click('#pk-verbinden'); await k.fill('#vb-code', code); await k.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
            await k.wait_for_selector('#vb-status.ok, #vb-status.fehler', timeout=30000)
            st = await k.inner_text('#vb-status')
            await k.click('.dialog-knoepfe .knopf:has-text("Schliessen")'); await k.wait_for_timeout(800)
            return st
        await schreibe(kind, 'Der Ausflug', 'Am Montag gingen wir in den Wald. Es war kalt und nass. Wir fanden einen grossen Pilz und viele Blätter. Am Abend waren alle müde.')
        await schreibe(kind, 'Mein Geheimnis', 'Das ist mein geheimes Tagebuch. Niemand darf es lesen, auch nicht die Lehrerin oder meine Eltern, wirklich niemand.')
        # privat machen
        await kind.hover('#privat-knopf'); await kind.wait_for_timeout(300)
        print('TOOLTIP sichtbar:', await kind.evaluate("getComputedStyle(document.querySelector('#privat-tipp')).visibility"))
        await kind.screenshot(path=WURZEL + '/tests/z1-privat-tipp.png')
        await kind.click('#privat-knopf'); await kind.wait_for_selector('.dialog:has-text("Privater Text")')
        await kind.click('.dialog-knoepfe .knopf:has-text("Privat machen")'); await kind.wait_for_timeout(300)
        print('PRIVAT:', await kind.evaluate("W.app.doc().privat"), await kind.get_attribute('#privat-knopf', 'aria-pressed'))
        await kind.screenshot(path=WURZEL + '/tests/z2-privat.png')
        print('VERBINDEN 1:', await verbinden(kind))
        await kind.screenshot(path=WURZEL + '/tests/z3-ablage.png')
        texte = await lp.evaluate("""new Promise(ok => { const r = indexedDB.open('alwriter-lehrer'); r.onsuccess = () => { const q = r.result.transaction('texte').objectStore('texte').getAll(); q.onsuccess = () => ok(q.result.map(t => [t.doc.titel, t.geloescht, !!t.doc.verlauf])); }; })""")
        print('LP TEXTE:', texte, '| privat gezählt:', await lp.evaluate("Object.values(JSON.parse(localStorage.getItem('alwriter-lp.kinder'))).map(k => k.privat)"))
        print('KIND sync offen:', await kind.evaluate("W.profil.syncStand().offen.length"))
        # ändern und nochmals verbinden: nur der geänderte Text
        await kind.click('.karte-oeffnen >> text=Der Ausflug'); await kind.wait_for_timeout(300)
        await kind.evaluate("(() => { const d = W.app.doc(); d.blaetter[0] += ' Es war schön.'; W.speicher.speichere(d); })()"); await kind.wait_for_timeout(200)
        print('KIND offen vor Verbinden 2:', await kind.evaluate("W.profil.syncStand().offen.length"))
        print('VERBINDEN 2:', await verbinden(kind))
        print('LP Text aktualisiert:', await lp.evaluate("""new Promise(ok => { const r = indexedDB.open('alwriter-lehrer'); r.onsuccess = () => { const q = r.result.transaction('texte').objectStore('texte').getAll(); q.onsuccess = () => ok(q.result.map(t => t.doc.blaetter.join(' ').slice(-20))); }; })"""))
        # Text im Kind-Detail lesen
        await lp.click('.kind-karte .kk-oeffnen'); await lp.click('[data-teil="texte"]'); await lp.wait_for_selector('.kd-textliste'); await lp.wait_for_timeout(200)
        print('DETAIL:', await lp.inner_text('#kd-texte'))
        await lp.screenshot(path=WURZEL + '/tests/z4-lp-texte.png')
        await lp.click('[data-lesen]'); await lp.wait_for_selector('.kd-lesetext'); await lp.wait_for_timeout(200)
        await lp.screenshot(path=WURZEL + '/tests/z5-lp-lesen.png')
        await lp.click('.dialog-knoepfe .knopf:has-text("Zeitleiste")'); await lp.wait_for_timeout(400)
        print('ZEITLEISTE offen:', await lp.locator('.vl-leiste, .vl-balken, .dialog:has-text("Verlauf")').count())
        for i in range(4): await lp.keyboard.press('Escape')
        await lp.wait_for_timeout(200); await lp.click('[data-teil="einstellungen"]')
        # Daten zurückgeben: Kind auf neuem Gerät
        await lp.click('[data-akt="rueckgabe"]'); await lp.wait_for_selector('.dialog:has-text("Bereit machen")')
        await lp.screenshot(path=WURZEL + '/tests/z6-lp-rueckgabe.png')
        await lp.click('.dialog-knoepfe .knopf:has-text("Bereit machen")'); await lp.keyboard.press('Escape'); await lp.wait_for_timeout(200)
        alte_id = await kind.evaluate("W.profil.id()")
        neu = await neues_kind('Mia'); await neu.goto(KIND); await neu.wait_for_timeout(500)
        print('NEUES GERÄT vorher: Texte', await neu.evaluate("W.speicher ? 0 : 0"), await neu.evaluate("JSON.parse(localStorage.getItem('alwriter.liste')||'[]').length"), 'id gleich?', await neu.evaluate("W.profil.id()") == alte_id)
        print('VERBINDEN neu:', await verbinden(neu))
        print('NEUES GERÄT nachher:', await neu.evaluate("({texte: JSON.parse(localStorage.getItem('alwriter.liste')||'[]').map(x => x.titel), idGleich: W.profil.id() === " + json.dumps(alte_id) + ", verlauf: !!(W.app && JSON.parse(localStorage.getItem('alwriter.text.' + JSON.parse(localStorage.getItem('alwriter.liste'))[0].id)).verlauf), auswertungen: Object.keys(W.profil.auswertungen()).length})"))
        print('LP Kinder:', await lp.evaluate("Object.keys(JSON.parse(localStorage.getItem('alwriter-lp.kinder'))).length"))
        await neu.screenshot(path=WURZEL + '/tests/z7-zurueck.png')
        # altes Gerät wird jetzt abgelehnt (anderes Gerät)
        print('ALTES GERÄT:', await verbinden(kind))
        # Kind macht einen geteilten Text privat -> Lehrperson löscht ihn; Text löschen -> beim Kind gelöscht
        await neu.click('.karte-oeffnen >> text=Der Ausflug'); await neu.wait_for_timeout(300)
        await neu.click('#privat-knopf'); await neu.click('.dialog-knoepfe .knopf:has-text("Privat machen")'); await neu.wait_for_timeout(200)
        print('VERBINDEN nach privat:', await verbinden(neu))
        print('LP TEXTE danach:', await lp.evaluate("""new Promise(ok => { const r = indexedDB.open('alwriter-lehrer'); r.onsuccess = () => { const q = r.result.transaction('texte').objectStore('texte').getAll(); q.onsuccess = () => ok(q.result.map(t => [t.doc.titel, t.geloescht])); }; })"""))
        # Sicherung
        await lp.click('[data-tab="klasse"]'); await lp.wait_for_timeout(200)
        if await lp.locator('#kd-alle').count(): await lp.click('#kd-alle'); await lp.wait_for_timeout(200)
        print('ERINNERUNG:', await lp.locator('.lp-erinnerung').count())
        await lp.click('#jetzt-sichern'); await lp.wait_for_selector('#sp1')
        await lp.fill('#sp1', 'test-pw-123'); await lp.fill('#sp2', 'test-pw-123')
        async with lp.expect_download() as dl: await lp.click('.dialog-knoepfe .knopf:has-text("Sichern")')
        d = await dl.value; pfad = await d.path()
        print('SICHERUNG:', d.suggested_filename, os.path.getsize(pfad), 'Bytes | Erinnerung danach:', await lp.locator('.lp-erinnerung').count())
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
