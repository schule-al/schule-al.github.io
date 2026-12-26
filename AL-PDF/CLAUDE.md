# AL-PDF: Arbeitsregeln für Claude

- **Keine Emojis** und keine Symbol-Schriftzeichen als Ersatz, weder in der App noch in Doku, Changelog, Commits oder Antworten, ausser Nic erlaubt es ausdrücklich. Icons sind Lucide-Linien über `ic('name')` oder `{i:'name'}`.
- Schweizer Rechtschreibung (ss statt ß), Sprache Deutsch.
- **Basisschrift:** Alles, was ein Kind schreibt oder so aussehen soll, nutzt die Schrift `Basis` (Deutschschweizer Basisschrift). Oberfläche: `UI` (Fredoka). Lesetexte: `Andika`.
- **Die Basisschrift nie auf GitHub hochladen**, weder als Datei (`schrift/`) noch eingebaut (`privat/`). Beides steht in `.gitignore`. Erst mit schriftlicher Zustimmung ändern.
- Immer in `src/` ändern und neu bauen, nie `dist/` von Hand.
- Jede ausgelieferte Version: nächste Nummer (Alpha 0.x), Eintrag in `CHANGELOG.md` (Neu / Geändert / Behoben), bauen, Tests laufen lassen. Vor jedem Hochladen Nic fragen.
- Alte gespeicherte Arbeiten müssen weiter öffnen (IndexedDB `al-pdf`). Ändert sich das Format, Nic vorher darauf hinweisen.
