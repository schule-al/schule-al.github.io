import asyncio,sys,json,os
import ohne_tour
from playwright.async_api import async_playwright
O=os.getcwd()+'/'
async def main():
  async with async_playwright() as p:
    async def klein(): await g.click('dialog summary'); await g.check('[name=kl]')
    b=await p.chromium.launch(channel='chrome'); c=await b.new_context(viewport={'width':1280,'height':820},accept_downloads=True)
    g=await c.new_page(); net=[];g.on('console',lambda m:print('LOG',m.type,m.text[:300])); g.on('pageerror',lambda e:print('ERR',str(e)[:500])); g.on('request',lambda r: net.append(r.url[:80]) if not r.url.startswith(('blob:','data:')) else None)
    await g.goto('file://'+__import__('os').path.abspath('../dist/AL-PDF.html')+''); await g.wait_for_selector('.los button'); await g.wait_for_timeout(600)
    await g.screenshot(path=O+'1start.png')
    await g.click('[data-do=beispiel]'); await g.wait_for_selector('.ff'); await g.wait_for_timeout(1500)
    await g.fill('.ff >> nth=0','Nic Müller'); await g.fill('textarea.ff','Der Fuchs kommt am Dienstag wieder und bringt seine ganze Familie mit in den Garten.'); await g.check('.ff[type=checkbox] >> nth=0')
    await g.wait_for_timeout(900); await g.screenshot(path=O+'2lesen.png')
    await g.click('[data-modus=malen]'); await g.wait_for_timeout(300)
    await g.evaluate('stage.scrollTop=0')
    bl=lambda i:g.locator('.blatt').nth(i)
    async def zieh(i,pts):
      bb=await bl(i).bounding_box(); x0,y0=bb['x'],bb['y']
      await g.mouse.move(x0+pts[0][0],y0+pts[0][1]); await g.mouse.down()
      for x,y in pts[1:]: await g.mouse.move(x0+x,y0+y,steps=5)
      await g.mouse.up()
    async def tipp(i,x,y): 
      bb=await bl(i).bounding_box(); await g.mouse.click(bb['x']+x,bb['y']+y)
    z=(await bl(0).bounding_box())['width']/595.28
    await zieh(0,[(400*z,60*z),(430*z,90*z),(460*z,50*z),(500*z,90*z)])
    await g.click('[data-wz=marker]'); await zieh(0,[(56*z,130*z),(300*z,131*z)])
    await g.click('[data-wz=text]'); await g.click('[data-farbe="#2b7de0"]'); await tipp(0,330*z,300*z); await g.keyboard.type('Ein schöner Tag, fand ich!'); await g.click('[data-farbe="#e8384f"]'); await g.keyboard.type(' Ja'); await g.keyboard.press('Escape')
    await g.click('[data-wz=zettel]'); await tipp(0,440*z,180*z); await g.keyboard.type('Bitte nochmals lesen'); await g.keyboard.press('Escape')
    await g.click('[data-wz=stempel]'); await g.wait_for_timeout(200); await g.screenshot(path=O+'3stempel.png'); await g.click('dialog .haupt'); await tipp(0,80*z,300*z)
    await g.click('[data-do=mehr]'); await g.click('#menue [data-wz=aendern]'); await tipp(0,100*z,141*z); await g.wait_for_timeout(500); print('edit',await g.input_value('#edit')); await g.keyboard.type('Es ist ein kleiner Dachs!'); await g.keyboard.press('Escape'); await g.wait_for_timeout(500)
    await g.screenshot(path=O+'4malen.png')
    await g.evaluate('geheZu(1)'); await g.wait_for_timeout(700)
    await g.click('[data-do=mehr]'); await g.click('#menue [data-wz=messen]'); await zieh(1,[(56*z,152*z),(198*z,152*z)])
    await g.click('[data-wz=eimer]'); await g.click('[data-farbe="#e8384f"]')
    await g.evaluate('document.querySelector("#stage").scrollTop+=200'); await tipp(1,(56+220)*z,(312+140)*z); await g.wait_for_timeout(1500)
    await g.screenshot(path=O+'5eimer.png')
    # privates
    await g.click('[data-modus=extras]'); await g.wait_for_timeout(200); await g.screenshot(path=O+'6extras.png')
    await g.click('[data-do=geheim]'); await g.click('dialog .haupt'); await g.wait_for_timeout(1500); await g.screenshot(path=O+'7geheim.png')
    for k in ('zahlen','kopfzeile','wasser'):
      await g.click('[data-modus=extras]'); await g.click(f'[data-do={k}]')
      if k=='kopfzeile': await g.fill('[name=links]','Nic')
      await g.click('dialog .haupt'); await g.wait_for_timeout(300)
    await g.click('[data-modus=seiten]'); await g.wait_for_timeout(500); await g.click('[data-do=neueseite]'); await g.wait_for_timeout(200); await g.click('label:has([value=woche])'); await g.screenshot(path=O+'8vorlage.png'); await g.click('dialog .haupt'); await g.wait_for_timeout(300)
    await g.click('[data-do=rechts]'); await g.wait_for_timeout(1500); await g.screenshot(path=O+'9seiten.png')
    async def sich(fmt,extra=None,name=''):
      await g.click('[data-do=sichern]'); await g.click(f'label:has([value={fmt}])')
      if extra: await extra()
      async with g.expect_download() as d: await g.click('dialog .haupt')
      f=await d.value; await f.save_as(O+name); await g.wait_for_timeout(300)
    await sich('pdf',name='a.pdf'); await sich('docx',name='a.docx'); await sich('txt',name='a.txt'); await sich('png',name='a.zip')
    await sich('pdf',lambda:g.select_option('[name=b]','buch'),'buch.pdf'); await sich('pdf',klein,'klein.pdf')
    # OCR
    await g.wait_for_timeout(1000); await g.click('[data-do=start]'); await g.wait_for_selector('.buch'); await g.wait_for_timeout(300); await g.screenshot(path=O+'10start.png')
    os.system(f'cd {O} && pdftoppm -r 130 -png a.pdf a')
    async with g.expect_file_chooser() as fc: await g.click('[data-do=oeffnen]')
    await (await fc.value).set_files(O+'a-1.png'); await g.wait_for_selector('.blatt'); await g.wait_for_timeout(800)
    await g.click('[data-modus=extras]'); await g.click('[data-do=ocr]'); await g.click('dialog .haupt'); await g.wait_for_timeout(500)
    await g.wait_for_selector('#busy',state='hidden',timeout=90000); print('toast',await g.inner_text('#toast'))
    print('OCR',(await g.evaluate('seitenText(D.pages[0])'))[:300])
    await sich('pdf',name='ocr.pdf')
    await g.click('[data-modus=lesen]'); await g.keyboard.press('Control+f'); await g.fill('[name=q]','Lena'); await g.keyboard.press('Enter'); await g.wait_for_timeout(700); await g.screenshot(path=O+'11suche.png')
    await g.click('[data-do=vorlesen]'); await g.wait_for_timeout(500); await g.screenshot(path=O+'12vor.png')
    async with g.expect_file_chooser() as fc: 
      await g.click('[data-modus=extras]'); await g.click('[data-do=vergleich]')
    await (await fc.value).set_files(O+'a.pdf'); await g.wait_for_selector('dialog[open]',timeout=30000); await g.wait_for_timeout(300); await g.screenshot(path=O+'13vgl.png'); await g.click('dialog .haupt')
    await g.click('[data-do=start]'); await g.wait_for_selector('.buch'); await g.click('[data-auf] >> nth=1'); await g.wait_for_selector('.blatt'); await g.wait_for_timeout(1200); print('wieder',await g.evaluate('[D.name,D.pages.length,D.pages[0].marks.length,Object.keys(D.fields)]'))
    print('NET',net)
    m=await b.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True,device_scale_factor=2); h=await m.new_page(); h.on('pageerror',lambda e:print('ERRm',str(e)[:300]))
    await h.goto('file://'+__import__('os').path.abspath('../dist/AL-PDF.html')+''); await h.wait_for_selector('.los button'); await h.wait_for_timeout(400); await h.screenshot(path=O+'m1.png'); await h.click('[data-do=beispiel]'); await h.wait_for_selector('.ff'); await h.wait_for_timeout(1000); await h.click('[data-modus=malen]'); await h.wait_for_timeout(600); await h.screenshot(path=O+'m2.png'); await h.click('[data-modus=seiten]'); await h.wait_for_timeout(700); await h.screenshot(path=O+'m3.png')
    await b.close()
asyncio.run(main())
