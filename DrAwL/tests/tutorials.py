# DrAwL-Test (headless Chrome, Playwright). Aufruf: python3 tests/tutorials.py
import os, tempfile
APP_PATH=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','dist','DrAwL.html'))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
im = Image.new('RGB', (400, 300), '#7cc8f2'); d = ImageDraw.Draw(im); d.ellipse((250, 30, 330, 110), fill='#ffd23f'); d.polygon([(0, 300), (160, 120), (300, 300)], fill='#16935f'); im.save(os.path.join(tempfile.gettempdir(),'drawl_foto.png'))

errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://'+APP_PATH); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('DrAwL')"); pg.reload(); pg.wait_for_timeout(1000)

    def scr(x, y):
        return pg.evaluate(f'(()=>{{const p=DrAwL.toDoc({x},{y});const r=document.querySelector("#stage").getBoundingClientRect();return [p.sx+r.left,p.sy+r.top];}})()')
    def stroke(pts):
        x, y = scr(*pts[0]); pg.mouse.move(x, y); pg.mouse.down()
        for a, c in pts[1:]:
            x, y = scr(a, c); pg.mouse.move(x, y, steps=8)
        pg.mouse.up()
    def tut(fid):
        pg.click('#featBtn'); pg.click(f'[data-tut="{fid}"]')
        while pg.locator('#tNext').count():
            pg.click('#tNext')
        pg.wait_for_timeout(150)
    def done(fid):
        t = pg.inner_text('#coach').split('\n')[0]
        print(f'{fid:10s} ->', t, '| an:', pg.evaluate(f'DrAwL.FS["{fid}"]'))
        if pg.locator('#cOk').count(): pg.click('#cOk')

    tut('brushes'); pg.click('[data-b="kreide"]'); stroke([(200, 200), (500, 260)]); done('brushes')
    tut('sym'); pg.click('[data-sym="v"]'); stroke([(300, 400), (500, 500), (600, 450)]); done('sym')
    tut('smooth'); pg.fill('#oSmooth', '7'); pg.dispatch_event('#oSmooth', 'input'); stroke([(200, 700), (300, 650), (400, 750), (500, 650)]); done('smooth')
    tut('shapes'); pg.click('[data-s="star"]'); stroke([(1000, 200), (1200, 400)]); done('shapes')
    tut('select'); stroke([(950, 180), (1250, 420)]); stroke([(1100, 300), (1150, 600)]); pg.click('#fDone'); done('select')
    tut('image'); pg.set_input_files('#imgIn', os.path.join(tempfile.gettempdir(),'drawl_foto.png')); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(tempfile.gettempdir(),'t_image.png')); pg.click('#fDone'); done('image')
    print('Werkzeug nach Bild:', pg.evaluate('DrAwL.S.tool'), 'Ebenen:', pg.evaluate('DrAwL.D.layers.map(l=>l.name).join(", ")'))
    tut('text'); x, y = scr(700, 120); pg.mouse.click(x, y); pg.wait_for_timeout(100); pg.keyboard.type('Hallo Klasse'); pg.click('#tDone'); done('text')
    tut('layerpro'); pg.select_option('#lyBlend', 'multiply'); done('layerpro')
    print('Zähler:', pg.inner_text('#featCnt'))
    pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(tempfile.gettempdir(),'t_end.png'))
    # Zurück zum Anfang
    pg.click('#featBtn'); pg.click('#fmReset'); pg.mouse.click(640, 400)
    print('nach Reset sichtbare Werkzeuge:', pg.evaluate('[...document.querySelectorAll(".tool:not(.hidden)")].map(b=>b.dataset.tool).join(",")'))
    pg.click('#featBtn'); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(tempfile.gettempdir(),'t_menu_reset.png'))
    # Undo bis zum Anfang
    n = pg.evaluate('DrAwL.HIST.length'); print('Verlauf:', n)
    for _ in range(n + 2): pg.keyboard.press('Control+z')
    print('Ebenen nach allem Rückgängig:', pg.evaluate('DrAwL.D.layers.length'))
    b.close()
print('FEHLER:', errs)
