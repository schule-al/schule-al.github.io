# AL-Mindmap – Arbeitsregeln für Claude

- **Name:** AL-Mindmap. Eine einzige Datei: `dist/AL-Mindmap.html`. Nie `dist/` von Hand ändern, immer `src/` ändern und `python3 build.py` (vorher einmal `npm install`).
- Keine Emojis, Schweizer Rechtschreibung (ss), in der App Anrede «du». Aussehen und Hilfe-Modus wie DrAwL. Jeder Knopf in Kopfzeile und Werkzeugleiste braucht `data-h="Titel|Text"`.
- **Schrift:** Was Kinder schreiben, nutzt die Schrift `Basis`. Öffentlich ist das Playwrite Deutschland Grundschrift. Die Deutschschweizer Basisschrift nie einbauen oder hochladen, sie wird in der App geladen.
- **Zusammenarbeit:** Alle Geräte sind gleichberechtigt, pro Element gewinnt die neueste Fassung (`v`). Verschlüsselt über öffentliche MQTT-Server, Schlüssel aus dem Raumcode. Alles aus Netz und Dateien geht durch `pruefe()`: Neue Felder dort eintragen, sonst gehen sie verloren.
- Ändert sich das Raumformat, `almindmap2/` und das Salz hochzählen und im Changelog sagen, dass alle dieselbe Version brauchen.
- Jede Version: Nummer in `src/1-kern.js`, Eintrag in `CHANGELOG.md`, bauen, Tests: `python3 tests/bedienung.py`, dann mit `node tests/broker.js 9001 0.03` im Hintergrund `tests/zusammen.py 5` `tests/neues.py` und `tests/ux.py`.
- Neue Vorlage: in `src/3-vorlagen.js` anhängen (Reihenfolge nicht ändern) und in `ZWECK` einteilen.
