# AnimAL-Grundtest (headless Chrome, Playwright, Mikrofon simuliert). Aufruf: python3 tests/smoke.py
# Prüft: keine Emojis, Figuren, Kamera, Aufnehmen, Gelenke, Posen, fertige Bewegungen, Stimme mit Mund, Film als MP4 und WebM, Speichern und Öffnen.
import os, re, math, base64, shutil, subprocess, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
APP_PATH = os.path.abspath(os.path.join(HERE, '..', 'dist', 'AnimAL.html'))
APP = 'file://' + APP_PATH
TMP = tempfile.gettempdir()
src = open(APP_PATH, encoding='utf-8').read()
emo = re.findall('[\U0001F300-\U0001FAFF☀-➿⭐⬆↔-⇿●]', src)
print('Emojis/Pfeilzeichen:', emo)
errs, bad = [], []
def check(name, cond, info=''):
    print(('ok     ' if cond else 'FEHLER ') + name, info)
    if not cond: bad.append(name)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(viewport={'width': 1366, 'height': 768}, accept_downloads=True, permissions=['microphone'])
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.goto(APP); pg.wait_for_timeout(900)
    pg.evaluate("localStorage.clear();indexedDB.deleteDatabase('AnimAL');localStorage.setItem('animal.seen','1');localStorage.setItem('animal.lernpfad',JSON.stringify({done:[],cur:null,free:true,ver:0}))")
    pg.goto(APP); pg.wait_for_timeout(1200)
    scr = lambda x, y: pg.evaluate(f"AnimAL.stageToScreen({x},{y})")
    pg.click('[data-fig="1"]'); pg.click('[data-fig="8"]')
    ids = pg.evaluate("AnimAL.P.actors.map(a=>a.id)")
    check('2 Figuren', len(ids) == 2)
    # Aufnehmen
    pg.click('#bRec')
    j = pg.evaluate(f"AnimAL.jointsOf('{ids[0]}')"); r = [q for q in j if q['root']][0]
    x, y = scr(r['x'], r['y'] - 60); pg.mouse.move(x, y); pg.mouse.down()
    for i in range(30): pg.mouse.move(x + i * 8, y - abs(math.sin(i / 5)) * 20); pg.wait_for_timeout(40)
    pg.mouse.up(); pg.wait_for_timeout(300); pg.click('#bRec')
    n = pg.evaluate(f"(AnimAL.actorById('{ids[0]}').k.x||[]).length")
    check('Bewegung aufgenommen', n > 10, f'{n} Schlüsselbilder')
    # Gelenk drehen
    pg.evaluate(f"AnimAL.S.sel='{ids[1]}';AnimAL.seek(0)")
    j = pg.evaluate(f"AnimAL.jointsOf('{ids[1]}')"); arm = [q for q in j if q['id'] == 'oberarmR'][0]
    x, y = scr(arm['x'] + 3, arm['y'] + 24); jx, jy = scr(arm['x'], arm['y']); rr = math.hypot(x - jx, y - jy)
    pg.mouse.move(x, y); pg.mouse.down()
    for i in range(1, 12): a = math.pi / 2 - i * 0.2; pg.mouse.move(jx + math.cos(a) * rr, jy + math.sin(a) * rr); pg.wait_for_timeout(20)
    pg.mouse.up()
    rot = pg.evaluate(f"AnimAL.val(AnimAL.actorById('{ids[1]}'),'r:oberarmR',0)")
    check('Arm gedreht', abs(rot) > 1, f'{rot:.2f} rad')
    # Posen und fertige Bewegungen
    pg.click('#bPose'); pg.evaluate("AnimAL.seek(2)"); pg.click('#bPose')
    check('Posen gemerkt', pg.evaluate(f"AnimAL.actorById('{ids[1]}').k['r:oberarmR'].length") == 2)
    pg.evaluate(f"AnimAL.S.sel='{ids[0]}';AnimAL.seek(3);AnimAL.refreshAll()")
    for m in ['gehen', 'winken', 'jubeln', 'nicken', 'springen', 'umdrehen']: pg.click(f'[data-mv="{m}"]')
    check('Fertige Bewegungen', pg.evaluate(f"Object.keys(AnimAL.actorById('{ids[0]}').k).length") >= 6)
    # Kamera
    pg.evaluate("AnimAL.seek(0);AnimAL.setCam(true)"); pg.click('[data-cm="ran"]'); pg.click('#camDone')
    zz = pg.evaluate("[AnimAL.camState(0).z,AnimAL.camState(2.5).z]")
    check('Kamera zoomt heran', zz[0] == 1 and zz[1] > 2, str(zz))
    # Stimme
    pg.evaluate(f"AnimAL.S.sel='{ids[0]}';AnimAL.seek(1);AnimAL.refreshAll()")
    pg.click('#bMic'); pg.wait_for_selector('#micGo:not([disabled])', timeout=5000)
    pg.click('#micGo'); pg.wait_for_timeout(4400); pg.click('#micGo'); pg.wait_for_timeout(1500)
    snd = pg.evaluate("AnimAL.P.sounds.map(c=>[c.a,+c.len.toFixed(2)])")
    check('Stimme aufgenommen', len(snd) == 1 and snd[0][0] == ids[0], str(snd))
    # Mund mit künstlichen Silben prüfen (das Test-Mikrofon piepst nur)
    import wave, struct, random
    sr = 48000; random.seed(1); smp = []
    for kind in ['a', '-', 'o', 's', 'i', '-', 'a', 'm', 'o', '-', 's', 'a', 'i', '-']:
        n = int(sr * (0.18 if kind == '-' else 0.22))
        for k in range(n):
            e = min(1, k / 1200, (n - k) / 1200); ph = (k * 130 / sr) % 1
            v = 0 if kind == '-' else random.gauss(0, 0.3) if kind == 's' else 0.15 * math.sin(2 * math.pi * 120 * k / sr) if kind == 'm' else (2 * ph - 1) * (0.5 if kind != 'i' else 0.25) + (0.25 * math.sin(2 * math.pi * 2600 * k / sr) if kind == 'i' else 0)
            smp.append(max(-1, min(1, v * e)))
    wf = os.path.join(TMP, 'animal_silben.wav'); w = wave.open(wf, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(b''.join(struct.pack('<h', int(v * 30000)) for v in smp)); w.close()
    b64w = base64.b64encode(open(wf, 'rb').read()).decode()
    mouths = pg.evaluate(f"""async(b)=>{{await AnimAL.addAudio('silben',b,'audio/wav');const a=AnimAL.actorById('{ids[1]}');AnimAL.P.sounds.push({{id:'cs',src:'silben',a:a.id,t:6,off:0,len:AnimAL.AUDIO.silben.buf.duration}});
      const o={{}};for(let t=6;t<8.6;t+=1/12){{const m=AnimAL.mouthAt(a,t).shape;o[m]=(o[m]||0)+1;}}AnimAL.P.sounds.pop();return o;}}""", b64w)
    check('Mund bewegt sich', len(mouths) >= 4, str(mouths))
    pg.click('#bStart'); pg.click('#bPlay'); pg.wait_for_timeout(1200); t = pg.evaluate("AnimAL.S.t"); pg.click('#bPlay')
    check('Abspielen', t > 0.8, f'{t:.2f} s')
    pg.evaluate("AnimAL.seek(1.5)"); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(TMP, 'animal_smoke.png'))
    # Film speichern
    for fmt in ['mp4', 'webm']:
        b64 = pg.evaluate(f"""async()=>{{const bl=await AnimAL.exportFilm('{fmt}',()=>{{}});const u=new Uint8Array(await bl.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}}""")
        f = os.path.join(TMP, 'animal_test.' + fmt); open(f, 'wb').write(base64.b64decode(b64))
        info = ''
        if shutil.which('ffprobe'):
            info = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,width,height', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip().replace('\n', ' ')
        check('Film ' + fmt.upper(), os.path.getsize(f) > 50000 and ('1280,720' in info or not info), f'{os.path.getsize(f)//1024} KB {info}')
    # Speichern und Öffnen
    with pg.expect_download() as d: pg.click('#bSave')
    fn = os.path.join(TMP, 'animal_test.animal'); d.value.save_as(fn)
    pg.evaluate("localStorage.clear();indexedDB.deleteDatabase('AnimAL');localStorage.setItem('animal.seen','1')"); pg.goto(APP); pg.wait_for_timeout(1000)
    pg.set_input_files('#fileIn', fn); pg.wait_for_timeout(1200)
    check('Datei geöffnet', pg.evaluate("AnimAL.P.actors.length") == 2 and pg.evaluate("AnimAL.P.sounds.length") == 1 and pg.evaluate("Object.values(AnimAL.AUDIO).every(a=>a.buf&&a.env)"))
    # Hilfe-Modus
    pg.click('#helpBtn'); pg.hover('#exportBtn'); pg.wait_for_timeout(150)
    check('Hilfe-Modus', 'Film speichern' in pg.inner_text('#helpTip'))
    pg.keyboard.press('Escape')
    b.close()
check('keine Fehler im Browser', not errs, str(errs))
check('keine Emojis', not emo)
print('ALLES OK' if not bad else 'FEHLER: ' + ', '.join(bad))
