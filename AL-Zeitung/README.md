# AL-Zeitung

Eine App, mit der Schulkinder (4. bis 6. Klasse) ihre eigene Zeitung planen, schreiben, gestalten und auf A3 drucken. Entwickelt mit Claude am Schulhaus Altstetterstrasse, Zürich. Aufbau und Aussehen wie ALComic.

## Benutzen
`dist/AL-Zeitung.html` in Chrome oder Edge öffnen. Eine einzige Datei, keine Installation, kein Konto. Nur für die Verbindung mehrerer Geräte braucht es Internet.

1. **Planen:** Titel, Art der Zeitung, Format, Rubriken, Termine, allein oder als Redaktion
2. **Inhalte:** Beiträge sammeln, verteilen, auf Seiten legen
3. **Schreiben:** Vorstruktur, Beispieltext, Hilfen, Rätsel, Bilder
4. **Gestalten:** «Ganze Zeitung setzen», danach alles von Hand veränderbar
5. **Prüfen und Drucken:** Kontrolle, Gegenlesen, A3-Druck

## Redaktion mit mehreren Geräten
Ein Gerät eröffnet die Zeitung mit «Als Redaktion» und zeigt einen Code. Die anderen treten mit Code und Vornamen bei. Direkte Verbindung über WebRTC (PeerJS), zusätzlich Ende-zu-Ende verschlüsselt. Texte und Bilder liegen nur auf den beteiligten Geräten. Fällt das Gerät der Redaktion aus, kann ein anderes Kind sie mit seiner Kopie übernehmen. Ohne Internet: Datei speichern und bei der Redaktion mit «Beiträge aus Datei holen» einlesen.

## Entwickeln
```
python3 build.py          # baut dist/AL-Zeitung.html
python3 tests/smoke.py    # ganzer Ablauf mit Druck
python3 tests/netz.py     # Redaktion mit fünf Kindern (nachgebaute Verbindung)
python3 tests/speichern.py # Datei, frühere Stände, Ausfall der Redaktion
python3 tests/neu.py       # Schreibhilfen, Rätsel, Rollen, Lehrpersonen, Klassenzeitung
python3 tests/satz.py     # alle Arten und Formate
python3 tests/bilder.py   # Bilder für docs
```
Fremde Teile: [LIZENZEN.md](LIZENZEN.md)
