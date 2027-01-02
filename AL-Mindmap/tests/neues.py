import asyncio
from playwright.async_api import async_playwright
import os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F="file://"+os.getcwd()+"/dist/AL-Mindmap.html"
BR='[{"name":"Tot","url":"ws://127.0.0.1:9000"},{"name":"A","url":"ws://127.0.0.1:9001"}]'
bad=0
def ok(n,c,x=""):
  global bad
  if not c: bad+=1
  print("OK    " if c else "FEHLER",n,x if not c else "",flush=True)
L="[...S.objs.values()].filter(o=>!o.del)"
async def C(g,n):
  if not await g.locator(f"#ctx [data-c={n}]").count(): await g.click("#ctx [data-c=mehr]")
  await g.click(f"#ctx [data-c={n}]")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]);errs=[]
    async def mk(w=1366,h=768,**k):
      c=await b.new_context(viewport={"width":w,"height":h},**k);await c.add_init_script("window.__BROKERS="+BR);g=await c.new_page();g.on("pageerror",lambda e:errs.append(str(e)));await g.goto(F);await g.wait_for_selector("body[data-bereit]");return g
    mid=lambda g,q:g.evaluate("q=>{const o=[...S.objs.values()].find(o=>!o.del&&(o.text===q||o.id===q)),b=VW.B.get(o.id),r=stage.getBoundingClientRect();return [r.left+cam.x+(b.x+b.w/2)*cam.z,r.top+cam.y+(b.y+b.h/2)*cam.z]}",q)
    async def zieh(g,a,z):
      await g.mouse.move(*a);await g.mouse.down();await g.mouse.move(*z,steps=10);await g.mouse.up();await g.wait_for_timeout(300)
    # Tutorial
    g=await mk();await g.click("#bTut");await g.click("#modal [data-t=mind]");await g.wait_for_timeout(700);await g.screenshot(path="tests/n_tut.png");i=lambda:g.evaluate("tutorial.i")
    await g.mouse.dblclick(*await mid(g,"root"));await g.keyboard.type("Vulkane");await g.keyboard.press("Enter");await g.wait_for_timeout(700);ok("Tutorial 1",await i()==1)
    h=await g.locator("[data-hd=neu-r]").bounding_box();await g.mouse.click(h["x"]+h["width"]/2,h["y"]+h["height"]/2);await g.keyboard.type("Lava");await g.keyboard.press("Enter");await g.wait_for_timeout(700);ok("Tutorial 2",await i()==2)
    await g.keyboard.press("Tab");await g.keyboard.type("heiss");await g.keyboard.press("Enter");await g.wait_for_timeout(700);ok("Tutorial 3",await i()==3)
    await g.mouse.click(*await mid(g,"Lava"));await g.wait_for_timeout(200);await C(g,"acol");await g.click("#pop [data-v='#e2373f']");await g.wait_for_timeout(700);ok("Tutorial 4",await i()==4)
    await zieh(g,await mid(g,"Ast 1"),await mid(g,"Ast 2"));await g.wait_for_timeout(700);ok("Tutorial fertig",await i()==5);await g.click("#tut [data-e]")
    ok("Einfach-Modus schlank",await g.locator("#tools .tool").count()==4 and not await g.is_visible("#bMehr"));await g.screenshot(path="tests/n_einfach.png");await g.click("#bProfi");ok("Profi-Modus",await g.is_visible("#bMehr"))
    # Handschrift, Bild, Link, Notiz
    await g.mouse.click(*await mid(g,"Lava"));await g.wait_for_timeout(200);await C(g,"ast");await g.keyboard.press("Escape");await g.wait_for_timeout(200)
    await g.mouse.click(*await mid(g,"Vulkane"));await g.wait_for_timeout(450);await C(g,"hand");await g.wait_for_timeout(200);await g.click("[data-k=ast]");await g.wait_for_timeout(200);r=await g.locator("#handSv").bounding_box()
    import math
    for k in range(5):
      x=r["x"]+80+k*70;y=r["y"]+r["height"]*.5;await g.mouse.move(x,y);await g.mouse.down()
      for t in range(20): await g.mouse.move(x+t*2.4,y+math.sin(t/3+k)*30)
      await g.mouse.up()
    await g.wait_for_timeout(200);await g.screenshot(path="tests/n_hand.png");await g.click("[data-k=ok]");ok("Handschrift im Ast",await g.evaluate(L+".some(o=>o.ink&&o.ink.length===5)"))
    await g.mouse.click(*await mid(g,"heiss"));await g.wait_for_timeout(200);await C(g,"nlink");await g.fill("#lU","www.srf.ch/kids");await g.click("#modal [data-ok]");await C(g,"nnote");await g.fill(".nt","Über 1000 Grad.\nStichwort: Magma");await g.click("#modal .gross");ok("Link und Notiz",await g.evaluate("(()=>{const o="+L+".find(o=>o.text==='heiss');return o.url+'|'+o.note.length})()")=="https://www.srf.ch/kids|32",await g.evaluate(L+".find(o=>o.text==='heiss')"))
    await C(g,"nbild")
    await g.set_input_files("#fBild","../bilder/animal.jpg");await g.wait_for_timeout(800);ok("Bild im Ast",await g.evaluate("!!"+L+".find(o=>o.text==='heiss').src"))
    await g.locator("[data-note]").first.click();await g.wait_for_timeout(200);ok("Notiz oeffnet per Zeichen",await g.is_visible(".nt"));await g.keyboard.press("Escape")
    await C(g,"kom");await g.click("[data-chip='Hast du ein Beispiel?']");await g.keyboard.press("Escape");await g.wait_for_timeout(200);ok("Kommentar",await g.locator("#items .kom").count()==1)
    await g.click("#bMehr");await g.screenshot(path="tests/n_mehr.png");await g.click("#pop [data-v=farbe]");await g.screenshot(path="tests/n_thema.png");await g.click("[data-t=meer]");await g.evaluate("allesZeigen()");await g.wait_for_timeout(300);await g.screenshot(path="tests/n_reich.png")
    # Vorlage, Verlauf
    await g.click("#bMehr");await g.click("#pop [data-v=vorl]");await g.fill("#vN","Meine Vorlage");await g.click("#modal [data-s]");await g.wait_for_timeout(200)
    await g.evaluate("verlauf.schreib()");await g.mouse.click(*await mid(g,"Lava"));await g.keyboard.press("Delete");await g.wait_for_timeout(200);n=await g.evaluate(L+".filter(o=>o.t==='n').length");await g.click("#bMehr");await g.click("#pop [data-v=zeit]");await g.wait_for_timeout(500);await g.locator("#zeitBar input").evaluate("e=>{e.value=e.max-1;e.oninput({target:e})}");await g.wait_for_timeout(300);await g.screenshot(path="tests/n_zeit.png");await g.click(".zk");await g.wait_for_timeout(300);ok("Verlauf holt zurueck",await g.evaluate(L+".some(o=>o.text==='Lava')&&"+L+".find(o=>o.text==='heiss').src.length>1000"));await g.keyboard.press("Control+z");await g.wait_for_timeout(200);ok("Zurueckholen rueckgaengig",await g.evaluate(L+".filter(o=>o.t==='n').length")==n)
    for f,s in [("a3",1),("p3",2),("p2",4),("p1",8)]:
      await g.click("#bSichern");await g.click("#pop [data-v=f]")
      async with g.expect_download() as d: await g.click(f"[data-f={f}]")
      d=await d.value;await d.save_as(f"tests/druck_{f}.pdf");import subprocess;o=subprocess.run(["pdfinfo",f"tests/druck_{f}.pdf"],capture_output=True,text=True).stdout;ok("Druck "+d.suggested_filename,f"Pages:           {s}" in o,o)
    await g.click("#bHeim");await g.wait_for_timeout(300);await g.click(".karte[data-b=mind]");await g.wait_for_timeout(300);await g.screenshot(path="tests/n_vorl.png");await g.click(".evb");await g.wait_for_timeout(300);ok("Eigene Vorlage startet neu",await g.evaluate("titelVon(S.objs)")=="Meine Vorlage" and await g.evaluate(L+".filter(o=>o.t==='k'||o.by).length")==0);await g.click("#bHeim");await g.wait_for_timeout(200)
    await g.click("#bEinst");await g.click("[data-si=kontrast]");await g.click("[data-si=gross]");await g.keyboard.press("Escape");await g.click(".karte[data-b=mind]");await g.click(".vl[data-i='4']");await g.wait_for_timeout(300);await g.screenshot(path="tests/n_kontrast.png")
    # Lehrpersonen-Ansicht
    t=await mk(1920,950);await t.click("#bLehr");await t.fill("#kN","Frau Muster");await t.fill("#kZ","4");await t.select_option("#kV","white:1");await t.screenshot(path="tests/n_kform.png");await t.click(".kform .gross");await t.wait_for_selector(".kg");cs=await t.locator(".kt b").all_inner_texts();ok("Vier Raeume",len(set(cs))==4)
    K=[]
    for i,(n,c) in enumerate([("Mia",0),("Noah",0),("Lea",1),("Luca",2)]):
      k=await mk();await k.click("[data-art=rein]");await k.fill("#iName",n);await k.fill("#iCode",cs[c]);await k.click("#bRein");await k.wait_for_selector("body:not(.home) #sv",timeout=25000);K.append(k)
    for i,k in enumerate(K): await k.evaluate("i=>tu(()=>{upd('z'+(i+2),{text:'Idee von Kind '+i});put({id:'s'+rnd(8),t:'s',k:'notiz',x:850,y:130+i*180,w:180,h:160,fill:'#ffe680',text:'Neu '+i,z:99})})",i)
    await t.wait_for_timeout(5000);ok("Kinder sichtbar",await t.evaluate("klasse.G.map(g=>[...g.R.leute.values()].length).join()")=="2,1,1,0",await t.evaluate("klasse.G.map(g=>[...g.R.leute.values()].length).join()"));ok("Inhalte kommen an",await t.evaluate("klasse.G.map(g=>[...g.D.objs.values()].filter(o=>/^(Idee von|Neu)/.test(o.text||'')).length).join()")=="4,2,2,0",str(await t.evaluate("klasse.G.map(g=>[...g.D.objs.values()].filter(o=>/^(Idee von|Neu)/.test(o.text||'')).length).join()"))+" kind0="+str(await K[0].evaluate("[...S.objs.values()].map(o=>o.text).join('|')")))
    fa=await K[0].evaluate("[...S.objs.values()].filter(o=>o.t==='u').map(o=>o.col).join()");ok("Verschiedene Farben",len(set(fa.split(",")))==2,fa);await t.screenshot(path="tests/n_klasse.png")
    # Ideenphase fuer alle
    await t.click("[data-a=still]");await t.click("#modal [data-n='1']");await K[0].wait_for_selector("#stillBar:not(.hidden)",timeout=9000)
    await K[1].evaluate("tu(()=>upd('z0',{text:'geheim'}))");await K[0].wait_for_timeout(3000);ok("Verdeckt",await K[0].evaluate("S.objs.get('z0').text==='geheim'&&!document.querySelector('[data-id=z0]').textContent.includes('geheim')"));await K[0].screenshot(path="tests/n_still.png");await K[0].click("#stillBar button");await K[1].wait_for_timeout(1500);ok("Aufgedeckt",await K[0].evaluate("document.querySelector('[data-id=z0]').textContent.includes('geheim')"))
    # Lehrperson geht hinein, kommentiert, kommt zurueck
    await t.click("[data-auf='0']");await t.wait_for_timeout(2500);await t.evaluate("put({id:'kx',t:'k',ref:'z2',text:'Gute Idee',by:UID,ts:Date.now()})");await K[0].wait_for_timeout(2000);ok("Kommentar der Lehrperson kommt an",await K[0].locator("#items .kom").count()==1);ok("Name bekannt",await K[0].evaluate("person(S.objs.get('kx').by).n")=="Frau Muster")
    await K[0].click("#bProfi");await K[0].click("#bMehr");await K[0].click("#pop [data-v=wer]");await K[0].wait_for_timeout(300);await K[0].screenshot(path="tests/n_wer.png")
    await t.click("#bHeim")
    try: await t.wait_for_function("klasse.G.length==4&&klasse.G[0].R.leute.size==2",timeout=20000)
    except Exception: pass
    ok("Zurueck in der Klassenansicht",await t.locator(".kg").count()==4 and await t.evaluate("klasse.G[0].R.leute.size")==2,await t.evaluate("klasse.G.map(g=>g.R.leute.size)"));await t.click("[data-a=codes]");await t.screenshot(path="tests/n_codes.png");await t.keyboard.press("Escape")
    await t.reload();await t.wait_for_selector("body[data-bereit]");await t.click("#bLehr");await t.wait_for_timeout(4500);ok("Nach Neuladen wieder da",await t.evaluate("klasse.G.map(g=>g.R.leute.size).join()")=="2,1,1,0");await t.click("[data-a=ende]");await t.click("[data-ja]");await t.wait_for_timeout(800);ok("Beendet, Projekte behalten",await t.locator(".proj").count()==4)
    ok("Keine Fehler",not errs,errs[:4]);await b.close();print("Fehlgeschlagen:",bad)
asyncio.run(main())
