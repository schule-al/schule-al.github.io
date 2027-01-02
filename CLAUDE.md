# Übersichtsseite und Apps – Regeln für Claude

## Stand jeder App
- Jede App hat einen Stand: `alpha` (in Entwicklung, noch nicht mit Kindern getestet), `beta` (im Test mit Kindern und Lehrpersonen), `veroeffentlicht` (geprüft, bereit auch für andere Schulen).
- Er steht nur in `status.js`. Neue Apps beginnen mit `alpha`. Beta und Veröffentlicht setzt nur Nic, nie selbst hochstufen.
- Übersichtsseite: `<span class="al-status" data-app="NAME">`. Infoseite: `<div class="al-status-box" data-app="NAME">` direkt unter dem Einleitungssatz und `<script src="https://schule-al.github.io/status.js" defer></script>` im `<head>`.

## Stand-Notizen
- Zu jeder App gibt es `stand/NAME.md` mit Entscheiden und offenen Punkten, auch zu Apps mit eigenem Repository. **Zuerst lesen, sobald es um eine App geht.**
- Bei jeder neuen Version und nach wichtigen Entscheiden nachführen: Version, Datum, Entscheide, Offenes. Erledigtes löschen, höchstens etwa eine Bildschirmseite. Neue Apps bekommen eine eigene Notiz und einen Eintrag in `stand/README.md`.
- Das Repository ist öffentlich: keine Namen von Kindern oder Kollegen, keine Passwörter, Codes, PINs oder Sicherheitslücken.

## Texte
- Leser sind Lehrpersonen ohne technisches Vorwissen. Sie wollen in wenigen Sekunden wissen: Was machen die Kinder oder ich damit? Was kommt heraus? Was muss ich beachten?
- Auf der Übersicht: eine fette Zeile (`class="was"`, höchstens 8 Wörter), dann 2 bis 4 kurze Sätze. Keine Fachwörter wie Slicer, Export, Ebene, WebRTC, verschlüsselt mit AES.
- Schweizer Rechtschreibung (ss), keine Emojis, Anrede «Sie».

## Apps für Lehrpersonen
- Apps, mit denen vor allem Lehrpersonen arbeiten (vorbereiten, planen, Rückmeldung geben), gehören in die Gruppe «Für Lehrpersonen» (`<section id="lehrpersonen">`), auch wenn sie zu einem Fach passen. In der Tabelle in `README.md` steht als Fach «Für Lehrpersonen».
- Sie bekommen das blaue Kennzeichen: `<span class="who lp">Für Lehrpersonen</span>`.
- Apps, die auch Kinder selbstständig benutzen, bleiben beim Fach und haben das normale `<span class="who">`, zum Beispiel «Ab 3. Klasse und für Lehrpersonen».

## Neue App hochladen
1. Ordner `NAME/` mit `dist/NAME.html`, `index.html` (Infoseite, Vorlage: `DrAwL/index.html`), `CHANGELOG.md` (oberste Zeile `## Alpha 0.x – Datum`), `docs/bilder/`. Falls vorhanden auch `src/`, `tests/`, `build.py`.
2. App in `status.js` eintragen.
3. Bild 1600 × 900 als `bilder/name.jpg`.
4. In `index.html` eine Fläche (`<article class="tile">`) in die passende Gruppe kopieren und die App im Menü oben eintragen. In `README.md` die Tabelle ergänzen.
5. Vor dem Hochladen `git pull --rebase`, weil mehrere Chats an dieser Seite arbeiten.

## Nie hochladen
- Die Deutschschweizer Basisschrift, weder als Datei noch eingebettet in eine App: Dafür fehlt die Erlaubnis. Öffentliche Fassungen verwenden eine freie Schrift.
- Namen oder Daten von Kindern, Passwörter, PINs, Schlüssel.

## Ansicht Kind und Lehrperson
- Oben auf der Übersicht schaltet man zwischen Kind (Standard) und Lehrperson um. `class="nur-lp"` ist nur für Lehrpersonen sichtbar, `class="nur-k"` nur für Kinder. Das gilt für Texte, Knöpfe, Menü-Einträge und ganze Flächen.
- Eine App, die Kinder brauchen, hat beide Texte. Text für Kinder: eine fette Zeile, dann höchstens zwei kurze Sätze mit «du», nur was man damit machen kann. Knöpfe «Öffnen» und «Herunterladen», kein Link zur Infoseite.
- Eine App nur für Lehrpersonen: `class="tile nur-lp"` und im Menü `class="nur-lp"`.

## Schloss für Apps für Lehrpersonen
- Welche Apps gesperrt sind, steht in `werkzeuge/schloss/gesperrt.txt`. In `dist/` liegt nur die gesperrte Fassung. Entscheiden, welche App dazukommt, tut Nic.
- Neue Version einer gesperrten App: aus der Quelle bauen, testen, dann `python3 werkzeuge/schloss/sperren.py`. Das Passwort braucht es dafür nicht. **Nie die offene Fassung hochladen.**
- Das Passwort steht nirgends im Repository, auch nicht in Changelog, Tests oder Commit-Texten.
- Zugang geben das Passwort des Schulhauses und 10'000 Seriencodes, einer pro Schule oder Person. Alle stehen verschlüsselt in `schloss.json`. Änderungen brauchen kein neues Bauen: `sperren.py --passwort-neu` oder `sperren.py --code-weg CODE CODE …`. Bittet Nic darum, Seriencodes zu sperren (sein Programm liefert ihm den Text dazu), diesen Befehl ausführen, hochladen und bestätigen. Die Codes nicht in Commit-Texte schreiben. Bereits heruntergeladene Dateien behalten den alten Stand.
- Codes und Einladungsbriefe macht Nic mit seinem Programm «Seriencodes.html». **Es enthält alle gültigen Codes und die Liste der Empfänger und kommt nie auf GitHub, auch nicht als Vorlage.** Soll es geändert werden, Nic um seine aktuelle Datei bitten und die Datenbank darin (`<script id="db">`) erhalten.
