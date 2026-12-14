/* AL-Writer – Checkliste zur gezogenen Schreibkarte («45 Schreibideen»).
   Die Bedingungen stehen in daten/schreibkarten.js (k: [{t: Art, …}]). Hier wird jede Art geprüft.
   Das Brett, die Karte auf dem Tisch und der Würfel sind in kern/schreibkarten-ui.js. */
(function () {
  'use strict';
  var W = window.W, T = W.text, TS = W.textsorte;
  var SK = W.schreibkarten = W.schreibkarten || {};
  var B = 'A-Za-zÀ-ÖØ-öø-ÿß';

  SK.alle = function () { return (W.daten && W.daten.schreibkarten) || []; };
  SK.karte = function (nr) { return SK.alle().filter(function (k) { return k.nr === nr; })[0] || null; };
  SK.vonDoc = function (doc) { var s = doc && doc.schreibkarte; return s && s.nr ? SK.karte(s.nr) : null; };
  SK.wurf = function (doc) { var s = doc && doc.schreibkarte; return (s && s.wurf) || []; };
  /* Was hat der Würfel ergeben? {text, woerter} oder null */
  SK.wurfErgebnis = function (karte, wurf) {
    if (!karte || !karte.wuerfel || !wurf || wurf.length < karte.wuerfel || wurf.some(function (x) { return !x; })) return null;
    if (karte.wuerfel === 2) { var n = wurf[0] * wurf[1]; return { text: wurf[0] + ' × ' + wurf[1] + ' = ' + n + ' Jahre alt', zahl: n }; }
    var o = karte.wahl && karte.wahl.liste[wurf[0] - 1];
    return o ? { text: karte.wahl.was + ': ' + o[0], wert: o[0], woerter: o[1] } : null;
  };

  // ---------------- Hilfen zum Suchen ----------------
  /* Muster: "Stamm" findet Wörter, die so anfangen; "*stamm" auch in zusammengesetzten Wörtern; "Wort$" nur genau dieses Wort */
  function regexe(liste) {
    return liste.map(function (s) {
      var exakt = /\$$/.test(s), innen = /^\*/.test(s);
      s = s.replace(/^\*/, '').replace(/\$$/, '');
      var esc = s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
      return new RegExp('(?<![' + B + '])(' + (innen ? '[' + B + ']*?' : '') + esc + (exakt ? '' : '[a-zäöüß]*') + ')(?![' + B + '])', 'gi');
    });
  }
  function finde(text, liste, bereich) {
    var r = [];
    regexe(liste).forEach(function (re, i) {
      var m; re.lastIndex = 0;
      while ((m = re.exec(text))) {
        if (!m[1]) { re.lastIndex++; continue; }
        if (bereich && !(m.index >= bereich.von && m.index < bereich.bis)) continue;
        r.push({ von: m.index, bis: m.index + m[1].length, wort: m[1], i: i });
      }
    });
    return r.sort(function (a, b) { return a.von - b.von; });
  }
  SK.finde = finde;
  function woerter(text) {
    var r = [], re = new RegExp('[' + B + ']+', 'g'), m;
    while ((m = re.exec(text))) r.push({ wort: m[0], von: m.index, bis: m.index + m[0].length });
    return r;
  }
  function zeilen(text) {
    var r = [], pos = 0;
    text.split('\n').forEach(function (z) { if (z.trim()) r.push({ von: pos + z.length - z.replace(/^\s+/, '').length, bis: pos + z.replace(/\s+$/, '').length, text: z.trim() }); pos += z.length + 1; });
    return r;
  }
  function norm(s) { return (s || '').toLowerCase().replace(/[«»"„“”'‚‘’.,!?:;…\-–()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function ohneUmlaut(c) { return ({ 'ä': 'a', 'ö': 'o', 'ü': 'u' })[c] || c; }
  function anfang(w) { return ohneUmlaut(w.charAt(0).toLowerCase()); }
  function problem(f) { return { von: f.von, bis: f.bis, wort: f.wort, problem: true }; }
  function stufe(ok, teil) { return ok ? 'ok' : (teil ? 'teil' : 'fehlt'); }
  var ZAHLWORT = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig',
    'einundzwanzig', 'zweiundzwanzig', 'dreiundzwanzig', 'vierundzwanzig', 'fünfundzwanzig', 'sechsundzwanzig', 'siebenundzwanzig', 'achtundzwanzig', 'neunundzwanzig', 'dreissig',
    'einunddreissig', 'zweiunddreissig', 'dreiunddreissig', 'vierunddreissig', 'fünfunddreissig', 'sechsunddreissig'];

  // ---------------- Die Arten von Bedingungen ----------------
  /* Jede Funktion bekommt c = {ctx, a, text, karte, wurf, zeilen} und die Bedingung x, und gibt ein Kriterium zurück. */
  var ART = {
    titel: function (c) { return TS.titelKriterium(c.ctx, 2); },
    saetze: function (c, x) {
      var n = c.a.saetze.length;
      return { name: 'Genau ' + x.n + ' Sätze', status: n === x.n ? 'ok' : stufe(false, Math.abs(n - x.n) <= 2), text: n + (n === 1 ? ' Satz' : ' Sätze'),
        tipp: n > x.n ? 'Du hast ' + (n - x.n) + ' Sätze zu viel. Kannst du zwei Sätze verbinden oder einen streichen?' : 'Zähle deine Sätze. Ein Satz endet mit einem Punkt, Ausrufe- oder Fragezeichen. Die Überschrift zählt nicht.' };
    },
    saetzeMin: function (c, x) {
      var n = c.a.saetze.length;
      return { name: 'Mindestens ' + x.n + ' Sätze', status: stufe(n >= x.n, n >= x.n / 2), text: n + (n === 1 ? ' Satz' : ' Sätze'), tipp: 'Erzähle noch etwas weiter.' };
    },
    zeilen: function (c, x) {
      var n = c.zeilen.length;
      return { name: x.name || 'Genau ' + x.n + ' Zeilen', status: n === x.n ? 'ok' : stufe(false, Math.abs(n - x.n) <= 2), text: n + (n === 1 ? ' Zeile' : ' Zeilen'),
        tipp: x.tipp || 'Jede Zeile beginnt nach einem Enter. Leere Zeilen und die Überschrift zählen nicht.' };
    },
    zeilenMin: function (c, x) {
      var n = c.zeilen.length;
      return { name: 'Gedicht mit mindestens ' + x.n + ' Zeilen', status: stufe(n >= x.n, n >= 2), text: n + (n === 1 ? ' Zeile' : ' Zeilen'),
        tipp: 'Ein Gedicht schreibst du in Zeilen. Drücke nach jeder Zeile die Enter-Taste.' };
    },
    alle: function (c, x) {
      var funde = [], fehlt = [];
      x.gruppen.forEach(function (g, i) { var f = finde(c.text, g); if (f.length) funde = funde.concat(f); else fehlt.push(x.namen ? x.namen[i] : g[0].replace(/^\*|\$$/g, '')); });
      var da = x.gruppen.length - fehlt.length;
      return { name: x.name, status: stufe(!fehlt.length, da >= x.gruppen.length / 2), text: !fehlt.length ? 'Alles da' : 'Fehlt noch: ' + fehlt.join(', '),
        tipp: x.tipp || 'Diese Dinge verlangt deine Karte. Klicke auf ein Wort unten, dann siehst du, wo es steht.', funde: funde };
    },
    wort: function (c, x) {
      var f = finde(c.text + '\n' + (c.ctx.titel || ''), x.muster).filter(function (y) { return y.von < c.text.length; });
      var imTitel = finde(c.ctx.titel || '', x.muster).length;
      return { name: x.name, status: f.length || imTitel ? 'ok' : 'fehlt', text: f.length ? f.length + '-mal gefunden' : (imTitel ? 'In der Überschrift' : 'Noch nicht gefunden'),
        tipp: x.tipp || 'Darum geht es auf deiner Karte. Es sollte im Text vorkommen.', funde: f };
    },
    gefuehl: function (c, x) {
      var f = finde(c.text, x.muster);
      return { name: x.name, status: f.length ? 'ok' : 'teil', text: f.length ? f.length + ' passende Wörter' : 'Noch keine passenden Wörter', selbst: !f.length, selbstText: 'Mein Text ist ' + x.name.toLowerCase() + '.',
        tipp: x.tipp || 'Welche Wörter zeigen die Stimmung? Zum Beispiel: ' + x.muster.slice(0, 4).join(', ') + ' …', funde: f };
    },
    mind: function (c, x) {
      var f = finde(c.text, x.muster), arten = {};
      f.forEach(function (y) { arten[y.wort.toLowerCase()] = 1; });
      var n = Object.keys(arten).length;
      return { name: x.name, status: stufe(n >= x.n, n >= 1), text: n >= x.n ? n + ' gefunden' : n + ' von ' + x.n, tipp: x.tipp || 'Es braucht mindestens ' + x.n + ' verschiedene.', funde: f };
    },
    nicht: function (c, x) {
      var f = finde(c.text + '\n' + (c.ctx.titel || ''), x.muster).filter(function (y) { return y.von < c.text.length; });
      return { name: x.name, status: f.length ? 'fehlt' : (c.woerter >= 10 ? 'ok' : 'teil'), text: f.length ? f.length + '-mal im Text' : 'Kommt nicht vor',
        markiere: true, tipp: 'Dieses Wort ist verboten. Schreib es anders, zum Beispiel mit einem anderen Wort oder einer Umschreibung.', funde: f.map(problem) };
    },
    vergangenheit: function (c) { var z = TS.zeitform(c.a); c.marken = c.marken.concat(z.marken); return z.kriterium; },
    spannung: function (c, x) {
      var f = TS.finde(c.a, TS.spannung, null, true);
      return { name: x.name || 'Spannung', status: f.length ? 'ok' : 'teil', text: f.length ? f.length + ' Spannungswörter' : 'Noch keine Spannung', selbst: !f.length, selbstText: 'Meine Geschichte ist spannend.',
        tipp: 'Baue Spannung auf: Was passiert Unerwartetes? Wörter wie «plötzlich», «auf einmal» oder «mein Herz klopfte» helfen.', funde: f };
    },
    rede: function (c, x) {
      var n = c.a.reden.length, z = x.n || 1;
      return { name: x.name || 'Wörtliche Rede', status: stufe(n >= z, n >= 1), text: n ? n + '-mal' : 'Noch keine Rede', tipp: 'Lass die Figuren sprechen: «Wo bist du?», rief Mia.' };
    },
    schluss: function (c, x) {
      var ab = TS.abschnitte(c.a), f = ab.schluss.bis > ab.schluss.von ? TS.finde(c.a, TS.schlussWoerter, ab.schluss, true) : [];
      var genug = c.a.saetze.length >= 4;
      return { name: x.name || 'Ein Schluss', status: genug && f.length ? 'ok' : 'teil', text: f.length ? 'Gefunden' : 'Noch kein klarer Schluss', selbst: !(genug && f.length), selbstText: 'Meine Geschichte hat einen Schluss.',
        tipp: 'Wie geht es aus? Erzähle am Ende, was passiert ist und wie es den Figuren geht.', funde: f };
    },
    schlussWort: function (c, x) {
      var s = c.a.saetze, b = s.length ? { von: s[Math.max(0, s.length - 2)].von, bis: c.text.length } : { von: 0, bis: 0 };
      var f = finde(c.text, x.muster, b);
      return { name: x.name, status: f.length ? 'ok' : 'fehlt', text: f.length ? 'Steht am Ende' : 'Noch nicht am Ende', tipp: 'Die Karte sagt, wie die Geschichte endet. Das gehört in die letzten Sätze.', funde: f };
    },
    anfang: function (c, x) {
      var soll = norm(x.wert).split(' '), ist = norm(c.text.slice(0, x.wert.length + 40)).split(' '), n = 0;
      while (n < soll.length && ist[n] === soll[n]) n++;
      return { name: 'Der Anfang von der Karte', status: stufe(n === soll.length, n >= soll.length / 2), text: n === soll.length ? 'Passt' : n + ' von ' + soll.length + ' Wörtern',
        tipp: 'Deine Geschichte beginnt genau so: «' + x.wert + ' …»' };
    },
    titelGleich: function (c, x) {
      var soll = norm(x.wert).split(' '), t = norm(c.ctx.titel) + ' ' + norm(c.zeilen.length ? c.zeilen[0].text : '');
      var da = soll.filter(function (w) { return (' ' + t + ' ').indexOf(' ' + w + ' ') >= 0; }).length;
      return { name: 'Titel: «' + x.wert + '»', status: stufe(da === soll.length, da >= soll.length * 0.6), text: da === soll.length ? 'Passt' : da + ' von ' + soll.length + ' Wörtern',
        tipp: 'Schreib den Titel von der Karte in die Überschrift.' };
    },
    wfragen: function (c) {
      var wf = TS.wFragen(c.a, { von: 0, bis: c.text.length });
      var n = (wf.wer.length || wf.wir.length ? 1 : 0) + (wf.wo.length ? 1 : 0) + (wf.wann.length ? 1 : 0);
      return { name: 'Wer, wo, wann', status: stufe(n === 3, n === 2), text: n + ' von 3 gefunden', tipp: 'Eine Zeitungsmeldung verrät gleich am Anfang: Wer? Was? Wo? Wann?', funde: wf.wer.concat(wf.wir, wf.wo, wf.wann) };
    },
    kurz: function (c, x) {
      return { name: 'Kurz (höchstens ' + x.max + ' Wörter)', status: c.woerter <= x.max ? (c.woerter >= 20 ? 'ok' : 'teil') : stufe(false, c.woerter <= x.max * 1.3), text: c.woerter + ' Wörter',
        tipp: c.woerter > x.max ? 'Kürze deinen Text. Was ist wirklich wichtig?' : 'Schreib noch etwas weiter.' };
    },
    anrede: function (c) {
      var z = c.zeilen[0] ? c.zeilen[0].text : '', ok = /^(liebe|lieber|liebes|hallo|hoi|sali|salü|grüezi|grüss dich|sehr geehrte|guten tag|hi|hey)\b/i.test(z);
      return { name: 'Anrede', status: ok ? 'ok' : 'fehlt', text: ok ? z.slice(0, 30) : 'Noch keine Anrede', tipp: 'Ein Brief beginnt mit einer Anrede in der ersten Zeile, zum Beispiel «Liebe Oma,».' };
    },
    gruss: function (c) {
      var ende = c.zeilen.slice(-3).map(function (z) { return z.text; }).join(' '), ok = /(grüsse|gruss|grüessli|dein|deine|euer|eure|tschüss|bis bald|umarmung|herzlich)/i.test(ende);
      return { name: 'Gruss und Name', status: ok ? 'ok' : 'fehlt', text: ok ? 'Gefunden' : 'Noch kein Gruss', tipp: 'Am Schluss stehen ein Gruss und dein Name, zum Beispiel «Liebe Grüsse, Lena».' };
    },
    maerchenanfang: function (c) {
      var ok = /(es war einmal|vor langer zeit|vor vielen|vor hundert|vor tausend|in einem fernen|einst )/i.test(c.text.slice(0, 250));
      return { name: 'Märchenanfang', status: ok ? 'ok' : 'teil', text: ok ? 'Gefunden' : 'Noch kein typischer Anfang', tipp: 'Märchen beginnen oft mit «Es war einmal …» oder «Vor langer Zeit …».' };
    },
    ohneBuchstabe: function (c, x) {
      var f = c.wl.filter(function (w) { return w.wort.toLowerCase().indexOf(x.b) >= 0; });
      return { name: 'Kein «' + x.b.toUpperCase() + '» im Gedicht', status: f.length ? stufe(false, f.length <= 2) : (c.wl.length >= 8 ? 'ok' : 'teil'),
        text: f.length ? f.length + (f.length === 1 ? ' Wort hat' : ' Wörter haben') + ' ein ' + x.b.toUpperCase() : 'Kein ' + x.b.toUpperCase() + ' gefunden',
        markiere: true, tipp: 'Suche für diese Wörter ein anderes Wort ohne ' + x.b.toUpperCase() + '. Aus «Nacht» wird vielleicht «dunkle Zeit».', funde: f.map(problem) };
    },
    alleAnfang: function (c, x) {
      var f = c.wl.filter(function (w) { return anfang(w.wort) !== x.b; });
      return { name: 'Alle Wörter beginnen mit ' + x.b.toUpperCase(), status: f.length ? stufe(false, f.length <= 2) : (c.wl.length >= 8 ? 'ok' : 'teil'),
        text: f.length ? f.length + (f.length === 1 ? ' Wort passt' : ' Wörter passen') + ' noch nicht' : 'Alle ' + c.wl.length + ' Wörter passen',
        markiere: true, tipp: 'Jedes Wort beginnt mit ' + x.b.toUpperCase() + ', auch «mit», «macht» oder «mein». Die markierten Wörter passen noch nicht.', funde: f.map(problem) };
    },
    keinAnfang: function (c, x) {
      var f = c.wl.filter(function (w) { return anfang(w.wort) === x.b; });
      return { name: 'Kein Wort beginnt mit ' + x.b.toUpperCase(), status: f.length ? stufe(false, f.length <= 2) : (c.wl.length >= 10 ? 'ok' : 'teil'),
        text: f.length ? f.length + (f.length === 1 ? ' Wort beginnt' : ' Wörter beginnen') + ' mit ' + x.b.toUpperCase() : 'Kein Wort mit ' + x.b.toUpperCase(),
        markiere: true, tipp: 'Auch Biber und Brille beginnen mit B. Wie kannst du sie anders nennen? Zum Beispiel «Nagetier mit breitem Schwanz».', funde: f.map(problem) };
    },
    alleEnthalten: function (c, x) {
      var f = c.wl.filter(function (w) { var l = w.wort.toLowerCase(); return !x.b.some(function (b) { return l.indexOf(b) >= 0; }); });
      var bs = x.b.map(function (b) { return b.toUpperCase(); }).join(' oder ');
      return { name: 'Jedes Wort hat ein ' + bs, status: f.length ? stufe(false, f.length <= 2) : (c.wl.length >= 8 ? 'ok' : 'teil'),
        text: f.length ? f.length + (f.length === 1 ? ' Wort hat' : ' Wörter haben') + ' kein ' + bs : 'Alle Wörter passen',
        markiere: true, tipp: 'Bei diesen Wörtern fehlt ein ' + bs + '. Findest du ein Wort, das passt?', funde: f.map(problem) };
    },
    abnehmend: function (c) {
      var z = c.zeilen.map(function (l) { return { l: l, n: woerter(l.text).length }; }), falsch = [];
      for (var i = 1; i < z.length; i++) if (z[i].n !== z[i - 1].n - 1) falsch.push(z[i].l);
      var zahlen = z.map(function (x) { return x.n; }).join(', ');
      return { name: 'Jede Zeile ein Wort weniger', status: z.length < 3 ? 'teil' : stufe(!falsch.length, falsch.length === 1), text: z.length ? 'Wörter pro Zeile: ' + zahlen : 'Noch keine Zeilen',
        tipp: 'Zum Beispiel: 1. Zeile 5 Wörter, 2. Zeile 4 Wörter, 3. Zeile 3 Wörter … bis zum Schluss nur noch 1 Wort.',
        funde: falsch.map(function (l) { return { von: l.von, bis: l.bis, wort: l.text, problem: true }; }) };
    },
    jederSatz: function (c, x) {
      var re = regexe(x.muster)[0], ohne = c.a.saetze.filter(function (s) { re.lastIndex = 0; return !re.test(s.text); });
      var n = c.a.saetze.length;
      return { name: '«' + x.wort + '» in jedem Satz', status: !n ? 'fehlt' : stufe(!ohne.length, ohne.length <= n / 2), text: n ? (n - ohne.length) + ' von ' + n + ' Sätzen' : 'Noch keine Sätze',
        tipp: 'In jedem Satz kommt «' + x.wort + '» vor, auch als «blaue», «blauen» oder «hellblau».',
        funde: ohne.map(function (s) { return { von: s.von, bis: s.bis, wort: s.text, problem: true }; }) };
    },
    anfuehrung: function (c, x) {
      var re = /[«„"“‹]([^«»„"“”‹›\n]{1,80})[»“"”›]/g, m, f = [];
      while ((m = re.exec(c.text))) f.push({ von: m.index, bis: m.index + m[0].length, wort: m[1] });
      return { name: x.name, status: stufe(f.length >= x.n, f.length >= x.n / 2), text: f.length + ' von ' + x.n, tipp: x.tipp, funde: f };
    },
    zusammengesetzt: function (c, x) {
      var f = [];
      c.zeilen.forEach(function (z) { woerter(z.text).forEach(function (w) { if (/^[A-ZÄÖÜ]/.test(w.wort) && w.wort.length >= 9) f.push({ von: z.von + w.von, bis: z.von + w.bis, wort: w.wort }); }); });
      return { name: 'Wörter aus mindestens 2 Nomen', status: stufe(f.length >= x.n, f.length >= x.n / 2), text: f.length + ' lange Nomen', selbst: f.length < x.n, selbstText: 'Jedes Wort besteht aus mindestens 2 Nomen.',
        tipp: 'Setze Nomen zusammen: Socke + Pudding + Glas = Sockenpuddingglas.', funde: f };
    },
    aufzaehlung: function (c, x) {
      var liste = c.zeilen.filter(function (z) { return /^(\d+[.):]|[-•*–])\s*/.test(z.text); }).length;
      var ord = (c.text.match(/\b(erstens|zweitens|drittens|viertens|fünftens|sechstens|siebtens|achtens|neuntens|zehntens)\b/gi) || []).length;
      var n = Math.max(liste, ord, c.zeilen.length >= 3 ? c.zeilen.length - (c.zeilen.length > x.n ? 1 : 0) : 0);
      return { name: x.name, status: stufe(n >= x.n, n >= x.n / 2), text: n + ' von ' + x.n, selbst: n < x.n, selbstText: 'Ich habe ' + x.n + ' Dinge aufgeschrieben.',
        tipp: 'Schreib jedes Ding auf eine neue Zeile oder nummeriere: 1. … 2. … 3. …' };
    },
    ich: function (c, x) {
      var n = (c.text.match(/(?<![A-Za-zäöüß])(ich|mich|mir|mein|meine|meinen|meinem|meiner)(?![A-Za-zäöüß])/gi) || []).length;
      return { name: x.name || 'Du schreibst von dir (ich)', status: stufe(n >= 3, n >= 1), text: n + '-mal ich, mich, mir, mein', tipp: 'Schreib aus deiner Sicht: «Ich setze mich ein für …, weil …»' };
    },
    absaetze: function (c, x) {
      var n = c.zeilen.length;
      return { name: x.name, status: stufe(n >= x.n, n >= 2), text: n + (n === 1 ? ' Absatz' : ' Absätze'), tipp: x.tipp };
    },
    tagebuch: function (c) {
      var start = c.zeilen.slice(0, 2).map(function (z) { return z.text; }).join(' ');
      var ok = /(liebes tagebuch|\d{1,2}\.\s?\d{1,2}\.|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|heute)/i.test(start);
      return { name: 'Wie ein Tagebuch', status: ok ? 'ok' : 'teil', text: ok ? 'Tagebuch-Anfang gefunden' : 'Noch kein Tagebuch-Anfang', selbst: !ok, selbstText: 'Mein Text klingt wie ein Tagebuch.',
        tipp: 'Ein Tagebuch beginnt oft mit dem Datum oder mit «Liebes Tagebuch».' };
    },
    selbst: function (c, x) { return { name: x.name, status: 'selbst', text: 'Selbst abhaken', selbst: true, selbstText: x.text, tipp: 'Das kann das Programm nicht prüfen. Lies deinen Text und hake selbst ab.' }; },
    wurf: function (c) {
      var k = c.karte, e = SK.wurfErgebnis(k, c.wurf);
      if (!e) return { name: k.wahl.was + ' gewürfelt', status: 'fehlt', text: 'Noch nicht gewürfelt', tipp: 'Klicke auf den Würfel neben deiner Karte.' };
      var f = finde(c.text + '\n' + (c.ctx.titel || ''), e.woerter).filter(function (y) { return y.von < c.text.length; });
      if (k.wahl.selbst) {
        return { name: 'Die Geschichte ist ' + e.wert, status: f.length >= 2 ? 'ok' : 'teil', text: f.length ? f.length + ' passende Wörter' : 'Gewürfelt: ' + e.wert, selbst: f.length < 2,
          selbstText: 'Meine Geschichte ist ' + e.wert + '.', tipp: 'Der Würfel hat «' + e.wert + '» bestimmt. Welche Wörter machen deine Geschichte ' + e.wert + '?', funde: f };
      }
      return { name: e.text, status: f.length ? 'ok' : 'fehlt', text: f.length ? 'Kommt vor' : 'Kommt noch nicht vor', tipp: 'Der Würfel hat bestimmt: ' + e.wert + '. Das gehört in deine Geschichte.', funde: f };
    },
    alter: function (c) {
      var e = SK.wurfErgebnis(c.karte, c.wurf);
      if (!e) return { name: 'Alter erwürfelt', status: 'fehlt', text: 'Noch nicht gewürfelt', tipp: 'Klicke zweimal auf die Würfel neben deiner Karte und multipliziere die Zahlen.' };
      var liste = [String(e.zahl) + '$'].concat(ZAHLWORT[e.zahl] ? [ZAHLWORT[e.zahl] + '$', ZAHLWORT[e.zahl] + 'jährig'] : []);
      var f = finde(c.text, liste);
      return { name: 'Die Person ist ' + e.zahl + ' Jahre alt', status: f.length ? 'ok' : 'fehlt', text: f.length ? 'Kommt vor' : 'Das Alter fehlt noch', tipp: e.text + '. Schreib das Alter in deinen Text.', funde: f };
    },
    name: function (c) {
      var vorname = ((W.profil && W.profil.name && W.profil.name()) || '').trim().split(/\s+/)[0].replace(/[^A-Za-zÀ-ÿ]/g, '');
      var z = c.zeilen.map(function (l) {
        var t = l.text.replace(/^[A-Za-zÄÖÜäöü]\s*[:.)\-–]\s*/, ''), off = l.text.length - t.length, ws = woerter(t);
        return { l: l, ws: ws, off: off, a: ws.length ? anfang(ws[0].wort) : '' };
      }).filter(function (x) { return x.ws.length; });
      var K = [];
      if (vorname) {
        var bs = vorname.toLowerCase().split('').map(ohneUmlaut), da = 0;
        bs.forEach(function (b, i) { if (z[i] && z[i].a === b) da++; });
        K.push({ key: 'name', name: 'Ein Satz zu jedem Buchstaben von ' + vorname, status: stufe(da === bs.length, da >= bs.length / 2), text: da + ' von ' + bs.length,
          tipp: 'Schreib für jeden Buchstaben deines Vornamens eine Zeile, der Reihe nach. Heisst du nicht ' + vorname + '? Dann zählt dein richtiger Name.', selbst: da < bs.length, selbstText: 'Ich habe zu jedem Buchstaben meines Vornamens einen Satz.' });
      } else {
        K.push({ key: 'name', name: 'Ein Satz zu jedem Buchstaben', status: stufe(z.length >= 3, z.length >= 1), text: z.length + ' Zeilen', tipp: 'Schreib für jeden Buchstaben deines Vornamens eine Zeile.' });
      }
      var falsch = [];
      z.forEach(function (x) { x.ws.forEach(function (w) { if (anfang(w.wort) !== x.a) falsch.push({ von: x.l.von + x.off + w.von, bis: x.l.von + x.off + w.bis, wort: w.wort, problem: true }); }); });
      K.push({ key: 'gleich', name: 'Alle Wörter einer Zeile beginnen gleich', status: !z.length ? 'fehlt' : stufe(!falsch.length, falsch.length <= 3), text: falsch.length ? falsch.length + ' Wörter passen noch nicht' : 'Alles passt',
        markiere: true, tipp: 'Beispiel L: «Lachend lesen Lamas lauter lustige Lieblingswitze.» Auch kleine Wörter wie «und» müssen passen.', funde: falsch });
      return K;
    }
  };

  /* Alle Kriterien einer Karte */
  SK.pruefe = function (ctx, karte) {
    var text = ctx.text, a = ctx.analyse;
    var c = { ctx: ctx, a: a, text: text, karte: karte, wurf: SK.wurf(ctx.doc), zeilen: zeilen(text), marken: [],
      woerter: a.woerter.filter(function (w) { return !w.zahl; }).length, wl: woerter(text) };
    var K = [];
    karte.k.forEach(function (x, i) {
      var r = ART[x.t] ? ART[x.t](c, x) : null;
      (Array.isArray(r) ? r : r ? [r] : []).forEach(function (k, j) { k.key = k.key ? 'k' + i + k.key : 'k' + i + (j ? '_' + j : '') + x.t; K.push(k); });
    });
    // Markierungen für verbotene Buchstaben und Wörter direkt im Text
    K.forEach(function (k) {
      if (!k.markiere) return;
      (k.funde || []).forEach(function (f) { if (f.problem && f.bis - f.von < 40) c.marken.push({ von: f.von, bis: f.bis, klasse: 'm-regel', art: 'karte', wort: f.wort, text: k.name, tipp: k.tipp }); });
    });
    return { kriterien: K, marken: c.marken };
  };

  W.module.registriere({
    id: 'schreibkarte', name: 'Schreibkarte', kuerzel: 'SK', gruppe: 'Textsorten', exklusiv: 'textsorte',
    kurz: 'Zieh eine Karte mit einer Schreibidee. Die Checkliste zeigt, was die Karte verlangt.',
    einsatz: 'jederzeit', einsatzText: 'Die Checkliste zeigt dir von Anfang an, was deine Karte verlangt.',
    seitenleiste: 'auto', pause: 1500,
    info: { so: ['Du nimmst eine Karte vom Kartenbrett. Sie liegt dann unten rechts auf deinem Tisch.', 'Rechts siehst du, was die Karte verlangt. Manche Punkte musst du selbst abhaken.', 'Braucht die Karte einen Würfel, liegt er neben der Karte. Klicke darauf, um zu würfeln.'],
      raster: [{ kriterium: 'Je nach Karte', sucht: 'Anzahl Sätze oder Zeilen, verlangte Wörter, verbotene Wörter oder Buchstaben, Titel, Anfang oder Ende, Würfelergebnis, Zeitform.' }],
      grenzen: 'Das Programm prüft die Form (Wörter, Zeilen, Buchstaben). Ob die Idee gut umgesetzt ist, beurteilst du selbst oder deine Lehrperson.' },
    pruefe: function (ctx) {
      var karte = SK.vonDoc(ctx.doc);
      if (!karte) return { kriterien: [], marken: [], abzeichen: '', status: 'Noch keine Karte' };
      var r = SK.pruefe(ctx, karte);
      var pf = r.kriterien.filter(function (k) { return !k.zusatz; });
      var ok = pf.filter(function (k) { return k.status === 'ok' || (k.selbst && ctx.daten['selbst_' + k.key]); }).length;
      return { kriterien: r.kriterien, marken: r.marken, abzeichen: ok + '/' + pf.length, status: ok + ' von ' + pf.length + ' Punkten erfüllt' };
    },
    tipp: function (m) {
      if (m.art === 'zeit') return TS.zeitTipp(m);
      return { titel: 'Schreibkarte', html: '«<b>' + W.esc(m.wort) + '</b>» passt nicht zur Karte: ' + W.esc(m.text) + '.', hilfe: m.tipp ? W.esc(m.tipp) : '' };
    },
    panel: function (k, r, ctx) {
      var karte = SK.vonDoc(ctx.doc), def = this;
      if (!karte) {
        var zu = SK.vorhanden && SK.vorhanden() && !SK.frei();
        k.innerHTML = '<h3><span class="mini-taste">SK</span>Schreibkarte</h3><p class="sl-unter">' + (zu ? 'Die Schreibkarten sind noch nicht freigeschaltet.' : 'Du hast noch keine Karte genommen.') + '</p>';
        var b = W.el('button', { class: 'knopf klein' }, zu ? 'Freischalten' : 'Zum Kartenbrett');
        b.addEventListener('click', function () { if (zu) SK.freischalten(SK.brett); else if (SK.brett) SK.brett(); });
        k.appendChild(b);
        return;
      }
      W.module.checkliste(k, def, r.kriterien, ctx, 'Karte ' + karte.nr + ': ' + W.esc(karte.name) + '. ');
      var kopf = W.el('div', { class: 'sk-sl-karte' });
      var bild = SK.bild ? SK.bild(karte.nr) : '';
      var e = SK.wurfErgebnis(karte, SK.wurf(ctx.doc));
      kopf.innerHTML = (bild ? '<img alt="" src="' + bild + '">' : '') + '<div><p>' + W.esc(karte.text) + '</p>' +
        (karte.wuerfel ? '<p class="sk-sl-wurf">' + (e ? 'Gewürfelt: ' + W.esc(e.text) : 'Noch nicht gewürfelt') + '</p>' : '') + '</div>';
      kopf.title = 'Karte gross ansehen';
      kopf.addEventListener('click', function () { if (SK.ansehen) SK.ansehen(); });
      k.insertBefore(kopf, k.querySelector('.fortschritt').nextSibling);
    }
  });
  /* Kurzbeschreibung der Bedingungen einer Karte (für Lehrpersonen) */
  function beschreibe(k) {
    var B = { titel: 'Überschrift', vergangenheit: 'Präteritum', spannung: 'Spannungswörter oder selbst abhaken', schluss: 'Schluss', wfragen: 'wer, wo, wann', anrede: 'Anrede', gruss: 'Gruss und Name',
      maerchenanfang: 'Märchenanfang', tagebuch: 'Tagebuch-Anfang (Datum oder «Liebes Tagebuch»)', abnehmend: 'jede Zeile ein Wort weniger', anfang: 'Anfang wörtlich wie auf der Karte',
      wurf: 'Würfelergebnis kommt im Text vor', alter: 'erwürfeltes Alter (Produkt) kommt vor', name: 'eine Zeile pro Buchstabe des Vornamens, alle Wörter einer Zeile mit gleichem Anfangsbuchstaben',
      ich: 'Ich-Form', zusammengesetzt: 'zusammengesetzte Nomen (ab 9 Buchstaben)' };
    return k.k.map(function (x) {
      if (B[x.t] && x.t !== 'wurf') return B[x.t];
      switch (x.t) {
        case 'wurf': return k.wahl && k.wahl.selbst ? 'erwürfelte Stimmung (Wörter oder selbst abhaken)' : B.wurf;
        case 'saetze': return 'genau ' + x.n + ' Sätze';
        case 'saetzeMin': return 'mind. ' + x.n + ' Sätze';
        case 'zeilen': return 'genau ' + x.n + ' Zeilen';
        case 'zeilenMin': return 'mind. ' + x.n + ' Zeilen';
        case 'alle': return 'kommt vor: ' + (x.namen || x.gruppen.map(function (g) { return g[0].replace(/^\*|\$$/g, ''); })).join(', ');
        case 'titelGleich': return 'Titel «' + x.wert + '»';
        case 'kurz': return 'höchstens ' + x.max + ' Wörter';
        case 'ohneBuchstabe': return 'kein ' + x.b.toUpperCase();
        case 'alleAnfang': return 'alle Wörter beginnen mit ' + x.b.toUpperCase();
        case 'keinAnfang': return 'kein Wort beginnt mit ' + x.b.toUpperCase();
        case 'alleEnthalten': return 'jedes Wort enthält ' + x.b.map(function (b) { return b.toUpperCase(); }).join(' oder ');
        case 'jederSatz': return '«' + x.wort + '» in jedem Satz';
        case 'rede': return x.n ? 'mind. ' + x.n + ' Reden' : 'wörtliche Rede';
        case 'selbst': return x.name + ' (selbst abhaken)';
        default: return x.name || x.t;
      }
    }).join('; ');
  }
  W.daten.lehrpersonen.schreibkarte = {
    ziel: 'Eine Schreibidee von einer Schreibkarte umsetzen und die Bedingungen der Karte einhalten.', einsatz: 'Über «Neuer Text» und dann «Schreibkarten». Das Kind wählt eine Karte auf dem Kartenbrett.',
    zaehlung: 'Pro Karte 2 bis 5 Punkte: Form (Anzahl Sätze oder Zeilen, Titel, Anfang, Ende), verlangte und verbotene Wörter oder Buchstaben, Würfelergebnis. Was das Programm nicht prüfen kann, hakt das Kind selbst ab. Für die Kompetenzen zählt der Text wie eine Geschichte, ein Gedicht, ein Brief oder ein Bericht, je nach Karte. Die Textsorten-Kompetenzen (D8 bis D17) zählen bei Schreibkarten nicht.',
    grenzen: 'Die Karten stammen aus «45 Schreibideen» (IQES online). Sie sind verschlüsselt in der App und erscheinen erst, wenn die Lehrperson sie mit ihrem Passwort freischaltet (auf dem Gerät des Kindes oder in der Lehrer-App unter «Hilfen freigeben»). Das Programm prüft die Form, nicht die Qualität der Idee.'
  };
  Object.defineProperty(W.daten.lehrpersonen.schreibkarte, 'kriterien', { enumerable: true, get: function () {
    return SK.alle().length ? SK.alle().map(function (k) { return ['K' + k.nr, k.name, beschreibe(k)]; })
      : [['–', 'Noch nicht freigeschaltet', 'Die Karten und ihre Bedingungen erscheinen hier, sobald die Schreibkarten mit dem Passwort freigeschaltet sind.']];
  } });
})();
