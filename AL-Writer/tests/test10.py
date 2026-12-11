import asyncio, json
from playwright.async_api import async_playwright
import os
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # Ordner AL-Writer
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1366, 'height': 850}, accept_downloads=True)
        pg = await ctx.new_page()
        err = []
        pg.on('pageerror', lambda e: err.append(str(e)))
        pg.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
        await pg.goto(KIND)
        await pg.evaluate("localStorage.setItem('alwriter.profil.name', JSON.stringify('Noah')); localStorage.setItem('alwriter.profil.ziele', JSON.stringify([{id:'A2',von:'kind',seit:1}]))")
        await pg.reload()
        # A24: selbst verbessern
        await pg.click("#neu-knopf"); await pg.click("[data-tf=frei]")
        await pg.keyboard.type('Test'); await pg.keyboard.press('Enter')
        await pg.click('#kreis-menue')
        await pg.click('#modulmenue .mm-zeile:has-text("Rechtschreibhilfe") .schalter')
        await pg.keyboard.press('Escape')
        await pg.click('.feld-text textarea')
        await pg.keyboard.type('Der Hunt bellt laut. ', delay=20)
        await pg.wait_for_timeout(5000)
        print('Marken:', await pg.evaluate("[...document.querySelectorAll('.spiegel span[data-m]')].map(s=>s.className+':'+s.textContent)"))
        # Hunt -> Hund selbst: Cursor hinter Hunt setzen
        await pg.evaluate("""() => { const ta = document.querySelector('.feld-text textarea'); const i = ta.value.indexOf('Hunt') + 4; ta.focus(); ta.setSelectionRange(i, i); }""")
        await pg.keyboard.press('Backspace'); await pg.keyboard.type('d')
        await pg.keyboard.press('End')
        await pg.wait_for_timeout(4000)
        print('Korrektur nach selbst:', await pg.evaluate("JSON.stringify(W.app.doc().korrektur)"))
        # mit Loesung
        await pg.keyboard.type('Die Kaze schläft. ', delay=20)
        await pg.wait_for_timeout(4500)
        sp = await pg.query_selector('.spiegel span.m-fehler')
        print('Fehler-Marke:', await sp.text_content() if sp else None)
        await pg.evaluate("""() => { const m = [...document.querySelectorAll('.spiegel span.m-fehler')].pop(); const r = m.getBoundingClientRect(); document.elementFromPoint(r.left+5, r.top+5); }""")
        box = await sp.bounding_box()
        await pg.mouse.move(box['x'] + 5, box['y'] + box['height'] / 2)
        await pg.wait_for_timeout(700)
        print('Tipp sichtbar:', await pg.is_visible('#tipp'))
        await pg.click("#tipp .tipp-aktionen button:not(.leise)")
        await pg.wait_for_timeout(800)
        knoepfe = await pg.eval_on_selector_all('#tipp .tipp-loesung button', 'bs => bs.map(b=>b.textContent)')
        print('Loesungen:', knoepfe)
        await pg.click('#tipp .tipp-loesung button')
        await pg.wait_for_timeout(4500)
        print('Korrektur nach Loesung:', await pg.evaluate("JSON.stringify(W.app.doc().korrektur)"), await pg.evaluate("W.app.doc().blaetter[0]"))
        await pg.click('#zur-ablage')
        await pg.wait_for_timeout(500)
        # Zwei weitere Texte ueber die API: A2 erreicht?
        r = await pg.evaluate("""async () => {
          const t = ['Der Hund bellt laut im Garten. Die Katze miaut auf dem Dach. Der Vogel singt im Baum. Alle Tiere sind heute sehr froh und munter.', 'Am Morgen scheint die Sonne hell. Wir gehen zusammen in den grossen Park. Dort spielen wir lange Fussball. Danach essen wir ein feines Eis.'];
          const res = [];
          for (const x of t) { const d = W.speicher.neu('T', [x]); d.erstellt = Date.now(); W.speicher.speichere(d); res.push(await W.profil.auswerten(d)); }
          const st = W.profil.stand();
          return { neu: res, A2: st.A2, A1: st.A1, C7: st.C7 };
        }""")
        print('Stand:', json.dumps(r, ensure_ascii=False))
        inhalt = await pg.evaluate("W.profil.dateiInhalt()")
        j = json.loads(inhalt)
        print('Datei:', await pg.evaluate("W.profil.dateiname()"), 'Texte', len(j['texte']), 'Kompetenzen', len(j['kompetenzen']))
        print('Beispiel:', json.dumps([k for k in j['kompetenzen'] if k['id'] in ('A2','C11','C7','A9')], ensure_ascii=False))
        async with pg.expect_download() as dl:
            await pg.click('#pk-datei') if not await pg.evaluate("W.profil.kannDateiZugriff()") else await pg.evaluate("W.profil.dateiHerunterladen()")
        d = await dl.value
        print('Download:', d.suggested_filename)
        await pg.screenshot(path=WURZEL + '/tests/k6-ablage.png')
        print('FEHLER', err)
        await b.close()
asyncio.run(main())
