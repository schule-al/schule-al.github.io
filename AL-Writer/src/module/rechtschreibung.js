/* Modul Rechtschreibung – nutzt den Lektor (Hunspell-Woerterbuch de_CH + Regeln), alles offline */
(function () {
  'use strict';
  var W = window.W;
  var motor = W.lektor;
  var starteMotor = W.lektor.start;

  /* Hilfe zur Selbsthilfe: welche Rechtschreib-Strategien passen? (verraten das Wort nicht) */
  function abstand(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  var REGELN = [
    [function (w) { return w.replace(/^sch([pt])/, 's$1'); }, 'Am Wortanfang hörst du «schp» und «scht», du schreibst aber «sp» und «st» (Spiel, Stein).'],
    [function (w) { return w.replace(/v/g, 'f'); }, 'Manche Wörter mit f-Laut schreibt man mit v (vor, viel, Vogel, Vater).'],
    [function (w) { return w.replace(/ie/g, 'i').replace(/ih/g, 'i'); }, 'Hörst du ein langes i? Dann schreibt man meistens «ie» (Biene, spielen).'],
    [function (w) { return w.replace(/([bdfglmnprt])\1/g, '$1'); }, 'Sprich das Wort langsam. Ist der Vokal davor kurz? Dann folgen oft zwei gleiche Mitlaute (Sonne, Mutter).'],
    [function (w) { return w.replace(/ck/g, 'k').replace(/tz/g, 'z'); }, 'Nach einem kurzen Vokal schreibt man «ck» statt «k» und «tz» statt «z» (Decke, Katze).'],
    [function (w) { return w.replace(/ss/g, 's'); }, 'Ist der Vokal davor kurz? Dann schreibt man oft «ss» (Fluss, essen).'],
    [function (w) { return w.replace(/([aeouäöü])h/g, '$1'); }, 'Manchmal zeigt ein stummes h, dass der Vokal lang ist (fahren, Zahl, Uhr).'],
    [function (w) { return w.replace(/äu/g, 'eu').replace(/ä/g, 'e'); }, 'Gibt es ein verwandtes Wort mit a oder au? Dann schreibt man ä oder äu (Bäume kommt von Baum).'],
    [function (w) { return w.replace(/d\b/g, 't').replace(/b\b/g, 'p').replace(/g\b/g, 'k'); }, 'Verlängere das Wort: Hund – Hunde, Berg – Berge. Dann hörst du den Laut am Ende deutlich.'],
    [function (w) { return w.replace(/ai/g, 'ei').replace(/oi/g, 'eu'); }, 'Hör genau hin: Meistens schreibt man «ei» und «eu», selten «ai».'],
    [function (w) { return w.replace(/dt|th/g, 't'); }, 'Prüfe die Buchstaben t, d und th.']
  ];
  function strategie(falsch, richtig) {
    if (!richtig) return 'Sprich das Wort langsam in Silben und schreib jede Silbe genau. Du kannst es auch im Wörterbuch nachschlagen.';
    var f = falsch.toLowerCase(), r = richtig.toLowerCase();
    if (f === r) return 'Prüfe, ob das Wort gross oder klein geschrieben wird.';
    var d0 = abstand(f, r), tipps = [];
    REGELN.forEach(function (x) { if (tipps.length < 2 && abstand(x[0](f), x[0](r)) < d0) tipps.push(x[1]); });
    if (tipps.length) return tipps.join(' ');
    if (d0 === 1) return 'Da fehlt ein Buchstabe oder einer ist zu viel. Sprich das Wort langsam und zeig auf jeden Buchstaben.';
    return 'Sprich das Wort langsam in Silben und schreib jede Silbe genau. Du kannst es auch im Wörterbuch nachschlagen.';
  }

  W.lektor.strategie = strategie;

  var ART_NAME = { rechtschreibung: 'Rechtschreibung', gross: 'Gross- und Kleinschreibung', klein: 'Gross- und Kleinschreibung', schweiz: 'Rechtschreibung',
    satzzeichen: 'Satzzeichen', leerzeichen: 'Leerzeichen', komma: 'Komma', dass: 'das oder dass', rede: 'Wörtliche Rede', wiederholung: 'Doppeltes Wort',
    laenge: 'Satzlänge', stil: 'Stil', grammatik: 'Grammatik' };

  W.module.registriere({
    id: 'rechtschreibung', name: 'Rechtschreibung', kuerzel: 'Abc', gruppe: 'Sprache',
    kurz: 'Unterstreicht Rechtschreibfehler, Gross- und Kleinschreibung, Satzzeichen und Kommas.',
    einsatz: 'jederzeit',
    einsatzText: 'Das Modul prüft erst, wenn du kurz innehältst. Den Satz, an dem du gerade schreibst, lässt es in Ruhe. Schaltest du es später ein, prüft es sofort den ganzen Text.',
    pause: 900,
    info: {
      so: ['Wellenlinie: wahrscheinlich ein Fehler. Punktlinie: ein Hinweis, prüfe selbst.',
        'Fahre mit der Maus über das Wort (oder tippe mit dem Stift darauf). Zuerst bekommst du einen Tipp, wie du den Fehler selbst findest.',
        'Erst wenn du «Vorschläge zeigen» drückst, siehst du mögliche Lösungen. Ein Klick setzt das Wort ein.',
        'Ein Name oder ein besonderes Wort ist richtig? Wähle «Wort ist richtig». Dann merkt sich dieses Gerät das Wort.'],
      rasterTitel: 'Was geprüft wird',
      raster: [
        { kriterium: 'Rechtschreibung', sucht: 'Jedes Wort wird mit einem Schweizer Wörterbuch verglichen (rund 250 000 Grundwörter, auch zusammengesetzte Wörter). «ß» wird als Fehler gemeldet.' },
        { kriterium: 'Gross- und Kleinschreibung', sucht: 'Satzanfang, Nomen, die klein geschrieben sind, und Wörter wie «Dann» mitten im Satz.' },
        { kriterium: 'Satzzeichen', sucht: 'Punkt, Frage- oder Ausrufezeichen am Satzende, Leerzeichen nach Satzzeichen, Zeichen bei der wörtlichen Rede.' },
        { kriterium: 'Komma', sucht: 'Komma vor dass, weil, obwohl, wenn, ob, sondern … und nach einem Nebensatz am Satzanfang. Unsichere Fälle (Relativsatz, aber) sind Hinweise.' },
        { kriterium: 'das oder dass', sucht: 'Typische Stellen, an denen «dass» stehen müsste.' },
        { kriterium: 'Grammatik', sucht: 'Mit einem Wortformen-Lexikon (126 000 Formen): Begleiter passt zum Nomen (den Katze), Adjektiv-Endung (ein grossen Hund), Fall nach mit, für … (mit den Hund), Verb passt zur Person (wir ging), grösser wie statt grösser als.' },
        { kriterium: 'Regelwerk 2024', sucht: 'Komma vor um … zu, Komma nach dem Datum, kein Apostroph beim Genitiv (Evas Mutter), gestrichene Schreibweisen wie Jogurt, Spagetti, Tunfisch.' },
        { kriterium: 'Stil', sucht: 'Doppelte Wörter, sehr lange Sätze und mehrmals «und dann» in einem Satz.' }
      ],
      grenzen: 'Das Programm versteht den Inhalt nicht. Es findet nicht jeden Fehler, und manchmal markiert es ein richtiges Wort, zum Beispiel einen Namen. Das Wörterbuch wird beim Einschalten geladen, das dauert einige Sekunden.'
    },
    start: starteMotor,
    pruefe: function (ctx) {
      var eigene = ctx.einstellungen.eigeneWoerter || [];
      return Promise.all([
        motor.pruefe(ctx.text, motor.optionen()),
        ctx.titel.trim() ? motor.frage({ typ: 'pruefe', text: ctx.titel, optionen: { minWoerter: 0, erlaubt: eigene } }) : Promise.resolve({ meldungen: [] })
      ]).then(function (r) {
        var marken = [], fehler = 0, hinweise = 0;
        function nimm(m, feld) {
          if (m.allgemein || !(m.bis > m.von)) return;
          if (feld === 'titel' && (m.satzende || m.art === 'laenge' || (m.art === 'gross' && m.von === 0 && false))) return;
          if (m.stufe === 'fehler') fehler++; else hinweise++;
          marken.push({ feld: feld, von: m.von, bis: m.bis, klasse: m.stufe === 'fehler' ? 'm-fehler' : 'm-hinweis', lk: m });
        }
        r[0].meldungen.forEach(function (m) { nimm(m, 'text'); });
        r[1].meldungen.forEach(function (m) { nimm(m, 'titel'); });
        var allg = r[0].meldungen.filter(function (m) { return m.allgemein; }).map(function (m) { return m.text; });
        return { marken: marken, abzeichen: fehler || '', status: (fehler ? fehler + (fehler === 1 ? ' Fehler' : ' Fehler') : 'Keine Fehler gefunden') + (hinweise ? ', ' + hinweise + (hinweise === 1 ? ' Hinweis' : ' Hinweise') : '') + (allg.length ? '. ' + allg.join(' ') : '') };
      });
    },
    tipp: function (marke, ctx) {
      var m = marke.lk;
      var t = { titel: ART_NAME[m.art] || 'Rechtschreibung', text: m.text };
      var vorschlaege = (m.vorschlaege || []).slice();
      if (m.art === 'rechtschreibung' || m.art === 'schweiz') {
        t.hilfe = function () {
          var erste = vorschlaege[0];
          if (erste) return '<b>Tipp:</b> ' + W.esc(strategie(m.wort, erste));
          return motor.frage({ typ: 'vorschlaege', wort: m.wort, max: 6 }).then(function (v) {
            vorschlaege = v || []; return '<b>Tipp:</b> ' + W.esc(strategie(m.wort, vorschlaege[0]));
          });
        };
        t.loesungKnopf = 'Vorschläge zeigen';
        t.loesung = function () {
          var p = vorschlaege.length ? Promise.resolve(vorschlaege) : motor.frage({ typ: 'vorschlaege', wort: m.wort, max: 6 });
          return p.then(function (v) { return (v || []).map(function (w) { return { text: w, ersatz: w }; }); });
        };
        t.aktionen = [{ text: 'Wort ist richtig', fn: function () {
          var e = W.speicher.einstellungen(), l = e.eigeneWoerter || [];
          if (l.indexOf(m.wort) < 0) l.push(m.wort);
          W.speicher.einstellungSetzen('eigeneWoerter', l);
          motor.frage({ typ: 'woerter', liste: [m.wort] }).then(function () { motor.neu(); W.module.allePruefen(true); });
          W.meldung('«' + m.wort + '» wird nicht mehr markiert.');
        } }];
      } else if (m.art === 'gross' && /Nomen/.test(m.text)) {
        t.hilfe = '<b>Probe:</b> Kannst du «der», «die» oder «das» davorsetzen? Dann ist es ein Nomen.';
        t.loesungKnopf = 'Lösung zeigen';
        t.loesung = function () { return vorschlaege.map(function (w) { return { text: w, ersatz: w }; }); };
      } else if (m.art === 'dass') {
        t.text = 'Prüfe hier: «das» oder «dass»?';
        t.hilfe = '<b>Probe:</b> Kannst du «dieses» oder «welches» einsetzen? Dann schreibst du «das». Sonst «dass».';
        t.loesungKnopf = 'Lösung zeigen';
        t.loesung = function () { return vorschlaege.map(function (w) { return { text: w.trim(), ersatz: w }; }); };
      } else if (m.art === 'grammatik' || m.typ) {
        if (m.hilfe) t.hilfe = '<b>Tipp:</b> ' + W.esc(m.hilfe);
        if (vorschlaege.length || m.ersatz != null) {
          t.loesungKnopf = 'Lösung zeigen';
          t.loesung = function () {
            if (m.ersatz != null) return [{ text: m.ersatz.trim() ? '«' + m.ersatz.trim() + '» einsetzen' : 'So einsetzen', ersatz: m.ersatz }];
            return vorschlaege.map(function (w) { return { text: w, ersatz: w }; });
          };
        }
      } else if (vorschlaege.length || m.ersatz != null) {
        t.loesungKnopf = 'Lösung zeigen';
        t.loesung = function () {
          if (m.ersatz != null) return [{ text: m.ersatz.trim() ? '«' + m.ersatz.trim() + '» einsetzen' : 'So einsetzen', ersatz: m.ersatz }];
          return vorschlaege.map(function (w) { return { text: w, ersatz: w }; });
        };
      }
      return t;
    }
  });
})();
