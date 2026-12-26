# AL-Mindmap

![Titelbild](docs/bilder/titelbild.jpg)

Mindmaps, Diagramme, Whiteboards und Infografiken für den Unterricht, allein oder gemeinsam im selben Raum.
Entwickelt mit Claude am Schulhaus Altstetterstrasse, Zürich. Änderungen: [CHANGELOG.md](CHANGELOG.md)

- App: https://schule-al.github.io/AL-Mindmap/dist/AL-Mindmap.html
- Infoseite: https://schule-al.github.io/AL-Mindmap/

## Daten
Projekte liegen im Browser der beteiligten Geräte. In einem gemeinsamen Raum gehen Vorname und Inhalt Ende-zu-Ende verschlüsselt über öffentliche Vermittlungsserver (MQTT). Der Schlüssel entsteht aus dem Raumcode.

## Entwickeln
```
npm install
python3 build.py
python3 tests/bedienung.py
node tests/broker.js 9001 0.03 &   # Testserver mit 3 Prozent Verlust
python3 tests/zusammen.py 5
python3 tests/neues.py
```
Arbeitsregeln: [CLAUDE.md](CLAUDE.md) · Verwendete Teile: [LIZENZEN.md](LIZENZEN.md)

**Frei nutzbar für Schulen:** [CC BY-NC 4.0](../LICENSE).
