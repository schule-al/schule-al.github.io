"""Test 16: Schreibkarten – Auswahl, Kartenbrett, ziehen, gross ansehen, nehmen, Würfel, Checkliste, Zufrieden."""
import asyncio, os, json, sys
from playwright.async_api import async_playwright
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # Ordner AL-Writer
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
BILD = WURZEL + '/tests/'
OHNE = '--ohne' in sys.argv
# Passwort nur aus der lokalen Datei (nicht auf GitHub)
PW = open(WURZEL + '/app/schreibkarten/passwort.txt').read().strip() if not OHNE else ''

FAELLE = [  # (Karte, Titel, Text, Wurf)
    (7, 'Dunkel', 'Der Mond scheit still,\ndie Sterne glitzer hell,\ndie Eule ruft leise.\nAlles schläft im Bett.', []),
    (7, 'Die Nacht', 'Die Nacht ist dunkel,\ndie Sterne funkeln.\nAlles schläft.\nGute Nacht.', []),
    (10, 'Schokolade', 'Ich esse gerne süsse Schokolade jeden Tag\nSchokolade macht mich froh und satt\nsie schmilzt auf der Zunge\nbraun und süss\nlecker', []),
    (10, 'Schokolade', 'Schokolade ist fein\nich mag sie sehr gern\nsüss', []),
    (11, 'Herr Blau', 'Herr Meier trägt eine blaue Mütze. Er ist 12 Jahre alt und hat blaue Augen. Sein Fahrrad ist hellblau. Er mag den blauen Himmel. Er wohnt in einem grossen Haus.', [3, 4]),
    (12, 'Meine Mama', 'Meine Mama macht morgens Müesli.\nMax mag Milch mit Mango.\nMittags malen wir Monster.', []),
    (16, 'Igel', 'Igel spielen im Gemüse\nIch tüte trübe Kiwi ein\nMeine Mütze ist grün', []),
    (21, 'Der Hase', 'Ein Hase ass Torte. Er hatte eine Wurst. Dann fand er eine Haselnuss. Er trug eine Brille. Der Biber kam. Er war nett. Sie assen. Sie lachten. Sie schliefen. Ende.', []),
    (33, 'Mein Name', 'L: Lachend lesen Lamas lauter lustige Lieblingswitze.\nE: Elf Esel essen eifrig Erdbeeren.\nA: Anna angelt am Abend.', []),
    (20, 'Die Tür', 'Er erkannte die Tür wieder. Trotzdem wusste er, dass er noch nie hier gewesen war. Er öffnete die Tür langsam. Plötzlich hörte er ein Geräusch.', []),
    (3, 'Die Party', 'Plötzlich spielte die Musik «Alle meine Entchen». Dann kam «Hänschen klein» und «Bruder Jakob». Später sangen alle «Kuckuck, Kuckuck». Zum Schluss kam «Stille Nacht».', []),
    (5, '', 'Liebe Oma\nDu bist die beste Oma der Welt. Ich bin so stolz auf dich, weil du so mutig bist. Danke für alles!\nLiebe Grüsse\nLea', []),
    (6, 'Landendes Raumschiff macht Familie Webers Picknick platt', 'Am Sonntag landete in Zürich ein Raumschiff auf einer Wiese. Familie Weber sass gerade beim Picknick. Niemand wurde verletzt.', []),
    (17, 'Einkaufsliste', 'Käsestrumpfsalat\nNudelhutsuppe\nKatzenbrotwurst\nMilch\nSchuhkartoffel', []),
    (13, 'Der Bäcker', 'Der Bäcker hatte ein Geheimnis. Plötzlich verwandelte er sich in eine Karotte. Gemüse war sein Leben.', [5]),
]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
        pg = await ctx.new_page()
        fehler = []
        pg.on('pageerror', lambda e: fehler.append(str(e)))
        pg.on('console', lambda m: fehler.append('console ' + m.text) if m.type == 'error' else None)
        await pg.goto(KIND)
        await pg.wait_for_selector('#kind-name'); await pg.fill('#kind-name', 'Lea')
        await pg.click('.dialog-knoepfe .knopf:has-text("Weiter")')
        await pg.wait_for_selector('.dialog:has-text("Deine Datei")'); await pg.click('.dialog-knoepfe .knopf:has-text("Später")')
        await pg.click('#neu-knopf'); await pg.wait_for_selector('.tf-raster')
        n = await pg.locator('.tf-karten').count()
        print('KNOPF Schreibkarten:', n)
        if OHNE:
            print('FEHLER:', fehler); await b.close(); return
        lage = await pg.evaluate("""(()=>{const a=[...document.querySelectorAll('.tf-wahl')].map(x=>x.getBoundingClientRect()); const k=document.querySelector('.tf-karten').getBoundingClientRect();
            return {unten: a.every(r=>r.top<=k.top+1), rechts: a.every(r=>r.left<=k.left+1)}})()""")
        print('LAGE unten rechts:', lage)
        await pg.screenshot(path=BILD + 'w1-auswahl.png')
        print('GESPERRT (ausgegraut):', await pg.evaluate("document.querySelector('.tf-karten').classList.contains('gesperrt')"))
        await pg.screenshot(path=BILD + 'w0-gesperrt.png')
        await pg.click('.tf-karten'); await pg.wait_for_selector('#sk-pw')
        await pg.fill('#sk-pw', 'falsch123'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1500)
        print('FALSCHES PW:', await pg.inner_text('#sk-pw-info'), '| frei:', await pg.evaluate('W.schreibkarten.frei()'))
        await pg.screenshot(path=BILD + 'w0b-passwort.png')
        await pg.fill('#sk-pw', PW); await pg.click('.dialog-knoepfe .knopf:has-text("Freischalten")')
        await pg.wait_for_selector('.sk-flaeche .sk-karte', timeout=15000)
        print('RICHTIGES PW: frei', await pg.evaluate('W.schreibkarten.frei()'), '| gespeichert:', await pg.evaluate("!!localStorage.getItem('alwriter.schreibkarten.schluessel')"), '| PW im Speicher:', await pg.evaluate("JSON.stringify(localStorage).includes(" + repr(PW) + ")"))
        await pg.click('.sk-zu'); await pg.wait_for_timeout(300)
        await pg.click('#mehr-knopf'); await pg.click('[data-aktion="textform"]'); await pg.wait_for_selector('.tf-raster')
        print('NACH FREISCHALTEN gesperrt:', await pg.evaluate("document.querySelector('.tf-karten').classList.contains('gesperrt')"))
        await pg.click('.tf-karten'); await pg.wait_for_selector('.sk-flaeche .sk-karte')
        await pg.wait_for_timeout(300)
        print('KARTEN auf dem Brett:', await pg.locator('.sk-karte').count(), '| Modul aktiv:', await pg.evaluate("W.module.istAktiv('schreibkarte')"))
        groesse = await pg.evaluate("getComputedStyle(document.querySelector('.sk-flaeche')).getPropertyValue('--sk-k')")
        print('KARTENGROESSE:', groesse)
        await pg.screenshot(path=BILD + 'w2-brett.png')
        # Karte 5 ziehen
        k5 = pg.locator('.sk-karte[data-nr="5"]'); r = await k5.bounding_box()
        await pg.mouse.move(r['x'] + 30, r['y'] + 30); await pg.mouse.down()
        for i in range(1, 11): await pg.mouse.move(r['x'] + 30 + i * 30, r['y'] + 30 + i * 18)
        await pg.mouse.up()
        r2 = await k5.bounding_box()
        print('GEZOGEN:', round(r2['x'] - r['x']), round(r2['y'] - r['y']), '| Zoom offen nach Ziehen:', await pg.locator('.sk-zoom').count())
        # Karte 9 auf Karte 5 legen (übereinander)
        k9 = pg.locator('.sk-karte[data-nr="9"]'); r9 = await k9.bounding_box()
        await pg.mouse.move(r9['x'] + 20, r9['y'] + 20); await pg.mouse.down()
        await pg.mouse.move(r2['x'] + 40, r2['y'] + 40, steps=12); await pg.mouse.up()
        print('UEBEREINANDER: z9 > z5:', await pg.evaluate("+document.querySelector('.sk-karte[data-nr=\"9\"]').style.zIndex > +document.querySelector('.sk-karte[data-nr=\"5\"]').style.zIndex"))
        await pg.screenshot(path=BILD + 'w2b-gezogen.png')
        await pg.click('[data-o="farbe"]'); await pg.wait_for_timeout(600)
        await pg.screenshot(path=BILD + 'w3-farbe.png')
        await pg.click('[data-o="mischen"]'); await pg.wait_for_timeout(600)
        await pg.screenshot(path=BILD + 'w3b-gemischt.png')
        await pg.click('[data-o="nr"]'); await pg.wait_for_timeout(600)
        # Doppelklick auf Karte 22
        await pg.locator('.sk-karte[data-nr="22"]').dblclick(); await pg.wait_for_selector('.sk-zoom'); await pg.wait_for_timeout(400)
        print('ZOOM Knöpfe:', await pg.evaluate("[...document.querySelectorAll('.sk-zoom .sk-knopf')].map(b=>b.textContent+'/'+b.className)"))
        await pg.screenshot(path=BILD + 'w4-gross.png')
        # Zurücklegen, dann nochmals und nehmen
        await pg.click('.sk-zoom .sk-knopf.rot'); await pg.wait_for_timeout(400)
        print('Nach Zurücklegen: Zoom', await pg.locator('.sk-zoom').count(), 'Brett', await pg.locator('.sk-schleier').count())
        await pg.locator('.sk-karte[data-nr="22"]').dblclick(); await pg.wait_for_selector('.sk-zoom'); await pg.wait_for_timeout(350)
        await pg.click('.sk-zoom .sk-knopf.gruen'); await pg.wait_for_timeout(350)
        await pg.screenshot(path=BILD + 'w5a-flug.png')
        await pg.wait_for_timeout(900)
        print('TISCH:', await pg.evaluate("({sichtbar: !document.querySelector('#sk-tisch').hidden, wuerfel: document.querySelectorAll('#sk-tisch .sk-wuerfel').length, text: document.querySelector('#sk-tisch .sk-wurf-text').textContent, doc: W.app.doc().schreibkarte, sorte: W.app.doc().textsorte})"))
        await pg.screenshot(path=BILD + 'w5-tisch.png')
        await pg.click('#sk-tisch .sk-wuerfel'); await pg.wait_for_timeout(250)
        await pg.screenshot(path=BILD + 'w5b-wuerfel-rollt.png')
        await pg.wait_for_timeout(900)
        wurf = await pg.evaluate("({wurf: W.app.doc().schreibkarte.wurf, text: document.querySelector('#sk-tisch .sk-wurf-text').textContent})")
        print('WURF:', wurf)
        wort = await pg.evaluate("W.schreibkarten.wurfErgebnis(W.schreibkarten.karte(22), W.app.doc().schreibkarte.wurf).woerter[0]")
        # Text schreiben
        await pg.click('.feld-titel textarea'); await pg.keyboard.type('Der seltsame Fund')
        await pg.keyboard.press('Enter')
        saetze = ['Lea ging am Morgen in den Wald.', 'Dort fand sie ' + wort + ' unter einem Baum.', 'Sie staunte sehr.', 'Plötzlich hörte sie ein Knacken.',
                  'Ein Fuchs schaute sie an.', 'Lea nahm ' + wort + ' mit.', 'Der Fuchs folgte ihr.', 'Zu Hause zeigte sie alles ihrer Mutter.', 'Die Mutter lachte.', 'Seitdem besucht der Fuchs Lea jeden Tag.']
        await pg.keyboard.insert_text(' '.join(saetze))
        await pg.wait_for_timeout(2500)
        krit = await pg.evaluate("[...document.querySelectorAll('.sl-karte[data-id=\"schreibkarte\"] .kriterium')].map(li=>li.querySelector('.k-name').childNodes[0].textContent+' | '+li.querySelector('.k-status').textContent+' | '+li.querySelector('.status-ic').getAttribute('class'))")
        print('CHECKLISTE 22:'); [print('   ', x) for x in krit]
        print('UNTER:', await pg.evaluate("document.querySelector('.sl-karte[data-id=\"schreibkarte\"] .sl-unter').textContent"))
        await pg.screenshot(path=BILD + 'w6-checkliste.png')
        # Karte auf dem Tisch gross ansehen
        await pg.click('#sk-tisch .sk-tisch-karte'); await pg.wait_for_selector('.sk-zoom'); await pg.wait_for_timeout(400)
        print('TISCH-ZOOM:', await pg.evaluate("[...document.querySelectorAll('.sk-zoom .sk-knopf')].map(b=>b.textContent)"))
        await pg.screenshot(path=BILD + 'w7-tisch-gross.png')
        await pg.click('.sk-zoom .sk-knopf.gruen'); await pg.wait_for_timeout(400)
        # Menü: Schreibkarte als Textform
        await pg.click('#kreis-menue'); await pg.wait_for_timeout(200)
        print('MENUE Textform:', await pg.evaluate("[...document.querySelectorAll('#modulmenue .mm-tf')].map(b=>b.textContent+(b.classList.contains('gewaehlt')?'*':''))"))
        print('Tisch versteckt bei Menü:', await pg.evaluate("getComputedStyle(document.querySelector('#sk-tisch')).visibility"))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        # Bedingungen für andere Karten direkt prüfen
        for nr, titel, text, w in FAELLE:
            r = await pg.evaluate("""([nr, titel, text, w]) => { const a = W.text.analyse(text);
                const c = {text, titel, analyse: a, doc: {schreibkarte: {nr, wurf: w}}, daten: {}};
                return W.schreibkarten.pruefe(c, W.schreibkarten.karte(nr)).kriterien.map(k => k.status[0] + ' ' + k.name + ' (' + (k.text||'') + ')'); }""", [nr, titel, text, w])
            print('KARTE', nr, '«' + titel + '»:'); [print('   ', x) for x in r]
        # Alle Karten: keine Ausnahme bei leerem und bei langem Text
        alle = await pg.evaluate("""(() => { const out = []; const T = ['', 'Es war einmal ein Hase.\\nEr lief in den Wald. Dort traf er einen Fuchs. «Hallo», sagte der Fuchs.\\nAm Ende gingen beide nach Hause.'];
            W.schreibkarten.alle().forEach(k => T.forEach(t => { try { const r = W.schreibkarten.pruefe({text: t, titel: 'Titel hier', analyse: W.text.analyse(t), doc: {schreibkarte: {nr: k.nr, wurf: k.wuerfel === 2 ? [2, 3] : [4]}}, daten: {}}, k); if (!r.kriterien.length) out.push(k.nr + ': leer'); r.kriterien.forEach(x => { if (!x.name || !x.status) out.push(k.nr + ': ' + JSON.stringify(x)); }); } catch (e) { out.push(k.nr + ': ' + e.message); } }));
            return {n: W.schreibkarten.alle().length, probleme: out, kriterien: W.schreibkarten.alle().map(k => k.k.length).reduce((a, b) => a + b, 0)}; })()""")
        print('ALLE KARTEN:', alle)
        # Zufrieden: Kompetenzen
        await pg.click('#zufrieden-knopf'); await pg.wait_for_timeout(3000)
        print('ZUFRIEDEN:', await pg.evaluate("(()=>{const d=W.app.doc(); const A=JSON.parse(localStorage.getItem('alwriter.profil.auswertungen')||'{}'); const a=A[d.id]||{}; return {textsorte: d.textsorte, sorte: a.sorte, karte: a.karte, D17: a.erg && a.erg.D17, D8: a.erg && a.erg.D8, D5: a.erg && a.erg.D5, A1: a.erg && a.erg.A1}})()"))
        await pg.screenshot(path=BILD + 'w8-zufrieden.png')
        await pg.click('.dialog-knoepfe .knopf:has-text("Weiterschreiben")'); await pg.wait_for_timeout(300)
        # Kleinerer Bildschirm mit Seitenleiste
        await pg.set_viewport_size({'width': 1100, 'height': 680}); await pg.wait_for_timeout(500)
        await pg.screenshot(path=BILD + 'w9-schmal.png')
        # Zurück aufs Brett
        await pg.click('#sk-tisch .sk-tisch-karte'); await pg.wait_for_selector('.sk-zoom'); await pg.wait_for_timeout(350)
        await pg.click('.sk-zoom .sk-knopf.rot'); await pg.wait_for_timeout(500)
        print('NACH ZURUECK: Brett', await pg.locator('.sk-schleier').count(), 'Tisch versteckt', await pg.evaluate("document.querySelector('#sk-tisch').hidden"), 'doc', await pg.evaluate("W.app.doc().schreibkarte"))
        # Mit dem Finger: zweimal tippen
        await pg.evaluate("""(() => { const k = document.querySelector('.sk-karte[data-nr="2"]'); const r = k.getBoundingClientRect(); const o = {pointerId: 7, pointerType: 'touch', clientX: r.left + 20, clientY: r.top + 20, bubbles: true, isPrimary: true};
            for (let i = 0; i < 2; i++) { k.dispatchEvent(new PointerEvent('pointerdown', o)); k.dispatchEvent(new PointerEvent('pointerup', o)); } })()""")
        await pg.wait_for_timeout(300)
        print('TOUCH Doppeltipp -> Zoom:', await pg.locator('.sk-zoom').count())
        await pg.click('.sk-zoom .sk-knopf.gruen'); await pg.wait_for_timeout(1200)
        print('NEUE KARTE:', await pg.evaluate("W.app.doc().schreibkarte.nr"), 'Würfel:', await pg.locator('#sk-tisch .sk-wuerfel').count())
        # Speichern und neu laden: Karte bleibt
        await pg.reload(); await pg.wait_for_timeout(1500)
        print('NACH NEU LADEN:', await pg.evaluate("({nr: W.app.doc() && W.app.doc().schreibkarte && W.app.doc().schreibkarte.nr, tisch: !document.querySelector('#sk-tisch').hidden})"))
        await pg.screenshot(path=BILD + 'w10-neu-geladen.png')
        # Für Lehrpersonen: alle Karten mit Bedingungen
        await pg.click('#mehr-knopf'); await pg.click('[data-aktion="lehrpersonen"]'); await pg.wait_for_timeout(400)
        print('LP-SEITE Schreibkarte:', await pg.evaluate("(()=>{const s=document.querySelector('#lp-schreibkarte'); return s ? s.querySelectorAll('tbody tr').length + ' Zeilen | ' + s.querySelector('tbody tr:nth-child(11) td:last-child').textContent : 'fehlt'})()"))
        await pg.evaluate("document.querySelector('#lp-schreibkarte').scrollIntoView()"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=BILD + 'w11-lp.png')
        print('FEHLER:', fehler)
        await b.close()
asyncio.run(main())
