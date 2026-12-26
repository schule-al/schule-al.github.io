"""Scan verbessern: künstlich verzerrte und beschattete Fotos eines Arbeitsblatts. Argument: Ordner für Bilder"""
import sys,os,io,subprocess
import numpy as np,cv2
from playwright.sync_api import sync_playwright
import ohne_tour
APP='file://'+os.path.dirname(os.path.abspath(__file__))+'/../dist/AL-PDF.html';T=sys.argv[1];os.makedirs(T,exist_ok=True);fehler=[]
def ok(n,b,x=''): print('OK  ' if b else 'FEHLER',n,x);b or fehler.append(n)
rng=np.random.default_rng(3)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');g=b.new_page(viewport={'width':1366,'height':768});g.on('pageerror',lambda e:ok('JS '+str(e)[:300],False))
    g.goto(APP);g.wait_for_selector('.los button');g.click('[data-do=beispiel]');g.wait_for_selector('.ff');open(T+'/o.pdf','wb').write(bytes(g.evaluate("bauePDF(D.pages).then(b=>Array.from(b))")));subprocess.run(['pdftoppm','-r','150','-png',T+'/o.pdf',T+'/o']);O=cv2.imread(T+'/o-1.png');h,w=O.shape[:2]
    # 1: Handyfoto auf dunklem Tisch, perspektivisch, Schatten
    W,H=3000,4000;Z=np.float32([[420,520],[2600,380],[2790,3500],[250,3680]]);M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),Z);tisch=np.full((H,W,3),(48,62,84),np.uint8);tisch=np.clip(tisch+rng.normal(0,7,(H,W,1)),0,255).astype(np.uint8);warp=cv2.warpPerspective(O,M,(W,H));mask=cv2.warpPerspective(np.full((h,w),255,np.uint8),M,(W,H));f=tisch.copy();f[mask>0]=(warp[mask>0]*np.array([.80,.88,.93])).astype(np.uint8)
    yy,xx=np.mgrid[0:H,0:W];li=(1-.35*xx/W-.15*yy/H);li[(xx+yy*.4)>3300]*=.72;li=cv2.GaussianBlur(li.astype(np.float32),(0,0),40);f=np.clip(f*li[...,None]+rng.normal(0,3,(H,W,1)),0,255).astype(np.uint8);cv2.imwrite(T+'/s1.jpg',f,[1,88])
    # 2: Flachbettscan 3.4 Grad schief, graues Papier
    R=cv2.getRotationMatrix2D((w/2,h/2),-3.4,1);s=cv2.warpAffine(O,R,(w,h),borderValue=(255,255,255));s=(s*.86).astype(np.uint8);cv2.imwrite(T+'/s2.jpg',s,[1,90])
    # 3: gerade und sauber: darf nicht schlechter werden
    cv2.imwrite(T+'/s3.jpg',O,[1,92])
    g.click('.marke');g.wait_for_selector('.buch')
    with g.expect_file_chooser() as fc: g.click('.los [data-do=kleben]')
    fc.value.set_files([T+f'/s{i}.jpg' for i in(1,2,3)]);g.wait_for_selector('.blatt');g.wait_for_timeout(1500)
    e=g.evaluate("(async()=>{const o=[];for(const P of D.pages)o.push(papierEcken(await scanQuelle(P)));return o})()");d=[np.hypot((a[0]*W-z[0]),(a[1]*H-z[1])) for a,z in zip(e[0]['q'],Z)];ok('Blatt gefunden',e[0]['art']=='papier' and max(d)<60,[round(float(x)) for x in d]);ok('Schiefe erkannt',e[1]['art']=='schief' and abs(abs(e[1]['w'])-3.4)<.35,e[1].get('w'));ok('Gerades bleibt',e[2]['art']=='ganz',e[2])
    g.click('[data-modus=extras]');g.click('.extra[data-do=scan]');g.wait_for_selector('.vier');g.wait_for_timeout(1500);g.screenshot(path=T+'/dialog.png');i=g.locator('.vier i').nth(1).bounding_box();g.mouse.move(i['x']+13,i['y']+13);g.mouse.down();g.mouse.move(i['x']-20,i['y']+40,steps=3);g.mouse.up();q=g.evaluate("1");g.mouse.move(i['x']-20,i['y']+40);g.mouse.down();g.mouse.move(i['x']+13,i['y']+13,steps=3);g.mouse.up();g.select_option('dialog [name=z]','alle');g.click('dialog .haupt');g.get_by_text('3 Seiten verbessert').wait_for(timeout=60000)
    ok('alle A4',g.evaluate("D.pages.every(P=>P.bild&&Math.abs(P.bild[2]-P.w)<9&&Math.abs(P.bild[3]-P.h)<9)"),g.evaluate("D.pages.map(P=>P.bild.map(Math.round))"))
    for k in range(3):
        c=cv2.imdecode(np.frombuffer(bytes(g.evaluate(f"seiteBild(D.pages[{k}],{k},150/72).then(c=>alsBytes(c)).then(b=>Array.from(b))")),np.uint8),1);cv2.imwrite(T+f'/r{k+1}.png',c);c=cv2.resize(c,(w,h));gr=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY);og=cv2.cvtColor(O,cv2.COLOR_BGR2GRAY)
        weiss=np.median(gr[og>250]);dunkel=np.percentile(gr[cv2.erode(og,np.ones((3,3)))<90],15);sh=cv2.phaseCorrelate(np.float32(255-og),np.float32(255-gr))[0];ok(f'Foto {k+1}: Papier weiss, Schrift dunkel, am Platz',weiss>=250 and dunkel<130 and max(map(abs,sh))<14,f'weiss {weiss}, dunkel {dunkel:.0f}, Versatz {sh[0]:.1f}/{sh[1]:.1f}')
    g.click('[data-modus=lesen]');g.wait_for_timeout(300);g.click('[data-do=undo]');g.wait_for_timeout(300);ok('Rückgängig',g.evaluate("D.pages[0].src")!=None and g.evaluate("D.pages[0].bild[2]/D.pages[0].bild[3]")>.74);g.click('[data-do=redo]')
    g.click('[data-modus=extras]');g.click('[data-do=ocr]');g.click('dialog .haupt');g.get_by_text('erkannt.').wait_for(timeout=150000);t=g.evaluate("seitenText(D.pages[0])");ok('Text danach lesbar','Montagmorgen sieht Lena' in t and 'verschwindet im Wald' in t,t[:120]);b.close()
print('FEHLER:',fehler) if fehler else print('Alles in Ordnung');sys.exit(bool(fehler))
