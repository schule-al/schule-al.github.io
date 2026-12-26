# AL-Zeitung – Arbeitsregeln für Claude

- **Keine Emojis**, Schweizer Rechtschreibung (ss), Deutsch, kindgerecht für die 4. bis 6. Klasse. `tests/smoke.py` prüft das.
- Aufbau und Aussehen wie ALComic (Farben, Schritte, Hilfe-Knopf).
- Quellcode in `src/`, `python3 build.py` baut `dist/AL-Zeitung.html`. Nie `dist/` von Hand ändern. Dateien in `src/js` werden in Nummern-Reihenfolge zusammengesetzt.
- `20-texte.js`: Textsorten, Vorstrukturen, Beispieltexte. `30-modell.js`: Daten, Speichern, Prüfung fremder Daten (`sauber…`), Rückgängig. `50-satz.js`: Satz und automatische Anordnung. `80-netz.js`: Redaktion.
- Alles, was aus Dateien oder von anderen Geräten kommt, geht durch die `sauber…`-Funktionen und wird mit `esc` ausgegeben.
- Rückgängig darf Texte von anderen Geräten nie zurückdrehen (`fremd`).
- Jeder Knopf mit nicht offensichtlicher Wirkung hat einen Hilfe-Text (`data-h="Titel|Text"`).
- Jede ausgelieferte Version: nächste Nummer, Eintrag in `CHANGELOG.md`, build, alle Tests, danach auf GitHub hochladen.
- `RZ` in `42-raetsel-neu.js`: neue Beitragsarten bringen dort alles Besondere mit (Vorgabe, Prüfung, Zeichnung, Lösung). `src/vendor/alcomic-app.html` bei neuen ALComic-Versionen ersetzen.
- Layout-Änderungen an Beiträgen nur mit `a.upd++`, nie mit der Uhrzeit, sonst überholen sie frisch Getipptes auf anderen Geräten.
- `66-fuehrung.js`: Fortschritt, Knopf «Weiter», Meine Aufgaben, Abschnitte, Länge. `74-gestalten-neu.js`: Leiste am Feld, Vorschau der Vorlagen, Doppelseite, Sprung aus der Kontrolle. Jede neue Meldung in `kontrolle()` braucht einen Lösungsweg und ein Ziel.
- Bedienelemente mindestens 40 × 40 Pixel, nichts darf bei 1280 × 720 abgeschnitten sein. `tests/bedienung.py` prüft das.
- Vorlesen und Diktieren nur mit Funktionen, die auf dem Gerät laufen. Keine Stimmen von Kindern ins Internet.
