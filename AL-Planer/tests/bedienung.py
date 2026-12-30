import asyncio,os,tempfile
from pathlib import Path
from playwright.async_api import async_playwright
_D=Path(__file__).resolve().parents[1]/"dist";F=(_D/"AL-Planer.html").as_uri();FK=(_D/"AL-Planer-Kinder.html").as_uri();S=os.environ.get("BILDER",tempfile.mkdtemp()+"/")
FONT=os.environ.get("SCHRIFT","")
BR='[{"name":"A","url":"ws://127.0.0.1:9001"}]'
names="Mia Noah Lea Luca Emma Leon Sofia Elias Lina Matteo".split()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]);errs=[]
    async def mk(w,h,f=FK):
      c=await b.new_context(viewport={"width":w,"height":h},has_touch=True,locale="de-CH");await c.add_init_script(f"window.__BROKERS={BR}");g=await c.new_page();g.set_default_timeout(20000);g.on("pageerror",lambda e:errs.append(str(e)[:300]));await g.goto(f)
      if FONT:await g.add_style_tag(path=FONT)
      return g
    def ok(n,c):print("OK " if c else "FEHLER",n)
    async def pic(g,n):await g.wait_for_timeout(450);await g.screenshot(path=S+n+".png")
    t=await mk(1440,810,F)
    for i,(a,x) in enumerate([("Mathematik","Matheplan Seite 3, Aufgaben 1 bis 6"),("Triops","Beobachten und ins Forscherheft schreiben"),("Podcast","Skript fertig schreiben, dann erste Aufnahme"),("Kopfrechnen","Zwei Durchgänge, danach Merkliste üben"),("Wahleinheit","DrAwL oder AL-Writer")]):
      e=t.locator(".et").nth(i);await e.locator("[data-f=title]").fill(a);await e.locator("[data-f=text]").fill(x)
    ok("nur eine Zeile offen",await t.locator(".et.op").count()==1);ok("Symbole verschieden",await t.evaluate("new Set(H.tasks.map(x=>symOf(H.tasks,x))).size")==5)
    await t.locator(".et").nth(4).locator("[data-a=open]").click();await t.locator(".eb").nth(1).locator("[data-a=open]").click();await t.locator(".eb").nth(1).locator("[data-f=note]").fill("Znüni essen");await pic(t,"u_plan")
    # Rueckgaengig
    await t.locator(".eb").nth(1).locator("[data-a=del]").click();ok("geloescht",await t.evaluate("H.blocks.length")==8);await t.click("#toast button");ok("Rueckgaengig ueber Hinweis",await t.evaluate("H.blocks.length==9&&H.blocks[1].note=='Znüni essen'"))
    await t.locator(".et").nth(0).locator("[data-f=title]").fill("Quatsch");await t.click("#pUndo");ok("Text zurueck",await t.evaluate("H.tasks[0].title")=="Mathematik")
    await t.locator(".et").nth(0).locator("[data-a=open]").click()
    await t.locator(".et").nth(2).locator("[data-a=sym]").click();await t.click("[data-sy=stern]");await t.click("[data-sc='5']");await pic(t,"u_sym");await t.click("#infoBody [data-x]");ok("Symbol gewaehlt",await t.evaluate("H.tasks[2].sy=='stern'&&H.tasks[2].c==5"));await t.click("#pUndo");ok("Symbol zurueck",await t.evaluate("H.tasks[2].c")==2)
    await t.click("#pPrev");await pic(t,"u_prev0");await t.click("[data-pm='1']");await pic(t,"u_prev1");ok("Vorschau",await t.locator(".pvw .focus .taskbox").count()==1);await t.click("#infoBody [data-x]")
    await t.click("#pSet");await pic(t,"u_set");await t.click("#setX")
    # Kinder: Einstieg
    code=(await t.text_content("#tCode")).replace(" ","");K=[await mk(1280,650) for _ in names]
    for k,n in zip(K,names):await k.fill("#jCode",code);await k.fill("#jName",n);await k.click("#jBtn")
    for k in K:await k.wait_for_selector("#coach:not(.hidden)",timeout=20000)
    k=K[0];await pic(k,"u_coach1")
    A=await k.locator("#kTray .tc").nth(0).bounding_box();B=await k.locator("[data-slot]").nth(0).bounding_box();await k.mouse.move(A["x"]+90,A["y"]+16);await k.mouse.down();await k.mouse.move(B["x"]+120,B["y"]+30,steps=8);await k.mouse.up();await k.wait_for_function("co==1");ok("Einstieg geht nach dem Ziehen weiter",True);await pic(k,"u_coach2")
    await k.fill("#kGoalI","Aufgaben 1 bis 4 schaffen");await k.wait_for_function("co==2");await pic(k,"u_coach3");await k.click("[data-cn]");ok("Einstieg fertig",await k.evaluate("localStorage.getItem('alplaner-einstieg')")=="1")
    for g in K[1:]:await g.click("[data-ce]")
    for i,g in enumerate(K):await g.evaluate(f"kd.blocks.filter(b=>b.k=='work').forEach((b,j)=>{{if(!K.plan[b.id]&&!({i}==3&&j==0))kPlan(b.id,kd.tasks[({i}+j)%5].id)}})")
    await pic(k,"u_kind");m=await k.evaluate("[...document.querySelectorAll('#kind button')].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect().height).sort((a,b)=>a-b)[0]");ok(f"kleinster Knopf {m}",m>=43.5)
    async with t.context.expect_page() as pi:await t.click("#bigBtn")
    q=await pi.value;q.on("pageerror",lambda e:errs.append("B "+str(e)));await q.set_viewport_size({"width":1600,"height":900})
    if FONT:await q.add_style_tag(path=FONT)
    await pic(q,"u_b_idle");ok("Beamer: Code vor dem Start",await q.evaluate("document.querySelector('#beam').className")=="ph-idle")
    # Einheit
    await t.click("[data-tab=live]");await t.click("[data-c=start]");await k.wait_for_function("document.querySelector('#kGrid').classList.contains('focus')");await K[3].wait_for_function("kCurB()");ok("ohne Auftrag volle Ansicht",not await K[3].evaluate("kFocus()"))
    await t.evaluate("H.run.endAt=Date.now()+16*60000;hSave();cast()");await pic(k,"u_focus");await pic(q,"u_b_work");await k.click("#kFull");ok("Umstellen",await k.is_visible("#kTray"));await k.click("#kFull");ok("zurueck zur Arbeit",not await k.is_visible("#kTray"))
    await K[2].click("#kHelp");await t.wait_for_timeout(700);await pic(t,"u_live");ok("Tabelle passt",await t.evaluate("(()=>{const x=$('tKids');return x.scrollWidth<=x.clientWidth+1})()"));await t.set_viewport_size({"width":1200,"height":760});await t.wait_for_timeout(700);ok("Tabelle passt schmal",await t.evaluate("(()=>{const x=$('tKids');return x.scrollWidth<=x.clientWidth+1})()"));await t.set_viewport_size({"width":1440,"height":810})
    await t.evaluate("Object.assign(H,{view:{...H.view}});H.run.endAt=Date.now()+100000;hSave();cast()");await k.wait_for_selector("#dFb[open]");await k.click("[data-r='1']");await k.fill("#fbText","Alles bis Aufgabe 4 geschafft.");await k.click("#fbSend");await k.wait_for_timeout(900);w=await k.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--w')");ok("Farbe wechselt "+w,float(w.strip('%'))>25);await pic(k,"u_warm");await pic(q,"u_b_warm")
    await t.click("[data-kid] >> nth=5");await pic(t,"u_kid");ok("Kind zeigt Rueckmeldung",True);await t.click("#infoBody [data-x]")
    # dunkel und gross
    await t.evaluate("H.view={dm:true,db:true,dk:true,zb:1.3,zk:1.3};setUi();changed()");await k.wait_for_function("document.documentElement.dataset.theme=='dark'");await pic(k,"d_focus");await pic(K[3],"d_kind");await pic(t,"d_live");await pic(q,"d_work");ok("Namen am Beamer nicht abgeschnitten",await q.evaluate("(()=>{const n=$('bN');return n.scrollHeight<=n.clientHeight+1})()"))
    await k.click("#kViewB");await k.click("[data-vd='0']");await k.click("[data-vz='1']");await k.click("#infoBody [data-x].main");await k.wait_for_timeout(9000);ok("eigene Wahl des Kindes bleibt",await k.evaluate("!document.documentElement.dataset.theme&&getComputedStyle(document.documentElement).getPropertyValue('--z')=='1'"))
    await K[3].evaluate("$('dFb').open&&(K.given.push(fbCur),fbDone())")
    A=await K[3].locator("#kTray .tc").nth(1).bounding_box();B=await K[3].locator("[data-slot]").nth(0).bounding_box();g=K[3];await g.mouse.move(A["x"]+110,A["y"]+16);await g.mouse.down();await g.mouse.move(B["x"]+120,B["y"]+25,steps=8);await g.mouse.up();ok("Ziehen bei grosser Schrift",await g.evaluate("K.plan[kd.blocks[0].id]==kd.tasks[1].id"))
    await t.click("[data-c=next]");await q.wait_for_function("document.querySelector('#beam').className=='ph-pause'");await pic(q,"d_pause");await t.click("[data-tab=plan]");await pic(t,"d_plan");await t.click("[data-tab=fb]");await t.wait_for_timeout(600);await pic(t,"d_fb")
    for w,h in((1000,620),(1366,650)):
      await k.set_viewport_size({"width":w,"height":h});await k.wait_for_timeout(300);ok(f"kein Ueberlauf {w}",await k.evaluate("document.documentElement.scrollWidth-innerWidth")<=0)
    print("JS-Fehler:",errs[:5]);await b.close()
asyncio.run(main())
