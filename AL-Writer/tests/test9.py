import asyncio, json, sys
from playwright.async_api import async_playwright
import os
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # Ordner AL-Writer
KIND = 'file://' + WURZEL + '/dist/AL-Writer.html'
TEXTE = {
 'gut': ('Im Wald', 'erzaehlung', """Am Samstagmorgen ging Lena mit ihrem Hund Bello in den Wald. Die Sonne schien warm und die Vögel zwitscherten fröhlich.
Plötzlich hörte Lena ein lautes Knacken. Sie erschrak und ihr Herz klopfte. Dann sah sie einen kleinen Fuchs, der unter einem Busch sass. Dann rannte Bello los. Dann bellte er laut. «Bello, komm zurück!», rief Lena. Der Fuchs war schnell wie der Wind und verschwand im Gebüsch. Bello kam enttäuscht zurück, weil er den Fuchs nicht gefangen hatte.
Am Abend kamen die beiden müde nach Hause. Lena erzählte ihrer Mutter von dem Abenteuer. Sie wird diesen Tag nie vergessen."""),
 'schwach': ('Geschichte', 'erzaehlung', """gestern bin ich mit meinem freund Tim ins schwimmbad gegangen. es war mega heiss. Tim sagte «wir gehen ins Wasser». Ich sagte «ja». Dann sind wir ins Wasser gegangen und dann sind wir geschwommen und dann haben wir mit dem Ball gespielt und dann sind wir gerutscht und dann haben wir Glace gegessen und dann sind wir wieder geschwommen. Das Wasser isch kalt gsi. Tim geht nach hause. Ich gehte auch nach Hause weil ich müde war. Der Tag war schön. Es war ein schöner Tag. Tim ist mein bester Freund. Tim ist lustig. Tim kann gut schwimmen. Wir haben viel spass gehabt. Mir hat es gut gefallen. Ich weiss nicht ob wir nochmal gehen. Dann bin ich ins Bett gegangen. Das war voll cool. Ich hofe das wir bald wieder gehen. Mit der Hund war ich auch noch draussen. Wir sind gelauft."""),
 'bericht': ('Unfall auf dem Schulweg', 'bericht', """Am Montag, 3. März, um 7.45 Uhr fuhr ein Velofahrer an der Kreuzung Bahnhofstrasse in Zürich in ein parkiertes Auto.
Der Velofahrer wollte einem Hund ausweichen, der plötzlich auf die Strasse rannte. Er bremste stark, rutschte auf dem nassen Boden aus und prallte gegen das Auto. Eine Passantin rief sofort die Ambulanz. Die Polizei sperrte die Kreuzung für eine halbe Stunde.
Der Velofahrer wurde leicht verletzt und ins Spital gebracht. Am Auto entstand ein Schaden von etwa 2000 Franken."""),
 'elfchen': ('Herbst', 'gedicht', """Bunt
fallende Blätter
der Wind singt
ich sammle sie alle
Herbst"""),
}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page()
        err = []
        pg.on('pageerror', lambda e: err.append(str(e)))
        pg.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
        await pg.goto(KIND)
        await pg.evaluate("localStorage.setItem('alwriter.profil.name', JSON.stringify('Test'))")
        for key, (titel, sorte, text) in TEXTE.items():
            r = await pg.evaluate("""async ([titel, sorte, text]) => {
              const doc = { id: 't' + Math.random(), titel, textsorte: sorte, blaetter: text.split('\\n\\f\\n'), module: [], modulDaten: {}, selbst: { roterFaden: true } };
              const ctx = await W.pruefer.kontext(doc);
              return W.katalog.liste.map(k => { const x = W.pruefer.pruefe(ctx, k.id); return [k.id, x.erg, x.gel, x.tref, (x.stellen||[]).map(s => s.wort + (s.ersatz ? '>' + s.ersatz : '')).slice(0,6).join(' / '), x.live]; });
            }""", [titel, sorte, text])
            print('=====', key)
            for row in r:
                if row[1] != 'keine' or key == 'schwach':
                    print('%-4s %-9s g=%-3s t=%-3s | %s | %s' % tuple(row))
        print('FEHLER', err)
        await b.close()
asyncio.run(main())
