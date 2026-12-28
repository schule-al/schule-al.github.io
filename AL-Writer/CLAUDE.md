# AL-Writer – Arbeitsregeln für Claude

- **Name:** AL-Writer. Zwei Apps: `AL-Writer.html` (Kinder) und `AL-Writer-Lehrperson.html` (Lehrperson).
- **Keine Emojis**, Schweizer Rechtschreibung (ss statt ß), Deutsch, kindgerecht für die 4. bis 6. Klasse.
- **Quellcode in `src/` und `app/lektor/`**, `python3 build.py` baut `dist/`. Nie `dist/` von Hand ändern.
- **Datenschutz:** Über die Verbindung gehen nur Name, Ziele, Kompetenzstand, freigegebene Hilfen und Kennzahlen pro Text, immer Ende-zu-Ende verschlüsselt (`src/kern/sicher.js`). Seit Alpha 0.5 (Entscheid Nic) gehen auch die Texte mit Fassungen und Zeitleiste an die Lehrer-App, ausser Texte mit «Privat». Private Texte nie übertragen, nie für Kompetenzen werten; die Lehrperson sieht nur ihre Anzahl.
- Die Kinder sehen die Kompetenzen nicht, nur ihre 1 bis 2 Ziel-Kärtchen. Alle Hilfen sind sichtbar; die Lehrperson kann sie in der Lehrer-App sperren.
- Die Vorgaben (Kriterien, Kompetenzen) sind fest im Programm und werden nur zusammen mit Nic geändert.
- **Schreibkarten (© IQES online):** Nie lesbar auf GitHub. Lesbare Karten, Bilder und das Passwort nur in `app/schreibkarten/` lokal (in `.gitignore`). Das Passwort steht nie im Code, in Tests, im CHANGELOG oder in Commit-Nachrichten. Vor jedem Hochladen prüfen.
- Jede ausgelieferte Version: nächste Nummer (Alpha 0.x), Eintrag in `CHANGELOG.md` (Neu / Geändert / Behoben), `python3 build.py`, Tests `tests/test9.py` bis `tests/test22.py`, danach auf GitHub hochladen.

## Sammelwesen (Sammelkarten illustriert)
- `src/kompetenzen/wesen-daten.js` (Name je Stufe, Rolle, Nummer) und `wesen-bilder.js` (3 PNG je Kompetenz, base64, zugeschnitten, 96 Farben). Erstellt mit PixelLab (Stufe 1 Text-zu-Bild, Stufe 2 und 3 per img2img, Stärke 20).
- Beschreibungen und Namen: `werkzeuge/sammelwesen/wesen.py`; `js_bauen.py` schreibt die beiden JS-Dateien aus den Einzelbildern (Bilder lokal, nicht im Repo).
- Kartenformat: `K.kartenStil()` ('illustriert' Standard, 'abzeichen'), localStorage `alwriter-kartenstil`. Beide Formate bleiben erhalten.
- Keine Anlehnung an bekannte Figuren: keine Flammenschwänze bei Drachen/Echsen (zu nah an Pokémon).

**Schloss:** `dist/AL-Writer-Lehrperson.html` ist mit dem Passwort für Lehrpersonen gesperrt. Nach jedem Bauen und Testen, direkt vor dem Commit: `python3 werkzeuge/schloss/sperren.py` im Hauptordner (braucht das Passwort nicht). Nie die offene Fassung hochladen.
