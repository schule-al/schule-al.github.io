"""Bildschirmfotos fuer die Webseite (docs/bilder/)."""
import asyncio, json
from playwright.async_api import async_playwright
import os
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # Ordner AL-Writer
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
LP = 'file://' + WURZEL + '/dist/AL-Writer-Lehrperson.html'
FAKE = open(WURZEL + '/tests/fake_peer.js').read()
B = WURZEL + '/docs/bilder/'
T1 = """Am Samstag ging ich mit meinem Bruder in den Zoo. Zuerst besuchten wir die Affen. Ein grosser Affe sass auf einem Ast und ass genüsslich eine Banane.
Danach gingen wir zu den Löwen. Der Löwe brüllte so laut, dass mein Bruder erschrak. Wir lachten beide.
Am Mittag assen wir Brot und Käse auf einer Bank. Am Abend fuhren wir mit dem Bus nach Hause. Es war ein wunderschöner Tag."""
T2 = """Es war ein kalter Morgen im Dezember. Lina stand am Fenster und schaute hinaus. Draussen lag Schnee auf den Dächern.
Sie zog ihre warme Jacke an und rannte hinaus. Im Park traff sie ihren Freund Ben. «Komm, wir bauen einen Schneemann!», rief Ben.
Zusammen rollten sie drei grosse Kugeln. Ben's Mütze wurde zum Hut. Wir ging dann nach Hause, weil es dunkel wurde. Der Schneemann ist grösser wie Ben."""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        kctx = await b.new_context(viewport={'width': 1600, 'height': 900}); lctx = await b.new_context(viewport={'width': 1600, 'height': 900})
        await kctx.add_init_script(FAKE); await lctx.add_init_script(FAKE)
        kind = await kctx.new_page(); lp = await lctx.new_page()
        async def k_sendet(d): await lp.evaluate('d => window.__eingang(d)', d)
        async def l_sendet(d): await kind.evaluate('d => window.__antwort(d)', d)
        await kind.expose_function('__senden', k_sendet); await lp.expose_function('__senden', l_sendet)
        await kind.clock.install()
        await kind.goto(KIND)
        await kind.wait_for_selector('#kind-name'); await kind.fill('#kind-name', 'Lina')
        await kind.click('.dialog-knoepfe .knopf:has-text("Weiter")')
        await kind.wait_for_selector('.dialog:has-text("Deine Datei")'); await kind.click('.dialog-knoepfe .knopf:has-text("Später")')
        async def schreibe(titel, text, sorte):
            await kind.click('#neu-knopf'); await kind.wait_for_selector('.tf-raster')
            await kind.click('[data-tf="%s"]' % sorte); await kind.wait_for_timeout(300)
            await kind.keyboard.type(titel); await kind.keyboard.press('Enter')
            for i, satz in enumerate(text.split('. ')):
                await kind.keyboard.insert_text(satz + ('. ' if i < len(text.split('. ')) - 1 else ''))
                await kind.clock.run_for(1500)
                await kind.clock.fast_forward(25000)
            await kind.click('#tisch'); await kind.wait_for_timeout(500)
        async def zufrieden():
            await kind.click('#zufrieden-knopf')
            await kind.wait_for_function("document.querySelector('#zf-text') && !document.querySelector('#zf-text').className", timeout=40000)
        await schreibe('Im Zoo', T1, 'erzaehlung')
        await zufrieden(); await kind.wait_for_timeout(300)
        await kind.screenshot(path=B + 'zufrieden.png')
        await kind.click('.dialog-knoepfe .knopf:has-text("Weiterschreiben")'); await kind.wait_for_timeout(300)
        await kind.click('#zur-ablage'); await kind.wait_for_timeout(300)
        # Lehrperson setzt Ziele A3 und B10
        await kind.clock.resume()
        await lp.goto(LP); await lp.wait_for_timeout(300)
        code = (await lp.inner_text('#lp-code')).strip()
        await kind.click('#pk-verbinden'); await kind.fill('#vb-code', code); await kind.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
        await kind.wait_for_selector('#vb-status.ok', timeout=30000); await kind.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        await lp.wait_for_timeout(300)
        await lp.click('.kind-karte button'); await lp.wait_for_timeout(300)
        await lp.select_option('#z1', 'B10'); await lp.select_option('#z2', 'B13'); await lp.click('#z-setzen'); await lp.wait_for_timeout(200)
        await lp.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        await kind.click('#pk-verbinden'); await kind.fill('#vb-code', code); await kind.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
        await kind.wait_for_selector('#vb-status.ok', timeout=30000); await kind.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        await kind.wait_for_timeout(300)
        await kind.screenshot(path=B + 'ablage.png')
        await schreibe('Der Schneemann', T2, 'erzaehlung')
        await kind.click('#kreis-menue'); await kind.click('#modulmenue .mm-zeile:has-text("Rechtschreibhilfe") .schalter')
        await kind.wait_for_timeout(300)
        await kind.screenshot(path=B + 'hilfen.png')
        await kind.keyboard.press('Escape'); await kind.click('#tisch'); await kind.wait_for_timeout(6000)
        await kind.mouse.move(5, 450)
        await kind.screenshot(path=B + 'schreiben.png')
        m = await kind.query_selector('.m-fehler:has-text("ging"), [data-von] .m-fehler')
        box = await kind.evaluate("""(()=>{const m=W.editor.marken().find(m=>m.lk&&m.lk.typ==='person'); if(!m) return null;
            const el=[...document.querySelectorAll('.m-fehler, .marke')].find(e=>e.textContent==='ging'); if(!el) return null; const r=el.getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height/2];})()""")
        if box:
            await kind.mouse.move(box[0], box[1]); await kind.wait_for_timeout(900)
        await kind.screenshot(path=B + 'tipp.png')
        await kind.mouse.move(5, 450)
        await kind.click('#mehr-knopf'); await kind.click('[data-aktion="verlauf"]'); await kind.wait_for_timeout(300)
        await kind.evaluate("(()=>{const r=document.querySelector('.vl-regler'); r.value=Math.round(+r.max*0.45); r.dispatchEvent(new Event('input'))})()")
        await kind.screenshot(path=B + 'verlauf.png')
        await kind.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        await zufrieden(); await kind.click('.dialog-knoepfe .knopf:has-text("Weiterschreiben")'); await kind.wait_for_timeout(300)
        await kind.click('#zur-ablage'); await kind.wait_for_timeout(300)
        await kind.click('#pk-verbinden'); await kind.fill('#vb-code', code); await kind.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
        await kind.wait_for_selector('#vb-status.ok', timeout=30000); await kind.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        await lp.wait_for_timeout(400)
        await lp.screenshot(path=B + 'lehrer-klasse.png')
        await lp.click('.kind-karte button'); await lp.wait_for_timeout(300)
        await lp.evaluate("document.querySelector('.kd-masse').scrollIntoView({block:'start'})"); await lp.evaluate("document.querySelector('.dialog').scrollTop -= 20")
        await lp.screenshot(path=B + 'lehrer-kind.png')
        await lp.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        await lp.click('[data-tab="matrix"]'); await lp.wait_for_timeout(300)
        await lp.click('[data-ord="raster"]'); await lp.wait_for_timeout(200)
        await lp.screenshot(path=B + 'lehrer-raster.png')
        await lp.click('[data-ord="bereiche"]')
        await lp.click('[data-tab="klasse"]'); await lp.click('#hilfen-knopf'); await lp.wait_for_timeout(200)
        await lp.click('[data-h="adjektive"][data-w="0"]'); await lp.wait_for_timeout(100)
        await lp.screenshot(path=B + 'lehrer-hilfen.png')
        await b.close()
asyncio.run(main())
