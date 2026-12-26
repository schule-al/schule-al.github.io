import asyncio,sys
from playwright.async_api import async_playwright
import os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F="file://"+os.getcwd()+"/dist/AL-Mindmap.html"
N=int(sys.argv[1]) if len(sys.argv)>1 else 5
BR='[{"name":"Tot","url":"ws://127.0.0.1:9000"},{"name":"A","url":"ws://127.0.0.1:9001"}]'
bad=0
def ok(n,c,x=""):
  global bad
  if not c: bad+=1
  print("OK    " if c else "FEHLER",n,x if not c else "",flush=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]);errs=[]
    async def mk():
      c=await b.new_context(viewport={"width":1366,"height":768});await c.add_init_script("window.__BROKERS="+BR);g=await c.new_page();g.on("pageerror",lambda e:errs.append(str(e)));await g.goto(F);await g.wait_for_selector("body[data-bereit]");return g
    async def rein(g,name,code): await g.click("[data-art=rein]");await g.fill("#iName",name);await g.fill("#iCode",code.lower());await g.click("#bRein")
    async def gleich(G,s=30):
      for _ in range(s*4):
        h=[await g.evaluate("Raum.pruefsumme()+'|'+S.objs.size") for g in G]
        if len(set(h))==1: return True
        await asyncio.sleep(.25)
      return False
    a=await mk();await a.click("[data-art=neu]");await a.fill("#iName","Mia");await a.click(".karte[data-b=mind]");await a.click(".vl[data-i='4']");await a.wait_for_selector(".codeGross");code=(await a.inner_text(".codeGross")).strip();ok("Code "+code,len(code)==6)
    G=[a]
    for i in range(N-1): g=await mk();await rein(g,["Noah","Lea","Luca","Emma","Leon","Sofia","Elias"][i%7],code);G.append(g)
    for g in G[1:]: await g.wait_for_selector("body:not(.home) #sv",timeout=25000)
    ok("Alle im Raum",await gleich(G));await a.screenshot(path="tests/z_code.png");await a.click("#modal [data-zu]")
    # alle gleichzeitig
    async def baue(g,i):
      for k in range(4):
        await g.evaluate("([i,k])=>{tu(()=>{const n=neuerAst(k%2?'n1':'root',{text:'Kind '+i+' Idee '+k});if(k==3)upd('n2',{text:'geaendert von '+i})})}",[i,k]);await g.wait_for_timeout(120+i*30)
    await asyncio.gather(*[baue(g,i) for i,g in enumerate(G)])
    ok("Gleichzeitig schreiben: alle gleich",await gleich(G));ok("Nichts verloren",await a.evaluate("[...S.objs.values()].filter(o=>!o.del&&/^Kind/.test(o.text||'')).length")==4*N)
    for i,g in enumerate(G): await g.mouse.move(500+i*60,300+i*40);await g.wait_for_timeout(140);await g.mouse.move(520+i*60,310+i*40)
    await a.wait_for_timeout(600);ok("Mauszeiger sichtbar",await a.locator(".zg").count()>=N-2,await a.locator(".zg").count())
    await G[1].evaluate("()=>{sel=['n1'];S.neu()}");await G[1].mouse.move(700,420);await G[1].wait_for_timeout(200);await G[1].mouse.move(720,430);await a.wait_for_timeout(400);await a.evaluate("allesZeigen()");await a.wait_for_timeout(200);await a.screenshot(path="tests/z_raum.png")
    # Rueckgaengig nur eigenes
    n=await a.evaluate("[...S.objs.values()].filter(o=>!o.del).length");await a.keyboard.press("Control+z");await gleich(G);ok("Rueckgaengig nur eigener Schritt",await a.evaluate("[...S.objs.values()].filter(o=>!o.del).length")==n-1)
    # Abstimmen
    await a.evaluate("put({id:'vote',t:'m',r:5,n:3,on:1})");await gleich(G)
    for g in G: await g.evaluate("['n1','n2','n3','n4'].forEach(i=>stimme(i,1))")
    ok("Abstimmen gleich",await gleich(G));ok("Punkte stimmen",await G[-1].evaluate("[...punkte(S.objs).values()].reduce((a,b)=>a+b,0)")==3*N)
    # Bild im Raum, Unterbruch
    g=G[1];await g.evaluate("Net.conns.forEach(c=>c.ws.close())");await g.evaluate("tu(()=>neuerAst('root',{text:'ohne Netz'}))");await a.evaluate("tu(()=>neuerAst('root',{text:'waehrenddessen'}))");ok("Nach Unterbruch wieder gleich",await gleich(G,40))
    # Neu laden und wieder hinein
    await g.reload();await g.wait_for_selector("body[data-bereit]");ok("Projekt auch beim zweiten Kind gespeichert",await g.locator(".proj").count()==1);await a.evaluate("tu(()=>neuerAst('root',{text:'neu waehrend weg'}))");await g.click(".proj .mehr");await g.click("#pop [data-v=raum]");await g.wait_for_timeout(500);ok("Wieder im Raum",await gleich(G,30))
    # Ersteller geht, andere arbeiten weiter
    await a.click("#bHeim");await a.wait_for_timeout(400);R=G[1:];await R[0].evaluate("tu(()=>neuerAst('root',{text:'ohne Mia'}))");ok("Raum lebt ohne Ersteller weiter",await gleich(R) if len(R)>1 else True)
    z=await mk();await rein(z,"Nino",code);await z.wait_for_selector("body:not(.home) #sv",timeout=25000);ok("Spaet beitreten",await gleich(R+[z]))
    y=await mk();await rein(y,"Falsch","AAAAAA");await y.wait_for_function("document.getElementById('reinMsg').classList.contains('rot')",timeout=30000);ok("Falscher Code meldet sich",True)
    ok("Keine Fehler",not errs,errs[:3]);await b.close();print("Fehlgeschlagen:",bad)
asyncio.run(main())
