/*
 * Grammatik-Kern: Regeln nach dem Vorbild von LanguageTool (www.languagetool.org, LGPL), neu geschrieben fuer Kindertexte.
 * Braucht self.LexikonKern (Wortformen). Wird von LektorKern.pruefe() aufgerufen.
 * Regeln:
 *   kongruenz  Begleiter passt nicht zum Nomen (den Katze, ein Haus -> einem Haus …)
 *   endung     Adjektiv-Endung passt nicht (ein grossen Hund)
 *   fall       Praeposition verlangt einen anderen Fall (mit den Hund, fuer dem Kind)
 *   person     Verb passt nicht zum Pronomen (ich geht, wir ging)
 *   klein      Verb/Adjektiv mitten im Satz gross (wir Spielen, es ist Gross)
 *   vergleich  groesser wie -> groesser als
 *   nominal    Das essen war fein -> Das Essen
 *   komma      um … zu ohne Komma (Regelwerk 2024 § 73), Datum ohne schliessendes Komma (§ 72)
 *   2024       gestrichene Schreibweisen (Jogurt, Spagetti, Tunfisch …), Apostroph beim Genitiv (§ 80)
 */
(function (global) {
  'use strict';
  var L = null;
  function inf(w) { return L.info(String(w).replace(/ß/g, 'ss')); }
  function lw(w) { return w.toLowerCase(); }
  function istGross(w) { var c = w.charAt(0); return c !== c.toLowerCase() && c === c.toUpperCase(); }
  function gross(w) { return w.charAt(0).toUpperCase() + w.slice(1); }
  function wieVorlage(vorlage, w) { return istGross(vorlage) ? gross(w) : w; }
  function nurLeer(text, a, b) { return /^\s+$/.test(text.slice(a.bis, b.von)); }

  // Begleiter-Familien fuer Vorschlaege
  var FAMILIEN = [['der', 'die', 'das', 'den', 'dem', 'des']];
  ['ein', 'kein', 'mein', 'dein', 'sein', 'ihr', 'unser'].forEach(function (s) { FAMILIEN.push(['', 'e', 'en', 'em', 'er', 'es'].map(function (e) { return s + e; })); });
  FAMILIEN.push(['euer', 'eure', 'euren', 'eurem', 'eurer', 'eures']);
  ['dies', 'jed', 'welch', 'jen'].forEach(function (s) { FAMILIEN.push(['er', 'e', 'es', 'en', 'em'].map(function (e) { return s + e; })); });
  function familie(w) { w = lw(w); for (var i = 0; i < FAMILIEN.length; i++) if (FAMILIEN[i].indexOf(w) >= 0) return FAMILIEN[i]; return null; }

  function nomenTupel(o) {
    var r = [];
    o.f.split('').forEach(function (ch) {
      if (ch === ch.toLowerCase()) (o.g || 'm').split('').forEach(function (g) { if (g === 'x') { r.push(ch + 'm', ch + 'f', ch + 'n'); } else r.push(ch + g); });
      else r.push(ch.toLowerCase() + 'p');
    });
    return r;
  }
  function istBegleiter(o) { return o && o.t.length && /[RO]/.test(o.k); }
  /* Vorschlaege aus derselben Familie, die zu einem der gewuenschten Tupel passen */
  function begleiterFuer(wort, gewuenscht) {
    var fam = familie(wort); if (!fam) return [];
    var aus = [];
    gewuenscht.forEach(function (t) {
      fam.forEach(function (k) { var o = inf(k); if (o && o.t.indexOf(t) >= 0 && aus.indexOf(k) < 0 && k !== lw(wort)) aus.push(k); });
    });
    return aus.slice(0, 3).map(function (k) { return wieVorlage(wort, k); });
  }
  function eindeutig(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  var PRAEP_AUS = /^(wegen|trotz|während|statt|anstatt|innerhalb|ausserhalb|dank|laut|bis|ab|entlang|seit|ausser|samt|per|pro|je|gemäss)$/;
  var FRAGE = { d: '«wem?»', a: '«wen?»', g: '«wessen?»', n: '«wer?»' };
  var BEISPIEL = { d: 'mit dem Hund, mit der Katze', a: 'für den Hund, für die Katze', g: 'wegen des Regens', n: 'der Hund' };

  var PRON = { ich: ['1s'], du: ['2s'], er: ['3s'], es: ['3s'], man: ['3s'], sie: ['3s', '3p'], wir: ['1p'], ihr: ['2p'] };
  var NUR_NOM = /^(ich|du|er|wir|man)$/;
  var SATZTRENNER = /[,;:«»„“"(–—]/;
  var BEIORDNEND = /^(und|oder|aber|denn|doch|sondern)$/;
  function personen(o) { return o.v.map(function (c) { return c.charAt(1) + (c.charAt(0) === 'p' || c.charAt(0) === 'P' ? 's' : 'p'); }); }
  function verbForm(o, pron, wort) {
    var lemma = o.lemma[0] || (o.k.indexOf('i') >= 0 ? wort : null); if (!lemma) return [];
    var vergangen = o.v.some(function (c) { return c.charAt(0) === 'P' || c.charAt(0) === 'Q'; }) && !o.v.some(function (c) { return c.charAt(0) === 'p' || c.charAt(0) === 'q'; });
    var ziele = PRON[pron].map(function (p) { var s = p.charAt(1) === 's'; return (vergangen ? (s ? 'P' : 'Q') : (s ? 'p' : 'q')) + p.charAt(0); });
    var aus = [];
    L.formen(lemma).forEach(function (f) { var x = inf(f); if (x && x.v.some(function (c) { return ziele.indexOf(c) >= 0; }) && x.neb === o.neb && aus.indexOf(f) < 0) aus.push(f); });
    // haeufigste Form zuerst, bei «ich» im Praesens die Form auf -e (spiele statt spiel)
    aus.sort(function (a, b) { var za = (inf(a).z || 0) + (pron === 'ich' && /e$/.test(a) ? 2 : 0), zb = (inf(b).z || 0) + (pron === 'ich' && /e$/.test(b) ? 2 : 0); return zb - za; });
    return aus.slice(0, 2);
  }

  var VERALTET = [[/tunfisch/i, 'Thunfisch', 'tunfisch'], [/jogurt/i, 'Joghurt', 'jogurt'], [/spagetti/i, 'Spaghetti', 'spagetti'], [/^panter/i, 'Panther', 'panter'],
    [/^kusine/i, 'Cousine', 'kusine'], [/polonäse/i, 'Polonaise', 'polonäse'], [/exposee/i, 'Exposé', 'exposee'], [/katode/i, 'Kathode', 'katode'], [/dränage/i, 'Drainage', 'dränage'],
    [/pralinee/i, 'Praliné', 'pralinee'], [/soufflee/i, 'Soufflé', 'soufflee'], [/sorbett/i, 'Sorbet', 'sorbett'], [/dekolletee/i, 'Dekolleté', 'dekolletee'], [/frappee/i, 'Frappé', 'frappee'],
    [/glacee/i, 'Glace', 'glacee'], [/busuki/i, 'Bouzouki', 'busuki']];
  var MONATE = 'Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember';
  var DATUM = new RegExp('\\b(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag), (?:den )?\\d{1,2}\\. ?(?:' + MONATE + '|\\d{1,2}\\.)(?: \\d{4})?(?=\\s+[A-Za-zÄÖÜäöü])', 'g');
  var VERSTAERKER = /^(ist|sind|war|waren|bin|bist|seid|wird|werden|wurde|wurden|bleibt|blieb|blieben|wirkt|wirkte|scheint|schien|sehr|so|ganz|zu|ziemlich|total|echt|richtig|besonders|wirklich)$/;
  var KOMPARATIV_FEST = /^(mehr|weniger|lieber|besser|höher|näher|älter|jünger|grösser|kleiner|länger|kürzer|stärker|schwächer|wärmer|kälter|ärmer|dümmer|klüger|schärfer|härter|öfter)$/;
  function istKomparativ(w) {
    if (KOMPARATIV_FEST.test(w)) return true;
    if (!/[a-zäöü]{3,}er$/.test(w)) return false;
    var o = inf(w); if (!o || o.k.indexOf('A') < 0) return false;
    var st = w.slice(0, -2), st2 = st.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');
    var a = inf(st) || inf(st2);
    return !!(a && a.k.indexOf('A') >= 0);
  }

  function pruefe(text, satzListe, melde) {
    L = global.LexikonKern;
    if (!L || !L.bereit()) return;

    // --- Regelwerk 2024: gestrichene Schreibweisen, Apostroph, Datum ---
    satzListe.forEach(function (s) {
      s.tokens.forEach(function (t, i) {
        if (t.abk) return;
        VERALTET.forEach(function (v) {
          if (!v[0].test(t.w)) return;
          var neu = t.w.replace(new RegExp(v[2], 'i'), function (x) { return istGross(x) ? v[1] : lw(v[1]); });
          if (!istGross(t.w.charAt(0)) && istGross(neu)) neu = lw(neu.charAt(0)) + neu.slice(1);
          melde({ von: t.von, bis: t.bis, wort: t.w, art: 'rechtschreibung', typ: '2024', stufe: 'fehler',
            text: 'Seit 2024 gilt nur noch «' + v[1] + '».', hilfe: 'Diese Schreibweise steht nicht mehr im amtlichen Wörterverzeichnis.', vorschlaege: [neu] });
        });
        var ap = /^([A-ZÄÖÜ][a-zäöüé]+)['’]s$/.exec(t.w), n = s.tokens[i + 1];
        if (ap && n && istGross(n.w) && nurLeer(text, t, n)) {
          var on = inf(n.w);
          if (!on || on.k.indexOf('N') >= 0) melde({ von: t.von, bis: t.bis, wort: t.w, art: 'rechtschreibung', typ: 'apostroph', stufe: 'fehler',
            text: 'Beim Genitiv steht kein Apostroph: «' + ap[1] + 's ' + n.w + '».', hilfe: 'Evas Mutter, Toms Velo. Nur in Geschäftsnamen wie «Eva\'s Blumenladen» ist der Apostroph erlaubt.', vorschlaege: [ap[1] + 's'] });
        }
      });
    });
    var m; DATUM.lastIndex = 0;
    while ((m = DATUM.exec(text))) {
      var e = m.index + m[0].length, letzt = /(\S+)$/.exec(m[0])[1];
      melde({ von: e - letzt.length, bis: e, wort: letzt, art: 'komma', typ: 'datum', stufe: 'fehler', komma: true,
        text: 'Nach dem Datum steht ein Komma: «Am Freitag, den 5. Mai, gehen wir …».', ersatz: letzt + ',' });
    }

    satzListe.forEach(function (s) {
      var tk = s.tokens.filter(function (t) { return !t.abk; });
      for (var i = 0; i < tk.length; i++) {
        var t = tk[i], vor = tk[i - 1], nach = tk[i + 1], l = lw(t.w);
        var satzStart = i === 0 || /[:«„“"‹]\s*$/.test(text.slice(vor ? vor.bis : s.von, t.von));

        // --- Begleiter + (Adjektive) + Nomen ---
        var od = istGross(t.w) && !satzStart ? null : inf(l);
        if (istBegleiter(od) && !(vor && /,\s*$/.test(text.slice(vor.bis, t.von)) && /^(der|die|das|den|dem)$/.test(l))) {
          var j = i + 1, adj = [];
          while (j < tk.length && adj.length < 3 && nurLeer(text, tk[j - 1], tk[j]) && !istGross(tk[j].w)) {
            var oa = inf(tk[j].w); if (!oa || !oa.a.length) break; adj.push({ t: tk[j], o: oa }); j++;
          }
          var n = tk[j], on = n && nurLeer(text, tk[j - 1], n) && istGross(n.w) ? inf(n.w) : null;
          var praep0 = vor && nurLeer(text, vor, t) ? inf(lw(vor.w)) : null;
          var fall0 = praep0 && praep0.k.indexOf('P') >= 0 && praep0.c.length === 1 && !PRAEP_AUS.test(lw(vor.w)) ? praep0.c : null;
          if (fall0 && n && istGross(n.w) && !on && !od.t.some(function (x) { return x.charAt(0) === fall0; }) && familie(t.w)) {
            melde({ von: t.von, bis: t.bis, wort: t.w, art: 'grammatik', typ: 'fall', stufe: 'fehler', praep: vor.w, fall: fall0,
              text: 'Nach «' + vor.w + '» fragt man ' + FRAGE[fall0] + '. Passt «' + t.w + '»?', hilfe: 'Nach «' + vor.w + '» fragt man ' + FRAGE[fall0] + ': ' + BEISPIEL[fall0] + '.',
              vorschlaege: begleiterFuer(t.w, [fall0 + 'm', fall0 + 'f']) });
          }
          // kleingeschriebenes Nomen nach dem Begleiter: «keine zeit»
          var kl = tk[j];
          if (kl && !on && !istGross(kl.w) && nurLeer(text, tk[j - 1], kl) && !adj.length) {
            var okl = inf(kl.w), ogr = inf(gross(kl.w)), nn = tk[j + 1];
            if (ogr && ogr.f && ogr.k.indexOf('N') >= 0 && (!okl || !/[VAi2NZ]/.test(okl.k)) && !(nn && istGross(nn.w) && nurLeer(text, kl, nn)) &&
                od.t.some(function (x) { return nomenTupel(ogr).indexOf(x) >= 0; })) {
              melde({ von: kl.von, bis: kl.bis, wort: kl.w, art: 'gross', typ: 'nomen', stufe: 'fehler', text: 'Nomen (Namenwörter) schreibt man gross.', vorschlaege: [gross(kl.w)] });
            }
          }
          if (on && on.f && on.k.indexOf('E') < 0 && !(on.k.indexOf('V') >= 0 && !on.f)) {
            var NT = nomenTupel(on), S = od.t.filter(function (x) { return NT.indexOf(x) >= 0; });
            var praep = vor && nurLeer(text, vor, t) ? inf(lw(vor.w)) : null;
            var fall = praep && praep.k.indexOf('P') >= 0 && praep.c.length === 1 && !PRAEP_AUS.test(lw(vor.w)) ? praep.c : null;
            if (!S.length) {
              var wunsch = [];
              (fall ? [fall] : eindeutig(od.t.map(function (x) { return x.charAt(0); }))).forEach(function (c) { NT.forEach(function (x) { if (x.charAt(0) === c) wunsch.push(x); }); });
              melde({ von: t.von, bis: t.bis, wort: t.w, art: 'grammatik', typ: 'kongruenz', stufe: 'fehler', nomen: n.w,
                text: 'Passt «' + t.w + '» zu «' + n.w + '»?', hilfe: 'Begleiter und Nomen gehören zusammen: der Hund, die Katze, das Pferd. Sag es leise vor dich hin.',
                vorschlaege: begleiterFuer(t.w, wunsch) });
            } else {
              if (fall && !S.some(function (x) { return x.charAt(0) === fall; })) {
                var w2 = NT.filter(function (x) { return x.charAt(0) === fall; });
                melde({ von: t.von, bis: t.bis, wort: t.w, art: 'grammatik', typ: 'fall', stufe: 'fehler', praep: vor.w, fall: fall,
                  text: 'Nach «' + vor.w + '» fragt man ' + FRAGE[fall] + '. Passt «' + t.w + '»?', hilfe: 'Nach «' + vor.w + '» fragt man ' + FRAGE[fall] + ': ' + BEISPIEL[fall] + '.',
                  vorschlaege: begleiterFuer(t.w, w2) });
                S = S.filter(function (x) { return x.charAt(0) === fall; }).concat(w2);
              }
              var dek = od.typ === 'I' ? ['i'] : (od.typ === 'D' ? ['d'] : ['d', 'i']);
              adj.forEach(function (a) {
                var ok = S.some(function (x) { return dek.some(function (d) { return a.o.a.indexOf(x + d) >= 0; }); });
                if (ok) return;
                var vs = [];
                (a.o.lemma.length ? a.o.lemma : []).forEach(function (lem) {
                  L.formen(lem).forEach(function (f) { var of = inf(f); if (of && S.some(function (x) { return dek.some(function (d) { return of.a.indexOf(x + d) >= 0; }); }) && vs.indexOf(f) < 0) vs.push(f); });
                });
                melde({ von: a.t.von, bis: a.t.bis, wort: a.t.w, art: 'grammatik', typ: 'endung', stufe: 'fehler',
                  text: 'Stimmt die Endung von «' + a.t.w + '»?', hilfe: 'Die Endung passt sich dem Nomen an: ein grosser Hund, mit einem grossen Hund, die grosse Katze.', vorschlaege: vs.slice(0, 2) });
              });
            }
          }
        }

        // --- Verb passt zum Pronomen ---
        if (PRON[l] && !(l === 'ihr' && nach && istGross(nach.w)) && !(l === 'sie' && istGross(t.w) && !satzStart && false)) {
          var pron = (t.w === 'Sie' && !satzStart) ? 'sie' : l;
          var pp = PRON[pron];
          var vorvor = tk[i - 2];
          var beigeordnet = vor && /^(und|oder|sowie)$/i.test(vor.w) && vorvor && !SATZTRENNER.test(text.slice(vorvor.bis, vor.von)) && (istGross(vorvor.w) || PRON[lw(vorvor.w)]);
          var klauselStart = i === 0 || SATZTRENNER.test(text.slice(vor.bis, t.von)) || BEIORDNEND.test(lw(vor.w)) || /^(dann|danach|da|plötzlich|später|zuerst|nun|jetzt)$/i.test(vor.w);
          [[nach, 'nach'], [vor, 'vor']].forEach(function (x) {
            var v = x[0]; if (!v || !nurLeer(text, x[1] === 'nach' ? t : v, x[1] === 'nach' ? v : t)) return;
            if (x[1] === 'nach' && !NUR_NOM.test(pron) && !klauselStart) return;
            if (x[1] === 'nach' && beigeordnet) return;   // «Lisa und ich gingen»
            if (x[1] === 'vor' && !NUR_NOM.test(pron)) return;
            var vStart = x[1] === 'vor' && (tk.indexOf(v) === 0);
            var vw = vStart ? lw(v.w) : v.w;
            if (istGross(vw)) {
              // «wir Spielen»: grosses Verb nach dem Pronomen
              var okl = x[1] === 'nach' ? inf(lw(v.w)) : null;
              if (okl && okl.v.length && personen(okl).some(function (p) { return pp.indexOf(p) >= 0; }) && !(inf(v.w) && inf(v.w).k.indexOf('N') >= 0 && !okl.v.length)) {
                melde({ von: v.von, bis: v.bis, wort: v.w, art: 'klein', typ: 'verb', stufe: 'fehler', text: 'Verben schreibt man klein.', vorschlaege: [lw(v.w)] });
              }
              return;
            }
            var ov = inf(vw); if (!ov || !ov.v.length) return;
            if (/[ROPK]/.test(ov.k) || ov.t.length) return;   // «nahm er mein Velo»: mein ist hier Begleiter
            if (x[1] === 'nach' && ov.k.indexOf('i') >= 0 && !(i === 0 && /^(ich|du|er|es|man)$/.test(pron))) return;
            if (ov.k.indexOf('N') >= 0 && ov.k.indexOf('V') < 0) return;
            if (personen(ov).some(function (p) { return pp.indexOf(p) >= 0; })) return;
            if (pron === 'ihr' && personen(ov).indexOf('3s') >= 0) return;   // «Ihr gefiel das Plakat» (Dativ)
            if (pron === 'es' && personen(ov).indexOf('3p') >= 0) return;    // «Es kamen viele Leute»
            var vs = verbForm(ov, pron, vw).map(function (f) { return vStart ? gross(f) : f; });
            melde({ von: v.von, bis: v.bis, wort: v.w, art: 'grammatik', typ: 'person', stufe: 'fehler', pronomen: t.w,
              text: 'Passt «' + v.w + '» zu «' + t.w + '»?', hilfe: 'ich gehe, du gehst, er geht, wir gehen, ihr geht – ich ging, wir gingen.', vorschlaege: vs });
          });
        }

        // --- Adjektiv mitten im Satz gross: «es ist Gross», «sehr Schön» ---
        if (vor && istGross(t.w) && !satzStart && VERSTAERKER.test(lw(vor.w)) && nurLeer(text, vor, t)) {
          var og = inf(t.w), ok2 = inf(l);
          if ((!og || og.k.indexOf('N') < 0) && ok2 && /A/.test(ok2.k) && !(nach && istGross(nach.w))) {
            melde({ von: t.von, bis: t.bis, wort: t.w, art: 'klein', typ: 'adjektiv', stufe: 'fehler', text: 'Adjektive schreibt man klein.', vorschlaege: [l] });
          }
        }

        // --- Vergleich: groesser wie -> groesser als ---
        if (l === 'wie' && vor && !istGross(vor.w) && nurLeer(text, vor, t) && istKomparativ(vor.w)) {
          var davor = tk.slice(Math.max(0, i - 4), i - 1).map(function (x) { return lw(x.w); });
          if (!davor.some(function (x) { return /^(so|genauso|ebenso|gleich|doppelt|halb)$/.test(x); })) {
            melde({ von: t.von, bis: t.bis, wort: t.w, art: 'grammatik', typ: 'vergleich', stufe: 'fehler',
              text: 'Nach «' + vor.w + '» steht «als».', hilfe: 'Gleich: so gross wie. Verschieden: grösser als.', vorschlaege: [istGross(t.w) ? 'Als' : 'als'] });
          }
        }

        // --- «beim spielen», «etwas schönes»: wird zum Nomen ---
        if (nach && nurLeer(text, t, nach) && !istGross(nach.w) && !satzStart || (nach && i === 0 && !istGross(nach.w))) {
          var onn = inf(nach.w), oNG = inf(gross(nach.w));
          if (/^(beim|zum|vom|im|ins|am|fürs|ans|aufs|übers|durchs|ums)$/.test(l) && onn && onn.k.indexOf('i') >= 0 && oNG && oNG.k.indexOf('N') >= 0 && !(tk[i + 2] && lw(tk[i + 2].w) === 'zu')) {
            melde({ von: nach.von, bis: nach.bis, wort: nach.w, art: 'gross', typ: 'nominal', stufe: 'fehler',
              text: 'Wird «' + nach.w + '» hier zum Nomen?', hilfe: 'Nach beim, zum, vom wird ein Verb zum Nomen und gross geschrieben: beim Spielen, zum Lesen.', vorschlaege: [gross(nach.w)] });
          }
          if (((/^(etwas|nichts|viel|wenig|allerlei)$/.test(l) && /es$/.test(nach.w)) || (l === 'alles' && /e$/.test(nach.w))) && !/^(ander|einzig|beid|viel|wenig|mehr|übrig|sonstig|weiter)/.test(nach.w)) {
            var st = inf(nach.w.replace(/es$/, '')) || inf(nach.w.replace(/e?s$/, '')) || inf(nach.w.replace(/e$/, ''));
            if (st && /A/.test(st.k)) melde({ von: nach.von, bis: nach.bis, wort: nach.w, art: 'gross', typ: 'nominal', stufe: 'fehler',
              text: 'Wird «' + nach.w + '» hier zum Nomen?', hilfe: 'Nach etwas, nichts, viel wird ein Adjektiv zum Nomen: etwas Schönes, nichts Neues.', vorschlaege: [gross(nach.w)] });
          }
        }

        // --- «Das essen war fein»: Verb wird zum Nomen ---
        if (i === 0 && /^(das|dein|mein|sein|ihr|unser|kein|dieses)$/.test(l) && nach && !istGross(nach.w) && nurLeer(text, t, nach)) {
          var oi = inf(nach.w), oG = inf(gross(nach.w)), n2 = tk[i + 2];
          var on2 = n2 ? inf(n2.w) : null;
          if (oi && oi.k.indexOf('i') >= 0 && oG && oG.k.indexOf('N') >= 0 && on2 && !istGross(n2.w) && on2.v.some(function (c) { return /^[pP]3$/.test(c); })) {
            melde({ von: nach.von, bis: nach.bis, wort: nach.w, art: 'gross', typ: 'nominal', stufe: 'fehler',
              text: 'Wird «' + nach.w + '» hier zum Nomen?', hilfe: 'Steht ein Begleiter davor (das, beim, zum), wird ein Verb zum Nomen und gross geschrieben: das Essen, beim Spielen.', vorschlaege: [gross(nach.w)] });
          }
        }

        // --- um/ohne/statt … zu + Infinitiv ohne Komma (Regelwerk 2024 § 73) ---
        if (/^(um|ohne|statt|anstatt)$/.test(l) && i > 0 && !SATZTRENNER.test(text.slice(vor.bis, t.von)) && !BEIORDNEND.test(lw(vor.w))) {
          for (var k = i + 1; k < tk.length - 1; k++) {
            if (SATZTRENNER.test(text.slice(tk[k - 1].bis, tk[k].von))) break;
            if (lw(tk[k].w) === 'zu') {
              var oz = inf(tk[k + 1].w);
              if ((oz && oz.k.indexOf('i') >= 0) || /^[a-zäöü]{3,}(en|eln|ern)$/.test(tk[k + 1].w)) {
                melde({ von: vor.bis, bis: t.bis, wort: t.w, art: 'komma', typ: 'infinitiv', stufe: 'fehler', komma: true,
                  text: 'Vor «' + t.w + ' … zu» steht ein Komma.', hilfe: 'Ich ging in den Laden, um Brot zu kaufen.', ersatz: ', ' + t.w });
              }
              break;
            }
          }
        }
      }
    });
  }

  /* Vorschlag fuer selbst gebildete Vergangenheitsformen: rennte -> rannte, gehten -> gingen, gegeht -> gegangen */
  var ENDUNG = { te: ['P1', 'P3'], test: ['P2'], ten: ['Q1', 'Q3'], tet: ['Q2'] };
  function verbVorschlag(w) {
    L = global.LexikonKern;
    if (!L || !L.bereit()) return [];
    var aus = [], m = /^([a-zäöü]{2,}?)(te|test|ten|tet)$/.exec(w), p = /^ge([a-zäöü]{2,})t$/.exec(w);
    function lemmas(stamm) { return [stamm + 'en', stamm + 'n', stamm.replace(/e$/, '') + 'en'].filter(function (x, i, a) { var o = inf(x); return a.indexOf(x) === i && o && o.k.indexOf('i') >= 0; }); }
    if (m) lemmas(m[1]).forEach(function (lm) {
      L.formen(lm).forEach(function (f) { var o = inf(f); if (o && !o.neb && o.v.some(function (c) { return ENDUNG[m[2]].indexOf(c) >= 0; }) && f !== w && aus.indexOf(f) < 0) aus.push(f); });
    });
    if (p) lemmas(p[1]).forEach(function (lm) {
      L.formen(lm).forEach(function (f) { var o = inf(f); if (o && o.k.indexOf('2') >= 0 && !o.v.length && f !== w && aus.indexOf(f) < 0) aus.push(f); });
    });
    return aus.slice(0, 2);
  }

  global.GrammatikKern = { pruefe: pruefe, verbVorschlag: verbVorschlag };
})(typeof self !== 'undefined' ? self : this);
