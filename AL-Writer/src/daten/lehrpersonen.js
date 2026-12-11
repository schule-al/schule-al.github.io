/* Informationen fuer Lehrpersonen: genaue Beschreibung der Module und Kriterien.
   Nur zum Nachlesen. Aenderungen an den Vorgaben werden im Programmcode gemacht, nicht in der App. */
(function () {
  var W = window.W = window.W || {}; W.daten = W.daten || {};

  W.daten.lehrpersonen = {
    _regeln: 'Die Module dieser Gruppe folgen den Rechtschreibregeln auf ilern.ch (Deutsch > Rechtschreibregeln). Jede Regel ist ein eigenes Modul, damit ein Kind gezielt die Regel einschalten kann, die gerade geübt wird. In der Seitenleiste steht die Regel als Merkkarte, dazu gefundene Stellen und (bei den Wortregeln) richtig geschriebene Wörter als positive Rückmeldung. Wortregeln (ä/e, ck, tz, ie, d/t, Doppelkonsonant, v, ch, Dehnungs-h) brauchen das Wörterbuch: Ein Fehler gehört zur Regel, wenn das falsche Wort und ein Vorschlag des Wörterbuchs gleich werden, sobald man den Unterschied der Regel weglässt (Tieger/Tiger → ie). Verwechslungen (ihn/in, das/dass, seit/seid, war/wahr, den/denn, Mann/man) und die Satzzeichen-Module arbeiten mit Wortmustern im Satz und geben Hinweise. Nicht als Modul umgesetzt sind «ABC/Alphabet» und «Silbentrennung», weil sie beim Schreiben am Bildschirm nicht vorkommen, sowie «Vokal kurz oder lang» als eigenes Modul: Diese Grundlage steckt in den Tipps von ck, tz, ie, Doppelkonsonant und Dehnungs-h.',
    allgemein: [
      ['Zielgruppe', 'Die App ist für Schülerinnen und Schüler der 4. bis 6. Klasse geschrieben. Alle Texte, die Kinder sehen, sind auf dieses Niveau ausgerichtet. Diese Seite richtet sich an Lehrpersonen.'],
      ['Grundidee', 'Ohne eingeschaltete Module ist AL-Writer ein schlichtes Schreibprogramm. Module helfen beim Schreiben und Überarbeiten. Sie markieren Stellen, öffnen aber nie von selbst ein Fenster. Den Tipp sieht ein Kind erst, wenn es mit der Maus oder dem Stift über die markierte Stelle fährt oder darauf tippt.'],
      ['Zwei Hilfestufen', 'Stufe 1 ist immer Hilfe zur Selbsthilfe: eine Frage, eine Strategie oder eine Regel. Erst auf Knopfdruck (Stufe 2) erscheinen Vorschläge oder die Lösung. Ein Klick auf einen Vorschlag setzt ihn ein; Ctrl + Z macht das rückgängig.'],
      ['Während des Schreibens', 'Den Satz, in dem das Kind gerade schreibt, lassen alle Module in Ruhe. Geprüft wird erst nach einer kurzen Pause (Rechtschreibung ca. 1 Sekunde, Wortschatz ca. 1,5 Sekunden, Textsorten ca. 2 Sekunden). Wird ein Modul eingeschaltet, wenn schon Text da ist, wird sofort der ganze Text geprüft.'],
      ['Einsatz-Empfehlung', 'Jedes Modul zeigt in seiner Info, ob es jederzeit sinnvoll ist (Rechtschreibung) oder eher nach dem Schreiben beim Überarbeiten (Wortschatz, Textsorten). Die Module lassen sich aber immer ein- und ausschalten. Von den Textsorten ist immer nur eine aktiv.'],
      ['Speichern', 'Der Text wird laufend im Browser des Geräts gespeichert (localStorage), ohne Internet und ohne Konto. Alle 5 Minuten fragt die App, ob eine Fassung gesichert werden soll; Enter bestätigt. Pro Text bleiben die letzten 15 Fassungen erhalten und können zurückgeholt werden. Texte lassen sich als .txt oder als .alw-Datei (mit Fassungen und Modulen) sichern und wieder laden.'],
      ['Datenschutz', 'Es werden keine Daten an einen Server geschickt. Alles bleibt auf dem Gerät, auf dem geschrieben wird. Wer den Browserverlauf mit «Websitedaten» löscht, löscht auch die Texte. Darum lohnt sich ab und zu «Alle als Datei sichern».'],
      ['Offline', 'Die ganze App ist eine einzige HTML-Datei (rund 6 MB, das Wörterbuch ist eingebaut). Sie funktioniert per Doppelklick ohne Internet, auch auf einer Webseite.'],
      ['Grenzen aller Module', 'Die Module arbeiten mit Wortlisten, einem Wörterbuch und festen Regeln, nicht mit künstlicher Intelligenz. Sie verstehen den Inhalt nicht. Ein erfülltes Kriterium heisst, dass typische Wörter gefunden wurden, nicht, dass der Text gut ist. Die Checklisten sind als Überarbeitungshilfe gedacht, nicht als Bewertung.'],
      ['Vorgaben ändern', 'Die Kriterien sind fest im Programm hinterlegt und können in der App bewusst nicht verändert werden. Änderungswünsche bitte mit der Nummer des Kriteriums notieren (z. B. «B9: «leider» soll erlaubt sein»). Die Vorgaben werden dann im Programm angepasst und für alle gleich verteilt.']
    ],
    rechtschreibung: {
      ziel: 'Fehler selbst finden und korrigieren. Die Tipps orientieren sich an den Rechtschreibstrategien Mitsprechen, Nachdenken (Verlängern, Ableiten) und Merken.',
      einsatz: 'Jederzeit, auch während des Schreibens.',
      kriterien: [
        ['R1', 'Wortschreibung (Fehler)', 'Jedes Wort wird mit dem Hunspell-Wörterbuch de_CH (igerman98, rund 250 000 Grundwörter, Zusammensetzungen werden erkannt) verglichen. Ergänzt sind Schweizer Wörter und Schulwörter (Znüni, Velo, Glace, Trottinett, Thek …) und rund 150 häufige Vornamen. «ß» gilt als Fehler (Schweizer Schreibung). Grossgeschriebene unbekannte Wörter erhalten den Zusatz «Oder ist es ein Name?».'],
        ['R2', 'Gross- und Kleinschreibung (Fehler)', 'Kleiner Satzanfang; Nomen klein geschrieben (wenn nur die grosse Form im Wörterbuch steht); Wörter wie «Dann», «Und», «Aber» mitten im Satz gross; Wörter ganz in Grossbuchstaben.'],
        ['R3', 'Satzzeichen (Fehler)', 'Satzende ohne Punkt, Frage- oder Ausrufezeichen; fehlendes Leerzeichen nach einem Satzzeichen; wörtliche Rede: Komma nach » vor «sagte er», Doppelpunkt vor «.'],
        ['R4', 'Komma (Fehler)', 'Fehlendes Komma vor dass, weil, obwohl, obgleich, sodass, nachdem, bevor, falls, sobald, indem, sondern, wenn, ob; fehlendes Komma nach einem vorangestellten Nebensatz (Satz beginnt mit wenn, weil, obwohl, nachdem, bevor, falls, sobald …).'],
        ['R5', 'Komma (Hinweis)', 'Möglicher Relativsatz ohne Komma («die Katze die …»), Komma vor aber, denn, damit, während, bis, solange, seitdem, indirekte Frage («Ich weiss nicht, wo …»), Nebensatz am Satzanfang mit als, während, da, damit, ob, seit. Diese Fälle sind unsicher und darum nur Hinweise (Punktlinie).'],
        ['R6', 'das oder dass (Hinweis)', '«das» nach Verben wie glauben, wissen, hoffen, denken, finden, merken, sagen, wollen, wenn danach ein Pronomen folgt («Ich glaube das er …»), und umgekehrt «dass» nach das, ein, kein, mein … Tipp an das Kind: Ersatzprobe mit «dieses/welches».'],
        ['R7', 'Stil (Fehler und Hinweise)', 'Doppeltes Wort («der der») und gedehnte Wörter («sooo») sind Fehler. Hinweise: Satz mit mehr als 35 Wörtern, mehrmals «und dann» in einem Satz, Leerzeichen vor einem Satzzeichen, ungleich viele Anführungszeichen.'],
        ['R8', 'Tipp der Stufe 1', 'Das Programm vergleicht das falsche Wort mit dem besten Vorschlag und wählt bis zu zwei passende Strategien: sp/st am Wortanfang, f/v, langes i (ie), doppelter Mitlaut nach kurzem Vokal, ck/tz, ss, Dehnungs-h, ä/äu ableiten, Auslaut verlängern (d/t, b/p, g/k), ei/ai. Das richtige Wort wird dabei nicht verraten.'],
        ['R9', '«Wort ist richtig»', 'Ein Kind kann ein markiertes Wort freigeben. Es wird nur auf diesem Gerät gespeichert. Die Liste sehen und leeren Sie weiter unten auf dieser Seite.']
      ],
      grenzen: 'Nicht erkannt werden unter anderem: falsche Fälle und Endungen («mit den Hund»), Wörter, die es gibt, aber am falschen Ort stehen (seid/seit, wider/wieder, Mal/mal, viel/fiel), fehlende Wörter. Manchmal werden seltene richtige Wörter oder Namen markiert.'
    },
    adjektive: {
      ziel: 'Anschaulich schreiben, Wortschatz erweitern: passende Adjektive einsetzen und blasse Adjektive ersetzen.',
      einsatz: 'Vor allem nach dem Schreiben, beim Überarbeiten von Erzähltexten.',
      kriterien: [
        ['A1', 'Satz ohne Adjektiv', 'In einem Satz wird ein Nomen markiert, wenn (a) ein Begleiter (der, die, das, ein, kein, mein, im, zum …) direkt vor dem Nomen steht und (b) im ganzen Satz kein Adjektiv vorkommt. Als Adjektiv zählt ein Wort zwischen Begleiter und Nomen (ausser Zahlwörtern) oder ein Wort aus der Adjektivliste (rund 360 Adjektive in allen Endungen), auch prädikativ («Der Hund war müde»). Pro Satz höchstens eine Markierung; Nomen aus dem Wortschatz werden bevorzugt. Nur abgeschlossene Sätze werden markiert.'],
        ['A2', 'Blasse Adjektive', 'schön, gut, toll, super, cool, mega, gross, klein, schlecht, nett, lieb, komisch, böse, normal (in allen Endungen). Ausnahme: «Guten Morgen/Tag/Abend».'],
        ['A3', 'Vorschläge (Stufe 2)', 'Rund 500 Nomen (Einzahl und Mehrzahl) sind 15 Sachgruppen zugeordnet (Tiere, Menschen, Märchenfiguren, Orte und Gebäude, Natur, Wasser, Himmel und Wetter, Essen, Fahrzeuge, Gegenstände, Kleidung, Körper, Geräusche, Abstraktes). Jede Gruppe hat 2–3 Leitfragen (z. B. «Wie sieht es aus?», «Wie verhält es sich?») mit bis zu 10 Adjektiven. Unbekannte Nomen erhalten eine allgemeine Liste.'],
        ['A4', 'Endung', 'Die Endung (-e, -en, -er, -es) wird aus Begleiter und Geschlecht berechnet. Das Geschlecht kommt aus dem Wortschatz; bei unbekannten Nomen wird es aus der Endung geschätzt (-ung, -heit, -chen …) und das Kind erhält den Hinweis, die Endung zu prüfen.']
      ],
      grenzen: 'Nicht jedes Nomen braucht ein Adjektiv; zu viele Adjektive machen Texte schwerfällig. Die Wahl, ob ein Adjektiv passt, bleibt beim Kind. Nomen ohne Begleiter («Hunde bellen») werden nicht berücksichtigt.'
    },
    synonyme: {
      ziel: 'Allerweltswörter erkennen und durch genauere Wörter ersetzen (Wortfelder).',
      einsatz: 'Vor allem nach dem Schreiben, beim Überarbeiten.',
      kriterien: [
        ['S1', 'Häufige Verben', 'sagen, gehen, laufen, machen, tun, sehen, schauen, kommen, geben, nehmen, essen, trinken, denken, weinen, lachen, fallen, bekommen, kriegen werden in allen Formen markiert (jede Person, Gegenwart, Vergangenheit, Partizip). «es gibt / es gab» wird nicht markiert.'],
        ['S2', 'Weitere Wörter', '«dann» ab dem 3. Vorkommen im Text, «plötzlich» ab dem 2. Vorkommen, «sehr» immer, «Ding», «Sache», «Zeug» immer (Tipp: genau benennen). In wörtlicher Rede werden diese Wörter nicht markiert.'],
        ['S3', 'Vorschläge (Stufe 2)', 'Wortfelder mit Bedeutungsgruppen (z. B. sagen: laut, leise, fragen/antworten, mit Gefühl, erklären). Die Vorschläge stehen in derselben Form wie das markierte Wort (sagte → flüsterte, ging → schlenderte, gesagt → geflüstert). Trennbare Verben werden nicht vorgeschlagen.'],
        ['S4', 'Seitenleiste', 'Zeigt, wie oft jedes Allerweltswort vorkommt, und hat ein Nachschlagefeld für die Wortfelder.']
      ],
      grenzen: 'Synonyme sind nie ganz gleichbedeutend; das Kind muss entscheiden. Wechselt das Hilfsverb (hat gesagt → ist gerannt), wird das nicht angepasst.'
    },
    maerchen: {
      ziel: 'Merkmale der Textsorte Märchen kennen und im eigenen Text umsetzen.',
      einsatz: 'Als Planungshilfe jederzeit, als Prüfung nach dem Schreiben.',
      zaehlung: 'Es zählen die Pflichtkriterien M1–M10 («x von 10 Punkten»). M11 ist freiwillig. Für jedes Kriterium gibt es drei Zustände: erfüllt, teilweise erfüllt, nicht erfüllt. Nur «erfüllt» zählt als Punkt.',
      kriterien: [
        ['M1', 'Märchenanfang', 'Im ersten oder zweiten Satz steht eine Anfangsformel: «Es war einmal», «Vor langer (langer) Zeit», «Vor vielen/hundert Jahren», «In einem fernen/kleinen/dunklen Land, Königreich, Dorf, Wald, Schloss», «Einst», «Es lebte einmal», «Es begab sich».'],
        ['M2', 'Gute und böse Figuren', 'Erfüllt, wenn mindestens eine gute und eine böse Figur oder Eigenschaft vorkommt. Gut: Prinz, Prinzessin, König(in), Fee, Zwerg, Held(in), Müllerstochter, Jüngste, gütig, fleissig, tapfer, mutig, ehrlich, brav, hilfsbereit, weise … Böse: Hexe, Zauberer, Stiefmutter, Stiefschwester, Riese, Drache, Wolf, Räuber, Kobold, Troll, Ungeheuer, böse, neidisch, gierig, grausam, hinterhältig, faul, eitel, gemein. Nur eine Seite: teilweise.'],
        ['M3', 'Zauber und Wunder', 'Mindestens ein Wort aus: zaubern/Zauber…, verzaubern, verwandeln, verwünschen, Fluch, magisch, Wunsch/wünschen, Fee, Hexe, unsichtbar, Wunder, erlösen, sprechend, golden, Kristall.'],
        ['M4', 'Märchenzahlen', 'drei, dreimal, sieben, zwölf, dreizehn, hundert, tausend (auch als Ziffer 3, 7, 12, 13, 100).'],
        ['M5', 'Ort und Zeit unbestimmt', 'Erfüllt: typischer Märchenort (Schloss, Wald, Turm, Hütte, Königreich, Burg, Brunnen, Mühle, Höhle …) und keine Wörter aus der heutigen Zeit. Heutige Wörter (Handy, Auto, Computer, Internet, Polizei, Bus, Velo, YouTube, Pizza, Zürich, Roboter …) werden im Text markiert; dann höchstens teilweise erfüllt.'],
        ['M6', 'Aufgabe oder Prüfung', 'Aufgabe, Prüfung, Rätsel, retten, befreien, erlösen, besiegen, Gefahr, musste(n), Probe, Abenteuer, Kampf, Reise, suchte, auszog, überlisten …'],
        ['M7', 'Gutes Ende', 'Im Schluss (letzter Absatz, sonst die letzten Sätze): glücklich, Hochzeit, heiraten, erlöst, befreit, belohnt, bestraft, lebten, zufrieden, froh, gerettet, Fest, feierten, reich, Schatz, König(in), wieder zu Hause.'],
        ['M8', 'Märchenschluss', 'Schlussformel: «Und wenn sie nicht gestorben sind …», «… leben sie noch heute», «bis an ihr Lebensende», «bis ans Ende ihrer Tage», «lebten glücklich», «glücklich und zufrieden».'],
        ['M9', 'Einleitung, Hauptteil, Schluss', 'Mindestens 3 Absätze (Zeilen mit Text, getrennt mit Enter). 2 Absätze: teilweise.'],
        ['M10', 'Vergangenheit (Präteritum)', 'Verben ausserhalb der wörtlichen Rede werden mit einer Liste von rund 370 Verben verglichen. Erfüllt: keine Gegenwartsform und mindestens eine Vergangenheitsform. Teilweise: höchstens 2 Gegenwartsformen und mindestens dreimal so viele Vergangenheitsformen. Die Schlussformel (M8) ist ausgenommen. Gegenwartsformen werden im Text markiert. ich- und du-Formen zählen nur, wenn «ich» bzw. «du» im Satz steht; Partizipien nach hat/ist werden ignoriert.'],
        ['M11', 'Figuren sprechen (freiwillig)', 'Mindestens einmal wörtliche Rede in « », „ “ oder " ".']
      ],
      grenzen: 'Die Kriterien erkennen typische Wörter. Ob die Handlung stimmig ist, ob Gut und Böse wirklich gegeneinander stehen oder ob die Aufgabe gelöst wird, kann das Programm nicht beurteilen.'
    },
    bericht: {
      ziel: 'Sachlich, vollständig und in der richtigen Reihenfolge über ein Ereignis informieren.',
      einsatz: 'Als Planungshilfe jederzeit, als Prüfung nach dem Schreiben.',
      zaehlung: 'Es zählen die Pflichtkriterien B1–B7 und B9–B13 («x von 12 Punkten»). B8 (Warum?) ist freiwillig. B4 kann vom Kind selbst abgehakt werden, wenn das Programm nichts findet. Nur «erfüllt» zählt als Punkt.',
      abschnitte: 'Einleitung = erster Absatz, Schluss = letzter Absatz, Hauptteil = alles dazwischen (Absatz = Zeile mit Text). Bei weniger als 3 Absätzen gelten ersatzweise die ersten ein bis zwei Sätze als Einleitung und das letzte Viertel der Sätze als Schluss.',
      kriterien: [
        ['B1', 'Überschrift', 'Ein Titel ist eingetragen. Teilweise: nur ein Wort oder mit Ausrufezeichen.'],
        ['B2', 'Einleitung, Hauptteil, Schluss', 'Mindestens 3 Absätze. 2 Absätze: teilweise.'],
        ['B3', 'Wer?', 'In der Einleitung: Vorname (Liste mit rund 150 Namen), Personenbezeichnung (Lehrerin, Kinder, Klasse, Polizei, Velofahrer, Zeuge …), «Frau/Herr + Name», «6. Klasse», «Klasse 6b». Nur «ich/wir/unsere»: teilweise.'],
        ['B4', 'Was?', 'In der Einleitung ein Ereigniswort (Unfall, Ausflug, Schulreise, Brand, Fest, Turnier, Besuch, Spiel, Wettkampf, Sporttag, Konzert, Lager, Projektwoche, Wanderung, Exkursion …) oder ein Ereignisverb (passierte, geschah, fand statt, verunfallte, stürzte, besuchte, feierte …). Wird nichts gefunden, prüft das Kind selbst und hakt ab.'],
        ['B5', 'Wann?', 'In der Einleitung: Wochentag, Datum (3.12. oder 3. Dezember), Monat, Uhrzeit, Jahreszahl, gestern/heute/vorgestern, am Morgen/Nachmittag/Abend, in der Pause/Nacht/Lektion, in den (Sommer-)Ferien, letzte Woche, vor zwei Tagen, nach der Schule …'],
        ['B6', 'Wo?', 'In der Einleitung: Präposition (in, im, auf, an, bei, vor, hinter, neben, nach, zum …) + Ortsnomen (Liste mit Orten, Gebäuden, Landschaften, Zürcher Quartieren, Schweizer Städten) oder ein Nomen auf -platz, -haus, -halle, -strasse, -weg, -zimmer, -park, -wald, -see, -berg, -bahnhof, -schule … oder «in/nach + Eigenname».'],
        ['B7', 'Wie? Ablauf der Reihe nach', 'Im Hauptteil mindestens 2 Reihenfolge-Wörter: zuerst, zunächst, danach, anschliessend, später, schliesslich, zuletzt, nachdem, bevor, kurz darauf, am/zum Schluss, als Erstes, daraufhin, inzwischen, sobald, dann, Uhrzeiten. Eines: teilweise.'],
        ['B8', 'Warum? (freiwillig)', 'Im ganzen Text: weil, deshalb, darum, denn, wegen, deswegen, aus diesem Grund, sodass, Grund, Ursache, dadurch, damit.'],
        ['B9', 'Bewertung erst im Schluss', 'In Einleitung und Hauptteil (ohne wörtliche Rede) keine Wertung: toll, super, cool, mega, schön, schrecklich, furchtbar, leider, zum Glück, glücklicherweise, hoffentlich, ich finde/fand, wir fanden, meiner Meinung nach, spannend, lustig, langweilig, blöd, doof, genial, fantastisch, wunderbar, herrlich, schade, gefreut/freute, enttäuscht, peinlich, grossartig, Spass (gemacht), gefiel, am liebsten, am besten, unglaublich, krass. Jede Wertung vor dem Schluss wird im Text markiert. Im Schluss sind Wertungen erlaubt.'],
        ['B10', 'Sachliche Sprache', 'Keine Spannungswörter (plötzlich, auf einmal, mit einem Mal, oh nein, Hilfe, wow, juhu, krach, bumm, peng, zack) und keine Ausrufezeichen ausserhalb der wörtlichen Rede. Eine Stelle: teilweise. Die Stellen werden markiert.'],
        ['B11', 'Keine wörtliche Rede', 'Keine Anführungszeichen « », „ “ oder " ". Wörtliche Rede wird markiert; der Tipp zeigt die indirekte Wiedergabe.'],
        ['B12', 'Vergangenheit (Präteritum)', 'Gleiche Regel wie M10. Perfekt (hat/ist + Partizip) wird als Gegenwart gemeldet, mit dem Tipp «ist gegangen → ging».'],
        ['B13', 'Schluss: Ausgang oder Bewertung', 'Im Schluss Folgen oder Ausgang (verletzt, Schaden, Spital, Krankenwagen, Folge, gerettet, kaputt, Strafe, gewonnen, verloren, Rang, Preis, Pokal, abgesagt, nach Hause, zurück, endete …) oder eine Wertung. Schluss vorhanden, aber nichts gefunden: teilweise.']
      ],
      grenzen: 'Die W-Fragen werden über typische Wörter erkannt. «Am Montag» wird gefunden, «als die Sonne unterging» nicht. Ob die Angaben stimmen und vollständig sind, beurteilt die Lehrperson.'
    }
  };
})();
