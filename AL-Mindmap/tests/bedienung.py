import asyncio,json,os
from playwright.async_api import async_playwright
import os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F="file://"+os.getcwd()+"/dist/AL-Mindmap.html"
bad=0
def ok(n,c,x=""):
  global bad
  if not c: bad+=1
  print("OK    " if c else "FEHLER",n,x if not c else "")
async def C(g,n):
  if not await g.locator(f"#ctx [data-c={n}]").count(): await C(g,"mehr")
  await g.click(f"#ctx [data-c={n}]")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]);c=await b.new_context(viewport={"width":1920,"height":950},accept_downloads=True)
    await c.add_init_script("window.__BROKERS=[]")
    g=await c.new_page();errs=[];g.on("pageerror",lambda e:errs.append(str(e)));await g.goto(F);await g.evaluate("localStorage.setItem('al-mindmap-profi','1')");await g.reload();await g.wait_for_selector("body[data-bereit]")
    J=g.evaluate;W=lambda:g.wait_for_timeout(180)
    async def neu(t,i): await g.click(f".karte[data-b={t}]");await g.click(f".vl[data-i='{i}']");await W()
    mid=lambda q:J("q=>{const o=[...S.objs.values()].find(o=>!o.del&&(o.text===q||o.id===q)),b=VW.B.get(o.id),r=stage.getBoundingClientRect();return [r.left+cam.x+(b.x+b.w/2)*cam.z,r.top+cam.y+(b.y+b.h/2)*cam.z]}",q)
    async def zieh(a,z,n=8):
      await g.mouse.move(*a);await g.mouse.down();await g.mouse.move(*z,steps=n);await g.mouse.up();await W()
    lebend="[...S.objs.values()].filter(o=>!o.del)"
    # Mindmap
    await neu("mind",0);await g.mouse.click(*await mid("Ast 1"));await g.keyboard.press("Tab");await g.keyboard.type("Vulkan <b>&");await g.keyboard.press("Enter");await W()
    ok("Tab macht Unterast",await J("(()=>{const o="+lebend+".find(o=>o.text==='Vulkan <b>&');return o&&S.objs.get(o.p).text})()")=="Ast 1")
    await g.keyboard.press("Enter");await g.keyboard.type("Lava");await g.keyboard.press("Tab");await g.keyboard.type("heiss");await g.keyboard.press("Escape");await W()
    ok("Enter und Tab beim Schreiben",await J("(()=>{const f=t=>"+lebend+".find(o=>o.text===t);return S.objs.get(f('heiss').p).text+S.objs.get(f('Lava').p).text})()")=="LavaAst 1")
    await zieh(await mid("Lava"),await mid("Ast 4"));ok("Ast umhaengen",await J("(()=>{const f=t=>"+lebend+".find(o=>o.text===t);return S.objs.get(f('Lava').p).text})()")=="Ast 4")
    await g.keyboard.press("Control+z");await W();ok("Rueckgaengig",await J("(()=>{const f=t=>"+lebend+".find(o=>o.text===t);return S.objs.get(f('Lava').p).text})()")=="Ast 1")
    a=await mid("Ast 3");r=await mid("Mein Thema");await zieh(a,[r[0]+260,r[1]-190]);ok("Auf andere Seite ziehen",await J("S.objs.get('n3').side")=="r" and await J("S.objs.get('n3').p")=="root")
    await g.click(".tool[data-t=mlinie]");await zieh(await mid("Ast 4"),await mid("heiss"));ok("Querverbindung",await J(lebend+".filter(o=>o.t==='x').length")==1)
    await g.click(".tool[data-t=mliste]");await W();await g.locator(".lz input").nth(0).click();await g.keyboard.press("Enter");await g.keyboard.type("Liste A");await g.keyboard.press("Enter");await g.keyboard.type("Unter A");await g.keyboard.press("Tab");await W()
    ok("Liste wird Mindmap",await J("(()=>{const f=t=>"+lebend+".find(o=>o.text===t);return S.objs.get(f('Unter A').p).text+'|'+f('Liste A').p})()")=="Liste A|root")
    await g.screenshot(path="tests/b_mind.png");await g.click("#bListeZu")
    await g.locator("#items .falt").first.click();await W();ok("Einklappen",await J("zu.size")==1);await g.click(".tool[data-t=mlay]");await g.screenshot(path="tests/b_lay.png");await g.click("#pop [data-v=zeit]");await g.wait_for_timeout(800);await g.screenshot(path="tests/b_zeit.png")
    await g.click("#bMehr");await g.click("#pop [data-v=vote]");await g.click("#modal [data-n='2']");await W()
    for t in ["Ast 2","Ast 2","Ast 4"]: await g.mouse.click(*await mid(t));await W()
    ok("Hoechstens 2 Punkte",await J("[...punkte(S.objs).values()].reduce((a,b)=>a+b,0)")==2);await g.screenshot(path="tests/b_vote.png");await g.click("#vEnde");await W();await g.screenshot(path="tests/b_rang.png");await g.click("#modal [data-v=weg]");await W();ok("Punkte weg",await J("punkte(S.objs).size")==0)
    await g.click("#bPraes");await g.wait_for_timeout(1000);await g.keyboard.press("ArrowRight");await g.wait_for_timeout(1000);await g.screenshot(path="tests/b_pres.png");await g.keyboard.press("Escape");await g.wait_for_timeout(500);ok("Zeigen beendet",not await J("praes.an") and await g.is_visible("header.top"))
    # Export
    for v,e in [("p","png"),("f","pdf"),("d","almap")]:
      await g.click("#bSichern")
      async with g.expect_download() as d:
        await g.click(f"#pop [data-v={v}]")
        if v=="f": await g.click("[data-f=a4]")
      d=await d.value;await d.save_as(f"tests/exp.{e}");ok("Export "+e+" "+d.suggested_filename,os.path.getsize(f"tests/exp.{e}")>900)
    n=await J(lebend+".length");await g.click("#bHeim");await W();await g.set_input_files("#fDatei","tests/exp.almap");await g.wait_for_timeout(500);ok("Datei oeffnen",await J(lebend+".length")==n);await g.click("#bHeim");await W();ok("Zwei Projekte",await g.locator(".proj").count()==2)
    # Diagramm
    await neu("dia",1);await g.mouse.click(*await mid("Ende"));await W();h=await g.locator("[data-hd=pf-e]").bounding_box();await g.mouse.click(h["x"]+h["width"]/2,h["y"]+h["height"]/2);await W();await g.keyboard.type("Neu");await g.keyboard.press("Escape");await W()
    ok("Pfeil baut weiter",await J("(()=>{const o="+lebend+".find(o=>o.text==='Neu');return o.id!=='f5'&&"+lebend+".some(c=>c.t==='c'&&c.b.id===o.id)})()"))
    x0=await J("S.objs.get('f3').x");m=await mid("f3");await zieh(m,[m[0]-150,m[1]+3]);ok("Verschieben",abs(await J("S.objs.get('f3').x")-x0)>60);await g.screenshot(path="tests/b_dia.png")
    h=await g.locator("[data-hd=g-se]").bounding_box();w0=await J("S.objs.get('f3').w");q=[h["x"]+h["width"]/2,h["y"]+h["height"]/2];await zieh(q,[q[0]+60,q[1]+40]);ok("Groesse",await J("S.objs.get('f3').w")>w0+20)
    await g.keyboard.press("Control+a");await W();await g.keyboard.press("Control+c");await g.keyboard.press("Control+v");await W();ok("Kopieren",await J(lebend+".filter(o=>o.t==='c').length")==12 or await J(lebend+".filter(o=>o.t==='c').length")==14,await J(lebend+".filter(o=>o.t==='c').length"))
    await g.keyboard.press("Delete");await W();ok("Loeschen",await J(lebend+".filter(o=>o.t==='s').length")==6);await g.click("#bHeim");await W()
    # Whiteboard
    await neu("white",1);await g.mouse.dblclick(*await mid("z0"));await g.keyboard.type("Wir bauen ein Baumhaus im Wald");await g.keyboard.press("Escape");await W();ok("Zettel schreiben",await J("S.objs.get('z0').text")=="Wir bauen ein Baumhaus im Wald")
    await g.click(".tool[data-t=stift]");await W();await g.screenshot(path="tests/b_stift.png");await g.click(".tool[data-t=stift]");await g.mouse.move(300,300);await g.mouse.down();
    for i in range(40): await g.mouse.move(300+i*6,300+(i%8)*9)
    await g.mouse.up();await W();ok("Strich",await J(lebend+".filter(o=>o.t==='p').length")==1)
    await g.click(".tool[data-t=form]");await g.click("#pop [data-v=wolke]");await zieh([320,560],[560,720]);ok("Form gezogen",await J(lebend+".some(o=>o.k==='wolke'&&o.w>50)"))
    await g.set_input_files("#fBild","../bilder/drawl.jpg");await g.wait_for_timeout(900);ok("Bild",await J(lebend+".some(o=>o.t==='i'&&o.src.length<250000)"));await g.screenshot(path="tests/b_white.png")
    await g.click(".tool[data-t=radierer]");await g.mouse.move(290,330);await g.mouse.down();await g.mouse.move(560,330,steps=30);await g.mouse.up();await W();ok("Radierer",await J(lebend+".filter(o=>o.t==='p').length")==0);await g.click("#bHeim");await W()
    # Infografik
    await neu("info",2);await g.mouse.dblclick(*await mid("Umfrage"));await W();await g.locator(".dz [data-f=w]").nth(0).fill("12,5");await g.screenshot(path="tests/b_zahl.png");await g.click("[data-ok]");await W();ok("Zahlen",await J("S.objs.get('c1').data[0].w")==12.5)
    await g.mouse.click(*await mid("Mein Thema in Zahlen"));await W();await C(g,"tc");await W();await g.screenshot(path="tests/b_info.png");await g.click("#pop [data-v='c:#e2373f']");await W();ok("Schriftfarbe",await J("S.objs.get('t').tc")=="#e2373f")
    await g.keyboard.press("Escape");await g.click("#helpBtn");await g.mouse.move(40,130);await W();ok("Hilfe",await g.is_visible("#helpTip"));await g.screenshot(path="tests/b_hilfe.png");await g.click("#helpBtn")
    nh=await J("[...document.querySelectorAll('header button,#tools button')].filter(b=>!b.dataset.h).length");ok("Hilfetext ueberall",nh==0)
    await g.reload();await g.evaluate("localStorage.setItem('al-mindmap-profi','1')");await g.reload();await g.wait_for_selector("body[data-bereit]");ok("Nach Neuladen alles da",await g.locator(".proj").count()==5)
    # boese Daten
    ok("Pruefung",await J("pruefe({id:'a',t:'s',v:[1,'x'],fill:'red\"onload=1',k:'x y',text:'<script>',x:1/0}).fill===undefined&&pruefe({id:'a',t:'i',v:[1,'x'],src:'http://x'})===null&&pruefe({id:'a b',t:'s',v:[1,'x']})===null"))
    import re
    t=open("dist/AL-Mindmap.html",encoding="utf8").read();ok("Keine Emojis, kein Eszett",not re.search("[\U0001F000-\U0001FAFF\u2600-\u27BF]",t) and "ß" not in t)
    ok("Keine Fehler",not errs,errs);await b.close();print("Fehlgeschlagen:",bad)
asyncio.run(main())
