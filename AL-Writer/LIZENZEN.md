# Lizenzen

**Eigener Code des AL-Writers:** CC BY-NC 4.0 (siehe LICENSE im Hauptordner). Name und Logo des Schulhauses Altstetterstrasse sind ausgenommen.

Eingebaute Teile von anderen behalten ihre eigene Lizenz:

| Teil | Wo | Herkunft | Lizenz |
|---|---|---|---|
| Hunspell (WebAssembly) | `app/lektor/hunspell-wasm.js` | Hunspell über hunspell-asm | MPL 1.1 / GPL 2 / LGPL 2.1 (wahlweise) |
| Wörterbuch de_CH | `app/lektor/daten/de_CH_*` | igerman98 / de_CH_frami (Björn Jacke, Franz Michael Baumann), aus LibreOffice/dictionaries | GPL 2 oder 3, siehe `app/lektor/GPL-2.txt` und `LIZENZ-WOERTERBUCH.txt` |
| Wortformen-Lexikon | `app/lektor/daten/lexikon.js` | german-pos-dict von LanguageTool | CC BY-SA 4.0 |
| Häufigkeiten | in `lexikon.js` und im Thesaurus-Filter | wordfreq (Robyn Speer) | CC BY-SA 4.0 |
| Wortauswahl (häufigste Grundformen) | `werkzeuge/lexikon_bauen.py` | @langle/de | CC BY-SA 4.0 |
| Synonyme | `app/lektor/daten/thesaurus.js` | OpenThesaurus (Daniel Naber) | LGPL 2.1 |
| Grammatikregeln | `app/lektor/grammatik-kern.js` | neu geschrieben nach dem Vorbild von LanguageTool | eigener Code |
| PeerJS 1.5.4 | in beiden Apps eingebettet | peers/peerjs | MIT |
| Schriften Special Elite (Apache 2.0), Courier Prime und Atkinson Hyperlegible (OFL 1.1) | in beiden Apps eingebettet | Fontsource | Apache 2.0 / OFL 1.1 |

Das Lexikon und der Thesaurus sind aus den genannten Quellen abgeleitet und dürfen unter deren Lizenz (CC BY-SA 4.0 bzw. LGPL 2.1) weitergegeben werden.
