/* Weitere Textsorten-Checklisten: Erzaehlung, Beschreibung, Brief, Anleitung, Fabel, Zusammenfassung, Meinung, Gedicht */
(function () {
  'use strict';
  var W = window.W, T = W.text, TS = W.textsorte;

  var GEFUEHLE = TS.stamm(['Angst', 'ängstlich', 'fürcht', 'Freude', 'freute', 'froh', 'glücklich', 'traurig', 'wütend', 'Wut', 'ärgerte', 'ärgerlich', 'aufgeregt', 'nervös',
    'stolz', 'erleichtert', 'enttäuscht', 'überrascht', 'erschrak', 'erschrocken', 'zitterte', 'zitternd', 'Tränen', 'weinte', 'Gänsehaut', 'mulmig', 'schämte', 'peinlich',
    'neidisch', 'eifersüchtig', 'verzweifelt', 'einsam', 'gelangweilt', 'Langeweile', 'Herz klopfte', 'Herz pochte', 'Herz raste', 'Kloss im Hals', 'Knie zitterten',
    'jubelte', 'strahlte', 'grinste', 'kicherte', 'besorgt', 'unruhig', 'sauer', 'zornig', 'Panik', 'Mut', 'mutig', 'beruhigt', 'begeistert', 'glücklich']);
  var SINNE = {
    hoeren: TS.stamm(['hörte', 'hören', 'Geräusch', 'Knall', 'rauscht', 'knackt', 'quietscht', 'raschelt', 'Stille', 'still', 'laut', 'leise', 'brummt', 'summt', 'klirrt', 'pfiff', 'Lärm', 'krachte', 'polterte', 'flüsterte']),
    riechen: TS.stamm(['roch', 'riecht', 'riechen', 'duftet', 'Duft', 'Geruch', 'stank', 'stinkt', 'Gestank', 'muffig']),
    fuehlen: TS.stamm(['fühlte', 'spürte', 'kalt', 'eisig', 'warm', 'heiss', 'weich', 'rau', 'nass', 'feucht', 'kribbelt', 'kitzelt', 'glatt', 'stachelig', 'klebrig']),
    schmecken: TS.stamm(['schmeckte', 'schmeckt', 'süss', 'sauer', 'salzig', 'bitter', 'lecker', 'köstlich', 'scharf'])
  };
  TS.gefuehle = GEFUEHLE; TS.sinne = SINNE;
  var SPANNUNG = ['plötzlich', 'auf einmal', 'mit einem Mal', 'im selben Moment', 'doch dann', 'gerade als', 'in diesem Moment', 'Stille', 'Schritte', 'knackte', 'knarrte',
    'Herz klopfte', 'stockte', 'erstarrte', 'unheimlich', 'Schatten', 'Schrei', 'schrie', 'zitterte', 'kaum hatte'];
  TS.spannung = SPANNUNG;
  var SCHLUSS = TS.stamm(['nach Hause', 'heim', 'am Ende', 'zum Schluss', 'schliesslich', 'endlich', 'seitdem', 'seither', 'nie vergessen', 'nie mehr', 'glücklich', 'erleichtert',
    'müde', 'froh', 'von da an', 'bis heute', 'zum Glück', 'heute noch', 'Ende']);
  TS.schlussWoerter = SCHLUSS;
  var PLATZHALTER = /^(geschichte|text|aufsatz|titel|ohne titel|meine geschichte|bericht|märchen|brief|test)$/i;

  function titelKriterium(ctx, minWoerter) {
    var t = (ctx.titel || '').trim(), n = t ? t.split(/\s+/).length : 0;
    var ok = t && n >= (minWoerter || 2) && !PLATZHALTER.test(t);
    return { key: 'titel', name: 'Überschrift', status: ok ? 'ok' : (t ? 'teil' : 'fehlt'), text: !t ? 'Noch keine Überschrift' : (ok ? '«' + t + '»' : 'Etwas genauer?'),
      tipp: 'Die Überschrift macht neugierig und passt zum Inhalt, zum Beispiel «Der Fuchs im Schulhaus».' };
  }
  TS.titelKriterium = titelKriterium;
  function gliederung(ab, min) {
    min = min || 3;
    return { key: 'gliederung', name: 'Absätze', status: ab.anzahl >= min ? 'ok' : (ab.anzahl === min - 1 ? 'teil' : 'fehlt'),
      text: ab.anzahl + (ab.anzahl === 1 ? ' Absatz' : ' Absätze'), tipp: 'Beginne für jeden neuen Teil eine neue Zeile (Enter-Taste).' };
  }
  function anteilGegenwart(a) {
    var z = T.zeitformen(a), n = z.jetzt.length + z.frueher.length;
    return { n: n, jetzt: z.jetzt, frueher: z.frueher, anteil: n ? z.jetzt.length / n : 0 };
  }
  function satzMitAdjektiv(a) {
    var r = W.adjektive.analysiere(a), mit = r.saetze.filter(function (S) { return S.hatAdj; }).length;
    return { mit: mit, alle: r.saetze.length, anteil: r.saetze.length ? mit / r.saetze.length : 0 };
  }
  TS.satzMitAdjektiv = satzMitAdjektiv;
  TS.anteilGegenwart = anteilGegenwart;
  function zeilen(text) {
    var r = [], pos = 0;
    text.split('\n').forEach(function (z) { if (z.trim()) r.push({ von: pos, bis: pos + z.length, text: z.trim() }); pos += z.length + 1; });
    return r;
  }

  var SORTEN = [
    { id: 'erzaehlung', name: 'Erzählung', kuerzel: 'E', kurz: 'Checkliste für eine Erlebnis- oder Fantasiegeschichte: Einleitung, Höhepunkt, Gefühle, wörtliche Rede, Schluss.',
      raster: [['Überschrift', 'Titel mit mind. 2 Wörtern, kein Platzhalter.'], ['Einleitung', 'Im ersten Absatz mind. 2 von 3: wer (Name, Person), wo (Ort), wann (Zeit).'],
        ['Höhepunkt', 'Im Hauptteil mind. 1 Spannungswort (auf einmal, plötzlich, Herz klopfte, Stille …).'], ['Gefühle', 'Mind. 1 Gefühlswort.'], ['Wörtliche Rede', 'Mind. 1 Rede in « ».'],
        ['Vergangenheit', 'Verben ausserhalb der Rede im Präteritum.'], ['Schluss', 'Letzter Absatz mit Schlusswort (am Ende, nach Hause, seitdem …).'], ['Absätze', 'Mind. 3 Absätze.']],
      pruefe: function (ctx, a, ab) {
        var K = [titelKriterium(ctx)];
        var ein = ab.einleitung.bis > ab.einleitung.von ? ab.einleitung : { von: 0, bis: a.text.length };
        var wf = TS.wFragen(a, ein);
        var n = (wf.wer.length || wf.wir.length ? 1 : 0) + (wf.wo.length ? 1 : 0) + (wf.wann.length ? 1 : 0);
        K.push({ key: 'einleitung', name: 'Einleitung: wer, wo, wann', status: n >= 2 ? 'ok' : (n === 1 ? 'teil' : 'fehlt'), text: n + ' von 3 gefunden',
          tipp: 'Verrate am Anfang, wer mitspielt, wo und wann die Geschichte spielt.', funde: wf.wer.concat(wf.wir, wf.wo, wf.wann) });
        var hp = ab.hauptteil.bis > ab.hauptteil.von ? ab.hauptteil : { von: 0, bis: a.text.length };
        var sp = TS.finde(a, SPANNUNG, hp, true);
        K.push({ key: 'hoehepunkt', name: 'Höhepunkt mit Spannung', status: sp.length ? 'ok' : 'fehlt', text: sp.length ? sp.length + ' Spannungswörter' : 'Noch keine Spannung', tipp: 'Baue im Hauptteil Spannung auf: Was passiert Unerwartetes? Wie fühlt es sich an?', funde: sp });
        var gf = TS.finde(a, GEFUEHLE, null, false);
        K.push({ key: 'gefuehle', name: 'Gefühle', status: gf.length ? 'ok' : 'fehlt', text: gf.length ? gf.length + ' gefunden' : 'Noch keine Gefühle', tipp: 'Wie fühlen sich die Figuren? Zeig es: «Mein Herz klopfte.»', funde: gf });
        K.push({ key: 'rede', name: 'Wörtliche Rede', status: a.reden.length ? 'ok' : 'fehlt', text: a.reden.length ? a.reden.length + '-mal' : 'Noch keine Rede', tipp: 'Lass die Figuren sprechen: «Wo bist du?», rief Mia.' });
        var zf = TS.zeitform(a); K.push(zf.kriterium);
        var sch = ab.schluss.bis > ab.schluss.von ? TS.finde(a, SCHLUSS, ab.schluss, true) : [];
        K.push({ key: 'schluss', name: 'Schluss', status: ab.anzahl >= 3 && sch.length ? 'ok' : (ab.anzahl >= 3 ? 'teil' : 'fehlt'), text: sch.length ? 'Gefunden' : 'Noch kein klarer Schluss', tipp: 'Wie geht die Geschichte aus? Was denkt oder fühlt die Hauptfigur am Ende?', funde: sch });
        K.push(gliederung(ab));
        return { kriterien: K, marken: zf.marken };
      } },
    { id: 'beschreibung', name: 'Beschreibung', kuerzel: 'Bs', kurz: 'Checkliste für eine Personen- oder Tierbeschreibung: Gegenwart, Reihenfolge, Adjektive, sachlich.',
      raster: [['Überschrift', 'Titel vorhanden.'], ['Gegenwart', 'Mind. 80 % der Verben in der Gegenwart.'], ['Adjektive', 'Mind. die Hälfte der Sätze mit Adjektiv.'],
        ['Reihenfolge', 'Körperteile von oben nach unten (Kopf/Gesicht → Rumpf/Arme → Beine/Füsse).'], ['Keine Handlung', 'Höchstens 2 Verben in der Vergangenheit.'], ['Sachlich', 'Keine Wertungen wie toll, super, doof.'], ['Absätze', 'Mind. 3 Absätze.']],
      pruefe: function (ctx, a, ab) {
        var K = [titelKriterium(ctx, 1)];
        var g = anteilGegenwart(a);
        K.push({ key: 'gegenwart', name: 'Gegenwart', status: g.n >= 3 && g.anteil >= 0.8 ? 'ok' : (g.anteil >= 0.5 ? 'teil' : 'fehlt'), text: g.n ? Math.round(g.anteil * 100) + ' % Gegenwart' : 'Noch keine Verben', tipp: 'Beschreibe in der Gegenwart: Er hat braune Augen. Sie trägt eine Brille.', funde: g.frueher.map(function (f) { f.problem = true; return f; }) });
        var sa = satzMitAdjektiv(a);
        K.push({ key: 'adjektive', name: 'Viele Adjektive', status: sa.alle >= 3 && sa.anteil >= 0.5 ? 'ok' : (sa.anteil >= 0.3 ? 'teil' : 'fehlt'), text: sa.mit + ' von ' + sa.alle + ' Sätzen', tipp: 'Wie genau sieht es aus? Farbe, Form, Grösse, Oberfläche.' });
        var gruppen = [/\b(Kopf|Haare?|Gesicht|Augen?|Nase|Mund|Ohren?|Stirn|Zähne|Bart|Brille|Mähne|Schnauze|Hörner|Fell am Kopf)\b/, /\b(Hals|Schultern?|Arme?|Hände?|Finger|Bauch|Rücken|Brust|Pulli|Pullover|Jacke|T-Shirt|Hemd|Flügel|Körper|Fell)\b/, /\b(Beine?|Knie|Füsse?|Pfoten?|Schuhe?|Hose|Rock|Schwanz|Hufe?|Krallen)\b/];
        var pos = gruppen.map(function (re) { var m = re.exec(a.text); return m ? m.index : -1; });
        var gef = pos.filter(function (p) { return p >= 0; });
        var geordnet = gef.length >= 2 && gef.every(function (p, i) { return i === 0 || p >= gef[i - 1]; });
        K.push({ key: 'reihenfolge', name: 'Von oben nach unten', status: geordnet && gef.length === 3 ? 'ok' : (geordnet ? 'teil' : 'fehlt'), text: gef.length + ' von 3 Körperbereichen, ' + (geordnet ? 'der Reihe nach' : 'Reihenfolge prüfen'), tipp: 'Beginne beim Kopf, dann Oberkörper und Arme, zum Schluss Beine und Füsse.' });
        K.push({ key: 'handlung', name: 'Keine Handlung', status: g.frueher.length <= 2 ? 'ok' : 'fehlt', text: g.frueher.length ? g.frueher.length + ' Verben in der Vergangenheit' : 'Gut', tipp: 'Eine Beschreibung erzählt keine Geschichte. Sie sagt, wie jemand aussieht und ist.' });
        var wert = TS.finde(a, ['toll', 'super', 'mega', 'cool', 'doof', 'blöd', 'hässlich', 'schrecklich', 'ich finde', 'ich mag'], null, true);
        K.push({ key: 'sachlich', name: 'Sachlich', status: wert.length ? 'fehlt' : 'ok', text: wert.length ? wert.length + ' Wertungen' : 'Ohne Wertungen', tipp: 'Beschreibe genau, statt zu werten: statt «tolle Haare» lieber «lange, lockige Haare».', funde: wert.map(function (f) { f.problem = true; return f; }) });
        K.push(gliederung(ab));
        return { kriterien: K, marken: [] };
      } },
    { id: 'brief', name: 'Brief oder E-Mail', kuerzel: 'Br', kurz: 'Checkliste für einen Brief oder eine E-Mail: Ort und Datum, Anrede, Gruss, Name.',
      raster: [['Ort und Datum', 'In den ersten Zeilen ein Datum (11. Dezember 2026 oder 11.12.2026), am besten mit Ort davor.'], ['Anrede mit Komma', 'Zeile beginnt mit Liebe/Lieber/Hallo/Sehr geehrte … und endet mit Komma.'],
        ['Klein weiter', 'Nach der Anrede mit Komma geht es klein weiter (ausser Nomen, Namen und Sie).'], ['Höflichkeitsform', 'Wer «Sehr geehrte» schreibt, schreibt Sie, Ihnen, Ihr gross.'],
        ['Grussformel', 'Am Schluss: Liebe Grüsse, Viele Grüsse, Herzliche Grüsse, Freundliche Grüsse, Bis bald …'], ['Name', 'Letzte Zeile: dein Name.'], ['Absätze', 'Mind. 3 Absätze.']],
      pruefe: function (ctx, a, ab) {
        var Z = zeilen(a.text), K = [];
        var kopf = Z.slice(0, 3).map(function (z) { return z.text; }).join(' ');
        var datum = /\d{1,2}\.\s?(\d{1,2}\.|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)/.test(kopf);
        var ort = /[A-ZÄÖÜ][a-zäöü]+,\s*(den\s+)?\d{1,2}\./.test(kopf);
        K.push({ key: 'datum', name: 'Ort und Datum', status: datum && ort ? 'ok' : (datum ? 'teil' : 'fehlt'), text: datum ? (ort ? 'Gefunden' : 'Datum ohne Ort') : 'Fehlt', tipp: 'Schreib oben rechts Ort und Datum: «Zürich, 11. Dezember 2026».' });
        var ai = -1;
        Z.forEach(function (z, i) { if (ai < 0 && /^(Liebe|Lieber|Liebes|Hallo|Hoi|Sali|Grüezi|Sehr geehrte|Sehr geehrter|Guten Tag)\b/.test(z.text)) ai = i; });
        var anrede = ai >= 0 ? Z[ai].text : '';
        K.push({ key: 'anrede', name: 'Anrede mit Komma', status: ai < 0 ? 'fehlt' : (/,\s*$/.test(anrede) ? 'ok' : 'teil'), text: ai < 0 ? 'Keine Anrede gefunden' : (/,\s*$/.test(anrede) ? '«' + anrede + '»' : 'Komma am Ende fehlt'), tipp: 'Die Anrede steht auf einer eigenen Zeile und endet mit einem Komma: «Liebe Mia,»', funde: ai >= 0 ? [{ von: Z[ai].von, bis: Z[ai].bis, wort: anrede }] : [] });
        var naechste = ai >= 0 ? Z[ai + 1] : null, erstes = naechste ? (naechste.text.match(/^[A-Za-zÀ-ÿ]+/) || [''])[0] : '';
        var kleinOk = !naechste || !/,\s*$/.test(anrede) || !T.istGross(erstes) || /^(Sie|Ihnen|Ihr|Ihre)$/.test(erstes) || (W.adjektive.lex().has(erstes)) || W.daten.vornamenText.indexOf(erstes) >= 0;
        K.push({ key: 'klein', name: 'Nach der Anrede klein weiter', status: !naechste ? 'fehlt' : (kleinOk ? 'ok' : 'fehlt'), text: !naechste ? 'Noch kein Text nach der Anrede' : (kleinOk ? 'Richtig' : '«' + erstes + '» klein schreiben?'), tipp: 'Nach «Liebe Mia,» schreibst du klein weiter: «wie geht es dir?»', funde: naechste && !kleinOk ? [{ von: naechste.von, bis: naechste.von + erstes.length, wort: erstes, problem: true }] : [] });
        var sie = /Sehr geehrte/.test(a.text);
        var kleinSie = sie ? TS.finde(a, [/\bihnen\b/g, /\bihre[nmrs]?\b(?=\s+[A-ZÄÖÜ])/g], null, true) : [];
        K.push({ key: 'hoeflich', name: 'Höflichkeitsform', status: kleinSie.length ? 'fehlt' : 'ok', text: sie ? (kleinSie.length ? 'Sie, Ihnen, Ihr gross schreiben' : 'Richtig') : 'Du-Form', tipp: 'Wenn du jemanden mit «Sie» ansprichst, schreibst du Sie, Ihnen, Ihr gross.', funde: kleinSie.map(function (f) { f.problem = true; return f; }) });
        var fuss = Z.slice(-3).map(function (z) { return z.text; }).join(' ');
        var gruss = /(Liebe|Viele|Herzliche|Freundliche|Beste|Sonnige)\s+Grüsse|Grüsse|Tschüss|Bis bald|Alles Gute|Dein\b|Deine\b|Euer\b|Eure\b/.test(fuss);
        K.push({ key: 'gruss', name: 'Grussformel', status: gruss ? 'ok' : 'fehlt', text: gruss ? 'Gefunden' : 'Fehlt', tipp: 'Schliesse mit einem Gruss: «Liebe Grüsse» oder «Freundliche Grüsse».' });
        var letzte = Z.length ? Z[Z.length - 1].text : '';
        var name = /^[A-ZÄÖÜ][a-zäöüé]+(\s+[A-ZÄÖÜ][a-zäöüé]+)?$/.test(letzte) && !/Grüsse/.test(letzte);
        K.push({ key: 'name', name: 'Name am Schluss', status: name ? 'ok' : 'fehlt', text: name ? '«' + letzte + '»' : 'Fehlt', tipp: 'In die letzte Zeile kommt dein Name.' });
        K.push(gliederung(ab));
        return { kriterien: K, marken: [] };
      } },
    { id: 'anleitung', name: 'Anleitung oder Rezept', kuerzel: 'An', kurz: 'Checkliste für eine Anleitung oder ein Rezept: Material, Schritte, Befehlsform, Gegenwart.',
      raster: [['Überschrift', 'Titel vorhanden.'], ['Material', 'Zeile mit Material, Zutaten, Du brauchst … und eine Liste.'], ['Schritte', 'Mind. 3 nummerierte Zeilen (1. 2. 3.) oder mind. 3 Reihenfolge-Wörter.'],
        ['Befehlsform oder «man»', 'Mind. 2 Sätze in Befehlsform (Nimm, Schneide, Gib …) oder mit «man».'], ['Gegenwart', 'Höchstens 1 Verb in der Vergangenheit.']],
      pruefe: function (ctx, a) {
        var K = [titelKriterium(ctx, 1)], Z = zeilen(a.text);
        var mat = Z.filter(function (z) { return /^(Material|Zutaten|Du brauchst|Ihr braucht|Man braucht|Das brauchst du|Das braucht man)/i.test(z.text); });
        K.push({ key: 'material', name: 'Material oder Zutaten', status: mat.length ? 'ok' : 'fehlt', text: mat.length ? 'Gefunden' : 'Fehlt', tipp: 'Schreib zuerst auf, was man braucht: «Material: Schere, Leim, Papier».' });
        var num = Z.filter(function (z) { return /^\d+[.)]\s/.test(z.text); }).length;
        var reih = TS.finde(a, TS.listen.REIHENFOLGE || [], null, true).length;
        K.push({ key: 'schritte', name: 'Schritte der Reihe nach', status: num >= 3 || reih >= 3 ? 'ok' : (num + reih >= 1 ? 'teil' : 'fehlt'), text: num ? num + ' nummerierte Schritte' : reih + ' Reihenfolge-Wörter', tipp: 'Schreib jeden Schritt auf eine eigene Zeile und nummeriere: 1. 2. 3.' });
        var imp = imperative(a), man = TS.finde(a, ['man'], null, true).length;
        K.push({ key: 'befehl', name: 'Befehlsform oder «man»', status: imp.length + man >= 2 ? 'ok' : (imp.length + man === 1 ? 'teil' : 'fehlt'), text: imp.length + ' Befehle, ' + man + '-mal «man»', tipp: 'Sag genau, was man tun muss: «Schneide das Papier.» oder «Man schneidet das Papier.»', funde: imp });
        var g = anteilGegenwart(a);
        K.push({ key: 'gegenwart', name: 'Gegenwart', status: g.frueher.length <= 1 ? 'ok' : 'fehlt', text: g.frueher.length ? g.frueher.length + ' Verben in der Vergangenheit' : 'Gegenwart', tipp: 'Eine Anleitung steht in der Gegenwart.', funde: g.frueher.map(function (f) { f.problem = true; return f; }) });
        return { kriterien: K, marken: [] };
      } },
    { id: 'fabel', name: 'Fabel', kuerzel: 'Fa', kurz: 'Checkliste für eine Fabel: Tiere mit Eigenschaften, wörtliche Rede, Lehre am Schluss.',
      raster: [['Überschrift', 'Titel vorhanden.'], ['Tiere', 'Mind. 2 verschiedene Tiere.'], ['Eigenschaften', 'Mind. 1 Eigenschaft wie schlau, listig, eitel, gierig, stolz …'], ['Wörtliche Rede', 'Mind. 1 Rede.'],
        ['Lehre', 'Im Schluss: Lehre, Moral, «man sollte», «Wer …» oder ein Sprichwort.'], ['Vergangenheit', 'Verben ausserhalb der Rede im Präteritum.']],
      pruefe: function (ctx, a, ab) {
        var K = [titelKriterium(ctx, 2)], tiere = {}, lex = W.adjektive.lex();
        a.woerter.forEach(function (w) { var e = lex.get(w.w); if (e && e.kat === 'tier') tiere[w.w.replace(/(e|en|n)$/, '')] = w; });
        var anz = Object.keys(tiere).length;
        K.push({ key: 'tiere', name: 'Tiere als Figuren', status: anz >= 2 ? 'ok' : (anz ? 'teil' : 'fehlt'), text: anz + ' Tiere', tipp: 'In einer Fabel spielen Tiere die Hauptrolle, zum Beispiel Fuchs und Rabe.', funde: Object.keys(tiere).map(function (k) { return { von: tiere[k].von, bis: tiere[k].bis, wort: tiere[k].w }; }) });
        var eig = TS.finde(a, TS.stamm(['schlau', 'listig', 'dumm', 'eitel', 'stolz', 'gierig', 'faul', 'fleissig', 'mutig', 'ängstlich', 'hochmütig', 'klug', 'geizig', 'frech', 'neidisch', 'hinterhältig', 'gutmütig', 'weise', 'eingebildet', 'gefrässig']), null, false);
        K.push({ key: 'eigenschaft', name: 'Eigenschaften der Tiere', status: eig.length ? 'ok' : 'fehlt', text: eig.length ? eig.length + ' gefunden' : 'Noch keine', tipp: 'Jedes Tier hat eine typische Eigenschaft: der listige Fuchs, der eitle Rabe.', funde: eig });
        K.push({ key: 'rede', name: 'Wörtliche Rede', status: a.reden.length ? 'ok' : 'fehlt', text: a.reden.length ? a.reden.length + '-mal' : 'Noch keine', tipp: 'Die Tiere sprechen miteinander.' });
        var sch = ab.schluss.bis > ab.schluss.von ? ab.schluss : (a.saetze.length ? { von: a.saetze[a.saetze.length - 1].von, bis: a.text.length } : null);
        var lehre = sch ? TS.finde(a, [/\b(Lehre|Moral|Merke|lernte|gelernt)\b/gi, /\bman sollte\b/gi, /(^|[.!?]\s+|\n)Wer\s/g, /\bHochmut\b/g, /\bLügen haben\b/g], sch, true) : [];
        K.push({ key: 'lehre', name: 'Lehre am Schluss', status: lehre.length ? 'ok' : 'fehlt', text: lehre.length ? 'Gefunden' : 'Noch keine Lehre', tipp: 'Am Schluss steht, was man aus der Fabel lernt: «Die Lehre: Wer andere auslacht, …»', funde: lehre });
        var zf = TS.zeitform(a); K.push(zf.kriterium);
        return { kriterien: K, marken: zf.marken };
      } },
    { id: 'zusammenfassung', name: 'Zusammenfassung', kuerzel: 'Zf', kurz: 'Checkliste für eine Zusammenfassung: Einleitungssatz, Gegenwart, keine Rede, keine Wertung, kurz.',
      raster: [['Einleitungssatz', 'Erster Satz mit «handelt von», «geht es um», «erzählt von» …'], ['Gegenwart', 'Mind. 80 % der Verben in der Gegenwart.'], ['Keine wörtliche Rede', 'Keine Anführungszeichen.'],
        ['Keine Wertung', 'Keine Wörter wie toll, spannend, ich finde.'], ['Kurz', 'Höchstens 250 Wörter (bis 400: teilweise).']],
      pruefe: function (ctx, a) {
        var K = [], s0 = a.saetze[0];
        var ein = s0 && /handelt von|geht es um|erzählt von|berichtet von|In der Geschichte|Im Text|Im Buch|In dem Buch|In dem Text|In der Erzählung/i.test(s0.text);
        K.push({ key: 'einleitung', name: 'Einleitungssatz', status: ein ? 'ok' : 'fehlt', text: ein ? 'Gefunden' : 'Fehlt', tipp: 'Beginne mit einem Satz, worum es geht: «Die Geschichte handelt von …»' });
        var g = anteilGegenwart(a);
        K.push({ key: 'gegenwart', name: 'Gegenwart', status: g.n >= 3 && g.anteil >= 0.8 ? 'ok' : (g.anteil >= 0.5 ? 'teil' : 'fehlt'), text: g.n ? Math.round(g.anteil * 100) + ' % Gegenwart' : 'Noch keine Verben', tipp: 'Eine Zusammenfassung steht in der Gegenwart: Tim findet einen Schatz.', funde: g.frueher.map(function (f) { f.problem = true; return f; }) });
        K.push({ key: 'rede', name: 'Keine wörtliche Rede', status: a.reden.length ? 'fehlt' : 'ok', text: a.reden.length ? a.reden.length + '-mal Rede' : 'Gut', tipp: 'Gib wieder, was gesagt wurde, ohne Anführungszeichen: Tim ruft um Hilfe.' });
        var wert = TS.finde(a, ['toll', 'super', 'spannend', 'langweilig', 'lustig', 'schön', 'ich finde', 'ich fand', 'leider', 'zum Glück'], null, true);
        K.push({ key: 'wertung', name: 'Keine Wertung', status: wert.length ? 'fehlt' : 'ok', text: wert.length ? wert.length + ' Wertungen' : 'Sachlich', tipp: 'Deine Meinung gehört nicht in die Zusammenfassung.', funde: wert.map(function (f) { f.problem = true; return f; }) });
        var n = a.woerter.length;
        K.push({ key: 'kurz', name: 'Kurz', status: n <= 250 ? 'ok' : (n <= 400 ? 'teil' : 'fehlt'), text: n + ' Wörter', tipp: 'Nur das Wichtigste, nicht jede Einzelheit.' });
        return { kriterien: K, marken: [] };
      } },
    { id: 'meinung', name: 'Meinung begründen', kuerzel: 'Me', kurz: 'Checkliste für einen Meinungstext oder Leserbrief: Meinung, Begründungen, Beispiel, Schluss.',
      raster: [['Überschrift', 'Titel vorhanden.'], ['Meinung', 'Ich finde, Ich bin der Meinung, Meiner Meinung nach, Ich bin dafür/dagegen …'], ['Begründungen', 'Mind. 2-mal weil, denn, da, deshalb, darum.'],
        ['Beispiel', 'zum Beispiel, z. B., beispielsweise.'], ['Schluss', 'Letzter Absatz mit Darum, Deshalb, Zusammenfassend, Aus diesen Gründen …'], ['Absätze', 'Mind. 3 Absätze.']],
      pruefe: function (ctx, a, ab) {
        var K = [titelKriterium(ctx)];
        var mei = TS.finde(a, ['ich finde', 'ich bin der Meinung', 'meiner Meinung nach', 'ich denke', 'ich glaube', 'ich bin dafür', 'ich bin dagegen', 'ich meine'], null, true);
        K.push({ key: 'meinung', name: 'Meinung', status: mei.length ? 'ok' : 'fehlt', text: mei.length ? 'Gefunden' : 'Fehlt', tipp: 'Sag klar, was du denkst: «Ich finde, …»', funde: mei });
        var beg = TS.finde(a, ['weil', 'denn', 'da', 'deshalb', 'darum', 'deswegen'], null, true);
        K.push({ key: 'gruende', name: 'Begründungen', status: beg.length >= 2 ? 'ok' : (beg.length ? 'teil' : 'fehlt'), text: beg.length + ' Begründungen', tipp: 'Begründe deine Meinung mindestens zweimal: «…, weil …»', funde: beg });
        var bsp = TS.finde(a, ['zum Beispiel', 'z. B.', 'z.B.', 'beispielsweise'], null, true);
        K.push({ key: 'beispiel', name: 'Beispiel', status: bsp.length ? 'ok' : 'fehlt', text: bsp.length ? 'Gefunden' : 'Fehlt', tipp: 'Ein Beispiel macht deine Begründung stark: «Zum Beispiel …»', funde: bsp });
        var sch = ab.schluss.bis > ab.schluss.von ? TS.finde(a, ['darum', 'deshalb', 'deswegen', 'zusammenfassend', 'aus diesen Gründen', 'schliesslich', 'also', 'zum Schluss'], ab.schluss, true) : [];
        K.push({ key: 'schluss', name: 'Schluss', status: sch.length ? 'ok' : (ab.anzahl >= 3 ? 'teil' : 'fehlt'), text: sch.length ? 'Gefunden' : 'Noch kein Schlusssatz', tipp: 'Fasse am Schluss deine Meinung noch einmal zusammen: «Darum finde ich …»', funde: sch });
        K.push(gliederung(ab));
        return { kriterien: K, marken: [] };
      } },
    { id: 'gedicht', name: 'Elfchen oder Akrostichon', kuerzel: 'G', kurz: 'Prüft die Form: Elfchen (1, 2, 3, 4, 1 Wörter) oder Akrostichon (Anfangsbuchstaben ergeben das Titelwort).',
      raster: [['Form', 'Elfchen: genau 5 Zeilen mit 1, 2, 3, 4 und 1 Wort. Akrostichon: Die Anfangsbuchstaben der Zeilen ergeben das Wort im Titel.'], ['Überschrift', 'Titel vorhanden (1 Wort genügt).']],
      pruefe: function (ctx, a) {
        var Z = zeilen(a.text), zahlen = Z.map(function (z) { return (z.text.match(/[A-Za-zÀ-ÿ0-9]+/g) || []).length; });
        var elf = Z.length === 5 && zahlen.join(',') === '1,2,3,4,1';
        var wort = (ctx.titel || '').replace(/[^A-Za-zÀ-ÿ]/g, '').toLowerCase();
        var anf = Z.map(function (z) { return z.text.replace(/^[^A-Za-zÀ-ÿ]+/, '').charAt(0).toLowerCase(); }).join('');
        var akro = wort.length >= 3 && anf === wort;
        var K = [{ key: 'form', name: 'Form', status: elf || akro ? 'ok' : (Z.length === 5 || (wort && anf.indexOf(wort.slice(0, 3)) === 0) ? 'teil' : 'fehlt'),
          text: elf ? 'Elfchen' : (akro ? 'Akrostichon' : 'Wörter pro Zeile: ' + (zahlen.join(', ') || '–')),
          tipp: 'Elfchen: 1 Wort, 2 Wörter, 3 Wörter, 4 Wörter, 1 Wort. Akrostichon: Die ersten Buchstaben der Zeilen ergeben das Titelwort.' }, titelKriterium(ctx, 1)];
        return { kriterien: K, marken: [] };
      } }
  ];

  /* Befehlsform: Satz beginnt mit einem Verb ohne Subjekt danach (Nimm, Schneide, Gib …) */
  var impSet = null;
  function imperative(a) {
    if (!impSet) {
      impSet = new Set();
      var V = W.daten.verben;
      function dazu(teile) {
        var st = T.verbStamm(teile[0]);
        impSet.add(st); impSet.add(st + 'e');
        var p3 = teile[1];
        if (/[ie]/.test(p3) && p3 !== st + 't' && p3 !== st + 'et') { var e = p3.replace(/e?t$/, ''); if (!/[äö]/.test(e)) impSet.add(e); }
      }
      V.unregel.forEach(function (z) { dazu(z.split(/\s+/)); });
      W.liste(V.regel).forEach(function (inf) { dazu(T.regelTeile(inf)); });
      W.liste('rühre giess schütte füge mische schäle backe koche würze streue lege falte klebe male zeichne miss wiege heize schalte drücke drehe').forEach(function (x) { impSet.add(x); impSet.add(x.replace(/e$/, '')); });
      ['die', 'das', 'der', 'den', 'dem', 'sie', 'er', 'es', 'wir', 'ich', 'du', 'ihr', 'man', 'eine', 'ein', 'mein', 'dein', 'sein', 'kein', 'alle', 'viele', 'sehr', 'ganz'].forEach(function (x) { impSet.delete(x); });
    }
    var r = [];
    a.saetze.forEach(function (s) {
      var m = /^[A-ZÄÖÜ][a-zäöüß]+/.exec(s.text.replace(/^\d+[.)]\s*/, ''));
      if (!m) return;
      var w = m[0].toLowerCase();
      var rest = s.text.replace(/^\d+[.)]\s*/, '').slice(m[0].length).trim().split(/\s+/)[0] || '';
      if (impSet.has(w) && !/^(ich|du|er|sie|es|wir|ihr|man)$/i.test(rest)) {
        var off = s.text.indexOf(m[0]);
        r.push({ von: s.von + off, bis: s.von + off + m[0].length, wort: m[0] });
      }
    });
    return r;
  }
  TS.imperative = imperative;

  SORTEN.forEach(function (S) {
    W.module.registriere({
      id: S.id, name: S.name, kuerzel: S.kuerzel, gruppe: 'Textsorten', exklusiv: 'textsorte',
      kurz: S.kurz, einsatz: 'danach',
      einsatzText: 'Die Checkliste kannst du schon beim Schreiben offen haben, damit du weisst, worauf es ankommt. Wirklich prüfen lohnt sich, wenn der Text fertig ist.',
      seitenleiste: 'auto', pause: 2000,
      info: { so: ['Rechts erscheint eine Checkliste. Sie aktualisiert sich, wenn du eine kurze Pause machst.', 'Klicke auf einen Punkt für einen Tipp und die gefundenen Stellen.'],
        raster: S.raster.map(function (r) { return { kriterium: r[0], sucht: W.esc(r[1]) }; }),
        grenzen: 'Das Programm sucht typische Wörter und Formen. Ob der Text gut ist, beurteilst du selbst oder deine Lehrperson.' },
      pruefe: function (ctx) {
        var a = ctx.analyse, ab = TS.abschnitte(a);
        var r = S.pruefe(ctx, a, ab);
        var pf = r.kriterien.filter(function (k) { return !k.zusatz; });
        var ok = pf.filter(function (k) { return k.status === 'ok'; }).length;
        return { kriterien: r.kriterien, marken: r.marken || [], abzeichen: ok + '/' + pf.length, status: ok + ' von ' + pf.length + ' Punkten erfüllt' };
      },
      tipp: function (m) { return TS.zeitTipp(m); },
      panel: function (k, r, ctx) { W.module.checkliste(k, this, r.kriterien, ctx); }
    });
    W.daten.lehrpersonen[S.id] = {
      ziel: 'Merkmale der Textsorte «' + S.name + '» umsetzen.', einsatz: 'Als Planungshilfe jederzeit, als Prüfung nach dem Schreiben.',
      zaehlung: 'Nur «erfüllt» zählt als Punkt. Für die Kompetenz zählt ein Text als geklappt, wenn mind. 80 % der Punkte erfüllt sind.',
      kriterien: S.raster.map(function (r, i) { return [S.kuerzel + (i + 1), r[0], r[1]]; }),
      grenzen: 'Die Checkliste erkennt typische Wörter und Formen, nicht die Qualität des Inhalts.'
    };
  });
})();
