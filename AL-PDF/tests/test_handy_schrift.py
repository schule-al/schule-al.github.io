"""Handyansicht mit Finger (tippen, schieben, zwei Finger) und Basisschrift selber laden. Argumente: Fotoordner, Schriftdatei, Ordner für Bilder."""
import sys,glob,os,io
from playwright.sync_api import sync_playwright
import ohne_tour
APP='file://'+os.path.dirname(os.path.abspath(__file__))+'/../dist/AL-PDF.html';F=sorted(glob.glob(sys.argv[1]+'/Foto*.jpg'));AUS=sys.argv[3]
def ok(n,b,x=''): print('OK  ' if b else 'FEHLER',n,x)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');m=b.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True,device_scale_factor=2);g=m.new_page();g.on('pageerror',lambda e:ok('JS '+str(e)[:300],False));netz=[];g.on('request',lambda r:r.url.startswith('http') and netz.append(r.url))
    g.goto(APP);g.wait_for_selector('.los button');g.wait_for_timeout(300);g.screenshot(path=AUS+'/h1.png');ok('Ersatzschrift',g.evaluate('basisDa')=='ersatz')
    g.tap('[data-do=einstellungen]');g.wait_for_selector('[data-schrift]')
    with g.expect_file_chooser() as fc: g.tap('[data-schrift]')
    fc.value.set_files(sys.argv[2]);g.wait_for_timeout(1500);ok('Basisschrift geladen',g.evaluate('basisDa')=='geladen');g.reload();g.wait_for_selector('.los button');g.wait_for_timeout(300);ok('bleibt nach Neustart',g.evaluate('basisDa')=='geladen')
    g.tap('[data-do=bilderneu]');g.wait_for_timeout(300);g.screenshot(path=AUS+'/h2.png');g.tap('dialog .haupt');g.wait_for_selector('.feld')
    with g.expect_file_chooser() as fc: g.tap('[data-do=fotoladen]')
    fc.value.set_files(F[:4]);g.wait_for_selector('.fstreifen');g.screenshot(path=AUS+'/h3.png');g.tap('dialog .haupt');g.wait_for_timeout(1000);g.screenshot(path=AUS+'/h4.png')
    g.tap('.feld >> nth=1');g.wait_for_selector('.feldrand');g.wait_for_timeout(500);g.screenshot(path=AUS+'/h5.png')
    c=m.new_cdp_session(g);q=g.locator('.feldrand').bounding_box();x,y=q['x']+q['width']/2,q['y']+q['height']/2
    def T(t,*pt): c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':a,'y':d,'id':i} for i,(a,d) in enumerate(pt)]})
    T('touchStart',(x,y));[T('touchMove',(x+i*5,y)) for i in range(1,9)];T('touchEnd');ok('Finger schiebt',g.evaluate('fFeld().b.ox')>5,g.evaluate('fFeld().b.ox'));z=g.evaluate('fFeld().b.z')
    T('touchStart',(x-30,y));T('touchStart',(x-30,y),(x+30,y));[T('touchMove',(x-30-i*4,y),(x+30+i*4,y)) for i in range(1,9)];T('touchEnd');ok('Zwei Finger vergrössern',g.evaluate('fFeld().b.z')>z*1.5,g.evaluate('fFeld().b.z'));ok('Seite zoomt nicht mit',g.evaluate('visualViewport.scale')==1)
    g.tap('[data-do=czu]');g.wait_for_timeout(300);g.evaluate("D.extra.kopf={links:'Mia Jäger',rechts:'26. Dezember'};D.pages[0].marks.push({id:uid(),t:'text',x:60,y:700,w:400,s:30,font:'Basis',c:'#1b1b1b',str:'Füchse grüssen süss',lines:['Füchse grüssen süss']})")
    raw=bytes(g.evaluate("bauePDF(D.pages).then(b=>Array.from(b))"));open(AUS+'/h.pdf','wb').write(raw);os.system(f'pdftoppm -r 70 -png {AUS}/h.pdf {AUS}/hpdf; pdffonts {AUS}/h.pdf; pdfimages -list {AUS}/h.pdf; pdftotext {AUS}/h.pdf - | head -5')
    c2=g.evaluate("seiteBild(D.pages[0],0,1).then(c=>c.toDataURL())");import base64;open(AUS+'/hcanvas.png','wb').write(base64.b64decode(c2.split(',')[1]));ok('Kein Netzzugriff',not netz,netz)
    b.close()
