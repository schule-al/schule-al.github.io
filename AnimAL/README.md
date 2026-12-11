# AnimAL

![Titelbild](docs/bilder/titelbild.jpg)

Ein Animationsprogramm für Schulkinder: flache Gelenkfiguren wie ausgeschnittenes Papier, eine Zeitleiste, eine Kamera mit Zoom und Kamerafahrten, die eigene Stimme mit automatisch sprechendem Mund und am Schluss ein fertiger Film als MP4 oder WebM. Im **Lernpfad** lernen die Kinder Stufe für Stufe neue Werkzeuge, je mit kurzem Tutorial und einer Aufgabe, die AnimAL selbst abhakt.
Entwickelt mit Claude am Schulhaus Altstetterstrasse, Zürich. Aktuelle Version: **Alpha 0.2** (Änderungen: [CHANGELOG.md](CHANGELOG.md))

## Benutzen
1. [`dist/AnimAL.html`](dist/AnimAL.html) öffnen oder herunterladen und per Doppelklick in **Chrome oder Edge** öffnen. Keine Installation, kein Konto.
2. Links eine Figur antippen, auf der Bühne hinstellen und bewegen. Unten rechts erklärt der **Hilfe-Modus** jeden Knopf.
3. Am Ende der Lektion **Speichern** (Datei `Titel_JJJJ-MM-TT_HH-MM.animal`, z.B. in OneDrive) und zum Abgeben **Film speichern** (MP4 oder WebM).

| Die Bühne | Gelenke |
|---|---|
| ![Start](docs/bilder/start.png) | ![Gelenke](docs/bilder/gelenke.png) |
| **Stimme mit Mund** | **Lernpfad** |
| ![Stimme](docs/bilder/stimme.png) | ![Lernpfad](docs/bilder/lernpfad.png) |
| **Baukasten** | **Film speichern** |
| ![Baukasten](docs/bilder/baukasten.png) | ![Export](docs/bilder/export.png) |
| **Kamera** | |
| ![Kamera](docs/bilder/kamera.png) | |

## Von Anfang an dabei
20 Figuren, 15 Dinge, 9 Orte · Figuren verschieben, grösser und kleiner machen, spiegeln · Abspielen · Rückgängig · Speichern und Öffnen · Film als MP4 oder WebM

## Lernpfad
| Stufe | Neu | Aufgabe |
|---|---|---|
| 1 | Die Bühne | Ort wählen, 2 Figuren hinstellen, spiegeln, Grösse ändern |
| 2 | Ziehen und aufnehmen: Solange man zieht, läuft die Zeit | Figur über die Bühne ziehen, abspielen, zweite Figur |
| 3 | Gelenke: Arme, Kopf, Füsse, bei grossen Figuren auch Ellbogen, Hände und Knie | Arm und Kopf drehen, Winken aufnehmen |
| 4 | Stimme und Mund: Standardmikrofon, der Mund bewegt sich automatisch | Einen Satz für eine Figur aufnehmen |
| 5 | Gesicht und Dialog: fröhlich, traurig, wütend, erstaunt | Ausdruck im Film wechseln, zwei Figuren sprechen |
| 6 | Zeitleiste: Töne verschieben und kürzen, Filmlänge, Bewegungen löschen | Ton verschieben und kürzen, Länge ändern |
| 7 | Fertige Bewegungen: Gehen, Winken, Springen, Nicken, Jubeln, Umdrehen | Gehen, Winken und 2 weitere |
| 8 | Posen: Pose merken, AnimAL rechnet weich dazwischen | 3 Posen an verschiedenen Stellen |
| 9 | Figuren bauen: Baukasten mit Haaren, Mützen, Kleidern, Tieren | Eigene Figur bauen und auf die Bühne stellen |
| 10 | Kamera: Rahmen verschieben, zoomen, Kamera merken, Ranzoomen, Rauszoomen, Schwenken, Schnitt, Folgen, Wackeln | Kamera öffnen, zoomen, Kamerafahrt einfügen |

## Für Lehrpersonen
- Die Stufen sind der Reihe nach offen: Erst wenn eine Aufgabe geschafft ist, kommt die nächste Stufe.
- Im Lernpfad unten auf **Lehrperson** (mit PIN): freier Modus mit allen Werkzeugen, einzelne Stufen als gelernt markieren, Lernpfad zurücksetzen. Den PIN erhalten Lehrpersonen beim Schulhaus Altstetterstrasse (derselbe wie in DrAwL).
- Das Mikrofon ist immer das Standardmikrofon des Computers. Beim ersten Mal fragt der Browser, ob AnimAL es benutzen darf.
- MP4 läuft fast überall (Windows, Mac, Handy, PowerPoint). Wenn ein Gerät den Ton im MP4 nicht abspielt, das WebM nehmen oder den Film in Chrome oder Edge öffnen.
- Alles bleibt auf dem Gerät. Der Lernstand wird pro Gerät im Browser gespeichert.

## Entwickeln
```
python3 build.py            # baut dist/AnimAL.html aus src/
python3 tests/smoke.py      # Figuren, Kamera, Aufnehmen, Gelenke, Stimme und Mund, MP4 und WebM, Speichern, keine Emojis
python3 tests/lernpfad.py   # alle 10 Stufen echt durchgespielt
```
Arbeitsregeln: [CLAUDE.md](CLAUDE.md) · nächste Ideen: [docs/plan.md](docs/plan.md)

Für den Film-Export sind [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) und [webm-muxer](https://github.com/Vanilagy/webm-muxer) von Vanilagy eingebettet (MIT-Lizenz, siehe `src/vendor`).

## Online
| Für wen | Adresse |
|---|---|
| Startseite | https://schule-al.github.io/AnimAL/ |
| Direkt zur App | https://schule-al.github.io/AnimAL/dist/AnimAL.html |

**Frei nutzbar für Schulen:** CC BY-NC 4.0. Name und Logo des Schulhauses Altstetterstrasse sind ausgenommen.
