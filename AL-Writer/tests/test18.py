"""Test 18: Fehler oder Idee melden – Kind meldet, Meldung wartet, kommt beim Verbinden an; Lehrer-App: Liste, Kopieren, Erledigt."""
import asyncio, os
from playwright.async_api import async_playwright
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
LP = 'file://' + WURZEL + '/dist/AL-Writer-Lehrperson.html'
FAKE = open(WURZEL + '/tests/fake_peer.js').read()
F = lambda s: s
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        kctx = await b.new_context(viewport={'width': 1280, 'height': 720}); lctx = await b.new_context(viewport={'width': 1366, 'height': 850})
        await lctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        await kctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        for c in (kctx, lctx): await c.add_init_script(FAKE)
        await kctx.add_init_script("if(!localStorage.getItem('alwriter.profil.name'))localStorage.setItem('alwriter.profil.name', JSON.stringify('Mia'))")
        kind = await kctx.new_page(); lp = await lctx.new_page()
        fehler = []
        for n, pg in (('kind', kind), ('lp', lp)):
            pg.on('pageerror', lambda e, n=n: fehler.append(n + ': ' + str(e)))
        async def k_sendet(d): await lp.evaluate('d => window.__eingang(d)', d)
        async def l_sendet(d): await kind.evaluate('d => window.__antwort(d)', d)
        await kind.expose_function('__senden', k_sendet); await lp.expose_function('__senden', l_sendet)
        await kind.goto(KIND); await lp.goto(LP); await lp.wait_for_timeout(300)
        # Ein Programmfehler passiert
        await kind.evaluate("setTimeout(() => { null.x }, 0)"); await kind.wait_for_timeout(200)
        # Kind schreibt etwas und meldet einen Fehler (noch nie verbunden)
        await kind.click('#neu-knopf'); await kind.wait_for_selector('.tf-raster'); await kind.click('[data-tf="erzaehlung"]'); await kind.wait_for_timeout(300)
        await kind.click('.feld-titel textarea'); await kind.keyboard.type('Der Hund'); await kind.keyboard.press('Enter'); await kind.keyboard.insert_text('Es war einmal ein Hund. Er bellte laut.')
        await kind.click('#mehr-knopf'); await kind.click('[data-aktion="melden"]'); await kind.wait_for_selector('#md-text')
        await kind.click('.dialog-knoepfe .knopf:has-text("Senden")'); await kind.wait_for_timeout(200)
        print('LEER verhindert, Fenster offen:', await kind.locator('#md-text').count(), await kind.evaluate("document.querySelector('#md-frage').className"))
        await kind.fill('#md-text', 'Die Checkliste zeigt Einleitung falsch an.'); await kind.check('#md-mit')
        await kind.screenshot(path=WURZEL + '/tests/y1-melden.png')
        await kind.click('.dialog-knoepfe .knopf:has-text("Kopieren")'); await kind.wait_for_timeout(300)
        print('KOPIERT (Kind):'); print(await kind.evaluate("navigator.clipboard.readText()"))
        await kind.click('.dialog-knoepfe .knopf:has-text("Senden")'); await kind.wait_for_timeout(500)
        print('MELDUNG:', await kind.inner_text('.meldung') if await kind.locator('.meldung').count() else '-')
        print('WARTESCHLANGE:', await kind.evaluate("W.meldungen.offen().length"))
        # Idee aus der Ablage
        await kind.click('#zur-ablage'); await kind.wait_for_timeout(300)
        await kind.click('#ablage-melden'); await kind.wait_for_selector('#md-text')
        print('Häkchen in der Ablage:', await kind.locator('#md-mit').count())
        await kind.click('[data-art="idee"]'); await kind.fill('#md-text', 'Ich wünsche mir einen dunklen Modus.')
        await kind.click('.dialog-knoepfe .knopf:has-text("Senden")'); await kind.wait_for_timeout(300)
        print('WARTESCHLANGE:', await kind.evaluate("W.meldungen.offen().length"))
        # Verbinden: Meldungen kommen an
        code = (await lp.inner_text('#lp-code')).strip()
        await kind.click('#pk-verbinden'); await kind.fill('#vb-code', code); await kind.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
        await kind.wait_for_selector('#vb-status.ok', timeout=30000); await kind.click('.dialog-knoepfe .knopf:has-text("Schliessen")'); await kind.wait_for_timeout(1500)
        print('NACH VERBINDEN Warteschlange:', await kind.evaluate("W.meldungen.offen().length"))
        print('LP Reiter:', await lp.inner_text('.lp-tabs [data-tab="meldungen"]'))
        # Jetzt verbunden: neue Meldung geht sofort
        await kind.click('#ablage-melden'); await kind.wait_for_selector('#md-text'); await kind.fill('#md-text', 'Der Würfel dreht zu lange.')
        await kind.click('.dialog-knoepfe .knopf:has-text("Senden")'); await kind.wait_for_timeout(3000)
        print('SOFORT gesendet, Warteschlange:', await kind.evaluate("W.meldungen.offen().length"), '| LP:', await lp.inner_text('.lp-tabs [data-tab="meldungen"]'))
        await lp.click('[data-tab="meldungen"]'); await lp.wait_for_timeout(300)
        await lp.click('.md-eintrag details >> nth=-1'); 
        await lp.screenshot(path=WURZEL + '/tests/y2-lp-meldungen.png', full_page=True)
        await lp.click('#md-kopieren'); await lp.wait_for_timeout(300)
        print('KOPIERT (LP):'); print(await lp.evaluate("navigator.clipboard.readText()"))
        await lp.click('.md-eintrag >> nth=0 >> [data-md="erledigt"]'); await lp.wait_for_timeout(200)
        print('Nach Erledigt:', await lp.inner_text('.lp-tabs [data-tab="meldungen"]'), '|', await lp.inner_text('#md-kopieren'))
        await lp.click('#md-eigene'); await lp.wait_for_selector('#md-text'); await lp.fill('#md-text', 'Lehrer-App: Tabelle zu breit.')
        await lp.click('.dialog-knoepfe .knopf:has-text("Speichern")'); await lp.wait_for_timeout(200)
        print('Eigene:', await lp.locator('.md-eintrag').count(), 'Einträge')
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
