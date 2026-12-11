# AnimAL – Arbeitsregeln für Claude

- **Name:** AnimAL (A gross, nim klein, AL gross).
- **Keine Emojis** – weder in der App noch in Doku, Changelog, Commits oder Antworten –, ausser Nic erlaubt es ausdrücklich. Icons sind eigene Linien-Icons (`IC` / `icon()` in `src/js/10-util.js`). `tests/smoke.py` prüft das.
- Schweizer Rechtschreibung (ss statt ß), Sprache Deutsch, kindgerecht für die 4. bis 6. Klasse.
- Gleiches Aussehen wie DrAwL (Farben, Kopfzeile, Hilfe-Modus).
- **Quellcode in `src/`**, ausgeliefert wird eine einzige Datei: `python3 build.py` baut `dist/AnimAL.html`. Nie `dist/` von Hand ändern.
  - `src/app.html`: Aufbau und CSS. `src/js/*.js` werden in Nummern-Reihenfolge zusammengesetzt.
  - `src/vendor/`: mp4-muxer und webm-muxer (MIT) für den Film-Export, eingebettet, damit die App ohne Internet läuft.
- **Schwerpunkt ist die Animation** mit Gelenkfiguren (Stil South Park). Kein Comic-Modus (dafür gibt es ALComic), kein Stop-Motion. Ton ist für Voice-Over; der automatische Mund ist sehr wichtig.
- **Kamera:** `P.cam` mit Kanälen x, y, z (Zoom 1 bis 4), gleiche Spuren wie Figuren. `camMat(t)` wird beim Zeichnen, Antippen und Export angewendet. Im Kamera-Modus (`S.cam`) zeigt die Bühne alles mit gelbem Rahmen.
- **Mikrofon:** immer das Standardmikrofon des Systems (kein Auswahlmenü).
- **Export:** MP4 und WebM. Weg 1 WebCodecs (Bild für Bild), Weg 2 MediaRecorder in Echtzeit.
- **Lernpfad:** `STAGES` in `src/js/80-learn.js`. Jede Stufe: Tutorial-Texte, `feats` (schaltet Knöpfe mit `data-feat` frei), Aufgabe mit 3–4 Schritten, die über `emit()` zählen. Neue Ereignisse in der App mit `emit('name',{…})` melden.
- Jeder Knopf braucht einen Hilfe-Text (`data-h="Titel|Text"`).
- Jede ausgelieferte Version: nächste Nummer (Alpha 0.x), Eintrag in `CHANGELOG.md` (Neu / Geändert / Behoben), dann `python3 build.py`, `python3 tests/smoke.py` und `python3 tests/lernpfad.py`, danach auf GitHub hochladen.
- Der PIN für Lehrpersonen ist derselbe wie in DrAwL und steht nicht in der Doku.
- Ideen und Reihenfolge: `docs/plan.md`.
