/*
 * Lexikon-Kern: Wortformen (Wortart, Fall, Geschlecht, Person) und Synonyme, offline.
 * Daten: self.LEKTOR_LEXIKON (german-pos-dict von LanguageTool, CC BY-SA 4.0; Haeufigkeiten wordfreq, CC BY-SA 4.0)
 *        self.LEKTOR_THESAURUS (OpenThesaurus, LGPL 2.1), beide gzip + base64.
 * Oeffentlich: self.LexikonKern = { start(), bereit(), info(wort), roh(wort), formen(lemma), passend(lemma, vorlage), synonyme(wort) }
 * Format eines Eintrags siehe werkzeuge/lexikon_bauen.py
 */
(function (global) {
  'use strict';
  var lex = null, thes = null, thesIndex = null, lemmaIndex = null, cache = new Map(), laden = null;

  function entpacke(b64) {
    var bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('DecompressionStream fehlt'));
    var s = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(s).text();
  }

  function start() {
    if (laden) return laden;
    if (!global.LEKTOR_LEXIKON) { laden = Promise.resolve(false); return laden; }
    laden = entpacke(global.LEKTOR_LEXIKON).then(function (t) {
      lex = new Map();
      var z = t.split('\n');
      for (var i = 0; i < z.length; i++) { var p = z[i].indexOf('\t'); if (p > 0) lex.set(z[i].slice(0, p), z[i].slice(p + 1)); }
      global.LEKTOR_LEXIKON = null;
      if (!global.LEKTOR_THESAURUS) return true;
      return entpacke(global.LEKTOR_THESAURUS).then(function (t2) { thes = t2.split('\n'); global.LEKTOR_THESAURUS = null; return true; });
    }).catch(function () { lex = lex || null; return false; });
    return laden;
  }

  /* Code -> Objekt */
  function zerlege(code) {
    var o = { k: '', g: '', f: '', t: [], a: [], v: [], c: '', typ: '', lemma: [], z: 0 };
    var m = /^[A-Za-z12]*/.exec(code)[0]; o.k = m; o.neb = m.indexOf('S') >= 0;
    var rest = code.slice(m.length), re = /([\/.*+~^!=#])([^\/.*+~^!=#]*)/g, x;
    while ((x = re.exec(rest))) {
      var v = x[2];
      if (x[1] === '/') o.g = v;
      else if (x[1] === '.') o.f = v;
      else if (x[1] === '*') o.t = v.match(/../g) || [];
      else if (x[1] === '+') o.a = v.match(/.../g) || [];
      else if (x[1] === '~') o.v = v.match(/../g) || [];
      else if (x[1] === '^') o.c = v;
      else if (x[1] === '!') o.typ = v;
      else if (x[1] === '=') o.lemma = v.split('|');
      else if (x[1] === '#') o.z = +v;
    }
    return o;
  }
  function roh(w) { return lex ? (lex.get(w) || null) : null; }
  function info(w) {
    if (!lex || !w) return null;
    if (cache.has(w)) return cache.get(w);
    var c = lex.get(w), o = c ? zerlege(c) : null;
    if (o) o.wort = w;
    if (cache.size > 30000) cache.clear();
    cache.set(w, o);
    return o;
  }
  function grundformen(w) {
    var o = info(w); if (!o) return [];
    return o.lemma.length ? o.lemma : [w];
  }

  /* Lemma -> alle Formen (wird beim ersten Gebrauch aufgebaut) */
  function baueLemmaIndex() {
    if (lemmaIndex || !lex) return;
    lemmaIndex = new Map();
    lex.forEach(function (code, form) {
      var i = code.indexOf('='), ls;
      if (i < 0) ls = [form];
      else { var e = code.indexOf('#', i); ls = code.slice(i + 1, e < 0 ? code.length : e).split('|'); }
      ls.forEach(function (l) { var a = lemmaIndex.get(l); if (!a) lemmaIndex.set(l, a = []); a.push(form); });
    });
  }
  function formen(lemma) { baueLemmaIndex(); return lemmaIndex ? (lemmaIndex.get(lemma) || []) : []; }

  function schnitt(a, b) { var n = 0; for (var i = 0; i < a.length; i++) if (b.indexOf(a[i]) >= 0) n++; return n; }
  /* Form von «lemma», die grammatisch am besten zur Vorlage passt (gleiche Person/Zeit, gleicher Fall …).
     Rueckgabe null, wenn keine passende Form bekannt ist. */
  function passend(lemma, vorlage) {
    var v = typeof vorlage === 'string' ? info(vorlage) : vorlage;
    if (!v) return lemma;
    var vVerb = v.v.length > 0, vNomen = /[NE]/.test(v.k) && !vVerb && !/[VA]/.test(v.k);
    var best = null, bestWert = 0;
    formen(lemma).forEach(function (f) {
      var o = info(f); if (!o) return;
      var gross = f.charAt(0) !== f.charAt(0).toLowerCase();
      if (!vNomen && gross && lemma.charAt(0) === lemma.charAt(0).toLowerCase()) return;   // «Erzählte» statt «erzählte»
      var wert = 0;
      if (vVerb) { if (!o.v.length) return; wert += schnitt(v.v, o.v) * 10 - Math.abs(o.v.length - v.v.length) - (o.neb && !v.neb ? 1 : 0); }
      else if (v.k.indexOf('i') >= 0) { if (o.k.indexOf('i') < 0) return; wert += 8; }
      else if (v.k.indexOf('2') >= 0) { if (o.k.indexOf('2') < 0) return; wert += 8; }
      else if (v.a.length) { if (!o.a.length) return; wert += schnitt(v.a, o.a) * 2 - Math.abs(o.a.length - v.a.length) * 0.1; }
      else if (v.f) { if (!o.f) return; wert += schnitt(v.f.split(''), o.f.split('')) * 3 + 1; }
      else if (/A/.test(v.k)) { if (o.a.length || !/A/.test(o.k)) return; wert += 5; }
      else return;
      if (wert > bestWert) { bestWert = wert; best = f; }
    });
    if (best && vVerb && info(best).neb && !v.neb) best = trenne(best, info(best));
    return best;
  }
  /* «mitteilte» -> «teilte … mit» */
  function trenne(form, o) {
    for (var i = Math.min(form.length - 3, 9); i >= 2; i--) {
      var vor = form.slice(0, i), rest = form.slice(i), ov = info(vor), or = info(rest);
      if (ov && ov.k.indexOf('U') >= 0 && or && or.v.length && schnitt(or.v, o.v)) return rest + ' … ' + vor;
    }
    return null;
  }

  function baueThesIndex() {
    if (thesIndex || !thes) return;
    thesIndex = new Map();
    thes.forEach(function (z, i) { z.split(';').forEach(function (w) { var a = thesIndex.get(w); if (!a) thesIndex.set(w, a = []); a.push(i); }); });
  }
  /* Synonyme in der passenden Form. Rueckgabe: { grundform, gruppen: [[wort, …], …] } oder null */
  function synonyme(wort) {
    baueThesIndex();
    if (!thesIndex) return null;
    var kandidaten = [wort], klein = wort.charAt(0).toLowerCase() + wort.slice(1), gross = wort.charAt(0).toUpperCase() + wort.slice(1);
    [wort, klein, gross].forEach(function (w) { grundformen(w).forEach(function (g) { if (kandidaten.indexOf(g) < 0) kandidaten.push(g); }); });
    if (kandidaten.indexOf(klein) < 0) kandidaten.push(klein);
    var vorlage = info(wort) || info(klein) || info(gross);
    for (var i = 0; i < kandidaten.length; i++) {
      var g = kandidaten[i], idx = thesIndex.get(g);
      if (!idx) continue;
      var gruppen = idx.slice(0, 6).map(function (j) {
        return thes[j].split(';').filter(function (s) { return s !== g; }).slice(0, 10).map(function (s) {
          if (g === wort || s.indexOf(' ') >= 0 || !vorlage) return s;
          return passend(s, vorlage);
        }).filter(Boolean);
      }).filter(function (x) { return x.length; });
      if (gruppen.length) return { grundform: g, gruppen: gruppen };
    }
    return null;
  }

  global.LexikonKern = {
    start: start,
    bereit: function () { return !!lex; },
    info: info, roh: roh, grundformen: grundformen, formen: formen, passend: passend, synonyme: synonyme
  };
})(typeof self !== 'undefined' ? self : this);
