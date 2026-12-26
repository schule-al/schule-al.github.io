"""Kurzer Test im Browser: python3 tests/smoke.py (braucht playwright und Chrome)."""
import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright
APP = (Path(__file__).parent.parent / "dist" / "Sitzplan-Generator.html").resolve().as_uri()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome", args=["--no-sandbox"])
        s = await b.new_page(viewport={"width": 1600, "height": 900})
        fehler = []
        s.on("pageerror", lambda e: fehler.append(str(e)))
        w = lambda: s.evaluate("JSON.parse(localStorage['sitzplan-v2'])")
        await s.goto(APP)
        # Start-Assistent: Namen einfügen, Vierergruppen, zufällig verteilen
        await s.click("[data-w=imp]")
        await s.fill("#itext", "\n".join(f"Kind{i} Test{i}" for i in range(12)))
        await s.click("#irep")
        await s.click("[data-l=group]")
        await s.click("[data-w=mix]")
        d = await w()
        assert len(d["classes"][0]["kids"]) == 12
        assert len(next(iter(d["at"].values()))) == 12, "nicht alle Kinder sitzen"
        # Namen, die wie Überschriften beginnen, dürfen nicht verschwinden
        for erste in ("Susanne Muster", "Kinderli Test", "Lasse Probe", "Schüler"):
            await s.click("[data-t=kl]")
            await s.click("#imp")
            await s.fill("#itext", erste + "\nTim Test")
            text = await s.inner_text("#irep")
            assert ("(1)" if erste == "Schüler" else "(2)") in text, erste + ": " + text
            await s.click("#dimp button:text('Abbrechen')")
        # Regel: getrennt sitzen, zehnmal prüfen
        await s.click("[data-t=kl]")
        await s.click("#rapart")
        await s.click("[data-t=pl]")
        for _ in range(10):
            await s.click("#mix")
            assert await s.get_attribute("#warn", "class") != "bad", await s.inner_text("#warn")
        # zweite Klasse lässt die erste in Ruhe
        vorher = (await w())["at"]
        await s.select_option("#selc", "+")
        nachher = (await w())["at"]
        assert all(nachher[k] == v for k, v in vorher.items())
        # PDF
        await s.select_option("#selc", index=0)
        for knopf in ("#epdf", "#esub", "#ecards"):
            await s.click("#export")
            async with s.expect_download(timeout=60000) as dl:
                await s.click(knopf)
            assert (await (await dl.value).path()).read_bytes()[:5] == b"%PDF-"
        assert not fehler, fehler
        print("Alles in Ordnung")
        await b.close()
asyncio.run(main())
