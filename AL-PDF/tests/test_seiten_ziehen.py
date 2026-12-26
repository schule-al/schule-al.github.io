import asyncio
import ohne_tour
from playwright.async_api import async_playwright
U='file://'+__import__('os').path.abspath('../dist/AL-PDF.html')+''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(channel='chrome'); g=await b.new_page(viewport={'width':1280,'height':820}); g.on('pageerror',lambda e:print('ERR',str(e)[:400]))
    async def auf(g):
      await g.goto(U); await g.wait_for_selector('.los button'); await g.click('[data-do=beispiel]'); await g.wait_for_selector('.ff')
      await g.evaluate("aendern(()=>{D.pages.push(leerSeite('comic'));D.pages.forEach((P,i)=>P.n=i+1)})"); await g.click('[data-modus=seiten]'); await g.wait_for_timeout(900)
    folge=lambda g:g.evaluate("D.pages.map(P=>P.n).join('')")
    async def mitte(g,s,i,fx=.5,fy=.5):
      q=await g.locator(s).nth(i).bounding_box(); return q['x']+q['width']*fx,q['y']+q['height']*fy
    async def zieh(s,i,j,fx,fy=.5,bild=None):
      x,y=await mitte(g,s,i); await g.mouse.move(x,y); await g.mouse.down(); await g.mouse.move(*(await mitte(g,s,j,fx,fy)),steps=8)
      if bild: await g.wait_for_timeout(100); await g.screenshot(path=bild)
      await g.mouse.up(); await g.wait_for_timeout(500)
    await auf(g); print('Start',await folge(g))
    await zieh('.kachel',1,0,.1,bild='z1.png'); print('2 vor 1 -> 213:',await folge(g))
    await zieh('.kachel',2,0,.1); print('3 ganz vor -> 321:',await folge(g), 'Auswahl', await g.evaluate('gewaehlt.size'))
    await zieh('.kachel',0,2,.9); print('ans Ende -> 213:',await folge(g))
    await g.keyboard.press('Control+z'); print('rueckgaengig -> 321:',await folge(g))
    await g.click('.kachel >> nth=0'); await g.click('.kachel >> nth=2'); await g.click('[data-do=tauschen]'); print('tauschen -> 123:',await folge(g))
    await zieh('.kachel',0,1,.9); print('zwei gewaehlte (1,3) hinter 2 -> 213:',await folge(g))
    await g.evaluate("gewaehlt.clear();alles()"); await g.click('.kachel >> nth=2'); await g.click('[data-do=wohin]'); await g.wait_for_timeout(500); await g.screenshot(path='z2.png'); await g.click('dialog .haupt'); await g.wait_for_timeout(300); print('Wohin 3 vor 1. -> 321:',await folge(g))
    await g.click('[data-modus=lesen]'); await g.wait_for_timeout(600); await zieh('#rail button',2,0,.5,.1); print('Leiste -> 132:',await folge(g))
    n=await g.evaluate("bauePDF(D.pages).then(a=>PL.PDFDocument.load(a)).then(d=>d.getPageCount())"); print('Export Seiten',n)
    m=await b.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True); h=await m.new_page(); h.on('pageerror',lambda e:print('ERRm',str(e)[:300])); await auf(h); c=await m.new_cdp_session(h)
    async def T(t,x=0,y=0): await c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
    x,y=await mitte(h,'.kachel',1); X,Y=await mitte(h,'.kachel',0,.1); await T('touchStart',x,y); await h.wait_for_timeout(400)
    for i in range(1,9): await T('touchMove',x+(X-x)*i/8,y+(Y-y)*i/8); await h.wait_for_timeout(20)
    await h.screenshot(path='z3.png'); await T('touchEnd'); await h.wait_for_timeout(300); print('Finger -> 213:',await folge(h))
    await h.wait_for_timeout(600); await h.tap('.kachel >> nth=0'); await h.wait_for_timeout(200); print('Antippen waehlt:',await h.evaluate('gewaehlt.size'))
    await b.close()
asyncio.run(main())
