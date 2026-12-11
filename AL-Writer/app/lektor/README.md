# Lektor – Offline-Rechtschreibprüfung (Deutsch, Schweiz)

Prüft Texte von Kindern direkt im Browser: ohne Internet, ohne KI, ohne Server.
Die Prüfung kann in jede HTML-App eingebaut werden.

## Was geprüft wird

**Fehler** (rot)
- Rechtschreibung mit einem vollständigen Schweizer Wörterbuch (Hunspell de_CH, rund 250 000 Grundwörter, auch zusammengesetzte Wörter wie «Schulhausplatz»)
- ß statt ss
- Nomen klein geschrieben («hund» → «Hund»), Satzanfang klein, Wörter wie «Kam» oder «Dann» mitten im Satz gross
- Satzende ohne Punkt, Ausrufe- oder Fragezeichen
- fehlendes Leerzeichen nach Satzzeichen
- Wort doppelt («der der»), gedehnte Wörter («sooooo»), ALLES GROSS
- Komma vor dass, weil, obwohl, sodass, nachdem, bevor, falls, sobald, indem, sondern, wenn, ob
- Komma nach einem Nebensatz am Satzanfang («Wenn es regnet, bleiben wir drin.»)
- wörtliche Rede: Komma nach «…» bei «sagte er», Doppelpunkt vor «…»
- Satz zu kurz (einstellbar), zu viele Sätze (einstellbar)

**Hinweise** (gelb, blockieren nichts)
- möglicher Relativsatz ohne Komma («die Katze die ich gefunden habe»)
- das / dass («Ich glaube das er kommt»)
- Komma vor aber, denn, damit, während, bis (wenn sie zwei Satzteile verbinden)
- sehr lange Sätze, mehrmals «und dann», «!!!», Leerzeichen vor Satzzeichen, Anführungszeichen

Vorschläge zuerst für typische Kinderfehler (f/v, s/ss, z/tz, k/ck, i/ie, Dehnungs-h, doppelte Konsonanten, schp/scht …),
danach die Vorschläge von Hunspell.

## Einbinden

Den ganzen Ordner `lektor/` in das eigene Projekt kopieren. Dann:

```html
<script src="lektor/lektor.js"></script>
<script>
  Lektor.start().then(async function (lektor) {
    const r = await lektor.pruefe('der hund rante.', { minWoerter: 3 });
    // r.fehler, r.hinweise, r.woerter, r.saetze
    // r.meldungen: [{ von, bis, wort, art, stufe: 'fehler' | 'hinweis', text, vorschlaege, ersatz }]

    const liste = await lektor.vorschlaege('Klasenzimmer');  // ['Klassenzimmer', ...]
    lektor.woerterHinzufuegen(['Triops', 'Velo/Auto']);      // "Wort/Musterwort": übernimmt die Endungen
  });
</script>
```

### Fertiges Eingabefeld

`lektor.verbinde(textarea, einstellungen)` legt Markierungen unter den Text und zeigt beim Klick eine Blase mit Vorschlägen.

```js
const feld = lektor.verbinde(document.querySelector('textarea'), {
  optionen: { minWoerter: 4, maxSaetze: 2, maxWoerter: 30, erlaubt: ['Lio'] },  // auch als Funktion möglich
  verzoegerung: 450,                    // ms nach dem letzten Tastendruck
  beiErgebnis: r => console.log(r),     // nach jeder Prüfung
  beiTippen: () => {},                  // bei jeder Eingabe
  beiName: wort => {}                   // wenn angegeben: Knopf «Das ist ein Name»
});
feld.pruefeJetzt();     // sofort prüfen (Promise mit Ergebnis)
feld.zeige(meldungsId); // Blase zu einer Meldung öffnen
```

`Lektor.markiere(text, meldungen)` gibt HTML mit `<span class="lk-m lk-fehler">` zurück, z. B. für Lehrpersonen-Ansichten.

Farben anpassen mit CSS-Variablen: `--lektor-fehler`, `--lektor-hinweis`, `--lektor-blase`.

## Optionen von `pruefe`

| Option | Bedeutung |
|---|---|
| `minWoerter` | so viele Wörter braucht jeder Satz (0 = aus) |
| `maxWoerter` | ab so vielen Wörtern ein Hinweis «Satz sehr lang» |
| `maxSaetze` | höchstens so viele Sätze (0 = aus) |
| `erlaubt` | Liste zusätzlicher Wörter, z. B. Namen |
| `vorschlaege` | `false` = keine schnellen Vorschläge mitliefern |

## Eigene Wörter

In `daten/zusatzwoerter.js` stehen Schweizer Wörter (Glace, Znüni, Velo, Trottinett …) und häufige Vornamen.
Einfach ergänzen. Mit `"Wort/Musterwort"` bekommt das neue Wort dieselben Formen wie das Musterwort.

## Technik

- Läuft in einem Web Worker, die Seite bleibt flüssig. Beim Öffnen direkt von der Festplatte (`file://`) läuft es ohne Worker.
- Erstes Laden: rund 5 MB (komprimiert auf GitHub Pages etwa 1,5 MB), danach aus dem Browser-Speicher.
- Prüfen eines Satzes: wenige Millisekunden. «Weitere Vorschläge»: 0,1 bis 0,4 Sekunden.
- `demo.html` ist eine Testseite.

## Lizenzen

- Wörterbuch: igerman98 / de_CH_frami von Björn Jacke und Franz Michael Baumann, GPL 2 oder 3 (siehe `LIZENZ-WOERTERBUCH.txt`)
- Hunspell (als WebAssembly über hunspell-asm): MPL 1.1 / GPL 2 / LGPL 2.1
