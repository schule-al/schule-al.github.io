import asyncio
from playwright.async_api import async_playwright
import os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F="file://"+os.getcwd()+"/dist/AL-Mindmap.html"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    for w,h in [(1366,768),(1024,768),(390,800)]:
      c=await b.new_context(viewport={"width":w,"height":h},has_touch=True);await c.add_init_script("window.__BROKERS=[]");g=await c.new_page();errs=[];g.on("pageerror",lambda e:errs.append(str(e)));await g.goto(F);await g.wait_for_selector("body[data-bereit]")
      await g.screenshot(path=f"tests/t_home{w}.png")
      await g.tap(".karte[data-b=mind]");await g.tap(".vl[data-i='0']");await g.wait_for_timeout(300)
      mid=lambda q:g.evaluate("q=>{const b=VW.B.get(q),r=stage.getBoundingClientRect();return [r.left+cam.x+(b.x+b.w/2)*cam.z,r.top+cam.y+(b.y+b.h/2)*cam.z]}",q)
      x,y=await mid("n1");await g.touchscreen.tap(x,y);await g.touchscreen.tap(x,y);await g.wait_for_timeout(200);e=await g.evaluate("edId");await g.keyboard.type("Hallo");await g.keyboard.press("Enter");await g.wait_for_timeout(200)
      bx=await g.locator("[data-hd=neu]").bounding_box();await g.touchscreen.tap(bx["x"]+bx["width"]/2,bx["y"]+bx["height"]/2);await g.wait_for_timeout(250);e2=await g.evaluate("lebt(edId)?.p");await g.keyboard.type("Kind");await g.keyboard.press("Escape")
      s=await c.new_cdp_session(g);z=await g.evaluate("cam.z");T=lambda t,l:s.send("Input.dispatchTouchEvent",{"type":t,"touchPoints":[{"x":a,"y":b,"id":i} for i,(a,b) in enumerate(l)]})
      cx,cy=w/2+20,h*.75
      await T("touchStart",[(cx-30,cy)]);await T("touchStart",[(cx-30,cy),(cx+30,cy)])
      for k in range(1,8): await T("touchMove",[(cx-30-k*8,cy),(cx+30+k*8,cy)])
      await T("touchEnd",[]);await g.wait_for_timeout(150)
      print(w,"Doppeltipp",e=="n1","Plus",e2=="n1","Zoom",await g.evaluate("cam.z")>z*1.5,"Text",await g.evaluate("S.objs.get('n1').text"),errs);await g.evaluate("allesZeigen()");await g.wait_for_timeout(200);await g.screenshot(path=f"tests/t_werk{w}.png")
    await b.close()
asyncio.run(main())
