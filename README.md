# Apps aus dem Schulhaus Altstetterstrasse

Übersichtsseite für alle Lern-Apps, die am Schulhaus Altstetterstrasse (Zürich) mit Claude entwickelt wurden. Sie ist die Startseite unter **https://schule-al.github.io/**.

| Fach | App | Adresse |
|---|---|---|
| Deutsch | AL-Writer | https://schule-al.github.io/AL-Writer/ |
| Deutsch | AL-Podcast-Studio | https://schule-al.github.io/AL-Podcast-Studio/ |
| Deutsch | ALComic | https://schule-al.github.io/ALComic/ |
| Deutsch | AL-Zeitung | https://schule-al.github.io/AL-Zeitung/ |
| Medien und Informatik | AL-Mindmap | https://schule-al.github.io/AL-Mindmap/ |
| Medien und Informatik | AL3Dprint | https://schule-al.github.io/AL3Dprint/ |
| Für Lehrpersonen | KPAL | https://schule-al.github.io/KPAL/ |
| Medien und Informatik | AL-PDF | https://schule-al.github.io/AL-PDF/ |
| Musik | AL-DAW | https://schule-al.github.io/AL-DAW/ |
| Bildnerisches Gestalten | DrAwL | https://schule-al.github.io/DrAwL/ |
| Bildnerisches Gestalten | AnimAL | https://schule-al.github.io/AnimAL/ |
| Für Lehrpersonen | AL-Raster | https://schule-al.github.io/AL-Raster/ |
| Für Lehrpersonen | Sitzplan-Generator | https://schule-al.github.io/Sitzplan-Generator/ |
| Für Lehrpersonen | AL-Planer | https://schule-al.github.io/AL-Planer/ |
| Für Lehrpersonen | AL-Tafel (mit AL-Abstimmen für die Kinder) | https://schule-al.github.io/AL-Tafel/ |

- `index.html`: die Seite. Die Versionsnummern liest sie selbst aus dem Changelog jeder App, sie muss bei neuen Versionen nicht angepasst werden. Auch «Neu und aktualisiert» kommt aus dem Changelog (Datum in der Zeile `## Alpha 0.x – TT.MM.JJJJ`). Suche und Klassenfilter lesen die Karten, der Filter die Angabe in `class="who"`.
- `status.js`: der Stand jeder App (Alpha, Beta, Veröffentlicht). **Nur hier ändern**, Übersichtsseite und Infoseiten lesen ihn von dort. Auch der Stempel auf den Bildern der Übersicht (Alpha, Beta) kommt von dort.
- `bilder/`: Bildschirmfotos der Apps.
- `DrAwL/`: das Zeichenprogramm DrAwL. Es liegt direkt in diesem Repository (nicht in einem eigenen).
- `AnimAL/`: das Animationsprogramm AnimAL. Es liegt ebenfalls direkt in diesem Repository.
- `AL-Writer/`: die Schreib-App AL-Writer mit Lehrer-App. Sie liegt ebenfalls direkt in diesem Repository.
- `AL-Zeitung/`: die Zeitungs-App AL-Zeitung. Sie liegt ebenfalls direkt in diesem Repository.
- `AL-Mindmap/`: die Mindmap- und Whiteboard-App AL-Mindmap. Sie liegt ebenfalls direkt in diesem Repository.
- `KPAL/`: die KITS-Pass-App KPAL für Lehrpersonen, nur die fertige App (`dist/KPAL.html`), Infoseite und Changelog. Der Quellcode liegt im privaten Repository `schule-al/KPAL`; neue Versionen werden von dort hierher kopiert.
- `AL-PDF/`: das PDF-Programm AL-PDF. Es liegt ebenfalls direkt in diesem Repository, ohne die Deutschschweizer Basisschrift.
- `AL-Raster/`: die App für Kompetenzraster und Lernziele (Lehrpersonen). Sie liegt ebenfalls direkt in diesem Repository.
- `Sitzplan-Generator/`: Sitzpläne für Lehrpersonen. Liegt direkt in diesem Repository; `python3 build.py` baut aus `src/` die fertige Datei.
- `AL-Planer/`: der Unterrichtsplaner AL-Planer für Lehrperson, Kinder und Beamer. Er liegt ebenfalls direkt in diesem Repository.
- `AL-Tafel/`: die Wandtafel AL-Tafel für Lehrpersonen und die Abstimm-App AL-Abstimmen für die Kinder. Beide zählen als eine App und liegen direkt in diesem Repository; `python3 build.py` baut beide aus `src/`.
- `werkzeuge/schloss/`: sperrt die Apps für Lehrpersonen. Sie öffnen sich mit einem Seriencode oder dem Passwort.
- `stand/`: eine kurze Notiz pro App mit Entscheiden und offenen Punkten.
- Neue App dazu: siehe [CLAUDE.md](CLAUDE.md).

## Was der Stand bedeutet

| Stand | Bedeutung |
|---|---|
| Alpha | In Entwicklung. Noch nicht mit Kindern getestet. |
| Beta | Im Test mit Kindern und Lehrpersonen. |
| Veröffentlicht | Geprüft und bereit, auch für andere Schulen. |

**Frei nutzbar für Schulen:** [CC BY-NC 4.0](LICENSE). Name und Logo des Schulhauses Altstetterstrasse sind ausgenommen.
