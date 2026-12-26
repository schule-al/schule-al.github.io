# AL-PDF

PDF-Programm für Kinder und Lehrpersonen, gedacht als Ersatz für PDF24. Entwickelt mit Claude am Schulhaus Altstetterstrasse, Zürich.
Aktuelle Version: siehe [CHANGELOG.md](CHANGELOG.md)

## Benutzen
1. [`dist/AL-PDF.html`](dist/AL-PDF.html) herunterladen und per Doppelklick in **Chrome oder Edge** öffnen. Keine Installation, kein Konto, kein Internet.
2. PDF öffnen, Dateien zusammenfügen oder «Bilder anordnen» wählen.
3. Am Schluss auf «Sichern»: PDF, Bilder, Word oder Text.

| Start | Bilder anordnen |
|---|---|
| ![Start](docs/bilder/start.png) | ![Bilder anordnen](docs/bilder/bilder.png) |
| **Ausschnitt wählen** | **Malen und Schreiben** |
| ![Ausschnitt](docs/bilder/ausschnitt.png) | ![Malen](docs/bilder/malen.png) |

## Was die App kann
- **Bilder anordnen:** 11 Aufteilungen im Hoch- und Querformat, eigenes Raster oder selber gezeichnete Felder (als Vorlage speicherbar). Viele Fotos auf einmal laden, automatisch zuschneiden, ganz zeigen oder einzeln zuschneiden. Fotos per Ziehen tauschen oder direkt mit der Kamera aufnehmen. Im PDF steckt nur der sichtbare Teil eines Fotos.
- **Lesen:** Formulare ausfüllen, vorlesen lassen, Lese-Lineal, suchen, drucken. Beamer-Ansicht im Vollbild mit Leuchtpunkt, Zeigestift und Vergrösserung.
- **Malen und Schreiben:** Stift, Leuchtstift, Text, Zettel, Stempel, Farbeimer, Formen, Bild, Unterschrift, Text ändern, zudecken, messen.
- **Korrigieren:** Häkchen, Kreuz, Punkte pro Aufgabe, Rotstift, Bemerkungen. Das Total rechnet sich selber aus.
- **Seiten:** ziehen, tauschen, drehen, zuschneiden, verdoppeln, löschen, Dateien dazulegen, nur einzelne Seiten sichern.
- **Extras:** Seitenzahlen, Name und Datum, Papierfarbe, Wasserzeichen, Text erkennen (Deutsch), Privates zudecken, zwei PDFs vergleichen, Klassensatz mit Namen, Scans gerade und hell machen, PDF aufteilen.
- **Sichern:** PDF (auch mit Passwort), jede Seite als eigenes PDF, 2 oder 4 Seiten pro Blatt, Büchlein, kleine Datei, Bilder, Word (nur Text), Text. Eine Vorschau zeigt vorher, was herauskommt.
- **Bedienung:** Leiste direkt am ausgewählten Objekt, Rechtsklick-Menü auf Seiten, «Rückgängig» gleich im Hinweis, Anzeige «Gespeichert», grössere Knöpfe zum Einschalten.
- **Startseite:** Arbeiten suchen, ordnen, umbenennen, Papierkorb für 7 Tage.
- **Einfache Ansicht** für jüngere Kinder mit Knopf «Fertig». Sie startet per Link mit `?einfach` am Ende oder wenn «einfach» im Dateinamen steht.
- **Vier Themes** und der Hilfe-Modus wie in den anderen AL-Apps, auch in Fenstern.

## Die Deutschschweizer Basisschrift
Alles, was Kinder schreiben, erscheint in der Basisschrift. Die Schrift ist urheberrechtlich geschützt: Lehrpersonen dürfen sie für Unterrichtsmaterial verwenden, für die Verbreitung braucht es die Zustimmung (Rechte bei NW EDK, EDK-Ost und BKZ, Anfragen an die BKZ Geschäftsstelle, info@basisschrift.ch). Darum ist sie hier **nicht enthalten**. In der App unter «Einstellungen» lädt man `DCH-Basisschrift.ttf` einmal hinein. Bis dahin zeigt die App die ähnliche Schrift Playwrite Deutschland Grundschrift.

## Datenschutz
Nichts verlässt das Gerät. Netzaufrufe werden beim Bauen entfernt, und eine Regel in der Datei (Content-Security-Policy) verbietet dem Browser jede Verbindung. Gespeichert wird nur im jeweiligen Browser. Klassenlisten merkt sich die App nur, wenn man das ankreuzt.

## Entwickeln
```
npm install
pip install fonttools brotli
npm run build            # dist/AL-PDF.html (öffentlich, ohne Basisschrift)
npm run build:schule     # privat/ mit Basisschrift, braucht schrift/DCH-Basisschrift.ttf, nie hochladen
python3 tests/test_bilder.py <Ordner mit 10 «Foto*.jpg» und einer kaputten kaputt.jpg>
python3 tests/test_neu03.py <Fotoordner> <Ordner für Bilder>
python3 tests/test_neu04.py <Ordner für Bilder>
python3 tests/test_scan.py <Ordner für Bilder>
cd tests && python3 test_gesamt.py
```
Aufbau: [docs/code-aufbau.md](docs/code-aufbau.md)

## Herkunft und Lizenz
Idee und Aufbau nach PDF-OS von @nebhron, der Code ist neu geschrieben. **Frei nutzbar für Schulen:** [CC BY-NC 4.0](LICENSE). Name und Logo des Schulhauses Altstetterstrasse sind ausgenommen.
