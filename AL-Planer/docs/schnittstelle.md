# Schnittstelle: Pläne importieren und eigenes Gerät verbinden

Grundlage für die geplante iOS-App. `tests/geraet.mjs` stellt ein Gerät nach dieser Beschreibung nach und dient als Vorlage.

## 1. Plan als Datei (`.alplan`, JSON in UTF-8)
```json
{"app":"AL-Planer","art":"plan","v":1,"tag":"2027-01-04","beginn":"08:20",
 "ablauf":[{"art":"einheit","titel":"","minuten":25,"notiz":"","automatisch":false},
           {"art":"pause","titel":"","minuten":5,"notiz":"Znüni","automatisch":true}],
 "auftraege":[{"titel":"Mathematik","text":"Matheplan Seite 3","links":[{"name":"Lernseite","adresse":"https://…"}],
               "hoechstens":4,"symbol":"rechnen","farbe":0}]}
```
- `art` im Ablauf: `einheit`, `pause`, `input`, `anderes`. `minuten` 1 bis 180. Höchstens 60 Teile und 30 Aufträge.
- `hoechstens` 0 heisst ohne Grenze. `farbe` 0 bis 7. `symbol` leer: wird aus dem Titel erraten.
- Fehlt `ablauf` oder `auftraege`, bleibt der bisherige Teil stehen. Unbekanntes wird ignoriert, Ungültiges ersetzt.

## 2. Plan als Text (für E-Mails)
```
AL-Planer Plan
Tag: 04.01.2027
Beginn: 08:20

Ablauf
- Einheit, 25 Min.
- Pause, 5 Min.
  Notiz: Znüni
  Danach automatisch weiter
- Input, 10 Min.: Neues Thema

Aufträge
1. Mathematik
   Matheplan Seite 3
   Link: Lernseite = https://…
   Höchstens: 4

Ende
```
Der Text darf auch von Hand geschrieben sein. Zeichen vor dem Text (`>`), Grossschreibung und `Minuten` statt `Min.` stören nicht. Nötig ist mindestens eine Zeile «Ablauf» oder «Aufträge». Zeilen zu einem Auftrag sind eingerückt.

## 3. Direkte Verbindung
Die Lehrperson schaltet sie unter «Einstellungen» ein und gibt den **Gerätecode** (12 Buchstaben) auf dem Gerät ein. Er ist unabhängig vom Code der Kinder.

- **Server:** alle erreichbaren MQTT-Server aus `BROKERS` in `src/planer.html` gleichzeitig (MQTT 3.1.1 über WebSocket, QoS 0). Die gleiche Nachricht kommt dadurch mehrfach an, erkennbar am gleichen `iv`.
- **Schlüssel:** PBKDF2-SHA-256, Passwort = Code in Grossbuchstaben ohne Leerzeichen, Salz `al-planer-v1`, 250000 Runden, 384 Bit. Die ersten 32 Byte sind der Schlüssel für AES-256-GCM, die letzten 16 Byte in Hex ergeben den Kanal `alplaner1/<hex>`.
- **Nachricht:** 12 Byte `iv`, dann JSON mit AES-GCM verschlüsselt (Prüfsumme 16 Byte am Schluss).
- **Kanäle:** Gerät sendet auf `<kanal>/g/a`, die Lehrpersonen-App antwortet auf `<kanal>/g/l`.

Das Gerät schickt immer `id` und `name` mit:

| Vom Gerät | Antwort |
|---|---|
| `{"t":"hallo","id":"…","name":"iPhone"}` | `{"t":"stand","tag","klassencode","heute":Plan,"naechster":Plan oder null,"lauf":{"status","teil","restMs","totalMs"},"kinder":{"total","verbunden"}}` |
| `{"t":"plan","id":"…","name":"…","plan":Plan}` | `{"t":"ok","id"}` oder `{"t":"fehler","id","grund":"plan, voll oder speicher"}` |

- Nachrichten können verloren gehen: alle 1,5 bis 3 Sekunden wiederholen, bis eine Antwort kommt. Jeder Plan hat eine eigene `id`; Wiederholungen mit gleicher `id` werden nur einmal aufgenommen.
- Damit die Anzeige «ist verbunden» bleibt, alle 20 Sekunden `hallo` senden.
- Ein Plan wird nie von selbst übernommen. Er wartet im Eingang, bis die Lehrperson ihn ansieht und bestätigt.
- Die Lehrpersonen-App muss offen sein. Ist sie es nicht, bleibt der Weg über E-Mail oder Datei.
- `lauf.status`: `idle`, `run`, `pause`, `over`, `end`. `teil` ist die Stelle im Ablauf, -1 vor dem Start.
