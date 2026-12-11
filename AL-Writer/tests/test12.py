import asyncio, json
from playwright.async_api import async_playwright
import os
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # Ordner AL-Writer
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
LP = 'file://' + WURZEL + '/dist/AL-Writer-Lehrperson.html'
FAKE = open(WURZEL + '/tests/fake_peer.js').read()
SCHLECHT = """am morgen ging die katze in den garten. dort sah sie einen vogel auf dem baum. die katze wollte den vogel fangen. aber der vogel flog weg. die katze war traurig und ging nach hause zu ihrem teller mit milch."""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        kctx = await b.new_context(viewport={'width': 1536, 'height': 864})
        lctx = await b.new_context(viewport={'width': 1366, 'height': 850})
        await kctx.add_init_script(FAKE); await lctx.add_init_script(FAKE)
        await kctx.add_init_script("if(!localStorage.getItem('alwriter.profil.name'))localStorage.setItem('alwriter.profil.name', JSON.stringify('Lio'))")
        kind = await kctx.new_page(); lp = await lctx.new_page()
        fehler = []
        for name, pg in (('kind', kind), ('lp', lp)):
            pg.on('pageerror', lambda e, n=name: fehler.append(n + ': ' + str(e)))
            pg.on('console', lambda m, n=name: fehler.append(n + ' console ' + m.text) if m.type == 'error' else None)
        async def k_sendet(d): await lp.evaluate('d => window.__eingang(d)', d)
        async def l_sendet(d): await kind.evaluate('d => window.__antwort(d)', d)
        await kind.expose_function('__senden', k_sendet)
        await lp.expose_function('__senden', l_sendet)
        await kind.goto(KIND)
        # 1) Zustandsmaschine
        folge = ['geklappt', 'geklappt', 'geklappt', 'nicht', 'geklappt', 'nicht', 'nicht', 'geklappt', 'geklappt', 'teilweise']
        r = await kind.evaluate("""(folge) => {
          const out = [];
          localStorage.setItem('alwriter.profil.auswertungen', '{}');
          folge.forEach((e, i) => {
            const A = JSON.parse(localStorage.getItem('alwriter.profil.auswertungen'));
            A['t' + i] = { datum: 1000 + i, zeit: 1000 + i, erg: { A3: { e } } };
            localStorage.setItem('alwriter.profil.auswertungen', JSON.stringify(A));
            const s = W.profil.stand().A3;
            out.push(e + ' -> ' + s.status + ' sterne=' + s.sterne + (s.warnung ? ' HINWEIS' : '') + (s.zurueck ? ' GRAU' : '') + (s.komplett ? ' KOMPLETT' : ''));
          });
          return out;
        }""", folge)
        print('\n'.join(r))
        # 2) Zustand fuer die Oberflaeche
        await kind.evaluate("""() => {
          const A = {}; let t = 1;
          const add = (erg) => { A['x' + t] = { datum: t, zeit: t, erg }; t++; };
          // A3: 3x geklappt -> 3 Sterne; C7: g,g,n,n -> grau 2; A2: g,g,n -> Hinweis; B1: 5x g -> komplett
          add({ A3: {e:'geklappt'}, C7: {e:'geklappt'}, A2: {e:'geklappt'}, B1: {e:'geklappt'} });
          add({ A3: {e:'geklappt'}, C7: {e:'geklappt'}, A2: {e:'geklappt'}, B1: {e:'geklappt'} });
          add({ A3: {e:'geklappt'}, C7: {e:'nicht'}, A2: {e:'nicht'}, B1: {e:'geklappt'} });
          add({ C7: {e:'nicht'}, B1: {e:'geklappt'} });
          add({ B1: {e:'geklappt'} });
          localStorage.setItem('alwriter.profil.auswertungen', JSON.stringify(A));
          localStorage.setItem('alwriter.profil.ziele', JSON.stringify([{id:'A3',von:'lp',seit:1},{id:'C7',von:'lp',seit:2}]));
          localStorage.setItem('alwriter.profil.zielchronik', JSON.stringify({B1: 0, A3: 1, C7: 2}));
        }""")
        await kind.reload()
        await kind.wait_for_timeout(400)
        print('ABLAGE:', (await kind.inner_text('#profil-kopf')).replace('\n', ' | '))
        await kind.screenshot(path=WURZEL + '/tests/s1-ablage.png')
        await kind.hover('.pk-ziele .ziel-k[data-id="C7"]')
        await kind.wait_for_timeout(300)
        print('TUTORIAL C7:', (await kind.inner_text('.ziel-tutorial')).replace('\n', ' | '))
        await kind.screenshot(path=WURZEL + '/tests/s2-tutorial.png')
        # 3) Schlechter Text -> Hinweis bei A3
        await kind.click('#neu-knopf'); await kind.click('[data-tf="frei"]')
        await kind.keyboard.type('Die Katze'); await kind.keyboard.press('Enter')
        await kind.keyboard.insert_text(SCHLECHT)
        await kind.wait_for_timeout(500)
        await kind.click('#zufrieden-knopf')
        await kind.wait_for_function("document.querySelector('#zf-text') && !document.querySelector('#zf-text').className", timeout=40000)
        print('ZUFRIEDEN:', (await kind.inner_text('.dialog')).replace('\n', ' | '))
        await kind.screenshot(path=WURZEL + '/tests/s3-zufrieden.png')
        await kind.click('.dialog-knoepfe .knopf:has-text("Weiterschreiben")')
        await kind.wait_for_timeout(400)
        print('KARTEN:', (await kind.inner_text('#ziel-karten')).replace('\n', ' | '))
        await kind.screenshot(path=WURZEL + '/tests/s4-schreiben.png')
        # 4) Lehrperson
        await kind.click('#zur-ablage')
        await lp.goto(LP); await lp.wait_for_timeout(300)
        code = (await lp.inner_text('#lp-code')).strip()
        await kind.click('#pk-verbinden'); await kind.fill('#vb-code', code)
        await kind.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
        await kind.wait_for_selector('#vb-status.ok', timeout=30000)
        await kind.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        await lp.wait_for_timeout(300)
        print('LP:', (await lp.inner_text('.kind-karte')).replace('\n', ' | '))
        await lp.click('.kind-karte button')
        await lp.wait_for_timeout(300)
        await lp.screenshot(path=WURZEL + '/tests/s5-lp-detail.png')
        await lp.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        await lp.click('[data-tab="matrix"]')
        await lp.screenshot(path=WURZEL + '/tests/s6-matrix.png')
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
