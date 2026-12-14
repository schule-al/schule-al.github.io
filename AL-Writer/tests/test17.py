"""Test 17: Lehrperson schaltet die Schreibkarten in der Lehrer-App frei, das Kind bekommt sie beim Verbinden; wieder sperren."""
import asyncio, os
from playwright.async_api import async_playwright
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # Ordner AL-Writer
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
LP = 'file://' + WURZEL + '/dist/AL-Writer-Lehrperson.html'
FAKE = open(WURZEL + '/tests/fake_peer.js').read()
PW = open(WURZEL + '/app/schreibkarten/passwort.txt').read().strip()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        kctx = await b.new_context(viewport={'width': 1280, 'height': 720}); lctx = await b.new_context(viewport={'width': 1366, 'height': 850})
        await kctx.add_init_script(FAKE); await lctx.add_init_script(FAKE)
        await kctx.add_init_script("if(!localStorage.getItem('alwriter.profil.name'))localStorage.setItem('alwriter.profil.name', JSON.stringify('Mia'))")
        kind = await kctx.new_page(); lp = await lctx.new_page()
        fehler = []
        for n, pg in (('kind', kind), ('lp', lp)):
            pg.on('pageerror', lambda e, n=n: fehler.append(n + ': ' + str(e)))
            pg.on('console', lambda m, n=n: fehler.append(n + ' console ' + m.text) if m.type == 'error' else None)
        async def k_sendet(d): await lp.evaluate('d => window.__eingang(d)', d)
        async def l_sendet(d): await kind.evaluate('d => window.__antwort(d)', d)
        await kind.expose_function('__senden', k_sendet); await lp.expose_function('__senden', l_sendet)
        await kind.goto(KIND); await lp.goto(LP); await lp.wait_for_timeout(300)
        print('KIND frei am Anfang:', await kind.evaluate('W.schreibkarten.frei()'))
        code = (await lp.inner_text('#lp-code')).strip()
        async def verbinden():
            await kind.click('#pk-verbinden'); await kind.fill('#vb-code', code); await kind.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
            await kind.wait_for_selector('#vb-status.ok', timeout=30000); await kind.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
            await kind.wait_for_timeout(1500)
        await verbinden()
        print('KIND nach Verbinden ohne Freischaltung:', await kind.evaluate('W.schreibkarten.frei()'))
        await lp.click('#hilfen-knopf'); await lp.wait_for_timeout(200)
        await lp.fill('#sk-lp-pw', 'nein'); await lp.click('#sk-lp-los'); await lp.wait_for_timeout(1500)
        print('LP falsch:', await lp.inner_text('#sk-lp-info'))
        await lp.fill('#sk-lp-pw', PW); await lp.click('#sk-lp-los'); await lp.wait_for_timeout(1500)
        print('LP richtig:', (await lp.inner_text('#hd')).split('Schreibkarten')[-1].replace('\n', ' | ')[:200])
        print('LP Speicher ohne PW:', not await lp.evaluate("JSON.stringify(localStorage).includes(" + repr(PW) + ")"))
        await lp.screenshot(path=WURZEL + '/tests/x1-lp-freischalten.png')
        await lp.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        await verbinden()
        print('KIND nach Verbinden mit Freischaltung:', await kind.evaluate('W.schreibkarten.frei()'), await kind.evaluate('W.schreibkarten.alle().length'))
        await kind.reload(); await kind.wait_for_timeout(1500)
        print('KIND nach Neuladen:', await kind.evaluate('W.schreibkarten.frei()'))
        await lp.click('#hilfen-knopf'); await lp.wait_for_timeout(200); await lp.click('#sk-lp-zu'); await lp.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        await verbinden()
        print('KIND nach Sperren:', await kind.evaluate('W.schreibkarten.frei()'), await kind.evaluate("!!localStorage.getItem('alwriter.schreibkarten.schluessel')"))
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
