/* Modul Maerchen – Checkliste mit typischen Maerchenmerkmalen */
(function () {
  'use strict';
  var W = window.W, T = W.text, TS = W.textsorte;

  var ANFANG = [/\bes war einmal\b/gi, /\bvor (?:langer|langer, langer|sehr langer|vielen|vielen, vielen|hundert|tausend|hunderten von) (?:Zeit|Jahren)\b/gi,
    /\bin (?:einem|einem fernen|einem weit entfernten|einem kleinen|einem grossen|einem dunklen|einem armen|einem reichen) (?:Land|Königreich|Reich|Dorf|Wald|Schloss)\b/gi,
    /\bvor langer Zeit\b/gi, /\beinst\b/gi, /\bes lebte(?:n)? einmal\b/gi, /\bes begab sich\b/gi];
  var SCHLUSSFORMEL = [/\bwenn sie nicht gestorben sind\b/gi, /\bleben sie (?:noch )?heute\b/gi, /\bbis an ihr(?:es)? (?:seliges )?(?:Lebens)?ende\b/gi,
    /\bbis ans Ende ihrer Tage\b/gi, /\bglücklich bis ans Ende\b/gi, /\bund sie lebten (?:noch lange )?glücklich\b/gi, /\bglücklich und zufrieden\b/gi];
  var GUT = ['Prinz', 'Prinzen', 'Prinzessin', 'König', 'Königin', 'Königssohn', 'Königstochter', 'Fee', 'Feen', 'Müllerstochter', 'Held', 'Heldin', 'Zwerg', 'Zwerge',
    'Schneiderlein', 'Bauernsohn', 'Bauerntochter', 'Jüngste', 'Jüngsten', 'gütig', 'gütige', 'gütigen', 'fleissig', 'fleissige', 'fleissigen', 'tapfer', 'tapfere',
    'tapferen', 'mutig', 'mutige', 'mutigen', 'ehrlich', 'ehrliche', 'brav', 'brave', 'hilfsbereit', 'hilfsbereite', 'weise', 'weisen'];
  var BOESE = ['Hexe', 'Hexen', 'Zauberer', 'Stiefmutter', 'Stiefschwester', 'Stiefschwestern', 'Riese', 'Riesen', 'Drache', 'Drachen', 'Wolf', 'Räuber', 'Kobold',
    'Troll', 'Dieb', 'Monster', 'Ungeheuer', 'böse', 'bösen', 'böser', 'böses', 'neidisch', 'neidische', 'gierig', 'gierige', 'grausam', 'grausame', 'hinterhältig',
    'hinterhältige', 'faul', 'faule', 'eitel', 'eitle', 'gemein', 'gemeine'];
  var ZAUBER = TS.stamm(['zauber', 'Zauber', 'verzauber', 'verwandel', 'verwünsch', 'Fluch', 'verfluch', 'magisch', 'Magie', 'Wunsch', 'Wünsche', 'wünscht',
    'Fee', 'Hexe', 'unsichtbar', 'Wunder', 'erlös', 'Zaubertrank', 'Zauberspruch', 'Zauberstab', 'sprechend', 'Kristall', 'goldene', 'golden']);
  var ZAHLEN = [/\b(?:drei|dreimal|dreien|sieben|siebenmal|zwölf|zwölfmal|dreizehn|hundert|tausend)\b/gi, /\b(?:3|7|12|13|100)\b/g];
  var ORTE = ['Schloss', 'Schlosses', 'Wald', 'Waldes', 'Turm', 'Hütte', 'Königreich', 'Reich', 'Burg', 'Brunnen', 'Mühle', 'Höhle', 'Berg', 'Zauberwald',
    'Palast', 'Kerker', 'Verlies', 'Dorf', 'Land', 'Meer', 'Garten', 'Turmzimmer', 'Hexenhaus', 'Lebkuchenhaus', 'Märchenwald'];
  var MODERN = ['Handy', 'Handys', 'Smartphone', 'Auto', 'Autos', 'Computer', 'Laptop', 'Tablet', 'Internet', 'Polizei', 'Fernseher', 'Fernsehen', 'Bus', 'Zug',
    'Flugzeug', 'Velo', 'YouTube', 'Instagram', 'TikTok', 'WhatsApp', 'Netflix', 'Playstation', 'Nintendo', 'Minecraft', 'Roblox', 'Migros', 'Coop', 'Pizza',
    'Spital', 'Zürich', 'Bern', 'Basel', 'Tram', 'Lift', 'Strom', 'Elektrisch', 'Roboter', 'Rakete'];
  var AUFGABE = TS.stamm(['Aufgabe', 'Prüfung', 'Rätsel', 'rette', 'gerettet', 'befrei', 'erlös', 'besieg', 'Gefahr', 'musste', 'mussten', 'Probe', 'bestand',
    'Abenteuer', 'Kampf', 'kämpft', 'Reise', 'reiste', 'suchte', 'zog aus', 'auszog', 'Mutprobe', 'überlist', 'Schwierigkeit']);
  var GUTES_ENDE = TS.stamm(['glücklich', 'Hochzeit', 'heirat', 'erlöst', 'befreit', 'belohn', 'bestraf', 'lebten', 'zufrieden', 'froh', 'gerettet', 'Fest',
    'gefeiert', 'feierte', 'reich', 'Schatz', 'Königin', 'König', 'wieder zu Hause', 'heim']);

  function pruefe(ctx) {
    var a = ctx.analyse, text = a.text, ab = TS.abschnitte(a);
    var K = [], marken = [];
    var anfangBereich = a.saetze.length ? { von: 0, bis: a.saetze[Math.min(1, a.saetze.length - 1)].bis } : { von: 0, bis: 0 };

    var anf = TS.finde(a, ANFANG, anfangBereich, true);
    K.push({ key: 'anfang', name: 'Märchenanfang', status: anf.length ? 'ok' : 'fehlt', text: anf.length ? '«' + anf[0].wort + '»' : 'Kein typischer Anfang',
      tipp: 'Märchen beginnen oft mit «Es war einmal …», «Vor langer, langer Zeit …» oder «In einem fernen Land …».', funde: anf });

    var gut = TS.finde(a, GUT, null, true), boese = TS.finde(a, BOESE, null, true);
    K.push({ key: 'figuren', name: 'Gute und böse Figuren', status: gut.length && boese.length ? 'ok' : (gut.length || boese.length ? 'teil' : 'fehlt'),
      text: gut.length && boese.length ? 'Beide gefunden' : (gut.length ? 'Gute Figur gefunden, eine böse fehlt' : (boese.length ? 'Böse Figur gefunden, eine gute fehlt' : 'Noch keine typischen Figuren')),
      tipp: 'Im Märchen gibt es Gut und Böse: die fleissige Müllerstochter und die neidische Stiefschwester, den tapferen Prinzen und den Drachen …',
      funde: gut.concat(boese).sort(function (x, y) { return x.von - y.von; }) });

    var zauber = TS.finde(a, ZAUBER, null, false);
    K.push({ key: 'zauber', name: 'Zauber und Wunder', status: zauber.length ? 'ok' : 'fehlt', text: zauber.length ? zauber.length + '-mal gefunden' : 'Noch nichts Wunderbares',
      tipp: 'Im Märchen passieren wunderbare Dinge: Tiere sprechen, jemand wird verzaubert, eine Fee erfüllt drei Wünsche.', funde: zauber });

    var zahlen = TS.finde(a, ZAHLEN, null, false);
    K.push({ key: 'zahlen', name: 'Märchenzahlen', status: zahlen.length ? 'ok' : 'fehlt', text: zahlen.length ? '«' + zahlen[0].wort + '»' + (zahlen.length > 1 ? ' und weitere' : '') : 'Keine Märchenzahl',
      tipp: 'Die Zahlen 3, 7, 12 und 100 kommen in Märchen oft vor: drei Wünsche, sieben Zwerge, zwölf Brüder, hundert Jahre Schlaf.', funde: zahlen });

    var orte = TS.finde(a, ORTE, null, true), modern = TS.finde(a, MODERN, null, false);
    K.push({ key: 'ort', name: 'Ort und Zeit sind unbestimmt', status: modern.length ? (orte.length ? 'teil' : 'fehlt') : (orte.length ? 'ok' : 'teil'),
      text: modern.length ? modern.length + ' Wörter aus der heutigen Zeit' : (orte.length ? 'Typische Orte gefunden' : 'Kein typischer Märchenort'),
      tipp: 'Märchen spielen «irgendwo» und «irgendwann»: im Schloss, im dunklen Wald, in einer Hütte. Handys, Autos oder echte Städte passen nicht dazu.',
      funde: modern.map(function (f) { f.problem = true; return f; }).concat(orte) });
    modern.forEach(function (f) { marken.push({ von: f.von, bis: f.bis, klasse: 'm-text', art: 'modern', wort: f.wort }); });

    var aufgabe = TS.finde(a, AUFGABE, null, true);
    K.push({ key: 'aufgabe', name: 'Aufgabe oder Prüfung', status: aufgabe.length ? 'ok' : 'fehlt', text: aufgabe.length ? 'Gefunden' : 'Noch keine Aufgabe oder Gefahr',
      tipp: 'Die Hauptfigur muss eine schwierige Aufgabe lösen oder eine Gefahr bestehen, oft dreimal hintereinander.', funde: aufgabe });

    var sch = ab.schluss.bis > ab.schluss.von ? ab.schluss : (a.saetze.length ? { von: a.saetze[Math.max(0, a.saetze.length - 2)].von, bis: text.length } : null);
    var ende = sch ? TS.finde(a, GUTES_ENDE, sch, true) : [];
    K.push({ key: 'ende', name: 'Gutes Ende', status: ende.length ? 'ok' : 'fehlt', text: ende.length ? 'Gefunden im Schluss' : 'Im Schluss nicht gefunden',
      tipp: 'Im Märchen siegt das Gute: Die Guten werden belohnt, die Bösen bestraft.', funde: ende });

    var formel = TS.finde(a, SCHLUSSFORMEL, null, true);
    K.push({ key: 'formel', name: 'Märchenschluss', status: formel.length ? 'ok' : 'fehlt', text: formel.length ? '«' + formel[0].wort + '»' : 'Kein typischer Schlusssatz',
      tipp: 'Viele Märchen enden mit «Und wenn sie nicht gestorben sind, dann leben sie noch heute.» oder «… lebten glücklich bis an ihr Lebensende.»', funde: formel });

    K.push({ key: 'gliederung', name: 'Einleitung, Hauptteil, Schluss', status: ab.anzahl >= 3 ? 'ok' : (ab.anzahl === 2 ? 'teil' : 'fehlt'),
      text: ab.anzahl >= 3 ? ab.anzahl + ' Absätze' : (ab.anzahl === 2 ? 'Erst 2 Absätze' : 'Noch keine Absätze'),
      tipp: 'Beginne für jeden Teil eine neue Zeile (Enter-Taste). Einleitung: Wer, wo, wann. Hauptteil: die Aufgabe und das Abenteuer. Schluss: das gute Ende.' });

    var zf = TS.zeitform(a, 'zeit', formel);   // die Schlussformel darf in der Gegenwart stehen
    K.push(zf.kriterium);
    zf.marken.forEach(function (x) { marken.push(x); });

    K.push({ key: 'rede', name: 'Figuren sprechen', zusatz: true, status: a.reden.length ? 'ok' : 'fehlt',
      text: a.reden.length ? a.reden.length + '-mal wörtliche Rede' : 'Noch keine wörtliche Rede',
      tipp: 'Wörtliche Rede macht dein Märchen lebendig, zum Beispiel ein Zauberspruch: «Spieglein, Spieglein an der Wand …»',
      funde: a.reden.map(function (r) { return { von: r.von, bis: r.bis, wort: text.slice(r.von, r.bis) }; }) });

    var pflicht = K.filter(function (k) { return !k.zusatz; });
    var ok = pflicht.filter(function (k) { return k.status === 'ok'; }).length;
    return { kriterien: K, marken: marken, abzeichen: ok + '/' + pflicht.length, status: ok + ' von ' + pflicht.length + ' Punkten erfüllt' };
  }

  W.module.registriere({
    id: 'maerchen', name: 'Märchen', kuerzel: 'M', gruppe: 'Textsorten', exklusiv: 'textsorte',
    kurz: 'Checkliste mit den Merkmalen eines Märchens: Anfang, Gut und Böse, Zauber, Märchenzahlen, gutes Ende …',
    einsatz: 'danach',
    einsatzText: 'Die Checkliste kann dir schon beim Planen und Schreiben zeigen, was in ein Märchen gehört. Am meisten bringt die Prüfung, wenn dein Märchen fertig ist. Schaltest du das Modul später ein, wird der ganze Text sofort geprüft.',
    seitenleiste: 'auto',
    pause: 2000,
    info: {
      so: ['Rechts erscheint eine Checkliste. Sie aktualisiert sich, wenn du eine kurze Pause machst.',
        'Klicke auf einen Punkt: Du siehst einen Tipp und die gefundenen Stellen. Ein Klick auf eine Stelle zeigt sie im Text.',
        'Doppelte Linie im Text: ein Wort aus der heutigen Zeit oder ein Verb in der Gegenwart. Fahre darüber für einen Tipp.'],
      raster: [
        { kriterium: 'Märchenanfang', sucht: 'Im ersten oder zweiten Satz: «Es war einmal», «Vor langer Zeit», «In einem fernen Land», «Einst» …' },
        { kriterium: 'Gute und böse Figuren', sucht: 'Gute: Prinz, Prinzessin, König, Fee, tapfer, fleissig, gütig … Böse: Hexe, Drache, Riese, Wolf, Stiefmutter, böse, neidisch, gierig …' },
        { kriterium: 'Zauber und Wunder', sucht: 'zaubern, verzaubert, verwandelt, Fluch, Wunsch, Fee, magisch, unsichtbar, erlöst, golden …' },
        { kriterium: 'Märchenzahlen', sucht: 'drei, sieben, zwölf, dreizehn, hundert (auch als Ziffer)' },
        { kriterium: 'Ort und Zeit unbestimmt', sucht: 'Typische Orte (Schloss, Wald, Turm, Hütte, Brunnen …). Wörter wie Handy, Auto, Computer oder echte Städte werden gemeldet.' },
        { kriterium: 'Aufgabe oder Prüfung', sucht: 'Aufgabe, Prüfung, Rätsel, retten, befreien, besiegen, Gefahr, musste, Abenteuer …' },
        { kriterium: 'Gutes Ende', sucht: 'Im Schluss: glücklich, Hochzeit, heirateten, erlöst, belohnt, bestraft, Fest …' },
        { kriterium: 'Märchenschluss', sucht: '«Und wenn sie nicht gestorben sind …», «… bis an ihr Lebensende», «lebten glücklich» …' },
        { kriterium: 'Einleitung, Hauptteil, Schluss', sucht: 'Mindestens 3 Absätze (neue Zeile mit Enter).' },
        { kriterium: 'Vergangenheit (Präteritum)', sucht: 'Verben ausserhalb der wörtlichen Rede in der Vergangenheit (ging, rief, war).' },
        { kriterium: 'Figuren sprechen (freiwillig)', sucht: 'Wörtliche Rede in « » oder „ “.' }
      ],
      grenzen: 'Das Programm sucht typische Wörter. Ein Märchen kann auch ohne «Es war einmal» gut sein. Nutze die Checkliste als Hilfe, nicht als Note.'
    },
    pruefe: pruefe,
    tipp: function (m) {
      if (m.art === 'zeit') return TS.zeitTipp(m);
      return { titel: 'Märchen', html: '«<b>' + W.esc(m.wort) + '</b>» gehört in die heutige Zeit.', hilfe: '<b>Tipp:</b> Was gab es früher an seiner Stelle? Statt Auto vielleicht eine Kutsche, statt Handy ein Bote oder ein Zauberspiegel.' };
    },
    panel: function (k, r, ctx) { W.module.checkliste(k, this, r.kriterien, ctx); }
  });
})();
