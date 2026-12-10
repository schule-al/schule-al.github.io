# DrAwL

![Titelbild](docs/bilder/titelbild.jpg)

Ein Zeichenprogramm für Schulkinder. Am Anfang ist DrAwL ganz einfach. Über das Menü **Funktionen** lernen die Kinder mit kurzen Tutorials neue Werkzeuge dazu.
Entwickelt mit Claude am Schulhaus Altstetterstrasse, Zürich. Aktuelle Version: **Alpha 0.2** (Änderungen: [CHANGELOG.md](CHANGELOG.md))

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
| Stufe | Funktion | Aufgabe im Tutorial |
|---|---|---|
| 1 | Pinsel-Sammlung: Bleistift, Filzstift, Kalligrafie, Kreide, Spraydose, Sterne, Wasserfarbe | mit einer neuen Spitze zeichnen |
| 2 | Spiegeln: links-rechts, oben-unten, vierfach, Mandala 4/6/8, Kaleidoskop | mit Spiegel zeichnen |
| 3 | Ruhige Hand: glättet zittrige Striche | Schlangenlinie mit Stufe 5 oder mehr |
| 4 | Mehr Formen: Dreieck, Stern, Pfeil, Herz, Vieleck, gefüllt oder als Umriss | einen Stern zeichnen |
| 5 | Auswählen und Verschieben: verschieben, vergrössern, spiegeln, stempeln, kopieren | etwas verschieben |
| 6 | Bilder einfügen: Fotos als eigene Ebene (auch Ziehen oder Strg + V) | ein Bild einfügen |
| 7 | Text in sechs Schriften | einen Text schreiben |
| 8 | Ebenen für Profis: Deckkraft, Mischmodus, Transparenz sperren, verdoppeln, zusammenfügen | Mischmodus «Multiplizieren» |
| 9 | Farbverlauf: gerade oder kreisförmig | einen Verlauf zeichnen |
| 10 | Raster und Lineal: Hilfsraster, Einrasten, Lineal | gerade Linie am Lineal |
| 11 | Filter und Effekte: Schwarzweiss, Sepia, Weich, Knallig … | einen Filter anwenden |
| 12 | Farbmischer und «Meine Farben» | eine eigene Farbe speichern |
| 13 | Perspektive mit 1 oder 2 Fluchtpunkten | Linie zum Fluchtpunkt |
| 14 | Pixel-Modus: Pixel-Stift und Pixel-Formate | mit dem Pixel-Stift malen |
| 15 | Zeitraffer, auch als Film (WebM) | Zeitraffer anschauen |
| 16 | Daumenkino mit Zwiebelhaut und GIF-Export | 2 Bilder zeichnen und abspielen |

Die gelernten Funktionen merkt sich der Browser. «Alle einschalten» (für Lehrpersonen) und «Zurück zum Anfang» stehen unten im Menü.

## Entwickeln
```
python3 tests/smoke.py       # Grundwerkzeuge, Speichern, Hilfe-Modus, keine Emojis
python3 tests/tutorials.py   # Tutorials der Stufen 1–8
python3 tests/neu.py         # Tutorials der Stufen 9–16, GIF, Zeitraffer, Pixel-Export
```
Arbeitsregeln: [CLAUDE.md](CLAUDE.md) · nächste Ideen: [docs/plan.md](docs/plan.md)

## Online
| Für wen | Adresse |
|---|---|
| Startseite | https://schule-al.github.io/DrAwL/ |
| Direkt zur App | https://schule-al.github.io/DrAwL/dist/DrAwL.html |

**Frei nutzbar für Schulen:** CC BY-NC 4.0. Name und Logo des Schulhauses Altstetterstrasse sind ausgenommen.
