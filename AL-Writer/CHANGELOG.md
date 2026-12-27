# Änderungen

## Alpha 0.9 – 27.12.2026
**Neu**
- **Sammelkarten illustriert:** Zu jeder der 74 Kompetenzen gehört ein eigenes Sammelwesen (Pixelbilder, mit PixelLab erstellt), mit Name, Nummer (zum Beispiel 03/74) und Rolle, etwa Nomino, «Hüter der grossen Wörter». Das Wesen entwickelt sich mit den Sternen in drei Stufen: Bronze klein (Stufe 1), Silber grösser (Stufe 2), Gold gross (Stufe 3) mit Holo-Schimmer. Solange ein Ziel noch nicht geschafft ist, sieht man nur den Schatten des Wesens und «???».
- **Zwei Kartenformate zur Wahl:** «Sammelkarten illustriert» (neu, Standard) und «AL-Writer Sammelkarten» (die bisherigen Abzeichen). Im Album können die Kinder oben umschalten; in der Lehrer-App wählt man das Format im Dialog «Sammelkarten drucken». Die Wahl bleibt auf dem Gerät gespeichert.
- Druckbogen und Sammelpass gibt es in beiden Formaten; beim Drucken pro Kind zeigt die illustrierte Karte die Stufe, die das Kind schon erreicht hat.
- **Karten mit Entwicklungen:** Die illustrierten Karten lassen sich mit allen drei Stufen drucken, pro Kompetenz eine Zeile: Stufe 1, Stufe 2 (ab 3 Sternen), Stufe 3 (ab 5 Sternen). In der Lehrer-App ist «Mit Entwicklungen» im Druckdialog angekreuzt; beim Drucken für ein Kind kommen alle Stufen, die es schon erreicht hat.
- Neues PDF «Sammelkarten illustriert» (alle 74 Wesen in allen drei Stufen) auf der Seite des AL-Writers; das bisherige PDF bleibt.

## Alpha 0.8 – 14.12.2026
**Neu**
- **Texte für Kinder eingeben:** Die Lehrperson tippt einen Text ab (zum Beispiel einen handgeschriebenen), mit Titel und Textform. Er kommt beim nächsten Verbinden zum Kind, steht in «Meine Texte» mit «abgetippt von …» und zählt dort für die Kompetenzen wie ein eigener Text. Bis zur Übergabe lässt er sich bearbeiten oder löschen.
- **Reiter «Texte»** in der Lehrer-App: alle Texte aller Kinder, nach Kind filtern, nach Titel oder Inhalt suchen, lesen, Zeitleiste.

**Geändert**
- **Lehrer-App übersichtlicher:** Reiter «Kinder», «Texte», «Übersicht», «Kompetenzen», «Meldungen», «Einstellungen». Ein Kind öffnet sich als eigene Seite (nicht mehr als Fenster) mit «Überblick» (Ziele, Entwicklung, Texte in Zahlen), «Texte», «Kompetenzen» und «Einstellungen» (Hilfen, Sammelkarten drucken, Daten zurückgeben, Exportieren, Entfernen). Mit der Auswahl oben wechselt man direkt zum nächsten Kind.
- «Daten» heisst jetzt «Einstellungen» und enthält auch «Hilfen freigeben».

## Alpha 0.7 – 14.12.2026
**Neu**
- **Eine Sicherungsdatei für die ganze Klasse:** Knopf oben in der Lehrer-App («Nicht gesichert» / «Gesichert 14:05»). Beim ersten Sichern wählt die Lehrperson ein Passwort (mindestens 8 Zeichen) und den Ort der Datei. Die Datei enthält alles (Kinder, Stand, alle Texte, Meldungen), ist verschlüsselt und wird jedes Mal überschrieben.
- **Automatisch sichern:** Nach dem Passwort sichert die App bis zum Schliessen nach jeder Änderung von selbst in dieselbe Datei. Das Passwort wird nicht gespeichert; in der nächsten Sitzung wird es einmal abgefragt und mit der bestehenden Datei geprüft.
- Gibt es ungesicherte Änderungen, erinnert die Lehrer-App nach einer Minute mit einem Fenster und in «Klasse» mit einem Hinweis.
- **Warnung beim Schliessen:** Die Lehrer-App fragt nach, wenn noch nicht gesichert ist. Die Kinder-App fragt nach, wenn ein Text weder in der eigenen Datei noch bei der Lehrperson ist.

## Alpha 0.6 – 14.12.2026
**Neu**
- **Kinder exportieren** (Lehrer-App, «Daten» oder im Kind-Detail): ein oder mehrere Kinder auf einmal, pro Kind eine Datei mit allem (Texte mit Fassungen und Zeitleiste, Kompetenzen, Sterne, Ziele, Einstellungen, Meldungen). Immer mit Passwort verschlüsselt.
- **Weitergeben:** Beim Export lassen sich die Kinder gleich aus der Klasse entfernen. Die neue Lehrperson importiert die Dateien; das Kind nimmt beim ersten Verbinden die neue Lehrer-App an.
- **Kinder importieren:** mehrere Dateien auf einmal. Ein Passwort für alle; passt es bei einer Datei nicht, fragt die App nach. Ist ein Kind schon in der Klasse, wird zusammengeführt (das Neuere gewinnt).
- **Datei für das Kind:** Das Kind öffnet die Datei im AL-Writer mit «Text laden» und gibt das Passwort ein. Dann ist alles wieder da. Mit dem Häkchen «für das Kind selbst» nimmt die Lehrer-App sein neues Gerät beim nächsten Verbinden an (14 Tage).

## Alpha 0.5 – 14.12.2026
**Neu**
- **Texte bei der Lehrperson:** Beim Verbinden gehen alle Texte an die Lehrer-App, mit früheren Fassungen und Zeitleiste. Es geht nur mit, was neu oder geändert ist; grosse Mengen in Paketen. Die Lehrer-App speichert sie in einem grossen Speicher im Browser (IndexedDB).
- **Lehrer-App:** Im Kind-Detail stehen alle Texte (Titel, Textform, Wörter, Datum). «Lesen» zeigt den Text, «Zeitleiste» wie er entstanden ist. Texte, die das Kind gelöscht hat, bleiben gespeichert und sind markiert.
- **Privater Text:** Neuer Knopf «Privat» mit Schloss oben in der Werkzeugleiste. Beim Darüberfahren und beim Einschalten erklärt er: Der Text geht nicht an die Lehrperson, er ist geheim, und wenn er verloren geht, ist er weg. Private Texte haben in «Meine Texte» ein Schloss und zählen nicht für die Kompetenzen. Die Lehrperson sieht nur, wie viele es gibt. Wird ein schon übertragener Text privat, löscht ihn die Lehrer-App beim nächsten Verbinden.
- **Daten zurückgeben:** Im Kind-Detail «Daten zurückgeben», dann verbindet sich das Kind (auch auf einem neuen Gerät oder in einem leeren Browser) innert 15 Minuten. Es bekommt alle Texte, Ziele, Sterne, Sammelkarten und Einstellungen zurück; das neue Gerät wird angenommen.
- **Sichern:** Die Klassensicherung enthält jetzt auch alle Texte. In «Klasse» erinnert ein Hinweis, wenn die letzte Sicherung älter als eine Woche ist.

**Geändert**
- Die Kinder-Datei «AL-Writer Name.alw» enthält jetzt auch die Zeitleiste der Texte.

## Alpha 0.4 – 14.12.2026
**Neu**
- **Fehler oder Idee melden:** In «Meine Texte» unten und unter «Mehr». Das Kind wählt «Etwas funktioniert nicht» oder «Ich habe eine Idee» und beschreibt es kurz. Automatisch dabei: Version, was gerade offen ist (Ansicht, Textform, Schreibkarte, Hilfen), Bildschirm, Browser und die letzten Programmfehler. Der Text des Kindes nur, wenn es das Häkchen setzt.
- Die Meldung geht verschlüsselt an die Lehrer-App: sofort, wenn das Gerät schon einmal verbunden war, sonst beim nächsten Verbinden.
- **Lehrer-App, Reiter «Meldungen»:** alle Meldungen mit Zahl der offenen, «Erledigt», «Löschen», eigene Meldungen schreiben. «Für Claude kopieren» legt die offenen Meldungen als Text in die Zwischenablage, zum Einfügen im Chat mit Claude.
- «Kopieren» im Melde-Fenster (Kinder- und Lehrer-App) für schnelle Meldungen beim Testen.

## Alpha 0.3 – 14.12.2026
**Neu**
- **Schreibkarten:** Bei «Was schreibst du?» steht unten rechts «Schreibkarten». Dann öffnet sich der Text wie immer, und darüber erscheint ein Kartenbrett mit 45 Schreibideen («45 Schreibideen», IQES online). Die Karten lassen sich ziehen, übereinanderlegen und nach Nummer oder Farbe ordnen oder mischen. Ein Doppelklick (oder zweimal tippen) zeigt die Karte gross, mit «Nehmen» (grün) und «Zurücklegen» (rot).
- **Karte auf dem Tisch:** Die genommene Karte liegt unten rechts neben dem Blatt und bleibt sichtbar. Ein Klick zeigt sie gross; «Zurück aufs Brett» legt sie zurück.
- **Würfel:** Karten mit Würfel (1, 8, 13, 15, 22, 29; Karte 11 mit zwei Würfeln) haben einen Würfel neben der Karte. Ein Klick würfelt neu, das Ergebnis steht darüber.
- **Checkliste pro Karte:** Rechts steht, was die Karte verlangt, mit 2 bis 5 Punkten pro Karte, zum Beispiel genau 10 Sätze, kein «N», alle Wörter mit M, jede Zeile ein Wort weniger, der Anfang oder Titel von der Karte, das Würfelergebnis im Text. Verbotene Buchstaben und Wörter werden im Text markiert. Was das Programm nicht prüfen kann, hakt das Kind selbst ab.
- **Freischalten durch die Lehrperson:** Die Karten sind verschlüsselt in der App und zuerst ausgegraut. Die Lehrperson gibt einmal ihr Passwort ein, entweder auf dem Gerät des Kindes oder in der Lehrer-App unter «Hilfen freigeben». Von dort bekommt jedes Kind die Karten beim nächsten Verbinden. Dort lassen sie sich auch wieder sperren. Gespeichert wird nie das Passwort, nur der daraus abgeleitete Schlüssel.
- Für Lehrpersonen: Alle 45 Karten mit ihren Bedingungen stehen unter «Mehr» > «Für Lehrpersonen». In der Lehrer-App steht bei «Texte in Zahlen» die Kartennummer.

**Geändert**
- Kompetenzen: Ein Text zu einer Schreibkarte zählt wie eine Geschichte, ein Gedicht, ein Brief oder ein Bericht, je nach Karte. Die Textsorten-Kompetenzen (D8 bis D17) zählen nicht. Bei Unsinn-Texten zählen erfundene Wörter nicht als Rechtschreibfehler.

**Behoben**
- Sätze, die auf «st», «hr», «fr» oder «ca» enden (zum Beispiel «Er hat Durst.» oder «Sie staunte sehr.»), wurden nicht als Satzende erkannt. «z. B.» trennt keinen Satz mehr.

## Alpha 0.2 – 13.12.2026
**Neu**
- **Sammelkarten wie Abzeichen in einem Spiel:** Jedes Ziel ist ein Abzeichen mit eigenem Zeichen. Die Form zeigt den Bereich (Schild, Sechseck, Rosette, Medaille). Mit den Sternen steigt die Karte auf: 1–2 Sterne Bronze, 3–4 Silber, 5 Gold.
- **Album:** Auf der Startseite steht «Meine Sammlung» mit Zähler (z. B. «5 von 74 Karten»). «Ganzes Album ansehen» zeigt alle Bereiche; noch nicht entdeckte Karten erscheinen als Fragezeichen.
- **Geschafft-Fenster:** Neue Karten drehen sich ins Bild, goldene Karten glänzen. Auch Kompetenzen, die kein Ziel waren, geben eine Karte, sobald sie zwei Mal geklappt haben.
- **Druckbare Sammelkarten:** In der Lehrer-App unter «Kompetenzen» > «Sammelkarten drucken» (alle oder ein Bereich, 63 × 88 mm, 9 pro A4-Seite, Rückseiten, Sammelpass). Beim einzelnen Kind druckt «Sammelkarten drucken» nur seine Karten, mit Name und Sternen.

**Geändert**
- Die Ziel-Kärtchen beim Schreiben zeigen das Abzeichen und bei einem neuen Ziel zwei Balken für die zwei guten Texte.

## Alpha 0.1 – 11.12.2026
**Neu**
- Erste veröffentlichte Version des AL-Writers: schlichte Schreib-App im Schreibmaschinen-Stil, läuft offline als eine einzige Datei.
- **Schreiben:** Titel, mehrere Seiten, drei Schriften, Schriftgrösse, hoher Kontrast, Zeilenabstand. Speichert laufend im Browser, alle 5 Minuten die Frage nach einer Fassung (mit Enter bestätigen).
- **Verlauf als Zeitleiste:** Von der Erstellung bis jetzt durch den Text scrollen oder abspielen. Neu Geschriebenes grün, Gelöschtes rot durchgestrichen.
- **Textformen mit Checkliste:** Erzählung, Märchen, Fabel, Bericht, Beschreibung, Brief, Anleitung, Zusammenfassung, Meinung, Elfchen und Akrostichon.
- **Hilfen:** Rechtschreibhilfe, Synonymfinder, Adjektivfinder und 21 Rechtschreibregeln. Tipps erscheinen erst beim Darüberfahren, zuerst als Hilfe zur Selbsthilfe.
- **Rechtschreibung und Grammatik offline:** Wörterbuch de_CH, Wortformen-Lexikon mit rund 126 000 Formen, Grammatikregeln (Begleiter und Nomen, Fall nach Präpositionen, Verb und Person, Adjektiv-Endungen, grösser als), Regelwerk 2024.
- **74 Kompetenzen** in vier Bereichen. Mit «Ich bin mit meinem Text zufrieden» prüft die App still alle Kompetenzen. Geschafft nach 2 guten Texten, bis 5 Sterne.
- **Ziele:** 1 bis 2 Kärtchen unten links, gesetzt von der Lehrperson oder automatisch.
- **Lehrer-App** (`AL-Writer-Lehrperson.html`): Klasse, Übersicht, Kompetenzen, Daten. Ordnung nach Bereichen A–D oder nach dem Zürcher Textanalyseraster. Texte in Zahlen (Lesbarkeit). Hilfen für die Klasse oder einzelne Kinder freigeben oder sperren.
- **Verbindung per Code**, Ende-zu-Ende verschlüsselt (ECDH P-256, AES-256-GCM). Übertragen werden nur Name, Ziele, Kompetenzstand und Kennzahlen, nie Texte.
