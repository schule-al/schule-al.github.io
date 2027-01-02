import asyncio,os,math
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from playwright.async_api import async_playwright
F="file://"+os.getcwd()+"/dist/AL-Mindmap.html"
bad=0
def ok(n,c,x=""):
  global bad
  if not c: bad+=1
  print("OK    " if c else "FEHLER",n,x if not c else "",flush=True)
L="[...S.objs.values()].filter(o=>!o.del)"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]);errs=[]
    async def mk(w=1366,h=768,br="[]",**k):
      c=await b.new_context(viewport={"width":w,"height":h},**k);await c.add_init_script("window.__BROKERS="+br);g=await c.new_page();g.on("pageerror",lambda e:errs.append(str(e)));await g.goto(F);await g.wait_for_selector("body[data-bereit]");return g
    mid=lambda g,q:g.evaluate("q=>{const o=[...S.objs.values()].find(o=>!o.del&&(o.id===q||o.text===q)),b=VW.B.get(o.id),r=stage.getBoundingClientRect();return [r.left+cam.x+(b.x+b.w/2)*cam.z,r.top+cam.y+(b.y+b.h/2)*cam.z]}",q)
    async def zieh(g,a,z,n=10): await g.mouse.move(*a);await g.mouse.down();await g.mouse.move(*z,steps=n);await g.mouse.up();await g.wait_for_timeout(350)
    async def hd(g,n): h=await g.locator(f"[data-hd={n}]").bounding_box();return [h["x"]+h["width"]/2,h["y"]+h["height"]/2]
    async def frei(g):
      return await g.evaluate("""()=>{let n=0;for(const id of [...VW.B.keys()].filter(lebt)){sel=[id];male();const c=$('ctx').getBoundingClientRect();for(const h of overG.querySelectorAll('[data-hd]')){const q=h.getBoundingClientRect(),x=q.left+q.width/2,y=q.top+q.height/2;if(x>c.left&&x<c.right&&y>c.top&&y<c.bottom)n++}}sel=[];male();return n}""")
    W=lambda g,t=700:g.wait_for_timeout(t)
    g=await mk();ok("Ohne Projekt kein Weiterarbeiten",not await g.is_visible("#weiter"))
    # Vorlagen
    await g.click(".karte[data-b=mind]");await W(g,300);n=await g.locator(".vl:visible").count();await g.screenshot(path="tests/u_vorl.png");await g.click(".vfilter [data-z=Sprache]");m=await g.locator(".vl:visible").count();ok("Filter",n==14 and m==5,(n,m));await g.click(".vfilter [data-z='']");await g.fill("#vSuche","tier");ok("Suche",await g.locator(".vl:visible").count()==1);await g.fill("#vSuche","qqq");ok("Nichts gefunden",await g.is_visible(".vnix"));await g.keyboard.press("Escape")
    ok("Jede Vorlage eingeteilt",await g.evaluate("Object.values(VORLAGEN).flat().every(v=>Object.values(ZWECK).flat().includes(v.name))"))
    # Tutorials
    i=lambda:g.evaluate("tutorial.i")
    async def tut(t): await g.click("#bTut");await g.click(f"#modal [data-t={t}]");await W(g,500)
    await tut("dia");await g.mouse.dblclick(*await mid(g,"s1"));await g.keyboard.type("Aufstehen");await g.mouse.click(300,650);await W(g);ok("Dia 1",await i()==1);await g.mouse.click(*await mid(g,"s1"));await W(g,300);await g.screenshot(path="tests/u_tutdia.png");await g.mouse.click(*await hd(g,"pf-s"));await g.keyboard.type("Essen");await g.keyboard.press("Escape");await W(g);ok("Dia 2",await i()==2)
    await g.click(".tool[data-t=form]");await g.click("#pop [data-v=raute]");await g.mouse.click(1050,600);await W(g);ok("Dia 3",await i()==3);await g.click(".tool[data-t=linie]");await g.click("#pop [data-v=winkel]");await zieh(g,await mid(g,"Essen"),[1050,600]);await W(g);ok("Dia 4",await i()==4);await g.mouse.click(*await mid(g,"s1"));await W(g,250);await g.click("#ctx [data-c=fill]");await g.click("#pop [data-v='#ffe7c2']");await W(g);ok("Dia fertig",await i()==5);await g.click("#tut [data-e]");await g.click("#bHeim");await W(g,300)
    ok("Weiterarbeiten sichtbar",await g.is_visible("#weiter"));await g.screenshot(path="tests/u_home.png")
    await tut("white");await g.click(".tool[data-t=notiz]");await g.mouse.click(700,350);await g.keyboard.type("Idee");await g.mouse.click(1000,650);await W(g);ok("White 1",await i()==1);m=await mid(g,"Idee");await zieh(g,m,[m[0]-150,m[1]+90]);await W(g);ok("White 2",await i()==2);await g.click(".tool[data-t=stift]");await W(g,200);await g.click(".tool[data-t=stift]");await zieh(g,[850,250],[1000,320]);await W(g);ok("White 3",await i()==3);await g.click(".tool[data-t=radierer]");await zieh(g,[925,230],[925,340],30);await W(g);ok("White 4",await i()==4);await g.click(".tool[data-t=sel]");await g.mouse.click(*await mid(g,"Idee"));await W(g,250);await g.click("#ctx [data-c=fill]");await g.click("#pop [data-v='#bfe3ff']");await W(g);ok("White fertig",await i()==5);await g.click("#bHeim");await W(g,300)
    await tut("info");await g.mouse.dblclick(*await mid(g,"t"));await g.keyboard.type("Katzen");await g.mouse.click(200,650);await W(g);ok("Info 1",await i()==1);await g.mouse.dblclick(*await mid(g,"c1"));await g.locator(".dz [data-f=w]").nth(0).fill("9");await g.click("[data-ok]");await W(g);ok("Info 2",await i()==2);await g.click(".tool[data-t=symbol]");await g.click("#pop [data-v=heart]");q=await mid(g,"t");await g.mouse.click(q[0],q[1]+90);await W(g);ok("Info 3",await i()==3);h=await hd(g,"g-se");await zieh(g,h,[h[0]+40,h[1]+40]);await W(g);ok("Info 4",await i()==4);await g.click(".tool[data-t=text]");await g.mouse.click(q[0]-100,q[1]+190);await g.keyboard.type("Sie schlafen viel");await g.mouse.click(200,650);await W(g);ok("Info fertig",await i()==5);await g.screenshot(path="tests/u_tutinfo.png");await g.click("#bHeim");await W(g,300)
    # Leiste beim Element
    await g.evaluate("profi=true");await g.click(".karte[data-b=mind]");await g.click(".vl[data-i='9']");await W(g,300);await g.mouse.click(*await mid(g,"Quellen"));await W(g,300);c=await g.locator("#ctx").bounding_box();m=await mid(g,"Quellen");ok("Leiste nahe",abs(c["y"]+c["height"]/2-m[1])<230,(c,m));await g.screenshot(path="tests/u_ctx.png")
    over=await g.evaluate("""()=>{let n=0;for(const id of [...VW.B.keys()].filter(lebt)){sel=[id];male();const c=$('ctx').getBoundingClientRect(),b=VW.B.get(id),s=stage.getBoundingClientRect(),y=s.top+cam.y+b.y*cam.z;const x=s.left+cam.x+b.x*cam.z;if(c.bottom>y&&c.top<y+b.h*cam.z&&c.right>x&&c.left<x+b.w*cam.z)n++}return n}""");q=await frei(g);ok("Leiste verdeckt keine Plus-Knoepfe",q==0,q)
    q=await g.evaluate("""()=>{let v=0,n=0;for(const id of [...VW.B.keys()].filter(lebt)){sel=[id];male();const c=$('ctx').getBoundingClientRect(),s=stage.getBoundingClientRect();n++;for(const b of VW.B.values())if(b.n){const x=s.left+cam.x+(b.x+b.w/2)*cam.z,y=s.top+cam.y+(b.y+b.h/2)*cam.z;if(x>c.left&&x<c.right&&y>c.top&&y<c.bottom)v++}}return v/n}""");ok("Verdeckt im Schnitt hoechstens einen halben Ast",q<.5,q);ok("Leiste verdeckt nie das Element selbst",over==0,over)
    await g.evaluate("sel=['n1'];male()");await g.keyboard.press("Delete");await W(g,250);ok("Knopf Zurueckholen",await g.is_visible("#toast button"));await g.evaluate("tu(()=>neuerAst('root',{text:'spaeter'}))");await g.click("#toast button");await W(g,250);ok("Zurueckgeholt, Spaeteres bleibt",await g.evaluate("!!lebt('n1')&&"+L+".some(o=>o.text==='spaeter')&&kinder('n1').length>1"))
    await g.evaluate("zoom(3)");await W(g,200);ok("Karte erscheint",await g.is_visible("#karte"));k=await g.locator("#karte").bounding_box();x0=await g.evaluate("cam.x");await g.screenshot(path="tests/u_karte.png");await g.mouse.click(k["x"]+8,k["y"]+20);ok("Karte bewegt",await g.evaluate("cam.x")!=x0);await g.click("#bAlles");await W(g,900);ok("Karte verschwindet",not await g.is_visible("#karte"));await g.click("#bHeim");await W(g,300)
    # Ausrichten, Farben, Pinsel, Kontextmenue
    await g.click(".karte[data-b=white]");await g.click(".vl[data-i='0']");await W(g,300);await g.evaluate("""()=>{tu(()=>[[0,0],[210,60],[520,30]].forEach(([x,y],i)=>put({id:'q'+i,t:'s',k:'rund',x,y,w:140,h:80,text:'F'+i,fill:'#e3edff',stroke:'#2f6fdf',z:i})));sel=['q0','q1','q2'];male();allesZeigen()}""");await W(g,300)
    q=await frei(g);ok("Leiste verdeckt keine Pfeile",q==0,q);await g.evaluate("sel=['q0','q1','q2'];male()");await g.click("#ctx [data-c=aus]");await g.screenshot(path="tests/u_aus.png");await g.click("#pop [data-v=o]");await g.click("#ctx [data-c=aus]");await g.click("#pop [data-v=vh]");await W(g,200);ok("Ausrichten",await g.evaluate("[0,1,2].map(i=>lebt('q'+i)).map(o=>o.x+','+o.y).join()")=="0,0,260,0,520,0")
    await g.evaluate("sel=['q0'];male()");await g.click("#ctx [data-c=fill]");await g.click("#pop [data-v='#e2373f']");await g.click("#ctx [data-c=fill]");ok("Zuletzt benutzt","Zuletzt" in await g.inner_text("#pop"));await g.keyboard.press("Escape")
    await g.evaluate("sel=['q0'];male()");await g.click("#ctx [data-c=mehr]");await g.click("#ctx [data-c=stil]");await g.mouse.click(*await mid(g,"q1"));await W(g,200);ok("Aussehen uebertragen",await g.evaluate("lebt('q1').fill")=="#e2373f");await g.mouse.click(300,650);ok("Pinsel aus",await g.evaluate("pinsel===null"))
    await g.mouse.click(*await mid(g,"q2"),button="right");await W(g,200);await g.screenshot(path="tests/u_menue.png");await g.click("#pop [data-v=kopie]");await g.mouse.click(500,620,button="right");await g.click("#pop [data-v=rein]");await W(g,200);ok("Kopieren und hier einfuegen",await g.evaluate(L+".filter(o=>o.text==='F2').length")==2)
    # Formen erkennen
    await g.click(".tool[data-t=stift]");await g.click("#pop [data-v=sauber]");await g.keyboard.press("Escape");await g.click(".tool[data-t=stift]");await g.evaluate("popZu()")
    async def strich(P):
      await g.mouse.move(*P[0]);await g.mouse.down()
      for q in P[1:]: await g.mouse.move(*q)
      await g.mouse.up();await W(g,150);return await g.evaluate("(()=>{const o="+L+".filter(o=>o.z).sort((a,b)=>b.z-a.z)[0];return o.t+(o.k||'')})()")
    import random;random.seed(4);r=lambda:random.uniform(-3,3)
    def ecke(E,n=16): return [[a[0]+(z[0]-a[0])*t/n+r(),a[1]+(z[1]-a[1])*t/n+r()] for a,z in zip(E,E[1:]) for t in range(n)]
    X,Y=950,480
    ok("Kreis",await strich([[X+80*math.cos(t/40*6.3)+r(),Y+70*math.sin(t/40*6.3)+r()] for t in range(41)])=="skreis")
    ok("Rechteck",await strich(ecke([[X-90,Y-50],[X+90,Y-50],[X+88,Y+52],[X-90,Y+50],[X-90,Y-48]]))=="srechteck")
    ok("Dreieck",await strich(ecke([[X,Y-80],[X+90,Y+60],[X-90,Y+60],[X,Y-78]]))=="sdreieck")
    ok("Raute",await strich(ecke([[X,Y-80],[X+95,Y],[X,Y+80],[X-95,Y],[X,Y-78]]))=="sraute")
    ok("Linie",await strich(ecke([[X-200,Y],[X+150,Y+8]],40))=="c")
    ok("Kritzel bleibt",await strich([[X+t*6,Y+(t%6)*14] for t in range(30)])=="p");await g.screenshot(path="tests/u_formen.png")
    # Touch
    t=await mk(1366,768,has_touch=True);await t.tap(".karte[data-b=white]");await t.tap(".vl[data-i='0']");await W(t,600);ok("Tablet-Modus",await t.evaluate("TAB.an"));s=await t.context.new_cdp_session(t);T=lambda a,l:s.send("Input.dispatchTouchEvent",{"type":a,"touchPoints":[{"x":x,"y":y} for x,y in l]})
    async def halt(x,y): await T("touchStart",[(x,y)]);await W(t,750);await T("touchEnd",[]);await W(t,300)
    await halt(600,300);await t.screenshot(path="tests/u_lang.png");await t.tap("#pop [data-v=zettel]");await t.keyboard.type("Touch");await W(t,200);await t.touchscreen.tap(1000,650);await W(t,300);ok("Lange druecken: Zettel hier",await t.evaluate(L+".some(o=>o.text==='Touch')"));await halt(*await mid(t,"Touch"));ok("Menue auf Element",await t.locator("#pop [data-v=mehrere]").count()==1);v=await t.evaluate("S.undo.length");await t.tap("#pop [data-v=weg]");await W(t,200);ok("Loeschen per Menue",not await t.evaluate(L+".some(o=>o.text==='Touch')"));await t.tap("#toast button");await W(t,200);ok("Per Touch zurueck",await t.evaluate(L+".some(o=>o.text==='Touch')"))
    await t.tap("#bHeim");await W(t,300);await t.tap("#bEinst");await t.tap("[data-seg=leiste] [data-w=rechts]");await t.screenshot(path="tests/u_einst.png");await t.tap("#modal [data-zu]");await t.tap("#weiter button");await W(t,400);ok("Leiste rechts",(await t.locator("#tools").bounding_box())["x"]>1200);await t.tap(".tool[data-t=stift]");await W(t,200);pb=await t.locator("#pop").bounding_box();ok("Auswahl links der Leiste",pb["x"]+pb["width"]<1290,pb);await t.screenshot(path="tests/u_rechts.png")
    # Verbindung
    n1=await mk(br='[{"name":"A","url":"ws://127.0.0.1:9001"}]');await n1.click("[data-art=neu]");await n1.fill("#iName","Mia");await n1.click(".karte[data-b=mind]");await n1.click(".vl[data-i='0']");await W(n1,1500);x=await n1.inner_text("#netz");ok("Allein im Raum","Noch niemand" in x,x);await n1.keyboard.press("Escape");await n1.screenshot(path="tests/u_netz.png")
    await n1.evaluate("()=>{Net.conns.forEach(c=>{c.b={...c.b,url:'ws://127.0.0.1:9000'};c.ws.close()})}");await W(n1,10500);x=await n1.inner_text("#netz");ok("Unterbruch in Worten","unterbrochen" in x,x);await n1.evaluate("()=>{Net.conns.forEach(c=>{c.b={...c.b,url:'ws://127.0.0.1:9001'};c.wait=300})}")
    try: await n1.wait_for_function("document.getElementById('netz').textContent.includes('Wieder verbunden')",timeout=25000);ok("Wieder verbunden",True)
    except Exception: ok("Wieder verbunden",False,await n1.inner_text("#netz"))
    ok("Keine Fehler",not errs,errs[:4]);await b.close();print("Fehlgeschlagen:",bad)
asyncio.run(main())
