"""Test 22: Lehrer-App mit Reitern und Kind-Seite; Lehrperson tippt einen Text für ein Kind ab, das Kind bekommt ihn beim Verbinden."""
import asyncio, os, json
from playwright.async_api import async_playwright
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
LP = 'file://' + WURZEL + '/dist/AL-Writer-Lehrperson.html'
FAKE = open(WURZEL + '/tests/fake_peer.js').read()
B = WURZEL + '/tests/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        fehler = []
        lctx = await b.new_context(viewport={'width': 1366, 'height': 900}); await lctx.add_init_script(FAKE)
        lp = await lctx.new_page(); lp.on('pageerror', lambda e: fehler.append('lp: ' + str(e)))
        kctx = await b.new_context(viewport={'width': 1280, 'height': 720}); await kctx.add_init_script(FAKE)
        await kctx.add_init_script("if(!localStorage.getItem('alwriter.profil.name'))localStorage.setItem('alwriter.profil.name', JSON.stringify('Mia'))")
        kind = await kctx.new_page(); kind.on('pageerror', lambda e: fehler.append('kind: ' + str(e)))
        async def k_sendet(d): await lp.evaluate('d => window.__eingang(d)', d)
        async def l_sendet(d): await kind.evaluate('d => window.__antwort(d)', d)
        await kind.expose_function('__senden', k_sendet); await lp.expose_function('__senden', l_sendet)
        await lp.goto(LP); await kind.goto(KIND); await lp.wait_for_timeout(300)
        code = (await lp.inner_text('#lp-code')).strip()
        async def verbinden():
            await kind.click('#pk-verbinden'); await kind.fill('#vb-code', code); await kind.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
            await kind.wait_for_selector('#vb-status.ok, #vb-status.fehler', timeout=30000)
            st = await kind.inner_text('#vb-status'); await kind.click('.dialog-knoepfe .knopf:has-text("Schliessen")'); await kind.wait_for_timeout(800); return st.replace('\n', ' | ')
        await kind.click('#neu-knopf'); await kind.wait_for_selector('.tf-raster'); await kind.click('[data-tf="frei"]'); await kind.wait_for_timeout(200)
        await kind.click('.feld-titel textarea'); await kind.keyboard.type('Mein Hund'); await kind.keyboard.press('Enter'); await kind.keyboard.insert_text('Mein Hund heisst Bello. Er ist braun und sehr lieb.')
        await kind.wait_for_timeout(300); await kind.click('#zur-ablage'); await kind.wait_for_timeout(200)
        print('VERBINDEN 1:', await verbinden())
        print('REITER:', await lp.evaluate("[...document.querySelectorAll('.lp-tabs button')].map(b => b.textContent)"))
        await lp.click('.kind-karte .kk-oeffnen'); await lp.wait_for_selector('.kd-seite')
        print('KIND-SEITE Teile:', await lp.evaluate("[...document.querySelectorAll('.kd-teile button')].map(b => b.textContent + (b.getAttribute('aria-selected') === 'true' ? '*' : ''))"))
        await lp.screenshot(path=B + 'k1-ueberblick.png')
        for teil in ['texte', 'kompetenzen', 'einstellungen']:
            await lp.click('[data-teil="%s"]' % teil); await lp.wait_for_timeout(300)
            await lp.screenshot(path=B + 'k-%s.png' % teil)
        print('EINSTELLUNGEN Aktionen:', await lp.evaluate("[...document.querySelectorAll('.kd-aktion b')].map(b => b.textContent)"))
        # Seite bleibt beim Verbinden stehen
        print('VERBINDEN 2 (Seite bleibt):', await verbinden(), '| noch Kind-Seite:', await lp.locator('.kd-seite').count())
        await lp.click('[data-teil="texte"]'); await lp.wait_for_timeout(300)
        await lp.click('#kd-neuer-text'); await lp.wait_for_selector('#te-text')
        await lp.fill('#te-titel', 'Der Ausflug (von Hand)'); await lp.select_option('#te-form', 'erzaehlung')
        await lp.fill('#te-text', 'Gestern gingen wir in den Wald. Es war sehr kalt und es hate Schnee. Wir bauten einen grossen Schneemann. Am Abend tranken wir heissen Tee und waren müde.')
        await lp.screenshot(path=B + 'k2-eingeben.png')
        await lp.click('.dialog-knoepfe .knopf:has-text("Speichern")'); await lp.wait_for_timeout(500)
        print('KIND-SEITE Texte:', (await lp.inner_text('#kd-texte')).replace('\n', ' | '))
        await lp.click('[data-tab="texte"]'); await lp.wait_for_timeout(500)
        print('TEXTE-REITER:', (await lp.inner_text('#tx-liste')).replace('\n', ' | '))
        await lp.fill('#tx-suche', 'Schneemann'); await lp.wait_for_timeout(200)
        print('SUCHE:', await lp.inner_text('#tx-liste p'))
        await lp.fill('#tx-suche', ''); await lp.wait_for_timeout(200)
        await lp.screenshot(path=B + 'k3-texte.png')
        print('VERBINDEN 3:', await verbinden())
        await kind.wait_for_timeout(3000)
        print('KIND Texte:', await kind.evaluate("JSON.parse(localStorage.getItem('alwriter.liste')).map(x => x.titel + (x.vonLp ? ' [' + x.vonLp + ']' : ''))"),
              '| ausgewertet:', await kind.evaluate("Object.values(W.profil.auswertungen()).map(a => a.titel + ':' + a.sorte)"))
        await kind.screenshot(path=B + 'k4-kind.png')
        await lp.click('[data-tab="texte"]'); await lp.wait_for_timeout(500)
        print('TEXTE-REITER nach Übergabe:', (await lp.inner_text('#tx-liste')).replace('\n', ' | '))
        print('VERBINDEN 4:', await verbinden())
        print('LP Texte nach erneutem Abgleich:', await lp.evaluate("""new Promise(ok => { const r = indexedDB.open('alwriter-lehrer'); r.onsuccess = () => { const q = r.result.transaction('texte').objectStore('texte').getAll(); q.onsuccess = () => ok(q.result.map(t => [t.doc.titel, t.geloescht, !!t.ausstehend])); }; })"""))
        await lp.click('[data-tab="daten"]'); await lp.wait_for_timeout(200); await lp.screenshot(path=B + 'k5-einstellungen.png')
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
