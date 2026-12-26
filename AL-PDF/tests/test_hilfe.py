"""Hilfe-Modus: Jeder sichtbare Knopf, jedes Feld und jede Auswahl muss eine Erklärung haben. Argument: Fotoordner"""
import sys,glob,os
from playwright.sync_api import sync_playwright
import ohne_tour
APP='file://'+os.path.dirname(os.path.abspath(__file__))+'/../dist/AL-PDF.html';F=sorted(glob.glob(sys.argv[1]+'/Foto*.jpg'))[:4];schlecht=set();n=0
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']);g=b.new_page(viewport={'width':1366,'height':768});g.on('pageerror',lambda e:schlecht.add('JS '+str(e)[:200]))
    def pruef(wo):
        global n
        r=g.evaluate("""()=>{const t=[...document.querySelectorAll('button,input,select,textarea,.kachel')].filter(e=>e.offsetParent&&!e.closest('dialog')&&!e.matches('.ff'));
          return t.map(e=>{const h=helpFind(e);return[h&&!(h.n.matches('.blatt')&&!e.closest('.blatt'))?h.t:null,(e.dataset.do||e.dataset.wz||e.id||e.className)+' '+(e.getAttribute('aria-label')||e.textContent).trim().slice(0,30)]})}""")
        n+=len(r);[schlecht.add(f'{wo}: {x[1]}') for x in r if not x[0]];print(f'{wo}: {len(r)}')
    g.goto(APP);g.wait_for_selector('.los button');pruef('Start');g.click('[data-do=beispiel]');g.wait_for_selector('.ff');pruef('Lesen')
    g.evaluate("(async()=>{treffer=await finde(/Fuchs/g);trefferNr=0;leiste()})()");g.wait_for_timeout(400);pruef('Suche');g.evaluate("treffer=[];leiste()");g.click('[data-do=vorlesen]');g.wait_for_timeout(500);pruef('Vorlesen');g.evaluate('vlEnde()')
    g.click('[data-modus=malen]')
    for w in ['waehlen','stift','marker','radierer','text','zettel','stempel','eimer','form','bild','name','aendern','decken','messen']+['korr']:
        g.evaluate(f"wz='{w}';auswahl=null;leiste()");pruef('Malen '+w)
    for k in ['punkte','total','text']: g.evaluate(f"wz='korr';korr='{k}';leiste()");pruef('Korrigieren '+k)
    g.evaluate("aendern(()=>{D.pages[0].marks.push({id:'q',t:'text',x:60,y:60,w:200,s:20,font:'Basis',c:'#1b1b1b',str:'a',lines:['a']})});wz='waehlen';auswahl={P:D.pages[0].id,m:'q'};leiste()");pruef('Malen Auswahl')
    g.click('[data-modus=seiten]');pruef('Seiten');g.click('.kachel >> nth=0');pruef('Seiten eine');g.click('.kachel >> nth=1');pruef('Seiten zwei');g.click('.kachel >> nth=0',button='right');pruef('Menü Seite');g.keyboard.press('Escape');g.evaluate("gewaehlt.clear();modeWechsel('malen');wz='waehlen';auswahl={P:D.pages[0].id,m:'q'};neuMalen();leiste();T.mfarben()");g.wait_for_timeout(250);pruef('Objekt-Leiste');g.click('[data-do=mehr]');pruef('Menü Mehr');g.keyboard.press('Escape');g.click('[data-modus=extras]');pruef('Extras');g.click('[data-modus=bilder]');pruef('Bilder ohne Fotoseite')
    g.click('.marke');g.wait_for_selector('.buch');pruef('Start mit Arbeiten');g.click('[data-buch] >> nth=0');pruef('Menü Arbeit');g.keyboard.press('Escape');g.click('[data-do=bilderneu]');g.click('dialog .haupt');g.wait_for_selector('.feld');pruef('Bilder leer')
    with g.expect_file_chooser() as fc: g.click('[data-do=fotoladen]')
    fc.value.set_files(F);g.wait_for_selector('.fstreifen');g.click('label:has([value=einzeln])');g.click('dialog .haupt');g.wait_for_selector('.feldrand');pruef('Einzeln');g.click('[data-do=czu]');g.click('.feld >> nth=0');g.wait_for_selector('.feldrand');pruef('Ausschnitt');g.click('[data-do=czu]');g.click('[data-do=fmod]');pruef('Felder');g.locator('.feld').nth(1).click();pruef('Feld gewählt')
    # Fenster: jedes Feld und jeder Knopf darin
    def fenster(wo,auf,vor=None):
        global n
        auf();g.wait_for_selector('dialog[open]');g.wait_for_timeout(250);g.evaluate("document.querySelectorAll('dialog details').forEach(d=>d.open=true)")
        r=g.evaluate('''()=>[...document.querySelectorAll('dialog button,dialog input,dialog select,dialog textarea,dialog canvas,dialog summary')].filter(e=>e.offsetParent).map(e=>{const h=helpFind(e);return[h&&h.d?h.t:null,(e.name||e.className||e.tagName)+' '+(e.closest('label')||e).textContent.trim().slice(0,30)]})''')
        n+=len(r);[schlecht.add(f'Fenster {wo}: {x[1]}') for x in r if not x[0]];print(f'Fenster {wo}: {len(r)}');g.evaluate("document.querySelector('dialog').close()");g.wait_for_timeout(120)
    ev=lambda js:(lambda:g.evaluate('()=>{'+js+'}'))
    g.click('.marke');g.wait_for_selector('.buch');fenster('Einstellungen',ev('einstellungen()'));fenster('So geht es',ev('hilfe()'));fenster('Lehrpersonen',ev('ueber()'));fenster('Alles weg',ev('T.allesweg()'));g.evaluate("docAendern(imRegal()[0].id,x=>x.weg=Date.now()-1e6).then(startseite)");g.wait_for_timeout(500);pruef('Start mit Papierkorb');fenster('Papierkorb',ev('papierkorb()'));g.evaluate("docAendern(imKorb()[0].id,x=>delete x.weg).then(startseite)");g.wait_for_timeout(500);fenster('Neues Blatt',ev('neuesHeft()'))
    g.click('[data-do=beispiel]');g.wait_for_selector('.ff')
    for k in ['fertig','standinfo','sichern','suchen','kopieren','zahlen','kopfzeile','papier','wasser','geheim','klasse','aufteilen','zuschneiden','stempelwahl','fotoseite']: fenster(k,ev(f"T['{k}']()"))
    g.evaluate("D.extra.zahlen={art:'nur',wo:'m'};D.pages.push(leerSeite('leer'));gewaehlt.add(D.pages[0].id);alles()");fenster('Zahlen da',ev('T.zahlen()'));fenster('Wohin',ev('T.wohin()'));fenster('Unterschrift',ev('unterschrift([...views.values()][0],50,50)'))
    g.evaluate("(async()=>{const c=await seiteBild(D.pages[0],0,1),f=new File([await alsBytes(c)],'x.png',{type:'image/png'}),s={},p=await dateiLesen(f,s);Object.assign(D.srcs,s);D.pages.push(...p,...(await dateiLesen(f,s)));Object.assign(D.srcs,s);alles()})()");g.wait_for_timeout(500);fenster('Scan',ev('scanVerbessern()'));fenster('Kamera',ev('modeWechsel("bilder");kamera()'));
    g.evaluate("aendern(()=>D.pages.push(fotoSeite(wahlFelder({q:'0',a:'a4',rand:10,abst:5,form:'frei'}))))");fenster('Vorlage sichern',ev('T.fvorlage()'))
    g.evaluate("(async()=>{const c=leinwand(300,200);window.__f=new File([await alsBytes(c)],'y.png',{type:'image/png'})})()");g.wait_for_timeout(200);fenster('Fotos einfügen',ev('fotosLaden([window.__f])'))
    # wirklich im Hilfe-Modus: auch gesperrte Knöpfe erklären sich
    g.click('.marke');g.wait_for_selector('.buch');g.click('.buch button');g.wait_for_timeout(600);g.click('[data-modus=seiten]');g.click('.kachel >> nth=0');g.click('#helpBtn');q=g.locator('[data-do=links]').bounding_box();g.mouse.click(q['x']+20,q['y']+20);g.wait_for_timeout(150)
    t=g.inner_text('#helpTip');print('Tipp:',t.replace('\n',' / '));'Viertel' in t or schlecht.add('Hilfe bei gesperrtem Knopf fehlt');b.close()
print(n,'Stellen geprüft');print('FEHLER' if schlecht else 'Alles erklärt',*sorted(schlecht),sep='\n  ');sys.exit(bool(schlecht))
