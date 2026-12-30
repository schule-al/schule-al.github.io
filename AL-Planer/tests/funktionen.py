import asyncio,time
import os,tempfile
from pathlib import Path
from playwright.async_api import async_playwright
_D=Path(__file__).resolve().parents[1]/"dist";F=(_D/"AL-Planer.html").as_uri();FK=(_D/"AL-Planer-Kinder.html").as_uri();S=tempfile.mkdtemp()+"/"
BR='[{"name":"A","url":"ws://127.0.0.1:9001"}]'
names="Mia Noah Lea Luca Emma Leon Sofia Elias Lina Matteo Anna Liam Elin Nino Alina Levin Lara Gian Nora Finn Jana Tim Yara Ben Ida".split()
S=os.environ.get("BILDER",S)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]);errs=[]
    async def mk(w,h,f=FK):
      c=await b.new_context(viewport={"width":w,"height":h},has_touch=True);await c.add_init_script(f"window.__BROKERS={BR};try{{localStorage.setItem('alplaner-einstieg','1')}}catch(e){{}}");g=await c.new_page();g.set_default_timeout(20000);g.on("pageerror",lambda e:errs.append(str(e)[:300]));await g.goto(f);return g
    def ok(n,c):print("OK " if c else "FEHLER",n)
    t=await mk(1920,950,f=F)
    # Vorarchiv: gestern
    await t.evaluate("""store.set("alplaner-archiv",{alt:{did:"alt",day:"2026-12-18",e:[{kid:"Mia",un:"1. Einheit",task:"Triops",from:1,to:2,r:1,x:"gut"},{kid:"Mia",un:"2. Einheit",task:"Lesen",from:1,to:2,r:1,x:"x"}],f:[["Mia","Triops"]],o:[{t:"Triops",x:"",c:1},{t:"Lesen",x:"Kapitel 3",c:2},{t:"Mathematik",x:"",c:0}],k:["Mia"]}})""")
    for i,(a,x) in enumerate([("Mathematik","Matheplan Seite 3, Aufgaben 1 bis 6"),("Triops","Beobachten und ins Forscherheft schreiben"),("Podcast","Skript fertig schreiben, dann erste Aufnahme"),("Kopfrechnen","Zwei Durchgänge, danach Merkliste üben"),("Wahleinheit","Zahlencode oder DrAwL")]):
      e=t.locator(".et").nth(i);await e.locator("[data-f=title]").fill(a);await e.locator("[data-f=text]").fill(x)
    await t.locator(".et").nth(2).locator("[data-f=title]").click();await t.locator(".et").nth(2).locator("[data-f=max]").fill("2");await t.locator(".et").nth(2).locator("[data-a=open]").click()
    # Ziehen am Griff
    g=t.locator(".eb .grip");A=await g.nth(5).bounding_box();B=await g.nth(1).bounding_box()
    await t.mouse.move(A["x"]+10,A["y"]+15);await t.mouse.down();await t.mouse.move(A["x"]+10,B["y"]+5,steps=15);await t.mouse.up()
    ok("Ablauf ziehen hoch",await t.evaluate("H.blocks[1].title")=="Grosse Pause")
    A=await g.nth(1).bounding_box();B=await g.nth(5).bounding_box();await t.mouse.move(A["x"]+10,A["y"]+15);await t.mouse.down();await t.mouse.move(A["x"]+10,B["y"]+25,steps=15);await t.mouse.up()
    ok("Ablauf ziehen runter",await t.evaluate("H.blocks[5].title")=="Grosse Pause")
    g=t.locator(".et .grip");A=await g.nth(1).bounding_box();B=await g.nth(0).bounding_box();await t.mouse.move(A["x"]+10,A["y"]+15);await t.mouse.down();await t.mouse.move(A["x"]+10,B["y"]-10,steps=15);await t.mouse.up()
    ok("Auftrag ziehen",await t.evaluate("H.tasks[0].title")=="Triops");await g.nth(0).focus();await t.keyboard.press("ArrowDown");ok("Auftrag mit Tastatur",await t.evaluate("H.tasks[0].title")=="Mathematik")
    # Vorlage, naechster Tag, Sammlung
    await t.click("#vSave");await t.fill("#vName","Montag");await t.click("#vOk")
    await t.click("[data-n='1']");await t.locator(".et").nth(0).locator("[data-f=title]").fill("Geometrie")
    ok("Naechster Tag getrennt",await t.evaluate("H.tasks[0].title=='Mathematik'&&H.next.tasks[0].title=='Geometrie'"))
    await t.click("#addTask");await t.click("#colBtn");await t.fill("#cQ","mathe");await t.click("[data-ca]:not([disabled])");await t.screenshot(path=S+"n_samml.png");await t.click("#infoBody [data-x]")
    ok("Aus Sammlung",await t.evaluate("H.next.tasks.map(t=>t.title).join()")=="Geometrie,Triops,Podcast,Kopfrechnen,Wahleinheit,Mathematik")
    await t.wait_for_timeout(300);await t.screenshot(path=S+"n_plan.png")
    await t.click("[data-n='0']");await t.locator(".eb").nth(0).locator("[data-a=open]").click();await t.locator(".eb").nth(0).locator("[data-f=auto]").click();ok("auto gesetzt",await t.evaluate("H.blocks[0].auto"))
    code=(await t.text_content("#tCode")).replace(" ","");kids=[await mk(1280,620) for _ in range(25)]
    async def join(k,n):
      await k.fill("#jCode",code);await k.fill("#jName",n);await k.click("#jBtn");await k.wait_for_selector("#kind:not(.hidden)",timeout=60000)
    await asyncio.gather(*[join(k,names[i]) for i,k in enumerate(kids)]);k=kids[0]
    await k.wait_for_function("K.open&&K.open.length==2");ok("Offenes vom letzten Mal","Lesen" in await k.text_content("#kOpen") and "war noch offen" in await k.text_content("#kTray"));await k.screenshot(path=S+"n_kind1.png")
    # Plaetze: alle wollen Podcast in Einheit 1
    await asyncio.gather(*[g.evaluate("kPlan(kd.blocks[0].id,kd.tasks.find(t=>t.title=='Podcast').id)") for g in kids]);await asyncio.gather(*[g.wait_for_function("K.ack>=K.rev",timeout=20000) for g in kids]);await t.wait_for_timeout(300)
    n=await t.evaluate("Object.values(H.kids).filter(k=>k.plan[H.blocks[0].id]==H.tasks.find(t=>t.title=='Podcast').id).length");m=[await g.evaluate("K.plan[kd.blocks[0].id]?1:0") for g in kids];ok(f"Plaetze: Lehrperson {n}, Kinder {sum(m)}",n==2 and sum(m)==2)
    z=kids[m.index(0)];await z.locator("#kTray .tc").nth(2).click(position={"x":40,"y":12});ok("voll markiert",await z.locator("[data-slot].full").count()==1);await z.screenshot(path=S+"n_voll.png");await z.locator("[data-slot]").nth(0).click();ok("voll abgewiesen","voll" in await z.text_content("#toast"))
    for i,g in enumerate(kids):await g.evaluate(f"kd.blocks.filter(b=>b.k=='work').forEach((b,j)=>{{const t=kd.tasks[({i}+j)%5];if(!K.plan[b.id]&&t.title!='Podcast'&&{i}!=7)kPlan(b.id,t.id)}})")
    # Ziel, Hilfe, fertig, Nachricht
    await k.fill("#kGoalI","Aufgaben 1 bis 4 schaffen");await k.wait_for_timeout(900)
    await t.click("[data-tab=live]");await t.evaluate("window._s=[];synth=(c,o,k)=>{_s.push(k)};0");await t.click("[data-c=start]")
    await k.wait_for_function("kCurB()");await k.click("#kHelp");await k.wait_for_timeout(500);await kids[3].click("#kHelp");await k.click("#kNow [data-fin]")
    await t.fill("#mIn","In 5 Minuten bitte Znüni bereitlegen");await t.click("#mForm button");await t.wait_for_timeout(1500)
    ok("Hilfe-Liste",await t.locator("#tQ [data-hd]").count()==2);ok("Platz 2","Platz 2" in await kids[3].text_content("#kHelp"));ok("Nachricht beim Kind","Znüni" in await k.text_content("#kMsg"))
    ok("fertig bei Lehrperson",await t.locator("#tKids [title='Auftrag fertig']").count()>=1);ok("Ziel gespeichert",await t.evaluate("Object.values(H.kids).find(k=>k.name=='Mia').goals[H.blocks[0].id]")=="Aufgaben 1 bis 4 schaffen")
    await t.screenshot(path=S+"n_live.png");await k.screenshot(path=S+"n_kind2.png")
    async with t.context.expect_page() as pi:await t.click("#bigBtn")
    q=await pi.value;q.on("pageerror",lambda e:errs.append("B "+str(e)));await q.set_viewport_size({"width":1920,"height":1080});await q.wait_for_timeout(900);await q.screenshot(path=S+"n_beam.png")
    await t.locator("#tQ [data-hd]").nth(0).click();await k.wait_for_function("!K.help");ok("Hilfe erledigt",True)
    await k.click("#kMsg button");ok("Nachricht weg",await k.locator(".mbar").count()==0)
    await k.reload();await k.wait_for_selector("#kind:not(.hidden)");ok("nach Neuladen alles da",await k.evaluate("Object.keys(K.fin).length==1&&Object.values(K.goals).length==1&&K.msgOk==kd.msg.id"))
    # Rueckmeldung mit Ziel
    await t.evaluate("H.blocks[0].s=Date.now()-22*60000;H.run.endAt=Date.now()+170000;hSave();cast()");await k.wait_for_selector("#dFb[open]");ok("Ziel in Rueckmeldung","1 bis 4" in await k.text_content("#fbGoal") and await k.is_checked("#fbFin"));await k.screenshot(path=S+"n_fb.png")
    await k.click("[data-r='0']");await k.fill("#fbText","Alles geschafft");await k.click("#fbSend");await t.wait_for_timeout(700)
    # automatisch weiter
    await t.evaluate("_s=[];H.run.endAt=Date.now()+600;cast()");await t.wait_for_timeout(2000);ok("Glocke",await t.evaluate("_s.join()+H.run.st")=="bellover");await t.wait_for_function("H.run.i==H.blocks[1].id&&H.run.st=='run'",timeout=9000);ok("automatisch weiter",True)
    await t.click("[data-tab=fb]");await t.wait_for_timeout(700);x=await t.text_content("#fList");ok("Auswertung mit Ziel und fertig","Ziel: Aufgaben 1 bis 4" in x and "nicht fertig" in x);await t.screenshot(path=S+"n_fb_t.png")
    # Hilfe-Modus
    await k.evaluate("$('dFb').open&&$('dFb').close()");await k.click("[data-hm]:visible");h0=await k.evaluate("K.help");await k.click("#kHelp");ok("Hilfe-Modus erklaert, loest nichts aus",await k.is_visible("#tip") and await k.evaluate("K.help")==h0);await k.screenshot(path=S+"n_hm.png");await k.click("[data-hm]:visible")
    # neuer Tag laedt naechsten
    await t.click("[data-tab=plan]");await t.click("#newDay");await t.click("[data-y]");await t.wait_for_timeout(400);ok("Neuer Tag laedt Vorbereitetes",await t.evaluate("H.tasks[0].title=='Geometrie'&&!H.next&&!H.msg"))
    await t.click("#vLoad");await t.click("[data-v='0']");await t.wait_for_timeout(300);ok("Vorlage geladen",await t.evaluate("H.tasks[0].title=='Mathematik'&&H.tasks[2].max==2"))
    # alter Stand aus Vorversion
    o=await mk(1300,800,f=F);await o.evaluate("""store.set("alplaner-lehr",{v:1,day:today(),did:"d1",code:"BCDFGH",start:"08:20",fbMin:3,m:2,sound:true,ks:false,blocks:[{id:"a",k:"work",min:25,title:"",note:""}],tasks:[{id:"t",title:"X",text:"",links:[],c:0}],run:{i:null,st:"idle",total:0,rem:0,endAt:0},kids:{q:{name:"Mia",rev:5,plan:{a:"t"}}},fb:{},log:{},dirty:false})""");await o.reload();await o.wait_for_timeout(500);await o.click("[data-tab=live]");await o.wait_for_timeout(700);await o.click("[data-c=start]");await o.click("[data-tab=fb]");await o.wait_for_timeout(600);ok("alter Speicherstand laeuft",True)
    for w,h in((1000,620),(1366,650)):
      await k.set_viewport_size({"width":w,"height":h});await k.wait_for_timeout(300);print("Ueberlauf",w,await k.evaluate("document.documentElement.scrollWidth-innerWidth"))
    print("JS-Fehler:",errs[:5]);await b.close()
asyncio.run(main())
