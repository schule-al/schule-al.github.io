# DrAwL – Arbeitsregeln für Claude

- **Name:** DrAwL (D gross, r klein, A gross, w klein, L gross). Früher kurz «DrAL» geplant, Nic hat am 10.12.2026 auf DrAwL umbenannt.
- **Keine Emojis** – weder in der App noch in Doku, Changelog, Commits oder Antworten –, ausser Nic erlaubt es ausdrücklich. Icons sind eigene Linien-Icons (`IC` / `icon()` in der App). `tests/smoke.py` prüft das.
- Schweizer Rechtschreibung (ss statt ß), Sprache Deutsch, kindgerecht für die 4. bis 6. Klasse.
- Eine einzige Datei: `dist/DrAwL.html`. Läuft per Doppelklick ohne Internet (nur die Schriften kommen von Google Fonts).
- **Grundidee:** Am Anfang ist DrAwL ganz einfach. Neue Werkzeuge kommen als **Funktion** dazu (`FEATS` in der App). Jede Funktion braucht:
  - Eintrag in `FEATS` mit Name, Kurztext, 2 Tutorial-Schritten und Bild in `ILL`.
  - Eine Aufgabe in `QUESTS` (3–5 Minuten, 3–4 Schritte). Jeder Schritt zählt Ereignisse aus `emit()` (`hit`, Anzahl `n`, Merkzettel `m`). Neue Ereignisse mit den nötigen Angaben in `emit()` melden.
  - **Reihenfolge in `FEATS` nie ändern, nur hinten anhängen:** Die Codes speichern die Funktionen als Bits (Stelle = Position in `FEATS`, höchstens 16). Ab der 17. Funktion muss das Code-Format erweitert werden.
  - Alle Knöpfe der Funktion mit `data-feat="<id>"`, damit sie nur bei eingeschalteter Funktion erscheinen.
  - Hilfe-Texte (`data-h="Titel|Text"`) an jedem neuen Knopf.
- Jede ausgelieferte Version: nächste Nummer (Alpha 0.x), kurzer Eintrag in `CHANGELOG.md` (Neu / Geändert / Behoben), dann `python3 tests/smoke.py` und `python3 tests/aufgaben.py`, danach auf GitHub hochladen.
- Ideen und Reihenfolge der nächsten Funktionen: `docs/plan.md`.
- Funktionen sind am Anfang gesperrt (Codes oder Lehrperson-Bereich). Der PIN steht nicht in der Doku; Nic kennt ihn.
