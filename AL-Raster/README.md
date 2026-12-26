# AL-Raster

Lehrpersonen schreiben damit Kompetenzraster und Lernziele, drucken sie und geben den Kindern Rückmeldung (Rot, Gelb, Grün; Basis- und erweiterte Kompetenzen).
Entwickelt mit Claude am Schulhaus Altstetterstrasse, Zürich. Änderungen: [CHANGELOG.md](CHANGELOG.md)

- `dist/AL-Raster.html`: die fertige App, eine einzige Datei
- `src/kern.js`: Daten, Vorlagen, Formulierungshilfe · `src/dateien.js`: Word, PDF, Sicherung · `src/ui.js`: Oberfläche · `src/index.html`: Gerüst und Gestaltung
- `src/lib/pdflesen.js`: PDF.js 4.10.38, gebündelt aus `pdflesen-quelle.mjs` mit `npx esbuild pdflesen-quelle.mjs --bundle --minify --format=iife --outfile=pdflesen.js --define:import.meta.url='"x"'`
- Bauen: `python3 build.py` · Testen: `python3 tests/test.py`

**Datenschutz:** Kinder haben nur Nummern. Alles bleibt im Browser, die App baut keine Verbindung nach aussen auf (Sicherheitsregel in `build.py`). Rückmeldungen liegen unverschlüsselt im Browser.

Lizenz der App: [CC BY-NC 4.0](../LICENSE). Fremde Teile: [LIZENZEN.md](LIZENZEN.md)
