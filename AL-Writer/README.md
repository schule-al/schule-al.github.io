# AL-Writer

![Schreiben im AL-Writer](docs/bilder/schreiben.jpg)

Eine schlichte Schreib-App im Schreibmaschinen-Stil für die 4. bis 6. Klasse. Die Kinder schreiben, wählen eine Textform mit Checkliste und schalten Hilfen dazu: Rechtschreibhilfe, Synonymfinder, Adjektivfinder, Rechtschreibregeln. Wenn ein Kind mit seinem Text zufrieden ist, prüft die App still 74 Schreibkompetenzen. Die Lehrperson sieht den Stand der Klasse in einer eigenen App und setzt pro Kind 1 bis 2 Ziele.
Entwickelt mit Claude am Schulhaus Altstetterstrasse, Zürich. Aktuelle Version: **Alpha 0.2** (Änderungen: [CHANGELOG.md](CHANGELOG.md))

## Benutzen
1. **Kinder:** [`dist/AL-Writer.html`](dist/AL-Writer.html) öffnen oder herunterladen und per Doppelklick in **Chrome oder Edge** öffnen. Keine Installation, kein Konto, läuft auch ohne Internet.
2. Beim ersten Start den Vornamen eingeben und eine Datei festlegen (z. B. in OneDrive). Die Datei «AL-Writer Name.alw» wird immer wieder überschrieben.
3. **Lehrperson:** [`dist/AL-Writer-Lehrperson.html`](dist/AL-Writer-Lehrperson.html) öffnen. Oben steht ein Code. Am Ende der Lektion tippen die Kinder auf «Mit Lehrperson verbinden» und geben ihn ein. Dafür braucht es Internet.

| Schreiben mit Ziel-Kärtchen | Tipp beim Darüberfahren |
|---|---|
| ![Schreiben](docs/bilder/schreiben.jpg) | ![Tipp](docs/bilder/tipp.jpg) |
| **Hilfen im Menü** | **Verlauf als Zeitleiste** |
| ![Hilfen](docs/bilder/hilfen.jpg) | ![Verlauf](docs/bilder/verlauf.jpg) |
| **Sammlung auf der Startseite** | **Album mit allen Bereichen** |
| ![Sammlung](docs/bilder/sammlung.jpg) | ![Album](docs/bilder/album.jpg) |
| **Lehrer-App: Klasse** | **Lehrer-App: ein Kind** |
| ![Klasse](docs/bilder/lehrer-klasse.jpg) | ![Kind](docs/bilder/lehrer-kind.jpg) |
| **Zürcher Textanalyseraster** | **Hilfen freigeben oder sperren** |
| ![Raster](docs/bilder/lehrer-raster.jpg) | ![Hilfen sperren](docs/bilder/lehrer-hilfen.jpg) |

## Was die App kann
- **Schreiben:** Titel, mehrere Seiten, drei Schriften, Schriftgrösse, hoher Kontrast. Speichert laufend im Browser.
- **Verlauf:** Mehr > «Verlauf (Zeitleiste)» zeigt den Text von der Erstellung bis jetzt. Neues grün, Gelöschtes rot durchgestrichen. Abspielen, scrollen, Pfeiltasten.
- **Textformen mit Checkliste:** Erzählung, Märchen, Fabel, Bericht, Beschreibung, Brief, Anleitung, Zusammenfassung, Meinung, Elfchen, Akrostichon.
- **Hilfen:** Rechtschreibhilfe, Synonymfinder, Adjektivfinder, 21 Rechtschreibregeln. Tipps zuerst als Hilfe zur Selbsthilfe, die Lösung erst auf Wunsch.
- **Rechtschreibung und Grammatik offline:** Wörterbuch de_CH, Wortformen-Lexikon (rund 126 000 Formen), Regeln zu Begleiter und Nomen, Fall, Verb und Person, Adjektiv-Endungen, Regelwerk 2024.
- **Kompetenzen:** 74 Kompetenzen in vier Bereichen (A Rechtschreibung, B Sätze und Satzzeichen, C Stil und Wortschatz, D Textaufbau). Geschafft nach 2 guten Texten, bis 5 Sterne. Die Kinder sehen nur ihre Ziele.
- **Sammelkarten:** Jedes Ziel ist ein Abzeichen, das mit den Sternen von Bronze über Silber zu Gold aufsteigt. Die Kinder sammeln alle Karten in einem Album. Zwei Formate: «AL-Writer Sammelkarten» (Abzeichen) und «Sammelkarten illustriert» (zu jeder Kompetenz ein Sammelwesen, das sich mit den Sternen in drei Stufen entwickelt). Zum Ausdrucken und Ausschneiden: [AL-Writer Sammelkarten](docs/AL-Writer-Sammelkarten.pdf), [Sammelkarten illustriert](docs/AL-Writer-Sammelkarten-illustriert.pdf) oder in der Lehrer-App (auch pro Kind mit Name und Sternen).
- **Schreibkarten:** 45 Schreibideen («45 Schreibideen», IQES online) auf einem Kartenbrett: ziehen, ordnen, gross ansehen, eine Karte nehmen. Sie liegt dann neben dem Blatt, bei Bedarf mit Würfel, und rechts steht eine Checkliste mit den Bedingungen der Karte. Die Karten sind verschlüsselt in der App und erst nutzbar, wenn die Lehrperson sie mit ihrem Passwort freischaltet (einmal auf dem Gerät des Kindes oder in der Lehrer-App unter «Hilfen freigeben»). Ohne Freischaltung sind sie ausgegraut.
- **Fehler oder Idee melden:** Knopf in «Meine Texte» und unter «Mehr». Die Meldung kommt verschlüsselt in der Lehrer-App an (Reiter «Meldungen»). «Für Claude kopieren» fasst die offenen Meldungen als Text zusammen.
- **Kinder exportieren und importieren:** pro Kind eine mit Passwort verschlüsselte Datei mit allem, auch für mehrere Kinder auf einmal. Für die Weitergabe an eine andere Lehrperson oder für das Kind selbst (es öffnet die Datei mit «Text laden»).
- **Sicherung:** Die Lehrer-App sichert die ganze Klasse in eine verschlüsselte Datei, die jedes Mal überschrieben wird. Nach dem Passwort sichert sie bis zum Schliessen automatisch. Beide Apps warnen beim Schliessen, wenn noch nicht gesichert ist.
- **Texte eingeben:** Die Lehrperson tippt Texte für ein Kind ab (z. B. handgeschriebene). Sie kommen beim nächsten Verbinden zum Kind und zählen für die Kompetenzen.
- **Lehrer-App:** Reiter Kinder (mit eigener Seite pro Kind: Überblick, Texte, Kompetenzen, Einstellungen), Texte, Übersicht, Kompetenzen, Meldungen, Einstellungen. Klasse, Übersicht als Tabelle, Kompetenzen mit Prüfregeln, Daten. Ordnung nach Bereichen oder nach dem Zürcher Textanalyseraster. Texte in Zahlen (Wortzahl, Satzlänge, LIX, Flesch, Wiener Sachtextformel, Wortvielfalt). Hilfen für die Klasse oder einzelne Kinder freigeben oder sperren.

## Datenschutz
- Beim Verbinden gehen Name, Ziele, Kompetenzstand und die Texte (mit Fassungen und Zeitleiste) an die Lehrer-App. Texte, die das Kind als «Privat» markiert, bleiben nur beim Kind; die Lehrperson sieht nur ihre Anzahl.
- Die Lehrer-App speichert alles nur in ihrem Browser (IndexedDB) und in der verschlüsselten Klassensicherung. Mit «Daten zurückgeben» bekommt ein Kind alles auf ein neues Gerät zurück.
- Die Verbindung ist Ende-zu-Ende verschlüsselt (ECDH P-256, AES-256-GCM). Der Verbindungsdienst (PeerJS) sieht keine Namen.
- Meldungen (Fehler und Ideen) enthalten den Zustand der App, aber den Text des Kindes nur, wenn es das Häkchen setzt.
- Die Kinder-Datei «AL-Writer Name.alw» ist nicht verschlüsselt. Sie sollte im persönlichen Speicher des Kindes liegen.

## Für Entwicklerinnen und Entwickler
- Quellcode in `src/` (App), `src/lehrer/` (Lehrer-App), `app/lektor/` (Rechtschreibung und Grammatik).
- Bauen: `npm i @fontsource/special-elite @fontsource/courier-prime @fontsource/atkinson-hyperlegible peerjs@1.5.4`, dann `python3 build.py`. Ergebnis in `dist/`.
- Tests: `python3 tests/test14.py` usw. (Playwright mit Chrome). `tests/messung/messen.py` misst die Fehlererkennung.
- Lexikon und Thesaurus neu bauen: `werkzeuge/`.
- Schreibkarten: Auf GitHub liegt nur `app/schreibkarten/karten-geschuetzt.js` (AES-256-GCM, Schlüssel aus dem Passwort mit PBKDF2). Die lesbaren Karten und das Passwort bleiben lokal (`.gitignore`). `werkzeuge/schreibkarten_bauen.py` schneidet die Karten aus dem PDF, `werkzeuge/schreibkarten_verschluesseln.mjs` verschlüsselt sie. `python3 build.py --ohne-karten` baut die App ohne Karten.

## Lizenzen
Der eigene Code steht unter **CC BY-NC 4.0** wie die ganze Seite. Wörterbücher und Daten von anderen behalten ihre Lizenz, siehe [LIZENZEN.md](LIZENZEN.md).
