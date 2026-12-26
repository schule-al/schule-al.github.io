import asyncio
from playwright.async_api import async_playwright
import os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F="file://"+os.getcwd()+"/dist/AL-Mindmap.html"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    g=await b.new_page(viewport={"width":1920,"height":950});errs=[]
    g.on("pageerror",lambda e:errs.append(str(e)));g.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
    await g.goto(F);await g.wait_for_selector("body[data-bereit]");await g.screenshot(path="tests/s_home.png")
    for t in ["mind","dia","white","info"]:
      await g.click(f".karte[data-b={t}]");await g.wait_for_timeout(200);await g.screenshot(path=f"tests/s_vor_{t}.png")
      n=await g.locator(".vl").count()
      for i in range(n):
        if i: await g.click(f".karte[data-b={t}]")
        await g.click(f".vl[data-i='{i}']");await g.wait_for_timeout(250);await g.screenshot(path=f"tests/s_{t}_{i}.png")
        await g.click("#bHeim");await g.wait_for_timeout(150)
    await g.screenshot(path="tests/s_home2.png");print("Fehler:",errs);await b.close()
asyncio.run(main())
