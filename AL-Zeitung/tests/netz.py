# Redaktion mit mehreren Geräten: ein Host und fünf Kinder über einen nachgebauten Verbindungsdienst (kein Internet nötig).
import sys,os,time
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D='file://'+R+'/dist/AL-Zeitung.html';fehler=[]
FAKE="""(()=>{const Q=window.__raus=[];const peers={};class E{constructor(){this.h={}}on(e,f){(this.h[e]=this.h[e]||[]).push(f)}emit(e,d){(this.h[e]||[]).forEach(f=>f(d))}}
class C extends E{constructor(p,ziel,cid){super();this.p=p;this.ziel=ziel;this.cid=cid}send(d){Q.push({an:this.ziel,cid:this.cid,t:'d',d:JSON.parse(JSON.stringify(d))})}close(){if(this.zu)return;this.zu=1;Q.push({an:this.ziel,cid:this.cid,t:'x'});setTimeout(()=>this.emit('close'),5)}}
class P extends E{constructor(id){super();this.id=id||'k'+Math.random().toString(36).slice(2);this.c={};peers[this.id]=this;Q.push({t:'an',id:this.id});setTimeout(()=>this.emit('open',this.id),30)}connect(z){const c=new C(this,z,'c'+Math.random().toString(36).slice(2));this.c[c.cid]=c;Q.push({an:z,von:this.id,cid:c.cid,t:'v'});return c}destroy(){if(this.destroyed)return;this.destroyed=true;Object.values(this.c).forEach(c=>c.close());Q.push({t:'aus',id:this.id});delete peers[this.id]}reconnect(){}}
window.__rein=m=>{const p=peers[m.an];if(!p)return;if(m.t==='v'){const c=new C(p,m.von,m.cid);p.c[m.cid]=c;p.emit('connection',c);window.__raus.push({an:m.von,cid:m.cid,t:'o'})}else if(m.t==='f')p.emit('error',{type:'peer-unavailable'});else{const c=p.c[m.cid];if(!c)return;if(m.t==='o')c.emit('open');if(m.t==='d')c.emit('data',m.d);if(m.t==='x'&&!c.zu){c.zu=1;c.emit('close')}}};
Object.defineProperty(window,'Peer',{get:()=>P,set(){},configurable:true})})()"""
wo={};verkehr=[]
def ok(b,t):
    print('ok  ' if b else 'FEHLT',t)
    if not b:fehler.append(t)
def pumpe(seiten,sek=1.5):
    ende=time.time()+sek
    while time.time()<ende:
        for g in seiten:
            for m in g.evaluate("window.__raus?window.__raus.splice(0):[]"):
                if m['t']=='an':wo[m['id']]=g
                elif m['t']=='aus':wo.pop(m['id'],None)
                else:
                    if m['t']=='d':verkehr.append(m['d'])
                    z=wo.get(m['an'])
                    if z:z.evaluate("m=>window.__rein(m)",m)
                    elif m['t']=='v':g.evaluate("m=>window.__rein(m)",{'an':m['von'],'t':'f'})
        seiten[0].wait_for_timeout(15)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def neu(n):
        c=b.new_context(viewport={'width':1536,'height':816});c.add_init_script(FAKE);c.add_init_script("localStorage.getItem('alzeitung.tour')||(localStorage.setItem('alzeitung.tour','true'),localStorage.setItem('alzeitung.modus','\"profi\"'))");g=c.new_page();g.on('pageerror',lambda e:fehler.append(n+' JS: '+str(e)+(e.stack or '')[:300]));g.goto(D);g.wait_for_selector('.drei');return g
    H=neu('Host');H.click('[data-act="startV:neu"]');H.fill('#nT','Tintenpost');[H.click('[data-act="nFrage:1"]') for _ in range(3)];H.click('[data-act="nGruppe:1"]');[H.click('[data-act="nFrage:1"]') for _ in range(4) if H.locator('[data-act="nFrage:1"]').count()];H.click('[data-act=nLos]');H.wait_for_selector('.code');code=H.inner_text('.code').strip();ok(len(code)==5,'Code '+code)
    namen=['Mia','Luan','Selin','Jonas','Dion'];K=[]
    def bei(n):
        g=neu(n);g.click('[data-act="startV:mit"]');g.fill('#mC',code);g.fill('#mN',n);g.click('[data-act=mitmachen]');return g
    for n in namen:K.append(bei(n))
    A=[H]+K;pumpe(A,3);ok(H.evaluate("NETZ.conns.filter(c=>c.name).length")==5,'fünf Kinder verbunden');ok(all(g.evaluate("Z.titel")=='Tintenpost' for g in K),'Titel überall')
    H.click('.step >> nth=1');H.click('[data-act=starterMix]')
    for i,n in enumerate(namen):H.locator('.bk').nth(i).click();H.fill('#bW',n)
    pumpe(A,2);ok(K[0].evaluate("Z.beitraege.filter(meins).map(a=>a.typ).join()")=='bericht','Mia hat den Bericht');K[0].screenshot(path='/tmp/netz-kind.png')
    for g in K:g.click('.step >> nth=2')
    pumpe(A,1)
    for i,g in enumerate(K):g.fill('.gt',f'Titel von {namen[i]}');g.locator('.papier .ta').first.fill(f'Geheimtext {namen[i]} hier.')
    pumpe(A,2.5);t=H.evaluate("JSON.stringify(Z.beitraege)");ok(all(f'Titel von {n}' in t for n in namen),'alle Texte bei der Redaktion');ok(all(f'Titel von {n}' in K[4].evaluate("JSON.stringify(Z.beitraege)") for n in namen),'alle sehen alle Texte')
    FELD={'hallo':{'typ','ek','sk'},'hallo-lp':{'typ','et','st'},'geheim':{'typ','n','iv','ct'}};ok(len(verkehr)>30 and all(set(v)==FELD.get(v.get('typ')) for v in verkehr) and not any('Geheimtext' in str(v) or 'Titel von' in str(v) for v in verkehr),f'alles verschlüsselt unterwegs ({len(verkehr)} Nachrichten, nur Schlüssel offen)')
    # frei übernehmen
    K[0].click('.step >> nth=1');fr=K[0].locator('.bk',has_text='noch frei').first;fr.click();K[0].click('[data-act=uebernehmen]');pumpe(A,2);ok(H.evaluate("Z.beitraege.filter(a=>a.wer==='Mia').length")==2,'freien Beitrag übernommen')
    H.evaluate('undo();undo();undo();undo()');pumpe(A,1.5);ok('Geheimtext Dion' in H.evaluate('JSON.stringify(Z.beitraege)') and K[4].evaluate("Z.beitraege.find(meins).titel")=='Titel von Dion','Rückgängig der Redaktion löscht keine Kindertexte');H.evaluate('redo();redo();redo();redo()');pumpe(A,1.5)
    # Kind darf fremde Texte nicht ändern
    K[1].evaluate("(()=>{const a=Z.beitraege.find(a=>a.wer==='Mia');NETZ.conns[0].sende({t:'beitrag',a:{...a,titel:'Gehackt',upd:Date.now()+1000}})})()");pumpe(A,1);ok('Gehackt' not in H.evaluate("JSON.stringify(Z.beitraege)"),'fremder Text geschützt')
    # Bild
    from PIL import Image;Image.effect_noise((1400,1000),60).convert('RGB').save('/tmp/n.jpg')
    K[0].click('.step >> nth=2');K[0].locator('.lz',has_text='Titel von Mia').click();K[0].click('[data-act="reiterS:bild"]')
    with K[0].expect_file_chooser() as fc:K[0].click('#panel [data-act="bild:a"]')
    fc.value.set_files('/tmp/n.jpg');K[0].wait_for_selector('.bvor img');pumpe(A,3);ok(H.evaluate("Object.keys(BILDER).length")==1 and K[3].evaluate("Object.keys(BILDER).length")==1,'Bild bei Redaktion und Kindern')
    # Sperre
    H.click('.step >> nth=2');H.locator('.lz',has_text='Titel von Mia').click();pumpe(A,.6);ok(H.locator('.sperre').count()==1,'Redaktion sieht: Mia schreibt gerade')
    # Gegenlesen
    K[1].click('.step >> nth=4');K[1].click('[data-act="reiterP:lesen"]');K[1].locator('.lz',has_text='Titel von Mia').click();K[1].click('[data-act="kart:korrektur"]');K[1].fill('#kAus','Geheimtext');K[1].fill('#kNeu','Meistertext');K[1].click('[data-act=kommSenden]');pumpe(A,1.5)
    K[0].click('[data-act="reiterS:hilfe"]');ok(K[0].locator('[data-act^=kommNehmen]').count()==1,'Mia sieht die Korrektur');K[0].locator('[data-act^=kommNehmen]').click();pumpe(A,1.5);ok('Meistertext Mia' in H.evaluate("JSON.stringify(Z.beitraege)"),'Korrektur bei der Redaktion');ok(K[1].evaluate("Z.komm[0].erl"),'als erledigt markiert')
    # Seite gestalten lassen
    H.evaluate("Z.beitraege.forEach(a=>a.seite=null)");H.click('.step >> nth=3');H.click('[data-act=allesSetzen]');H.wait_for_timeout(1200);H.click('[data-act="seite:1"]');H.fill('#gW','Selin');pumpe(A,2);S=K[2];S.click('.step >> nth=3');S.click('[data-act="seite:1"]');ok(S.locator('[data-act=anders]').count()==1,'Selin darf Seite 2 gestalten');S.click('[data-act="vorlage:4"]');pumpe(A,1.5);ok(H.evaluate("JSON.stringify(Z.seiten[1].bloecke.map(b=>[b.a,b.x,b.y,b.w,b.h]))")==S.evaluate("JSON.stringify(Z.seiten[1].bloecke.map(b=>[b.a,b.x,b.y,b.w,b.h]))"),'Seite kommt bei der Redaktion an');S.click('[data-act="seite:0"]');ok(S.locator('[data-act=anders]').count()==0,'andere Seiten geschützt')
    # doppelter Name
    X=bei('Mia');A.append(X);pumpe(A,2);ok(X.locator('.mcard',has_text='schon vergeben').count()==1,'doppelter Name abgelehnt')
    # Host neu laden, Kind schreibt offline weiter
    H.evaluate("sichern()");H.wait_for_timeout(300);H.reload();H.click('[data-act="startV:weiter"]');H.wait_for_selector('.zl');[wo.pop(k) for k in list(wo) if wo[k] is H];
    for g in K:g.evaluate("NETZ.conns[0]?.conn.emit('close')")
    K[3].click('.step >> nth=2');K[3].fill('.gt','Offline geschrieben');H.click('.zl .zo');pumpe(A,11);ok(H.evaluate("NETZ.conns.filter(c=>c.name).length")>=5,'nach Neuladen wieder verbunden');ok('Offline geschrieben' in H.evaluate("JSON.stringify(Z.beitraege)"),'offline Geschriebenes nachgeliefert')
    H.screenshot(path='/tmp/netz-host.png');b.close()
print('\nFEHLER' if fehler else '\nALLES OK',*fehler,sep='\n');sys.exit(bool(fehler))
