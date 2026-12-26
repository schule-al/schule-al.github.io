import asyncio,pikepdf,io,base64
from pikepdf import Pdf,Dictionary,Name,Array
def mk(fn,rot,pw=None):
    p=Pdf.new()
    pg=p.make_indirect(Dictionary(Type=Name.Page,MediaBox=Array([0,0,700,900]),CropBox=Array([50,100,650,800]),Rotate=rot,Resources=Dictionary(Font=Dictionary(F1=Dictionary(Type=Name.Font,Subtype=Name.Type1,BaseFont=Name.Helvetica,Encoding=Name.WinAnsiEncoding))),Contents=p.make_stream(b'2 0 0 2 0 0 cm BT /F1 14 Tf 50 300 Td (Hallo Welt Test) Tj ET')))
    p.pages.append(pikepdf.Page(pg)); p.save(fn,**({'encryption':pikepdf.Encryption(user=pw,owner=pw)} if pw else {}))
for r in(0,90,180,270): mk(f'r{r}.pdf',r)
mk('pw.pdf',0,'geheim')
import ohne_tour
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(channel='chrome'); g=await b.new_page(viewport={'width':1280,'height':820})
    g.on('console',lambda m:print('LOG',m.type,m.text[:300])); g.on('pageerror',lambda e:print('ERR',str(e)[:500]))
    await g.goto('file://'+__import__('os').path.abspath('../dist/AL-PDF.html')+''); await g.wait_for_selector('.los button')
    async with g.expect_file_chooser() as fc: await g.click('[data-do=kleben]')
    await (await fc.value).set_files([f'r{r}.pdf' for r in(0,90,180,270)]+['pw.pdf'])
    await g.wait_for_selector('dialog input[name=pw]'); await g.evaluate("document.querySelectorAll('dialog details').forEach(d=>d.open=true)"); await g.fill('[name=pw]','geheim'); await g.click('dialog .haupt'); await g.wait_for_selector('.blatt'); await g.wait_for_timeout(800)
    await g.evaluate('''async()=>{for(const P of D.pages){for(const t of await stuecke(P))P.marks.push({id:uid(),t:'rect',x1:t.x,y1:t.y,x2:t.x+t.w,y2:t.y+t.h,c:'#e8384f',w:2});P.marks.push({id:uid(),t:'stamp',k:'stern',x:20,y:20,s:60,c:'#ffd23f'},{id:uid(),t:'text',x:100,y:30,w:200,s:20,font:'Andika',c:'#2b7de0',str:'oben links',lines:['oben links']})}D.pages[1].rot=90;D.extra={zahlen:{art:'von',wo:'r'}}}''')
    x=await g.evaluate('bauePDF(D.pages).then(a=>[...a])'); open('r.pdf','wb').write(bytes(x))
    x=await g.evaluate('(async()=>{const o=[];for(let i=0;i<5;i++)o.push((await seiteBild(D.pages[i],i,.6)).toDataURL());return o})()')
    for i,d in enumerate(x): open(f's{i}.png','wb').write(base64.b64decode(d.split(',')[1]))
    m=await b.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True,device_scale_factor=2); h=await m.new_page(); h.on('pageerror',lambda e:print('ERRm',str(e)[:300]))
    await h.goto('file://'+__import__('os').path.abspath('../dist/AL-PDF.html')+''); await h.tap('[data-do=beispiel]'); await h.wait_for_selector('.ff'); await h.tap('[data-modus=malen]'); await h.wait_for_timeout(300)
    c=await m.new_cdp_session(h)
    async def T(t,pts): await c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    await T('touchStart',[(100,200)]); 
    for i in range(8): await T('touchMove',[(100+i*15,200+i*5)])
    await T('touchEnd',[]); await h.wait_for_timeout(200); print('Finger-Strich',await h.evaluate('D.pages[0].marks.map(m=>m.strokes[0].length)'))
    await T('touchStart',[(100,200),(200,300)])
    for i in range(8): await T('touchMove',[(100-i*6,200-i*6),(200+i*6,300+i*6)])
    await T('touchEnd',[]); print('Zoom',await h.evaluate('[zoom,D.pages[0].marks.length]'))
    print('breit?',await h.evaluate('document.documentElement.scrollWidth'))
    await b.close()
asyncio.run(main())
