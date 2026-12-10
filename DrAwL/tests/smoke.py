# DrAwL-Test (headless Chrome, Playwright). Aufruf: python3 tests/smoke.py
import os, tempfile
APP_PATH=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','dist','DrAwL.html'))
import re, sys, json
from playwright.sync_api import sync_playwright

APP = 'file://'+APP_PATH
src = open(APP_PATH, encoding='utf-8').read()
emo = re.findall('[\U0001F300-\U0001FAFF☀-➿⭐⬆↔-⇿]', src)
print('Emojis/Pfeilzeichen:', emo)

errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1366, 'height': 768})
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.goto(APP); pg.evaluate("localStorage.clear();indexedDB.deleteDatabase('DrAwL');localStorage.setItem('drawl.funktionen',JSON.stringify({_free:true}))"); pg.goto(APP)
    pg.wait_for_timeout(1200)

    def doc2scr(x, y):
        r = pg.evaluate(f'(()=>{{const p=DrAwL.toDoc({x},{y});const r=document.querySelector("#stage").getBoundingClientRect();return [p.sx+r.left,p.sy+r.top];}})()')
        return r

    def stroke(pts, steps=6):
        x, y = doc2scr(*pts[0]); pg.mouse.move(x, y); pg.mouse.down()
        for (a, c) in pts[1:]:
            x, y = doc2scr(a, c); pg.mouse.move(x, y, steps=steps)
        pg.mouse.up()

    pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s0_start.png'))
    # Grundwerkzeuge
    stroke([(300, 300), (600, 450), (900, 300), (1200, 500)])
    pg.keyboard.press('r'); stroke([(200, 600), (500, 850)])
    pg.keyboard.press('o'); stroke([(700, 600), (1000, 850)])
    pg.keyboard.press('l'); stroke([(1100, 600), (1450, 900)])
    pg.click('#pal .sw:nth-child(7)')
    pg.keyboard.press('g'); x, y = doc2scr(350, 720); pg.mouse.click(x, y)
    x, y = doc2scr(850, 720); pg.click('#pal .sw:nth-child(13)'); pg.mouse.click(x, y)
    pg.keyboard.press('e'); stroke([(250, 650), (450, 800)])
    hist = pg.evaluate('DrAwL.HIST.length')
    print('Verlauf-Einträge:', hist)
    pg.click('#bUndo'); pg.click('#bRedo')
    pg.click('#lyAdd'); print('Ebenen:', pg.evaluate('DrAwL.D.layers.length'))
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s1_basis.png'))

    # Funktionen-Menü
    pg.click('#featBtn'); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s2_menu.png'))
    pg.click('[data-tut="sym"]'); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s3_tut1.png'))
    pg.click('#tNext'); pg.click('#tNext'); pg.wait_for_timeout(150); pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s3_tut3.png'))
    pg.click('#tNext'); pg.wait_for_timeout(300)
    pg.click('[data-sym="m6"]'); pg.keyboard.press('b')
    stroke([(800, 200), (900, 300), (850, 400)])
    pg.wait_for_timeout(300)
    print('Coach:', pg.inner_text('#coach'))
    pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s4_sym.png'))

    # alle einschalten
    pg.evaluate("DrAwL.FEATS.forEach(f=>{DrAwL.FS[f.id]={unlocked:true,learned:true,on:true}});DrAwL.FS._active=null;DrAwL.setFeat('brushes',true)")
    print('Funktionen:', pg.inner_text('#featCnt'))
    pg.click('[data-sym="aus"]')
    for i, br in enumerate(['bleistift', 'filzstift', 'kalligrafie', 'kreide', 'spray', 'sterne', 'wasser']):
        pg.click(f'[data-b="{br}"]')
        y0 = 120 + i * 60
        stroke([(1150, y0), (1300, y0 + 30), (1450, y0)])
    pg.keyboard.press('f'); pg.click('[data-s="star"]'); pg.click('[data-fm="both"]'); stroke([(1150, 650), (1350, 850)])
    pg.click('[data-s="heart"]'); stroke([(1380, 650), (1550, 850)])
    pg.click('[data-s="arrow"]'); stroke([(150, 120), (450, 200)])
    # Text
    pg.keyboard.press('t'); x, y = doc2scr(150, 30); pg.mouse.click(x, y); pg.keyboard.type('DrAwL Test'); pg.click('#tDone')
    # Auswahl
    pg.keyboard.press('v'); stroke([(650, 550), (1050, 900)]); stroke([(850, 720), (900, 640)]);
    pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s5_select.png'))
    pg.click('#fDone')
    # Ebenen-Profi
    pg.select_option('#lyBlend', 'multiply')
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s6_alles.png'))
    print('Verlauf:', pg.evaluate('DrAwL.HIST.length'))
    for _ in range(5): pg.click('#bUndo')
    # Hilfe-Modus
    pg.click('#helpBtn'); x, y = pg.locator('.tool[data-tool="fill"]').bounding_box()['x'] + 20, pg.locator('.tool[data-tool="fill"]').bounding_box()['y'] + 20
    pg.mouse.move(x, y); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s7_hilfe.png'))
    print('Hilfe-Tipp:', pg.inner_text('#helpTip'))
    pg.click('.tool[data-tool="fill"]'); print('Werkzeug nach Klick im Hilfe-Modus:', pg.evaluate('DrAwL.S.tool'))
    pg.keyboard.press('Escape')
    # Speichern / Laden-Rundlauf
    with pg.expect_download() as dl:
        pg.click('#bSave')
    path = dl.value.path(); print('Datei:', dl.value.suggested_filename)
    pg.wait_for_timeout(2000)
    print('Status:', pg.inner_text('#saveState'))
    pg.reload(); pg.wait_for_timeout(1500)
    print('nach Neuladen Ebenen:', pg.evaluate('DrAwL.D.layers.length'))
    pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s8_reload.png'))
    # klein
    pg.set_viewport_size({'width': 1280, 'height': 720}); pg.wait_for_timeout(400); pg.screenshot(path=os.path.join(tempfile.gettempdir(),'s9_1280.png'))
    b.close()
print('FEHLER:', errs)
