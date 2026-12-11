/* Modul Adjektivfinder – zeigt Saetze ohne Adjektiv und blasse Adjektive, schlaegt treffende Adjektive vor */
(function () {
  'use strict';
  var W = window.W, T = W.text;
  var lex = null, adjSet = null;

  function baue() {
    if (lex) return;
    lex = new Map();
    Object.keys(W.daten.nomen).forEach(function (kat) {
      W.liste(W.daten.nomen[kat]).forEach(function (e) {
        var t = e.split(':'), g = t[1], wf = t[0].split('/');
        if (!lex.has(wf[0])) lex.set(wf[0], { kat: kat, g: g });
        if (wf[1] && wf[1] !== wf[0] && !lex.has(wf[1])) lex.set(wf[1], { kat: kat, g: 'pl' });
      });
    });
    adjSet = new Set();
    function dazu(a) { ['', 'e', 'en', 'er', 'es', 'em'].forEach(function (e) { adjSet.add(e ? T.adjMitEndung(a, e) : a); }); }
    Object.keys(W.daten.adjektive).forEach(function (k) { W.daten.adjektive[k].forEach(function (g) { W.liste(g[1]).forEach(dazu); }); });
    Object.keys(W.daten.blass).forEach(function (k) { dazu(k); W.daten.blass[k].forEach(function (g) { W.liste(g[1]).forEach(dazu); }); });
    W.liste('rot blau grün gelb orange violett rosa schwarz weiss grau braun golden silbern hell dunkel heiss kalt warm kühl nass trocken ' +
      'schnell langsam laut leise stark schwach hart weich glatt rau spitz stumpf dick dünn voll leer neu alt jung reich arm ' +
      'glücklich traurig wütend froh müde wach krank gesund hungrig durstig satt mutig feige stolz nervös ruhig wild zahm ' +
      'schwer leicht hoch tief lang kurz breit schmal eng weit nah fern sauber schmutzig fertig bereit sicher gefährlich ' +
      'lustig ernst spannend langweilig interessant wichtig richtig falsch echt fremd bekannt berühmt geheim ganz halb einzig').forEach(dazu);
    W.liste('rote blaue grüne kleine grosse alte neue').forEach(function (x) { adjSet.add(x); });
  }

  var BEGLEITER = W.menge('der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner keines ' +
    'mein meine meinen meinem meiner meines dein deine deinen deinem deiner deines sein seine seinen seinem seiner seines ' +
    'ihr ihre ihren ihrem ihrer ihres unser unsere unseren unserem unserer unseres euer eure euren eurem eurer eures ' +
    'dieser diese dieses diesen diesem jeder jede jedes jeden jedem im am vom beim zum zur ins ans aufs');
  var ZAHLWORT = W.menge('zwei drei vier fünf sechs sieben acht neun zehn elf zwölf hundert tausend beiden beide viele wenige einige paar');
  var KEIN_NOMEN = W.menge('Sie Ihr Ihre Ihnen Ihren Ihrem Ihrer Ich Du Er Es Wir');
  var FESTE_WENDUNG = W.menge('Ende Anfang Schluss Moment Glück Hause Morgen Abend Mittag Nachmittag Vormittag Mal Beispiel Ziel Start Boden Rand Kreis Ernst Spass');

  function geschlechtRaten(nomen, begleiter) {
    var b = begleiter.toLowerCase();
    if (/(chen|lein|ment|um|tum|nis)$/.test(nomen)) return 'n';
    if (/(ung|heit|keit|schaft|ion|ei|ie|ik|tät|in)$/.test(nomen)) return 'f';
    if (/^(eine|keine|meine|deine|seine|ihre|unsere|eure|diese|jede)$/.test(b)) return 'f';
    if (b === 'das' || b === 'dieses' || b === 'jedes') return 'n';
    return 'm';
  }

  function analysiere(a) {
    baue();
    var saetze = a.saetze.map(function (s) { return { s: s, kandidaten: [], hatAdj: false, woerter: [] }; });
    a.woerter.forEach(function (w) { if (saetze[w.satz]) saetze[w.satz].woerter.push(w); });
    var blass = [];
    saetze.forEach(function (S) {
      var ws = S.woerter;
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i], lw = w.w.toLowerCase();
        // blasse Adjektive
        var bm = /^(.*?)(e|en|er|es|em)?$/.exec(lw);
        var stamm = null;
        if (!T.istGross(w.w) || w.satzAnfang) {
          if (W.daten.blass[lw]) stamm = lw;
          else if (bm && W.daten.blass[bm[1]]) stamm = bm[1];
          else if (lw === 'grosse' || lw === 'grossen' || lw === 'grosser' || lw === 'grosses' || lw === 'grossem') stamm = 'gross';
        }
        if (stamm && !(stamm === 'gut' && /^(gute|guten)$/.test(lw) && ws[i + 1] && /^(Morgen|Tag|Abend|Nacht|Appetit|Besserung)$/.test(ws[i + 1].w))) {
          blass.push({ w: w, stamm: stamm, endung: lw.slice(T.adjStamm(stamm).length) || '' });
          S.hatAdj = true;
        }
        if (adjSet.has(lw) && !T.istGross(w.w)) S.hatAdj = true;
        // Begleiter + Nomen
        if (BEGLEITER.has(lw) && (!T.istGross(w.w) || w.satzAnfang)) {
          var zwischen = [], nomen = null;
          for (var j = i + 1; j < ws.length && j <= i + 4; j++) {
            if (/[,;:.!?«»"]/.test(a.text.slice(ws[j - 1].bis, ws[j].von))) break;
            if (T.istGross(ws[j].w) && !ws[j].zahl) { nomen = ws[j]; break; }
            zwischen.push(ws[j]);
          }
          if (!nomen || KEIN_NOMEN.has(nomen.w)) continue;
          if (/^(am|im|zum|zur|vom|beim|ins)$/.test(lw) && FESTE_WENDUNG.has(nomen.w)) continue;   // am Ende, zum Glück …
          var echteAdj = zwischen.filter(function (z) { return !z.zahl && !ZAHLWORT.has(z.w.toLowerCase()); });
          if (echteAdj.length) { S.hatAdj = true; continue; }
          var info = lex.get(nomen.w);
          S.kandidaten.push({ begleiter: w, nomen: nomen, info: info });
        }
      }
    });
    return { saetze: saetze, blass: blass };
  }

  /* Leitfrage mit dem Nomen: "Wie sieht der Hund aus?", "Wie sehen die Kinder aus?" */
  var MEHRZAHL = { sieht: 'sehen', verhält: 'verhalten', ist: 'sind', schmeckt: 'schmecken', klingt: 'klingen', bewegt: 'bewegen', fühlt: 'fühlen', wirkt: 'wirken', zeigt: 'zeigen', hat: 'haben' };
  function frage(f, nomen, g) {
    if (!g) return 'Wie könnte man «' + nomen + '» genauer beschreiben?';
    var art = { m: 'der', f: 'die', n: 'das', pl: 'die' }[g];
    var t = f.replace(/\b(es|sie|die Person|die Figur)\b/, art + ' ' + nomen);
    if (g === 'pl') t = t.replace(/^Wie (\S+)/, function (x, v) { return 'Wie ' + (MEHRZAHL[v] || v); }).replace(/^(Was|Welche \S+) (hat|ist|zeigt|macht)\b/, function (x, a, v) { return a + ' ' + (MEHRZAHL[v] || v); });
    return t;
  }

  W.adjektive = { analysiere: analysiere, set: function () { baue(); return adjSet; }, lex: function () { baue(); return lex; } };

  function nomenMarke(k) {
    return { von: k.nomen.von, bis: k.nomen.bis, klasse: 'm-adj', art: 'nomen', begleiter: k.begleiter.w, nomen: k.nomen.w, kat: k.info ? k.info.kat : 'allgemein', g: k.info ? k.info.g : null };
  }

  W.module.registriere({
    id: 'adjektive', name: 'Adjektivfinder', kuerzel: 'Adj', gruppe: 'Wortschatz',
    kurz: 'Findet Sätze ohne Adjektiv und blasse Wörter wie «schön» oder «gut». Schlägt treffende Adjektive vor.',
    einsatz: 'danach',
    einsatzText: 'Schreib zuerst deine Geschichte fertig. Danach hilft dir das Modul beim Überarbeiten: Es zeigt, wo ein Adjektiv dein Bild genauer machen würde. Du kannst es auch beim Schreiben eingeschaltet lassen; es markiert nur fertige Sätze.',
    pause: 1500,
    info: {
      so: ['Punktlinie unter einem Nomen: In diesem Satz steht noch kein Adjektiv. Pro Satz wird höchstens ein Nomen markiert.',
        'Punktlinie unter «schön», «gut», «toll», «gross» …: Dieses Adjektiv sagt wenig. Es gibt treffendere Wörter.',
        'Fahre über das Wort. Zuerst kommt eine Frage, die dir beim Nachdenken hilft («Wie sieht der Hund aus?»).',
        'Mit «Adjektive zeigen» siehst du Vorschläge, geordnet nach Fragen. Ein Klick setzt das Adjektiv mit der passenden Endung ein.'],
      rasterTitel: 'Was das Modul sucht',
      raster: [
        { kriterium: 'Sätze ohne Adjektiv', sucht: 'Begleiter (der, die, ein, im …) direkt vor einem Nomen, ohne Adjektiv dazwischen. Es wird nur markiert, wenn im ganzen Satz kein Adjektiv vorkommt.' },
        { kriterium: 'Blasse Adjektive', sucht: 'schön, gut, toll, super, cool, mega, gross, klein, schlecht, nett, lieb, komisch, böse, normal' },
        { kriterium: 'Vorschläge', sucht: 'Rund 400 Nomen sind in Gruppen eingeteilt (Tiere, Menschen, Märchenfiguren, Orte, Natur, Wetter, Essen …). Jede Gruppe hat eigene Adjektive.' }
      ],
      grenzen: 'Nicht jedes Nomen braucht ein Adjektiv. Zu viele Adjektive machen einen Text schwer lesbar. Ein gutes Adjektiv pro Satz reicht oft. Die Endung wird aus dem Begleiter berechnet; prüfe sie trotzdem.'
    },
    pruefe: function (ctx) {
      var r = analysiere(ctx.analyse);
      var marken = [];
      r.saetze.forEach(function (S) {
        if (S.hatAdj || !S.kandidaten.length) return;
        if (S.s.bis < ctx.text.length && !/[.!?»"…]/.test(ctx.text.charAt(S.s.bis - 1)) && ctx.text.charAt(S.s.bis) !== '\n') return;
        var k = S.kandidaten.filter(function (x) { return x.info; })[0] || S.kandidaten[0];
        marken.push(nomenMarke(k));
      });
      r.blass.forEach(function (b) {
        marken.push({ von: b.w.von, bis: b.w.bis, klasse: 'm-adj', art: 'blass', stamm: b.stamm, endung: b.endung, wort: b.w.w, gross: T.istGross(b.w.w) });
      });
      var ohne = marken.filter(function (m) { return m.art === 'nomen'; }).length;
      return { marken: marken, abzeichen: marken.length || '',
        status: (ohne ? ohne + (ohne === 1 ? ' Satz' : ' Sätze') + ' ohne Adjektiv' : 'Alle Sätze haben ein Adjektiv') + (r.blass.length ? ', ' + r.blass.length + ' blasse Wörter' : '') };
    },
    tipp: function (m) {
      if (m.art === 'blass') {
        return {
          titel: 'Blasses Adjektiv',
          html: '«<b>' + W.esc(m.wort) + '</b>» sagt nicht viel. Was genau ist ' + W.esc(m.stamm) + ' daran?',
          hilfe: '<b>Tipp:</b> Stell dir die Stelle genau vor. Wie sieht es aus, wie fühlt es sich an, was ist besonders?',
          loesungKnopf: 'Treffendere Wörter zeigen',
          loesung: function () {
            var aus = [];
            W.daten.blass[m.stamm].forEach(function (g) {
              W.liste(g[1]).forEach(function (a, i) {
                var f = T.adjMitEndung(a, m.endung);
                if (m.gross) f = T.gross(f);
                aus.push({ gruppe: i === 0 ? g[0] : null, text: f, ersatz: f });
              });
            });
            return aus;
          }
        };
      }
      var art = m.begleiter.toLowerCase();
      var gruppen = W.daten.adjektive[m.kat] || W.daten.adjektive.allgemein;
      var g = m.g || geschlechtRaten(m.nomen, m.begleiter);
      var endung = T.adjEndung(m.begleiter, g);
      var sicher = !!(m.g && endung);
      if (!endung) endung = T.adjEndung(m.begleiter, geschlechtRaten(m.nomen, m.begleiter)) || 'e';
      var fragen = gruppen.map(function (x) { return x[0]; });
      return {
        titel: 'Adjektiv',
        html: 'In diesem Satz steht noch kein Adjektiv. <b>' + W.esc(frage(fragen[0], m.nomen, m.g)) + '</b>',
        hilfe: '<b>Denk an:</b> ' + W.esc(fragen.join(' ')),
        loesungKnopf: 'Adjektive zeigen',
        loesung: function () {
          var aus = [];
          gruppen.forEach(function (gr) {
            W.liste(gr[1]).slice(0, 10).forEach(function (a, i) {
              var f = T.adjMitEndung(a, endung);
              aus.push({ gruppe: i === 0 ? gr[0] : null, text: f, ersatz: f + ' ', von: m.von, bis: m.von, titel: art + ' ' + f + ' ' + m.nomen });
            });
          });
          if (!sicher) aus.push({ gruppe: 'Prüfe nachher die Endung (-e, -en, -er, -es).', text: '' });
          return aus;
        }
      };
    }
  });
})();
