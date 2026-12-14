"""Test 14: Wortformen-Lexikon, Grammatikregeln, Regelwerk 2024, Synonyme (OpenThesaurus), Kennzahlen pro Text,
Zuercher Raster in der Lehrer-App."""
import asyncio, os, json
from playwright.async_api import async_playwright
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = 'file:///home/claude/work/dist/AL-Writer.html'
LP = 'file:///home/claude/work/dist/AL-Writer-Lehrperson.html'
FAKE = open(WURZEL + '/tests/fake_peer.js').read()
# Text mit typischen Fehlern: Fall, Kongruenz, Endung, Person, um … zu, grösser wie, Jogurt
TEXT1 = """Am Samstag ging ich mit mein Bruder in den Zoo. Wir ging zuerst zu den Affen. Ein grossen Affe sass auf einem Ast und ass eine Banane.
Mein Bruder ist grösser wie ich, aber er hatte trotzdem Angst vor den Löwen. Wir gingen weiter um die Elefanten zu sehen. Der Elefant spritzte Wasser mit seinem Rüssel.
Am Mittag assen wir Jogurt und Brot auf einer Bank. Danach fuhren wir mit dem Bus nach Hause. Es war ein schöner Tag und wir waren sehr müde."""
TEXT2 = """Gestern war ich mit meiner Klasse im Wald. Wir suchten Käfer und Spinnen unter den Steinen. Lea fand einen grossen Hirschkäfer.
Der Käfer krabbelte langsam über ihre Hand. Alle wollten ihn sehen, darum bildeten wir einen Kreis. Unsere Lehrerin erklärte uns, dass Hirschkäfer selten sind.
Am Nachmittag bauten wir eine Hütte aus Ästen und Blättern. Es dauerte lange, aber am Ende war sie fertig. Müde und glücklich fuhren wir mit dem Zug zurück."""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        kctx = await b.new_context(viewport={'width': 1536, 'height': 864})
        lctx = await b.new_context(viewport={'width': 1366, 'height': 850})
        await kctx.add_init_script(FAKE); await lctx.add_init_script(FAKE)
        kind = await kctx.new_page(); lp = await lctx.new_page()
        fehler, nachrichten = [], []
        for name, pg in (('kind', kind), ('lp', lp)):
            pg.on('pageerror', lambda e, n=name: fehler.append(n + ': ' + str(e)))
            pg.on('console', lambda m, n=name: fehler.append(n + ' console ' + m.text) if m.type == 'error' else None)
        async def k_sendet(d): nachrichten.append(json.dumps(d)); await lp.evaluate('d => window.__eingang(d)', d)
        async def l_sendet(d): await kind.evaluate('d => window.__antwort(d)', d)
        await kind.expose_function('__senden', k_sendet)
        await lp.expose_function('__senden', l_sendet)

        await kind.goto(KIND)
        await kind.wait_for_selector('#kind-name')
        await kind.fill('#kind-name', 'Nora')
        await kind.click('.dialog-knoepfe .knopf:has-text("Weiter")')
        await kind.wait_for_selector('.dialog:has-text("Deine Datei")')
        await kind.click('.dialog-knoepfe .knopf:has-text("Später")')
        await kind.wait_for_timeout(300)

        async def schreibe(titel, text, sorte='erzaehlung'):
            await kind.click('#neu-knopf')
            await kind.wait_for_selector('.tf-raster')
            await kind.click('[data-tf="%s"]' % sorte)
            await kind.wait_for_timeout(300)
            await kind.keyboard.type(titel); await kind.keyboard.press('Enter')
            await kind.keyboard.insert_text(text)
            await kind.click('#tisch')
            await kind.wait_for_timeout(600)

        await schreibe('Im Zoo', TEXT1)
        await kind.click('#kreis-menue'); await kind.click('#modulmenue .schalter'); await kind.keyboard.press('Escape'); await kind.click('#tisch')
        # Rechtschreibhilfe: Grammatik-Meldungen
        await kind.wait_for_timeout(6000)
        marken = await kind.evaluate("W.editor.marken().filter(m=>m.lk).map(m=>[m.lk.art,m.lk.typ||'',m.lk.wort||'',(m.lk.vorschlaege||[]).join('|')||m.lk.ersatz||''])")
        print('MARKEN:', marken)
        # Tooltip einer Grammatik-Meldung
        el = await kind.query_selector('.m-fehler')
        gram = await kind.evaluate("(() => { const m = W.editor.marken().find(m=>m.lk && m.lk.typ==='fall'); return m ? [m.von, m.bis] : null })()")
        if gram:
            sp = await kind.query_selector('[data-von="%d"]' % gram[0])
            if sp:
                await sp.hover(); await kind.wait_for_timeout(500)
                tip = await kind.query_selector('.tipp-box, .tooltip, .tipp')
                if tip: print('TIPP:', (await tip.inner_text()).replace('\n', ' | '))
        await kind.screenshot(path=WURZEL + '/tests/n1-grammatik.png')
        # Pruefung der Kompetenzen direkt
        erg = await kind.evaluate("""W.pruefer.kontext(W.app.doc()).then(ctx => {
            const r = {}; ['A1','A3','A5','A6','B3','B9','B10','B13','C4','C6','C11','C20'].forEach(id => { const x = W.pruefer.pruefe(ctx, id); r[id] = [x.erg, x.gel, x.tref, (x.stellen||[]).map(s=>s.wort+'>'+(s.ersatz||'')).join(', ')]; });
            r.masse = W.pruefer.masse(ctx); r.lex = ctx.lex.da; return r; })""")
        for k, v in erg.items(): print('  ', k, v)
        await kind.click('#zufrieden-knopf')
        await kind.wait_for_function("document.querySelector('#zf-text') && !document.querySelector('#zf-text').className", timeout=40000)
        await kind.click('.dialog-knoepfe .knopf:has-text("Weiterschreiben")')
        await kind.wait_for_timeout(300)
        await kind.click('#zur-ablage'); await kind.wait_for_timeout(300)
        await schreibe('Im Wald', TEXT2, 'bericht')
        await kind.click('#zufrieden-knopf')
        await kind.wait_for_function("document.querySelector('#zf-text') && !document.querySelector('#zf-text').className", timeout=40000)
        await kind.click('.dialog-knoepfe .knopf:has-text("Weiterschreiben")')
        await kind.wait_for_timeout(300)
        # Synonymfinder: Nachschlagen eines Wortes ohne eigene Liste
        syn = await kind.evaluate("W.lektor.synonyme('Häuser').then(r=>JSON.stringify(r))")
        print('SYNONYME Häuser:', syn)
        syn2 = await kind.evaluate("W.lektor.synonyme('rannte').then(r=>JSON.stringify(r))")
        print('SYNONYME rannte:', syn2)
        await kind.click('#zur-ablage'); await kind.wait_for_timeout(300)
        zf = await kind.evaluate('JSON.stringify(W.profil.zusammenfassung().texte)')
        print('TEXTE in der Zusammenfassung:', zf)
        assert 'Zoo' not in zf and 'Affe' not in zf, 'Text in der Zusammenfassung!'

        # Lehrperson
        await lp.goto(LP); await lp.wait_for_timeout(300)
        code = (await lp.inner_text('#lp-code')).strip()
        await kind.click('#pk-verbinden'); await kind.fill('#vb-code', code)
        await kind.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
        await kind.wait_for_selector('#vb-status.ok', timeout=30000)
        await kind.click('.dialog-knoepfe .knopf:has-text("Schliessen")')
        print('Klartext mit Name oder Textteilen:', [n[:80] for n in nachrichten if 'Nora' in n or 'Affe' in n or '"w":' in n])
        await lp.wait_for_timeout(300)
        await lp.click('.kind-karte button'); await lp.wait_for_timeout(300)
        print('LP MASSE:', (await lp.inner_text('.kd-masse')).replace('\n', ' | ')[:600])
        await lp.screenshot(path=WURZEL + '/tests/n2-lp-detail.png')
        await lp.click('[data-teil="kompetenzen"]'); await lp.wait_for_timeout(200)
        await lp.click('#kd [data-ord="raster"]'); await lp.wait_for_timeout(300)
        print('LP RASTER-TITEL:', await lp.evaluate("[...document.querySelectorAll('#kd .raster-titel')].map(x=>x.firstChild.textContent.trim())"))
        print('LP RASTER-GRUPPEN:', await lp.evaluate("[...document.querySelectorAll('#kd details.kd-bereich summary b')].map(x=>x.textContent)"))
        await lp.click('#kd details.kd-bereich summary')
        await lp.screenshot(path=WURZEL + '/tests/n3-lp-detail-raster.png')
        await lp.click('#kd-alle')
        await lp.click('[data-tab="matrix"]'); await lp.wait_for_timeout(300)
        print('MATRIX-GRUPPEN:', await lp.evaluate("[...document.querySelectorAll('.bereich-wahl button')].map(x=>x.textContent)"))
        await lp.click('.bereich-wahl button:has-text("A.M")'); await lp.wait_for_timeout(200)
        print('MATRIX A.M:', await lp.evaluate("[...document.querySelectorAll('.mx-k span')].map(x=>x.textContent)"))
        await lp.screenshot(path=WURZEL + '/tests/n4-lp-matrix-raster.png')
        await lp.click('[data-ord="bereiche"]'); await lp.wait_for_timeout(200)
        print('MATRIX zurück:', await lp.evaluate("[...document.querySelectorAll('.bereich-wahl button')].map(x=>x.textContent)"))
        await lp.click('[data-tab="kompetenzen"]'); await lp.wait_for_timeout(300)
        await lp.evaluate("document.querySelector('#ue-raster').scrollIntoView()")
        await lp.screenshot(path=WURZEL + '/tests/n5-lp-raster-seite.png')
        print('RASTER-SEITE Zeilen:', await lp.evaluate("document.querySelectorAll('#ue-raster tbody tr').length"))
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
