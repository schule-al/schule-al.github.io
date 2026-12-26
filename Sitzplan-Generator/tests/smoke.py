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


async def bedienung(s, w):
    pos = lambda x, y: s.evaluate("([x,y])=>{const g=document.querySelector('#svg>g').getScreenCTM();return [x*g.a+g.e,y*g.d+g.f]}", [x, y])
    klasse = lambda d: next(c for c in d["classes"] if c["id"] == d["cur"]["c"])
    raum = lambda d: next(r for r in d["rooms"] if r["id"] == d["cur"]["r"])
    # Mehrere Kinder zugleich ändern
    await s.click("[data-t=kl]")
    await s.click("#msel")
    for i in (0, 1, 2):
        await s.click(f"#kids button >> nth={i}")
    await s.click("[data-m=front]")
    await s.click("[data-m=apart]")
    k = klasse(await w())
    assert [x["wish"] for x in k["kids"][:3]] == [["front"]] * 3 and len(k["rules"]) == 3
    await s.click("#msel")
    # Ein Kind bearbeiten und eines eintippen
    await s.click("#kids button >> nth=0")
    await s.fill("#kf", "Neu")
    await s.click("[data-w=back]")
    await s.click("#dkid .main")
    await s.fill("#newkid", "Zoe Probe")
    await s.press("#newkid", "Enter")
    k = klasse(await w())
    assert k["kids"][0]["first"] == "Neu" and k["kids"][0]["wish"] == ["back"]
    assert (k["kids"][-1]["first"], k["kids"][-1]["last"]) == ("Zoe", "Probe")
    await s.click("#undo")
    # Jede Vorlage lässt sich übernehmen
    await s.click("[data-t=zi]")
    for i in range(6):
        await s.click("#tpl")
        await s.click(f"#tpls button >> nth={i}")
        r = raum(await w())
        assert sum(x["type"] == "seat" for x in r["items"]) == (8 if i == 5 else 12), i
    # Tischreihe aufziehen: 4 Tische mit 8 Plätzen
    await s.click("[data-o=masse] summary")
    await s.click("#clear")
    # Antippen im Katalog und im Plan stellt genau ein Möbel auf
    await s.click("[data-arm=desk]")
    await s.mouse.click(*await pos(300, 400))
    assert len(raum(await w())["items"]) == 1
    await s.click("#undo")
    a, b = await pos(80, 200), await pos(80 + 130 * 3 - 10, 210)
    await s.click("[data-arm=t2]")
    await s.mouse.move(*a)
    await s.mouse.down()
    await s.mouse.move(*b, steps=5)
    await s.mouse.up()
    r = raum(await w())
    assert [x["type"] for x in r["items"]].count("t2") == 4 and [x["type"] for x in r["items"]].count("seat") == 8
    # Werkzeuge beim Objekt
    assert await s.is_visible("#bar.near [data-b=rot]")
    await s.click("#bar [data-b=del]")
    assert not raum(await w())["items"]
    await s.click("#undo")
    await s.click("#undo")
    # Festmachen: bleibt beim Ziehen, Löschen und Leeren stehen
    await s.click("#tpl")
    await s.click("#tpls button >> nth=0")
    await s.click("#fixall")
    r = raum(await w())
    assert all(bool(x.get("fix")) == (x["type"] not in ("seat", "t1", "t2")) for x in r["items"])
    d0 = next(x for x in r["items"] if x["type"] == "desk")
    a = await pos(d0["x"], d0["y"])
    await s.mouse.click(*a)
    assert await s.inner_text("#bar") and await s.is_visible("#bar [data-b=fix]")
    await s.keyboard.press("Delete")
    await s.mouse.move(*a)
    await s.mouse.down()
    await s.mouse.move(a[0] + 80, a[1] + 60, steps=4)
    await s.mouse.up()
    d1 = next(x for x in raum(await w())["items"] if x["type"] == "desk")
    assert (d0["x"], d0["y"]) == (d1["x"], d1["y"])
    await s.keyboard.press("Escape")
    # Möbel suchen
    await s.fill("#msuch", "waschb")
    assert (await s.inner_text("#fres")).strip() == "Lavabo"
    await s.fill("#msuch", "")
    # Zimmer kopieren: eigener Plan, Original unverändert
    v = await w()
    await s.click("#copyroom")
    n = await w()
    assert len(n["rooms"]) == len(v["rooms"]) + 1 and raum(n)["name"].endswith("(Kopie)")
    alt = v["cur"]["c"] + "|" + v["cur"]["r"]
    assert n["at"][n["cur"]["c"] + "|" + n["cur"]["r"]] == v["at"][alt] == n["at"][alt]
    # Verteilungen durchblättern
    sitz = lambda d: d["at"][d["cur"]["c"] + "|" + d["cur"]["r"]]
    await s.click("[data-t=pl]")
    staende = []
    for _ in range(3):
        await s.click("#mix")
        staende.append(sitz(await w()))
    await s.click("#mixb")
    assert sitz(await w()) == staende[1]
    await s.keyboard.press("ArrowLeft")
    assert sitz(await w()) == staende[0]
    await s.click("#mixf")
    await s.click("#mixf")
    assert sitz(await w()) == staende[2] and await s.is_disabled("#mixf")
    # Rechtsklick fixiert, fixiertes Kind bleibt sitzen
    d = await w()
    pid, (kind, _) = next(iter(sitz(d).items()))
    p = next(x for x in raum(d)["items"] if x["id"] == pid)
    await s.mouse.click(*await pos(p["x"], p["y"]), button="right")
    assert sitz(await w())[pid] == [kind, 1]
    await s.click("#mix")
    assert sitz(await w())[pid] == [kind, 1]
    # Kind finden, Leiste, Führung, Tastenkürzel
    await s.keyboard.press("Control+f")
    await s.keyboard.type("Kind3")
    assert await s.locator("#svg .fnd").count() == 1
    await s.fill("#find", "")
    await s.click("#side")
    assert await s.is_hidden("#mix")
    await s.click("#side")
    await s.click("#more")
    await s.click("#mtour")
    for _ in range(9):
        assert await s.is_visible("#tour")
        await s.click("#tour .main")
    assert await s.is_hidden("#tour")
    await s.keyboard.press("?")
    assert await s.is_visible("#klist")
    await s.keyboard.press("Escape")
    # Ämtli am Beamer
    await s.click("[data-t=am]")
    await s.click("#jmix")
    await s.click("#jbeam")
    assert await s.locator("#jgrid h3").count() == 6
    assert await s.evaluate("document.querySelector('#jshow').scrollHeight <= innerHeight + 1")
    await s.click("#jend")
    # Beamer: Knöpfe blenden sich aus
    await s.click("#show")
    await s.click("[data-s=set]")
    await s.click("[data-s=vivid]")
    await s.click("[data-s=tempo]")
    await s.click("[data-s=lean]")
    await s.wait_for_selector("body.idle", timeout=5000, state="attached")
    await s.mouse.move(300, 300)
    assert await s.locator("body.idle").count() == 0
    await s.click("[data-s=set]")
    await s.click("[data-s=draw]")
    await s.wait_for_selector("[data-s=skip]")
    await s.wait_for_selector("[data-s=skip]", state="detached", timeout=20000)
    await s.mouse.move(500, 300)
    await s.click("[data-s=end]")
    assert await s.inner_text("#saved") == "Gespeichert"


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
        assert "Kind3" in await s2.inner_text("#kids")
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
        await s4.click(".cm")
        await s4.click("[data-t=kl]")
        assert await s4.is_visible("#protb") and "Kind3" in await s4.evaluate("localStorage['sitzplan-v2']")
        # Erinnerung nach 20 Tagen ohne Sicherungskopie
        assert await s.is_hidden("#rem")
        await s.wait_for_timeout(200)
        await s.evaluate("""() => { const v = JSON.parse(localStorage['sitzplan-ansicht']); v.bak = Date.now() - 20 * 864e5; v.dirty = true; localStorage['sitzplan-ansicht'] = JSON.stringify(v) }""")
        await s.reload()
        await s.fill("#uin", PW)
        await s.check("[data-eye=uin]")
        assert await s.get_attribute("#uin", "type") == "text"
        await s.click("#ugo")
        await s.wait_for_selector("#rem", timeout=20000)
        assert "20 Tage" in await s.inner_text("#remt")
        async with s.expect_download() as dl:
            await s.click("#remy")
        await s.wait_for_selector("#rem", state="hidden")
        # Startseite mit beiden Klassen, eine öffnen
        await s.click(".cm")
        await s.wait_for_selector("#home", state="hidden")
        await bedienung(s, w)
        # PDF
        await s.select_option("#selc", index=0)
        for art, seiten in (("plan", 1), ("sub", 2), ("cards", 6), ("jobs", 1)):
            await s.click("#export")
            await s.click(f"[data-e={art}]")
            assert await s.locator("#epre svg").count() == seiten, "Vorschau " + art
            async with s.expect_download(timeout=60000) as dl:
                await s.click("#epdf")
            assert (await (await dl.value).path()).read_bytes()[:5] == b"%PDF-"
        assert not fehler, fehler
        print("Alles in Ordnung")
        await b.close()
asyncio.run(main())
