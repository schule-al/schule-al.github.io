/* AL-Writer – Hilfsfunktionen und Textanalyse, die alle Module benutzen koennen */
(function () {
  'use strict';
  var W = window.W = window.W || {};
  W.daten = W.daten || {};

  W.$ = function (sel, root) { return (root || document).querySelector(sel); };
  W.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  W.esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  W.el = function (tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') e.className = attrs[k];
      else if (k.indexOf('on') === 0 && typeof attrs[k] === 'function') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    });
    if (html != null) e.innerHTML = html;
    return e;
  };
  W.liste = function (s) { return s.split(/\s+/).filter(Boolean); };
  W.menge = function (s) { return new Set(W.liste(s)); };
  W.entprellt = function (fn, ms) {
    var t = null;
    var f = function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); };
    f.sofort = function () { clearTimeout(t); fn(); };
    f.stopp = function () { clearTimeout(t); };
    return f;
  };
  W.meldung = function (text, ms) {
    W.$$('.meldung').forEach(function (x) { x.remove(); });
    var m = W.el('div', { class: 'meldung', role: 'status' }, W.esc(text));
    document.body.appendChild(m);
    setTimeout(function () { m.remove(); }, ms || 2600);
  };
  W.icon = {
    ok: '<svg class="status-ic ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" opacity=".22"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>',
    teil: '<svg class="status-ic teil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/></svg>',
    fehlt: '<svg class="status-ic fehlt" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/></svg>',
    selbst: '<svg class="status-ic selbst" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5M12 16.5v.5"/></svg>',
    pfeil: '<svg class="ic" viewBox="0 0 24 24" style="width:16px;height:16px"><path d="M9 6l6 6-6 6"/></svg>'
  };

  // ---------------- Textanalyse ----------------
  var BUCHST = 'A-Za-zÀ-ÖØ-öø-ÿß';
  var WORT_RE = new RegExp('[' + BUCHST + ']+(?:[-\'’][' + BUCHST + ']+)*|\\d+(?:[.,:]\\d+)*', 'g');
  var T = W.text = {};

  T.istGross = function (w) { return /^[A-ZÄÖÜ]/.test(w); };
  T.klein = function (w) { return w.charAt(0).toLowerCase() + w.slice(1); };
  T.gross = function (w) { return w.charAt(0).toUpperCase() + w.slice(1); };

  /* Woerter mit Position. i = Nummer im Text */
  T.woerter = function (text) {
    var r = [], m;
    WORT_RE.lastIndex = 0;
    while ((m = WORT_RE.exec(text))) r.push({ w: m[0], von: m.index, bis: m.index + m[0].length, i: r.length, zahl: /^\d/.test(m[0]) });
    return r;
  };

  /* Abkürzungen: nur als ganzes Wort (sonst endet «Er hat Durst.» oder «Sie staunte sehr.» keinen Satz) */
  var ABK = /(?:^|[^A-Za-zÀ-ÖØ-öø-ÿß])(?:z\.\s?B|d\.\s?h|u\.\s?a|usw|bzw|etc|ca|Dr|Hr|Fr|Nr|St|evtl|vgl|inkl|bspw|Mrd|Jh)\.$/i;
  /* Saetze mit Position. Zeilenumbruch beendet auch einen Satz. */
  T.saetze = function (text) {
    var r = [], start = 0, i = 0, n = text.length;
    function push(bis) {
      var s = text.slice(start, bis), a = start;
      while (a < bis && /\s/.test(text.charAt(a))) a++;
      var b = bis; while (b > a && /\s/.test(text.charAt(b - 1))) b--;
      if (b > a) r.push({ von: a, bis: b, text: text.slice(a, b), i: r.length });
    }
    while (i < n) {
      var c = text.charAt(i);
      if (c === '\n') { push(i); start = i + 1; i++; continue; }
      if (c === '.' || c === '!' || c === '?' || c === '…') {
        if (c === '.' && /(?:^|[^A-Za-zÀ-ÖØ-öø-ÿß])[zdu]$/i.test(text.slice(Math.max(0, i - 2), i)) && /^\s?[bha]\./i.test(text.slice(i + 1, i + 4))) { i++; continue; } // "z. B."
        if (c === '.' && (ABK.test(text.slice(Math.max(0, i - 6), i + 1)) || /\d/.test(text.charAt(i - 1)) && /\d/.test(text.charAt(i + 1)))) { i++; continue; }
        if (c === '.' && /\d/.test(text.charAt(i - 1)) && /\s[a-zäöü]/.test(text.slice(i + 1, i + 3))) { i++; continue; } // "am 3. Stock"
        if (c === '.' && /(^|\D)\d{1,2}$/.test(text.slice(Math.max(0, i - 3), i)) && /^\s+(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b/.test(text.slice(i + 1, i + 14))) { i++; continue; } // "am 3. März"
        var j = i + 1;
        while (j < n && /[.!?…»«"“”'’)\]]/.test(text.charAt(j))) j++;
        if (j >= n || /\s/.test(text.charAt(j))) { push(j); start = j; i = j; continue; }
        i = j; continue;
      }
      i++;
    }
    push(n);
    return r;
  };

  /* Absaetze: jede nicht leere Zeile */
  T.absaetze = function (text) {
    var r = [], pos = 0;
    text.split('\n').forEach(function (z) {
      if (z.trim()) {
        var a = pos + (z.length - z.replace(/^\s+/, '').length);
        r.push({ von: a, bis: pos + z.replace(/\s+$/, '').length, text: z.trim(), i: r.length });
      }
      pos += z.length + 1;
    });
    return r;
  };

  /* Bereiche in Anfuehrungszeichen (woertliche Rede) */
  T.reden = function (text) {
    var r = [], re = /«[^«»]*»?|„[^„“”"]*[“”"]?|"[^"\n]*"?|“[^“”\n]*”?|‹[^‹›]*›?/g, m;
    while ((m = re.exec(text))) { if (m[0].length > 1) r.push({ von: m.index, bis: m.index + m[0].length }); }
    return r;
  };
  T.inBereich = function (pos, bereiche) {
    for (var i = 0; i < bereiche.length; i++) if (pos >= bereiche[i].von && pos < bereiche[i].bis) return true;
    return false;
  };

  /* Analyse einmal pro Text, von allen Modulen geteilt */
  var letzteAnalyse = null;
  T.analyse = function (text) {
    if (letzteAnalyse && letzteAnalyse.text === text) return letzteAnalyse;
    var a = { text: text, woerter: T.woerter(text), saetze: T.saetze(text), absaetze: T.absaetze(text), reden: T.reden(text) };
    // Satzanfang je Wort
    var si = 0;
    a.woerter.forEach(function (w) {
      while (si < a.saetze.length - 1 && w.von >= a.saetze[si].bis) si++;
      var s = a.saetze[si];
      w.satz = s ? s.i : 0;
      w.rede = T.inBereich(w.von, a.reden);
    });
    var vorher = -1;
    a.woerter.forEach(function (w) { w.satzAnfang = w.satz !== vorher; vorher = w.satz; });
    a.absatzVon = function (pos) {
      for (var i = 0; i < a.absaetze.length; i++) if (pos >= a.absaetze[i].von && pos <= a.absaetze[i].bis) return i;
      return -1;
    };
    letzteAnalyse = a;
    return a;
  };

  /* Suche nach Ausdruecken (Liste von Woertern/Wortgruppen oder RegExp). Gibt Fundstellen zurueck. */
  T.finde = function (text, muster, nurIn) {
    var r = [];
    muster.forEach(function (m) {
      var re = m instanceof RegExp ? new RegExp(m.source, m.flags.indexOf('g') < 0 ? m.flags + 'g' : m.flags)
        : new RegExp('(^|[^' + BUCHST + '])(' + m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + ')(?![' + BUCHST + '])', 'gi');
      var x;
      while ((x = re.exec(text))) {
        var von = m instanceof RegExp ? x.index : x.index + x[1].length;
        var wort = m instanceof RegExp ? x[0] : x[2];
        if (!wort) { re.lastIndex++; continue; }
        if (nurIn && !(von >= nurIn.von && von < nurIn.bis)) continue;
        r.push({ von: von, bis: von + wort.length, wort: wort });
      }
    });
    r.sort(function (a, b) { return a.von - b.von; });
    // doppelte/ueberlappende entfernen
    var aus = [];
    r.forEach(function (f) { if (!aus.length || f.von >= aus[aus.length - 1].bis) aus.push(f); });
    return aus;
  };

  // ---------------- Verbformen ----------------
  /* Teile: [Infinitiv, er/sie/es (Praesens), er/sie/es (Praeteritum), Partizip II]
     Regelmaessige Verben werden aus dem Infinitiv gebildet. */
  T.verbStamm = function (inf) { return /[^e]n$/.test(inf) && /(el|er)n$/.test(inf) ? inf.slice(0, -1) : inf.replace(/e?n$/, ''); };
  T.regelTeile = function (inf) {
    var st = T.verbStamm(inf);
    var e = /([td]|(?:[^aeiouäöülrhmn]|[^aeiouäöü]h)[mn])$/.test(st) && !/(el|er)$/.test(st) ? 'e' : '';
    var vorsilbe = /^(be|ge|er|ver|zer|ent|emp|miss|über|unter|hinter|wider)/.test(inf) || /ieren$/.test(inf);
    return [inf, st + e + 't', st + e + 'te', (vorsilbe ? '' : 'ge') + st + e + 't'];
  };
  T.verbFormen = function (teile) {
    var inf = teile[0], p3 = teile[1], pr = teile[2], pp = teile[3];
    var st = T.verbStamm(inf);
    var f = {};
    f.inf = inf;
    f.p1 = /(el|er)$/.test(st) ? st.replace(/(e)(l|r)$/, '$1$2') + 'e' : st + 'e';
    if (/(el)$/.test(st)) f.p1 = st.slice(0, -2) + 'le';
    f.p2 = /st$/.test(p3) ? p3 : /[sßzx]t$/.test(p3) ? p3 : p3.replace(/t$/, 'st');
    if (/[sßzx]$/.test(st) && /[sßzx]t$/.test(p3) && !/st$/.test(p3)) f.p2 = p3; // du isst
    f.p3 = p3;
    var e2 = /[td]$/.test(st) ? 'et' : 't';
    f.p5 = st + e2;
    f.p6 = inf;
    f.v1 = pr; f.v3 = pr;
    var endetE = /e$/.test(pr);
    f.v2 = pr + (endetE ? 'st' : (/[sßzt]$/.test(pr) ? 'est' : 'st'));
    f.v6 = pr + (endetE ? 'n' : 'en');
    f.v5 = pr + (endetE ? 't' : (/[td]$/.test(pr) ? 'et' : 't'));
    f.pp = pp;
    return f;
  };
  T.FORM_NAME = { inf: 'Grundform', p1: 'ich (jetzt)', p2: 'du (jetzt)', p3: 'er/sie/es (jetzt)', p5: 'ihr (jetzt)', p6: 'wir/sie (jetzt)',
    v1: 'ich (früher)', v2: 'du (früher)', v3: 'er/sie/es (früher)', v5: 'ihr (früher)', v6: 'wir/sie (früher)', pp: 'Partizip' };

  /* Teile und alle Formen eines Verbs (unregelmaessige aus der Liste, sonst nach Regel) */
  var teileVon = null;
  T.verbTeile = function (inf) {
    if (!teileVon) {
      teileVon = new Map();
      W.daten.verben.unregel.forEach(function (z) { var t = z.split(/\s+/); if (!teileVon.has(t[0])) teileVon.set(t[0], t); });
    }
    return teileVon.get(inf) || T.regelTeile(inf);
  };
  T.formenVon = function (inf) {
    var f = T.verbFormen(T.verbTeile(inf));
    var son = W.daten.verben.sonder[inf];
    if (son) Object.keys(son).forEach(function (k) { f[k] = son[k]; });
    return f;
  };

  /* Zeitform-Lexikon: Wortform -> {verb, zeit:'jetzt'|'frueher', form} */
  var zeitLex = null;
  T.zeitLexikon = function () {
    if (zeitLex) return zeitLex;
    zeitLex = new Map();
    var V = W.daten.verben;
    function eintragen(teile, extra) {
      var f = T.verbFormen(teile);
      if (extra) Object.keys(extra).forEach(function (k) { f[k] = extra[k]; });
      if (f.p6 !== teile[0]) zeitLex.set(f.p6, { verb: teile[0], zeit: 'jetzt', form: 'p6' });
      ['p3', 'p1', 'p2', 'p5'].forEach(function (k) { if (!zeitLex.has(f[k]) && f[k] !== f.v3 && f[k] !== f.v1) zeitLex.set(f[k], { verb: teile[0], zeit: 'jetzt', form: k }); });
      ['v3', 'v1', 'v2', 'v5', 'v6'].forEach(function (k) { if (!zeitLex.has(f[k]) || zeitLex.get(f[k]).zeit !== 'frueher') zeitLex.set(f[k], { verb: teile[0], zeit: 'frueher', form: k }); });
    }
    V.unregel.forEach(function (z) { var t = z.split(/\s+/); eintragen(t, V.sonder[t[0]]); });
    W.liste(V.regel).forEach(function (inf) { eintragen(T.regelTeile(inf), V.sonder[inf]); });
    // Formen, die oft etwas anderes sind
    ['weiss', 'weiter', 'aber', 'oder', 'leider', 'hier', 'gerne', 'heute', 'morgen', 'immer', 'unter', 'hinter', 'wieder', 'ganze', 'beste', 'erste', 'letzte', 'rechte', 'leichte', 'echte', 'feste', 'arme', 'warme', 'falte'].forEach(function (w) { zeitLex.delete(w); });
    return zeitLex;
  };

  /* Zeitformen im Text (ohne woertliche Rede). */
  var HILFSVERB = /^(hat|habe|hast|haben|habt|hatte|hatten|ist|bin|bist|sind|seid|war|waren|wird|werden|wurde|wurden)$/i;
  T.zeitformen = function (a, nurIn, ausser) {
    var lex = T.zeitLexikon(), jetzt = [], frueher = [];
    a.woerter.forEach(function (w) {
      if (w.rede || w.zahl) return;
      if (nurIn && !(w.von >= nurIn.von && w.bis <= nurIn.bis)) return;
      if (ausser && T.inBereich(w.von, ausser)) return;
      if (T.istGross(w.w) && !w.satzAnfang) return;
      var e = lex.get(w.satzAnfang ? T.klein(w.w) : w.w);
      if (!e) return;
      if (e.zeit === 'jetzt') {
        var satz = a.woerter.filter(function (x) { return x.satz === w.satz; });
        // "verzaubert" in "hat ihn verzaubert" ist ein Partizip, keine Gegenwart
        if (/^(ge|be|ver|er|zer|ent|emp|über|unter)/.test(w.w) || /ieren$|iert$/.test(w.w)) {
          if (satz.some(function (x) { return x !== w && HILFSVERB.test(x.w); })) return;
        }
        // ich-Form und du-Form nur, wenn "ich" bzw. "du" im Satz steht (sonst oft Konjunktiv: "dass er gehe")
        if (e.form === 'p1' && !satz.some(function (x) { return /^ich$/i.test(x.w); })) return;
        if (e.form === 'p2' && !satz.some(function (x) { return /^du$/i.test(x.w); })) return;
      }
      (e.zeit === 'jetzt' ? jetzt : frueher).push({ von: w.von, bis: w.bis, wort: w.w, verb: e.verb, form: e.form, gross: T.istGross(w.w) });
    });
    return { jetzt: jetzt, frueher: frueher };
  };

  // ---------------- Adjektiv-Endungen ----------------
  /* Stamm fuer Endungen: hoch -> hoh, dunkel -> dunkl, teuer -> teur */
  T.adjStamm = function (a) {
    if (a === 'hoch') return 'hoh';
    if (/[^aeiouäöü]el$/.test(a)) return a.slice(0, -2) + 'l';
    if (/(au|eu|ä|e)er$/.test(a)) return a.slice(0, -2) + 'r';
    return a;
  };
  T.adjMitEndung = function (a, endung) {
    if (!endung) return a;
    if (/^(lila|rosa|super|prima|orange|beige|klasse|spitze)$/.test(a)) return a;
    var st = T.adjStamm(a);
    if (/e$/.test(st)) return st + endung.slice(1) ; // leise -> leise/leisen
    return st + endung;
  };
  /* Endung aus Begleiter (der, ein, ...) und Geschlecht (m, f, n, pl). Gibt '-e', '-en', '-er', '-es' oder null (unsicher). */
  T.adjEndung = function (begleiter, g) {
    var b = begleiter.toLowerCase();
    if (/^(dem|den|des|im|am|vom|beim|zum|zur|diesem|diesen|dieses|jedem|jeden|jedes|welchem|welchen)$/.test(b)) return 'en';
    if (/^(einem|einen|einer|eines|keinem|keinen|keiner|keines|meinem|meinen|meiner|meines|deinem|deinen|deiner|deines|seinem|seinen|seiner|seines|ihrem|ihren|ihrer|ihres|unserem|unseren|unserer|unseres|eurem|euren|eurer|eures)$/.test(b)) return 'en';
    if (/^(ins|ans|aufs|fürs|durchs|ums)$/.test(b)) return 'e';
    if (/^(eine|keine|meine|deine|seine|ihre|unsere|eure)$/.test(b)) return g === 'pl' ? 'en' : g ? 'e' : null;
    if (/^(ein|kein|mein|dein|sein|ihr|unser|euer)$/.test(b)) return g === 'm' ? 'er' : g === 'n' ? 'es' : null;
    if (/^(das|dieses|jenes|jedes)$/.test(b)) return 'e';
    if (/^(der|dieser|jener|jeder|welcher)$/.test(b)) return g === 'm' ? 'e' : (g === 'f' || g === 'pl') ? 'en' : null;
    if (/^(die|diese|jene|jede|welche)$/.test(b)) return g === 'pl' ? 'en' : g === 'f' ? 'e' : null;
    return null;
  };
})();
