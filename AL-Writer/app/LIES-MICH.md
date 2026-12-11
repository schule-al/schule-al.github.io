# Satz für Satz

Ein Schreibspiel für die ganze Klasse im Schreibmaschinen-Stil.
Die Kinder schreiben gemeinsam Geschichten, Satz für Satz. Wer schreibt, sieht nur den letzten Satz davor.

## So läuft es ab

1. **Lehrperson**: Seite öffnen, «Ich bin die Lehrperson», «Neuen Raum eröffnen». Ein 4-stelliger Raumcode erscheint.
   Diese Seite bleibt offen, solange gespielt wird (sie ist der Gastgeber).
2. **Kinder**: Seite öffnen, Raumcode und Vornamen eingeben, «Blatt einspannen».
   (Oder direkt den Link mit `?raum=1234` verwenden.)
3. **Schreiben starten**: Jedes Kind bekommt ein Blatt. Es sieht nur den letzten Satz und schreibt einen oder zwei Sätze dazu.
   Der Lektor prüft dabei Rechtschreibung, Gross-/Kleinschreibung, Satzzeichen und wichtige Kommaregeln.
   Erst wenn der Satz lesbar ist, kann das Kind das Blatt weitergeben. Danach kommt automatisch ein anderes Blatt.
4. **Endspurt ansagen**: Du wählst die Minuten (1–5) und wie viele Sätze jede Geschichte noch bekommt (1–3).
   Das letzte Kind bekommt den Auftrag «Bring die Geschichte zu einem Ende» und die Geschichte ist fertig.
   Kinder können eine Geschichte im Endspurt auch selbst als fertig markieren.
5. **Lesen**: Wenn alles fertig ist (oder du es freigibst), sehen alle Kinder alle Geschichten.
   Mit «Am Beamer vorlesen» zeigst du sie gross. Export als Textdatei oder Drucken.

## Prüfung einstellen

- **Locker**: nur Hinweise, Abgabe immer möglich
- **Normal**: höchstens 1 Fehler
- **Streng**: keine Fehler
- Mindestanzahl Wörter pro Satz, höchstens Sätze pro Blatt
- Unbekannte Namen können Kinder mit «Das ist ein Name» freigeben. Sie gelten dann für alle und erscheinen bei dir in der Liste.
  Dort kannst du sie löschen oder eigene Wörter dazufügen.
- In der Übersicht siehst du jeden Satz mit den Markierungen des Lektors und kannst Sätze löschen.

## Wenn ein Kind rausfliegt

- Die Seite merkt sich im Browser, mit welchem Namen und in welchem Raum das Kind war.
  Beim Neuladen geht es automatisch weiter, mit demselben Blatt und dem angefangenen Text.
- Bricht nur das Netz ab, verbindet sich die Seite von selbst neu. Ein fertiger Satz wird nachgeschickt.
- Auf einem anderen Gerät: gleichen Raumcode und gleichen Namen eingeben.
- Bleibt ein Kind länger weg (Standard: 2 Minuten), wird sein Blatt an jemand anderen weitergegeben.
- Lädt die **Lehrperson** ihre Seite neu: «Diesen Raum weiterführen» wählen. Die Kinder verbinden sich von selbst wieder.

## Technik

- Reines HTML/JavaScript, kein eigener Server. Passt auf GitHub Pages: den ganzen Ordner hochladen.
- Die Verbindung läuft direkt zwischen den Browsern (WebRTC mit PeerJS). Zum Finden der Geräte wird der
  kostenlose Vermittlungs-Server von PeerJS (0.peerjs.com) gebraucht. Wenn das Schulnetz ihn sperrt,
  kann ein eigener PeerJS-Server angegeben werden: `?server=adresse:port` an die Adresse hängen (bei allen Geräten).
- Die Rechtschreibprüfung (`lektor/`) läuft komplett offline im Browser und kann in anderen Apps wiederverwendet werden.
  Siehe `lektor/README.md` und `lektor/demo.html`.
- Gespeichert wird nur im Browser (localStorage). Beim Lehrer-Gerät liegen alle Geschichten, bis «Raum beenden».

## Schriften und Lizenzen

- Special Elite und Courier Prime: SIL Open Font License
- PeerJS: MIT
- Wörterbuch und Hunspell: siehe `lektor/README.md`
