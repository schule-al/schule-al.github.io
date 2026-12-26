# Test der Bedienung (Alpha 0.4) auf einem kleinen Laptop-Bildschirm. Mit --bilder entstehen Bilder in /tmp/bed.
import sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BI='--bilder' in sys.argv;os.makedirs('/tmp/bed',exist_ok=True);fehler=[]
def ok(b,t):
    print('ok  ' if b else 'FEHLT',t)
    if not b:fehler.append(t)
KLEIN="""()=>[...document.querySelectorAll('button,select,input:not([type=checkbox]):not([hidden]),summary')].filter(e=>{const r=e.getBoundingClientRect();return e.checkVisibility()&&r.width&&(r.height<39.5||r.width<39.5)&&!e.closest('.hidden')}).map(e=>(e.dataset.act||e.className||e.tagName)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height))"""
RAUS="""()=>[...document.querySelectorAll('header button,header input,#weiter button,.tleiste button,.zoom button')].filter(e=>{const r=e.getBoundingClientRect();return e.checkVisibility()&&(r.right>innerWidth+1||r.bottom>innerHeight+1||r.left<-1)}).map(e=>e.dataset.act||e.id)"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def neu(w,h,touch=False):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=touch);c.add_init_script("localStorage.getItem('alzeitung.tour')||localStorage.setItem('alzeitung.tour','true');window.showSaveFilePicker=undefined");g=c.new_page();g.set_default_timeout(9000);g.on('pageerror',lambda e:fehler.append('JS: '+str(e)+(e.stack or '')[:400]));g.goto('file://'+R+'/dist/AL-Zeitung.html');g.wait_for_selector('.drei');return g
    g=neu(1280,720);bild=lambda n,s=None:BI and ((s or g).wait_for_timeout(350),(s or g).screenshot(path=f'/tmp/bed/{n}.png'))
    passt=lambda t:(ok(not g.evaluate(KLEIN),f'{t}: alle Knöpfe gross genug '+str(g.evaluate(KLEIN)[:6])),ok(not g.evaluate(RAUS),f'{t}: nichts abgeschnitten '+str(g.evaluate(RAUS))))
    voll=lambda:g.evaluate("(()=>{const m=$('.mcard');return m.scrollHeight<=m.clientHeight+1})()")
    ok(voll(),'Startbild passt ohne Scrollen');bild('01-start');passt('Start')
    g.click('[data-act="startV:neu"]');g.fill('#nT','Flurfunk');bild('02-frage1');g.keyboard.press('Enter')
    for i in range(3):
        ok(voll(),f'Frage {i+2} passt ohne Scrollen');bild(f'02-frage{i+2}');passt(f'Frage {i+2}')
        if i<2:g.click('[data-act="nFrage:1"]')
    g.click('[data-act=nLos]');g.wait_for_selector('#kopfv .zs');ok(g.locator('.step.erl').count()==1 and 'Titel steht' in g.inner_text('#steps'),'Fortschritt: Planen erledigt');bild('03-planen');passt('Planen')
    g.click('#weiter .pri');ok(g.locator('.brett').count()==1,'Weiter führt zu den Inhalten');ok('Noch leer' in g.inner_text('#steps'),'Fortschritt: Inhalte leer')
    # Beispielzeitung als Grundlage
    g.evaluate("ACT.beispiel()");g.wait_for_selector('.ov',timeout=60000);g.wait_for_timeout(3500);g.evaluate("LS.set('modus','einfach');modusZeig();allesNeu()")
    g.click('.step >> nth=1');ok(g.evaluate("(()=>{const m=$('#mitte'),q=m.getBoundingClientRect();return m.scrollWidth<=m.clientWidth+1&&$$('.spalte').every(s=>s.getBoundingClientRect().right<=q.right+1&&s.getBoundingClientRect().top<q.bottom-120)})()"),'alle Seiten sichtbar');bild('04-inhalte');passt('Inhalte')
    # Schreiben
    g.evaluate("(()=>{const a=Z.beitraege.find(a=>a.typ==='bericht');a.status='arbeit';ACT.schreibe(a.id)})()");ok('Weiter' in g.inner_text('#weiter') ,'Weiter im Schreiben');ok(g.evaluate("$('.langfuss').getBoundingClientRect().bottom<=innerHeight+1"),'Länge immer sichtbar');bild('05-schreiben');passt('Schreiben')
    n=g.evaluate("PLATZ[ansicht.beitrag]");ok(n and not n['over'] and g.locator('.lang.gut').count()==1,f'Platz im Feld gemessen: {n}');f=g.evaluate("abschnittIds(beitrag(ansicht.beitrag)).slice(-1)[0].slice(6)");alt=g.input_value('#s'+f);g.fill('#s'+f,alt+' Noch ein Satz mehr.'*90);g.wait_for_timeout(1100);ok(g.locator('.lang.zuviel').count()==1,'zu lang erkannt: '+g.inner_text('#lang').replace('\n',' | '));bild('05-zulang')
    g.fill('#s'+f,alt);g.wait_for_timeout(1000);ok(g.locator('.lang.zuviel').count()==0,'nach dem Kürzen nicht mehr zu lang')
    g.click('[data-act="absch:1"]');ok(g.locator('#mitte .papier .ta').count()==1,'nur ein Abschnitt sichtbar');bild('06-abschnitt');passt('Abschnitt');g.click('[data-act="teil:1"] >> nth=0');ok(g.locator('#panel .bspk .tl').count()==1,'Beispiel nur zum Abschnitt');k=g.evaluate("document.activeElement.dataset.f");ok(k.startswith('a.teile.'),'Schreibfeld ist bereit')
    g.keyboard.press('Control+End');g.keyboard.type(' Zusatz.');ok(g.evaluate("JSON.stringify(beitrag(ansicht.beitrag))").count('Zusatz.')==1,'Text im Abschnitt gespeichert')
    g.evaluate("teilZeigen(beitrag(ansicht.beitrag),'lead')");ok(g.locator('#sL').count()==1,'Sprung zum versteckten Feld');g.click('[data-act="absch:0"]')
    g.click('.schreib [data-act=ruhig]');ok(not g.is_visible('header') and not g.is_visible('#panel') and not g.is_visible('#links') and not g.is_visible('#weiter'),'ruhiges Schreiben blendet alles aus');bild('07-ruhig');g.keyboard.press('Escape');ok(g.is_visible('header') and g.is_visible('#panel'),'Esc holt alles zurück')
    # Gestalten
    g.click('.step >> nth=3');g.wait_for_timeout(300);bild('08-gestalten');passt('Gestalten');i=g.evaluate("seite().bloecke.filter(b=>b.k==='beitrag').sort((a,b)=>a.w*a.h-b.w*b.h)[0].id");r=g.locator(f'[data-ov="{i}"]').bounding_box();g.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2);ok(g.locator('.tleiste button').count()>=4,'Leiste am Feld');bild('09-leiste');passt('Leiste')
    fl=lambda:g.evaluate(f"(()=>{{const b=blockVon('{i}').b;return b.w*b.h}})()");ges=lambda:g.evaluate("seite().bloecke.reduce((n,b)=>n+b.w*b.h,0)");a0,g0=fl(),ges();g.click('[data-act="gross:1"]');a1=fl();ok(a1>a0 and ges()==g0,'Grösser, ohne Lücke');g.click('[data-act="gross:-1"]');ok(fl()<a1 and g.evaluate("kreuzungen(seite()).size")==0,'Kleiner, ohne Überdeckung')
    for _ in range(25):g.evaluate("feldGroesse(1)")
    ok(g.evaluate("kreuzungen(seite()).size")==0 and g.evaluate("seite().bloecke.every(b=>b.w>=2&&b.h>=2&&b.x>=0&&b.y>=0)"),'auch nach vielen Klicks sauber')
    for _ in range(25):g.evaluate("feldGroesse(-1)")
    ok(g.evaluate("kreuzungen(seite()).size")==0,'viele Male kleiner: sauber');[g.evaluate("undo()") for _ in range(60)];g.evaluate("ansicht.block=null;allesNeu()")
    v=g.evaluate("JSON.stringify(Z.seiten)+JSON.stringify(Z.beitraege)");g.hover('[data-act="vorlage:6"]');g.wait_for_selector('.vschild');bild('10-vorschau');ok(g.evaluate("JSON.stringify(Z.seiten)+JSON.stringify(Z.beitraege)")==v,'Vorschau ändert nichts');g.mouse.move(500,400);g.wait_for_timeout(250);ok(g.locator('.vschild').count()==0 and g.locator('.ovb').count()>0,'Vorschau verschwindet');g.click('[data-act="vorlage:6"]');g.wait_for_timeout(300);ok(not v.startswith(g.evaluate("JSON.stringify(Z.seiten)")),'Klick übernimmt die Vorlage');g.wait_for_timeout(300);ok(g.locator('.vschild').count()==0 and g.locator('.ovb').count()>0,'danach keine Vorschau mehr');g.click('#bUndo')
    g.mouse.move(500,400);g.click('[data-act=blickAuf]');g.wait_for_selector('#blick .zs');g.keyboard.press('ArrowRight');ok(g.locator('#blick .blseiten .klein').count()==2 and 'Seiten 2 und 3' in g.inner_text('.blkopf'),'Doppelseite');bild('11-doppelseite');g.click('[data-act="blickZwei:0"]');ok(g.locator('#blick .blseiten .klein').count()==1,'eine Seite');g.click('[data-act="blickVoll"]');g.wait_for_timeout(500);ok(g.evaluate("!!document.fullscreenElement"),'Vollbild');g.click('[data-act=blickZu]');ok(not g.is_visible('#blick'),'Ansicht geschlossen')
    # Kontrolle: jede Meldung einmal auslösen und zur Stelle springen
    g.evaluate("""(()=>{merke();Z.titel='';Z.datum='';const T=Z.beitraege.filter(a=>TYP[a.typ].g==='text'&&kette(a.id).length);T[0].titel='';T[1].wer='';const m=T.find(a=>a.bild);if(m)m.bild.legende='';T[2].teile={};T[2].frei=null;T[2].lead='';T[3].status='fertig';T[4].teile[TYP[T[4].typ].teile[0].id]+=' Noch mehr Text dazu.'.repeat(80);Z.seiten.forEach(s=>s.bloecke=s.bloecke.filter(b=>b.k!=='loesung'));Z.seiten[1].bloecke.push({id:'leer1',k:'beitrag',a:null,x:0,y:0,w:4,h:6});Z.komm.push({id:'komm1',a:T[3].id,von:'Lea',art:'tipp',text:'Mehr Details',aus:'',neu:'',erl:false,upd:1});satzLeeren();allesNeu()})()""")
    g.click('.step >> nth=4');n=g.evaluate("KON.length");ok(n>=9,f'{n} Meldungen');bild('12-kontrolle');passt('Prüfen')
    for i in range(n):
        x=g.evaluate(f"({{t:KON[{i}].t,z:KON[{i}].ziel,w:KON[{i}].w,a:KON[{i}].a}})")
        if x['a']=='ok':continue
        g.evaluate(f"hinZu({i})");g.wait_for_timeout(420);s=g.evaluate("(z=>{const e=$(z);if(!e||!e.checkVisibility())return false;const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight})",x['z']);ok(s and len(x['w'])>15 and g.is_visible('#loes'),'Sprung: '+x['t']);
        if 'Wörter haben' in x['t']:bild('13-sprung')
        g.click('[data-act=zurKontrolle]')
    ok(not g.is_visible('#loes'),'zurück in der Kontrolle')
    g.click('#helpBtn');ok(g.evaluate("HP.on"),'Hilfe oben');g.click('#helpBtn');g.evaluate("sicherungFenster()");g.wait_for_selector('.mcard [data-h]:not(.mh)');g.click('.mh');g.hover('.mx');ok(g.is_visible('#helpTip'),'Hilfe auch in Fenstern');g.keyboard.press('Escape');g.evaluate("modalWeg()")
    # Meine Aufgaben: ein Kind, das mitmacht
    g.evaluate("""(()=>{modalWeg();netzAus();netzStart=()=>{};Z.gast={code:'ABCDE',name:'Mia'};Z.titel='Das Pausenblatt';Z.beitraege.forEach((a,i)=>{if(i===2)a.wer='';if(i<2){a.wer='Mia und Luan';a.status=i?'geprueft':'arbeit';}});ansicht.beitrag=null;ACT.schritt('planen')})()""");ok(g.locator('.aufg:not(.frei)').count()==2 and g.locator('.aufg.frei').count()==1,'Meine Aufgaben');bild('14-aufgaben');passt('Aufgaben');g.click('[data-act^="nimm:"]');ok(g.locator('.aufg:not(.frei)').count()==3,'Aufgabe übernommen');g.locator('.aufg [data-act^=schreibe]').first.click();ok(g.locator('#links .lz').count()==3,'nur eigene Beiträge in der Liste');g.click('[data-act=andere]');ok(g.locator('#links .lz').count()>8,'andere auf Wunsch')
    # Touchscreen: Vorlage zuerst ansehen
    t=neu(1920,1080,True);t.evaluate("ACT.beispiel()");t.wait_for_selector('.ov',timeout=60000);t.wait_for_timeout(3500);bild('20-gross',t);v=t.evaluate("JSON.stringify(Z.seiten[0].bloecke)");t.tap('[data-act="vorlage:4"]');t.wait_for_selector('.vschild');ok(t.evaluate("JSON.stringify(Z.seiten[0].bloecke)")==v,'Tippen zeigt zuerst die Vorschau');t.tap('[data-act="vorlage:4"]');t.wait_for_timeout(300);ok(t.evaluate("JSON.stringify(Z.seiten[0].bloecke)")!=v,'zweites Tippen übernimmt');t.click('.step >> nth=1');bild('21-inhalte',t)
    b.close()
print('\nFEHLER' if fehler else '\nALLES OK',*fehler,sep='\n');sys.exit(bool(fehler))
