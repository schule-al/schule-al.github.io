import asyncio,json,os,re,subprocess,tempfile
from pathlib import Path
from playwright.async_api import async_playwright
_T=Path(__file__).resolve().parent;_D=_T.parent/"dist";F=(_D/"AL-Planer.html").as_uri();FK=(_D/"AL-Planer-Kinder.html").as_uri();T=tempfile.mkdtemp()+"/";S=os.environ.get("BILDER",T);FONT=os.environ.get("SCHRIFT","")
BR='[{"name":"A","url":"ws://127.0.0.1:9001"}]'
HAND="""Hallo Nic, hier der Plan.

> AL-Planer Plan
> Tag: Montag, 4.1.2027
> Beginn: 8.20
>
> Tagesablauf:
> * Einheit 25 Minuten
> * Pause (5 Min.)
> * Input, 10 min: Neues Thema
>   Notiz: Alle nach vorne
> * 2. Einheit - 20 Min.
> * Grosse Pause, 20'
> * Klassenrat, 15 Min.
>
> Aufträge
> 1. Mathematik
>    Matheplan Seite 3
>    1. zuerst lesen
>    Link: Lernseite = <https://schule-al.github.io/>
> 2) Podcast
>    Höchstens 4 Kinder
> 3. <img src=x onerror=alert(1)>

--
Gesendet von meinem iPhone"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]);errs=[]
    async def mk(f=F):
      c=await b.new_context(viewport={"width":1440,"height":810},locale="de-CH",accept_downloads=True);await c.grant_permissions(["clipboard-read","clipboard-write"]);await c.add_init_script(f"window.__BROKERS={BR};localStorage.setItem('alplaner-einstieg','1')");g=await c.new_page();g.set_default_timeout(15000);g.on("pageerror",lambda e:errs.append(str(e)[:300]));await g.goto(f)
      if FONT:await g.add_style_tag(path=FONT)
      return g
    def ok(n,c):print("OK " if c else "FEHLER",n)
    t=await mk()
    r=json.loads(await t.evaluate("x=>JSON.stringify(anyIn(x))",HAND));print([(x["k"],x["min"],x["title"],x["note"]) for x in r["blocks"]]);print([(x["title"],x["text"],x["links"],x["max"]) for x in r["tasks"]])
    ok("E-Mail von Hand",[x["k"] for x in r["blocks"]]==["work","pause","input","work","pause","other"] and [x["min"] for x in r["blocks"]]==[25,5,10,20,20,15] and r["start"]=="08:20" and r["tag"]=="2027-01-04" and r["blocks"][2]["title"]=="Neues Thema" and r["blocks"][5]["title"]=="Klassenrat")
    ok("Auftraege von Hand",len(r["tasks"])==3 and r["tasks"][0]["text"]=="Matheplan Seite 3\n1. zuerst lesen" and r["tasks"][0]["links"]==[{"n":"Lernseite","u":"https://schule-al.github.io/"}] and r["tasks"][1]["max"]==4)
    await t.click("#pImp");await t.wait_for_timeout(300);await t.screenshot(path=S+"imp1.png");await t.click("[data-io=read]");ok("leer gemeldet","zuerst" in await t.text_content("#inM"));await t.fill("#inT","Hallo zusammen");await t.click("[data-io=read]");ok("ohne Plan gemeldet","kein Plan" in await t.text_content("#inM"))
    await t.fill("#inT",HAND);await t.click("[data-io=read]");await t.wait_for_timeout(300);await t.screenshot(path=S+"imp2.png");ok("fremder Text harmlos",await t.locator("#infoBody img").count()==0);ok("Tag in Zukunft: naechster Tag vorgewaehlt",await t.get_attribute("[data-iz=n]","aria-pressed")=="true")
    await t.click("[data-iz=h]");await t.click("[data-io=ok]");ok("uebernommen",await t.evaluate("H.blocks.length==6&&H.tasks.length==3&&H.start=='08:20'"));await t.click("#toast button");ok("Rueckgaengig",await t.evaluate("H.blocks.length")==9);await t.wait_for_timeout(200)
    # nur Auftraege dazu
    await t.locator(".et").nth(0).locator("[data-f=title]").fill("Mathematik");await t.click("#pImp");await t.fill("#inT","Aufträge\n- Mathematik\n- Lesen\n  Kapitel 3");await t.click("[data-io=read]");await t.click("[data-iw=dazu]");await t.click("[data-io=ok]");ok("dazunehmen ohne Doppelte",await t.evaluate("H.tasks.map(t=>t.title).join()+H.blocks.length")=="Mathematik,Lesen9")
    # Hin und zurueck
    await t.evaluate("""(()=>{H.blocks[1].note='Znüni: Händewaschen, 5 Min. warten';H.blocks[1].auto=true;H.blocks[2].title='Stille Arbeit, 2 Gruppen';H.tasks[0].text='Seite 3\\n2. Reihe weglassen\\nLink gibt es keinen';H.tasks[0].max=4;H.tasks[0].links=[{n:'A = B',u:'https://example.com/?a=1&b=2'}];H.tasks[0].sy='stern';hUi();changed()})()""")
    norm="p=>JSON.stringify([p.start,p.blocks.map(b=>[b.k,b.min,b.title,b.note,!!b.auto]),p.tasks.map(t=>[t.title,t.text,t.max||0,t.links.map(l=>l.u)])])"
    a=await t.evaluate(f"({norm})(H)");x=await t.evaluate(f"({norm})(textIn(planText(planOut(H,H.day))))");ok("Text hin und zurueck",a==x) if a==x else print("FEHLER Text\n",a,"\n",x)
    x=await t.evaluate(f"({norm})(anyIn(JSON.stringify(planOut(H,H.day))))");ok("Datei hin und zurueck",a==x)
    await t.click("#pImp");await t.click("[data-im=out]");await t.wait_for_timeout(300);await t.screenshot(path=S+"imp3.png");await t.click("[data-io=copy]");ok("kopiert",(await t.evaluate("navigator.clipboard.readText()")).startswith("AL-Planer Plan"))
    async with t.expect_download() as dl:await t.click("[data-io=file]")
    f=await dl.value;await f.save_as(T+"p.alplan");print("Datei",f.suggested_filename);await t.click("#infoBody [data-x]")
    u=await mk();await u.click("#pImp");await u.set_input_files("#inF",T+"p.alplan");await u.click("[data-io=ok]");ok("andere Lehrperson oeffnet Datei",await u.evaluate(f"({norm})(H)")==a)
    for n,o in [("kaputt",'{"app":"AL-Planer","art":"plan"'),("anderes Programm",'{"app":"X","ablauf":[{"art":"pause"}]}'),("leer",'{"app":"AL-Planer","art":"plan","ablauf":[]}')]:ok("abgewiesen: "+n,await t.evaluate("x=>anyIn(x)",o) is None)
    r=await t.evaluate("planIn({app:'AL-Planer',ablauf:[{art:'__proto__',minuten:1e9,titel:{},automatisch:'x'}],auftraege:[{titel:'a',symbol:'constructor',farbe:99,links:[{adresse:'javascript:alert(1)'}]}],beginn:'99:99',tag:'2027-02-31'})");ok("Unsinn wird geputzt",r["start"] is None and r["tag"] is None and r["blocks"][0]["min"]==10 and r["tasks"][0]["links"]==[] and r["tasks"][0]["sy"]=="")
    # Geraet
    await t.click("#pSet");await t.click("#sGer");await t.wait_for_function("GNet.up()>0");code=(await t.text_content("#gCode")).replace(" ","");json.dump(await t.evaluate("({app:'AL-Planer',art:'plan',v:1,ablauf:[{art:'einheit',minuten:20},{art:'pause',minuten:5}],auftraege:[{titel:'Vom iPhone',text:'Geht'}]})"),open(T+"plan.json","w"))
    pr=await asyncio.create_subprocess_exec("node",str(_T/"geraet.mjs"),code,"ws://127.0.0.1:9001",T+"plan.json",stdout=subprocess.PIPE);out=(await pr.communicate())[0].decode().splitlines();m=[json.loads(z) for z in out];ok("Geraet: Stand und Bestaetigung",len(m)==2 and m[0]["t"]=="stand" and len(m[0]["heute"]["ablauf"])==9 and m[1]["t"]=="ok")
    ok("genau ein Plan im Eingang",await t.evaluate("post().length")==1);await t.wait_for_timeout(300);await t.screenshot(path=S+"imp4.png");await t.click("#setX");await t.reload();ok("nach Neuladen noch da",await t.is_visible("#tPost"));await t.click("#tPost");await t.click("[data-po='0']");await t.click("[data-io=ok]");ok("vom Geraet uebernommen",await t.evaluate("H.tasks[0].title=='Vom iPhone'&&H.blocks.length==2&&post().length==0"));ok("Hinweis weg",not await t.is_visible("#tPost"))
    # Tag laeuft: nur naechster Tag; Kinder bleiben unberuehrt
    k=await mk(FK);await k.fill("#jCode",await t.evaluate("H.code"));await k.fill("#jName","Mia");await k.click("#jBtn");await k.wait_for_selector("#kind:not(.hidden)");await t.click("[data-tab=live]");await t.click("[data-c=start]");await t.evaluate("impOpen()");await t.fill("#inT","Ablauf\n- Einheit, 30 Min.");await t.click("[data-io=read]");ok("Heute gesperrt",await t.is_disabled("[data-iz=h]"));await t.click("[data-io=ok]");ok("naechster Tag gesetzt, heute unveraendert",await t.evaluate("H.next.blocks.length==1&&H.next.blocks[0].min==30&&H.blocks.length==2&&H.run.st=='run'"));await k.wait_for_function("kCurB()");ok("Kind laeuft weiter",await k.evaluate("kd.blocks.length")==2)
    s=await k.content();ok("Kinder-App ohne Lehrpersonen-Teil",not re.search(r"function hOpen|function planIn|alplaner-lehr|function lock",s))
    print("JS-Fehler:",errs[:5]);await b.close()
asyncio.run(main())
