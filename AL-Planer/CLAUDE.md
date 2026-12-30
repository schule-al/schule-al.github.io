# AL-Planer – Arbeitsregeln für Claude

- Quelle ist `src/planer.html`, `python3 build.py` baut daraus `dist/AL-Planer.html` (Lehrperson und Beamer `#beamer`, liest den Stand aus dem Browserspeicher) und `dist/AL-Planer-Kinder.html`. Teile zwischen `KIND`- und `LEHR`-Marken kommen nur in die jeweilige App. Nie `dist/` von Hand ändern.
- `kinder/index.html` leitet zur Kinder-App weiter (kurze Adresse).
- Reihenfolge: bauen, testen, erst danach `python3 ../werkzeuge/schloss/sperren.py`. Die Tests brauchen die offene Fassung.
- Keine Emojis, Schweizer Rechtschreibung. Kinder werden mit «du» angesprochen, Lehrpersonen mit «Sie».
- **Kein Schlüssel und kein Passwort im Code.** Tagesdateien (`.alplaner`) werden mit dem Passwort der Lehrperson verschlüsselt. Das Dateiformat (`ALPLANER3`) muss lesbar bleiben.
- Verbindung: öffentliche MQTT-Server, alles mit dem Raumcode verschlüsselt. Der Zugang «public» bei Shiftr ist der öffentliche Gastzugang, kein Geheimnis. Nachrichten können verloren gehen, darum wird alles wiederholt, bis es bestätigt ist.
- Der Computer der Lehrperson entscheidet (Plätze, Pläne, Zeit). Ändert sich das Nachrichtenformat, brauchen alle die gleiche Version.
- Versionsnummer an zwei Stellen: `CHANGELOG.md` und Startbildschirm der Kinder-App in `src/planer.html`.
- Vor jeder neuen Version testen: in `tests/` zuerst `node broker.js 9001 0.05` starten (Test-Server, verliert 5 % der Nachrichten; braucht das Paket `ws`), dann `python3 ablauf.py 25`, `funktionen.py`, `bedienung.py` und `import.py`. Alle Namen in den Tests sind erfunden.
- Import, Weitergabe und Verbindung mit dem eigenen Gerät (spätere iOS-App): Format und Nachrichten stehen in `docs/schnittstelle.md`. Ändert sich etwas, die Beschreibung und `tests/geraet.mjs` anpassen und ältere Pläne weiterhin lesen.
- Farben nur über die Variablen in `:root`, damit die dunkle Ansicht stimmt. Knöpfe in der Kinder-App mindestens 44 Pixel hoch.
