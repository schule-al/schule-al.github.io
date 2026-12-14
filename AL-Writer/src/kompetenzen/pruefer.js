/* AL-Writer – Pruef-Programm fuer alle Kompetenzen.
   W.pruefer.kontext(doc) baut die gemeinsame Analyse eines Textes (inkl. Woerterbuch).
   W.pruefer.pruefe(ctx, id) gibt fuer eine Kompetenz zurueck:
     { erg: 'geklappt'|'teilweise'|'nicht'|'keine', gel: Gelegenheiten, tref: Treffer,
       stellen: [{von, bis, wort, text, hilfe, ersatz}], gut: [{von, bis, wort}], live: 'Satz fuer das Kind' } */
(function () {
  'use strict';
  var W = window.W, T = W.text, TS = W.textsorte, KAT = W.katalog;
  var P = W.pruefer = {};

  // ---------------- Hilfen ----------------
  function abstand(a, b) {
    var d = [], i, j; a = a.toLowerCase(); b = b.toLowerCase();
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function quote(gel, tref, min, schwelle, teil) {
    if (gel < min) return 'keine';
    var q = gel ? tref / gel : 0;
    return q >= schwelle ? 'geklappt' : (q >= (teil == null ? schwelle - 0.2 : teil) ? 'teilweise' : 'nicht');
  }
  function ziel(n, z) { return n >= z ? 'geklappt' : (n > 0 ? 'teilweise' : 'nicht'); }
  function liveQuote(gel, tref, wort) {
    if (!gel) return 'Kommt in deinem Text noch nicht vor.';
    return 'In deinem Text: ' + tref + ' von ' + gel + ' ' + (wort || 'richtig') + '.';
  }
  function lw(w) { return w.toLowerCase(); }
  function ohneRede(a) { return a.woerter.filter(function (w) { return !w.rede && !w.zahl; }); }
  function satzListe(a) {   // Saetze, die nicht in einer Rede beginnen
    return a.saetze.filter(function (s) { return /[A-Za-zÀ-ÿ]/.test(s.text) && !T.inBereich(s.von, a.reden); });
  }
  function satzWoerter(a, s) { return a.woerter.filter(function (w) { return w.satz === s.i && !w.zahl; }); }
  function stelle(w, text, ersatz, hilfe) { return { von: w.von, bis: w.bis, wort: w.w || w.wort, text: text, ersatz: ersatz, hilfe: hilfe }; }
  function gutVon(w) { return { von: w.von, bis: w.bis, wort: w.w || w.wort }; }

  // ---------------- Wortlisten ----------------
  var verbFormen = null, infinitive = null, partizipien = null;
  /* Wortform -> {verb, personen:Set, zeit} fuer alle bekannten Verben */
  function verben() {
    if (verbFormen) return;
    verbFormen = new Map(); infinitive = new Set(); partizipien = new Set();
    var V = W.daten.verben, PERS = { p1: ['ich'], p2: ['du'], p3: ['er'], p5: ['ihr'], p6: ['wir'], v1: ['ich'], v2: ['du'], v3: ['er'], v5: ['ihr'], v6: ['wir'] };
    function dazu(inf) {
      var f = T.formenVon(inf);
      infinitive.add(inf); partizipien.add(f.pp);
      Object.keys(PERS).forEach(function (k) {
        var form = f[k]; if (!form) return;
        var e = verbFormen.get(form) || { verben: new Set(), personen: new Set(), zeiten: new Set() };
        e.verben.add(inf); PERS[k].forEach(function (p) { e.personen.add(p); }); e.zeiten.add(k.charAt(0));
        verbFormen.set(form, e);
      });
    }
    var alle = new Set();
    V.unregel.forEach(function (z) { alle.add(z.split(/\s+/)[0]); });
    W.liste(V.regel).forEach(function (x) { alle.add(x); });
    W.liste(Object.keys(W.daten.synonyme).join(' ')).forEach(function (x) { alle.add(x); });
    Object.keys(W.daten.synonyme).forEach(function (k) { (W.daten.synonyme[k].gruppen || []).forEach(function (g) { W.liste(g[1]).forEach(function (x) { alle.add(x); }); }); });
    alle.forEach(dazu);
  }
  P.verbFormen = function () { verben(); return verbFormen; };
  function istVerbForm(w) { verben(); var l = lw(w); return verbFormen.has(l) || infinitive.has(l) || partizipien.has(l); }

  var MUNDART = { isch: 'ist', gsi: 'gewesen', gsii: 'gewesen', nöd: 'nicht', nid: 'nicht', nüt: 'nichts', nüüt: 'nichts', öppis: 'etwas', öpper: 'jemand', öppert: 'jemand',
    hüt: 'heute', hütt: 'heute', geschter: 'gestern', morn: 'morgen', chunt: 'kommt', chunsch: 'kommst', chum: 'komm', cho: 'gekommen', gange: 'gegangen', gaht: 'geht', goht: 'geht',
    gseh: 'gesehen', gsee: 'gesehen', gsehe: 'gesehen', luege: 'schauen', lueg: 'schau', lueget: 'schaut', han: 'habe', häsch: 'hast', hesch: 'hast', hät: 'hat', hend: 'haben', händ: 'haben',
    bisch: 'bist', simmer: 'sind wir', chli: 'ein bisschen', echli: 'ein bisschen', gäll: 'nicht wahr', äbe: 'eben', dänn: 'dann', wänn: 'wenn', eifach: 'einfach', eus: 'uns', öis: 'uns',
    ois: 'uns', chönd: 'können', chan: 'kann', chasch: 'kannst', wott: 'will', wotsch: 'willst', mues: 'muss', muesch: 'musst', söll: 'soll', gumpe: 'springen', poschte: 'einkaufen',
    ufe: 'hinauf', abe: 'hinunter', ine: 'hinein', uf: 'auf', ufem: 'auf dem', imene: 'in einem', mitem: 'mit dem', vo: 'von', bim: 'beim', debi: 'dabei', dusse: 'draussen',
    dinne: 'drinnen', öppe: 'etwa', scho: 'schon', nonig: 'noch nicht', alli: 'alle', vill: 'viel', gli: 'gleich', grad: 'gerade', ebe: 'eben', gsait: 'gesagt', gmacht: 'gemacht',
    gspielt: 'gespielt', gloffe: 'gelaufen', gfunde: 'gefunden', gässe: 'gegessen', trunke: 'getrunken', gschlafe: 'geschlafen', worde: 'geworden', wörd: 'würde', hett: 'hätte',
    wär: 'wäre', chöme: 'kommen', gönd: 'gehen', gömmer: 'gehen wir', mached: 'machen', säge: 'sagen', seit: null };
  delete MUNDART.seit;
  var UMGANG = W.menge('mega krass halt irgendwie okay ok geil chillen chillt chillte gechillt nice easy cool checken checkt checkte gecheckt sorry nee jo jep yeah hey bock');
  var FUELL = W.menge('sehr ganz eigentlich einfach irgendwie halt eben wirklich total echt ziemlich schon mal');
  var SAGEN = W.liste('sagen rufen schreien brüllen kreischen jubeln flüstern murmeln wispern nuscheln fragen antworten erwidern entgegnen lachen kichern schluchzen jammern seufzen stöhnen schimpfen meckern erklären erzählen berichten meinen behaupten versprechen befehlen bitten warnen fluchen stottern hauchen knurren zischen johlen');
  var GEHEN = W.liste('gehen laufen rennen eilen flitzen sausen hasten stürmen rasen schlendern trotten bummeln spazieren schleichen stapfen humpeln stolpern taumeln schlurfen torkeln hüpfen tänzeln huschen springen marschieren schreiten stolzieren wandern kriechen klettern krabbeln waten');
  var formSet = {};
  function formenAus(liste) {
    var k = liste.join(' ');
    if (formSet[k]) return formSet[k];
    var m = new Map();
    liste.forEach(function (inf) { var f = T.formenVon(inf); Object.keys(f).forEach(function (x) { if (f[x]) m.set(f[x], inf); }); });
    return (formSet[k] = m);
  }
  var STOPP = W.menge('der die das den dem des ein eine einen einem einer eines und oder aber denn dann sie er es ich du wir ihr man sich mich dich mir dir ihm ihn ihnen uns euch ' +
    'ist war sind waren hat hatte haben hatten wird wurde werden wurden kann konnte können konnten muss musste müssen mussten will wollte wollen wollten soll sollte darf durfte ' +
    'nicht auch noch schon sehr ganz mit von zu aus bei nach seit für durch gegen ohne um in im am an auf unter über vor hinter neben zwischen als wie wenn weil dass ob so da ' +
    'dort hier jetzt nun mal immer wieder alle alles etwas nichts viel viele mehr kein keine sein seine ihre ihr mein meine dein deine unser unsere diese dieser dieses jeder jede ' +
    'einmal schnell plötzlich endlich gerade gleich sagte sagten');
  var KONJ = W.menge('dass weil obwohl obgleich sodass nachdem bevor falls sobald indem sondern wenn ob');
  var NS_START = W.menge('wenn weil obwohl nachdem bevor falls sobald als während da damit ob seit seitdem solange');
  var ZEITORT_START = W.menge('am im um in an auf nach vor bei beim hinter neben unter über zwischen während seit durch mitten gegen ' +
    'gestern heute vorgestern morgens abends nachts mittags später danach dort hier draussen drinnen oben unten vorne hinten überall eines kurz letzten letzte jeden früh spät ' +
    'zuerst anschliessend daraufhin inzwischen unterwegs zuhause');
  var ZUSAMMEN = [
    { falsch: /\bgarnicht\b/gi, richtig: 'gar nicht' }, { falsch: /\bgarkein(e|en|em|er|es)?\b/gi, richtig: 'gar kein' }, { falsch: /\baufeinmal\b/gi, richtig: 'auf einmal' },
    { falsch: /\baufjedenfall\b/gi, richtig: 'auf jeden Fall' }, { falsch: /\bzumbeispiel\b/gi, richtig: 'zum Beispiel' }, { falsch: /\bzuende\b/gi, richtig: 'zu Ende' },
    { falsch: /\bwieviel(e|en)?\b/gi, richtig: 'wie viel' }, { falsch: /\birgend (etwas|jemand|wann|wo|wie)\b/gi, richtig: 'irgend…' }, { falsch: /\bzu erst\b/gi, richtig: 'zuerst' },
    { falsch: /\bzu letzt\b/gi, richtig: 'zuletzt' }, { falsch: /\bzu mindest\b/gi, richtig: 'zumindest' }
  ];
  var ZUSAMMEN_RICHTIG = [/\bgar nicht\b/gi, /\bgar kein/gi, /\bauf einmal\b/gi, /\bauf jeden Fall\b/gi, /\bzum Beispiel\b/gi, /\bzu Ende\b/gi, /\bwie viel/gi, /\birgend(etwas|jemand|wann|wo|wie)\b/gi, /\bzuerst\b/gi, /\bzuletzt\b/gi, /\bzumindest\b/gi];
  var MACHEN_WENDUNG = /^(Spass|weh|Pause|Angst|Sorgen|Mut|Hausaufgaben|Ufzgi|Fotos?|Feuer|Licht|Lärm|Platz|Halt|Schluss|Freude|leid|gut|recht|mit|auf|zu)$/;

  // ---------------- Wortformen-Lexikon (kommt vom Lektor im Hintergrund) ----------------
  /* Code -> Objekt, gleiches Format wie app/lektor/lexikon-kern.js */
  function zerlegeLex(code) {
    var o = { k: '', g: '', f: '', t: [], a: [], v: [], c: '', typ: '', lemma: [], z: 0 };
    var m = /^[A-Za-z12]*/.exec(code)[0]; o.k = m;
    var rest = code.slice(m.length), re = /([\/.*+~^!=#])([^\/.*+~^!=#]*)/g, x;
    while ((x = re.exec(rest))) {
      var v = x[2];
      if (x[1] === '/') o.g = v; else if (x[1] === '.') o.f = v; else if (x[1] === '*') o.t = v.match(/../g) || [];
      else if (x[1] === '+') o.a = v.match(/.../g) || []; else if (x[1] === '~') o.v = v.match(/../g) || [];
      else if (x[1] === '^') o.c = v; else if (x[1] === '!') o.typ = v; else if (x[1] === '=') o.lemma = v.split('|'); else if (x[1] === '#') o.z = +v;
    }
    return o;
  }
  function lexFuer(roh) {
    var cache = {};
    var f = function (w) {
      if (!roh || !w) return null;
      if (cache.hasOwnProperty(w)) return cache[w];
      var c = roh[w];
      return (cache[w] = c ? zerlegeLex(c) : null);
    };
    f.da = !!roh;
    return f;
  }
  P.zerlegeLex = zerlegeLex;
  var LEX = lexFuer(null);   // Lexikon des zuletzt geprueften Textes
  function lexVerb(l) { var o = LEX(l); return !!(o && (o.v.length || /[i2]/.test(o.k))); }
  function lexAdj(l) { var o = LEX(l); return !!(o && /A/.test(o.k)); }
  function lexNomen(w) { var o = LEX(w); return !!(o && /[NE]/.test(o.k)); }
  function lemmaVon(w) { var o = LEX(w) || LEX(lw(w)); return o && o.lemma.length ? o.lemma[0] : lw(w); }

  // ---------------- Kontext ----------------
  P.kontext = function (doc) {
    var text = doc.blaetter.join('\n'), a = T.analyse(text);
    var ctx = { doc: doc, text: text, titel: doc.titel || '', a: a, sorte: doc.textsorte || 'frei',
      woerter: a.woerter.filter(function (w) { return !w.zahl; }).length };
    /* Schreibkarte: zählt wie eine Geschichte, ein Gedicht, ein Brief … je nach Karte. Die Textsorten-Checklisten (D8–D17) zählen nicht. */
    if (ctx.sorte === 'schreibkarte') {
      var karte = W.schreibkarten && W.schreibkarten.vonDoc ? W.schreibkarten.vonDoc(doc) : null;
      ctx.karte = karte || true;
      ctx.sorte = !karte ? 'frei' : karte.sorte === 'kartengedicht' ? 'gedicht' : karte.sorte;
    }
    ctx.erzaehlend = KAT.erzaehlend.indexOf(ctx.sorte) >= 0;
    ctx.ab = TS.abschnitte(a);
    var opt = W.lektor.optionen(); opt.lex = true;
    return W.lektor.pruefe(text, opt).then(function (r) {
      ctx.lk = r.meldungen || [];
      ctx.lex = LEX = lexFuer(r.lex);
      ctx.fehlerWoerter = ctx.lk.filter(function (m) { return (m.art === 'rechtschreibung' || m.art === 'schweiz') && m.wort; });
      // Fehler den Regeln zuordnen
      var regeln = W.regeln.woerter;
      ctx.klass = {};
      return Promise.all(regeln.map(function (rg) {
        return Promise.all(ctx.fehlerWoerter.map(function (m) { return W.regeln.passend(rg, m).then(function (s) { return s ? { m: m, s: s } : null; }); }))
          .then(function (l) { ctx.klass[rg.id] = l.filter(Boolean); });
      }));
    }).then(function () { return ctx; });
  };

  // ---------------- Pruefer pro Kompetenz ----------------
  var R = {};
  function regelPruefer(regelId) {
    return function (ctx) {
      var rg = W.regeln.woerter.filter(function (x) { return x.id === regelId; })[0];
      var fehl = ctx.klass[regelId] || [], falsch = new Set(fehl.map(function (x) { return x.m.von; }));
      var gut = [];
      ctx.a.woerter.forEach(function (w) { if (!w.zahl && !falsch.has(w.von) && rg.richtig.test(w.w) && (!rg.richtigFilter || rg.richtigFilter(w.w))) gut.push(gutVon(w)); });
      var gel = gut.length + fehl.length;
      return { erg: quote(gel, gut.length, 3, 0.9), gel: gel, tref: gut.length, gut: gut,
        stellen: fehl.map(function (x) { return { von: x.m.von, bis: x.m.bis, wort: x.m.wort, text: 'Prüfe «' + x.m.wort + '» mit der Regel.', hilfe: rg.tipp, ersatz: x.s }; }),
        live: liveQuote(gel, gut.length, 'Wörtern richtig') };
    };
  }
  ['A7:r-ie', 'A8:r-doppel', 'A9:r-ck', 'A10:r-tz', 'A11:r-ae', 'A12:r-dt', 'A13:r-ig', 'A14:r-h', 'A15:r-v', 'A16:r-ch'].forEach(function (x) { var t = x.split(':'); R[t[0]] = regelPruefer(t[1]); });

  R.A1 = function (ctx) {
    var fehl = ctx.fehlerWoerter.filter(function (m) {
      if (!T.istGross(m.wort)) return true;
      return m.vorschlaege && m.vorschlaege.length && abstand(m.wort, m.vorschlaege[0]) <= 2;
    });
    var n = ctx.woerter, q = n ? fehl.length / n : 0;
    var erg = n < 30 ? 'keine' : (q <= 0.03 ? 'geklappt' : (q <= 0.06 ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: n, tref: n - fehl.length, gut: [], stellen: fehl.map(function (m) { return { von: m.von, bis: m.bis, wort: m.wort, text: 'Prüfe, wie man «' + m.wort + '» schreibt.', hilfe: 'Sprich das Wort langsam in Silben. Kennst du eine Regel dazu?', ersatz: (m.vorschlaege || [])[0] }; }),
      live: n < 30 ? 'Schreib mindestens 30 Wörter.' : 'In deinem Text: ' + fehl.length + (fehl.length === 1 ? ' Wort' : ' Wörter') + ' zum Überprüfen.' };
  };
  R.A2 = function (ctx) {
    var s = ctx.a.saetze.filter(function (x) { return /[A-Za-zÀ-ÿ]/.test(x.text); });
    var fehl = ctx.lk.filter(function (m) { return m.art === 'gross' && /Satz beginnt/.test(m.text); });
    return { erg: quote(s.length, s.length - fehl.length, 3, 0.9), gel: s.length, tref: s.length - fehl.length, gut: [],
      stellen: fehl.map(function (m) { return { von: m.von, bis: m.bis, wort: m.wort, text: 'Wie beginnt ein Satz?', hilfe: 'Jeder Satz beginnt mit einem grossen Buchstaben.', ersatz: (m.vorschlaege || [])[0] }; }),
      live: liveQuote(s.length, s.length - fehl.length, 'Sätzen mit grossem Anfang') };
  };
  R.A3 = function (ctx) {
    var a = ctx.a, PRON_V = /^(ich|du|er|sie|es|wir|ihr|man)$/i;
    var fehl = ctx.lk.filter(function (m) {
      if (m.art !== 'gross' || !/Nomen/.test(m.text)) return false;
      var w = a.woerter.filter(function (x) { return x.von === m.von; })[0], p = w ? a.woerter[w.i - 1] : null;
      return !(p && p.satz === w.satz && PRON_V.test(p.w));   // «ich hofe»: eher ein Verb
    });
    var pos = new Set(fehl.map(function (m) { return m.von; }));
    a.woerter.forEach(function (w) {
      if (!w.zahl && !T.istGross(w.w) && !pos.has(w.von) && /(ung|heit|keit|schaft|nis|tum)$/.test(w.w) && w.w.length > 5) { fehl.push({ von: w.von, bis: w.bis, wort: w.w, vorschlaege: [T.gross(w.w)] }); pos.add(w.von); }
    });
    var gut = a.woerter.filter(function (w) { return !w.zahl && T.istGross(w.w) && !w.satzAnfang && !w.rede && !/^(Sie|Ihr|Ihre|Ihnen|Ich)$/.test(w.w) && (!LEX.da || lexNomen(w.w) || !LEX(lw(w.w))); }).map(gutVon);
    var gel = gut.length + fehl.length;
    return { erg: quote(gel, gut.length, 3, 0.9), gel: gel, tref: gut.length, gut: gut,
      stellen: fehl.map(function (m) { return { von: m.von, bis: m.bis, wort: m.wort, text: 'Ist «' + m.wort + '» ein Nomen?', hilfe: 'Probe: Kannst du der, die oder das davorsetzen? Wörter auf -ung, -heit, -keit sind Nomen.', ersatz: (m.vorschlaege || [])[0] }; }),
      live: liveQuote(gel, gut.length, 'Nomen gross') };
  };
  R.A5 = function (ctx) {
    verben();
    var a = ctx.a, adj = W.adjektive.set(), gut = [], st = [];
    a.woerter.forEach(function (w, i) {
      var n = a.woerter[i + 1];
      if (!n || n.satz !== w.satz || /[,.!?;:]/.test(a.text.slice(w.bis, n.von))) return;
      var l = lw(w.w), nl = lw(n.w), treffer = false;
      var lxi = LEX(nl), istInf = infinitive.has(nl) || !!(lxi && lxi.k.indexOf('i') >= 0);
      if (/^(beim|zum|vom|im|ins|am|fürs|ans|aufs|übers|durchs|ums)$/.test(l) && istInf && !/sten$/.test(nl)) treffer = true;
      if (/^(etwas|nichts|viel|wenig|allerlei|alles)$/.test(l) && /(es|e)$/.test(nl) && (adj.has(nl.replace(/es$/, '')) || adj.has(nl.replace(/e$/, '')) || adj.has(nl) || lexAdj(nl.replace(/es$/, '')) || lexAdj(nl.replace(/e$/, '')))) treffer = true;
      if (!treffer) return;
      if (T.istGross(n.w)) gut.push(gutVon(n)); else st.push(stelle(n, 'Wird «' + n.w + '» hier zum Nomen?', T.gross(n.w), 'Nach beim, zum, etwas, nichts … wird ein Verb oder Adjektiv zum Nomen und gross geschrieben: beim Spielen, etwas Schönes.'));
    });
    var schonA5 = new Set(st.map(function (x) { return x.von; }));
    ctx.lk.filter(function (m) { return m.typ === 'nominal' && !schonA5.has(m.von); }).forEach(function (m) { st.push({ von: m.von, bis: m.bis, wort: m.wort, text: m.text, hilfe: m.hilfe, ersatz: (m.vorschlaege || [])[0] }); });
    var gel = gut.length + st.length;
    return { erg: quote(gel, gut.length, 2, 1, 0.5), gel: gel, tref: gut.length, gut: gut, stellen: st, live: liveQuote(gel, gut.length, 'richtig gross') };
  };
  R.A6 = function (ctx) {
    verben();
    var a = ctx.a, adj = W.adjektive.set(), lex = W.adjektive.lex(), gut = [], st = [];
    a.woerter.forEach(function (w, i) {
      if (w.zahl || w.satzAnfang || w.rede) return;
      var l = lw(w.w), prev = a.woerter[i - 1];
      var istVA = verbFormen.has(l) || adj.has(l) || (LEX.da && (lexVerb(l) || lexAdj(l)));
      if (!istVA || lex.has(w.w)) return;
      if (T.istGross(w.w) && LEX.da && lexNomen(w.w)) return;   // «das Laufen», «der Kleine»: echtes Nomen
      var nachBegleiter = prev && /^(der|die|das|den|dem|des|ein|eine|einen|einem|beim|zum|vom|im|am|ins|etwas|nichts|viel|wenig|alles|sein|ihr|mein|dein)$/i.test(prev.w);
      if (/[:«„"]\s*$/.test(a.text.slice(prev ? prev.bis : 0, w.von))) return;
      if (T.istGross(w.w)) { if (!nachBegleiter) st.push(stelle(w, 'Ist «' + w.w + '» ein Nomen?', l, 'Verben und Adjektive schreibt man mitten im Satz klein.')); }
      else gut.push(gutVon(w));
    });
    var schon = new Set(st.map(function (x) { return x.von; }));
    ctx.lk.filter(function (m) { return m.art === 'klein' && !schon.has(m.von); }).forEach(function (m) { st.push({ von: m.von, bis: m.bis, wort: m.wort, text: 'Schreibt man «' + m.wort + '» gross?', hilfe: 'Dieses Wort schreibt man mitten im Satz klein.', ersatz: (m.vorschlaege || [])[0] }); });
    var gel = gut.length + st.length;
    return { erg: quote(gel, gut.length, 5, 0.95, 0.8), gel: gel, tref: gut.length, gut: [], stellen: st, live: liveQuote(gel, gut.length, 'klein geschrieben') };
  };
  R.A18 = function (ctx) {
    var st = [];
    ohneRede(ctx.a).forEach(function (w) {
      var l = lw(w.w); if (T.istGross(w.w) && !w.satzAnfang) return;
      if (MUNDART.hasOwnProperty(l) && MUNDART[l]) st.push(stelle(w, 'Ist «' + w.w + '» Mundart?', T.istGross(w.w) ? T.gross(MUNDART[l]) : MUNDART[l], 'Wie heisst das Wort auf Hochdeutsch?'));
    });
    var erg = ctx.woerter < 30 ? 'keine' : (st.length === 0 ? 'geklappt' : (st.length <= 2 ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: ctx.woerter, tref: ctx.woerter - st.length, gut: [], stellen: st, live: st.length ? st.length + ' Mundartwörter im Text.' : 'Kein Mundartwort gefunden.' };
  };
  R.A19 = function (ctx) {
    var a = ctx.a, gel = 0, pos = new Set(), st = [];
    a.woerter.forEach(function (w, i) {
      var l = lw(w.w), p = a.woerter[i - 1];
      if (l === 'dass' || (l === 'das' && p && (/,\s*$/.test(a.text.slice(p.bis, w.von)) || /^so$/i.test(p.w)))) gel++;
    });
    var k = W.regeln.kontext.filter(function (x) { return x.id === 'r-dass'; })[0];
    k.finde(a).forEach(function (f) { if (!pos.has(f.w.von)) { pos.add(f.w.von); st.push(stelle(f.w, 'Stimmt «' + f.w.w + '» hier? ' + f.grund, f.ersatz, k.probe)); } });
    ctx.lk.filter(function (m) { return m.art === 'dass'; }).forEach(function (m) { if (!pos.has(m.von) && !pos.has(m.bis - (m.wort || '').length)) { pos.add(m.von); st.push({ von: m.von, bis: m.bis, wort: m.wort, text: 'Prüfe: das oder dass?', hilfe: k.probe, ersatz: (m.vorschlaege || [])[0] }); } });
    gel = Math.max(gel, st.length);
    return { erg: quote(gel, gel - st.length, 2, 1, 0.6), gel: gel, tref: gel - st.length, gut: [], stellen: st, live: liveQuote(gel, gel - st.length) };
  };
  R.A20 = function (ctx) {
    var a = ctx.a, gel = a.woerter.filter(function (w) { return /^(seit|seid|war|wahr|den|denn|man|ihn|in|ihm|im)$/i.test(w.w) || w.w === 'Mann'; }).length;
    var st = [], pos = new Set();
    W.regeln.kontext.filter(function (k) { return k.id !== 'r-dass'; }).forEach(function (k) {
      k.finde(a).forEach(function (f) { if (!pos.has(f.w.von)) { pos.add(f.w.von); st.push(stelle(f.w, 'Stimmt «' + f.w.w + '» hier? ' + f.grund, f.ersatz, k.probe)); } });
    });
    return { erg: quote(gel, gel - st.length, 5, 0.95, 0.85), gel: gel, tref: gel - st.length, gut: [], stellen: st, live: liveQuote(gel, gel - st.length) };
  };
  R.A21 = function (ctx) {
    var a = ctx.a, st = [], gel = 0;
    a.woerter.forEach(function (w, i) {
      var l = lw(w.w), n = a.woerter[i + 1], p = a.woerter[i - 1];
      var nah = n && n.satz === w.satz && /^\s+$/.test(a.text.slice(w.bis, n.von));
      if (/^(viel|fiel|wieder|wider)$/.test(l) || l === 'mal') gel++;
      if (/^(end|ent)/.test(l) && l.length > 5) gel++;
      if (l === 'viel' && nah && /^(um|hin|herunter|runter|herab|hinunter|ins|vom|aus|auf|zu|in|ihm|mir|ihr|uns)$/i.test(n.w)) st.push(stelle(w, 'Kommt das Wort hier von «fallen»?', T.istGross(w.w) ? 'Fiel' : 'fiel', 'viel = eine grosse Menge. fiel = von fallen (Er fiel hin).'));
      if (l === 'fiel' && ((nah && T.istGross(n.w)) || (p && /^(so|zu|sehr|wie|nicht|ganz|zu)$/i.test(p.w)))) st.push(stelle(w, 'Geht es hier um eine Menge?', T.istGross(w.w) ? 'Viel' : 'viel', 'viel = eine grosse Menge. fiel = von fallen.'));
      if (l === 'wider' && !(n && /^Willen$/.test(n.w))) st.push(stelle(w, 'Heisst es «noch einmal»?', T.istGross(w.w) ? 'Wieder' : 'wieder', 'wieder = noch einmal. wider = gegen (selten).'));
      if (w.w === 'mal' && p && /^(das|dieses|jedes|zum|beim|nächste|nächsten|letzte|letzten|erste|ersten|zweite|dritte|einige|viele|mehrere|vielen|paar)$/i.test(p.w)) st.push(stelle(w, 'Steht hier ein Begleiter davor?', 'Mal', 'das Mal, zum ersten Mal: Mit Begleiter ist es ein Nomen.'));
    });
    ctx.fehlerWoerter.forEach(function (m) {
      var s = (m.vorschlaege || []).filter(function (x) { return /^(end|ent)/i.test(x) && x.replace(/^(end|ent)/i, '') === m.wort.replace(/^(end|ent)/i, ''); })[0];
      if (s) st.push({ von: m.von, bis: m.bis, wort: m.wort, text: 'end- oder ent-?', hilfe: 'end- hat mit Ende zu tun (endlich). Sonst schreibt man ent- (entdecken).', ersatz: s });
    });
    gel = Math.max(gel, st.length);
    return { erg: quote(gel, gel - st.length, 2, 1, 0.6), gel: gel, tref: gel - st.length, gut: [], stellen: st, live: liveQuote(gel, gel - st.length) };
  };
  R.A22 = function (ctx) {
    var st = [], gut = [];
    ZUSAMMEN.forEach(function (z) { T.finde(ctx.text, [z.falsch]).forEach(function (f) { st.push({ von: f.von, bis: f.bis, wort: f.wort, text: 'Schreibt man «' + f.wort + '» so?', hilfe: 'Merke: gar nicht, auf einmal, zum Beispiel, zu Ende, zuerst, zuletzt, wie viel.', ersatz: z.richtig.indexOf('…') < 0 ? z.richtig : f.wort.replace(/\s+/, '') }); }); });
    T.finde(ctx.text, ZUSAMMEN_RICHTIG).forEach(function (f) { gut.push(f); });
    var gel = gut.length + st.length;
    return { erg: quote(gel, gut.length, 1, 1, 0.5), gel: gel, tref: gut.length, gut: gut, stellen: st, live: liveQuote(gel, gut.length) };
  };
  R.A23 = function (ctx) {
    var lw_ = (W.profil && W.profil.lernwoerter()) || [], st = [], gut = [];
    if (!lw_.length) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Du hast noch keine Lernwörter.' };
    var richtig = new Map(), falsch = new Map();
    lw_.forEach(function (x) { richtig.set(lw(x.richtig), x); (x.falsch || []).forEach(function (f) { falsch.set(lw(f), x); }); });
    ctx.a.woerter.forEach(function (w) {
      var l = lw(w.w);
      if (richtig.has(l) && w.w.replace(/^./, function (c) { return c; }) && (w.w === richtig.get(l).richtig || w.satzAnfang)) gut.push(gutVon(w));
      else if (falsch.has(l) || (richtig.has(l) && w.w !== richtig.get(l).richtig && !w.satzAnfang)) { var x = falsch.get(l) || richtig.get(l); st.push(stelle(w, '«' + w.w + '» ist eines deiner Lernwörter. Was hast du dir gemerkt?', x.richtig, x.regel ? 'Denk an die Regel, die zu diesem Wort passt.' : 'Schau dir das Wort genau an.')); }
    });
    ctx.fehlerWoerter.forEach(function (m) { var s = (m.vorschlaege || [])[0]; if (s && richtig.has(lw(s)) && !st.some(function (x) { return x.von === m.von; })) st.push({ von: m.von, bis: m.bis, wort: m.wort, text: '«' + m.wort + '»: Das ist ein Lernwort. Was hast du dir gemerkt?', ersatz: s }); });
    var gel = gut.length + st.length;
    return { erg: quote(gel, gut.length, 1, 1, 0.5), gel: gel, tref: gut.length, gut: gut, stellen: st, live: gel ? gut.length + ' von ' + gel + ' Lernwörtern richtig.' : 'Kein Lernwort im Text.' };
  };
  R.A24 = function (ctx) {
    var k = ctx.doc.korrektur || { selbst: 0, hilfe: 0 }, gel = k.selbst + k.hilfe;
    return { erg: quote(gel, k.selbst, 3, 0.6, 0.4), gel: gel, tref: k.selbst, gut: [], stellen: [], live: gel ? k.selbst + ' von ' + gel + ' Fehlern selbst verbessert.' : 'Noch keine Verbesserungen.' };
  };
  var falschPraet = null;
  R.A25 = function (ctx) {
    if (!falschPraet) {
      falschPraet = new Map();
      var richtigPraet = new Set();
      var DOPPELT = W.menge('backen senden wenden erschrecken hängen stürzen erblicken schaffen bewegen schwingen wiegen');
      W.daten.verben.unregel.forEach(function (z) {
        var t = z.split(/\s+/); if (DOPPELT.has(t[0])) return;
        var f = T.formenVon(t[0]), r = T.regelTeile(t[0]);
        ['v1', 'v2', 'v3', 'v5', 'v6', 'pp'].forEach(function (k) { richtigPraet.add(f[k]); });
        var rf = T.verbFormen(r);
        [['v3', rf.v3, f.v3], ['v6', rf.v6, f.v6], ['v2', rf.v2, f.v2], ['pp', rf.pp, f.pp]].forEach(function (x) { if (x[1] !== x[2]) falschPraet.set(x[1], x[2]); });
      });
      verben();
      Array.from(falschPraet.keys()).forEach(function (f) { if (verbFormen.has(f) || infinitive.has(f) || partizipien.has(f) || richtigPraet.has(f)) falschPraet.delete(f); });
      falschPraet.richtig = richtigPraet;
    }
    var gut = [], st = [];
    ctx.a.woerter.forEach(function (w) {
      var l = w.satzAnfang ? lw(w.w) : w.w;
      if (T.istGross(l)) return;
      if (falschPraet.has(l)) st.push(stelle(w, 'Ist «' + w.w + '» ein unregelmässiges Verb?', falschPraet.get(l), 'Viele Verben ändern in der Vergangenheit ihren Vokal: gehen – ging, rennen – rannte.'));
      else if (falschPraet.richtig.has(l) && !/^(war|hatte|wurde|waren|hatten|wurden)$/.test(l)) gut.push(gutVon(w));
    });
    var gel = gut.length + st.length;
    return { erg: quote(gel, gut.length, 3, 0.9), gel: gel, tref: gut.length, gut: gut, stellen: st, live: liveQuote(gel, gut.length, 'Formen richtig') };
  };

  // ---------------- B ----------------
  R.B1 = function (ctx) {
    var s = ctx.a.saetze.filter(function (x) { return /[A-Za-zÀ-ÿ]/.test(x.text); });
    var fehl = ctx.lk.filter(function (m) { return m.satzende; });
    return { erg: quote(s.length, s.length - fehl.length, 3, 0.9), gel: s.length, tref: s.length - fehl.length, gut: [],
      stellen: fehl.map(function (m) { return { von: m.von, bis: m.bis, wort: m.wort || '', text: 'Was gehört ans Ende eines Satzes?', hilfe: 'Jeder Satz endet mit . ! oder ?', ersatz: m.ersatz }; }), live: liveQuote(s.length, s.length - fehl.length, 'Sätzen mit Schlusszeichen') };
  };
  R.B2 = function (ctx) {
    var gut = T.finde(ctx.text, [/[A-ZÄÖÜ][a-zäöüß]+, (?:[a-z]+ )?[A-ZÄÖÜ][a-zäöüß]+(?:, (?:[a-z]+ )?[A-ZÄÖÜ][a-zäöüß]+)* (?:und|oder|sowie) (?:[a-z]+ )?[A-ZÄÖÜ][a-zäöüß]+/g]);
    var f = W.regeln.findeAufzaehlung(ctx.a);
    var gel = gut.length + f.length;
    return { erg: quote(gel, gut.length, 1, 1, 0.5), gel: gel, tref: gut.length, gut: gut,
      stellen: f.map(function (x) { return { von: x.von, bis: x.bis, wort: x.wort, text: x.text, hilfe: x.hilfe, ersatz: x.ersatz, loesungVon: x.loesungVon, loesungBis: x.loesungBis }; }), live: liveQuote(gel, gut.length, 'Aufzählungen richtig') };
  };
  R.B3 = function (ctx) {
    var a = ctx.a, gel = 0;
    a.woerter.forEach(function (w, i) {
      var l = lw(w.w), p = a.woerter[i - 1];
      if (!KONJ.has(l) || w.satzAnfang || w.rede || !p) return;
      if (/^(und|oder|als|auch|selbst|nur|so|ohne)$/i.test(p.w)) return;
      gel++;
    });
    // Regelwerk 2024 § 73: um/ohne/statt … zu + Infinitiv ist ein Nebensatz, das Komma davor ist Pflicht
    satzListe(a).forEach(function (s) { gel += (s.text.match(/\S\s*,?\s+(um|ohne|statt|anstatt)\s[^,.!?;:]*?\bzu\s+[a-zäöü]+/gi) || []).length; });
    var fehl = ctx.lk.filter(function (m) { return m.art === 'komma' && m.stufe === 'fehler' && m.wort && (KONJ.has(lw(m.wort)) || m.typ === 'infinitiv'); });
    gel = Math.max(gel, fehl.length);
    return { erg: quote(gel, gel - fehl.length, 2, 0.9), gel: gel, tref: gel - fehl.length, gut: [],
      stellen: fehl.map(function (m) { return { von: m.von, bis: m.bis, wort: m.wort, text: 'Was steht vor «' + m.wort + '»?', hilfe: 'Vor weil, dass, wenn, obwohl … steht ein Komma.', ersatz: m.ersatz }; }), live: liveQuote(gel, gel - fehl.length, 'mit Komma') };
  };
  R.B4 = function (ctx) {
    var st = [], gel = 0;
    satzListe(ctx.a).forEach(function (s) {
      var ws = satzWoerter(ctx.a, s); if (ws.length < 4 || !NS_START.has(lw(ws[0].w))) return;
      gel++;
      if (s.text.indexOf(',') < 0) st.push({ von: s.von, bis: ws[ws.length - 1].bis, wort: ws[0].w + ' …', text: 'Der Satz beginnt mit «' + ws[0].w + '». Wo endet der Nebensatz?', hilfe: 'Nach dem Nebensatz kommt ein Komma: Wenn es regnet, bleiben wir drin.' });
    });
    return { erg: quote(gel, gel - st.length, 2, 0.9), gel: gel, tref: gel - st.length, gut: [], stellen: st, live: liveQuote(gel, gel - st.length, 'mit Komma') };
  };
  R.B5 = function (ctx) {
    var gut = T.finde(ctx.text, [/[A-ZÄÖÜ][a-zäöüß]+, (der|die|das|den|dem|deren|dessen) (?=[a-zäöü])/g]);
    var fehl = ctx.lk.filter(function (m) { return m.art === 'komma' && /Relativsatz/.test(m.text); });
    var gel = gut.length + fehl.length;
    return { erg: quote(gel, gut.length, 2, 0.9), gel: gel, tref: gut.length, gut: gut,
      stellen: fehl.map(function (m) { return { von: m.von, bis: m.bis, wort: m.wort, text: 'Beginnt hier ein Relativsatz?', hilfe: 'Ein Relativsatz wird mit Komma abgetrennt: Der Hund, der bellt, …', ersatz: ', ' + m.wort }; }), live: liveQuote(gel, gut.length, 'mit Komma') };
  };
  R.B6 = function (ctx) {
    var gut = T.finde(ctx.text, [/, (aber|sondern)\b/g]);
    var fehl = ctx.lk.filter(function (m) { return m.art === 'komma' && m.wort && /^(aber|sondern)$/i.test(m.wort); });
    var gel = gut.length + fehl.length;
    return { erg: quote(gel, gut.length, 2, 0.9), gel: gel, tref: gut.length, gut: gut,
      stellen: fehl.map(function (m) { return { von: m.von, bis: m.bis, wort: m.wort, text: 'Was steht vor «' + m.wort + '»?', hilfe: 'Vor aber und sondern steht ein Komma.', ersatz: ', ' + m.wort }; }), live: liveQuote(gel, gut.length, 'mit Komma') };
  };
  R.B8 = function (ctx) {
    var reden = ctx.a.reden, f = W.regeln.findeRede(ctx.a).filter(function (x) { return x.stufe === 'fehler'; });
    var schlecht = new Set();
    f.forEach(function (x) { var best = -1, d = 1e9; reden.forEach(function (r, i) { var dd = x.von < r.von ? r.von - x.von : (x.von > r.bis ? x.von - r.bis : 0); if (dd < d) { d = dd; best = i; } }); if (best >= 0) schlecht.add(best); });
    var gel = reden.length;
    return { erg: quote(gel, gel - schlecht.size, 2, 0.9, 0.5), gel: gel, tref: gel - schlecht.size, gut: [],
      stellen: f.map(function (x) { return { von: x.von, bis: x.bis, wort: x.wort, text: x.text, hilfe: x.hilfe, ersatz: x.ersatz, loesungVon: x.loesungVon, loesungBis: x.loesungBis }; }), live: liveQuote(gel, gel - schlecht.size, 'Reden ohne Fehler') };
  };
  R.B9 = function (ctx) {
    verben();
    var st = [], gel = 0;
    satzListe(ctx.a).forEach(function (s) {
      var ws = satzWoerter(ctx.a, s); if (!ws.length) return;
      if (ws.length <= 3 && /[!?]\s*$/.test(s.text)) return;
      gel++;
      var hatVerb = ws.some(function (w) { return (!T.istGross(w.w) || w.satzAnfang) && verbErkannt(lw(w.w)); });
      if (!hatVerb) st.push({ von: s.von, bis: s.bis, wort: s.text.slice(0, 30), text: 'Fehlt in diesem Satz das Verb?', hilfe: 'Ein ganzer Satz braucht ein Verb: Am Morgen gingen wir los.' });
    });
    return { erg: quote(gel, gel - st.length, 5, 0.95, 0.8), gel: gel, tref: gel - st.length, gut: [], stellen: st, live: liveQuote(gel, gel - st.length, 'Sätzen mit Verb') };
  };
  var VORSILBEN = /^(zurück|zusammen|herunter|hinunter|heraus|hinaus|herein|hinein|weiter|entgegen|über|unter|durch|wieder|ent|ver|zer|be|er|ge|emp|miss|an|auf|aus|ein|mit|nach|vor|zu|ab|weg|los|hin|her|um|fest|fort|dar|bei)/;
  var KEIN_VERB = W.menge('nicht jetzt selbst sonst erst fast zuletzt meist bereit nichts etwas recht leicht weit gut kalt laut bunt still stolz satt schlecht echt zart heute morgen gestern bitte danke gerne sehr ganz oft dort nachts');
  function verbErkannt(l) {
    verben();
    if (verbFormen.has(l) || infinitive.has(l) || partizipien.has(l) || T.zeitLexikon().has(l) || lexVerb(l)) return true;
    var m = VORSILBEN.exec(l);
    if (m) { var rest = l.slice(m[0].length); if (rest.length >= 3 && (verbFormen.has(rest) || partizipien.has(rest) || T.zeitLexikon().has(rest))) return true; }
    if (KEIN_VERB.has(l) || W.adjektive.set().has(l)) return false;
    return /^[a-zäöü]{3,}(te|ten|test|tet|tt|st)$/.test(l) || /^[a-zäöü]{4,}[^aeiouäöüst]t$/.test(l);
  }
  P.verbErkannt = verbErkannt;
  R.B10 = function (ctx) {
    if (LEX.da) return b10Lexikon(ctx);
    verben();
    var a = ctx.a, st = [], gel = 0;
    var PRON = { ich: 'ich', du: 'du', er: 'er', es: 'er', wir: 'wir', ihr: 'ihr' };
    var KEY = { ich: '1', du: '2', er: '3', ihr: '5', wir: '6' };
    a.woerter.forEach(function (w, i) {
      if (w.rede) return;
      var p = PRON[lw(w.w)]; if (!p) return;
      [a.woerter[i + 1], a.woerter[i - 1]].forEach(function (v, k) {
        if (!v || v.satz !== w.satz) return;
        var zw = k === 0 ? a.text.slice(w.bis, v.von) : a.text.slice(v.bis, w.von);
        if (!/^\s+$/.test(zw)) return;
        if (lw(w.w) === 'ihr' && k === 0 && T.istGross(v.w)) return;  // "ihr Hund"
        var l = v.satzAnfang ? lw(v.w) : v.w; if (T.istGross(l)) return;
        var e = verbFormen.get(l); if (!e) return;
        if (infinitive.has(l) && p !== 'wir') return;
        gel++;
        if (!e.personen.has(p)) {
          var inf = Array.from(e.verben)[0], f = T.formenVon(inf), z = e.zeiten.has('v') ? 'v' : 'p';
          var richtig = f[z + KEY[p]];
          if (v.satzAnfang && richtig) richtig = T.gross(richtig);
          st.push(stelle(v, 'Passt «' + v.w + '» zu «' + w.w + '»?', richtig, 'ich gehe, du gehst, er geht, wir gehen, ihr geht – ich ging, wir gingen.'));
        }
      });
    });
    return { erg: quote(gel, gel - st.length, 5, 0.95, 0.85), gel: gel, tref: gel - st.length, gut: [], stellen: st, live: liveQuote(gel, gel - st.length, 'passend') };
  };
  /* B10 mit Wortformen-Lexikon: Gelegenheiten = Pronomen direkt neben einem finiten Verb, Fehler kommen vom Lektor */
  function b10Lexikon(ctx) {
    var a = ctx.a, gel = 0, PR_ = /^(ich|du|er|es|sie|wir|ihr|man)$/;
    a.woerter.forEach(function (w, i) {
      if (w.rede || !PR_.test(lw(w.w))) return;
      var n = a.woerter[i + 1], v = a.woerter[i - 1];
      [n, v].some(function (x) {
        if (!x || x.satz !== w.satz || x.rede) return false;
        var o = LEX(x.satzAnfang ? lw(x.w) : x.w);
        if (o && o.v.length && !T.istGross(x.satzAnfang ? lw(x.w) : x.w)) { gel++; return true; }
        return false;
      });
    });
    var st = ctx.lk.filter(function (m) { return m.typ === 'person' || (m.art === 'klein' && m.typ === 'verb'); }).filter(function (m) { return !T.inBereich(m.von, a.reden); })
      .map(function (m) { return { von: m.von, bis: m.bis, wort: m.wort, text: m.text, hilfe: m.hilfe, ersatz: (m.vorschlaege || [])[0] }; });
    gel = Math.max(gel, st.length);
    return { erg: quote(gel, gel - st.length, 5, 0.95, 0.85), gel: gel, tref: gel - st.length, gut: [], stellen: st, live: liveQuote(gel, gel - st.length, 'passend') };
  }
  R.B11 = function (ctx) {
    var z = T.zeitformen(ctx.a), pf = perfektHilfsverben(ctx.a);
    var jetzt = z.jetzt.filter(function (x) { return !pf.has(x.von); }), frueher = z.frueher.concat(z.jetzt.filter(function (x) { return pf.has(x.von); }));
    var j = jetzt.length, v = frueher.length, n = j + v, mehr = Math.max(j, v);
    var minder = j >= v ? frueher : jetzt;
    return { erg: quote(n, mehr, 5, 0.9, 0.75), gel: n, tref: mehr, gut: [],
      stellen: minder.map(function (x) { return { von: x.von, bis: x.bis, wort: x.wort, text: 'Wechselt hier die Zeitform?', hilfe: j >= v ? 'Dein Text steht meistens in der Gegenwart.' : 'Dein Text steht meistens in der Vergangenheit.' }; }),
      live: n ? mehr + ' von ' + n + ' Verben in derselben Zeitform.' : 'Noch keine Verben erkannt.' };
  };
  /* Positionen von hat/ist/sind …, die mit einem Partizip im selben Satz das Perfekt bilden */
  function perfektHilfsverben(a) {
    var pp = TS.partizipien(), r = new Set();
    a.woerter.forEach(function (w) {
      if (w.rede || !/^(hat|habe|hast|haben|habt|ist|bin|bist|sind|seid)$/i.test(w.w)) return;
      if (a.woerter.some(function (x) { return x.satz === w.satz && x !== w && !x.rede && (pp.has(x.w) || /^ge[a-zäöü]{2,}(t|en)$/.test(x.w)); })) r.add(w.von);
    });
    return r;
  }
  R.B12 = function (ctx) {
    var a = ctx.a, z = T.zeitformen(a), pp = TS.partizipien(), perf = [];
    a.woerter.forEach(function (w) {
      if (w.rede || !/^(hat|habe|hast|haben|habt|ist|bin|bist|sind|seid)$/i.test(w.w)) return;
      var teil = a.woerter.filter(function (x) { return x.satz === w.satz && x !== w && !x.rede && (pp.has(x.w) || /^ge[a-zäöü]{2,}(t|en)$/.test(x.w)); });
      if (teil.length) perf.push({ von: w.von, bis: teil[0].bis, wort: w.w + ' … ' + teil[0].w, text: 'Ist das Perfekt?', hilfe: 'Beim Erzählen schreibt man das Präteritum: ging statt ist gegangen, machte statt hat gemacht.' });
    });
    var gel = z.frueher.length + perf.length;
    return { erg: quote(gel, gel - perf.length, 5, 0.9, 0.7), gel: gel, tref: gel - perf.length, gut: [], stellen: perf, live: gel ? (gel - perf.length) + ' von ' + gel + ' Vergangenheitsformen im Präteritum.' : 'Noch keine Vergangenheit im Text.' };
  };
  var DAT = { m: ['dem', 'einem', 'keinem', 'meinem', 'deinem', 'seinem', 'ihrem', 'unserem', 'diesem'], n: ['dem', 'einem', 'keinem', 'meinem', 'deinem', 'seinem', 'ihrem', 'unserem', 'diesem'], f: ['der', 'einer', 'keiner', 'meiner', 'deiner', 'seiner', 'ihrer', 'unserer', 'dieser'], pl: ['den', 'keinen', 'meinen', 'deinen', 'seinen', 'ihren', 'unseren', 'diesen'] };
  var AKK = { m: ['den', 'einen', 'keinen', 'meinen', 'deinen', 'seinen', 'ihren', 'unseren', 'diesen'], n: ['das', 'ein', 'kein', 'mein', 'dein', 'sein', 'ihr', 'unser', 'dieses'], f: ['die', 'eine', 'keine', 'meine', 'deine', 'seine', 'ihre', 'unsere', 'diese'], pl: ['die', 'keine', 'meine', 'deine', 'seine', 'ihre', 'unsere', 'diese'] };
  var ALLE_ART = new Set([].concat.apply([], Object.keys(DAT).map(function (k) { return DAT[k].concat(AKK[k]); })));
  function ersatzArtikel(art, ziel) {
    var fam = ['d', 'ein', 'kein', 'mein', 'dein', 'sein', 'ihr', 'unser', 'dies'];
    for (var i = 0; i < fam.length; i++) {
      var f = fam[i];
      if (art.indexOf(f === 'd' ? 'd' : f) === 0 && (f !== 'd' || /^(der|die|das|den|dem)$/.test(art)) && (f !== 'ein' || /^ein(e|en|em|er|es)?$/.test(art))) {
        return ziel.filter(function (z) { return f === 'd' ? /^(der|die|das|den|dem)$/.test(z) : z.indexOf(f) === 0; })[0];
      }
    }
    return ziel[0];
  }
  R.B13 = function (ctx) {
    if (LEX.da) return b13Lexikon(ctx);
    var a = ctx.a, lex = W.adjektive.lex(), gel = 0, st = [];
    a.woerter.forEach(function (w, i) {
      var l = lw(w.w), fall = /^(mit|von|zu|aus|bei|nach|seit|gegenüber)$/.test(l) ? DAT : (/^(für|durch|gegen|ohne|um)$/.test(l) ? AKK : null);
      if (!fall) return;
      var art = a.woerter[i + 1]; if (!art || art.satz !== w.satz || !ALLE_ART.has(lw(art.w))) return;
      var j = i + 2; while (a.woerter[j] && !T.istGross(a.woerter[j].w) && j <= i + 4) j++;
      var n = a.woerter[j]; if (!n || n.satz !== w.satz) return;
      var info = lex.get(n.w); if (!info) return;
      var g = info.g, erlaubt = fall[g]; if (!erlaubt) return;
      gel++;
      if (erlaubt.indexOf(lw(art.w)) < 0) {
        var r = ersatzArtikel(lw(art.w), erlaubt);
        st.push(stelle(art, 'Passt «' + art.w + '» nach «' + w.w + '»?', r, fall === DAT ? 'Nach mit, von, zu, aus, bei, nach, seit fragt man «wem?»: mit dem Hund, mit der Katze.' : 'Nach für, durch, gegen, ohne, um fragt man «wen?»: für den Hund, für die Katze.'));
      }
    });
    return { erg: quote(gel, gel - st.length, 3, 1, 0.7), gel: gel, tref: gel - st.length, gut: [], stellen: st, live: liveQuote(gel, gel - st.length) };
  };
  /* B13 mit Wortformen-Lexikon: jede Gruppe Begleiter + (Adjektive) + Nomen ist eine Gelegenheit.
     Fehler: Begleiter passt nicht zum Nomen, falsche Adjektiv-Endung, falscher Fall nach Praeposition (Regeln im Lektor) */
  function b13Lexikon(ctx) {
    var a = ctx.a, gel = 0;
    a.woerter.forEach(function (w, i) {
      if (w.rede) return;
      var o = LEX(lw(w.w)); if (!o || !o.t.length) return;
      for (var j = i + 1; j <= i + 3 && a.woerter[j] && a.woerter[j].satz === w.satz; j++) {
        var x = a.woerter[j];
        if (T.istGross(x.w)) { if (lexNomen(x.w)) gel++; return; }
        var ox = LEX(x.w); if (!ox || !ox.a.length) return;
      }
    });
    var st = ctx.lk.filter(function (m) { return m.art === 'grammatik' && /^(kongruenz|fall|endung)$/.test(m.typ) && !T.inBereich(m.von, a.reden); })
      .map(function (m) { return { von: m.von, bis: m.bis, wort: m.wort, text: m.text, hilfe: m.hilfe, ersatz: (m.vorschlaege || [])[0] }; });
    gel = Math.max(gel, st.length);
    return { erg: quote(gel, gel - st.length, 3, 0.95, 0.75), gel: gel, tref: gel - st.length, gut: [], stellen: st, live: liveQuote(gel, gel - st.length) };
  }
  R.B14 = function (ctx) {
    var st = [], s = satzListe(ctx.a);
    s.forEach(function (x) { var n = satzWoerter(ctx.a, x).length, ud = (x.text.match(/\bund dann\b/gi) || []).length; if (n > 30 || ud >= 2) st.push({ von: x.von, bis: x.bis, wort: x.text.slice(0, 30) + '…', text: 'Ist das ein Bandwurmsatz?', hilfe: 'Mach mehrere Sätze daraus. Setz einen Punkt, wo ein neuer Gedanke beginnt.' }); });
    return { erg: s.length < 5 ? 'keine' : (st.length ? (st.length === 1 && s.length >= 10 ? 'teilweise' : 'nicht') : 'geklappt'), gel: s.length, tref: s.length - st.length, gut: [], stellen: st, live: st.length ? st.length + ' sehr lange Sätze.' : 'Keine Bandwurmsätze.' };
  };
  R.B15 = function (ctx) {
    var a = ctx.a, konj = {}, n = 0, gut = [];
    a.woerter.forEach(function (w, i) {
      var l = lw(w.w), p = a.woerter[i - 1];
      var istNS = /^(dass|weil|obwohl|damit|sodass|nachdem|bevor|während|falls|sobald|seitdem|ob)$/.test(l) || (l === 'wenn' && !(p && /^(auch|selbst|nur)$/i.test(p.w)));
      if (l === 'als' && (w.satzAnfang || (p && /,\s*$/.test(a.text.slice(p.bis, w.von))))) istNS = true;
      if (istNS && !w.rede) { n++; konj[l] = 1; gut.push(gutVon(w)); }
    });
    var rel = T.finde(ctx.text, [/[A-ZÄÖÜ][a-zäöüß]+, (der|die|das|den|dem|deren|dessen) (?=[a-zäöü])/g]);
    n += rel.length; if (rel.length) konj.relativ = 1;
    var versch = Object.keys(konj).length;
    var erg = ctx.woerter < 60 ? 'keine' : (n >= 3 && versch >= 2 ? 'geklappt' : (n >= 1 ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: n, tref: n, gut: gut.concat(rel), stellen: [], live: n + ' Nebensätze mit ' + versch + ' verschiedenen Bindewörtern. Ziel: 3 Nebensätze, 2 verschiedene.' };
  };
  R.B17 = function (ctx) {
    if (!ctx.erzaehlend) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Nur bei Erzählungen.' };
    var s = satzListe(ctx.a); if (s.length < 8) return { erg: 'keine', gel: s.length, tref: s.length, gut: [], stellen: [], live: 'Schreib mindestens 8 Sätze.' };
    var ich = [], dritte = 0;
    s.forEach(function (x) {
      var ws = satzWoerter(ctx.a, x).filter(function (w) { return !w.rede; });
      if (ws.some(function (w) { return /^(ich|mich|mir|mein|meine|meinen|meinem|meiner|wir|uns|unser|unsere|unseren)$/i.test(w.w); })) ich.push(x);
      else if (ws.some(function (w) { return /^(er|sie)$/i.test(w.w); })) dritte++;
    });
    var wechsel = ich.length >= 1 && ich.length <= 2 && dritte >= 4;
    return { erg: wechsel ? 'nicht' : 'geklappt', gel: s.length, tref: wechsel ? s.length - ich.length : s.length, gut: [],
      stellen: wechsel ? ich.map(function (x) { return { von: x.von, bis: x.bis, wort: x.text.slice(0, 30), text: 'Wechselst du hier von der er/sie-Form in die ich-Form?', hilfe: 'Bleib bei einer Erzählform: entweder ich-Form oder er/sie-Form.' }; }) : [],
      live: wechsel ? 'Hier wechselt die Erzählform.' : 'Die Erzählform bleibt gleich.' };
  };

  // ---------------- C ----------------
  function wortfeld(ctx, liste, haupt, zielText) {
    var m = formenAus(liste), n = 0, versch = {}, hauptN = 0, gut = [], st = [];
    ohneRede(ctx.a).forEach(function (w) {
      var l = w.satzAnfang ? lw(w.w) : w.w; var inf = m.get(l); if (!inf || T.istGross(l)) return;
      n++; versch[inf] = 1;
      if (haupt.indexOf(inf) >= 0) { hauptN++; st.push(stelle(w, '«' + w.w + '» – geht es genauer?', null, zielText)); } else gut.push(gutVon(w));
    });
    var v = Object.keys(versch).length;
    var erg = n < 3 ? 'keine' : (v >= 3 && hauptN <= n / 2 ? 'geklappt' : (v >= 2 ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: n, tref: n - hauptN, gut: gut, stellen: st, live: v + ' verschiedene Wörter, davon ' + hauptN + '-mal ' + haupt[0] + '. Ziel: 3 verschiedene.' };
  }
  R.C1 = function (ctx) { return wortfeld(ctx, SAGEN, ['sagen'], 'Wie wird es gesagt? rief, flüsterte, fragte, antwortete …'); };
  R.C2 = function (ctx) { return wortfeld(ctx, GEHEN, ['gehen', 'laufen'], 'Wie bewegt sich die Figur? rannte, schlich, stapfte, schlenderte …'); };
  R.C3 = function (ctx) {
    var m = formenAus(['machen', 'tun']), st = [];
    ohneRede(ctx.a).forEach(function (w, i) {
      var l = w.satzAnfang ? lw(w.w) : w.w; if (!m.get(l)) return;
      var nah = ctx.a.woerter.filter(function (x) { return x.satz === w.satz && Math.abs(x.i - w.i) <= 3; });
      if (nah.some(function (x) { return MACHEN_WENDUNG.test(x.w); })) return;
      st.push(stelle(w, 'Was genau wird hier gemacht?', null, 'Wähle ein genaues Verb: bauen, backen, malen, erledigen …'));
    });
    var erg = ctx.woerter < 50 ? 'keine' : (st.length <= 1 ? 'geklappt' : (st.length <= 3 ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: ctx.woerter, tref: 0, gut: [], stellen: st, live: st.length + '-mal machen oder tun. Ziel: höchstens 1-mal.' };
  };
  R.C4 = function (ctx) {
    var sa = TS.satzMitAdjektiv(ctx.a);
    if (LEX.da) {
      var sl = satzListe(ctx.a).filter(function (s) { return satzWoerter(ctx.a, s).length >= 3; }), mit = 0;
      sl.forEach(function (s) { if (satzWoerter(ctx.a, s).some(function (w) { var l = w.satzAnfang ? lw(w.w) : w.w; return !w.rede && !T.istGross(l) && (W.adjektive.set().has(l) || (lexAdj(l) && !lexVerb(l) && !/^(sehr|ganz|so|zu|nur|auch|noch|schon|gern|gerne|mehr|viel|wenig|weiter|fest|bereit)$/.test(l))); })) mit++; });
      sa = { alle: sl.length, mit: mit, anteil: sl.length ? mit / sl.length : 0 };
    }
    var erg = sa.alle < 5 ? 'keine' : (sa.anteil >= 0.4 ? 'geklappt' : (sa.anteil >= 0.25 ? 'teilweise' : 'nicht'));
    var r = W.adjektive.analysiere(ctx.a), st = [];
    r.saetze.forEach(function (S) { if (!S.hatAdj && S.kandidaten.length) { var k = S.kandidaten[0]; st.push(stelle(k.nomen, 'Wie sieht «' + k.nomen.w + '» aus?', null, 'Ein treffendes Adjektiv macht dein Bild genauer.')); } });
    return { erg: erg, gel: sa.alle, tref: sa.mit, gut: [], stellen: st, live: sa.mit + ' von ' + sa.alle + ' Sätzen mit Adjektiv. Ziel: 4 von 10.' };
  };
  R.C5 = function (ctx) {
    var r = W.adjektive.analysiere(ctx.a), adj = W.adjektive.set(), n = 0;
    ohneRede(ctx.a).forEach(function (w) { if (!T.istGross(w.w) && adj.has(lw(w.w))) n++; });
    var st = r.blass.filter(function (b) { return !b.w.rede; }).map(function (b) { return stelle(b.w, '«' + b.w.w + '» sagt nicht viel. Was genau ist ' + b.stamm + '?', null, 'Treffendere Wörter: prächtig, spannend, riesig, winzig …'); });
    var erg = n < 3 ? 'keine' : (st.length <= 1 ? 'geklappt' : (st.length <= 3 ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: n, tref: n - st.length, gut: [], stellen: st, live: st.length + ' blasse Adjektive. Ziel: höchstens 1.' };
  };
  R.C6 = function (ctx) {
    var gut = T.finde(ctx.text, [/\b[a-zäöüß]+(?:e|en|er|es)?\s+wie\s+(?:ein|eine|einen|einem|der|die|das|den|dem)\s+[A-ZÄÖÜ][a-zäöüß]+/g, /\bso\s+[a-zäöüß]+\s+wie\b/g, /\b[a-zäöüß]{3,}er\s+als\s+(?:ein|eine|der|die|das|den|dem|[A-ZÄÖÜ])/g])
      .filter(function (f) { return !T.inBereich(f.von, ctx.a.reden); });
    // «grösser wie» statt «grösser als» (Lektor-Regel): Vergleich gelungen, aber nicht ganz richtig
    var st = ctx.lk.filter(function (m) { return m.typ === 'vergleich' && !T.inBereich(m.von, ctx.a.reden); }).map(function (m) { return { von: m.von, bis: m.bis, wort: m.wort, text: m.text, hilfe: m.hilfe, ersatz: (m.vorschlaege || [])[0] }; });
    var erg = ctx.woerter < 80 ? 'keine' : ziel(gut.length + st.length, 1);
    if (erg === 'geklappt' && st.length) erg = 'teilweise';
    return { erg: erg, gel: gut.length + st.length, tref: gut.length, gut: gut, stellen: st, live: gut.length + (gut.length === 1 ? ' Vergleich' : ' Vergleiche') + '. Ziel: mindestens 1.' + (st.length ? ' Achtung: grösser als, nicht grösser wie.' : '') };
  };
  R.C7 = function (ctx) {
    var s = satzListe(ctx.a), anf = [], st = [], zaehl = {}, paare = 0, drei = false;
    s.forEach(function (x) { var ws = satzWoerter(ctx.a, x); var f = ws[0] ? lw(ws[0].w) : ''; anf.push({ s: x, w: ws[0], f: f }); if (f) zaehl[f] = (zaehl[f] || 0) + 1; });
    for (var i = 1; i < anf.length; i++) {
      if (anf[i].f && anf[i].f === anf[i - 1].f) { paare++; st.push(stelle(anf[i].w, 'Schon wieder «' + anf[i].w.w + '» am Satzanfang.', null, 'Beginne anders: mit einer Zeit (Am Abend …), einem Ort (Im Wald …) oder einem Partizip (Erschöpft …).')); if (i > 1 && anf[i].f === anf[i - 2].f) drei = true; }
    }
    var max = Object.keys(zaehl).reduce(function (m, k) { return Math.max(m, zaehl[k]); }, 0), anteil = s.length ? max / s.length : 0;
    var erg = s.length < 6 ? 'keine' : (!drei && paare <= 2 && anteil <= 0.3 ? 'geklappt' : (!drei && anteil <= 0.45 ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: s.length, tref: s.length - paare, gut: [], stellen: st, live: paare ? paare + '-mal derselbe Anfang hintereinander.' : 'Deine Satzanfänge wechseln.' };
  };
  function satzAnfangZaehlen(ctx, test) {
    var gut = [], s = satzListe(ctx.a);
    s.forEach(function (x) { var ws = satzWoerter(ctx.a, x); if (ws.length && test(ws, x)) gut.push(gutVon(ws[0])); });
    return { s: s, gut: gut };
  }
  R.C8 = function (ctx) {
    var r = satzAnfangZaehlen(ctx, function (ws) { return ZEITORT_START.has(lw(ws[0].w)); });
    var erg = r.s.length < 6 ? 'keine' : ziel(r.gut.length, 2);
    return { erg: erg, gel: r.s.length, tref: r.gut.length, gut: r.gut, stellen: [], live: r.gut.length + ' Sätze beginnen mit Zeit oder Ort. Ziel: 2.' };
  };
  R.C9 = function (ctx) {
    verben();
    var lex = W.adjektive.lex();
    function partizip(w) { var l = lw(w.w); if (lex.has(w.w)) return false; return partizipien.has(l) || (/^ge[a-zäöü]{3,}(t|en)$/.test(l)) || (/[a-zäöü]{3,}end$/.test(l) && infinitive.has(l.replace(/d$/, ''))); }
    var r = satzAnfangZaehlen(ctx, function (ws, x) {
      for (var k = 0; k < Math.min(2, ws.length - 1); k++) {
        if (partizip(ws[k])) { var n = ws[k + 1]; var zw = ctx.text.slice(ws[k].bis, n.von); if (/,/.test(zw) || T.zeitLexikon().has(lw(n.w))) return true; }
      }
      return false;
    });
    var erg = r.s.length < 6 ? 'keine' : ziel(r.gut.length, 1);
    return { erg: erg, gel: r.s.length, tref: r.gut.length, gut: r.gut, stellen: [], live: r.gut.length + ' Sätze beginnen mit einem Partizip. Ziel: 1.' };
  };
  R.C10 = function (ctx) {
    var r = satzAnfangZaehlen(ctx, function (ws, x) { return /^(als|weil|nachdem|obwohl|während|wenn|bevor|sobald|da|damit|falls)$/.test(lw(ws[0].w)) && x.text.indexOf(',') > 0; });
    var erg = r.s.length < 6 ? 'keine' : ziel(r.gut.length, 1);
    return { erg: erg, gel: r.s.length, tref: r.gut.length, gut: r.gut, stellen: [], live: r.gut.length + ' Sätze beginnen mit einem Nebensatz. Ziel: 1.' };
  };
  R.C11 = function (ctx) {
    var s = satzListe(ctx.a), vn = W.menge(W.daten.vornamenText), vorher = null, st = [];
    s.forEach(function (x) {
      var ws = satzWoerter(ctx.a, x).filter(function (w) { return !w.rede && w.w.length >= 4 && !STOPP.has(lw(w.w)) && !vn.has(w.w); });
      var set = new Map(); ws.forEach(function (w) { var k = LEX.da ? lemmaVon(w.w) : lw(w.w); if (STOPP.has(k) || /^(haben|sein|werden|sollen|dürfen|mögen)$/.test(k)) return; if (!set.has(k)) set.set(k, w); });
      if (vorher) set.forEach(function (w, k) { if (vorher.has(k)) st.push(stelle(w, '«' + w.w + '» stand schon im Satz davor.', null, 'Nimm ein anderes Wort oder ein Pronomen: der Hund – das Tier – er.')); });
      vorher = set;
    });
    var erg = s.length < 5 ? 'keine' : (st.length <= Math.floor(s.length / 10) ? 'geklappt' : (st.length <= Math.ceil(s.length / 5) ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: s.length, tref: s.length - st.length, gut: [], stellen: st, live: st.length ? st.length + ' Wortwiederholungen.' : 'Keine Wortwiederholungen.' };
  };
  R.C12 = function (ctx) {
    var s = satzListe(ctx.a), vn = W.menge(W.daten.vornamenText), lex = W.adjektive.lex();
    var namen = {};
    ctx.a.woerter.forEach(function (w) { if (!w.rede && T.istGross(w.w) && (vn.has(w.w) || (!w.satzAnfang && !lex.has(w.w) && !STOPP.has(lw(w.w))))) namen[w.w] = (namen[w.w] || 0) + 1; });
    var st = [], gel = 0;
    Object.keys(namen).forEach(function (n) {
      if (namen[n] < 3 || !vn.has(n) && namen[n] < 4) return;
      gel += namen[n];
      var lauf = 0;
      s.forEach(function (x) {
        var w = satzWoerter(ctx.a, x).filter(function (y) { return y.w === n && !y.rede; })[0];
        if (w) { lauf++; if (lauf >= 3) st.push(stelle(w, '«' + n + '» steht schon in den Sätzen davor.', null, 'Ersetze den Namen auch mal durch er, sie oder es.')); } else lauf = 0;
      });
    });
    var erg = gel < 3 ? 'keine' : (st.length ? (st.length === 1 ? 'teilweise' : 'nicht') : 'geklappt');
    return { erg: erg, gel: gel, tref: gel - st.length, gut: [], stellen: st, live: st.length ? 'Ein Name steht dreimal hintereinander.' : 'Gut abgewechselt.' };
  };
  function nurErz(ctx, extra) { return ctx.erzaehlend || (extra && extra.indexOf(ctx.sorte) >= 0); }
  R.C13 = function (ctx) {
    if (!nurErz(ctx)) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Nur bei Erzählungen.' };
    var gut = TS.finde(ctx.a, TS.gefuehle, null, false);
    var erg = ctx.woerter < 60 ? 'keine' : ziel(gut.length, 2);
    return { erg: erg, gel: gut.length, tref: gut.length, gut: gut, stellen: [], live: gut.length + ' Gefühlswörter. Ziel: 2.' };
  };
  R.C14 = function (ctx) {
    if (!nurErz(ctx, ['beschreibung'])) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Nur bei Erzählungen und Beschreibungen.' };
    var sinne = 0, gut = [];
    Object.keys(TS.sinne).forEach(function (k) { var f = TS.finde(ctx.a, TS.sinne[k], null, false); if (f.length) { sinne++; gut = gut.concat(f); } });
    var erg = ctx.woerter < 60 ? 'keine' : ziel(sinne, 2);
    return { erg: erg, gel: sinne, tref: sinne, gut: gut, stellen: [], live: sinne + ' Sinne (hören, riechen, fühlen, schmecken). Ziel: 2.' };
  };
  R.C15 = function (ctx) {
    if (!nurErz(ctx)) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Nur bei Erzählungen.' };
    var n = ctx.a.reden.length, erg = ctx.woerter < 80 ? 'keine' : ziel(n, 2);
    return { erg: erg, gel: n, tref: n, gut: ctx.a.reden.map(function (r) { return { von: r.von, bis: r.bis, wort: ctx.text.slice(r.von, r.bis) }; }), stellen: [], live: n + (n === 1 ? ' Rede' : ' Reden') + '. Ziel: 2.' };
  };
  R.C16 = function (ctx) {
    if (!nurErz(ctx)) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Nur bei Erzählungen.' };
    var hp = ctx.ab.hauptteil.bis > ctx.ab.hauptteil.von ? ctx.ab.hauptteil : null;
    var gut = TS.finde(ctx.a, TS.spannung, hp, true), pl = TS.finde(ctx.a, ['plötzlich'], null, true);
    var st = pl.length > 2 ? pl.slice(2).map(function (f) { return { von: f.von, bis: f.bis, wort: f.wort, text: 'Schon wieder «plötzlich».', hilfe: 'Andere Spannungswörter: auf einmal, im selben Moment, doch dann …' }; }) : [];
    var erg = ctx.woerter < 80 ? 'keine' : (gut.length >= 2 && pl.length <= 2 ? 'geklappt' : (gut.length ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: gut.length, tref: gut.length, gut: gut, stellen: st, live: gut.length + ' Spannungswörter, ' + pl.length + '-mal plötzlich. Ziel: 2 und höchstens 2-mal plötzlich.' };
  };
  R.C17 = function (ctx) {
    var r = TS.finde(ctx.a, TS.listen.REIHENFOLGE, null, true), dann = r.filter(function (f) { return /^dann$/i.test(f.wort); }), versch = {};
    r.forEach(function (f) { versch[lw(f.wort)] = 1; });
    var v = Object.keys(versch).length, erg = r.length < 3 ? 'keine' : (v >= 2 && dann.length / r.length <= 0.4 ? 'geklappt' : (v >= 2 ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: r.length, tref: r.length - dann.length, gut: r.filter(function (f) { return !/^dann$/i.test(f.wort); }),
      stellen: dann.length > 1 ? dann.slice(1).map(function (f) { return { von: f.von, bis: f.bis, wort: f.wort, text: 'Schon wieder «dann».', hilfe: 'Andere Wörter: zuerst, danach, anschliessend, später, schliesslich, kurz darauf.' }; }) : [],
      live: dann.length + '-mal dann, ' + (r.length - dann.length) + ' andere Reihenfolge-Wörter.' };
  };
  R.C18 = function (ctx) {
    var st = [], adj = W.adjektive.set();
    ohneRede(ctx.a).forEach(function (w, i) {
      var l = lw(w.w), n = ctx.a.woerter[i + 1];
      if (UMGANG.has(l) && !(l === 'halt' && T.istGross(w.w))) st.push(stelle(w, 'Ist «' + w.w + '» Umgangssprache?', null, 'Schreib es so, wie man es in einem Buch lesen würde.'));
      if (l === 'voll' && n && n.satz === w.satz && (adj.has(lw(n.w)) || UMGANG.has(lw(n.w)))) st.push(stelle(w, '«voll» als Verstärker ist Umgangssprache.', 'sehr', 'Statt «voll cool» lieber «sehr spannend» oder ein stärkeres Adjektiv.'));
    });
    var erg = ctx.woerter < 40 ? 'keine' : (st.length === 0 ? 'geklappt' : (st.length <= 2 ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: ctx.woerter, tref: ctx.woerter - st.length, gut: [], stellen: st, live: st.length ? st.length + ' Wörter Umgangssprache.' : 'Keine Umgangssprache.' };
  };
  R.C19 = function (ctx) {
    var st = [];
    ohneRede(ctx.a).forEach(function (w) { if (FUELL.has(lw(w.w)) && !T.istGross(w.w)) st.push(stelle(w, 'Brauchst du «' + w.w + '» wirklich?', null, 'Lies den Satz ohne das Wort. Fehlt etwas?')); });
    var rate = ctx.woerter ? st.length * 100 / ctx.woerter : 0;
    var erg = ctx.woerter < 50 ? 'keine' : (rate <= 3 ? 'geklappt' : (rate <= 5 ? 'teilweise' : 'nicht'));
    return { erg: erg, gel: ctx.woerter, tref: ctx.woerter - st.length, gut: [], stellen: st, live: st.length + ' Füllwörter (' + rate.toFixed(1) + ' pro 100 Wörter). Ziel: höchstens 3.' };
  };
  R.C20 = function (ctx) {
    var w = ctx.a.woerter.filter(function (x) { return !x.zahl; }).map(function (x) { return lw(x.w); });
    if (w.length < 100) return { erg: 'keine', gel: w.length, tref: 0, gut: [], stellen: [], live: 'Ab 100 Wörtern messbar.' };
    var summe = 0, n = 0;
    for (var i = 0; i + 50 <= w.length; i += 10) { summe += new Set(w.slice(i, i + 50)).size / 50; n++; }
    var v = summe / n;
    return { erg: v >= 0.7 ? 'geklappt' : (v >= 0.6 ? 'teilweise' : 'nicht'), gel: w.length, tref: Math.round(v * 100), wert: Math.round(v * 100) / 100, gut: [], stellen: [], live: 'Wortvielfalt ' + v.toFixed(2) + ' (Ziel: 0,70).' };
  };

  // ---------------- D ----------------
  R.D1 = function (ctx) {
    var t = ctx.titel.trim(), n = t ? t.split(/\s+/).length : 0, platz = /^(geschichte|text|aufsatz|titel|ohne titel|meine geschichte|bericht|märchen|brief|test)$/i.test(t);
    var ok = t && !platz && (n >= 2 || ctx.sorte === 'gedicht');
    return { erg: ctx.woerter < 20 ? 'keine' : (ok ? 'geklappt' : (t ? 'teilweise' : 'nicht')), gel: 1, tref: ok ? 1 : 0, gut: [], stellen: [], live: t ? (ok ? 'Überschrift: «' + t + '»' : 'Die Überschrift könnte genauer sein.') : 'Noch keine Überschrift.' };
  };
  R.D2 = function (ctx) {
    var n = ctx.ab.anzahl;
    return { erg: ctx.woerter < 80 || ctx.sorte === 'gedicht' ? 'keine' : (n >= 3 ? 'geklappt' : (n === 2 ? 'teilweise' : 'nicht')), gel: 3, tref: Math.min(3, n), gut: [], stellen: [], live: n + (n === 1 ? ' Absatz' : ' Absätze') + '. Ziel: 3.' };
  };
  R.D3 = function (ctx) {
    var s = satzListe(ctx.a), st = [];
    if (s.length < 8 || ctx.sorte === 'gedicht') return { erg: 'keine', gel: s.length, tref: 0, gut: [], stellen: [], live: 'Ab 8 Sätzen messbar.' };
    ctx.a.absaetze.forEach(function (ab) {
      var n = ctx.a.saetze.filter(function (x) { return x.von >= ab.von && x.bis <= ab.bis + 1; }).length;
      var r = ctx.a.reden.filter(function (x) { return x.von >= ab.von && x.bis <= ab.bis + 1; }).length;
      if (n > 8 || r >= 3) st.push({ von: ab.von, bis: Math.min(ab.bis, ab.von + 40), wort: ab.text.slice(0, 30) + '…', text: n > 8 ? 'Dieser Absatz ist sehr lang.' : 'Hier sprechen mehrere Figuren im selben Absatz.', hilfe: 'Beginne einen neuen Absatz, wenn Ort, Zeit oder Sprecher wechseln.' });
    });
    return { erg: st.length ? (st.length === 1 ? 'teilweise' : 'nicht') : 'geklappt', gel: ctx.a.absaetze.length, tref: ctx.a.absaetze.length - st.length, gut: [], stellen: st, live: st.length ? st.length + ' Absätze sind zu lang.' : 'Die Absätze sind gut eingeteilt.' };
  };
  R.D5 = function (ctx) {
    if (!nurErz(ctx, ['bericht'])) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Nur bei Erzählungen und Berichten.' };
    if (ctx.woerter < 40) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Schreib zuerst weiter.' };
    var ein = ctx.ab.einleitung.bis > ctx.ab.einleitung.von ? ctx.ab.einleitung : { von: 0, bis: ctx.text.length };
    var wf = TS.wFragen(ctx.a, ein), n = (wf.wer.length || wf.wir.length ? 1 : 0) + (wf.wo.length ? 1 : 0) + (wf.wann.length ? 1 : 0);
    var fehlt = []; if (!(wf.wer.length || wf.wir.length)) fehlt.push('wer'); if (!wf.wo.length) fehlt.push('wo'); if (!wf.wann.length) fehlt.push('wann');
    return { erg: n === 3 ? 'geklappt' : (n === 2 ? 'teilweise' : 'nicht'), gel: 3, tref: n, gut: wf.wer.concat(wf.wo, wf.wann), stellen: [], live: n === 3 ? 'Wer, wo und wann stehen in der Einleitung.' : 'In der Einleitung fehlt noch: ' + fehlt.join(', ') + '.' };
  };
  R.D6 = function (ctx) {
    if (!nurErz(ctx, ['bericht'])) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Nur bei Erzählungen und Berichten.' };
    if (ctx.woerter < 60) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Schreib zuerst weiter.' };
    var sch = ctx.ab.anzahl >= 3 ? TS.finde(ctx.a, TS.schlussWoerter.concat(TS.listen.FOLGEN || []), ctx.ab.schluss, true) : [];
    return { erg: ctx.ab.anzahl < 3 ? 'nicht' : (sch.length ? 'geklappt' : 'teilweise'), gel: 1, tref: sch.length ? 1 : 0, gut: sch, stellen: [], live: sch.length ? 'Dein Schluss rundet ab.' : 'Wie geht die Geschichte aus?' };
  };
  R.D7 = function (ctx) {
    if (!nurErz(ctx, ['bericht', 'zusammenfassung', 'anleitung'])) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Nur bei Erzählungen, Berichten, Anleitungen und Zusammenfassungen.' };
    var s = ctx.doc.selbst || {};
    return { erg: s.roterFaden ? 'geklappt' : 'keine', gel: 1, tref: s.roterFaden ? 1 : 0, gut: [], stellen: [], live: 'Beim Abschliessen kannst du selbst abhaken, ob du der Reihe nach erzählt hast.' };
  };
  function textsorte(id) {
    return function (ctx) {
      var k = KAT.nachId[id];
      if (ctx.karte) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Bei Schreibkarten zählt die Checkliste der Karte, nicht die Textsorte.' };
      if (k.nur.indexOf(ctx.sorte) < 0) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Wähle beim Schreiben die Textsorte «' + KAT.textsorten.filter(function (t) { return t.id === k.nur[0]; })[0].name + '».' };
      var def = W.module.nachId[k.modul];
      var mctx = { text: ctx.text, titel: ctx.titel, analyse: ctx.a, doc: ctx.doc, daten: (ctx.doc.modulDaten || {})[k.modul] || {}, einstellungen: W.speicher.einstellungen(), speichere: function () {}, neuPruefen: function () {} };
      var r = def.pruefe(mctx);
      var pf = r.kriterien.filter(function (x) { return !x.zusatz; });
      var ok = pf.filter(function (x) { return x.status === 'ok' || (x.selbst && mctx.daten['selbst_' + x.key]); }).length;
      var q = pf.length ? ok / pf.length : 0, voll = id === 'D17' ? 1 : 0.8;
      var fehlt = pf.filter(function (x) { return x.status !== 'ok'; }).map(function (x) { return x.name; });
      return { erg: ctx.woerter < 20 ? 'keine' : (q >= voll ? 'geklappt' : (q >= 0.5 ? 'teilweise' : 'nicht')), gel: pf.length, tref: ok, gut: [], stellen: [],
        live: ok + ' von ' + pf.length + ' Punkten der Checkliste.' + (fehlt.length ? ' Noch offen: ' + fehlt.slice(0, 3).join(', ') + (fehlt.length > 3 ? ' …' : '') + '.' : '') };
    };
  }
  ['D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'D14', 'D15', 'D16', 'D17'].forEach(function (id) { R[id] = textsorte(id); });

  // Nur bei bestimmten Textsorten
  function mitNur(id, f) {
    return function (ctx) {
      var k = KAT.nachId[id];
      if (k.nur && k.nur.indexOf(ctx.sorte) < 0 && !/^D(8|9|1[0-7])$/.test(id)) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Diese Kompetenz zählt nur bei bestimmten Textsorten.' };
      return f(ctx);
    };
  }

 // ---------------- Textmasse und Lesbarkeit (nur Zahlen, fuer die Lehrperson) ----------------
  /* Silben: Vokalgruppen, Doppellaute zaehlen einfach */
  function silben(w) { var m = lw(w).match(/(ie|ei|ai|au|eu|äu|aa|ee|oo|[aeiouäöüy])+/g); return m ? m.length : 1; }
  function mattr(ws, fenster) {
    if (ws.length < fenster) return ws.length ? new Set(ws).size / ws.length : 0;
    var s = 0, n = 0;
    for (var i = 0; i + fenster <= ws.length; i += 5) { s += new Set(ws.slice(i, i + fenster)).size / fenster; n++; }
    return s / n;
  }
  function r1(x) { return Math.round(x * 10) / 10; }
  /* Kennzahlen nach dem Zuercher Textanalyseraster, Bereich 0 (Bezugsgroessen), und Lesbarkeitsformeln:
     LIX (Bjoernsson), Flesch-Lesbarkeit nach Amstad (deutsch), 1. Wiener Sachtextformel (Bamberger/Vanecek, ungefaehre Schulstufe) */
  P.masse = function (ctx) {
    var a = ctx.a, ws = a.woerter.filter(function (w) { return !w.zahl; });
    var n = ws.length, s = satzListe(a).length || 1;
    if (n < 20) return null;
    var sil = 0, lang = 0, mehr = 0, ein = 0;
    ws.forEach(function (w) { var k = silben(w.w); sil += k; if (w.w.length > 6) lang++; if (k >= 3) mehr++; if (k === 1) ein++; });
    var sl = n / s, ms = 100 * mehr / n, iw = 100 * lang / n, es = 100 * ein / n;
    var lix = sl + iw, fl = 180 - sl - 58.5 * (sil / n), wst = 0.1935 * ms + 0.1672 * sl + 0.1297 * iw - 0.0327 * es - 0.875;
    var r = { w: n, sa: s, sl: r1(sl), lix: Math.round(lix), fl: Math.round(fl), wst: r1(wst), mv: Math.round(mattr(ws.map(function (w) { return lw(w.w); }), 50) * 100), ab: ctx.ab.anzahl };
    // Wortschatz (Raster 0.3): Anteil seltener Inhaltswoerter (Haeufigkeitsklasse aus wordfreq)
    if (LEX.da) {
      var inhalt = 0, selten = 0;
      ws.forEach(function (w) {
        if (w.rede) return;
        var o = LEX(w.w) || LEX(lw(w.w)); if (!o || !/[NVA]/.test(o.k) || STOPP.has(lw(w.w))) return;
        inhalt++; if (o.z && o.z <= 3) selten++;
      });
      r.sel = inhalt ? Math.round(100 * selten / inhalt) : 0;
    }
    // Syntax (Raster 0.4): Nebensaetze pro 10 Saetze
    var ns = 0;
    a.woerter.forEach(function (w, i) { var l = lw(w.w), p = a.woerter[i - 1]; if (!w.rede && /^(dass|weil|obwohl|damit|nachdem|bevor|während|falls|sobald|seitdem|ob|wenn|als)$/.test(l) && (w.satzAnfang || (p && /,\s*$/.test(a.text.slice(p.bis, w.von))))) ns++; });
    r.ns = r1(10 * ns / s);
    return r;
  };

  var BEI_GEDICHT = /^(A(1|[3-9]|1\d|2\d)|D1|D17)$/;
  P.pruefe = function (ctx, id) {
    var f = R[id];
    if (id === 'A1' && ctx.karte && ctx.karte.unsinn) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Bei Unsinn-Texten zählen erfundene Wörter nicht als Fehler.' };
    if (ctx.sorte === 'gedicht' && !BEI_GEDICHT.test(id)) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: 'Zählt bei Gedichten nicht.' };
    if (!f) return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: '' };
    try { return mitNur(id, f)(ctx); } catch (e) { console.error('Kompetenz', id, e); return { erg: 'keine', gel: 0, tref: 0, gut: [], stellen: [], live: '' }; }
  };
  P.alle = function (doc, ids) {
    return P.kontext(doc).then(function (ctx) {
      var r = {};
      (ids || KAT.liste.map(function (k) { return k.id; })).forEach(function (id) { var x = P.pruefe(ctx, id); r[id] = { erg: x.erg, gel: x.gel, tref: x.tref, wert: x.wert }; });
      return r;
    });
  };
  P.hat = function (id) { return !!R[id]; };
})();
