# Speichern: feste Datei, frühere Stände, Bestätigung bei den Kindern, Übernahme der Redaktion. Mit --bilder Bildschirmfotos nach /tmp.
import sys,os,re,threading,http.server,functools
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BI='--bilder' in sys.argv;fehler=[]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R+'/dist'));threading.Thread(target=S.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{S.server_port}/'
T=open(R+'/tests/netz.py').read();ns={};exec("import time\n"+T[T.index('FAKE='):T.index('with sync_playwright')],ns)
FAKE,pumpe,wo=ns['FAKE'],ns['pumpe'],ns['wo']
# echte Datei-Handles aus dem privaten Dateisystem des Browsers statt des Auswahlfensters
WAHL="window.__wahl=0;window.showSaveFilePicker=async o=>{window.__wahl++;const d=await navigator.storage.getDirectory();return d.getFileHandle(o.suggestedName,{create:true})};window.__lies=async n=>{const d=await navigator.storage.getDirectory();return(await(await d.getFileHandle(n)).getFile()).text()}"
def ok(b,t):
    print('ok  ' if b else 'FEHLT',t)
    if not b:fehler.append(t)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def neu(n,alt=False):
        c=b.new_context(viewport={'width':1536,'height':816});g=c.new_page();g.on('pageerror',lambda e:fehler.append(n+' JS: '+str(e)+(e.stack or '')[:300]))
        if alt:
            g.goto(U+'leer');g.evaluate("""()=>new Promise(ok=>{const r=indexedDB.open('al-zeitung',1);r.onupgradeneeded=()=>r.result.createObjectStore('z',{keyPath:'id'});r.onsuccess=()=>{const t=r.result.transaction('z','readwrite');t.objectStore('z').put({id:'alte1',upd:5,bilder:{},z:{id:'alte1',titel:'Alte Zeitung',ausgabe:1,format:'falt',beitraege:[]}});t.oncomplete=()=>{r.result.close();ok()}}})""")
        g.set_default_timeout(8000);c.add_init_script(FAKE+';'+WAHL);c.add_init_script("localStorage.getItem('alzeitung.tour')||(localStorage.setItem('alzeitung.tour','true'),localStorage.setItem('alzeitung.modus','\"profi\"'))");g.goto(U+'AL-Zeitung.html');g.wait_for_selector('.drei');return g
    H=neu('Host',True);H.click('[data-act="startV:weiter"]');ok(H.locator('.zl',has_text='Alte Zeitung').count()==1,'Zeitungen aus Alpha 0.1 bleiben erhalten')
    H.evaluate("startZeig('neu')");H.fill('#nT','Tintenpost');[H.click('[data-act="nFrage:1"]') for _ in range(3)];H.click('[data-act="nGruppe:1"]');[H.click('[data-act="nFrage:1"]') for _ in range(4) if H.locator('[data-act="nFrage:1"]').count()];H.click('[data-act=nLos]');H.wait_for_selector('.code');code=H.inner_text('.code').strip();K=[]
    def bei(n):
        g=neu(n);g.click('[data-act="startV:mit"]');g.fill('#mC',code);g.fill('#mN',n);g.click('[data-act=mitmachen]');K.append(g);return g
    M=bei('Mia');L=bei('Luan');A=[H,M,L];pumpe(A,2)
    H.click('.step >> nth=1');H.click('[data-act=starterMix]')
    for i,n in enumerate(['Mia','Luan']):H.locator('.bk').nth(i).click();H.fill('#bW',n)
    pumpe(A,1.5)
    for g,n in((M,'Mia'),(L,'Luan')):g.click('.step >> nth=2');g.fill('.gt',f'Titel {n}');g.locator('.papier .ta').nth(1).fill('Ein guter Satz steht hier. '*12)
    ok('Wird geschickt' in M.inner_text('#netzBtn'),'Kind sieht: wird geschickt');pumpe(A,3);ok('Alles angekommen' in M.inner_text('#netzBtn'),'Kind sieht: angekommen')
    H.click('header [data-act=speichern]');H.wait_for_function("DATEI.zeit>0");d=H.evaluate("__lies('Tintenpost_Redaktion.alzeitung')");ok('Titel Mia' in d and 'Titel Luan' in d,'Datei der Redaktion enthält alle Texte')
    M.click('header [data-act=speichern]');M.wait_for_function("DATEI.zeit>0");ok('Titel Mia' in M.evaluate("__lies('Tintenpost_Mia.alzeitung')"),'eigene Datei von Mia')
    H.fill('#kTitel','Tintenpost');M.fill('.gt','Titel Mia neu');pumpe(A,2);H.evaluate("dateiSpeichern(false)");H.wait_for_timeout(500);ok('Titel Mia neu' in H.evaluate("__lies('Tintenpost_Redaktion.alzeitung')") and H.evaluate("__wahl")==1,'gleiche Datei überschrieben, ohne Nachfrage')
    # Stände
    H.click('[data-act=sicherungen]');H.wait_for_selector('#sicherung');H.click('[data-act=standJetzt]');H.wait_for_timeout(300);ok(H.locator('.stz').count()>=1,'Stand festgehalten');H.keyboard.press('Escape')
    M.fill('.gt','Titel Mia drei');pumpe(A,1.5);M.locator('.papier .ta').nth(1).fill('weg');pumpe(A,2);H.click('[data-act=sicherungen]');H.wait_for_selector('.stz');ok(H.locator('.stz',has_text='bevor Mia viel gelöscht hat').count()==1,'Fassung vor dem Löschen festgehalten')
    H.locator('.stz .lz').first.click();H.wait_for_timeout(300)
    if BI:H.screenshot(path='/tmp/sich-host.png')
    H.locator('[data-act^="standHolen"]').first.click();pumpe(A,2.5);ok('Ein guter Satz' in M.locator('.papier .ta').nth(1).input_value(),'einzelner Beitrag zurückgeholt, kommt beim Kind an')
    n0=H.evaluate("Z.beitraege.length");H.evaluate("void ACT.beitragWeg(Z.beitraege.find(a=>a.wer==='Luan').id)");H.click('.mcard .rot');H.wait_for_timeout(500);ok(H.evaluate("Z.beitraege.length")==n0-1,'Beitrag gelöscht')
    H.click('[data-act=sicherungen]');H.wait_for_selector('.stz');H.locator('.stz',has_text='vor dem Löschen').first.locator('.lz').click();H.wait_for_timeout(300);H.locator('[data-act^=standHolen]').last.click();H.click('.mcard .pri');H.wait_for_timeout(800);ok(H.evaluate("Z.beitraege.length")==n0 and 'Titel Luan' in H.evaluate("JSON.stringify(Z)"),'ganze Zeitung zurückgeholt');pumpe(A,1.5)
    H.click('[data-act=sicherungen]');H.click('[data-act=alleSpeichern]');pumpe(A,1);ok(L.is_visible('#mahnung'),'Erinnerung erscheint beim Kind')
    if BI:L.screenshot(path='/tmp/sich-kind.png')
    L.click('#mahnung [data-act=speichern]');pumpe(A,1);ok(not L.is_visible('#mahnung') and H.evaluate("NETZ.conns.some(c=>c.name==='Luan'&&c.gespeichert)"),'Redaktion sieht: Luan hat gespeichert');H.keyboard.press('Escape')
    # Datei bleibt nach Neuladen verbunden
    H.reload();[wo.pop(k) for k in list(wo) if wo[k] is H];H.click('[data-act="startV:weiter"]');H.wait_for_selector('.zl');H.locator('.zl',has_text='Tintenpost').locator('.zo').click();H.wait_for_selector('.brett');H.wait_for_timeout(300);ok(H.evaluate("DATEI.name")=='Tintenpost_Redaktion.alzeitung','Datei nach dem Neuladen noch gewählt')
    H.click('#kTitel');H.wait_for_timeout(1700);H.fill('#kTitel','Tintenpost Extra');H.click('header [data-act=start] >> nth=0');ok(H.locator('.mcard',has_text='Zuerst als Datei').count()==1,'Nachfrage beim Schliessen');H.click('.mcard [data-x="1"]');H.wait_for_selector('.drei');
    # Redaktion fällt aus, Mia übernimmt
    H.context.close();[wo.pop(k) for k in list(wo) if wo[k] is H];A=[M,L]
    for g in A:g.evaluate("NETZ.conns[0]?.conn.emit('close')")
    M.click('[data-act=sicherungen]');M.click('summary:has-text("fällt aus")');M.click('[data-act=redaktionWerden]');M.click('.mcard .pri');pumpe(A,10);ok(M.evaluate("NETZ.rolle")=='host' and M.evaluate("NETZ.conns.some(c=>c.name==='Luan')"),'Mia ist Redaktion, Luan verbindet sich von selbst');ok(M.evaluate("Z.beitraege.length")==n0,'nichts verloren')
    L.click('.step >> nth=2');L.locator('.lz',has_text='Titel Luan').click();L.fill('.gt','Luan nach Wechsel');pumpe(A,2);ok('Luan nach Wechsel' in M.evaluate("JSON.stringify(Z)"),'Texte kommen bei der neuen Redaktion an')
    b.close()
print('\nFEHLER' if fehler else '\nALLES OK',*fehler,sep='\n');sys.exit(bool(fehler))
