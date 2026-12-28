# AL-Tafel – Arbeitsregeln für Claude

- Zwei Dateien, auf der Übersicht als **eine** App geführt: `dist/AL-Tafel.html` (Lehrperson, Beamer mit `#beamer`) und `dist/AL-Abstimmen.html` (Kinder). `python3 build.py` baut beide aus `src/`. Beide müssen im gleichen Ordner bleiben, der QR-Code verweist darauf.
- Keine Emojis, Schweizer Rechtschreibung. Kinder werden mit «du» angesprochen, Lehrpersonen mit «Sie».
- Verbindung wie beim AL-Planer: öffentliche MQTT-Server, alles mit dem Raumcode verschlüsselt (`src/netz.js`). Namen gehen nie über das Netz, nur Nummern. Gespeichert wird, wer abgestimmt hat, nicht was. Ändert sich das Nachrichtenformat, brauchen beide Dateien die gleiche Version.
- Mappen (`.altafel`) müssen lesbar bleiben; neue Einstellungen brauchen einen Standardwert (`DEF.x.s`).
- Der Import liest das Format `sitzplan` v3 des Sitzplan-Generators. Ändert sich jenes, hier `sitzOpen` und `sitzClasses` anpassen.
- Symbole: in `src/icons.json` eintragen und als SVG in `src/icons/` legen.
- Test: in `tests/` zuerst `node ../../AL-Planer/tests/broker.js 9001 0.05` starten, dann `python3 abstimmen.py`. Alle Namen sind erfunden.

**Schloss:** `dist/AL-Tafel.html` ist mit dem Passwort für Lehrpersonen gesperrt. Nach jedem Bauen und Testen, direkt vor dem Commit: `python3 werkzeuge/schloss/sperren.py` im Hauptordner (braucht das Passwort nicht). Nie die offene Fassung hochladen.
