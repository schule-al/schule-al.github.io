# AL-Writer – Arbeitsregeln für Claude

- **Name:** AL-Writer. Zwei Apps: `AL-Writer.html` (Kinder) und `AL-Writer-Lehrperson.html` (Lehrperson).
- **Keine Emojis**, Schweizer Rechtschreibung (ss statt ß), Deutsch, kindgerecht für die 4. bis 6. Klasse.
- **Quellcode in `src/` und `app/lektor/`**, `python3 build.py` baut `dist/`. Nie `dist/` von Hand ändern.
- **Datenschutz:** Über die Verbindung gehen nur Name, Ziele, Kompetenzstand, freigegebene Hilfen und Kennzahlen pro Text, immer Ende-zu-Ende verschlüsselt (`src/kern/sicher.js`). Nie Texte, Titel oder Fehlerzahlen übertragen. Ausnahme: Bei «Fehler oder Idee melden» geht der Text mit, wenn das Kind das Häkchen dazu setzt.
- Die Kinder sehen die Kompetenzen nicht, nur ihre 1 bis 2 Ziel-Kärtchen. Alle Hilfen sind sichtbar; die Lehrperson kann sie in der Lehrer-App sperren.
- Die Vorgaben (Kriterien, Kompetenzen) sind fest im Programm und werden nur zusammen mit Nic geändert.
- **Schreibkarten (© IQES online):** Nie lesbar auf GitHub. Lesbare Karten, Bilder und das Passwort nur in `app/schreibkarten/` lokal (in `.gitignore`). Das Passwort steht nie im Code, in Tests, im CHANGELOG oder in Commit-Nachrichten. Vor jedem Hochladen prüfen.
- Jede ausgelieferte Version: nächste Nummer (Alpha 0.x), Eintrag in `CHANGELOG.md` (Neu / Geändert / Behoben), `python3 build.py`, Tests `tests/test9.py` bis `tests/test18.py`, danach auf GitHub hochladen.
