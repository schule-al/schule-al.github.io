# Funktionstest: eine Zeitung von Anfang bis Druck. Mit --bilder entstehen Bildschirmfotos in /tmp/smoke.
import sys,os,re,json
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D='file://'+R+'/dist/AL-Zeitung.html';BI='--bilder' in sys.argv;os.makedirs('/tmp/smoke',exist_ok=True);fehler=[]
def ok(b,t):
    print('ok  ' if b else 'FEHLT',t)
    if not b:fehler.append(t)
txt=open(R+'/dist/AL-Zeitung.html',encoding='utf-8').read();app=re.sub(r'base64,[A-Za-z0-9+/=]+','',txt);app=app[app.index('window.APP='):]+app[:app.index('<script>')]
ok(not re.search('[\U0001F000-\U0001FAFF\u2600-\u27BF]',app),'keine Emojis');ok('ß' not in app.replace('/ẞ|ß/','').replace('/ß/g',''),'kein scharfes S')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':1536,'height':760},accept_downloads=True);c.add_init_script("localStorage.getItem('alzeitung.tour')||(localStorage.setItem('alzeitung.tour','true'),localStorage.setItem('alzeitung.modus','\"profi\"'))");c.add_init_script('delete window.showSaveFilePicker;window.showSaveFilePicker=undefined');g=c.new_page()
    g.on('pageerror',lambda e:fehler.append('JS: '+str(e)+(e.stack or '')[:300]));bild=lambda n:BI and (g.wait_for_timeout(250),g.screenshot(path=f'/tmp/smoke/{n}.png'))
    g.goto(D);g.wait_for_selector('.drei');g.click('[data-act="startV:neu"]');g.fill('#nT','Flurfunk');g.keyboard.press('Enter');g.click('[data-act="nStil:modern"]');[g.click('[data-act="nFrage:1"]') for _ in range(4) if g.locator('[data-act="nFrage:1"]').count()];g.click('[data-act=nLos]');g.wait_for_selector('#kopfv .zs');ok(g.input_value('#pT')=='Flurfunk','Titel übernommen')
    g.fill('#pM','Die Zeitung der 6a');g.fill('#pD','2027-04-02');g.click('[data-act="rubrikNeu:Tiere"]');ok(g.locator('.rubz').count()==5,'Rubrik dazu');bild('1-planen')
    g.click('[data-act="schritt:inhalte"] >> nth=0');g.click('[data-act=starterMix]');ok(g.locator('.bk').count()==10,'Startmischung 10 Karten')
    g.locator('.bk').first.click();g.fill('#bT','Neue Bäume auf dem Pausenplatz');g.fill('#bW','Mia und Luan');ok(g.locator('.bk',has_text='Neue Bäume').count()==1,'Karte zeigt Titel')
    k=g.locator('.bk',has_text='Interview').bounding_box();z=g.locator('.spalte').nth(2).bounding_box();g.mouse.move(k['x']+40,k['y']+15);g.mouse.down();g.mouse.move(z['x']+60,z['y']+120,steps=8);g.mouse.up();ok(g.locator('.spalte').nth(2).locator('.bk').count()==1,'Karte auf Seite gezogen')
    g.click('[data-act=verteilen]');ok(g.evaluate("Z.beitraege.every(a=>a.seite)"),'alle verteilt');bild('2-inhalte')
    g.locator('.bk',has_text='Neue Bäume').click();g.locator('#panel [data-act^=schreibe]').click();g.wait_for_selector('#sL');g.fill('#sL','Am Mittwoch pflanzte die 6a zwölf Bäume.');g.fill('#sgenau','Die Klasse grub zuerst Löcher. '*14);g.fill('#szitat','«Meine Blasen sind riesig», sagt Tim.');g.fill('#sfolgen','Im Sommer gibt es Schatten. '*6);bild('3-schreiben')
    ok(g.evaluate("beitrag(ansicht.beitrag).status")=='arbeit','Stand wechselt automatisch');g.click('[data-act="reiterS:bild"]')
    from PIL import Image,ImageDraw;im=Image.new('RGB',(900,600),'#7fb8d8');d=ImageDraw.Draw(im);d.rectangle((0,400,900,600),fill='#5d9a4c');d.ellipse((350,100,600,350),fill='#2f7a3a');d.rectangle((460,330,490,480),fill='#6b4326');im.save('/tmp/smoke/baum.jpg')
    with g.expect_file_chooser() as fc:g.click('#panel [data-act="bild:a"]')
    fc.value.set_files('/tmp/smoke/baum.jpg');g.wait_for_selector('.bvor img');g.click('[data-act="filter:a:raster"]');g.wait_for_timeout(600);g.click('[data-act="ausschnitt:a"]');g.wait_for_selector('.crop');bild('3-ausschnitt');g.locator('.mcard input[type=range]').fill('1.6');g.click('.mcard [data-x=ok]');ok(abs(g.evaluate("beitrag(ansicht.beitrag).bild.zoom")-1.6)<.05,'Ausschnitt gespeichert')
    g.locator('.lz',has_text='Kreuzworträtsel').click();g.click('[data-act="wortliste:Tiere"]');ok(g.locator('.rvor svg').count()==1,'Kreuzworträtsel gebaut');g.click('[data-act=rloesung]');bild('3-raetsel')
    g.locator('.lz',has_text='Sudoku').first.click();g.click('[data-act="rgr:9"]');ok(g.evaluate("beitrag(ansicht.beitrag).raetsel.fertig.a.length")==81,'Sudoku 9x9')
    g.evaluate("for(const a of Z.beitraege)if(TYP[a.typ].bsp&&!hatText(a)){const b=TYP[a.typ].bsp;Object.assign(a,{titel:b.titel,lead:b.lead||'',teile:{...b.teile},wer:b.autor});if(b.umfrage)a.umfrage=klon(b.umfrage);a.upd++}")
    g.click('.step >> nth=3');g.click('[data-act=allesSetzen]');g.wait_for_timeout(1500);n=g.locator('.ovb').count();ok(n>=3,'Titelseite gesetzt');bild('4-gestalten')
    b1=g.evaluate("seite().bloecke.filter(b=>b.k==='beitrag').map(b=>b.id)");el=g.locator(f'[data-ov="{b1[0]}"]');r=el.bounding_box();g.mouse.click(r['x']+30,r['y']+30);ok(g.locator('.gr').count()==8,'Griffe sichtbar')
    v=g.evaluate(f"(()=>{{const b=blockVon('{b1[0]}').b;return[b.x,b.y,b.w,b.h]}})()");h=g.locator('[data-gr="0.5,1"]').bounding_box();g.mouse.move(h['x']+8,h['y']+8);g.mouse.down();g.mouse.move(h['x']+8,h['y']-50,steps=6);g.mouse.up();w=g.evaluate(f"(()=>{{const b=blockVon('{b1[0]}').b;return[b.x,b.y,b.w,b.h]}})()");ok(w[3]<v[3],'Feld kleiner gezogen');ok(g.evaluate("kreuzungen(seite()).size")==0,'Nachbarn angepasst');bild('4-feld')
    g.click('#bUndo');ok(g.evaluate(f"blockVon('{b1[0]}').b.h")==v[3],'Rückgängig')
    p0=g.evaluate(f"['{b1[0]}','{b1[1]}'].map(i=>{{const b=blockVon(i).b;return[b.x,b.y]}})");a1=g.locator(f'[data-ov="{b1[0]}"]').bounding_box();a2=g.locator(f'[data-ov="{b1[1]}"]').bounding_box();g.mouse.move(a1['x']+20,a1['y']+20);g.mouse.down();g.mouse.move(a2['x']+a2['width']/2,a2['y']+a2['height']/2,steps=8);g.mouse.up();p1=g.evaluate(f"['{b1[0]}','{b1[1]}'].map(i=>{{const b=blockVon(i).b;return[b.x,b.y]}})");ok(p1==[p0[1],p0[0]],'zwei Felder getauscht');g.click('#bUndo')
    g.keyboard.press('Escape');g.click('[data-act=anders]');g.wait_for_timeout(300);g.click('[data-act="vorlage:6"]');ok(g.evaluate("kreuzungen(seite()).size")==0,'Vorlage angewendet');g.click('#bUndo');g.click('#bUndo')
    g.click('[data-act="baustein:zitat"]');ok(g.evaluate("B().k")=='zitat','Zitat eingefügt');g.keyboard.press('Escape');g.click('#bUndo')
    g.click('.step >> nth=2');ok(g.evaluate("(()=>{let o=true;for(const a of Z.beitraege){ansicht.beitrag=a.id;allesNeu();o=o&&$$('#mitte textarea').every(t=>t.scrollHeight<=t.clientHeight+3)}return o})()"),'Textfelder zeigen den ganzen Text');g.click('.step >> nth=3')
    # Fortsetzung
    g.evaluate("""(()=>{merke();const a=Z.beitraege.find(a=>a.typ==='reportage'||a.typ==='bericht');const k=kette(a.id)[0];ansicht.seite=k.i;k.b.h=Math.min(k.b.h,14);k.b.sp=0;a.frei=null;a.teile.genau=a.teile.genau+(' Noch ein Satz mehr steht hier.').repeat(60);ansicht.block=k.b.id;getan(a);allesNeu()})()""");ok(g.locator('[data-act=weiter]').count()==1,'Überlauf erkannt');g.click('[data-act=weiter]');g.wait_for_timeout(300);ok(g.evaluate("Math.max(...Z.beitraege.map(a=>kette(a.id).length))")==2,'Fortsetzung angelegt');ok('Fortsetzung auf Seite' in g.evaluate("Z.seiten.map((_,i)=>seiteHTML(i)).join('')"),'Hinweis Fortsetzung');bild('4-weiter');g.click('#bUndo');g.click('#bUndo')
    g.click('.step >> nth=4');bild('5-kontrolle');g.click('[data-act="reiterP:lesen"]');g.locator('.lz',has_text='Neue Bäume').click();g.click('[data-act="kart:korrektur"]');g.fill('#kAus','riesig');g.fill('#kNeu','riesengross');g.fill('#lI','Selin');g.click('[data-act=kommSenden]');bild('5-lesen');g.locator('[data-act^=kommNehmen]').first.click();ok('riesengross' in g.evaluate("JSON.stringify(Z.beitraege)"),'Korrektur übernommen');g.click('[data-act=geprueft]')
    g.click('[data-act="reiterP:druck"]');bild('5-druck')
    ok(g.evaluate("JSON.stringify(boegen('falt').map(b=>b.s))")=='[[3,0],[1,2]]','Reihenfolge Faltbogen')
    from subprocess import run
    for art,mm in [('falt',(420,297)),('a3',(297,420)),('a4',(210,297))]:
        g.evaluate(f"ansicht.druck='{art}';druckBauen()");g.wait_for_timeout(500);g.pdf(path=f'/tmp/smoke/{art}.pdf',prefer_css_page_size=True,print_background=True);o=run(['pdfinfo',f'/tmp/smoke/{art}.pdf'],capture_output=True,text=True).stdout;n=int(re.search(r'Pages:\s+(\d+)',o)[1]);s=[round(float(x)*25.4/72) for x in re.search(r'Page size:\s+([\d.]+) x ([\d.]+)',o).groups()];ok(n==(2 if art=='falt' else 4) and tuple(s)==mm,f'PDF {art}: {n} Seiten {s} mm')
    with g.expect_download() as dl:g.click('header [data-act=speichern]')
    dl.value.save_as('/tmp/smoke/x.alzeitung');ok(dl.value.suggested_filename.startswith('Flurfunk_'),'Datei '+dl.value.suggested_filename)
    g.click('header [data-act=start] >> nth=0');g.click('[data-act="startV:weiter"]');g.wait_for_selector('.zl');bild('0-start');ok(g.locator('.zl').count()==1,'Zeitung in der Liste')
    with g.expect_file_chooser() as fc:g.click('[data-act=dateiAuf]')
    fc.value.set_files('/tmp/smoke/x.alzeitung');g.wait_for_selector('.brett');ok(g.evaluate("Z.titel+Object.keys(BILDER).length")=='Flurfunk1','Datei geöffnet, mit Bild')
    g.click('.step >> nth=0');g.click('[data-act=naechste]');g.wait_for_timeout(500);ok(g.evaluate("[Z.ausgabe,Z.beitraege.length,Z.rubriken.length].join()")=='2,0,5','Nächste Ausgabe')
    g.click('#helpBtn');g.hover('[data-act="stil:boulevard"]');ok(g.is_visible('#helpTip'),'Hilfe-Modus');g.keyboard.press('Escape')
    # fremde Datei mit bösem Inhalt
    r=g.evaluate("""(()=>{try{const z=sauberZeitung({id:'abcd1',beitraege:[{id:'abcd2',typ:'bericht',titel:'<img src=x onerror=window.boese=1>',teile:{genau:'<script>window.boese=1</'+'script>Hallo'}}],seiten:[{id:'abcd3',bloecke:[{id:'abcd4',k:'beitrag',a:'abcd2',x:0,y:0,w:12,h:20,ra:'x" onmouseover="1'}]}]});const alt=Z;Z=z;const h=seiteHTML(0);Z=alt;return h}catch(e){return 'x'+e}})()""");ok('&lt;img' in r and '<img src=x' not in r and 'onmouseover' not in r,'fremde Inhalte werden nicht ausgeführt')
    b.close()
print('\nFEHLER' if fehler else '\nALLES OK',*fehler,sep='\n');sys.exit(bool(fehler))
