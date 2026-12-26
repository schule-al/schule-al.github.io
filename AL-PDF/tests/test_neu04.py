"""Bedienung ab Alpha 0.4. Argument: Ordner für Bilder"""
import sys,os
from playwright.sync_api import sync_playwright
import ohne_tour
APP='file://'+os.path.dirname(os.path.abspath(__file__))+'/../dist/AL-PDF.html';O=sys.argv[1];os.makedirs(O,exist_ok=True);fehler=[]
def ok(n,b,x=''): print('OK  ' if b else 'FEHLER',n,x);b or fehler.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');c=b.new_context(viewport={'width':1366,'height':768},accept_downloads=True);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:ok('JS '+str(e)[:300],False))
    bild=lambda n:(g.wait_for_timeout(350),g.screenshot(path=f'{O}/{n}.png'));modus=lambda m:(g.click(f'[data-modus={m}]'),g.wait_for_timeout(250));da=lambda s:g.locator(s).count()>0;offen=lambda s:g.locator(s).is_visible()
    g.goto(APP);g.wait_for_selector('.los button');ok('Aufgaben auf der Startseite',g.locator('.aufg button').count()==4)
    g.click('[data-do=beispiel]');g.wait_for_selector('.ff');g.wait_for_timeout(1300);ok('gespeichert, noch keine Datei','Gespeichert' in g.inner_text('#stand') and 'noch keine Datei' in g.inner_text('#stand'));bild('1lesen')
    # Blatt bleibt stehen
    oben=lambda i=0:round(g.locator('.blatt').nth(i).bounding_box()['y'],1)
    for s in(0,333,900):
        modus('lesen');g.evaluate(f"stage.scrollTop={s}");g.wait_for_timeout(150);a=oben();l=[]
        for m in('malen','bilder','lesen','seiten','malen','extras','lesen'):
            modus(m)
            if m not in('seiten','extras'):l.append(oben())
        ok(f'Blatt bleibt stehen bei {s}',all(abs(x-a)<1.1 for x in l),[a]+l)
    g.evaluate("stage.scrollTop=0");modus('extras');bild('2extras');ok('Extras in 4 Gruppen',g.locator('.exg').count()==4 and g.locator('.extra').count()==17,g.locator('.extra').count())
    g.click('.extra[data-do=korrigieren]');ok('Extra Korrigieren',g.evaluate("modus+wz")=='malenkorr')
    # Werkzeuge
    ok('Werkzeuge: 10 und Mehr',g.locator('#strip .wz').count()==11,g.locator('#strip .wz').count());g.click('[data-do=mehr]');ok('Mehr-Menü',g.locator('#menue button').count()==5);bild('3mehr');g.keyboard.press('ArrowDown');g.keyboard.press('Escape');ok('Esc schliesst',not da('#menue'))
    g.click('[data-do=mehr]');g.click('[data-do=mehr]');ok('zweiter Klick schliesst',not da('#menue'));g.click('[data-do=mehr]');g.click('#menue [data-wz=messen]');g.wait_for_timeout(100);ok('Messen gewählt und sichtbar',g.evaluate("wz")=='messen' and offen('#strip [data-wz=messen]') and not da('#menue'))
    # Objekt-Leiste
    g.evaluate("aendern(()=>D.pages[0].marks.push({id:'st',t:'stamp',k:'stern',x:300,y:300,s:56,c:'#e8384f'},{id:'tx',t:'text',x:400,y:90,w:150,s:24,font:'Basis',c:'#2b7de0',str:'Hallo Welt',lines:['Hallo Welt']}))")
    q=lambda x,y:(lambda r,z:(r['x']+x*z,r['y']+y*z))(g.locator('.blatt').first.bounding_box(),g.evaluate('zoom'))
    g.click('[data-wz=waehlen]');g.mouse.click(*q(328,328));g.wait_for_timeout(300);ok('Leiste am Objekt',offen('#omenu') and g.locator('#omenu button').count()==5);bild('4objekt')
    r=g.locator('#omenu').bounding_box();w=g.locator('#wahl').bounding_box();ok('Leiste verdeckt das Objekt nicht',r['y']+r['height']<=w['y'] or r['y']>=w['y']+w['height'])
    s0=g.evaluate("D.pages[0].marks[0].s");g.click('#omenu [data-do=mgross]');ok('grösser',abs(g.evaluate("D.pages[0].marks[0].s")/s0-1.2)<.01);m=g.evaluate("(()=>{const b=kasten(D.pages[0].marks[0]);return[b[0]+b[2]/2,b[1]+b[3]/2]})()");ok('Mitte bleibt',abs(m[0]-328)<.5 and abs(m[1]-328)<.5,m)
    g.click('#omenu [data-do=mfarben]');g.click('#omenu [data-farbe="#2fa84f"]');ok('Farbe',g.evaluate("D.pages[0].marks[0].c")=='#2fa84f');bild('5farben');g.click('#omenu [data-do=mkopie]');ok('verdoppelt',g.evaluate("D.pages[0].marks.length")==3)
    g.click('#omenu [data-do=mweg]');ok('gelöscht, Hinweis mit Rückgängig',g.evaluate("D.pages[0].marks.length")==2 and offen('#toast button') and not da('#omenu'));bild('6hinweis');g.click('#toast button');ok('zurückgeholt',g.evaluate("D.pages[0].marks.length")==3);g.wait_for_timeout(350);ok('Hinweis weg',not offen('#toast'))
    g.mouse.click(*q(430,107));g.wait_for_timeout(250);g.click('#omenu [data-do=mtext]');ok('Text bearbeiten',offen('#edit') and not da('#omenu'));g.keyboard.press('Escape');g.wait_for_timeout(200)
    g.click('[data-wz=waehlen]');g.mouse.click(*q(328,328));g.keyboard.press('Delete');g.wait_for_timeout(100);g.click('[data-wz=stift]');g.mouse.move(*q(100,230));g.mouse.down();g.mouse.move(*q(160,250),steps=4);g.mouse.up();g.wait_for_timeout(350);ok('Hinweis verschwindet nach neuem Strich',not offen('#toast'))
    # Seiten
    modus('seiten');bild('7seiten');ok('ohne Auswahl keine grauen Knöpfe',g.locator('#strip .wz').count()==4 and g.locator('#strip :disabled').count()==0);g.click('.kachel >> nth=0');ok('Knöpfe nach Auswahl',offen('#strip [data-do=links]') and offen('#strip [data-do=seiteweg]') and not da('#strip [data-do=tauschen]'));bild('8gewaehlt');g.click('.kachel >> nth=1');ok('Tauschen bei zwei',offen('#strip [data-do=tauschen]') and not da('#strip [data-do=seiteweg]'));g.click('[data-do=allewahl]')
    # Rechtsklick
    g.click('.kachel >> nth=1',button='right');ok('Rechtsklick wählt die Seite',g.evaluate("[...gewaehlt].length==1&&gewaehlt.has(D.pages[1].id)") and offen('#menue'));bild('9rechts');g.click('#menue [data-do=rechts]');ok('gedreht nur Seite 2',g.evaluate("D.pages.map(P=>P.rot)")==[0,90]);g.click('.kachel >> nth=1',button='right');g.click('#menue [data-do=seiteweg]');ok('Seite gelöscht',g.evaluate("D.pages.length")==1);g.click('#toast button');ok('Seite zurück',g.evaluate("D.pages.length")==2)
    modus('lesen');g.click('#rail button >> nth=1',button='right');g.click('#menue [data-do=doppelt]');g.wait_for_timeout(200);ok('Rechtsklick in der Übersicht',g.evaluate("D.pages.length==3&&gewaehlt.size==0"));g.locator('.blatt').first.click(button='right',position={'x':300,'y':40});ok('Rechtsklick auf dem Blatt',offen('#menue') and 'Seite 1' in g.inner_text('#menue'));g.mouse.click(700,20);ok('daneben klicken schliesst',not da('#menue'))
    g.click('.ff >> nth=0',button='right');ok('Feld behält das Menü des Browsers',not da('#menue'))
    # Stand
    g.fill('.ff >> nth=0','Mia');ok('Speichert …','Speichert' in g.inner_text('#stand'));g.wait_for_timeout(1500);ok('Gespeichert','Gespeichert' in g.inner_text('#stand'))
    with g.expect_download() as d: g.click('[data-do=sichern]');g.click('dialog .haupt')
    g.wait_for_timeout(900);ok('auch als Datei','auch als Datei' in g.inner_text('#stand'),d.value.suggested_filename);g.fill('.ff >> nth=0','Mia S');ok('Datei ist älter',g.get_attribute('#stand','data-d')=='alt');g.wait_for_timeout(1300);g.click('#stand');bild('10stand');g.click('dialog [data-zu]')
    # Startseite
    g.click('.marke');g.wait_for_selector('.buch');g.click('[data-do=heft]');g.click('dialog .haupt');g.wait_for_selector('.blatt');g.wait_for_timeout(1300);g.click('.marke');g.wait_for_selector('#suche');ok('zwei Arbeiten',g.locator('.buch').count()==2)
    g.fill('#suche','fuchs');ok('Suche',g.locator('.buch').count()==1);g.fill('#suche','xyz');ok('nichts gefunden',g.locator('.buch').count()==0);g.fill('#suche','');g.select_option('#ordnung','name');ok('nach Name',g.locator('.buch b').all_inner_texts()==['Der Fuchs im Schulgarten','Mein Heft']);bild('11start')
    g.click('.buch >> nth=1 >> [data-buch]');g.click('#menue [data-bm=name]');g.fill('dialog [name=neu]','Aufsatz');g.click('dialog .haupt');g.wait_for_function if 0 else g.wait_for_timeout(500);ok('umbenannt und Ordnung gemerkt',g.locator('.buch b').all_inner_texts()==['Aufsatz','Der Fuchs im Schulgarten'])
    g.click('.buch >> nth=0 >> [data-buch]');bild('12buch');g.click('#menue [data-bm=weg]');g.wait_for_timeout(500);ok('im Papierkorb',g.locator('.buch').count()==1 and '(1)' in g.inner_text('.fuss'));g.click('#toast button');g.wait_for_timeout(500);ok('zurückgeholt vom Hinweis',g.locator('.buch').count()==2)
    g.click('.buch >> nth=0 >> [data-buch]');g.click('#menue [data-bm=weg]');g.wait_for_timeout(500);g.click('[data-do=papierkorb]');bild('13korb');g.click('[data-korb=her]');g.wait_for_timeout(300);g.click('dialog .haupt');g.wait_for_timeout(500);ok('aus dem Papierkorb geholt',g.locator('.buch').count()==2)
    g.click('.buch >> nth=0 >> [data-buch]');g.click('#menue [data-bm=weg]');g.wait_for_timeout(400);g.evaluate("(async()=>{const d=imKorb()[0];await docAendern(d.id,x=>x.weg-=8*864e5)})()");g.reload();g.wait_for_selector('.buch');g.wait_for_timeout(400);ok('nach 7 Tagen weg',g.evaluate("arbeiten.length")==1 and not da('[data-do=papierkorb]'))
    g.click('.buch >> nth=0');g.wait_for_selector('.ff');g.wait_for_timeout(500);ok('alte Arbeit geöffnet, Datei-Stand gemerkt',g.input_value('.ff >> nth=0')=='Mia S' and g.get_attribute('#stand','data-d')=='alt')
    # Aufgaben
    open(O+'/a.pdf','wb').write(bytes(g.evaluate("bauePDF(D.pages).then(b=>Array.from(b))")))
    for k,test in(('aufklasse',"document.querySelector('dialog h2').textContent.startsWith('Klassensatz')"),('aufteil',"document.querySelector('dialog h2').textContent.startsWith('PDF aufteilen')"),('aufkorr',"modus==='malen'&&wz==='korr'")):
        g.click('.marke');g.wait_for_selector('.aufg')
        with g.expect_file_chooser() as fc: g.click(f'[data-do={k}]')
        fc.value.set_files(O+'/a.pdf');g.wait_for_timeout(1800);ok('Aufgabe '+k,g.evaluate(test))
        if da('dialog[open]'): g.click('dialog [data-zu]')
    # grosse Knöpfe
    g.evaluate("()=>{einstellungen()}");g.check('dialog [name=knopf]');g.click('dialog .haupt');g.wait_for_timeout(200);ok('grosse Knöpfe',g.locator('#strip .wz').first.bounding_box()['height']>=74);bild('14gross');g.reload();g.wait_for_selector('.buch');ok('gemerkt',g.evaluate("document.documentElement.dataset.knopf")=='gross');g.evaluate("opt.knopf=false;merkeOpt();tisch()")
    # einfach per Link
    h=c.new_page();h.on('pageerror',lambda e:ok('JS '+str(e)[:300],False));h.goto(APP+'?einfach');h.wait_for_selector('.los button');ok('Link: einfach, ohne Aufgaben',h.locator('.aufg').count()==0);h.click('[data-do=beispiel]');h.wait_for_selector('.ff');h.click('[data-modus=malen]');h.wait_for_timeout(300);h.screenshot(path=O+'/15einfach.png');ok('einfache Werkzeuge',h.locator('#strip .wz').count()==11 and h.locator('[data-do=mehr]').count()==0,h.locator('#strip .wz').count());h.click('[data-farbe="#2fa84f"]')
    h.click('[data-do=fertig]');h.fill('dialog [name=kind]','Mia');h.screenshot(path=O+'/16fertig.png')
    with h.expect_download() as d: h.click('dialog .haupt')
    ok('Fertig: Datei mit Name',d.value.suggested_filename=='Der Fuchs im Schulgarten Mia.pdf',d.value.suggested_filename);h.wait_for_selector('text=Gut gemacht!');h.click('dialog .haupt');h.wait_for_timeout(900);ok('Stand nach Fertig',h.get_attribute('#stand','data-d')=='neu')
    h.goto(APP);h.wait_for_selector('.los button');ok('Link ändert die Einstellung nicht',h.evaluate("opt.einfach")==False and h.evaluate("opt.farbe")=='#2fa84f')
    # Finger
    k=b.new_context(viewport={'width':1024,'height':700},has_touch=True);f=k.new_page();f.on('pageerror',lambda e:ok('JS '+str(e)[:300],False));f.goto(APP);f.wait_for_selector('.los button');f.click('[data-do=beispiel]');f.wait_for_selector('.ff');f.click('[data-modus=seiten]');f.wait_for_selector('.kachel');cd=k.new_cdp_session(f);r=f.locator('.kachel').first.bounding_box();x,y=r['x']+60,r['y']+60
    cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});f.wait_for_timeout(700);cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});f.wait_for_timeout(500);ok('Finger halten öffnet das Menü',f.locator('#menue').count()==1 and f.locator('#geist').count()==0);f.screenshot(path=O+'/17finger.png');f.locator('#menue [data-do=links]').tap();ok('Finger: gedreht',f.evaluate("D.pages[0].rot")==270)
    b.close()
print('FEHLER:',fehler) if fehler else print('Alles in Ordnung');sys.exit(bool(fehler))
