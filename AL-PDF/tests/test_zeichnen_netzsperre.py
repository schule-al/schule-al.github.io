import asyncio
import ohne_tour
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(channel='chrome'); g=await b.new_page(viewport={'width':1280,'height':820})
    g.on('console',lambda m:print('LOG',m.type,m.text[:400])); g.on('pageerror',lambda e:print('ERR',str(e)[:500]))
    await g.goto('file://'+__import__('os').path.abspath('../dist/AL-PDF.html')+''); await g.wait_for_selector('.los button'); await g.click('[data-do=heft]'); await g.click('label:has([value=haeuschen])'); await g.click('dialog .haupt'); await g.wait_for_selector('.blatt'); await g.wait_for_timeout(500)
    await g.evaluate("aendern(()=>D.pages[0].rot=90)"); await g.wait_for_timeout(500)
    async def bb(): return await g.locator('.blatt').first.bounding_box()
    q=await bb()
    await g.mouse.move(q['x']+300,q['y']+100);await g.mouse.down();await g.mouse.move(q['x']+400,q['y']+100,steps=4);await g.mouse.up()
    print('strich gedreht',await g.evaluate('[D.pages[0].marks[0].strokes[0][0],D.pages[0].marks[0].strokes[0].at(-1),zoom]'))
    await g.click('[data-wz=waehlen]'); await g.mouse.click(q['x']+350,q['y']+100); print('gewaehlt',await g.evaluate('!!markJetzt()'))
    await g.mouse.move(q['x']+350,q['y']+100);await g.mouse.down();await g.mouse.move(q['x']+350,q['y']+200,steps=4);await g.mouse.up(); await g.wait_for_timeout(200); await g.screenshot(path='e1.png')
    await g.keyboard.press('Delete'); print(await g.evaluate('D.pages[0].marks.length')); await g.keyboard.press('Control+z'); print(await g.evaluate('D.pages[0].marks.length'))
    await g.evaluate("aendern(()=>D.pages[0].rot=0)"); await g.wait_for_timeout(300); await g.click('[data-wz=text]'); await g.select_option('[data-font]','Basis'); await g.select_option('[data-gross]','40'); q=await bb(); await g.mouse.click(q['x']+120,q['y']+200); await g.keyboard.type('Grüezi, liebe Familie!'); await g.keyboard.press('Escape')
    await g.click('[data-wz=form]'); await g.click('[data-form=arrow]'); await g.mouse.move(q['x']+100,q['y']+400);await g.mouse.down();await g.mouse.move(q['x']+300,q['y']+460,steps=4);await g.mouse.up()
    await g.evaluate("opt.tisch='nacht';tisch()"); await g.wait_for_timeout(400); await g.screenshot(path='e2.png')
    x=await g.evaluate('bauePDF(D.pages).then(a=>[...a])'); open('e.pdf','wb').write(bytes(x))
    await g.click('[data-do=mehr]'); await g.click('#menue [data-wz=name]'); await g.mouse.click(q['x']+200,q['y']+500); await g.wait_for_selector('#sigc'); s=await g.locator('#sigc').bounding_box(); await g.mouse.move(s['x']+40,s['y']+100);await g.mouse.down();await g.mouse.move(s['x']+200,s['y']+50,steps=5);await g.mouse.move(s['x']+300,s['y']+130,steps=5);await g.mouse.up(); await g.click('dialog .haupt'); print('sig',await g.evaluate('D.pages[0].marks.length'))
    await g.wait_for_timeout(1200); await g.reload(); await g.wait_for_selector('.buch'); await g.click('[data-auf]'); await g.wait_for_selector('.blatt'); print('nach Neuladen',await g.evaluate('D.pages[0].marks.length'))
    # Netzsperre
    print(await g.evaluate("fetch('https://example.com').then(()=>'OFFEN',e=>'gesperrt')"), await g.evaluate("new Promise(r=>{const i=new Image;i.onload=()=>r('OFFEN');i.onerror=()=>r('gesperrt');i.src='https://www.google.com/favicon.ico'})"))
    await b.close()
asyncio.run(main())
