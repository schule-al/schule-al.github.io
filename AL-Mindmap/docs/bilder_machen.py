"""Bildschirmfotos für die Infoseite. Vorher: node tests/broker.js 9001 &"""
import asyncio, os
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));F="file://"+H+"/dist/AL-Mindmap.html";Z=H+"/docs/bilder/"
BR='[{"name":"A","url":"ws://127.0.0.1:9001"}]'
VULKAN="""['Vulkane',[['Aufbau','mountain',['Krater','Schlot','Magmakammer']],['Arten','triangle-alert',['Schichtvulkan','Schildvulkan']],['Lava','flame',['über 1000 Grad','fliesst langsam']],['Beispiele','map-pin',['Ätna in Italien','Vesuv in Italien','Kilauea auf Hawaii']],['Nutzen','leaf',['fruchtbarer Boden','warmes Wasser']],['Gefahren','house',['Asche','Glutwolken']]]]"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    async def mk(w=1440,h=810,uid=None):
      c=await b.new_context(viewport={"width":w,"height":h},device_scale_factor=1.25);await c.add_init_script("window.__BROKERS="+BR+";localStorage.setItem('al-mindmap-profi','1')");g=await c.new_page();await g.goto(F);await g.wait_for_selector("body[data-bereit]");return g
    neu="([l,t])=>{const D=ausVorlage(eval(l),t);neuLeer();S.id='d'+rnd(12);D.get('meta').did=S.id;S.objs=D;S.lam=1;insWerk();sichere(true)}"
    g=await mk();await g.evaluate(neu,["mind('klassisch',"+VULKAN+")","Vulkane"]);await g.wait_for_timeout(600);await g.evaluate("()=>{const o=[...S.objs.values()].find(o=>o.text==='Lava');sel=[o.id];S.neu()}");await g.wait_for_timeout(400);await g.screenshot(path=Z+"mindmap.png")
    await g.evaluate("()=>{sel=[];tu(()=>upd('meta',{layout:'rechts',th:'sonne'}));male();allesZeigen()}");await g.click(".tool[data-t=mliste]");await g.wait_for_timeout(300);await g.evaluate("allesZeigen()");await g.wait_for_timeout(300);await g.screenshot(path=Z+"liste.png")
    await g.click("#bHeim");await g.wait_for_timeout(300);await g.click(".karte[data-b=info]");await g.click(".vl[data-i='2']");await g.wait_for_timeout(300)
    await g.evaluate("""()=>{upd('t',{text:'So kommen wir zur Schule'});upd('u',{text:'Umfrage in unserer Klasse'});upd('w1',{text:'Minuten Schulweg'});upd('z1',{text:'9'});upd('w2',{text:'mit dem Trotti'});upd('c1',{text:'Unterwegs mit ...',data:[['zu Fuss',12,2],['Velo',6,0],['Trotti',3,5],['Tram',4,7]].map(([l,w,c])=>({l,w,c:PAL[c]}))});upd('c2',{text:'Mit anderen unterwegs?'});upd('q',{text:'Fast die Hälfte geht zu Fuss.'})}""");await g.wait_for_timeout(300);await g.screenshot(path=Z+"infografik.png")
    await g.click("#bHeim");await g.wait_for_timeout(300);await g.evaluate("setArt('allein')");await g.screenshot(path=Z+"start.png")
    await g.evaluate("setArt('allein')");await g.click(".karte[data-b=mind]");await g.wait_for_timeout(400);await g.evaluate("document.activeElement.blur()");await g.screenshot(path=Z+"vorlagen.png");await g.keyboard.press("Escape")
    # Gruppen
    t=await mk();await t.click("#bLehr");await t.fill("#kN","Lehrperson");await t.fill("#kZ","6");await t.select_option("#kV","white:1");await t.click(".kform .gross");await t.wait_for_selector(".kg");cs=await t.locator(".kt b").all_inner_texts()
    I=["Spielplatz mit Rutschbahn","Ein Kletterbaum","Mehr Schatten","Tischtennis","Garten mit Beeren","Leseecke draussen","Wasserspiel","Trinkbrunnen"];K=[]
    for i,(n,c) in enumerate([("Kind A",0),("Kind B",0),("Kind C",0),("Kind D",1),("Kind E",1),("Kind F",2),("Kind G",3),("Kind H",4),("Kind I",5)]):
      k=await mk();await k.click("[data-art=rein]");await k.fill("#iName",n);await k.fill("#iCode",cs[c]);await k.click("#bRein");await k.wait_for_selector("body:not(.home) #sv",timeout=30000);K.append((k,c))
    n=[0]*6
    for r in range(3):
      for k,c in K:
        if n[c]<8 and not(r==2 and c>3): await k.evaluate("([z,t])=>tu(()=>{upd('fr',{text:'Was wünschen wir uns auf dem Pausenplatz?'});upd('z'+z,{text:t})})",[n[c],I[(n[c]*3+c)%8]]);n[c]+=1
    await t.wait_for_timeout(5000);await t.screenshot(path=Z+"gruppen.png")
    a=K[0][0]
    for j,(k,c) in enumerate(K[1:3]):
      await k.mouse.move(600+j*300,400);await k.wait_for_timeout(200);await k.mouse.move(640+j*330,430+j*130)
    await a.evaluate("()=>{sel=[];allesZeigen()}");await a.wait_for_timeout(1500);await a.screenshot(path=Z+"zusammen.png")
    await b.close()
asyncio.run(main())
