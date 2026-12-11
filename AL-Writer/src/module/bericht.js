/* Modul Bericht – Checkliste: Ueberschrift, Gliederung, W-Fragen, sachliche Sprache, Bewertung erst im Schluss, Praeteritum */
(function () {
  'use strict';
  var W = window.W, T = W.text, TS = W.textsorte;

  var TAGE = 'Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag';
  var MONATE = 'Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember';
  var ZEIT = [
    new RegExp('\\b(?:am |an einem |letzten |diesen |nächsten |vergangenen |jeden )?(?:' + TAGE + ')(?:morgen|vormittag|mittag|nachmittag|abend)?\\b', 'g'),
    new RegExp('\\b(?:am |im |Anfang |Ende |Mitte )?(?:\\d{1,2}\\.\\s?)?(?:' + MONATE + ')(?:\\s+\\d{4})?\\b', 'g'),
    /\b\d{1,2}\.\s?\d{1,2}\.(?:\s?\d{2,4})?/g,
    /\b(?:um |gegen |ab |bis |kurz vor |kurz nach )?\d{1,2}(?:[.:]\d{2})?\s?Uhr\b/g,
    /\b(?:im Jahr |im Jahre )?(?:19|20)\d{2}\b/g,
    /\b(?:vorgestern|gestern|heute|morgens|abends|nachmittags|vormittags|mittags|nachts|kürzlich|neulich)\b/gi,
    /\b(?:am|an einem|eines) (?:frühen |späten |sonnigen |regnerischen |kalten |heissen )?(?:Morgen|Vormittag|Mittag|Nachmittag|Abend|Wochenende|Tag)\b/g,
    /\b(?:in|während) der (?:Nacht|Pause|Znünipause|Mittagspause|Lektion|Turnstunde|Schulzeit|Projektwoche|Sportwoche)\b/g,
    /\b(?:in den|während der|nach den|vor den) (?:Sommerferien|Herbstferien|Winterferien|Sportferien|Frühlingsferien|Ferien)\b/g,
    /\b(?:letzte|letzten|vergangene|diese|nächste) (?:Woche|Jahr|Monat)\b/g, /\b(?:letztes|vergangenes|dieses) Jahr\b/g,
    /\b(?:im|letzten|diesen) (?:Sommer|Herbst|Winter|Frühling)\b/g, /\b(?:nach|vor) der Schule\b/g, /\bvor (?:einer|zwei|drei|einigen|ein paar) (?:Tagen|Wochen|Monaten|Jahren|Woche|Stunde|Stunden)\b/g
  ];
  var ORTSNOMEN = null;
  function ortsnomen() {
    if (ORTSNOMEN) return ORTSNOMEN;
    ORTSNOMEN = new Set();
    ['ort', 'natur', 'wasser'].forEach(function (k) { W.liste(W.daten.nomen[k]).forEach(function (e) { e.split(':')[0].split('/').forEach(function (x) { ORTSNOMEN.add(x); }); }); });
    W.liste('Schulweg Zoo Kino Park Stadion Spielfeld Sportplatz Fussballplatz Badi Schwimmbad Einkaufszentrum Migros Coop Restaurant Bauernhof Zirkus ' +
      'Trottoir Fussgängerstreifen Bushaltestelle Haltestelle Kantonsstrasse Autobahn Quartier Areal Gelände Pausenhalle Aula Mensa Hort Mittagstisch ' +
      'Zürich Bern Basel Luzern Winterthur Genf Lausanne Chur Lugano Zug Aarau Thun Schaffhausen Oerlikon Altstetten Wipkingen Schwamendingen Affoltern Höngg ' +
      'Seebach Witikon Wollishofen Enge Hottingen Uetliberg Üetliberg Zürichsee Limmat Sihl Rigi Pilatus Säntis Schweiz Italien Deutschland Frankreich Österreich ' +
      'Spanien Ausland Tessin Wallis Graubünden Jura Alpen Klassenlager Lager Turnhalle Bibliothek Schulzimmer Werkraum Gang Treppenhaus Velostand Velokeller')
      .forEach(function (x) { ORTSNOMEN.add(x); });
    return ORTSNOMEN;
  }
  var ORT_PRAEP = /\b(in|im|auf|an|am|bei|beim|vor|hinter|neben|zwischen|unter|über|nach|aus|vom|ins|zum|zur|durch|entlang|gegenüber)\s+(?:(?:der|dem|den|die|das|des|einem|einer|eines|einen|unserem|unserer|unseren|meinem|meiner)\s+)?(?:[a-zäöü]+(?:e|en|er|es|em)\s+)?([A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)?)/g;
  var NICHT_ORT = new Set(('Pause Nacht Morgen Abend Mittag Nachmittag Vormittag Woche Ferien Sommerferien Lektion Stunde Minute Zeit Schluss Anfang Ende ' +
    'Moment Augenblick Sommer Winter Herbst Frühling Jahr Monat Tag Tage Hilfe Angst Freude Glück Mut Ruhe Eile Hand Hände Kopf Arm Arme Bein Beine Fuss Füsse ' +
    'Bus Zug Tram Auto Velo Schiff Boot Flugzeug').split(' ').concat((TAGE + '|' + MONATE).split('|')));

  var PERSONEN = null;
  function personen() {
    if (PERSONEN) return PERSONEN;
    PERSONEN = new Set();
    W.liste(W.daten.nomen.mensch).forEach(function (e) { e.split(':')[0].split('/').forEach(function (x) { PERSONEN.add(x); }); });
    W.liste('Polizei Feuerwehr Sanität Rettung Kinder Schüler Schülerinnen Lehrperson Lehrpersonen Mitschüler Mitschülerin Mitschülerinnen Zeuge Zeugin Zeugen ' +
      'Velofahrer Velofahrerin Fussgänger Fussgängerin Autofahrer Autofahrerin Lenker Lenkerin Sanitäter Sanitäterin Mannschaft Team Gruppe Eltern Hauswart ' +
      'Schulleiter Schulleiterin Besucher Besucherin Zuschauer Zuschauerin Trainer Trainerin Klassenlehrer Klassenlehrerin Gemeindepräsident Förster Försterin ' +
      'Feuerwehrleute Polizisten Passanten Passantin Passant Jugendliche Erwachsene Bewohner Bewohnerin Schulklasse Klassen').forEach(function (x) { PERSONEN.add(x); });
    W.liste(W.daten.vornamenText).forEach(function (x) { PERSONEN.add(x); });
    return PERSONEN;
  }

  var EREIGNIS = ['Unfall', 'Ausflug', 'Schulreise', 'Brand', 'Feuer', 'Fest', 'Turnier', 'Besuch', 'Spiel', 'Match', 'Wettkampf', 'Rennen', 'Sporttag',
    'Konzert', 'Lager', 'Klassenlager', 'Skilager', 'Projekttag', 'Projektwoche', 'Diebstahl', 'Einbruch', 'Zusammenstoss', 'Sturz', 'Theater', 'Aufführung',
    'Vortrag', 'Wanderung', 'Exkursion', 'Gewitter', 'Sturm', 'Überschwemmung', 'Feier', 'Jubiläum', 'Eröffnung', 'Flohmarkt', 'Basar', 'Ereignis', 'Vorfall',
    'Rettung', 'Experiment', 'Versuch', 'Besichtigung', 'Führung', 'Wettbewerb', 'Lauf', 'Schulsilvester', 'Räbeliechtliumzug', 'Umzug', 'Spieltag'];
  var EREIGNIS_VERB = ['passierte', 'passierten', 'geschah', 'ereignete', 'stattfand', 'fand statt', 'fanden statt', 'verunfallte', 'prallte', 'stiess', 'stürzte',
    'brannte', 'gewann', 'gewannen', 'besuchte', 'besuchten', 'feierte', 'feierten', 'unternahm', 'unternahmen', 'reiste', 'reisten', 'wanderte', 'wanderten'];
  var REIHENFOLGE = ['zuerst', 'zunächst', 'danach', 'anschliessend', 'später', 'schliesslich', 'zuletzt', 'nachdem', 'bevor', 'kurz darauf', 'am Schluss',
    'zum Schluss', 'am Ende', 'als Erstes', 'als Nächstes', 'daraufhin', 'währenddessen', 'inzwischen', 'sobald', 'dann', /\b\d{1,2}(?:[.:]\d{2})?\s?Uhr\b/g];
  var GRUND = ['weil', 'deshalb', 'darum', 'denn', 'wegen', 'deswegen', 'aus diesem Grund', 'sodass', 'so dass', 'Grund', 'Ursache', 'dadurch', 'damit'];
  var FOLGEN = ['verletzt', 'verletzte', 'Verletzung', 'Verletzungen', 'Schaden', 'Schäden', 'beschädigt', 'Spital', 'Krankenwagen', 'Ambulanz', 'Folge', 'Folgen',
    'gerettet', 'kaputt', 'Busse', 'Strafe', 'gewonnen', 'gewann', 'verloren', 'Rang', 'Platz', 'Preis', 'Pokal', 'Medaille', 'abgesagt', 'repariert', 'nach Hause',
    'zurück', 'Ende', 'zum Schluss', 'am Schluss', 'schliesslich', 'endete', 'ging zu Ende'];
  var WERTUNG = ['toll', 'tolle', 'tollen', 'super', 'cool', 'coole', 'coolen', 'mega', 'schön', 'schöne', 'schönen', 'schrecklich', 'schreckliche', 'schrecklichen',
    'furchtbar', 'leider', 'zum Glück', 'glücklicherweise', 'hoffentlich', 'ich finde', 'ich fand', 'wir fanden', 'meiner Meinung nach', 'spannend', 'spannende',
    'spannenden', 'lustig', 'lustige', 'lustigen', 'langweilig', 'langweilige', 'blöd', 'blöde', 'doof', 'genial', 'fantastisch', 'wunderbar', 'herrlich',
    'schade', 'gefreut', 'freute', 'freuten', 'enttäuscht', 'peinlich', 'grossartig', 'Spass gemacht', 'machte Spass', 'Spass', 'gefiel',
    'am liebsten', 'am besten', 'das Beste', 'unglaublich', 'krass', 'liebste'];
  var SPANNUNG = ['plötzlich', 'auf einmal', 'mit einem Mal', 'oh nein', 'hilfe', 'wow', 'juhu', 'krach', 'bumm', 'peng', 'zack', 'urplötzlich'];

  /* W-Fragen in einem Bereich finden (auch fuer andere Textsorten und Kompetenzen) */
  function wFragen(a, nurEin) {
    var text = a.text, wer = [], m;
    var P = personen();
    a.woerter.forEach(function (w) {
      if (w.von < nurEin.von || w.bis > nurEin.bis || w.rede) return;
      if (P.has(w.w)) wer.push({ von: w.von, bis: w.bis, wort: w.w });
    });
    TS.finde(a, [/\b(?:Frau|Herr)\s+[A-ZÄÖÜ][a-zäöü]+/g, /\b(?:die\s+)?\d\.?\s?Klasse\b/g, /\bKlasse\s+\d[a-z]?\b/g], nurEin, true).forEach(function (f) { wer.push(f); });
    var wir = TS.finde(a, ['ich', 'wir', 'mein', 'meine', 'unsere', 'unser'], nurEin, true);
    var was = TS.finde(a, EREIGNIS.concat(EREIGNIS_VERB), nurEin, true);
    var wann = TS.finde(a, ZEIT, nurEin, true);
    var wo = [], O = ortsnomen();
    var re = new RegExp(ORT_PRAEP.source, 'g');
    while ((m = re.exec(text))) {
      if (m.index < nurEin.von || m.index >= nurEin.bis || T.inBereich(m.index, a.reden)) continue;
      var n = m[2];
      if (NICHT_ORT.has(n)) continue;
      if (O.has(n) || /(platz|haus|halle|strasse|weg|zimmer|park|wald|see|berg|bahnhof|schule|garten|hof|dorf|stadt|brücke|bad|feld)$/i.test(n) || (/^(in|nach)$/i.test(m[1]) && !P.has(n))) wo.push({ von: m.index, bis: m.index + m[0].length, wort: m[0] });
    }
    return { wer: wer, wir: wir, was: was, wann: wann, wo: wo };
  }
  TS.wFragen = wFragen;
  TS.listen = { WERTUNG: null, SPANNUNG: null, REIHENFOLGE: null, GRUND: null, FOLGEN: null, ZEIT: null };

  function pruefe(ctx) {
    var a = ctx.analyse, text = a.text, ab = TS.abschnitte(a);
    var K = [], marken = [], m;
    var ein = ab.einleitung;

    // 1 Ueberschrift
    var titel = (ctx.titel || '').trim();
    K.push({ key: 'titel', name: 'Überschrift', status: !titel ? 'fehlt' : (/!/.test(titel) || titel.split(/\s+/).length < 2 ? 'teil' : 'ok'),
      text: !titel ? 'Noch keine Überschrift' : (/!/.test(titel) ? 'Ohne Ausrufezeichen ist sie sachlicher' : (titel.split(/\s+/).length < 2 ? 'Etwas genauer?' : '«' + titel + '»')),
      tipp: 'Die Überschrift sagt kurz und sachlich, worum es geht, zum Beispiel «Velounfall auf dem Schulweg» oder «Schulreise auf den Uetliberg».' });

    // 2 Gliederung
    K.push({ key: 'gliederung', name: 'Einleitung, Hauptteil, Schluss', status: ab.anzahl >= 3 ? 'ok' : (ab.anzahl === 2 ? 'teil' : 'fehlt'),
      text: ab.anzahl >= 3 ? ab.anzahl + ' Absätze' : (ab.anzahl === 2 ? 'Erst 2 Absätze' : 'Noch keine Absätze'),
      tipp: 'Beginne für jeden Teil eine neue Zeile (Enter-Taste). Die Einleitung beantwortet die W-Fragen, der Hauptteil erzählt den Ablauf, der Schluss sagt, wie es ausging.' });

    // 3–6 W-Fragen in der Einleitung
    var nurEin = ein.bis > ein.von ? ein : { von: 0, bis: text.length };
    var wf = wFragen(a, nurEin), wer = wf.wer, wir = wf.wir, was = wf.was, wann = wf.wann, wo = wf.wo;
    K.push({ key: 'wer', name: 'Wer?', status: wer.length ? 'ok' : (wir.length ? 'teil' : 'fehlt'),
      text: wer.length ? 'Gefunden in der Einleitung' : (wir.length ? 'Nur «ich» oder «wir»' : 'In der Einleitung nicht gefunden'),
      tipp: 'Nenne in der Einleitung die beteiligten Personen genau: Namen, «die Klasse 6b», «ein Velofahrer» …', funde: wer.length ? wer : wir });
    K.push({ key: 'was', name: 'Was?', status: was.length ? 'ok' : 'selbst', selbst: !was.length,
      text: was.length ? 'Gefunden in der Einleitung' : 'Bitte selbst prüfen', selbstText: 'Ja, in meiner Einleitung steht, was passiert ist.',
      tipp: 'Sag schon in der Einleitung, was passiert ist: ein Unfall, ein Ausflug, ein Fest … Das Programm erkennt nur typische Wörter dafür.', funde: was });
    K.push({ key: 'wann', name: 'Wann?', status: wann.length ? 'ok' : 'fehlt', text: wann.length ? 'Gefunden in der Einleitung' : 'In der Einleitung nicht gefunden',
      tipp: 'Gib die Zeit genau an: «Am Montag, 3. März», «um 10 Uhr», «in der Znünipause».', funde: wann });
    K.push({ key: 'wo', name: 'Wo?', status: wo.length ? 'ok' : 'fehlt', text: wo.length ? 'Gefunden in der Einleitung' : 'In der Einleitung nicht gefunden',
      tipp: 'Sag genau, wo es passiert ist: «auf dem Pausenplatz des Schulhauses Lachenzelg», «an der Kreuzung beim Bahnhof».', funde: wo });

    // 7 Wie? Ablauf im Hauptteil
    var hp = ab.hauptteil.bis > ab.hauptteil.von ? ab.hauptteil : { von: 0, bis: text.length };
    var wie = TS.finde(a, REIHENFOLGE, hp, true);
    K.push({ key: 'wie', name: 'Wie? Ablauf der Reihe nach', status: wie.length >= 2 ? 'ok' : (wie.length ? 'teil' : 'fehlt'),
      text: wie.length >= 2 ? wie.length + ' Wörter für die Reihenfolge' : (wie.length ? 'Erst ein Wort für die Reihenfolge' : 'Keine Wörter für die Reihenfolge'),
      tipp: 'Erzähle im Hauptteil der Reihe nach, was geschah. Wörter wie «zuerst», «danach», «anschliessend», «um 11 Uhr» helfen dabei.', funde: wie });

    // 8 Warum? (freiwillig)
    var warum = TS.finde(a, GRUND, null, true);
    K.push({ key: 'warum', name: 'Warum?', zusatz: true, status: warum.length ? 'ok' : 'fehlt', text: warum.length ? 'Gründe gefunden' : 'Kein Grund gefunden',
      tipp: 'Wenn man es weiss: Warum ist es passiert? Wörter wie «weil», «deshalb», «wegen» zeigen Gründe.', funde: warum });

    // 9 Bewertung erst im Schluss
    var vorSchluss = { von: 0, bis: ab.schluss.von > 0 ? ab.schluss.von : text.length };
    var wertung = TS.finde(a, WERTUNG, vorSchluss, true);
    K.push({ key: 'wertung', name: 'Bewertung erst im Schluss', status: wertung.length ? 'fehlt' : 'ok',
      text: wertung.length ? wertung.length + (wertung.length === 1 ? ' Bewertung' : ' Bewertungen') + ' vor dem Schluss' : 'Einleitung und Hauptteil sind sachlich',
      tipp: 'In Einleitung und Hauptteil steht nur, was passiert ist. Was du davon hältst («toll», «leider», «ich fand»), gehört in den Schluss.',
      funde: wertung.map(function (f) { f.problem = true; return f; }) });
    wertung.forEach(function (f) { marken.push({ von: f.von, bis: f.bis, klasse: 'm-text', art: 'wertung', wort: f.wort }); });

    // 10 Sachlich: keine Spannung, keine Ausrufe
    var spannung = TS.finde(a, SPANNUNG, null, true);
    var ausruf = [];
    var ar = /!+/g;
    while ((m = ar.exec(text))) { if (!T.inBereich(m.index, a.reden)) ausruf.push({ von: m.index, bis: m.index + m[0].length, wort: m[0] }); }
    var sach = spannung.concat(ausruf).sort(function (x, y) { return x.von - y.von; });
    K.push({ key: 'sachlich', name: 'Sachliche Sprache', status: !sach.length ? 'ok' : (sach.length <= 1 ? 'teil' : 'fehlt'),
      text: sach.length ? (sach.length === 1 ? '1 Stelle klingt' : sach.length + ' Stellen klingen') + ' nach Erzählung' : 'Keine Spannungswörter und Ausrufezeichen',
      tipp: 'Ein Bericht informiert, er baut keine Spannung auf. Lass Wörter wie «plötzlich» und Ausrufezeichen weg.', funde: sach.map(function (f) { f.problem = true; return f; }) });
    sach.forEach(function (f) { marken.push({ von: f.von, bis: f.bis, klasse: 'm-text', art: f.wort.charAt(0) === '!' ? 'ausruf' : 'spannung', wort: f.wort }); });

    // 11 Keine woertliche Rede
    K.push({ key: 'rede', name: 'Keine wörtliche Rede', status: a.reden.length ? 'fehlt' : 'ok',
      text: a.reden.length ? a.reden.length + '-mal wörtliche Rede' : 'Keine wörtliche Rede',
      tipp: 'Im Bericht steht keine wörtliche Rede. Statt «Hilfe!», rief er. schreibst du: Er rief um Hilfe.',
      funde: a.reden.map(function (r) { return { von: r.von, bis: r.bis, wort: text.slice(r.von, r.bis), problem: true }; }) });
    a.reden.forEach(function (r) { marken.push({ von: r.von, bis: r.bis, klasse: 'm-text', art: 'rede', wort: text.slice(r.von, r.bis) }); });

    // 12 Zeitform
    var zf = TS.zeitform(a);
    K.push(zf.kriterium);
    zf.marken.forEach(function (x) { marken.push(x); });

    // 13 Schluss
    var schluss = ab.schluss.bis > ab.schluss.von ? ab.schluss : null;
    var fol = schluss ? TS.finde(a, FOLGEN.concat(WERTUNG), schluss, true) : [];
    K.push({ key: 'schluss', name: 'Schluss: Ausgang oder Bewertung', status: !schluss ? 'fehlt' : (fol.length ? 'ok' : 'teil'),
      text: !schluss ? 'Noch kein Schluss' : (fol.length ? 'Gefunden im Schluss' : 'Schluss vorhanden'),
      tipp: 'Im Schluss steht, wie es ausging oder welche Folgen es hatte. Hier darfst du auch sagen, wie du es fandest.', funde: fol });

    var pflicht = K.filter(function (k) { return !k.zusatz; });
    var ok = pflicht.filter(function (k) { return k.status === 'ok' || (k.selbst && ctx.daten['selbst_' + k.key]); }).length;
    return { kriterien: K, marken: marken, abzeichen: ok + '/' + pflicht.length, status: ok + ' von ' + pflicht.length + ' Punkten erfüllt' };
  }

  var TIPPS = {
    wertung: function (m) { return { titel: 'Bericht', html: '«<b>' + W.esc(m.wort) + '</b>» ist eine Bewertung.', hilfe: '<b>Tipp:</b> Im Bericht steht eine Bewertung erst im Schluss. Lass das Wort hier weg oder verschiebe den Gedanken in den Schluss.' }; },
    spannung: function (m) { return { titel: 'Bericht', html: '«<b>' + W.esc(m.wort) + '</b>» baut Spannung auf. Ein Bericht informiert sachlich.', hilfe: '<b>Tipp:</b> Lies den Satz ohne das Wort. Fehlt etwas?' }; },
    ausruf: function () { return { titel: 'Bericht', html: 'Ein Ausrufezeichen klingt aufgeregt. Ein Bericht bleibt ruhig und sachlich.', loesungKnopf: 'Lösung zeigen', loesung: function () { return [{ text: 'Punkt setzen', ersatz: '.' }]; } }; },
    rede: function () { return { titel: 'Bericht', html: 'Im Bericht steht keine wörtliche Rede.', hilfe: '<b>Tipp:</b> Schreib, was gesagt wurde, mit eigenen Worten: Er rief um Hilfe. Sie erklärte, dass …' }; },
    zeit: TS.zeitTipp
  };

  TS.listen = { WERTUNG: WERTUNG, SPANNUNG: SPANNUNG, REIHENFOLGE: REIHENFOLGE, GRUND: GRUND, FOLGEN: FOLGEN, ZEIT: ZEIT };
  TS.personen = personen;

  W.module.registriere({
    id: 'bericht', name: 'Bericht', kuerzel: 'B', gruppe: 'Textsorten', exklusiv: 'textsorte',
    kurz: 'Checkliste für einen Bericht: W-Fragen, Aufbau, sachliche Sprache, Bewertung erst im Schluss, Vergangenheit.',
    einsatz: 'danach',
    einsatzText: 'Die Checkliste kannst du schon beim Schreiben offen haben, damit du weisst, worauf es ankommt. Wirklich prüfen lohnt sich, wenn der Text fertig ist. Schaltest du das Modul später ein, wird der ganze Text sofort geprüft.',
    seitenleiste: 'auto',
    pause: 2000,
    info: {
      so: ['Rechts erscheint eine Checkliste. Sie aktualisiert sich, wenn du eine kurze Pause machst.',
        'Klicke auf einen Punkt: Du siehst einen Tipp und die gefundenen Stellen. Ein Klick auf eine Stelle zeigt sie im Text.',
        'Doppelte Linie im Text: eine Stelle, die nicht zum Bericht passt (Bewertung, Spannung, wörtliche Rede, Gegenwart). Fahre darüber für einen Tipp.',
        'Was das Programm nicht sicher erkennt, prüfst du selbst und hakst es ab.'],
      raster: [
        { kriterium: 'Überschrift', sucht: 'Ein Titel ist eingetragen, hat mindestens zwei Wörter und kein Ausrufezeichen.' },
        { kriterium: 'Einleitung, Hauptteil, Schluss', sucht: 'Mindestens 3 Absätze (neue Zeile mit Enter). Erster Absatz = Einleitung, letzter = Schluss.' },
        { kriterium: 'Wer?', sucht: 'In der Einleitung: Vornamen, Personen (Lehrerin, Velofahrer, Polizei, Klasse 6b, Frau Meier …). Nur «ich/wir» zählt halb.' },
        { kriterium: 'Was?', sucht: 'In der Einleitung: Wörter für Ereignisse (Unfall, Ausflug, Schulreise, Fest, Turnier …) oder «passierte», «fand statt». Sonst selbst abhaken.' },
        { kriterium: 'Wann?', sucht: 'In der Einleitung: Wochentage, Daten, Monate, Uhrzeiten, gestern, am Morgen, in der Pause, in den Ferien …' },
        { kriterium: 'Wo?', sucht: 'In der Einleitung: in/auf/bei/an … + Ort (Pausenplatz, Turnhalle, Strasse, Zürich, Uetliberg …).' },
        { kriterium: 'Wie? Ablauf', sucht: 'Im Hauptteil mindestens 2 Wörter für die Reihenfolge: zuerst, danach, anschliessend, später, schliesslich, um … Uhr.' },
        { kriterium: 'Warum? (freiwillig)', sucht: 'weil, deshalb, darum, denn, wegen, Grund, Ursache …' },
        { kriterium: 'Bewertung erst im Schluss', sucht: 'Vor dem Schluss keine Wertungen wie toll, super, schön, leider, zum Glück, ich finde, lustig, langweilig, hat Spass gemacht …' },
        { kriterium: 'Sachliche Sprache', sucht: 'Keine Spannungswörter (plötzlich, auf einmal, oh nein …) und keine Ausrufezeichen.' },
        { kriterium: 'Keine wörtliche Rede', sucht: 'Keine Anführungszeichen « » oder „ “.' },
        { kriterium: 'Vergangenheit (Präteritum)', sucht: 'Verben ausserhalb der wörtlichen Rede in der Vergangenheit (ging, sagte, war). Gegenwart und Perfekt werden gemeldet.' },
        { kriterium: 'Schluss', sucht: 'Im letzten Absatz Folgen oder Ausgang (verletzt, Spital, gewonnen, nach Hause …) oder eine Bewertung.' }
      ],
      grenzen: 'Das Programm versteht den Inhalt nicht, es sucht typische Wörter. Ein Haken heisst nicht, dass alles stimmt, und ein fehlender Haken kann auch ein Irrtum sein. Lies deinen Bericht selbst durch.'
    },
    pruefe: pruefe,
    tipp: function (m) { return (TIPPS[m.art] || TIPPS.wertung)(m); },
    panel: function (k, r, ctx) { W.module.checkliste(k, this, r.kriterien, ctx); }
  });
})();
