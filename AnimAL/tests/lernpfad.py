# AnimAL-Test: alle 10 Stufen des Lernpfads echt durchspielen (headless Chrome, Playwright, Mikrofon simuliert).
# Aufruf: python3 tests/lernpfad.py
import os, math, tempfile
from playwright.sync_api import sync_playwright
APP = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist', 'AnimAL.html'))
TMP = tempfile.gettempdir()
errs = []
ok = True

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_context(viewport={'width': 1366, 'height': 768}, permissions=['microphone']).new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.goto(APP); pg.wait_for_timeout(900)
    pg.evaluate("localStorage.clear();indexedDB.deleteDatabase('AnimAL')"); pg.goto(APP); pg.wait_for_timeout(1300)

    def scr(x, y): return pg.evaluate(f"AnimAL.stageToScreen({x},{y})")
    def ids(): return pg.evaluate("AnimAL.P.actors.map(a=>a.id)")
    def root_of(i):
        a = ids()[i]; j = pg.evaluate(f"AnimAL.jointsOf('{a}')"); return [q for q in j if q['root']][0], j
    def drag(x0, y0, dx, dy, steps=25, wait=35):
        pg.mouse.move(x0, y0); pg.mouse.down()
        for k in range(1, steps + 1):
            pg.mouse.move(x0 + dx * k / steps, y0 + dy * k / steps); pg.wait_for_timeout(wait)
        pg.mouse.up(); pg.wait_for_timeout(200)
    def select(i):
        r, _ = root_of(i); x, y = scr(r['x'], r['y'] - 40); pg.mouse.click(x, y); pg.wait_for_timeout(100)
    def rotate(i, part, sweep=1.4):
        a = ids()[i]; j = pg.evaluate(f"AnimAL.jointsOf('{a}')"); q = [z for z in j if z['id'] == part][0]
        off = -46 if part == 'kopf' else 30
        x, y = scr(q['x'], q['y'] + off); jx, jy = scr(q['x'], q['y']); r = math.hypot(x - jx, y - jy); a0 = math.atan2(y - jy, x - jx)
        pg.mouse.move(x, y); pg.mouse.down()
        for k in range(1, 16):
            an = a0 - sweep * k / 15; pg.mouse.move(jx + math.cos(an) * r, jy + math.sin(an) * r); pg.wait_for_timeout(40)
        pg.mouse.up(); pg.wait_for_timeout(200)
    def tut_through():
        pg.wait_for_selector('#tNext')
        while pg.locator('#tNext').count():
            pg.click('#tNext'); pg.wait_for_timeout(120)
    def finish(stage):
        global ok
        done = pg.evaluate("AnimAL.FS.done")
        good = stage in done
        print(('OK    ' if good else 'FEHLER') + ' Stufe', stage, '|', pg.inner_text('#coach').replace('\n', ' ')[:120])
        if not good:
            ok = False; pg.screenshot(path=os.path.join(TMP, 'animal_fehler_' + stage + '.png'))
        if pg.locator('#cNext').count(): pg.click('#cNext'); pg.wait_for_timeout(200)
    def mic(who_idx, secs=1.6):
        pg.click('#bMic'); pg.wait_for_selector('#micGo:not([disabled])', timeout=5000)
        pg.select_option('#micWho', ids()[who_idx]); pg.click('#micGo'); pg.wait_for_timeout(2300 + int(secs * 1000)); pg.click('#micGo'); pg.wait_for_timeout(1200)
    def play_once():
        pg.click('#bStart'); pg.click('#bPlay'); pg.wait_for_timeout(400); pg.click('#bPlay'); pg.wait_for_timeout(100)

    # Stufe 1
    tut_through()
    pg.click('[data-tab="bg"]'); pg.click('[data-bg="pausenplatz"]'); pg.click('[data-tab="fig"]')
    pg.click('[data-fig="0"]'); pg.click('[data-fig="2"]'); pg.click('#aFlip')
    pg.evaluate("const s=document.querySelector('#aSize');s.value=130;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))")
    finish('buehne')
    # Stufe 2
    tut_through(); pg.click('#bRec')
    r, _ = root_of(0); x, y = scr(r['x'], r['y'] - 40); drag(x, y, -120, 0)
    play_once()
    pg.click('#bStart'); r, _ = root_of(1); x, y = scr(r['x'], r['y'] - 40); drag(x, y, 100, -20)
    finish('aufnehmen')
    # Stufe 3
    tut_through(); pg.click('#bRec'); pg.click('#bStart')
    select(0); rotate(0, 'armR'); rotate(0, 'kopf', 0.4)
    pg.click('#bStart'); pg.click('#bRec'); select(0); rotate(0, 'armL', 1.6); pg.click('#bRec')
    play_once()
    finish('gelenke')
    pg.screenshot(path=os.path.join(TMP, 'animal_gelenke.png'))
    # Stufe 4
    tut_through(); pg.click('#bStart'); mic(0); play_once()
    finish('stimme')
    # Stufe 5
    tut_through(); pg.click('#bStart'); select(0); pg.click('[data-ex="froh"]')
    pg.evaluate("AnimAL.seek(1.2)"); select(0); pg.click('[data-ex="traurig"]')
    pg.evaluate("AnimAL.seek(0.2)"); mic(0, 1.0); pg.evaluate("AnimAL.seek(2.2)"); mic(1, 1.0)
    finish('gesicht')
    # Stufe 6
    tut_through()
    cl = pg.evaluate("(()=>{const c=AnimAL.P.sounds[0];return {t:c.t,len:c.len,row:AnimAL.P.actors.findIndex(a=>a.id===c.a),dur:AnimAL.P.dur};})()")
    box = pg.locator('#tlCv').bounding_box()
    X = lambda t: box['x'] + 150 + t / cl['dur'] * (box['width'] - 164)
    Y = box['y'] + 24 + cl['row'] * 27 + 13
    xm = (X(cl['t']) + X(cl['t'] + cl['len'])) / 2
    pg.mouse.move(xm, Y); pg.mouse.down(); pg.mouse.move(xm + 30, Y, steps=5); pg.mouse.up(); pg.wait_for_timeout(150)
    cl = pg.evaluate("(()=>{const c=AnimAL.P.sounds[0];return {t:c.t,len:c.len,row:AnimAL.P.actors.findIndex(a=>a.id===c.a),dur:AnimAL.P.dur};})()")
    xr = X(cl['t'] + cl['len']) - 3
    pg.mouse.move(xr, Y); pg.mouse.down(); pg.mouse.move(xr - 25, Y, steps=5); pg.mouse.up(); pg.wait_for_timeout(150)
    pg.fill('#durIn', '14'); pg.press('#durIn', 'Enter'); pg.evaluate("document.querySelector('#durIn').dispatchEvent(new Event('change',{bubbles:true}))")
    pg.evaluate("AnimAL.seek(1)"); select(1); pg.click('#aDelFrom')
    finish('zeitleiste')
    # Stufe 7
    tut_through(); pg.evaluate("AnimAL.seek(3)"); select(1)
    for m in ['gehen', 'winken', 'springen', 'nicken']: pg.click(f'[data-mv="{m}"]'); pg.wait_for_timeout(80)
    finish('bewegungen')
    # Stufe 8
    tut_through(); pg.evaluate("AnimAL.seek(0)"); select(0)
    for t in [0, 1, 2, 3]:
        pg.evaluate(f"AnimAL.seek({t})"); rotate(0, 'armR', 0.5); pg.click('#bPose')
    play_once()
    finish('posen')
    # Stufe 9
    tut_through(); pg.click('[data-tab="mine"]'); pg.click('#bBuild')
    pg.click('[data-k="spec"][data-v="katze"]'); pg.click('[data-k="hat"][data-v="krone"]'); pg.fill('#bName', 'Kater König')
    pg.screenshot(path=os.path.join(TMP, 'animal_baukasten.png'))
    pg.click('#bOk'); pg.wait_for_timeout(300)
    finish('baukasten')
    # Stufe 10
    tut_through(); pg.evaluate("AnimAL.seek(0)"); pg.click('#bCam')
    box = pg.locator('#view').bounding_box()
    # Ecke des Rahmens (ganze Bühne = Ecke oben links) nach innen ziehen: Zoom
    x0, y0 = scr(0, 0); xm, ym = scr(640, 360)
    pg.mouse.move(x0 + 3, y0 + 3); pg.mouse.down(); pg.mouse.move(x0 + (xm - x0) * 0.45, y0 + (ym - y0) * 0.45, steps=8); pg.mouse.up(); pg.wait_for_timeout(150)
    z = pg.evaluate("AnimAL.camState(AnimAL.S.t).z"); print('Zoom nach Ecke:', round(z, 2))
    pg.mouse.move(xm, ym); pg.mouse.down(); pg.mouse.move(xm - 60, ym + 20, steps=6); pg.mouse.up()
    pg.evaluate("AnimAL.seek(1)"); pg.click('[data-cm="ran"]'); pg.click('[data-cm="wackeln"]')
    pg.screenshot(path=os.path.join(TMP, 'animal_kamera.png'))
    pg.click('#camDone'); play_once()
    finish('kamera')
    print('Gelernt:', pg.evaluate("AnimAL.FS.done.length"), 'von 10 | Lernpfad-Zähler:', pg.inner_text('#learnCnt'))
    pg.screenshot(path=os.path.join(TMP, 'animal_ende.png'))
    print('Fehler im Browser:', errs)
    b.close()
print('ALLES OK' if ok and not errs else 'FEHLER')
