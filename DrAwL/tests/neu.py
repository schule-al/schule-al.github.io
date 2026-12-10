# DrAwL-Test Stufen 9-16 (headless Chrome, Playwright). Aufruf: python3 tests/neu.py
import os, tempfile
from playwright.sync_api import sync_playwright
from PIL import Image
APP_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist', 'DrAwL.html'))
TMP = tempfile.gettempdir()
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1366, 'height': 768}, accept_downloads=True)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.goto('file://' + APP_PATH); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('DrAwL')"); pg.reload(); pg.wait_for_timeout(1000)
    def scr(x, y):
        return pg.evaluate(f'(()=>{{const p=DrAwL.toDoc({x},{y});const r=document.querySelector("#stage").getBoundingClientRect();return [p.sx+r.left,p.sy+r.top];}})()')
    def stroke(pts, steps=8):
        x, y = scr(*pts[0]); pg.mouse.move(x, y); pg.mouse.down()
        for a, c in pts[1:]:
            x, y = scr(a, c); pg.mouse.move(x, y, steps=steps)
        pg.mouse.up()
    def tut(fid):
        pg.click('#featBtn'); pg.click(f'[data-tut="{fid}"]')
        while pg.locator('#tNext').count(): pg.click('#tNext')
        pg.wait_for_timeout(150)
    def done(fid):
        t = pg.inner_text('#coach').split('\n')[0] if pg.locator('#coach:not(.hidden)').count() else '-'
        print(f'{fid:10s} -> {t}')
        if pg.locator('#cOk').count(): pg.click('#cOk')
    def dl(sel):
        with pg.expect_download() as d: pg.click(sel)
        f = os.path.join(TMP, d.value.suggested_filename); d.value.save_as(f); return f

    print('Funktionen:', pg.inner_text('#featCnt'))
    stroke([(200, 200), (500, 300)])
    tut('gradient'); pg.click('[data-gt="kreis"]'); stroke([(800, 500), (1100, 500)]); done('gradient')
    tut('guides'); print(' Lineal an:', pg.evaluate('DrAwL.S.rulerOn'))
    r = pg.evaluate('DrAwL.S.rul'); ax, ay = r['a']['x'], r['a']['y']; bx, by = r['b']['x'], r['b']['y']
    stroke([(ax + 60, ay - 8), (ax + 200, ay - 30), (ax + 400, ay + 10)]); done('guides')
    pg.check('#gGrid'); pg.check('#gSnap')
    tut('filters'); pg.click('#lyFilter'); pg.click('[data-pre="0"]'); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(TMP, 'n_filter.png')); pg.click('#fOk'); done('filters')
    tut('mixer'); bb = pg.locator('#svBox').bounding_box(); pg.mouse.click(bb['x'] + bb['width'] * .7, bb['y'] + bb['height'] * .3)
    bh = pg.locator('#hueBar').bounding_box(); pg.mouse.click(bh['x'] + bh['width'] * .55, bh['y'] + 8); print(' Farbe:', pg.evaluate('DrAwL.S.color')); pg.click('#mpAdd'); done('mixer')
    tut('persp'); print(' Perspektive:', pg.evaluate('DrAwL.S.persp')); pg.uncheck('#gSnap'); pg.uncheck('#gGrid')
    stroke([(300, 600), (550, 500)]); done('persp')
    pg.keyboard.press('b'); stroke([(1300, 900), (1250, 800), (1200, 700)])
    pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(TMP, 'n_guides.png'))
    tut('pixel'); pg.click('#bNew'); pg.click('[data-fm="px32"]'); pg.click('#nOk'); pg.wait_for_timeout(300); pg.keyboard.press('p')
    stroke([(5, 5), (25, 5), (25, 25)]); done('pixel')
    pg.click('[data-p="aus"]')
    f = dl('#bExport'); print(' Pixel-PNG:', Image.open(f).size)
    pg.wait_for_timeout(400); pg.screenshot(path=os.path.join(TMP, 'n_pixel.png'))
    tut('timelapse')
    for k in range(4): stroke([(3, 28 - k * 3), (28, 28 - k * 3)]); pg.wait_for_timeout(450)
    pg.wait_for_timeout(500); print(' Zeitraffer-Bilder:', pg.evaluate('DrAwL.TL.frames.length'))
    pg.click('#bTime'); pg.wait_for_timeout(200); pg.click('#tlPlay'); pg.wait_for_timeout(600); pg.screenshot(path=os.path.join(TMP, 'n_time.png')); pg.click('#tlClose'); done('timelapse')
    tut('anim'); print(' Daumenkino an:', pg.evaluate('DrAwL.S.anim'), 'Ebenen:', pg.evaluate('DrAwL.D.layers.length'))
    pg.keyboard.press('b'); stroke([(4, 16), (10, 16)]); pg.click('#anCopy'); stroke([(12, 20), (18, 20)]); pg.click('#anCopy'); stroke([(20, 24), (28, 24)])
    print(' Info:', pg.inner_text('#anInfo')); pg.click('#anPlay'); pg.wait_for_timeout(700); pg.click('#anPlay'); done('anim')
    f = dl('#anGif'); g = Image.open(f); print(' GIF:', g.size, 'Bilder:', g.n_frames)
    pg.screenshot(path=os.path.join(TMP, 'n_anim.png'))
    print('Zähler:', pg.inner_text('#featCnt'))
    # Hilfe-Texte vorhanden?
    miss = pg.evaluate("[...document.querySelectorAll('button:not(.hidden), input')].filter(b=>b.offsetParent&&!b.closest('[data-h]')&&!b.id.startsWith('help')).map(b=>b.id||b.className).slice(0,20)")
    print('ohne Hilfetext:', miss)
    b.close()
print('FEHLER:', errs)
