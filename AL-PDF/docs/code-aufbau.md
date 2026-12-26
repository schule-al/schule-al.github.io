# Aufbau des Codes

| Datei | Inhalt |
|---|---|
| `src/app.js` | Speicher, Seiten, Zeichnen, Oberfläche, Text, PDF bauen, Startseite |
| `src/foto.js` | «Bilder anordnen»: Aufteilungen, Fotos laden, Ausschnitt, Felder ändern |
| `src/seitenschnitt.js` | Seiten zuschneiden: `P.ab` (Versatz), `P.voll` (ursprüngliche Grösse), `P.hart` (Weggeschnittenes entfernen) |
| `src/korrektur.js` | Korrigieren: Markierungen `pkt` (Punkte) und `total`, `totalNeu` rechnet zusammen |
| `src/klasse.js` | Klassensatz mit Namen, PDF aufteilen, leere Seiten erkennen |
| `src/scan.js` | Scan verbessern: Blatt finden (`papierEcken`), entzerren, Schiefe messen, Papier weiss machen |
| `src/beamer.js` | Beamer-Ansicht und Kamera |
| `src/komfort.js` | Menü am Ort (`menue`), Rechtsklick auf Seiten, Leiste am Objekt, Anzeige «Gespeichert» (`D.datei`), «Fertig», einfache Ansicht per Link, Regal und Papierkorb (`weg` im Dokument) |
| `src/tour.js` | Tour beim ersten Mal, Merker `alpdf-tour` im localStorage |
| `src/befehle.js` | Alle Knöpfe (`T`), Tasten, Seiten ziehen |
| `src/hilfe.js` | Hilfe-Modus |
| `src/style.css` | Gestaltung und Themes (`data-theme`) |
| `src/build.mjs`, `fonts.py` | Baut alles zu einer Datei, entfernt Netzaufrufe |
| `brands/al.json` | Name, Logo, Schulhaus |

- `D` ist das offene Dokument: `srcs` (Originaldateien), `pages` (Reihenfolge, Drehung, Markierungen), `fields`, `extra`.
- Rückgängig: Änderungen immer über `aendern(f)` laufen lassen.
- Knöpfe tragen `data-do="name"`, die Funktionen stehen in `T` bzw. `FOTO_TUN`.
- Zeichnen: `seitenTeile` liefert einfache Formen, `malen` zeichnet sie auf den Bildschirm, `pdfMalen` ins PDF.

## Fotoseiten
`P.fotos = {felder:[{x,y,w,h,b}], abstand, linie}`, Masse in Punkt. `b = {src,iw,ih,r,z,ox,oy}`: Quelle, Bildgrösse, Drehung, Grösse (1 füllt das Feld genau), Verschiebung gegenüber der Feldmitte.
Der Ausschnitt funktioniert wie «Foto anpassen» in ALComic. `fotoInPdf` legt nur den sichtbaren Teil ins PDF, mit höchstens 300 dpi.
Eigene Vorlagen liegen im localStorage unter `alpdf-vorlagen`.

## Warum kein Word zu PDF
Am 26.12.2026 mit `docx-preview` geprüft: Textfelder, Formen, Seitenumbrüche und Seitenzahlen fehlten. Darum bewusst weggelassen; die App erklärt stattdessen, wie man in Word als PDF speichert.

## Scan verbessern
`hellste` sucht die grösste helle Fläche bei mehreren Schwellen, damit auch ein Blatt mit Schlagschatten ganz gefunden wird. `weissMachen` schätzt die Papierfarbe je Rasterzelle (hellster, dann dunkelster Nachbar) und teilt das Bild dadurch. Grosse dunkle Flächen, etwa Fotos auf dem Blatt, werden dabei heller; dafür lässt sich das Weissmachen abschalten.

## Blatt bleibt stehen
Lesen hat eine Leiste weniger als Malen. `tischRand` misst sie (`--opts`), und der Tisch bekommt beim Lesen oben so viel Rand dazu. Der Bereich steht in `body[data-bereich]`, nicht `data-modus`: Dieses Attribut gehört den Knöpfen und steuert den Hilfe-Modus.

## Hilfe-Modus
Jeder neue Knopf braucht einen Eintrag in `HELP` (`src/hilfe.js`). `tests/test_hilfe.py` öffnet alle Bereiche und Fenster und prüft, dass keiner fehlt.
