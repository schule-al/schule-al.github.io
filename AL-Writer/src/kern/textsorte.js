/* AL-Writer – gemeinsame Bausteine fuer Textsorten-Module (Checklisten) */
(function () {
  'use strict';
  var W = window.W, T = W.text;
  var TS = W.textsorte = {};

  /* Einleitung, Hauptteil, Schluss aus den Absaetzen (Zeilen). Bei weniger als 3 Absaetzen: erste und letzte Saetze. */
  TS.abschnitte = function (a) {
    var ab = a.absaetze, n = a.text.length;
    if (ab.length >= 3) {
      return { gegliedert: true, anzahl: ab.length,
        einleitung: { von: ab[0].von, bis: ab[0].bis },
        hauptteil: { von: ab[1].von, bis: ab[ab.length - 2].bis },
        schluss: { von: ab[ab.length - 1].von, bis: ab[ab.length - 1].bis } };
    }
    var s = a.saetze;
    if (!s.length) return { gegliedert: false, anzahl: ab.length, einleitung: { von: 0, bis: 0 }, hauptteil: { von: 0, bis: 0 }, schluss: { von: 0, bis: 0 } };
    var e = Math.min(2, Math.max(1, Math.floor(s.length / 4)));
    var sEnde = s.length > 3 ? Math.max(e, s.length - Math.max(1, Math.floor(s.length / 4))) : s.length;
    return { gegliedert: false, anzahl: ab.length,
      einleitung: { von: s[0].von, bis: s[e - 1].bis },
      hauptteil: { von: s[Math.min(e, s.length - 1)].von, bis: s[Math.max(e, sEnde) - 1].bis },
      schluss: sEnde < s.length ? { von: s[sEnde].von, bis: n } : { von: n, bis: n } };
  };

  /* Muster finden (Woerter, Wortgruppen oder RegExp), optional nur in einem Bereich und ohne woertliche Rede */
  TS.finde = function (a, muster, bereich, ohneRede) {
    var f = T.finde(a.text, muster, bereich);
    if (ohneRede) f = f.filter(function (x) { return !T.inBereich(x.von, a.reden); });
    return f;
  };
  /* Wortanfaenge finden: "verzauber" findet verzaubert, verzauberte … */
  TS.stamm = function (stamme) {
    return stamme.map(function (s) { return new RegExp('(?:^|(?<=[^A-Za-zÀ-ÿß]))' + s + '[a-zäöüß]*', 'gi'); });
  };

  /* Zeitform (Praeteritum) pruefen. Gibt Kriterium und Markierungen zurueck. */
  TS.zeitform = function (a, key, ausser) {
    var z = T.zeitformen(a, null, ausser);
    var j = z.jetzt, v = z.frueher;
    var status = !j.length && v.length ? 'ok' : (j.length <= 2 && v.length >= j.length * 3 && v.length ? 'teil' : 'fehlt');
    if (!j.length && !v.length) status = 'fehlt';
    var text = !j.length && !v.length ? 'Noch keine Verben erkannt' :
      j.length ? j.length + (j.length === 1 ? ' Verb' : ' Verben') + ' in der Gegenwart gefunden' : 'Alles in der Vergangenheit';
    var pp = TS.partizipien();
    var marken = j.map(function (x) {
      var perfekt = false;
      if (/^(hat|habe|hast|haben|habt|ist|bin|bist|sind|seid)$/i.test(x.wort)) {
        var w0 = null;
        for (var i = 0; i < a.woerter.length; i++) if (a.woerter[i].von === x.von) { w0 = a.woerter[i]; break; }
        if (w0) a.woerter.forEach(function (x) {
          if (x === w0 || x.satz !== w0.satz) return;
          if (pp.has(x.w) || /^ge[a-zäöü]{2,}(t|en)$/.test(x.w)) perfekt = true;
        });
      }
      return { von: x.von, bis: x.bis, klasse: 'm-text', art: 'zeit', wort: x.wort, verb: x.verb, form: x.form, gross: x.gross, perfekt: perfekt };
    });
    return { kriterium: { key: key || 'zeit', name: 'Vergangenheit (Präteritum)', status: status, text: text,
      tipp: 'Schreib in der Vergangenheit: er ging, sie sagte, es war. Wörtliche Rede in «…» darf in der Gegenwart stehen.',
      funde: j.map(function (x) { return { von: x.von, bis: x.bis, wort: x.wort, problem: true }; }) }, marken: marken };
  };
  var ppSet = null;
  TS.partizipien = function () {
    if (ppSet) return ppSet;
    ppSet = new Set();
    var V = W.daten.verben;
    V.unregel.forEach(function (z) { ppSet.add(z.split(/\s+/)[3]); });
    W.liste(V.regel).forEach(function (inf) { ppSet.add(T.regelTeile(inf)[3]); });
    return ppSet;
  };
  TS.zeitTipp = function (m) {
    var hilfsverb = !!m.perfekt;
    var f = T.formenVon(m.verb), ziel = f['v' + (m.form || 'p3').slice(1)];
    if (m.form === 'p6') ziel = f.v6;
    if (ziel && m.gross) ziel = T.gross(ziel);
    return {
      titel: 'Zeitform',
      html: '«<b>' + W.esc(m.wort) + '</b>» steht in der Gegenwart.' + (hilfsverb ? ' Steht weiter hinten ein Wort wie «gegangen» oder «gemacht»? Dann ist es das Perfekt.' : ''),
      hilfe: hilfsverb ? '<b>Tipp:</b> Aus «ist gegangen» wird «ging», aus «hat gemacht» wird «machte».' : '<b>Tipp:</b> Setz «gestern» vor den Satz. Wie heisst das Verb dann?',
      loesungKnopf: ziel && !hilfsverb ? 'Lösung zeigen' : null,
      loesung: ziel && !hilfsverb ? function () { return [{ text: ziel, ersatz: ziel }]; } : null
    };
  };

})();
