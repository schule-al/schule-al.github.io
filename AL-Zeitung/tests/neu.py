# Funktionen aus Alpha 0.3. Mit --bilder Bildschirmfotos nach /tmp/neu.
import sys,os,re,json,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D='file://'+R+'/dist/AL-Zeitung.html';BI='--bilder' in sys.argv;os.makedirs('/tmp/neu',exist_ok=True);fehler=[]
T=open(R+'/tests/netz.py').read();ns={};exec("import time\n"+T[T.index('FAKE='):T.index('with sync_playwright')],ns);FAKE,pumpe=ns['FAKE'],ns['pumpe']
def ok(b,t):
    print('ok  ' if b else 'FEHLT',t)
    if not b:fehler.append(t)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    # echter Comic aus ALComic
    c=b.new_context();g=c.new_page();g.goto('file://'+R+'/src/vendor/alcomic-app.html');g.wait_for_timeout(500)
    com=g.evaluate("""async()=>{createComic({title:'Hund und Mond',mode:'pro',format:'p',layout:'l4'});const P=comic.pages[0],f=['#bde0fe','#fff3b0','#ffb3c1','#b9fbc0'];P.panels.forEach((q,i)=>{q.fill=f[i];const b=bbox(q.pts),e=newElement('speech',b.x+b.w/2,b.y+b.h*.35);e.text=['Wo ist der Mond?','Hinter der Wolke!','Wuff!','Gefunden.'][i];P.elements.push(e)});return JSON.stringify(comic)}""");open('/tmp/neu/hund.alcomic','w').write(com);c.close()
    json.dump({'format':'al-writer','version':1,'texte':[{'titel':'Mein Ausflug','blaetter':['Gestern waren wir im Wald.\n\nEs war schön.'],'module':['bericht']}]},open('/tmp/neu/a.alw','w'))
    def neu(n,ini="",vp=(1536,816)):
        c=b.new_context(viewport={'width':vp[0],'height':vp[1]},accept_downloads=True);c.add_init_script("window.showSaveFilePicker=undefined;"+ini);g=c.new_page();g.set_default_timeout(9000);g.on('pageerror',lambda e:fehler.append(n+' JS: '+str(e)+(e.stack or '')[:400]));g.goto(D);g.wait_for_selector('.drei');return g
    PRO="localStorage.setItem('alzeitung.tour','true');localStorage.setItem('alzeitung.modus','\"profi\"');"
    g=neu('A');bild=lambda n,G=None:BI and ((G or g).wait_for_timeout(300),(G or g).screenshot(path=f'/tmp/neu/{n}.png'))
    # Einführung und Modus
    g.click('[data-act="startV:neu"]');g.fill('#nT','Rundblick');[g.click('[data-act="nFrage:1"]') for _ in range(4) if g.locator('[data-act="nFrage:1"]').count()];g.click('[data-act=nLos]');g.wait_for_selector('#tourText');bild('tour1');n=0
    while g.is_visible('#tour'):
        g.click('#tourText .pri');n+=1;g.wait_for_timeout(80)
        if n==5:bild('tour5')
        if n>12:break
    ok(n==9 and g.evaluate("ansicht.schritt")=='planen','Einführung mit 9 Schritten');ok(not g.is_visible('#pP'),'Einfach blendet Profi-Angaben aus');bild('einfach');g.click('header [data-act="modus:profi"]');ok(g.is_visible('#pP'),'Profi zeigt alles')
    g.fill('#nName','Mia, Luan');g.click('[data-act=nameNeu]');g.select_option('[data-rolle="0"]','layout');ok(g.evaluate("Z.rollen.Mia")=='layout','Rolle vergeben');bild('planen')
    # Beiträge anlegen
    def typ(t):
        g.evaluate(f"ansicht.schritt='schreiben';ACT.neu('{t}')");g.wait_for_timeout(120)
    typ('frei')
    with g.expect_file_chooser() as fc:g.click('[data-act^="writer:"]');g.click('[data-act^=writerDatei]')
    fc.value.set_files('/tmp/neu/a.alw');g.wait_for_timeout(300);ok('Gestern waren wir' in g.evaluate("beitrag(ansicht.beitrag).frei") and g.evaluate("beitrag(ansicht.beitrag).titel")=='Mein Ausflug','Text aus AL-Writer-Datei')
    g.evaluate("localStorage.setItem('alwriter.liste',JSON.stringify([{id:'t1',titel:'Im Zoo',woerter:4}]));localStorage.setItem('alwriter.text.t1',JSON.stringify({id:'t1',titel:'Im Zoo',blaetter:['Wir sahen einen Bären.']}))");typ('bericht');g.click('[data-act^="writer:"]');g.click('text=Im Zoo');g.wait_for_timeout(200);ok('Bären' in g.evaluate("beitrag(ansicht.beitrag).frei"),'Text direkt aus dem Browser-Speicher')
    # Rechtschreibung
    typ('bericht');g.fill('.gt','Unser Ausflug');g.fill('#sgenau','Der hund rante über die Wiese. Wir haben uns ser gefreut das er wieder da war.');g.click('[data-act="reiterS:recht"]');g.click('[data-act=rechtPruefen]');g.wait_for_selector('#panel .kom',timeout=60000);w=g.evaluate("LK.erg.map(m=>m.wort)");ok('hund' in w and 'rante' in w and 'ser' in w,f'Rechtschreibung findet {w}')
    i=w.index('rante');g.click(f'[data-act="rechtAuf:{i}"]');ok(g.locator('[data-act^=rechtNimm]').count()==0,'zuerst nur ein Tipp');bild('recht1');g.click(f'[data-act="rechtLoes:{i}"]');g.wait_for_selector('[data-act^=rechtNimm]');v=g.evaluate(f"LK.erg[{i}].vs");ok('rannte' in v,f'Vorschläge {v}');g.locator('[data-act^=rechtNimm]',has_text='rannte').first.click();ok('hund rannte über' in g.evaluate("beitrag(ansicht.beitrag).teile.genau"),'Korrektur eingesetzt');bild('recht2')
    i=g.evaluate("LK.erg.findIndex(m=>m.wort==='hund')");g.click(f'[data-act="rechtAuf:{i}"]');g.click(f'[data-act="rechtLoes:{i}"]');g.wait_for_timeout(200);g.locator('[data-act^=rechtNimm]').first.click();ok('Der Hund rannte' in g.evaluate("beitrag(ansicht.beitrag).teile.genau"),'zweite Korrektur an der richtigen Stelle')
    # Vorschau
    g.click('[data-act="reiterS:vorschau"]');g.fill('.gt','Ein ganz neuer Titel');g.wait_for_timeout(700);ok('Ein ganz neuer' in g.inner_text('#vorschau').replace('\u00ad',''),'Vorschau folgt dem Tippen');bild('vorschau')
    # Sprache: ohne Stimme oder lokale Erkennung nur eine Erklärung
    g.click('[data-act=vorlesen]');g.wait_for_timeout(200);g.click('[data-act=diktieren]');g.wait_for_timeout(500);ok(g.locator('.mcard',has_text='Google').count()+g.locator('.mcard',has_text='auf diesem Computer').count()==1 and not g.evaluate('!!DK.r'),'Diktieren nur mit Erkennung auf dem Gerät');g.keyboard.press('Escape')
    # Comic
    typ('comic')
    with g.expect_file_chooser() as fc:g.click('[data-act=comicHol]');g.click('[data-act=comicDatei]')
    fc.value.set_files('/tmp/neu/hund.alcomic');g.wait_for_selector('[data-act^=comicFeld]',timeout=30000);bild('comic1');g.click('[data-act="comicFeld:0:1"]');g.click('[data-act="comicFeld:0:0"]');g.click('[data-act="comicFeld:0:3"]');g.click('[data-act=comicStrip]');g.wait_for_timeout(500)
    s=g.evaluate("(()=>{const x=BILDER[beitrag(ansicht.beitrag).bild.id];return x})()");im=Image.open(io.BytesIO(base64.b64decode(s['src'].split(',')[1]))).convert('RGB');im.save('/tmp/neu/strip.png');ok(im.width>im.height*1.7,f'Strip {im.size}');ok(g.evaluate("beitrag(ansicht.beitrag).titel")=='Hund und Mond','Titel aus dem Comic')
    # Rätsel und Bausteine
    for t in ['rechnen','logical']:
        typ(t);g.click('[data-act=rloesung]');ok(g.locator('.rvor svg').count()==1,'Rätsel '+t);bild('rz-'+t)
    r=g.evaluate("""(()=>{let gut=0;for(let i=0;i<40;i++){const n=3+i%2,f=logicalBau(n);if(f.n.length===n&&f.h.length>=n-1&&f.h.length<14&&!/nicht ein|undefined/.test(f.h.join()))gut++}let m=0;for(let i=0;i<30;i++){const f=mauerBau(i%3);if(f&&f.zu.length>=4)m++;const s=symbolBau(i%3);if(s&&s.v.length===3)m++}return[gut,m]})()""");ok(r==[40,60],f'Generatoren {r}')
    typ('quiz');g.fill('[data-f="a.raetsel.fragen.0.f"]','Wie viele Kantone hat die Schweiz?')
    for k,x in enumerate(['20','26','30']):g.fill(f'[data-f="a.raetsel.fragen.0.a.{k}"]',x)
    g.click('[data-act="frageRichtig:0:1"]');g.fill('[data-f="a.raetsel.fragen.1.f"]','Welcher See liegt bei Zürich?');g.fill('[data-f="a.raetsel.fragen.1.a.0"]','Zürichsee');g.fill('[data-f="a.raetsel.fragen.1.a.1"]','Genfersee');ok(g.evaluate("RZ.quiz.loes(beitrag(ansicht.beitrag))").startswith('1b, 2'),'Quiz-Lösung');bild('quiz')
    typ('fehlerbild');im=Image.new('RGB',(900,600),'#8ecae6');[im.paste(q,z) for q,z in [('#588157',(0,420,900,600)),('#e63946',(120,250,320,430)),('#ffb703',(650,60,760,170)),('#6d4c41',(560,300,600,430)),('#2a9d8f',(500,180,660,320))]];im.save('/tmp/neu/szene.png')
    with g.expect_file_chooser() as fc:g.click('[data-act=fbBild]')
    fc.value.set_files('/tmp/neu/szene.png');g.wait_for_selector('.mcard canvas');k=g.locator('.mcard canvas').bounding_box()
    for w,(x,y) in [('farbe',(.24,.55)),('weg',(.78,.19)),('spiegeln',(.6,.5)),('gross',(.35,.7))]:g.click(f'[data-wz={w}]');g.mouse.click(k['x']+k['width']*x,k['y']+k['height']*y)
    ok(g.inner_text('#fzahl')=='4 Unterschiede','vier Unterschiede');bild('fehler');g.click('.mcard [data-x=ok]');g.wait_for_timeout(300);ok(g.evaluate("(()=>{const r=beitrag(ansicht.beitrag).raetsel;return r.b1!==r.b2&&r.st.length===4})()"),'Fehlerbild gespeichert')
    typ('wetter');typ('agenda');g.fill('[data-f="a.zeilen.0.0"]','Do, 8. April');g.fill('[data-f="a.zeilen.0.1"]','Schulchor');g.fill('[data-f="a.zeilen.0.2"]','Singsaal');typ('inserate');g.fill('[data-f="a.zeilen.0.0"]','Tausche Sticker');g.fill('[data-f="a.zeilen.0.1"]','Habe viele doppelte.');typ('geburtstage');g.fill('[data-f="a.zeilen.0.0"]','4. April');g.fill('[data-f="a.zeilen.0.1"]','Lena, 3a')
    typ('qr');g.fill('#sQ','https://schule-al.github.io/');g.fill('#stext','Hört unseren Podcast.');ok(g.locator('#qrvor svg').count()==1,'QR-Code');g.locator('#qrvor').evaluate("e=>{e.style.maxWidth='300px';e.style.background='#fff';e.style.padding='20px'}");g.locator('#qrvor').screenshot(path='/tmp/neu/qr.png')
    # alles setzen
    g.evaluate("for(const t of ['interview','meinung','umfrage']){const b=TYP[t].bsp,a=neuerBeitrag(t,{titel:b.titel,lead:b.lead,wer:'Mia',teile:{...b.teile}});if(b.umfrage)a.umfrage=klon(b.umfrage);Z.beitraege.push(a)}");g.evaluate("(()=>{while(Z.seiten.length<8)Z.seiten.push(neueSeite());verteilen();allesSetzen();ansicht.schritt='gestalten';allesNeu()})()");o=g.evaluate("Z.seiten.flatMap((s,i)=>s.bloecke.filter(b=>INFO[b.id]?.over).map(b=>i+1+' '+(b.a?beitrag(b.a).typ:b.k)))");ok(not o,f'alles hat Platz {o}');ok('undefined' not in g.evaluate("Z.seiten.map((_,i)=>seiteHTML(i)).join('')"),'keine Lücken im Satz')
    if BI:
        h=g.evaluate("Z.seiten.map((_,i)=>seiteHTML(i))");g.evaluate("h=>{const d=document.createElement('div');d.id='voll';d.style.cssText='position:absolute;left:0;top:0;z-index:999;background:#999;display:grid;grid-template-columns:repeat(4,794px);gap:10px;transform-origin:0 0;transform:scale(.47)';d.innerHTML=h.join('');document.body.append(d)}",h);g.set_viewport_size({'width':1536,'height':1080});g.wait_for_timeout(400);g.screenshot(path='/tmp/neu/seiten.png');g.evaluate("document.querySelector('#voll').remove()");g.set_viewport_size({'width':1536,'height':816})
    # Rechtsklick
    g.evaluate("ansicht.seite=0;allesNeu()");l=g.locator('.ovb');q=l.nth(1).bounding_box();g.mouse.click(q['x']+30,q['y']+30,button='right');ok(g.is_visible('#ctx') and g.locator('#ctx button').count()>=6,'Rechtsklick-Menü');bild('ctx')
    ids=g.evaluate("seite().bloecke.filter(b=>b.k==='beitrag').map(b=>b.id)");ok(len(ids)>1,'mehrere Felder');pos="ids=>ids.map(i=>{const b=blockVon(i).b;return[b.x,b.y]})";sel=g.evaluate("ansicht.block");an=[x for x in ids if x!=sel][0];p0=g.evaluate(pos,[sel,an]);g.click('#ctx [data-act=tauschStart]');z=g.locator(f'[data-ov="{an}"]').bounding_box();g.mouse.click(z['x']+z['width']/2,z['y']+z['height']/2);ok(g.evaluate(pos,[sel,an])==p0[::-1],'Tauschen mit …')
    # digitale Ausgabe
    g.click('.step >> nth=4');g.click('[data-act="reiterP:druck"]')
    with g.expect_download() as dl:g.click('[data-act=digital]')
    dl.value.save_as('/tmp/neu/digital.html');h=open('/tmp/neu/digital.html').read();ok('blob:' not in h and 'http' not in re.sub(r'http://www\.w3\.org\S*|base64,\S+','',h).replace('https://schule-al.github.io/',''),'digitale Ausgabe ohne fremde Adressen');v=b.new_context(viewport={'width':1366,'height':768}).new_page();v.on('pageerror',lambda e:fehler.append('digital JS '+str(e)));v.goto('file:///tmp/neu/digital.html');v.wait_for_timeout(500);v.click('#vo');v.wait_for_timeout(400);ok('2 und 3' in v.inner_text('#s'),'blättern: '+v.inner_text('#s'));bild('digital',v)
    with g.expect_download() as dl:g.click('header [data-act=speichern]')
    dl.value.save_as('/tmp/neu/g1.alzeitung')
    # Runde durch Datei: nichts geht verloren
    d=g.evaluate("s=>{const z=JSON.parse(s).z,a=sauberZeitung(klon(z)),o=[];const v=(x,y,p)=>{if(x&&y&&typeof x==='object'&&typeof y==='object'){for(const k of new Set([...Object.keys(x),...Object.keys(y)]))if(!['bildUpd','upd'].includes(k))v(x[k],y[k],p+'.'+k)}else if((x??'')!==(y??''))o.push([p,x,y])};for(const k of ['beitraege','seiten','namen','rollen','rubriken','titel','jahr'])v(z[k],a[k],k);return o.slice(0,9)}",open('/tmp/neu/g1.alzeitung').read());ok(not d,f'Speichern und Öffnen verlustfrei {d}')
    g.context.close()
    # Rollen und Lehrperson mit mehreren Geräten
    H=neu('Host',FAKE+';'+PRO);H.click('[data-act="startV:neu"]');H.fill('#nT','Gruppe Blau');[H.click('[data-act="nFrage:1"]') for _ in range(3)];H.click('[data-act="nGruppe:1"]');[H.click('[data-act="nFrage:1"]') for _ in range(4) if H.locator('[data-act="nFrage:1"]').count()];H.click('[data-act=nLos]');H.wait_for_selector('.code');code=H.inner_text('.code').strip();K=[]
    for n in ['Mia','Luan','Selin']:
        x=neu(n,FAKE+';'+PRO);x.click('[data-act="startV:mit"]');x.fill('#mC',code);x.fill('#mN',n);x.click('[data-act=mitmachen]');K.append(x)
    M,L,S=K;LP=neu('LP',FAKE+';'+PRO);LP.click('[data-act=lehrperson]');LP.wait_for_selector('#panel .code');lc=LP.inner_text('#panel .code').strip();A=[H,M,L,S,LP];pumpe(A,2.5)
    H.evaluate("allesNeu()");[H.select_option(f'[data-rolle="{i}"]',r) for i,r in enumerate(['layout','korrektur','bild'])];H.fill('#lpC',lc);H.click('[data-act=lpVerbinde]');H.click('.step >> nth=1');H.click('[data-act=starterMix]');H.locator('.bk').first.click();H.fill('#bW','Mia');H.evaluate("verteilen();allesSetzen();getan();allesNeu()");pumpe(A,4)
    ok('Layout' in M.inner_text('#mitte'),'Mia sieht ihre Rolle');ok(M.evaluate("darfSeite(Z.seiten[1])") and not L.evaluate("darfSeite(Z.seiten[1])"),'nur Layout darf gestalten')
    M.click('.step >> nth=2');M.fill('.gt','Neue Bäume');M.fill('#sgenau','Wir haben zwölf Bäume gepflanzt. Alle halfen mit.');pumpe(A,1.5);M.click('.step >> nth=3');M.click('[data-act="seite:1"]');M.click('[data-act="vorlage:4"]');pumpe(A,1.5);ok(H.evaluate("JSON.stringify(Z.seiten[1].bloecke.map(b=>[b.x,b.y,b.w]))")==M.evaluate("JSON.stringify(Z.seiten[1].bloecke.map(b=>[b.x,b.y,b.w]))"),'Layout kommt an')
    L.click('.step >> nth=4');L.click('[data-act="reiterP:lesen"]');L.locator('.lz',has_text='Neue Bäume').click();L.click('[data-act=geprueft]');pumpe(A,1.5);ok(H.evaluate("Z.beitraege[0].status")=='geprueft' and M.evaluate("Z.beitraege.find(a=>a.titel==='Neue Bäume').status")=='geprueft','Korrektorat markiert als geprüft')
    M.click('.step >> nth=2');M.locator('.lz',has_text='Neue Bäume').click();S.click('.step >> nth=2');S.locator('.lz',has_text='Neue Bäume').click();S.click('[data-act="reiterS:bild"]')
    with S.expect_file_chooser() as fc:S.click('#panel [data-act="bild:a"]')
    fc.value.set_files('/tmp/neu/szene.png');S.wait_for_timeout(500);M.fill('#sfolgen','Gleichzeitig getippt.');pumpe(A,3);a=H.evaluate("Z.beitraege[0]");ok(a['bild'] and a['teile'].get('folgen')=='Gleichzeitig getippt.','Bildredaktion und Text gleichzeitig, nichts geht verloren');ok(M.evaluate("!!beitrag(ansicht.beitrag).bild"),'Bild auch bei Mia')
    pumpe(A,3);ok(LP.locator('.lpk',has_text='Gruppe Blau').count()==1,'Lehrperson sieht die Gruppe');bild('lp1',LP);LP.locator('.lpk [data-act^=lpOeffne]').first.click();LP.wait_for_timeout(400);LP.locator('.lz',has_text='Neue Bäume').click();ok('zwölf Bäume' in LP.inner_text('#leseText'),'Lehrperson liest den Text');bild('lp2',LP);LP.click('[data-act="kart:tipp"]');LP.fill('#kText','Schreibt noch, wer mitgeholfen hat.');LP.click('[data-act=kommSenden]');pumpe(A,2.5);ok(any('Lehrperson'==k['von'] for k in M.evaluate("Z.komm")),'Rückmeldung der Lehrperson kommt bei Mia an')
    ok(LP.evaluate("!darf(Z.beitraege[0])&&!darfSeite(Z.seiten[0])"),'Lehrperson-Ansicht verändert nichts');LP.click('#netzBtn');LP.wait_for_selector('.lpg')
    with H.expect_download() as dl:H.click('header [data-act=speichern]')
    dl.value.save_as('/tmp/neu/g2.alzeitung')
    with LP.expect_file_chooser() as fc:LP.click('[data-act=klasseDateien]')
    fc.value.set_files(['/tmp/neu/g1.alzeitung','/tmp/neu/g2.alzeitung']);LP.wait_for_selector('.ov',timeout=30000);LP.wait_for_timeout(3000);o=LP.evaluate("[Z.beitraege.length,Z.seiten.length,Z.beitraege.every(a=>kette(a.id).length>0),Z.seiten.flatMap(s=>s.bloecke).filter(b=>INFO[b.id]?.over>0).length,Z.titel]");ok(o[0]>14 and o[2] and o[1]%4==0,f'Klassenzeitung {o}');bild('klasse',LP)
    b.close()
print('\nFEHLER' if fehler else '\nALLES OK',*fehler,sep='\n');sys.exit(bool(fehler))
