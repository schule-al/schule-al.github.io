# Übersichtsseite und Apps – Regeln für Claude

## Stand jeder App
- Jede App hat einen Stand: `alpha` (in Entwicklung, noch nicht mit Kindern getestet), `beta` (im Test mit Kindern und Lehrpersonen), `veroeffentlicht` (geprüft, bereit auch für andere Schulen).
- Er steht nur in `status.js`. Neue Apps beginnen mit `alpha`. Beta und Veröffentlicht setzt nur Nic, nie selbst hochstufen.
- Übersichtsseite: `<span class="al-status" data-app="NAME">`. Infoseite: `<div class="al-status-box" data-app="NAME">` direkt unter dem Einleitungssatz und `<script src="https://schule-al.github.io/status.js" defer></script>` im `<head>`.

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
