"""Kurzer Test im Browser: python3 tests/smoke.py (braucht playwright, cryptography und Chrome)."""
import asyncio, base64, hashlib, json
from pathlib import Path
from playwright.async_api import async_playwright
PW = "Velo7-Banane-Turm-Regen"
APP = (Path(__file__).parent.parent / "dist" / "Sitzplan-Generator.html").resolve().as_uri()

def entschluesseln(d, geheim, art):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    b = base64.b64decode
    p = d[art]
    kek = hashlib.pbkdf2_hmac("sha256", geheim.encode(), b(p["salt"]), p["iter"])
    dek = AESGCM(kek).decrypt(b(p["iv"]), b(p["ct"]), f"sitzplan-{art}:{d['kid']}".encode())
    return json.loads(AESGCM(dek).decrypt(b(d["iv"]), b(d["ct"]), f"sitzplan-daten:{d['kid']}".encode()))


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome", args=["--no-sandbox"])
        s = await (await b.new_context(viewport={"width": 1600, "height": 900})).new_page()
        fehler = []
        s.on("pageerror", lambda e: fehler.append(str(e)))

        async def w():
            """Gespeicherte Daten: über «Als Datei speichern» holen und mit dem Passwort öffnen (unabhängige Entschlüsselung)."""
            await s.wait_for_timeout(120)
            return entschluesseln(json.loads(await s.evaluate("localStorage['sitzplan-v2']")), PW, "pw")

        async def schuetzen():
            await s.fill("#p1", PW)
            await s.fill("#p2", PW)
            await s.fill("#ph", "Mein Weg zur Arbeit")
            await s.check("#pok")
            await s.click("#pgo")
            code = await s.inner_text("#ncode", timeout=20000)
            await s.wait_for_function("document.querySelector('#dnf').open")
            code = await s.inner_text("#ncode")
            async with s.expect_download(timeout=60000) as dl:
                await s.click("#npdf")
            assert (await (await dl.value).path()).read_bytes()[:5] == b"%PDF-"
            await s.click("#ndone")
            assert await s.is_visible("#nerr"), "Häkchen wird nicht verlangt"
            await s.check("#nok")
            await s.click("#ndone")
            return code
        await s.goto(APP)
        # Start-Assistent: Namen einfügen, Vierergruppen, zufällig verteilen
        await s.click("[data-w=imp]")
        await s.fill("#itext", "\n".join(f"Kind{i} Test{i}" for i in range(12)))
        await s.click("#irep")
        # schwache Passwörter und Namen in der Merkhilfe werden abgelehnt
        for p1, hilfe, teil in (("kurz", "", "kurz"), ("passwort123456", "", "erraten"), ("Kind3Test3Kind3", "", "erraten"), (PW, "wie Kind3", "Name")):
            await s.fill("#p1", p1)
            await s.fill("#p2", p1)
            await s.fill("#ph", hilfe)
            await s.click("#pgo")
            assert teil in await s.inner_text("#perr"), p1
        # Abbrechen: nichts Echtes gespeichert
        await s.click("#pno")
        assert "Kind3" not in await s.evaluate("JSON.stringify(localStorage)")
        await s.click("#irep")
        code = await schuetzen()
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
        # Im Browser steht kein Name lesbar
        roh = await s.evaluate("JSON.stringify(localStorage)")
        assert "Kind3" not in roh and "Meine Klasse" not in roh and code not in roh and PW not in roh
        assert entschluesseln(json.loads(await s.evaluate("localStorage['sitzplan-v2']")), code.replace("-", ""), "nf")
        # Sperren, falsches und richtiges Passwort
        stand = await w()
        await s.click("#lockb")
        await s.wait_for_selector("#uin")
        assert "Kind3" not in await s.content(), "Name nach dem Sperren noch im Dokument"
        assert "Mein Weg zur Arbeit" in await s.inner_text("#ubody")
        await s.keyboard.press("Escape")
        assert await s.is_visible("#uin")
        await s.fill("#uin", "falsch")
        await s.click("#ugo")
        await s.wait_for_selector("#uerr:not([hidden])", timeout=20000)
        await s.fill("#uin", PW)
        await s.click("#ugo")
        await s.wait_for_selector("#dun", state="hidden", timeout=20000)
        assert (await w())["classes"] == stand["classes"] and (await w())["at"] == stand["at"]
        # Neu laden, mit dem Notfallschlüssel öffnen, neues Passwort ablehnen
        await s.reload()
        await s.click("[data-u=swap]")
        await s.fill("#uin", code.lower())
        await s.click("#ugo")
        await s.wait_for_selector("#p1", timeout=20000)
        await s.click("#pno")
        # Datei ist geschützt und öffnet auf einem «anderen Gerät»
        await s.click("#more")
        async with s.expect_download() as dl:
            await s.click("#fsave")
        datei = await (await dl.value).path()
        assert b"Kind3" not in datei.read_bytes()
        s2 = await (await b.new_context()).new_page()
        s2.on("pageerror", lambda e: fehler.append("2: " + str(e)))
        await s2.goto(APP)
        await s2.click("#dwiz button:text('Überspringen')")
        await s2.click("#more")
        await s2.set_input_files("#ffile", {"name": "x.json", "mimeType": "application/json", "buffer": datei.read_bytes()})
        await s2.fill("#uin", PW)
        await s2.click("#ugo")
        await s2.click("#frep", timeout=20000)
        await s2.select_option("#selc", index=0)
        await s2.click("[data-t=kl]")
        assert await s2.input_value("#kids input") != ""
        await s2.wait_for_timeout(200)
        assert "Kind3" not in await s2.evaluate("JSON.stringify(localStorage)")
        # Automatisch sperren (Uhr vorstellen)
        await s2.evaluate("Date.now = (n => () => n() + 16 * 60000)(Date.now)")
        await s2.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        await s2.wait_for_selector("#dun.full #uin")
        # Zwei Fenster: das ältere speichert nicht mehr
        s3 = await s.context.new_page()
        await s3.goto(APP)
        await s3.fill("#uin", PW)
        await s3.click("#ugo")
        await s.wait_for_selector("[data-u=reload]", timeout=20000)
        await s3.close()
        await s.click("[data-u=reload]")
        await s.fill("#uin", PW)
        await s.click("#ugo")
        await s.wait_for_selector("#dun", state="hidden", timeout=20000)
        # Daten aus Version 0.1 ohne Schutz: bleiben erhalten, danach geschützt
        s4 = await (await b.new_context()).new_page()
        await s4.goto(APP)
        await s4.evaluate("d => localStorage['sitzplan-v2'] = d", json.dumps(stand))
        await s4.reload()
        await s4.wait_for_selector("#p1")
        await s4.click("#pno")
        await s4.click("[data-t=kl]")
        assert await s4.is_visible("#protb") and "Kind3" in await s4.evaluate("localStorage['sitzplan-v2']")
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
