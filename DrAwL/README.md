# DrAwL

![Titelbild](docs/bilder/titelbild.jpg)

Ein Zeichenprogramm für Schulkinder. Am Anfang ist DrAwL ganz einfach. Über das Menü **Funktionen** lernen die Kinder neue Werkzeuge dazu: Die Lehrperson schaltet eine Funktion mit einem Code frei, das Kind macht ein kurzes Tutorial und danach eine Aufgabe für 3 bis 5 Minuten. Erst wenn die Aufgabe geschafft ist, ist die Funktion gelernt.
Entwickelt mit Claude am Schulhaus Altstetterstrasse, Zürich. Aktuelle Version: **Alpha 0.3** (Änderungen: [CHANGELOG.md](CHANGELOG.md))

## Benutzen
1. [`dist/DrAwL.html`](dist/DrAwL.html) öffnen oder herunterladen und per Doppelklick in **Chrome oder Edge** öffnen. Keine Installation, kein Konto.
2. Zeichnen. Unten rechts erklärt der **Hilfe-Modus** jedes Werkzeug.
3. Am Ende der Lektion **Speichern** (Datei `Titel_JJJJ-MM-TT_HH-MM.drawl`, z.B. in OneDrive) oder **Als Bild speichern** (PNG).

| Am Anfang | Mit Funktionen |
|---|---|
| ![Start](docs/bilder/start.png) | ![Zeichnen](docs/bilder/zeichnen.png) |
| **Funktionen-Menü** | **Tutorial** |
| ![Funktionen](docs/bilder/funktionen.png) | ![Tutorial](docs/bilder/tutorial.png) |

## Grundwerkzeuge
Pinsel (mit Stiftdruck), Radierer, Füllen, Pipette, Linie, Rechteck, Ellipse, Hand · Ebenen · Rückgängig · Zoom · Speichern und Öffnen

## Funktionen zum Dazulernen
| Stufe | Funktion | Aufgabe (Beispiele aus den Schritten) |
|---|---|---|
| 1 | Pinsel-Sammlung: Bleistift, Filzstift, Kalligrafie, Kreide, Spraydose, Sterne, Wasserfarbe | Pinsel-Wiese: Gras mit Kreide, Himmel mit Wasserfarbe, Wolke, Sterne |
| 2 | Spiegeln: links-rechts, oben-unten, vierfach, Mandala 4/6/8, Kaleidoskop | Schmetterling und Mandala in 3 Farben |
| 3 | Ruhige Hand: glättet zittrige Striche | Vorname schreiben, Spirale mit und ohne ruhige Hand |
| 4 | Mehr Formen: Dreieck, Stern, Pfeil, Herz, Vieleck, gefüllt oder als Umriss | Haus aus Formen, 3 Sterne in verschiedenen Grössen |
| 5 | Auswählen und Verschieben: verschieben, vergrössern, spiegeln, stempeln, kopieren | Verschieben, doppelt so gross, spiegeln, 3-mal stempeln |
| 6 | Bilder einfügen: Fotos als eigene Ebene (auch Ziehen oder Strg + V) | Foto abpausen auf eigener Ebene |
| 7 | Text in sechs Schriften | Plakat mit 3 Schriften |
| 8 | Ebenen für Profis: Deckkraft, Mischmodus, Transparenz sperren, verdoppeln, zusammenfügen | Zwei Kreise auf zwei Ebenen, Multiplizieren, Deckkraft |
| 9 | Farbverlauf: gerade oder kreisförmig | Sonnenuntergang mit Sonne und Nebel |
| 10 | Raster und Lineal: Hilfsraster, Einrasten, Lineal | Linien von genau 5, 8 und 3 cm, Quadrat am Raster |
| 11 | Filter und Effekte: Schwarzweiss, Sepia, Weich, Knallig … | Fotolabor: Schwarzweiss, Farbton, Weichzeichnen |
| 12 | Farbmischer und «Meine Farben» | 3 Farben mischen, speichern und benutzen, dunkles und helles Blau |
| 13 | Perspektive mit 1 oder 2 Fluchtpunkten | Strasse mit Laternen, Schachtel mit 2 Fluchtpunkten |
| 14 | Pixel-Modus: Pixel-Stift und Pixel-Formate | Pixel-Figur in 3 Farben, Hintergrund, speichern |
| 15 | Zeitraffer, auch als Film (WebM) | 15 Schritte zeichnen, anschauen, als Film speichern |
| 16 | Daumenkino mit Zwiebelhaut und GIF-Export | Hüpfender Ball in 6 Bildern, als GIF |

## Für Lehrpersonen: Codes und Einstellungen
- Am Anfang sind alle Funktionen **gesperrt**. Die Kinder tippen unter «Funktionen» einen **Code** ein (z.B. an die Wandtafel geschrieben). Ein Code kann eine oder mehrere Funktionen freischalten, entweder zum Lernen (mit Tutorial und Aufgabe) oder sofort eingeschaltet.
- Codes gehen auch als Link: `https://schule-al.github.io/DrAwL/dist/DrAwL.html?code=XXXXX`
- Im Menü «Funktionen» unten auf **Lehrperson** (mit PIN): jede Funktion auf Gesperrt, Frei oder Gelernt stellen, Codes erstellen und am Beamer gross zeigen, freier Modus ohne Codes, angefangene Aufgaben zurücksetzen, PIN ändern. Den PIN erhalten Lehrpersonen beim Schulhaus Altstetterstrasse.
- Alles wird pro Gerät im Browser gespeichert.

| Lehrperson | Aufgabe |
|---|---|
| ![Lehrperson](docs/bilder/lehrperson.png) | ![Aufgabe](docs/bilder/aufgabe.png) |

## Entwickeln
```
python3 tests/smoke.py       # Grundwerkzeuge, Speichern, Hilfe-Modus, keine Emojis
python3 tests/aufgaben.py    # Sperren, Codes, Lehrperson und alle 16 Aufgaben echt durchgespielt
```
Arbeitsregeln: [CLAUDE.md](CLAUDE.md) · nächste Ideen: [docs/plan.md](docs/plan.md)

## Online
| Für wen | Adresse |
|---|---|
| Startseite | https://schule-al.github.io/DrAwL/ |
| Direkt zur App | https://schule-al.github.io/DrAwL/dist/DrAwL.html |

**Frei nutzbar für Schulen:** CC BY-NC 4.0. Name und Logo des Schulhauses Altstetterstrasse sind ausgenommen.
