"""Test 23: Sammelkarten in zwei Formaten (illustriert mit Sammelwesen und AL-Writer Sammelkarten): Album-Umschalter, Ziel-Kaertchen, Druckbogen, Lehrer-Dialog."""
import asyncio, os
from playwright.async_api import async_playwright
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
LP = 'file://' + WURZEL + '/dist/AL-Writer-Lehrperson.html'
B = WURZEL + '/tests/'
ZEIGE = """() => { var K = W.katalog, S = [null, {status:'unterwegs',sterne:0}, {status:'erreicht',sterne:1}, {status:'erreicht',sterne:3}, {status:'erreicht',sterne:5}, {status:'erreicht',sterne:4,zurueck:true}];
  var d = document.createElement('div'); d.id = 'testkarten'; d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#efe7d8;display:flex;flex-wrap:wrap;gap:12px;padding:16px;align-content:flex-start';
  d.innerHTML = ['A3','C16','D2','B8','A21','C7'].map(function (id, i) { return K.karteGross(id, S[i]); }).join('') + K.karteLeer('C', 'Noch 4 Karten');
  document.body.appendChild(d); return K.kartenStil(); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        fehler = []
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
        await ctx.add_init_script("if(!localStorage.getItem('alwriter.profil.name'))localStorage.setItem('alwriter.profil.name', JSON.stringify('Mia'))")
        kind = await ctx.new_page(); kind.on('pageerror', lambda e: fehler.append('kind: ' + str(e)))
        await kind.goto(KIND); await kind.wait_for_timeout(500)
        print('WESEN:', await kind.evaluate("[Object.keys(W.katalog.wesen).length, Object.keys(W.katalog.wesenBild).length, W.katalog.liste.length]"))
        print('STIL Standard:', await kind.evaluate(ZEIGE))
        print('BILDER illustriert:', await kind.evaluate("[document.querySelectorAll('#testkarten img.ws-img').length, document.querySelectorAll('#testkarten .ws-schatten').length, [...document.querySelectorAll('#testkarten .ws-name')].map(e=>e.textContent).join(',')]"))
        await kind.screenshot(path=B + 's1-illustriert.png')
        await kind.evaluate("document.getElementById('testkarten').remove()")
        # Album mit Umschalter
        await kind.evaluate("W.kind.album()"); await kind.wait_for_selector('.album-stil')
        print('ALBUM Knoepfe:', await kind.evaluate("[...document.querySelectorAll('.album-stil button')].map(b => b.textContent + (b.getAttribute('aria-pressed')==='true'?'*':''))"))
        await kind.click('.album-stil [data-stil="abzeichen"]'); await kind.wait_for_timeout(300)
        print('NACH Umschalten:', await kind.evaluate("[W.katalog.kartenStil(), document.querySelectorAll('.schleier').length, document.querySelector('.album-stil [aria-pressed=true]').textContent]"))
        await kind.keyboard.press('Escape')
        print('STIL Abzeichen:', await kind.evaluate(ZEIGE))
        print('BILDER abzeichen:', await kind.evaluate("[document.querySelectorAll('#testkarten img.ws-img').length, document.querySelectorAll('#testkarten svg.abz-svg').length]"))
        await kind.screenshot(path=B + 's2-abzeichen.png')
        print('LS vor Neuladen:', await kind.evaluate("localStorage.getItem('alwriter-kartenstil')"))
        await kind.reload(); await kind.wait_for_timeout(400)
        print('STIL nach Neuladen:', await kind.evaluate("W.katalog.kartenStil()"))
        dr = await kind.evaluate("""() => { var K = W.katalog, o = {ids:['A3','C16'], sterne:{A3:1,C16:5}, name:'Mia', pass:true};
          var a = K.druckbogenHtml(Object.assign({stil:'illustriert'}, o)), z = K.druckbogenHtml(Object.assign({stil:'abzeichen'}, o));
          return [a.split('ws-img').length - 1, a.indexOf('Sammelkarten illustriert') > 0, a.indexOf('Nomino') > 0, a.indexOf('Funkenlurch') > 0, z.split('ws-img').length - 1, z.indexOf('dk-alt') > 0, z.indexOf('AL-Writer Sammelkarten') > 0]; }""")
        en = await kind.evaluate("""() => { var K = W.katalog;
          var a = K.druckbogenHtml({stil:'illustriert', entwicklungen:true, ids:['A3','C16'], pass:false, rueckseiten:false});
          var k = K.druckbogenHtml({stil:'illustriert', entwicklungen:true, ids:['A3','C16'], sterne:{A3:3,C16:1}, name:'Mia', pass:false, rueckseiten:false});
          return [a.split('class="dk dk-').length - 1, ['Nomino','Nominar','Nomigon','Funkenlurch'].every(function (n) { return a.indexOf(n) > 0; }), k.split('class="dk dk-').length - 1, k.indexOf('Nomigon') < 0]; }""")
        print('ENTWICKLUNGEN [Karten alle, alle Namen | Karten Kind (A3 Silber, C16 Bronze), ohne Gold-Stufe]:', en)
        print('DRUCK [ill. Bilder, Titel, Stufe1-Name, Stufe3-Name | abz. Bilder, alt, Titel]:', dr)
        # Lehrer-App: Format im Druckdialog
        lctx = await b.new_context(viewport={'width': 1366, 'height': 900})
        lp = await lctx.new_page(); lp.on('pageerror', lambda e: fehler.append('lp: ' + str(e)))
        await lp.goto(LP); await lp.wait_for_timeout(300)
        await lp.evaluate("window.open = function () { window.__offen = (window.__offen || 0) + 1; return {}; }")
        await lp.click('[data-tab="kompetenzen"]'); await lp.wait_for_timeout(300)
        await lp.click('#ue-karten'); await lp.wait_for_selector('input[name="ks"]')
        print('LP Formate:', await lp.evaluate("[...document.querySelectorAll('input[name=ks]')].map(i => i.parentNode.textContent.trim() + (i.checked?'*':''))"))
        await lp.screenshot(path=B + 's3-lp-dialog.png')
        print('LP Entwicklungen:', await lp.evaluate("document.getElementById('ke').checked"))
        await lp.check('input[name="ks"][value="abzeichen"]')
        await lp.click('.dialog-knoepfe .knopf:has-text("Druckansicht")'); await lp.wait_for_timeout(300)
        print('LP gewaehlt:', await lp.evaluate("[W.katalog.kartenStil(), window.__offen]"))
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
