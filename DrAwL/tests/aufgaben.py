# DrAwL-Test: Sperren, Codes, Lehrperson und alle 16 Aufgaben (headless Chrome, Playwright)
# Aufruf: python3 tests/aufgaben.py
import os, tempfile, math, json
from playwright.sync_api import sync_playwright
from PIL import Image
APP_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist', 'DrAwL.html'))
TMP = tempfile.gettempdir()
FOTO = os.path.join(TMP, 'drawl_foto.png')
Image.new('RGB', (300, 200), '#7cc8f2').save(FOTO)
errs, res = [], {}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

    def page(free=False, query=''):
        ctx = b.new_context(viewport={'width': 1366, 'height': 768}, accept_downloads=True)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'fonts' not in m.text else None)
        pg.goto('file://' + APP_PATH); pg.wait_for_timeout(300)
        pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('DrAwL')")
        if free: pg.evaluate("localStorage.setItem('drawl.funktionen', JSON.stringify({_free:true}))")
        pg.goto('file://' + APP_PATH + query); pg.wait_for_timeout(900)
        return pg

    # ---------- 1. Sperren, Codes, Lehrperson ----------
    pg = page()
    pg.click('#featBtn')
    print('gesperrt am Anfang:', pg.locator('.feat.locked').count(), 'Lernen-Knöpfe:', pg.locator('.learn').count())
    code = pg.evaluate("DrAwL.makeCode(0b1011,0)")
    pg.fill('#codeIn', 'XYZ-99'); pg.click('#codeOk'); print('falscher Code, noch gesperrt:', pg.locator('.feat.locked').count())
    pg.fill('#codeIn', code.lower()); pg.click('#codeOk')
    print('Code', code, '-> gesperrt:', pg.locator('.feat.locked').count(), 'Lernen:', pg.locator('.learn').count())
    pg.click('#fmTeach'); pg.fill('#pinIn', '1111'); pg.click('#pOk'); print('falscher PIN, Dialog:', pg.locator('#tDlg').count())
    pg.fill('#pinIn', '7342'); pg.click('#pOk'); print('richtiger PIN, Dialog:', pg.locator('#tDlg').count())
    pg.click('[data-ts="text:g"]'); print('Text gelernt:', pg.evaluate("DrAwL.FS.text"))
    pg.click('[data-pre="0"]'); print('Code Stufen 1-4:', pg.inner_text('.codebox b'))
    pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(TMP, 'a_lehrer.png'), full_page=True)
    pg.click('#tBig'); pg.wait_for_timeout(150); pg.screenshot(path=os.path.join(TMP, 'a_gross.png')); pg.click('#bigX')
    pg.click('#tClose2')
    pg.click('#featBtn'); pg.wait_for_timeout(150); pg.screenshot(path=os.path.join(TMP, 'a_menu.png'))
    pg.context.close()
    sofort = None
    pg0 = page(); sofort = pg0.evaluate("DrAwL.makeCode(1<<15,1)").replace('-', ''); pg0.context.close()
    pg = page(query='?code=' + sofort)
    print('Link-Code sofort -> Daumenkino:', pg.evaluate("DrAwL.FS.anim"), 'URL:', pg.url.split('/')[-1])
    pg.context.close()

    # ---------- 2. Alle Aufgaben ----------
    pg = page(free=True)
    def scr(x, y):
        return pg.evaluate(f'(()=>{{const p=DrAwL.toDoc({x},{y});const r=document.querySelector("#stage").getBoundingClientRect();return [p.sx+r.left,p.sy+r.top];}})()')
    def stroke(pts, steps=4):
        x, y = scr(*pts[0]); pg.mouse.move(x, y); pg.mouse.down()
        for a, c in pts[1:]:
            x, y = scr(a, c); pg.mouse.move(x, y, steps=steps)
        pg.mouse.up(); pg.wait_for_timeout(30)
    def line(a, c, steps=10): stroke([a, c], steps)
    def color(h): pg.evaluate(f"document.querySelector('#colorIn').value='{h}';document.querySelector('#colorIn').dispatchEvent(new Event('change'))")
    def rng(sel, v): pg.evaluate(f"(()=>{{const e=document.querySelector('{sel}');e.value={v};e.dispatchEvent(new Event('input',{{bubbles:true}}));e.dispatchEvent(new Event('change',{{bubbles:true}}));}})()")
    def tut(fid):
        pg.click('#featBtn'); pg.click(f'[data-tut="{fid}"]')
        while pg.locator('#tNext').count(): pg.click('#tNext')
        pg.wait_for_timeout(100)
        if pg.locator('#cMin').count(): pg.click('#cMin')
    def check(fid):
        ok = pg.evaluate(f"!!(DrAwL.FS['{fid}']&&DrAwL.FS['{fid}'].learned)")
        st = pg.evaluate(f"JSON.stringify(DrAwL.FS['{fid}']&&DrAwL.FS['{fid}'].q&&DrAwL.FS['{fid}'].q.c)")
        res[fid] = ok; print(f'{fid:10s} gelernt={ok}  Schritte={st}')
        if pg.locator('#cOk').count(): pg.click('#cOk')
    def dl(sel):
        with pg.expect_download(timeout=20000) as d: pg.click(sel)
        return d.value
    def wave(y, x0=200, x1=1400, k=0):
        return [(x0 + (x1 - x0) * t / 30, y + 25 * math.sin(t / 3 + k)) for t in range(31)]

    tut('brushes')
    pg.click('[data-b="kreide"]')
    for i in range(5): line((200 + i * 40, 900), (210 + i * 40, 780))
    pg.click('[data-b="wasser"]')
    for i in range(3): stroke(wave(150 + i * 50))
    pg.click('[data-b="spray"]'); stroke(wave(400, 300, 700), 3)
    pg.click('[data-b="sterne"]'); stroke(wave(850, 600, 1000)); stroke(wave(870, 1000, 1400))
    check('brushes')

    tut('sym'); pg.click('[data-b="rund"]'); pg.click('[data-sym="v"]')
    for i in range(6): stroke([(600, 300 + i * 40), (700, 260 + i * 40), (760, 330 + i * 40)])
    pg.click('#lyAdd'); pg.click('[data-sym="k6"]')
    for i, c in enumerate(['#e2373f', '#2f6fdf', '#16935f', '#7c4ddb'] * 2):
        color(c); stroke([(800, 350 + i * 10), (860, 300 + i * 8), (900, 380)])
    pg.click('[data-sym="aus"]'); check('sym')

    tut('smooth'); rng('#oSmooth', 6)
    for i in range(4): stroke(wave(200 + i * 30, 200, 600, i))
    spiral = [(500 + math.cos(t / 6) * t * 2.5, 600 + math.sin(t / 6) * t * 2.5) for t in range(110)]
    rng('#oSmooth', 9); stroke(spiral, 2)
    rng('#oSmooth', 0); stroke([(x + 500, y) for x, y in spiral], 2)
    check('smooth')

    tut('shapes'); pg.click('[data-s="star"]')
    pg.keyboard.press('r'); pg.click('[data-fm="fill"]'); line((300, 500), (600, 800))
    pg.keyboard.press('f'); pg.click('[data-s="triangle"]'); pg.click('[data-fm="stroke"]'); line((300, 350), (600, 500))
    pg.click('[data-s="star"]')
    for x, sz in [(800, 50), (950, 110), (1150, 230)]: line((x, 100), (x + sz, 100 + sz))
    pg.click('[data-s="heart"]'); line((900, 600), (1050, 750))
    pg.click('[data-s="arrow"]'); line((1300, 900), (1080, 700))
    check('shapes')

    tut('select')
    line((1000, 150), (1150, 300))   # Rahmen um einen Stern
    x0, y0 = 1000, 150
    line((1075, 225), (1075, 400))   # verschieben
    f = pg.evaluate("({x:DrAwL.F.x,y:DrAwL.F.y,w:DrAwL.F.w,h:DrAwL.F.h})")
    line((f['x'] + f['w'], f['y'] + f['h']), (f['x'] + f['w'] * 2.1, f['y'] + f['h'] * 2.1))  # Ecke ziehen
    pg.click('#fFlip')
    for k in range(3):
        pg.click('#fStamp'); f = pg.evaluate("({x:DrAwL.F.x,y:DrAwL.F.y,w:DrAwL.F.w,h:DrAwL.F.h})")
        line((f['x'] + f['w'] / 2, f['y'] + f['h'] / 2), (f['x'] + f['w'] / 2 - 120, f['y'] + f['h'] / 2))
    pg.click('#fDone'); check('select')

    tut('image'); pg.set_input_files('#imgIn', FOTO); pg.wait_for_timeout(300); pg.click('#fDone')
    pg.click('#lyAdd'); pg.keyboard.press('b')
    for i in range(10): line((500 + i * 30, 300), (520 + i * 30, 600))
    pg.click('.ly:has-text("drawl_foto") .eye'); check('image')

    tut('text'); pg.click('[data-f="Bangers"]'); rng('#oTSize', 120); color('#e2373f')
    def write(x, y, t):
        X, Y = scr(x, y); pg.mouse.click(X, Y); pg.wait_for_timeout(80); pg.keyboard.type(t); pg.click('#tDone')
    write(100, 50, 'KLASSENFEST')
    rng('#oTSize', 50); pg.click('[data-f="Patrick Hand"]'); write(100, 250, 'am Freitag')
    pg.click('[data-f="Georgia"]'); write(100, 350, 'in der Turnhalle')
    pg.check('#oBold'); color('#2f6fdf'); write(100, 450, 'Alle')
    check('text')

    tut('layerpro')
    pg.click('#lyAdd'); color('#ffd23f'); pg.keyboard.press('o'); line((300, 300), (700, 700))
    pg.keyboard.press('g'); X, Y = scr(500, 500); pg.mouse.click(X, Y)
    pg.click('#lyAdd'); color('#2f6fdf'); pg.keyboard.press('o'); line((550, 400), (800, 650))
    pg.select_option('#lyBlend', 'multiply'); rng('#lyOp', 50)
    check('layerpro')

    tut('gradient'); pg.click('#lyAdd'); color('#1f2f8a')
    pg.click('[data-gt="linear"]'); line((800, 0), (800, 700))
    pg.click('[data-gt="kreis"]'); color('#ffd23f'); line((800, 600), (950, 600))
    pg.check('#oGT'); color('#ffffff'); line((800, 900), (800, 700))
    check('gradient')

    tut('guides'); pg.keyboard.press('b')
    r = pg.evaluate("DrAwL.S.rul"); ay = r['a']['y']; ax = r['a']['x']
    stroke([(ax + 40, ay - 6), (ax + 140, ay - 6), (ax + 240, ay - 6)], 6)            # 5 cm
    stroke([(ax + 300, ay - 6), (ax + 460, ay - 6), (ax + 620, ay - 6)], 6)           # 8 cm
    bx, by = r['b']['x'], r['b']['y']; x, y = scr(bx, by); pg.mouse.move(x, y); pg.mouse.down(); x, y = scr(bx - 150, by - 500); pg.mouse.move(x, y, steps=8); pg.mouse.up()
    r = pg.evaluate("DrAwL.S.rul"); a, bb = r['a'], r['b']; L = math.hypot(bb['x'] - a['x'], bb['y'] - a['y']); dx, dy = (bb['x'] - a['x']) / L, (bb['y'] - a['y']) / L
    p0 = (a['x'] + dx * 60 + dy * 8, a['y'] + dy * 60 - dx * 8)
    stroke([p0, (p0[0] + dx * 60, p0[1] + dy * 60), (p0[0] + dx * 120, p0[1] + dy * 120)], 6)  # 3 cm schräg
    pg.check('#gGrid'); pg.check('#gSnap'); pg.uncheck('#gRuler'); pg.keyboard.press('r'); line((103, 98), (296, 305))
    pg.uncheck('#gGrid'); pg.uncheck('#gSnap'); check('guides')
    pg.screenshot(path=os.path.join(TMP, 'a_guides.png'))

    tut('filters'); pg.click('#lyAdd'); pg.keyboard.press('b'); rng('#oSize', 30)
    for i, c in enumerate(['#e2373f', '#ffd23f', '#16935f', '#2f6fdf', '#7c4ddb']): color(c); stroke(wave(200 + i * 60, 300, 1300, i))
    pg.click('#lyFilter'); pg.click('[data-pre="0"]'); pg.click('#fOk'); pg.keyboard.press('Control+z')
    pg.click('#lyFilter'); rng('#fDlg [data-k="h"]', 120); pg.click('#fOk')
    pg.click('#lyFilter'); rng('#fDlg [data-k="bl"]', 6); pg.click('#fOk')
    check('filters')

    tut('mixer'); pg.keyboard.press('b')
    for fx, hx in [(.8, .05), (.6, .3), (.9, .8)]:
        bbx = pg.locator('#hueBar').bounding_box(); pg.mouse.click(bbx['x'] + bbx['width'] * hx, bbx['y'] + 8)
        bs = pg.locator('#svBox').bounding_box(); pg.mouse.click(bs['x'] + bs['width'] * fx, bs['y'] + bs['height'] * .25)
        pg.click('#mpAdd')
    for i in range(3): pg.click(f'[data-mp="{i}"]'); stroke(wave(300 + i * 80, 200, 700))
    color('#102a6b'); stroke(wave(700, 200, 700)); color('#cfe0ff'); stroke(wave(780, 200, 700))
    check('mixer')

    tut('persp'); pg.keyboard.press('l')
    v = pg.evaluate("DrAwL.S.vp1")
    for sx in (300, 1300): line((sx, 950), (sx + (v['x'] - sx) * .5, 950 + (v['y'] - 950) * .5))
    for sx in (450, 600, 1000, 1150): line((sx, 900), (sx + 3, 700))
    pg.click('[data-p="2"]'); v1, v2 = pg.evaluate("DrAwL.S.vp1"), pg.evaluate("DrAwL.S.vp2")
    for vv in (v1, v2, v1, v2): line((800, 800), (800 + (vv['x'] - 800) * .3, 800 + (vv['y'] - 800) * .3))
    pg.click('[data-p="aus"]'); check('persp')

    tut('pixel'); pg.click('#bNew'); pg.click('[data-fm="px32"]'); pg.click('#nOk'); pg.wait_for_timeout(200); pg.keyboard.press('p')
    for i, c in enumerate(['#e2373f', '#231c33', '#ffd23f']): color(c); line((8 + i * 5, 8), (8 + i * 5, 24))
    pg.keyboard.press('g'); color('#7cc8f2'); X, Y = scr(2, 2); pg.mouse.click(X, Y)
    dl('#bExport'); check('pixel')

    tut('timelapse'); pg.keyboard.press('p')
    for i in range(16): color(['#e2373f', '#2f6fdf'][i % 2]); line((2 + i, 26), (2 + i, 30)); pg.wait_for_timeout(380)
    pg.wait_for_timeout(500); pg.click('#bTime'); pg.wait_for_timeout(200); pg.select_option('#tlSpd', '30'); pg.click('#tlPlay'); pg.wait_for_timeout(2500)
    d = dl('#tlRec'); print('  Zeitraffer-Film:', d.suggested_filename)
    pg.click('#tlClose'); check('timelapse')

    tut('anim'); pg.click('.ly:has-text("Hintergrund")'); pg.keyboard.press('p'); color('#16935f'); line((0, 29), (31, 29))
    pg.click('.ly:has-text("Ebene 1")'); color('#e2373f')
    for i, y in enumerate([4, 10, 18, 26, 18, 10]):
        if i: pg.click('#anNew')
        line((6 + i * 4, y), (8 + i * 4, y + 2))
    pg.click('#anPlay'); pg.wait_for_timeout(800); pg.click('#anPlay')
    dl('#anGif'); check('anim')

    print('Funktionen:', pg.inner_text('#featCnt'))
    pg.screenshot(path=os.path.join(TMP, 'a_ende.png'))
    b.close()
print('GELERNT:', sum(res.values()), 'von', len(res), [k for k, v in res.items() if not v])
print('FEHLER:', errs)
