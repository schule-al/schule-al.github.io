# Prüft den Satz: alle Stile und Formate mit der Beispielzeitung, kein Text ohne Platz. Mit --bilder werden Seitenbilder nach /tmp/satz geschrieben.
import sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BI='--bilder' in sys.argv;os.makedirs('/tmp/satz',exist_ok=True);fehler=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=b.new_page(viewport={'width':1600,'height':1600});g.on('pageerror',lambda e:fehler.append(str(e)))
    g.add_init_script("localStorage.getItem('alzeitung.tour')||(localStorage.setItem('alzeitung.tour','true'),localStorage.setItem('alzeitung.modus','\"profi\"'))");g.goto('file://'+R+'/dist/AL-Zeitung.html');g.click('[data-act=beispiel]');g.wait_for_selector('.ov',timeout=60000)
    for f in ['falt','a3','wand']:
        for st in ['klassisch','boulevard','modern','nostalgie','magazin']:
            r=g.evaluate("""async([f,st])=>{const t=performance.now();Z.format=f;Z.stil=st;const n=FORMATE[f].seiten[0]*(f==='a3'?2:1);while(Z.seiten.length<n)Z.seiten.push(neueSeite());Z.seiten.splice(n);Z.seiten.forEach(s=>s.bloecke=[]);Z.beitraege.forEach(a=>{a.seite=null;a.haupt=false});
              if(f==='wand')Z.beitraege.forEach(a=>{if(!['bericht','umfrage','kurz','comic','sudoku','sport'].includes(a.typ))a.seite='x'});ansicht.block=null;ansicht.seite=0;await schriftenBereit();satzLeeren();const alle=Z.beitraege;if(f==='wand')Z.beitraege=alle.filter(a=>a.seite!=='x');const v=verteilen();allesSetzen();Z.seiten.forEach((_,i)=>seiteHTML(i));
              const out=Z.seiten.flatMap((s,i)=>s.bloecke.filter(b=>INFO[b.id]?.over).map(b=>`S${i+1} ${b.a?beitrag(b.a).typ:b.k} ${INFO[b.id].over}`));const kr=Z.seiten.reduce((n,s)=>n+kreuzungen(s).size,0);const html=Z.seiten.map((_,i)=>seiteHTML(i));Z.beitraege=alle;return{voll:v.voll.toFixed(2),out,kr,ms:Math.round(performance.now()-t),html}}""",[f,st])
            print(f,st,'Füllung',r['voll'],'überfüllt',r['out'],'Überdeckung',r['kr'],r['ms'],'ms')
            if r['kr']:fehler.append('Überdeckung '+f+st)
            if BI:
                g.evaluate("""([h,w])=>{document.querySelector('#voll')?.remove();const d=document.createElement('div');d.id='voll';d.style.cssText='position:fixed;left:0;top:0;z-index:999;background:#999;display:flex;gap:10px;transform-origin:0 0;transform:scale('+1580/(h.length*w+30)+');width:'+(h.length*w+30)+'px';d.innerHTML=h.join('');document.body.append(d)}""",[r['html'],{'falt':794,'a3':1123,'wand':1587}[f]]);g.wait_for_timeout(150);g.locator('#voll').screenshot(path=f'/tmp/satz/{f}-{st}.png');g.evaluate("document.querySelector('#voll').remove()")
    b.close()
print('FEHLER' if fehler else 'OK',fehler[:4]);sys.exit(bool(fehler))
