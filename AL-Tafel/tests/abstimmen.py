"""Prüft Abstimmen (25 simulierte Kinder, Schummelversuche) und den Ämtli-Import. Vorher starten: node ../../AL-Planer/tests/broker.js 9001 0.05
Alle Namen sind erfunden."""
import asyncio,json
from playwright.async_api import async_playwright
from pathlib import Path
H=Path(__file__).resolve().parent.parent;D=(H/'dist').as_uri()+'/';B="window.__BROKERS=[{url:'ws://127.0.0.1:9001'}]"
import re
A=(H.parent/'Sitzplan-Generator/src/app.js').read_text(encoding='utf-8').split('\n')
LIB='\n'.join(l for l in A if re.match(r"const ITER=|const b64=|const aes=|async function kek|async function pack|const NFZ=|const normCode=|async function sealW",l))
ok=lambda n,v:print(('OK   ' if v else 'FEHLT'),n,'' if v is True else v)
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(); c=await br.new_context(viewport={'width':1920,'height':950}); await c.add_init_script(B); errs=[]
    pg=await c.new_page(); pg.on('pageerror',lambda e:errs.append('T '+str(e)+(e.stack or '')[:300])); await pg.goto(D+'AL-Tafel.html'); await pg.wait_for_timeout(900); J=pg.evaluate
    N='Anna,Ben,Carla,David,Elif,Finn,Gia,Hugo,Ina,Jan,Kim,Leo,Mia,Noah,Olga,Paul,Quinn,Rea,Sam,Tim,Una,Vera,Walo,Xenia,Yara'
    await J(f"LISTS=[{{id:'l1',name:'6a',n:'{N}'.split(','),rules:[],def:true}}];saveLists()"); await J("openDeck(newDeck('Test'))")
    await J("add('poll',{x:80,y:60,w:900,h:800,s:{fern:true,q:'Was machen wir zuerst?',o:[{n:'Mathematik'},{n:'Deutsch'},{n:'Triops beobachten'}]}});panel(0)")
    await pg.click('[data-a=start]'); await pg.wait_for_timeout(1500); code=await J("V.code"); print('     Code',code,await J("NETZ.up()"))
    ks=[]
    async def kid(i,n=None):
      x=await br.new_context(viewport={'width':390,'height':760} if i%2 else {'width':1366,'height':720}); await x.add_init_script(B); q=await x.new_page(); q.on('pageerror',lambda e:errs.append('K '+str(e)+(e.stack or '')[:300])); await q.goto(D+'AL-Abstimmen.html'); await q.fill('input',code.lower()); await q.click('.main'); return x,q
    ks=await asyncio.gather(*[kid(i) for i in range(25)])
    async def vote(i,q):
      await q.click(f'[data-n="{i+1}"]',timeout=20000); await q.click(f'[data-i="{i%3}"]',timeout=20000); await q.click('[data-x=ab]'); await q.wait_for_selector('.ok',timeout=20000)
    await ks[0][1].wait_for_selector('.nr'); await ks[1][1].wait_for_selector('.nr'); 
    await asyncio.gather(*[vote(i,ks[i][1]) for i in range(23)])
    ok('23 Stimmen',await J("page().w[0].r.done.length==23&&page().w[0].r.v.join()=='8,8,7'"))
    # doppelt: zweites Fenster im gleichen Browser
    q=await ks[0][0].new_page(); await q.goto(D+'AL-Abstimmen.html#'+code); await q.wait_for_selector('.ok',timeout=15000); ok('Zweites Fenster gleicher Browser: schon gezählt',True)
    # doppelt: anderer Browser, gleiche Nummer
    x,q=await kid(99); await q.wait_for_selector('.nr',timeout=15000); ok('Anderer Browser: Nummer 1 gesperrt',await q.is_disabled('[data-n="1"]'))
    await q.evaluate("want={n:1};send();draw()"); await q.wait_for_timeout(2500); ok('erzwungen abgelehnt',await q.evaluate("nr()==0&&document.body.textContent.includes('schon besetzt')"))
    await J("V.off=[24,25];vSave();vInfo();vSend()"); await q.wait_for_timeout(8000); ok('Fehlende Nummern gesperrt',await q.is_disabled('[data-n="25"]')); 
    # Kind erzwingt zweite Stimme
    await ks[0][1].evaluate("sent={p:S.poll.id,i:2};send()"); await pg.wait_for_timeout(700); ok('Doppelte Stimme zählt nicht',await J("page().w[0].r.v.join()=='8,8,7'"))
    ok('Alle haben abgestimmt',await J("VI.n==23")); await J("DEF.poll.act.eye(page().w[0])"); await pg.keyboard.press('Control+z'); await pg.keyboard.press('Control+y'); ok('Rückgängig verliert keine Stimmen',await J("page().w[0].r.done.length==23"))
    # Neue Runde
    await J("DEF.poll.act.reset(page().w[0])"); await ks[3][1].wait_for_selector('[data-i]',timeout=8000); await ks[3][1].click('[data-i="1"]'); ok('Neue Runde bei den Kindern',True)
    # Neu laden mitten drin
    await vote2(ks[3][1]); await pg.wait_for_timeout(300); await J("saveNow()"); await pg.reload(); await pg.wait_for_timeout(2500); ok('Nach Neuladen: Stimme und Geräte da',await J("page().w[0].r.done.join()=='4'&&Object.keys(V.seats).length==23&&NETZ.up()"))
    # persönlicher Code
    await J("devDlg()"); await pg.click('[data-m=code]'); await pg.wait_for_timeout(500); pc=await J("V.codes['Ben']")
    q=ks[1][1]; await q.wait_for_selector('input',timeout=8000); await q.fill('input','ZZZZ'); await q.click('.main'); await q.wait_for_selector('.err',timeout=8000); ok('Falscher Code abgelehnt',True); await q.fill('input',pc); await q.click('.main'); await q.wait_for_selector('[data-i]',timeout=12000); ok('Persönlicher Code',await q.evaluate("nr()==2"))
    q2=ks[5][1]; await q2.wait_for_selector('input'); await q2.fill('input',pc); await q2.click('.main'); await q2.wait_for_selector('.err',timeout=9000); ok('Gleicher Code auf zweitem Gerät abgelehnt',True); 
    await J("document.querySelector('dialog').close()"); await J("DEF.poll.act.start(page().w[0])"); await q.wait_for_timeout(1500); ok('Beendet: Kinder warten',await q.evaluate("document.body.textContent.includes('Du bist dabei')"))
    # Sitzplan
    s=await c.new_page(); await s.goto(D+'AL-Abstimmen.html')
    f=await s.evaluate("(async()=>{"+LIB+""";const w={v:2,cur:{},rooms:[],at:{},classes:[{name:'6b',id:'x',kids:[['a','Mia','Frei'],['b','Mia','Kunz'],['c','Leo','Ott'],['d','Ada','Roth']].map(([id,first,last])=>({id,first,last,g:'',wish:[],out:false})),jobs:[{id:'j1',name:'Boden wischen',n:2,who:['a','c']},{id:'j2',name:'Pflanzen giessen',n:1,who:['d']}],jobLog:[{date:'x',who:{j1:['b','c'],j2:['c']}}]}]};const dek=rb(32),kid=b64(rb(12)),code=newCode();const k={kid,dek,key:await impKey(dek),hint:'Velo',pw:await pack(dek,'vier rote Velos am See','pw:'+kid),nf:await pack(dek,normCode(code),'nf:'+kid)};return{t:await sealW(JSON.stringify(w),k),code}})()""")
    open('/tmp/t/sitz.json','w').write(f['t']); await pg.bring_to_front(); await J("void add('amt',{x:1010,y:60,w:850,h:800})"); 
    await pg.click('text=Aus dem Sitzplan-Generator holen'); print('     aus diesem Browser angeboten:',await pg.locator('[data-x=lok]').count())
    async with pg.expect_file_chooser() as fc: await pg.click('[data-x=file]')
    await (await fc.value).set_files('/tmp/t/sitz.json'); await pg.fill('dialog input','falsch'); await pg.click('dialog .main'); await pg.wait_for_selector('text=Das Passwort stimmt nicht'); await pg.fill('dialog input','vier rote Velos am See'); await pg.click('dialog .main'); await pg.wait_for_selector('#xw'); await pg.click('dialog .main >> text=Übernehmen')
    r=await J("page().w[1].s"); print('    ',[(x['n'],x['w']) for x in r['rows']],r['cnt']); ok('Ämtli übernommen',r['rows'][0]['w']=='Mia F., Leo'); ok('Notfallschlüssel',await pg.evaluate("async a=>(await sitzOpen(JSON.parse(a.t),sitzNf(a.code),'nf')).classes[0].name=='6b'",f))
    await J("DEF.amt.act.next(page().w[1])"); r=await J("page().w[1].s"); print('     nächste Runde',[(x['n'],x['w']) for x in r['rows']]); ok('Fair: Leo (3x) setzt aus','Leo' not in str([x['w'] for x in r['rows']]))
    await J("panel(0);page().w[1].s.rows=mk('amt').s.rows;page().w[1].s.src='l1';amtDeal(page().w[1]);select([])"); await pg.wait_for_timeout(300); print('Fehler',errs[:8]); await br.close()
async def vote2(q): await q.click('[data-x=ab]'); await q.wait_for_selector('.ok',timeout=15000)
asyncio.run(main())
