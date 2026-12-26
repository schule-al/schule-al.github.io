"""Bilder anordnen: Aufteilung, viele Fotos laden, zuschneiden, Felder zeichnen, PDF. Fotos liegen in einem Ordner (Argument 1)."""
import sys,glob,os,io
from playwright.sync_api import sync_playwright
import ohne_tour
HIER=os.path.dirname(os.path.abspath(__file__));APP=sys.argv[2] if len(sys.argv)>2 else HIER+'/../dist/AL-PDF.html';F=sorted(glob.glob(sys.argv[1]+'/Foto*.jpg'));AUS=sys.argv[3] if len(sys.argv)>3 else None
fehler=[]
def ok(n,b,x=''):
    print('OK  ' if b else 'FEHLER',n,x); b or fehler.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');g=b.new_page(viewport={'width':1366,'height':768});g.on('pageerror',lambda e:ok('JS '+str(e)[:300],False));g.on('console',lambda m:m.type in('error',) and print('  konsole',m.text[:200]))
    bild=lambda n:AUS and g.screenshot(path=f'{AUS}/{n}.png')
    g.goto('file://'+os.path.abspath(APP));g.wait_for_selector('.los button',timeout=60000);g.wait_for_timeout(300);bild('01-start')
    g.click('[data-do=bilderneu]');g.wait_for_selector('.auft');g.wait_for_timeout(200);bild('02-aufteilung');g.click('dialog .haupt');g.wait_for_selector('.feld');g.wait_for_timeout(500);bild('03-leer')
    ok('6 Felder',g.locator('.feld').count()==6)
    def lade(n,art,extra=None):
        with g.expect_file_chooser() as fc: g.click('[data-do=fotoladen]')
        fc.value.set_files(n);
        g.wait_for_selector('.fstreifen,dialog',timeout=60000)
        if extra: extra()
        g.click(f'label:has([value={art}])');g.wait_for_timeout(100);bild('04-frage-'+art);g.click('dialog .haupt');g.wait_for_timeout(1200)
    lade(F,'auto');bild('05-voll');ok('10 Fotos auf 2 Seiten',g.evaluate("D.pages.length")==2 and g.evaluate("D.pages.map(P=>P.fotos.felder.filter(f=>f.b).length).join()")=='6,4')
    # Ausschnitt wählen
    g.evaluate("geheZu(0)");g.wait_for_timeout(400);g.click('.feld >> nth=2');g.wait_for_selector('.feldrand');g.wait_for_timeout(500);bild('06-ausschnitt')
    vor=g.evaluate("JSON.stringify(fFeld().b)");m=g.locator('.feldrand').bounding_box();x,y=m['x']+m['width']/2,m['y']+m['height']/2
    g.mouse.move(x,y);g.mouse.down();g.mouse.move(x+45,y+30,steps=5);g.mouse.up();n=g.evaluate("fFeld().b");ok('Foto ziehen',n['ox']>5 and n['oy']>5,n)
    e=g.locator('.bildrand i').nth(2).bounding_box();z=n['z'];g.mouse.move(e['x']+12,e['y']+12);g.mouse.down();g.mouse.move(e['x']+100,e['y']+80,steps=5);g.mouse.up();ok('Ecke vergrössert',g.evaluate("fFeld().b.z")>z)
    g.mouse.move(x,y);g.mouse.wheel(0,-300);g.wait_for_timeout(700);bild('07-gross');g.click('[data-do=cdreh]');g.wait_for_timeout(300);ok('Drehen',g.evaluate("fFeld().b.r")==90);g.click('[data-do=cganz]');g.wait_for_timeout(300);bild('08-ganz')
    s=g.locator('[data-cz]');s.evaluate("e=>{e.value=700;e.dispatchEvent(new Event('input',{bubbles:true}))}");ok('Regler',g.evaluate("fFeld().b.z")>1.5);g.keyboard.press('Enter');g.wait_for_timeout(400);ok('Enter schliesst',not g.evaluate('schnitt'))
    for _ in range(9): g.keyboard.press('Control+z')
    g.wait_for_timeout(300);ok('Rückgängig bis leer',g.evaluate("D.pages.length")==1);
    for _ in range(9): g.keyboard.press('Control+y')
    g.wait_for_timeout(500);ok('Wiederholen',g.evaluate("D.pages.length")==2)
    # tauschen
    a=g.evaluate("D.pages[0].fotos.felder.map(f=>f.b.src)");q=g.locator('.feld').nth(0).bounding_box();w=g.locator('.feld').nth(1).bounding_box();g.mouse.move(q['x']+40,q['y']+40);g.mouse.down();g.mouse.move(w['x']+50,w['y']+50,steps=6);bild('09-tauschen');g.mouse.up();g.wait_for_timeout(300);c=g.evaluate("D.pages[0].fotos.felder.map(f=>f.b.src)");ok('Tauschen',a[0]==c[1] and a[1]==c[0])
    # PDF
    import pikepdf,subprocess
    raw=bytes(g.evaluate("bauePDF(D.pages).then(b=>Array.from(b))"));pd=pikepdf.open(io.BytesIO(raw));ok('PDF 2 Seiten',len(pd.pages)==2,f'{len(raw)/1e6:.1f} MB')
    if AUS: open(AUS+'/t.pdf','wb').write(raw);subprocess.run(['pdftoppm','-r','60','-png',AUS+'/t.pdf',AUS+'/pdf'])
    # Felder ändern
    g.evaluate("geheZu(0)");g.click('[data-do=fmod]');g.wait_for_timeout(300);g.click('.feld >> nth=0');g.wait_for_timeout(200);bild('10-felder')
    f0=g.evaluate("fFeld().w");i=g.locator('.feld.an i').nth(3).bounding_box();g.mouse.move(i['x']+9,i['y']+9);g.mouse.down();g.mouse.move(i['x']-51,i['y']+9,steps=5);g.mouse.up();ok('Feld schmaler',g.evaluate("fFeld().w")<f0-30)
    g.click('[data-do=fteilq]');ok('Teilen',g.evaluate("fSeite().fotos.felder.length")==7);g.fill('[data-cm=w]','5');g.keyboard.press('Tab');g.wait_for_timeout(200);ok('cm-Eingabe',abs(g.evaluate("fFeld().w")-141.7)<.2)
    g.click('[data-do=fvorlage]');g.fill('dialog [name=n]','Test');g.click('dialog .haupt');g.click('[data-do=fmod]:not(.k)');g.wait_for_timeout(300)
    # Selber gestalten im Querformat
    g.click('[data-do=fotoseite]');g.click('label:has([name=q][value="1"])');g.click('label:has([value=selber])');g.wait_for_timeout(200);bild('11-dialog-quer');g.click('dialog .haupt');g.wait_for_timeout(500)
    bl=g.locator('.blatt').nth(1).bounding_box();sx,sy=bl['x'],max(bl['y'],260)
    for k in range(2): g.mouse.move(sx+60+k*320,sy+60);g.mouse.down();g.mouse.move(sx+340+k*320,sy+260,steps=6);bild('12-zeichnen');g.mouse.up();g.wait_for_timeout(200)
    ok('Felder gezeichnet',g.evaluate("D.pages[1].fotos.felder.length")==2 and g.evaluate("D.pages[1].w>D.pages[1].h"))
    lade([F[2],F[3],sys.argv[1]+'/kaputt.jpg'],'einzeln',lambda:(g.wait_for_timeout(4000),bild('13-kaputt'),g.click('dialog .haupt'),g.wait_for_selector('.fstreifen')))
    ok('Einzeln',g.evaluate("reihe?.l.length")==2 and g.evaluate("schnitt"));bild('14-einzeln');g.click('[data-do=cnach]');g.wait_for_timeout(300);g.click('[data-do=cnach]');g.wait_for_timeout(400);ok('Reihe fertig',not g.evaluate("schnitt"));bild('15-quer')
    g.click('[data-do=auft]');g.wait_for_timeout(200);ok('Vorlage da',g.locator('label:has-text("Test")').count()==1);g.click('label:has([value=a9])');g.click('dialog .haupt');g.wait_for_timeout(500)
    ok('Aufteilung behält Fotos',g.evaluate("D.pages[aktuell].fotos.felder.filter(f=>f.b).length")==2,g.evaluate("D.pages.map(P=>P.fotos.felder.length).join()"))
    # Speichern und wieder öffnen
    g.click('.marke');g.wait_for_selector('.buch');g.wait_for_timeout(500);bild('16-start');g.click('.buch button');g.wait_for_timeout(1500);ok('Wieder da',g.evaluate("D.pages.flatMap(P=>P.fotos.felder).filter(f=>f.b).length")==12)
    g.click('[data-modus=seiten]');g.wait_for_timeout(1500);bild('17-seiten');g.click('#helpBtn');g.hover('.kachel');g.wait_for_timeout(200);bild('18-hilfe');g.keyboard.press('Escape');g.click('[data-modus=extras]');bild('19-extras')
    # Schrift der Kinder
    g.click('.marke');g.wait_for_selector('.los');g.click('[data-do=beispiel]');g.wait_for_selector('.ff');g.fill('.ff >> nth=0','Mia Jäger');g.fill('.ff >> nth=2','Der Fuchs geht über die Wiese.\nEr hat grossen Hunger.');g.click('[data-modus=malen]');g.click('[data-wz=zettel]');g.locator('.blatt').first.click(position={'x':560,'y':130});g.keyboard.type('Gut gemacht!');g.keyboard.press('Escape');g.wait_for_timeout(600);bild('20-malen')
    for t in ['altstetten','kontrast','nacht']:
        g.evaluate(f"opt.theme='{t}';tisch();alles()");g.wait_for_timeout(300);bild('21-'+t)
    g.click('.marke');g.wait_for_selector('.los');bild('22-nacht-start');g.evaluate("opt.theme='kontrast';tisch()");bild('23-kontrast-start');g.evaluate("opt.theme='standard';tisch()");g.click('[data-do=einstellungen]');g.wait_for_timeout(200);bild('24-einstellungen')
    b.close()
print('FEHLER:',fehler) if fehler else print('Alles in Ordnung')
sys.exit(bool(fehler))
