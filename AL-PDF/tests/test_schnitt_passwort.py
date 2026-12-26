"""Seiten zuschneiden und Passwortschutz: Bildschirm und PDF müssen gleich aussehen. Argument: Fotoordner"""
import sys,glob,os,io,base64,subprocess,tempfile
from playwright.sync_api import sync_playwright
import ohne_tour
import pikepdf
from PIL import Image,ImageChops,ImageFilter
APP='file://'+os.path.dirname(os.path.abspath(__file__))+'/../dist/AL-PDF.html';T=tempfile.mkdtemp();print(T);fehler=[]
def ok(n,b,x=''): print('OK  ' if b else 'FEHLER',n,x);b or fehler.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');g=b.new_page(viewport={'width':1366,'height':768});g.on('pageerror',lambda e:ok('JS '+str(e)[:300],False));g.on('console',lambda m:m.type=='warning' and print('  warn',m.text[:200]))
    B=lambda js:bytes(g.evaluate(f"({js}).then(b=>Array.from(b))"))
    def gleich(name,js="D.pages"):
        raw=B(f"bauePDF({js})");open(f'{T}/x.pdf','wb').write(raw);subprocess.run(['pdftoppm','-cropbox','-r','72','-png',f'{T}/x.pdf',f'{T}/x'],stderr=subprocess.DEVNULL);fs=sorted(glob.glob(f'{T}/x-*.png'));n=g.evaluate(f"{js}.length")
        for i in range(n):
            c=Image.open(io.BytesIO(base64.b64decode(g.evaluate(f"seiteBild({js}[{i}],D.pages.indexOf({js}[{i}]),1).then(c=>c.toDataURL())").split(',')[1]))).convert('L');a=Image.open(fs[i]).convert('L')
            gr=abs(a.width-c.width)<=2 and abs(a.height-c.height)<=2;a=a.resize(c.size);d=ImageChops.difference(a.filter(ImageFilter.GaussianBlur(3)),c.filter(ImageFilter.GaussianBlur(3)));h=d.histogram();w=sum(h[40:])/sum(h)*100
            if w>1 or not gr: a.save(f'{T}/{name}-{i}-pdf.png');c.save(f'{T}/{name}-{i}-app.png')
            ok(f'{name} Seite {i+1}',gr and w<1,f'{w:.2f}% anders, {c.size}')
        for f in fs: os.rename(f,f.replace('/x-','/alt-'))
        return raw
    g.goto(APP);g.wait_for_selector('.los button');g.click('[data-do=beispiel]');g.wait_for_selector('.ff');g.fill('.ff >> nth=0','Mia');g.wait_for_timeout(300)
    # gedrehtes Original (/Rotate 90 und 270) dazuladen
    d=pikepdf.open(io.BytesIO(B("bauePDF(D.pages)")));d.pages[0].Rotate=90;d.pages[1].Rotate=270;d.pages[1].CropBox=[30,40,560,800];o=io.BytesIO();d.save(o)
    g.evaluate("""async s=>{const srcs={},f=new File([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],'dreh.pdf'),p=await dateiLesen(f,srcs);Object.assign(D.srcs,srcs);aendern(()=>{D.pages.push(...p,leerSeite('haeuschen'),leerSeite('woche'));D.pages.push({...structuredClone(D.pages[0]),id:uid(),rot:90},{...structuredClone(D.pages[2]),id:uid(),rot:180});
      D.pages.forEach(P=>P.marks.push({id:uid(),t:'stamp',k:'stern',x:P.w*.4,y:P.h*.4,s:60,c:'#e8384f'},{id:uid(),t:'text',x:P.w*.3,y:P.h*.3,w:200,s:22,font:'Basis',c:'#1b1b1b',str:'Hallo',lines:['Hallo']}))})}""",base64.b64encode(o.getvalue()).decode())
    gleich('vorher');vor=g.evaluate("JSON.stringify(D.pages)")
    g.click('[data-modus=seiten]');g.click('.kachel >> nth=0');g.click('[data-do=zuschneiden]:not(.extra)');g.wait_for_selector('.srahmen');g.wait_for_timeout(300)
    i=g.locator('.srahmen i').nth(0).bounding_box();g.mouse.move(i['x']+10,i['y']+10);g.mouse.down();s=g.locator('.sbild').bounding_box();g.mouse.move(s['x']+s['width']*.12,s['y']+s['height']*.06,steps=4);g.mouse.up()
    i=g.locator('.srahmen i').nth(4).bounding_box();g.mouse.move(i['x']+10,i['y']+10);g.mouse.down();g.mouse.move(s['x']+s['width']*.8,s['y']+s['height']*.62,steps=4);g.mouse.up();g.screenshot(path=T+'/dialog.png');g.select_option('[name=z]','alle');g.click('dialog .haupt');g.wait_for_timeout(500)
    ok('alle Seiten kleiner',g.evaluate("D.pages.every(P=>P.ab&&P.w<P.voll[0]*.75)"));raw=gleich('geschnitten');g.screenshot(path=T+'/seiten.png')
    t=g.evaluate("seitenText(D.pages[0])");ok('Text nur vom sichtbaren Teil','Fuchs' in t and 'Gartenweg' not in t)
    g.click('[data-modus=lesen]');g.wait_for_timeout(700);ok('Formularfeld sitzt',g.locator('.ff').first.input_value()=='Mia');g.screenshot(path=T+'/lesen.png')
    raw=B("(D.pages[0].hart=true,bauePDF([D.pages[0]]))");open(T+'/h.pdf','wb').write(raw);x=subprocess.run(['pdftotext',T+'/h.pdf','-'],capture_output=True,text=True).stdout;ok('Weggeschnittenes wirklich weg','Gartenweg' not in x and 'Fuchs' in x);g.evaluate("delete D.pages[0].hart")
    g.evaluate("D.pages.forEach(P=>seiteVersetzen(P,-P.ab[0],-P.ab[1],...P.voll));alles()");gleich('wieder ganz');
    g.evaluate("D.pages[0].ab||null") is None and ok('Zurücksetzen räumt auf',True)
    # Fotoseite
    r=g.evaluate("inhaltsRand&&(async()=>{const c=await seiteBild(D.pages[0],0,1);return inhaltsRand(c,D.pages[0].w,D.pages[0].h)})()");ok('weisser Rand gefunden',r[0]>.05 and r[1]>.02 and r[3]<.9,[round(q,2) for q in r])
    # Passwort
    for pw in ['igel','Füchse & Bären 7','x'*32]:
        raw=B("bauePDF(D.pages.slice(0,2)).then(b=>schuetzen(b,%r))"%pw);
        try: pikepdf.open(io.BytesIO(raw));zu=False
        except pikepdf.PasswordError: zu=True
        q=pikepdf.open(io.BytesIO(raw),password=pw);open(T+'/pw.pdf','wb').write(raw);x=subprocess.run(['pdftotext','-upw',pw,T+'/pw.pdf','-'],capture_output=True,text=True).stdout
        ok('Passwort «'+pw[:16]+'»',zu and len(q.pages)==2 and 'Fuchs' in x and b'Fuchs' not in raw,f'R{q.encryption.R} {q.encryption.bits} Bit')
    subprocess.run(['pdftoppm','-r','40','-upw','x'*32,'-png',T+'/pw.pdf',T+'/pw'])
    # geschütztes PDF in der App öffnen, ausfüllen, wieder sichern
    raw=B("bauePDF(D.pages.slice(0,2)).then(b=>schuetzen(b,'igel'))");open(T+'/zu.pdf','wb').write(raw);g.click('.marke');g.wait_for_selector('.buch')
    with g.expect_file_chooser() as fc: g.click('.los [data-do=oeffnen]')
    fc.value.set_files(T+'/zu.pdf');g.wait_for_selector('dialog [name=pw]');g.evaluate("document.querySelectorAll('dialog details').forEach(d=>d.open=true)"); g.fill('dialog [name=pw]','falsch');g.click('dialog .haupt');g.wait_for_timeout(500);ok('falsches Passwort abgewiesen','nicht das richtige' in g.inner_text('dialog'));g.evaluate("document.querySelectorAll('dialog details').forEach(d=>d.open=true)"); g.fill('dialog [name=pw]','igel');g.click('dialog .haupt');g.wait_for_timeout(1500);ok('App öffnet geschütztes PDF',g.evaluate("D?.pages.length")==2);gleich('geschütztes neu')
    x=subprocess.run(['pdfimages','-list',T+'/x.pdf'],capture_output=True,text=True).stdout;ok('bleibt scharf (kein Bild)',x.count('\n')<=2)
    # über den Dialog sichern
    g.click('[data-do=sichern]');g.evaluate("document.querySelectorAll('dialog details').forEach(d=>d.open=true)"); g.fill('dialog [name=pw]','igel');g.screenshot(path=T+'/sichern.png')
    with g.expect_download(timeout=60000) as dl: g.click('dialog .haupt')
    dl.value.save_as(T+'/dl.pdf');ok('Download geschützt',len(pikepdf.open(T+'/dl.pdf',password='igel').pages)==2)
    # Word hineinziehen
    g.evaluate("(()=>{const t=new DataTransfer();t.items.add(new File(['x'],'Brief.docx'));dispatchEvent(new DragEvent('drop',{dataTransfer:t,bubbles:true,cancelable:true}))})()");g.wait_for_timeout(500);ok('Word-Hinweis','als PDF speichern' in g.inner_text('#toast'),g.inner_text('#toast'))
    b.close()
print('FEHLER:',fehler) if fehler else print('Alles in Ordnung');sys.exit(bool(fehler))
