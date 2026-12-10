# DrAwL – Arbeitsregeln für Claude

- **Name:** DrAwL (D gross, r klein, A gross, w klein, L gross). Früher kurz «DrAL» geplant, Nic hat am 10.12.2026 auf DrAwL umbenannt.
- **Keine Emojis** – weder in der App noch in Doku, Changelog, Commits oder Antworten –, ausser Nic erlaubt es ausdrücklich. Icons sind eigene Linien-Icons (`IC` / `icon()` in der App). `tests/smoke.py` prüft das.
- Schweizer Rechtschreibung (ss statt ß), Sprache Deutsch, kindgerecht für die 4. bis 6. Klasse.
- Eine einzige Datei: `dist/DrAwL.html`. Läuft per Doppelklick ohne Internet (nur die Schriften kommen von Google Fonts).
- **Grundidee:** Am Anfang ist DrAwL ganz einfach. Neue Werkzeuge kommen als **Funktion** dazu (`FEATS` in der App). Jede Funktion braucht:
  - Eintrag in `FEATS` mit Name, Kurztext, 2 Tutorial-Schritten, Bild in `ILL` und einer Aufgabe (`task.ok` prüft ein Ereignis aus `emit()`).
  - Alle Knöpfe der Funktion mit `data-feat="<id>"`, damit sie nur bei eingeschalteter Funktion erscheinen.
  - Hilfe-Texte (`data-h="Titel|Text"`) an jedem neuen Knopf.
- Jede ausgelieferte Version: nächste Nummer (Alpha 0.x), kurzer Eintrag in `CHANGELOG.md` (Neu / Geändert / Behoben), dann `python3 tests/smoke.py`, `python3 tests/tutorials.py` und `python3 tests/neu.py`, danach auf GitHub hochladen.
- Ideen und Reihenfolge der nächsten Funktionen: `docs/plan.md`.
