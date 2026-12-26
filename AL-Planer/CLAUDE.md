# AL-Planer – Arbeitsregeln für Claude

- Eine einzige Datei: `dist/AL-Planer.html` für Lehrperson, Kinder und Beamer (`#beamer`, liest den Stand aus dem Browserspeicher).
- Keine Emojis, Schweizer Rechtschreibung. Kinder werden mit «du» angesprochen, Lehrpersonen mit «Sie».
- **Kein Schlüssel und kein Passwort im Code.** Tagesdateien (`.alplaner`) werden mit dem Passwort der Lehrperson verschlüsselt. Das Dateiformat (`ALPLANER3`) muss lesbar bleiben.
- Verbindung: öffentliche MQTT-Server, alles mit dem Raumcode verschlüsselt. Der Zugang «public» bei Shiftr ist der öffentliche Gastzugang, kein Geheimnis. Nachrichten können verloren gehen, darum wird alles wiederholt, bis es bestätigt ist.
- Der Computer der Lehrperson entscheidet (Plätze, Pläne, Zeit). Ändert sich das Nachrichtenformat, brauchen alle die gleiche Version.
- Versionsnummer an zwei Stellen: `CHANGELOG.md` und Startbildschirm der App.
- Vor jeder neuen Version testen: in `tests/` zuerst `node broker.js 9001 0.05` starten (Test-Server, verliert 5 % der Nachrichten; braucht das Paket `ws`), dann `python3 ablauf.py 25`, `python3 funktionen.py` und `python3 bedienung.py`. Alle Namen in den Tests sind erfunden.
- Farben nur über die Variablen in `:root`, damit die dunkle Ansicht stimmt. Knöpfe in der Kinderansicht mindestens 44 Pixel hoch.
