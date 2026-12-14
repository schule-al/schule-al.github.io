"""Test 21: Klassensicherung in eine Datei (verschlüsselt, überschrieben, automatisch), Warnung beim Schliessen (Lehrer- und Kinder-App)."""
import asyncio, os, json
from playwright.async_api import async_playwright
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
LP = 'file://' + WURZEL + '/dist/AL-Writer-Lehrperson.html'
FAKE = open(WURZEL + '/tests/fake_peer.js').read()
DATEI = """window.__schreibvorgaenge = 0; window.__datei = '';
window.showSaveFilePicker = async () => ({ name: 'AL-Writer Klasse Sicherung.json',
  queryPermission: async () => 'granted', requestPermission: async () => 'granted',
  createWritable: async () => ({ write: async (t) => { window.__datei = t; window.__schreibvorgaenge++; }, close: async () => {} }),
  getFile: async () => new Blob([window.__datei]) });"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        fehler = []
        lctx = await b.new_context(viewport={'width': 1366, 'height': 850}); await lctx.add_init_script(FAKE); await lctx.add_init_script(DATEI)
        lp = await lctx.new_page(); lp.on('pageerror', lambda e: fehler.append('lp: ' + str(e)))
        kctx = await b.new_context(viewport={'width': 1280, 'height': 720}); await kctx.add_init_script(FAKE)
        await kctx.add_init_script("if(!localStorage.getItem('alwriter.profil.name'))localStorage.setItem('alwriter.profil.name', JSON.stringify('Mia'))")
        kind = await kctx.new_page(); kind.on('pageerror', lambda e: fehler.append('kind: ' + str(e)))
        async def k_sendet(d): await lp.evaluate('d => window.__eingang(d)', d)
        async def l_sendet(d): await kind.evaluate('d => window.__antwort(d)', d)
        await kind.expose_function('__senden', k_sendet); await lp.expose_function('__senden', l_sendet)
        await lp.goto(LP); await lp.wait_for_timeout(400); await lp.reload(); await lp.wait_for_timeout(400)
        schliessen = "(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; })()"
        print('LP Start:', await lp.inner_text('#lp-sicher'), '| warnt beim Schliessen:', await lp.evaluate(schliessen))
        await kind.goto(KIND); await kind.wait_for_timeout(300)
        print('KIND leer warnt:', await kind.evaluate(schliessen))
        await kind.click('#neu-knopf'); await kind.wait_for_selector('.tf-raster'); await kind.click('[data-tf="frei"]'); await kind.wait_for_timeout(200)
        await kind.click('.feld-titel textarea'); await kind.keyboard.type('Test'); await kind.keyboard.press('Enter'); await kind.keyboard.insert_text('Ein Text, der noch nirgends gesichert ist. Er ist nur hier.')
        await kind.wait_for_timeout(300)
        print('KIND ungesichert warnt:', await kind.evaluate(schliessen))
        await kind.click('#zur-ablage'); await kind.wait_for_timeout(200)
        code = (await lp.inner_text('#lp-code')).strip()
        await kind.click('#pk-verbinden'); await kind.fill('#vb-code', code); await kind.click('.dialog-knoepfe .knopf:has-text("Verbinden")')
        await kind.wait_for_selector('#vb-status.ok', timeout=30000); await kind.click('.dialog-knoepfe .knopf:has-text("Schliessen")'); await kind.wait_for_timeout(800)
        print('KIND nach Verbinden warnt:', await kind.evaluate(schliessen))
        print('LP nach Verbinden:', await lp.inner_text('#lp-sicher'), '| warnt:', await lp.evaluate(schliessen), '| Hinweis:', await lp.locator('.lp-erinnerung').count())
        await lp.screenshot(path=WURZEL + '/tests/s1-ungesichert.png')
        await lp.click('#lp-sicher'); await lp.wait_for_selector('#sp1')
        await lp.fill('#sp1', 'kurz'); await lp.fill('#sp2', 'kurz'); await lp.click('.dialog-knoepfe .knopf:has-text("Sichern")'); await lp.wait_for_timeout(200)
        print('Zu kurz:', await lp.inner_text('#sp-f'))
        await lp.fill('#sp1', 'klassen-pw-1'); await lp.fill('#sp2', 'klassen-pw-1')
        await lp.screenshot(path=WURZEL + '/tests/s2-passwort.png')
        await lp.click('.dialog-knoepfe .knopf:has-text("Sichern")'); await lp.wait_for_timeout(2500)
        print('Gesichert:', await lp.inner_text('#lp-sicher'), '| Schreibvorgänge:', await lp.evaluate('window.__schreibvorgaenge'), '| warnt:', await lp.evaluate(schliessen))
        datei = await lp.evaluate('window.__datei'); j = json.loads(datei)
        print('Datei:', j['format'], '| Klartext drin:', 'Mia' in datei or 'nirgends' in datei)
        inhalt = await lp.evaluate("(async () => { const d = await W.sicher.ohnePasswort(JSON.parse(window.__datei), 'klassen-pw-1'); return [Object.values(d.kinder).map(k => k.name), d.texte.map(t => t.doc.titel)]; })()")
        print('Entschlüsselt:', inhalt)
        # Änderung -> automatisch nach 15 s überschrieben
        await lp.evaluate("localStorage.setItem('x','1')"); await lp.click('[data-tab="daten"]'); await lp.fill('#lp-name', 'Herr Test'); await lp.press('#lp-name', 'Tab'); await lp.wait_for_timeout(500)
        print('Nach Änderung:', await lp.inner_text('#lp-sicher'))
        await lp.wait_for_timeout(16500)
        print('Automatisch:', await lp.inner_text('#lp-sicher'), '| Schreibvorgänge:', await lp.evaluate('window.__schreibvorgaenge'), '| warnt:', await lp.evaluate(schliessen))
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
