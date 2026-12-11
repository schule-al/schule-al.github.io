/*
 * Lektor-Kern: Offline-Rechtschreib- und Regelpruefung fuer Deutsch (Schweiz).
 * Laeuft im Web Worker oder direkt im Fenster. Braucht:
 *   self.HunspellAsm   (hunspell-wasm.js)
 *   self.LEKTOR_DATEN  ({aff, dic} aus daten/de_CH_aff.js und daten/de_CH_dic.js)
 *   self.LEKTOR_ZUSATZ (optional, daten/zusatzwoerter.js)
 *
 * Oeffentlich: self.LektorKern = { start(), pruefe(text, optionen), vorschlaege(wort), woerterHinzufuegen(liste) }
 */
(function (global) {
  'use strict';

  var hs = null;            // Hunspell-Instanz
  var erlaubt = new Set();  // zusaetzlich erlaubte Woerter (genau so geschrieben)
  var cache = new Map();    // Wort -> true/false

  // ---------- Wortlisten ----------
  function liste(s) { return new Set(s.split(/\s+/).filter(Boolean)); }

  // Woerter, die nie Nomen sind: mitten im Satz gross geschrieben = Fehler
  var NIE_GROSS = liste(
    'und oder aber denn sondern doch dann da dort hier wo wie was wer wen wem wessen warum weshalb wieso wann ' +
    'als ob wenn weil dass damit obwohl während nachdem bevor seit seitdem sobald solange falls indem sodass ' +
    'ich du er es wir ihr mich mir dich dir ihn ihm uns euch sich mein meine meinen meinem meiner dein deine deinen deinem deiner ' +
    'sein seine seinen seinem seiner unser unsere euer eure ihre ihren ihrem ihrer ' +
    'der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner ' +
    'dieser diese dieses diesen diesem jener jene jenes jeder jede jedes jeden jedem alle allen aller alles ' +
    'mit ohne auf in im ins an am ans zu zum zur von vom aus bei beim nach vor hinter über unter neben zwischen durch für gegen um bis ' +
    'nicht nie niemals immer oft manchmal schon noch auch nur sehr ganz gar so sogar fast etwa ' +
    'plötzlich endlich zuerst danach später sofort gleich bald jetzt heute gestern wieder nochmals ' +
    'ist war sind waren bin bist hat hatte hatten habe hast haben wird wurde wurden werden kann konnte konnten ' +
    'will wollte wollten muss musste mussten darf durfte soll sollte sollten mag mochte möchte ' +
    'ging gingen kam kamen sah sahen sagte sagten rief riefen lief liefen rannte rannten fand fanden ' +
    'sprang sprangen fiel fielen nahm nahmen gab gaben stand standen sass sassen lag lagen ' +
    'schrie schrien fragte fragten antwortete antworteten flüsterte dachte dachten wusste machte machten');

  // Woerter, die "sagen"/"denken" bedeuten (fuer das/dass und woertliche Rede)
  var SAGEN = liste(
    'sagte sagten sagt sage rief riefen ruft fragte fragten fragt flüsterte flüstert schrie schrien schreit ' +
    'antwortete antwortet meinte meint murmelte brüllte brüllt erklärte erklärt erzählte erzählt jubelte stöhnte ' +
    'seufzte lachte kicherte befahl bat');
  var DENKEN = liste(
    'glaube glaubst glaubt glaubte glaubten weiss weisst wusste wussten hoffe hofft hoffte hofften ' +
    'denke denkt dachte dachten finde findet fand merkte merkten sah sahen sehe hörte hörten ' +
    'sagte sagten sagt meinte meint wollte will wünschte wünscht träumte vergass vergisst ' +
    'versprach verspricht freute freut zeigte bemerkte spürte fühlte stellte');
  var PRONOMEN = liste(
    'ich du er sie es wir ihr man mich mir dich dir ihn ihm uns euch sich ' +
    'nicht schon immer gerne gern auch sehr nie heute gestern morgen dort hier jetzt plötzlich bald einmal ' +
    'mein meine dein deine sein seine unser unsere euer eure ihre jemand niemand alle viele');

  // Unterordnende Konjunktionen: vor ihnen steht (mitten im Satz) ein Komma
  var KONJ_FEHLER = liste('dass weil obwohl obgleich sodass nachdem bevor falls sobald indem sondern wenn ob');
  var KONJ_HINWEIS = liste('damit während seitdem solange aber denn bis');
  // Woerter, die direkt vor der Konjunktion stehen duerfen (Komma steht dann davor)
  var VOR_KONJ = liste('so ohne als anstatt statt auch selbst nur gerade sogar erst besonders vor allem außer ausser je');
  var OHNE_KOMMA_DAVOR = liste('und oder sowie beziehungsweise bzw');
  // Satzanfang mit Nebensatz -> spaeter Komma noetig
  var NEBENSATZ_START_FEHLER = liste('wenn weil obwohl nachdem bevor falls sobald dass');
  var NEBENSATZ_START_HINWEIS = liste('als während da damit ob seit seitdem');

  var ABKUERZUNGEN = liste('z.B. z.b. usw. bzw. d.h. u.a. etc. ca. Dr. Hr. Fr. Nr. St. evtl. vgl. inkl. Mio. Mrd. bspw. u. a. z. B. d. h.');
  var VOKALE = /[aeiouäöüyAEIOUÄÖÜY]/;

  // ---------- Hunspell ----------
  function start() {
    if (hs) return Promise.resolve(true);
    var daten = global.LEKTOR_DATEN;
    if (!daten || !daten.aff || !daten.dic) return Promise.reject(new Error('Woerterbuch fehlt'));
    return global.HunspellAsm.loadModule().then(function (factory) {
      var enc = new TextEncoder();
      var a = factory.mountBuffer(enc.encode(daten.aff), 'de_CH.aff');
      var d = factory.mountBuffer(enc.encode(daten.dic), 'de_CH.dic');
      hs = factory.create(a, d);
      if (global.LexikonKern) global.LexikonKern.start();
      // Speicher freigeben: die Texte werden nicht mehr gebraucht
      daten.dic = null; daten.aff = null;
      woerterHinzufuegen(global.LEKTOR_ZUSATZ || []);
      return global.LexikonKern ? global.LexikonKern.start().then(function () { return true; }) : true;
    });
  }

  function woerterHinzufuegen(liste) {
    (liste || []).forEach(function (eintrag) {
      if (!eintrag) return;
      var teile = String(eintrag).split('/');
      var wort = teile[0].trim(); var muster = (teile[1] || '').trim();
      if (!wort) return;
      if (hs) {
        try { if (muster) hs.addWordWithAffix(wort, muster); else hs.addWord(wort); } catch (e) { /* egal */ }
      }
      erlaubt.add(wort);
    });
    cache.clear();
  }

  function korrekt(wort) {
    if (!wort) return true;
    if (erlaubt.has(wort)) return true;
    if (cache.has(wort)) return cache.get(wort);
    var ok = false;
    try { ok = hs.spell(wort); } catch (e) { ok = true; }
    if (cache.size > 20000) cache.clear();
    cache.set(wort, ok);
    return ok;
  }

  function gross(w) { return w.charAt(0).toUpperCase() + w.slice(1); }
  function klein(w) { return w.charAt(0).toLowerCase() + w.slice(1); }
  function istGross(w) { var c = w.charAt(0); return c !== c.toLowerCase() && c === c.toUpperCase(); }

  // ---------- Vorschlaege ----------
  // typische Kinderfehler: zuerst diese Varianten pruefen
  var TAUSCH = [
    ['f', 'v'], ['v', 'f'], ['w', 'v'], ['v', 'w'], ['ss', 's'], ['s', 'ss'], ['ß', 'ss'], ['z', 'tz'], ['tz', 'z'],
    ['k', 'ck'], ['ck', 'k'], ['i', 'ie'], ['ie', 'i'], ['ih', 'i'], ['i', 'ih'], ['e', 'ä'], ['ä', 'e'],
    ['eu', 'äu'], ['äu', 'eu'], ['ei', 'ai'], ['ai', 'ei'], ['t', 'd'], ['d', 't'], ['b', 'p'], ['p', 'b'],
    ['g', 'k'], ['k', 'g'], ['dt', 't'], ['t', 'dt'], ['x', 'chs'], ['chs', 'x'], ['ks', 'chs'], ['cks', 'chs'],
    ['ue', 'ü'], ['oe', 'ö'], ['ae', 'ä'], ['ch', 'sch'], ['sch', 'ch'], ['nk', 'ng'], ['ng', 'nk'],
    ['kw', 'qu'], ['ts', 'z'], ['z', 'ts'], ['scht', 'st'], ['schp', 'sp'], ['ä', 'äh'], ['e', 'eh'],
    ['o', 'oh'], ['u', 'uh'], ['a', 'ah'], ['ü', 'üh'], ['ö', 'öh'], ['eh', 'e'], ['ah', 'a'], ['oh', 'o'],
    ['uh', 'u'], ['ee', 'e'], ['e', 'ee'], ['aa', 'a'], ['a', 'aa'], ['oo', 'o'], ['o', 'oo'], ['y', 'ü'],
    ['ü', 'y'], ['c', 'k'], ['k', 'c'], ['ph', 'f'], ['f', 'ph'], ['th', 't'], ['end', 'ent'], ['ent', 'end'],
    ['ig', 'ich'], ['ich', 'ig'], ['lich', 'lig'], ['lig', 'lich']
  ];

  function kandidatenStufe(wort) {
    var out = new Set();
    var lw = wort;
    TAUSCH.forEach(function (p) {
      var von = p[0], nach = p[1], i = lw.indexOf(von);
      while (i !== -1) {
        out.add(lw.slice(0, i) + nach + lw.slice(i + von.length));
        i = lw.indexOf(von, i + 1);
      }
    });
    // Konsonanten verdoppeln / entdoppeln
    for (var i = 1; i < lw.length; i++) {
      var c = lw.charAt(i);
      if (/[bdfglmnprst]/.test(c)) {
        if (lw.charAt(i - 1) === c) out.add(lw.slice(0, i) + lw.slice(i + 1));
        else out.add(lw.slice(0, i + 1) + c + lw.slice(i + 1));
      }
    }
    // h nach Vokal entfernen
    for (var j = 1; j < lw.length; j++) {
      if (lw.charAt(j) === 'h' && VOKALE.test(lw.charAt(j - 1))) out.add(lw.slice(0, j) + lw.slice(j + 1));
    }
    // vertauschte Nachbarbuchstaben
    for (var k = 0; k < lw.length - 1; k++) {
      out.add(lw.slice(0, k) + lw.charAt(k + 1) + lw.charAt(k) + lw.slice(k + 2));
    }
    out.delete(wort);
    return out;
  }

  function schnelleVorschlaege(wort, max) {
    max = max || 5;
    var treffer = [];
    var gesehen = new Set();
    function teste(k) {
      if (gesehen.has(k)) return; gesehen.add(k);
      if (k.length > 1 && korrekt(k) && treffer.indexOf(k) === -1) treffer.push(k);
    }
    // Gross/Klein
    teste(gross(wort)); teste(klein(wort));
    if (wort === wort.toUpperCase() && wort.length > 1) teste(gross(wort.toLowerCase()));
    teste(wort.toLowerCase());
    var warGross = istGross(wort);
    var basis = warGross ? klein(wort) : wort;
    var stufe1 = kandidatenStufe(basis);
    stufe1.forEach(function (k) { if (warGross) teste(gross(k)); else { teste(k); teste(gross(k)); } });
    if (treffer.length < 2 && wort.length <= 14) {
      // zwei Fehler im selben Wort (begrenzt)
      var n = 0;
      stufe1.forEach(function (k) {
        if (n > 400) return;
        kandidatenStufe(k).forEach(function (k2) { if (n++ < 4000) teste(warGross ? gross(k2) : k2); });
      });
    }
    treffer = treffer.filter(function (k) { return k !== wort; });
    treffer.sort(function (a, b) { return bewertung(wort, a) - bewertung(wort, b); });
    return treffer.slice(0, max);
  }

  function bewertung(wort, k) {
    var d = abstand(wort, k);
    if (istGross(wort) !== istGross(k)) d += 0.6;
    return d;
  }

  function abstand(a, b) {
    a = a.toLowerCase(); b = b.toLowerCase();
    var m = a.length, n = b.length, d = [];
    for (var i = 0; i <= m; i++) { d[i] = [i]; }
    for (var j = 0; j <= n; j++) { d[0][j] = j; }
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        var kosten = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + kosten);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[m][n];
  }

  function vorschlaege(wort, max) {
    max = max || 6;
    var eigene = schnelleVorschlaege(wort, max);
    var hsListe = [];
    try { hsListe = hs.suggest(wort) || []; } catch (e) { hsListe = []; }
    hsListe = hsListe.filter(function (v) {
      if (/[ ]/.test(v) && !/ /.test(wort)) return false;
      if (/-/.test(v) && !/-/.test(wort)) return false;
      return true;
    });
    hsListe = hsListe.filter(function (v) { return v !== wort; });
    hsListe.sort(function (a, b) { return bewertung(wort, a) - bewertung(wort, b); });
    var alle = eigene.slice();
    hsListe.forEach(function (v) { if (alle.indexOf(v) === -1) alle.push(v); });
    return alle.slice(0, max);
  }

  // ---------- Zerlegen ----------
  var WORT_RE = /[A-Za-zÄÖÜäöüßéèêàâçëïîôûÉÈÀ]+(?:['’\-][A-Za-zÄÖÜäöüßéèêàâçëïîôûÉÈÀ]+)*\.?/g;
  var OEFFNEN = '«„“"‹‚\'(';
  var SCHLIESSEN = '»“”"›‘\')';

  function zerlege(text) {
    var tokens = [];
    var m;
    WORT_RE.lastIndex = 0;
    while ((m = WORT_RE.exec(text))) {
      var w = m[0];
      var von = m.index;
      // Punkt gehoert nur bei Abkuerzungen zum Wort
      if (w.slice(-1) === '.') {
        var mitPunkt = w;
        // Abkuerzung mit Folgeteil wie "z.B."
        var rest = text.slice(von);
        var abk = rest.match(/^(z\.\s?b\.|d\.\s?h\.|u\.\s?a\.|usw\.|bzw\.|etc\.|ca\.|dr\.|hr\.|fr\.|nr\.|st\.|evtl\.|vgl\.|inkl\.|bspw\.)/i);
        if (abk) { tokens.push({ w: abk[0], von: von, bis: von + abk[0].length, abk: true }); WORT_RE.lastIndex = von + abk[0].length; continue; }
        w = mitPunkt.slice(0, -1);
        WORT_RE.lastIndex = von + w.length;
      }
      tokens.push({ w: w, von: von, bis: von + w.length });
    }
    return tokens;
  }

  // Saetze: Grenzen nach . ! ? … (ausser Abkuerzungen), auch mit schliessendem Anfuehrungszeichen
  function saetze(text, tokens) {
    var liste = [];
    var start = 0;
    var abkBereiche = tokens.filter(function (t) { return t.abk; }).map(function (t) { return [t.von, t.bis]; });
    function inAbk(i) { return abkBereiche.some(function (b) { return i >= b[0] && i < b[1]; }); }
    var i = 0;
    while (i < text.length) {
      var c = text.charAt(i);
      if (c === '\n') {
        if (text.slice(start, i).trim()) liste.push({ von: start, bis: i, ende: false });
        start = i + 1; i++; continue;
      }
      if ((c === '.' || c === '!' || c === '?' || c === '…') && !inAbk(i)) {
        // Zahlen wie 3.5 nicht trennen
        if (c === '.' && /\d/.test(text.charAt(i - 1) || '') && /\d/.test(text.charAt(i + 1) || '')) { i++; continue; }
        var j = i + 1;
        while (j < text.length && /[.!?…]/.test(text.charAt(j))) j++;
        while (j < text.length && SCHLIESSEN.indexOf(text.charAt(j)) !== -1) j++;
        if (j >= text.length || /\s/.test(text.charAt(j)) || /[A-ZÄÖÜ«„"]/.test(text.charAt(j))) {
          liste.push({ von: start, bis: j, ende: true });
          start = j;
          i = j;
          continue;
        }
      }
      i++;
    }
    if (text.slice(start).trim()) liste.push({ von: start, bis: text.length, ende: false });
    // fuehrende Leerzeichen abschneiden
    liste.forEach(function (s) {
      while (s.von < s.bis && /\s/.test(text.charAt(s.von))) s.von++;
    });
    return liste.filter(function (s) { return s.bis > s.von; });
  }

  /* Unregelmaessige Verben: «rennte» -> zuerst «rannte» vorschlagen (aus dem Wortformen-Lexikon) */
  function verbZuerst(w, liste) {
    var v = global.GrammatikKern && global.GrammatikKern.verbVorschlag ? global.GrammatikKern.verbVorschlag(w) : [];
    return v.concat(liste.filter(function (x) { return v.indexOf(x) < 0; })).slice(0, 5);
  }

  // ---------- Pruefen ----------
  /*
   optionen:
     minWoerter   (Zahl, 0 = aus)   kleinste Wortzahl pro Satz
     maxWoerter   (Zahl, 0 = aus)   ab dieser Wortzahl ein Hinweis
     maxSaetze    (Zahl, 0 = aus)   so viele Saetze sind erlaubt
     erlaubt      (Liste)           zusaetzliche Woerter (z. B. Namen)
     vorschlaege  (true/false)      schnelle Vorschlaege mitliefern (Standard: true)
  */
  function pruefe(text, optionen) {
    optionen = optionen || {};
    text = String(text || '');
    var extra = new Set(optionen.erlaubt || []);
    var meldungen = [];
    var tokens = zerlege(text);
    var satzListe = saetze(text, tokens);
    function melde(m) { meldungen.push(m); }
    function wortOk(w) { return extra.has(w) || korrekt(w); }

    // Token einem Satz zuordnen
    satzListe.forEach(function (s, si) {
      s.tokens = tokens.filter(function (t) { return t.von >= s.von && t.von < s.bis; });
      s.text = text.slice(s.von, s.bis);
      s.nr = si;
    });

    // --- Grammatik mit dem Wortformen-Lexikon (Regeln nach LanguageTool) ---
    if (global.GrammatikKern && optionen.grammatik !== false) {
      try { global.GrammatikKern.pruefe(text, satzListe, melde); } catch (e) { /* Grammatik ist eine Zugabe */ }
    }

    // --- Satzzeichen, Leerzeichen ---
    var re;
    re = /[ \t]+([,.!?;:])/g; var m;
    while ((m = re.exec(text))) {
      // "…" oder Auslassung nach Leerzeichen ok
      if (m[1] === '.' && text.slice(m.index + m[0].length - 1, m.index + m[0].length + 2) === '...') continue;
      melde({ von: m.index, bis: m.index + m[0].length, art: 'leerzeichen', stufe: 'hinweis',
        text: 'Vor einem Satzzeichen steht kein Leerzeichen.', ersatz: m[1] });
    }
    re = /([,;:])([A-Za-zÄÖÜäöü])/g;
    while ((m = re.exec(text))) {
      melde({ von: m.index, bis: m.index + 2, art: 'leerzeichen', stufe: 'fehler',
        text: 'Nach dem Satzzeichen fehlt ein Leerzeichen.', ersatz: m[1] + ' ' + m[2] });
    }
    re = /([a-zäöüß]{2,})([.!?])([A-ZÄÖÜ][a-zäöü])/g;
    while ((m = re.exec(text))) {
      var pos = m.index + m[1].length;
      melde({ von: pos, bis: pos + 2, art: 'leerzeichen', stufe: 'fehler',
        text: 'Nach dem Satzende fehlt ein Leerzeichen.', ersatz: m[2] + ' ' + m[3].charAt(0) });
    }
    re = /([!?]){3,}|\.{4,}|([!?][!?]+)/g;
    while ((m = re.exec(text))) {
      melde({ von: m.index, bis: m.index + m[0].length, art: 'satzzeichen', stufe: 'hinweis',
        text: 'Ein Satzzeichen genügt.', ersatz: m[0].charAt(0) === '.' ? '…' : m[0].charAt(0) });
    }
    re = / {2,}/g;
    while ((m = re.exec(text))) {
      melde({ von: m.index, bis: m.index + m[0].length, art: 'leerzeichen', stufe: 'hinweis',
        text: 'Hier sind zu viele Leerzeichen.', ersatz: ' ' });
    }
    // Anfuehrungszeichen zaehlen
    var auf = (text.match(/[«„]/g) || []).length, zu = (text.match(/[»“]/g) || []).length;
    var gerade = (text.match(/"/g) || []).length;
    if (auf !== zu && !(auf === 0 && zu === 0) || gerade % 2 === 1) {
      melde({ von: 0, bis: 0, art: 'satzzeichen', stufe: 'hinweis', allgemein: true,
        text: 'Prüfe die Anführungszeichen: Jedes öffnende braucht ein schliessendes.' });
    }

    // --- pro Satz ---
    satzListe.forEach(function (s) {
      var tk = s.tokens;
      var woerter = tk.filter(function (t) { return !t.abk; });
      s.woerter = woerter.length;

      // Satzende
      if (!s.ende) {
        var endeVon = s.bis; while (endeVon > s.von && /\s/.test(text.charAt(endeVon - 1))) endeVon--;
        melde({ von: Math.max(s.von, endeVon - 1), bis: endeVon, art: 'satzzeichen', stufe: 'fehler', satzende: true,
          text: 'Am Satzende fehlt ein Punkt, Ausrufezeichen oder Fragezeichen.', ersatz: text.slice(Math.max(s.von, endeVon - 1), endeVon) + '.' });
      }
      // Satzanfang gross
      var erstes = tk[0];
      if (erstes) {
        var zwischen = text.slice(s.von, erstes.von);
        if (!/[0-9]/.test(zwischen) && !istGross(erstes.w) && /^[a-zäöü]/.test(erstes.w)) {
          melde({ von: erstes.von, bis: erstes.bis, wort: erstes.w, art: 'gross', stufe: 'fehler',
            text: 'Ein Satz beginnt mit einem grossen Buchstaben.', vorschlaege: [gross(erstes.w)] });
          erstes.gemeldet = true;
        }
      }
      // Satzlaenge
      if (optionen.minWoerter && woerter.length < optionen.minWoerter && s.ende) {
        melde({ von: s.von, bis: s.bis, art: 'laenge', stufe: 'fehler',
          text: 'Dieser Satz ist sehr kurz. Schreib mindestens ' + optionen.minWoerter + ' Wörter.' });
      }
      if (optionen.maxWoerter && woerter.length > optionen.maxWoerter) {
        melde({ von: s.von, bis: s.bis, art: 'laenge', stufe: 'hinweis',
          text: 'Dieser Satz ist sehr lang. Mach vielleicht zwei Sätze daraus.' });
      }
      // "und dann" mehrfach
      var ud = s.text.match(/\bund dann\b/gi);
      if (ud && ud.length >= 2) {
        melde({ von: s.von, bis: s.bis, art: 'stil', stufe: 'hinweis',
          text: '«und dann» kommt mehrmals vor. Mach lieber mehrere Sätze.' });
      }
      // Nebensatz am Satzanfang ohne Komma
      if (erstes && woerter.length >= 4 && s.text.indexOf(',') === -1) {
        var ew = erstes.w.toLowerCase();
        if (NEBENSATZ_START_FEHLER.has(ew) || NEBENSATZ_START_HINWEIS.has(ew)) {
          melde({ von: s.von, bis: s.bis, art: 'komma', stufe: NEBENSATZ_START_FEHLER.has(ew) ? 'fehler' : 'hinweis',
            text: 'Der Satz beginnt mit «' + erstes.w + '». Nach dem Nebensatz kommt ein Komma (z. B. «Wenn es regnet, bleiben wir drin.»).' });
        }
      }

      // Woerter einzeln
      for (var i = 0; i < tk.length; i++) {
        var t = tk[i];
        if (t.abk) continue;
        var w = t.w;
        var vorText = text.slice(i > 0 ? tk[i - 1].bis : s.von, t.von);
        var satzStartHier = (i === 0) || /[:«„“"‹]\s*$/.test(vorText);
        var vorher = i > 0 ? tk[i - 1] : null;
        var danach = i < tk.length - 1 ? tk[i + 1] : null;

        // ß in der Schweiz
        if (w.indexOf('ß') !== -1) {
          melde({ von: t.von, bis: t.bis, wort: w, art: 'schweiz', stufe: 'fehler',
            text: 'In der Schweiz schreibt man «ss» statt «ß».', vorschlaege: [w.replace(/ß/g, 'ss')] });
          continue;
        }
        // GROSSBUCHSTABEN
        if (w.length > 3 && w === w.toUpperCase() && /[A-ZÄÖÜ]{4,}/.test(w) && !korrekt(w)) {
          melde({ von: t.von, bis: t.bis, wort: w, art: 'gross', stufe: 'fehler',
            text: 'Schreib nicht alles in Grossbuchstaben.', vorschlaege: schnelleVorschlaege(w, 3) });
          continue;
        }
        // gedehnte Woerter "sooooo"
        if (/(.)\1\1/i.test(w)) {
          var kurz = w.replace(/(.)\1{2,}/gi, '$1');
          melde({ von: t.von, bis: t.bis, wort: w, art: 'rechtschreibung', stufe: 'fehler',
            text: 'Ein Buchstabe ist zu oft hintereinander.', vorschlaege: korrekt(kurz) ? [kurz] : schnelleVorschlaege(kurz, 3) });
          continue;
        }
        // Wortwiederholung
        if (vorher && vorher.w.toLowerCase() === w.toLowerCase() && /^\s+$/.test(text.slice(vorher.bis, t.von)) && w.length > 1) {
          melde({ von: vorher.von, bis: t.bis, wort: w, art: 'wiederholung', stufe: 'fehler',
            text: 'Das Wort «' + w + '» steht zweimal hintereinander.', ersatz: vorher.w });
          continue;
        }

        // Rechtschreibung
        if (!wortOk(w)) {
          // Satzanfang: kleingeschriebene Form erlaubt?
          if (satzStartHier && istGross(w) && wortOk(klein(w))) { /* ok */ }
          else if (!istGross(w) && wortOk(gross(w))) {
            if (!t.gemeldet) melde({ von: t.von, bis: t.bis, wort: w, art: 'gross', stufe: 'fehler',
              text: 'Nomen (Namenwörter) schreibt man gross.', vorschlaege: [gross(w)] });
          } else if (t.gemeldet && wortOk(gross(w))) {
            /* schon als Satzanfang gemeldet */
          } else {
            melde({ von: t.von, bis: t.bis, wort: w, art: 'rechtschreibung', stufe: 'fehler', name: istGross(w),
              text: istGross(w) ? 'Dieses Wort kenne ich nicht. Prüfe die Schreibweise. Oder ist es ein Name?'
                : 'Dieses Wort kenne ich nicht. Prüfe die Schreibweise.',
              vorschlaege: optionen.vorschlaege === false ? [] : verbZuerst(w, schnelleVorschlaege(w, 5)) });
          }
          continue;
        }
        // Mitten im Satz faelschlich gross
        if (!satzStartHier && istGross(w) && w !== w.toUpperCase() && NIE_GROSS.has(klein(w)) && !/^(Sie|Ihnen|Ihr|Ihre|Ihren|Ihrem|Ihrer)$/.test(w)) {
          melde({ von: t.von, bis: t.bis, wort: w, art: 'klein', stufe: 'fehler',
            text: 'Dieses Wort schreibt man klein.', vorschlaege: [klein(w)] });
          continue;
        }

        // --- Komma vor Konjunktion ---
        var lw = w.toLowerCase();
        if (vorher && (KONJ_FEHLER.has(lw) || KONJ_HINWEIS.has(lw))) {
          var zwischenText = text.slice(vorher.bis, t.von);
          var hatKomma = /[,;:–—(]/.test(zwischenText) || /[«„"»“]/.test(zwischenText);
          var lv = vorher.w.toLowerCase();
          if (!hatKomma && !OHNE_KOMMA_DAVOR.has(lv) && !(i === 0)) {
            // Komma vor dem Wort davor? (so dass, ohne dass, auch wenn ...)
            var vorvorher = i > 1 ? tk[i - 2] : null;
            var kommaVorVorher = vorvorher ? /[,;:]/.test(text.slice(vorvorher.bis, vorher.von)) : true;
            if (VOR_KONJ.has(lv) && (kommaVorVorher || i === 1)) { /* ok */ }
            else if (VOR_KONJ.has(lv) && OHNE_KOMMA_DAVOR.has(vorvorher ? vorvorher.w.toLowerCase() : '')) { /* ok */ }
            else if (lw === 'wenn' && lv === 'als') { /* als wenn */ }
            else if (lw === 'ob' && lv === 'als') { /* als ob */ }
            else if (lw === 'bis' || lw === 'damit' || lw === 'aber' || lw === 'denn' || lw === 'während' || lw === 'seitdem' || lw === 'solange') {
              var nachW = danach ? danach.w.toLowerCase() : '';
              var weiter = text.slice(t.bis, s.bis);
              var hinweis = false;
              if (lw === 'aber' && (PRONOMEN.has(nachW) || /^(der|die|das|ein|eine|dann|plötzlich)$/.test(nachW)) && woerter.length > 5) hinweis = true;
              if (lw === 'denn' && !/\?/.test(s.text) && (PRONOMEN.has(nachW) || /^(der|die|das|ein|eine)$/.test(nachW))) hinweis = true;
              if (lw === 'damit' && danach && PRONOMEN.has(nachW)) hinweis = true;
              if ((lw === 'während' || lw === 'seitdem' || lw === 'solange') && danach && PRONOMEN.has(nachW)) hinweis = true;
              if (lw === 'bis' && danach && PRONOMEN.has(nachW) && /^(ich|du|er|sie|es|wir|ihr|man)$/.test(nachW)) hinweis = true;
              if (hinweis && weiter.trim().split(/\s+/).length >= 2) {
                melde({ von: vorher.bis, bis: t.bis, wort: w, art: 'komma', stufe: 'hinweis', komma: true,
                  text: 'Verbindet «' + w + '» hier zwei Satzteile? Dann steht davor ein Komma.' });
              }
            } else if (KONJ_FEHLER.has(lw)) {
              var istFehler = true;
              if (lw === 'wenn' && /^(auch|selbst|nur|immer|und|oder)$/.test(lv)) istFehler = false;
              if (lw === 'ob' && !danach) istFehler = false;
              // "sondern" nach "nicht nur ... sondern auch" braucht trotzdem Komma: bleibt Fehler
              if (istFehler) {
                melde({ von: vorher.bis, bis: t.bis, wort: w, art: 'komma', stufe: 'fehler', komma: true,
                  text: 'Vor «' + w + '» steht ein Komma.', ersatz: ', ' + w });
              }
            }
          }
        }

        // indirekte Frage: "Ich weiss nicht, wo ..."
        if (vorher && /^(wo|wie|warum|wann|wieso|weshalb|woher|wohin|wer|was|welche|welcher|welches)$/.test(lw) && danach &&
            (DENKEN.has(vorher.w.toLowerCase()) || /^(nicht|fragte|fragten|fragt|frage|wissen|erklärte|zeigte)$/.test(vorher.w.toLowerCase())) &&
            !/[,;:«„"]/.test(text.slice(vorher.bis, t.von))) {
          melde({ von: vorher.bis, bis: t.bis, wort: w, art: 'komma', stufe: 'hinweis', komma: true,
            text: 'Beginnt mit «' + w + '» ein Nebensatz? Dann steht davor ein Komma («Ich weiss nicht, wo …»).', ersatz: ', ' + w });
        }

        // das/dass
        if (lw === 'das' && vorher) {
          var lv2 = vorher.w.toLowerCase();
          var zw = text.slice(vorher.bis, t.von);
          var nach2 = danach ? danach.w.toLowerCase() : '';
          if (DENKEN.has(lv2) && /^(ich|du|er|sie|es|wir|ihr|man|mein|meine|dein|deine|sein|seine|unser|unsere|alle|niemand|jemand)$/.test(nach2)) {
            melde({ von: /,/.test(zw) ? vorher.bis : t.von, bis: t.bis, wort: w, art: 'dass', stufe: 'hinweis',
              text: 'Meinst du «dass»? «dass» kann man nicht durch «dieses» oder «welches» ersetzen.', vorschlaege: [/,/.test(zw) ? ', dass' : 'dass'] });
          }
        }
        if (lw === 'dass' && vorher && /^(das|ein|kein|mein|dein|sein|ihr|unser|euer)$/.test(vorher.w.toLowerCase()) ) {
          melde({ von: t.von, bis: t.bis, wort: w, art: 'dass', stufe: 'hinweis',
            text: 'Meinst du «das»? Nach «' + vorher.w + '» passt meistens «das».', vorschlaege: ['das'] });
        }

        // Relativsatz ohne Komma (nur Hinweis)
        if (/^(der|die|das|den|dem|deren|dessen|welcher|welche|welches)$/.test(lw) && vorher && istGross(vorher.w) &&
            i > 1 && !/[,;:«„"]/.test(text.slice(vorher.bis, t.von)) && danach && !istGross(danach.w)) {
          var naechstes = i + 2 < tk.length ? tk[i + 2] : null;
          var relativ = PRONOMEN.has(danach.w.toLowerCase()) ||
            (naechstes && !istGross(naechstes.w) && !/(en|e|er|es|em)$/.test(danach.w));
          if (relativ && !NIE_GROSS.has(klein(vorher.w)) && !/^(Sie|Ihr)$/.test(vorher.w)) {
            melde({ von: vorher.bis, bis: t.bis, wort: w, art: 'komma', stufe: 'hinweis', komma: true,
              text: 'Beginnt hier ein Relativsatz («' + vorher.w + ', ' + w + ' …»)? Dann steht davor ein Komma.' });
          }
        }
      }

      // woertliche Rede: «...» sagte er  -> Komma fehlt
      var r1 = /([»“"])\s+([a-zäöü]+)/g; var mm;
      while ((mm = r1.exec(s.text))) {
        if (SAGEN.has(mm[2])) {
          var p = s.von + mm.index + 1;
          melde({ von: p - 1, bis: p, art: 'rede', stufe: 'fehler',
            text: 'Nach der wörtlichen Rede kommt ein Komma: «Komm mit», sagte sie.', ersatz: mm[1] + ',' });
        }
      }
      // sagte sie «...  -> Doppelpunkt fehlt
      var r2 = /([a-zäöüA-ZÄÖÜ]+)\s+([«„"])/g;
      while ((mm = r2.exec(s.text))) {
        var vw = mm[1].toLowerCase();
        var vorWort = (s.text.slice(0, mm.index).match(/([a-zäöü]+)\s*$/) || [])[1];
        if (SAGEN.has(vw) || (/^(sie|er|es|ich|du|wir|ihr)$/.test(vw) && SAGEN.has(vorWort))) {
          var p2 = s.von + mm.index + mm[1].length;
          melde({ von: p2, bis: p2 + 1, art: 'rede', stufe: 'fehler',
            text: 'Vor der wörtlichen Rede kommt ein Doppelpunkt: Sie sagte: «Komm mit!»', ersatz: ': ' + mm[2] });
        }
      }
    });

    // Satzanzahl
    if (optionen.maxSaetze && satzListe.length > optionen.maxSaetze) {
      melde({ von: 0, bis: 0, art: 'laenge', stufe: 'fehler', allgemein: true,
        text: 'Du hast ' + satzListe.length + ' Sätze geschrieben. Erlaubt sind höchstens ' + optionen.maxSaetze + '.' });
    }

    // doppelte Meldungen an derselben Stelle entfernen (Fehler gewinnt)
    meldungen.sort(function (a, b) { return a.von - b.von || (a.stufe === b.stufe ? 0 : (a.stufe === 'fehler' ? -1 : 1)); });
    var sauber = [];
    meldungen.forEach(function (m) {
      var gleich = sauber.some(function (x) { return x.von === m.von && x.bis === m.bis && x.art === m.art; });
      if (!gleich) sauber.push(m);
    });
    sauber.forEach(function (m, i) { m.id = i; });

    // Wortformen fuer die Kompetenz-Pruefung (nur wenn verlangt)
    var lex = null, LK = global.LexikonKern;
    if (optionen.lex && LK && LK.bereit()) {
      lex = {};
      tokens.forEach(function (t) {
        [t.w, klein(t.w), gross(t.w)].forEach(function (w) { if (lex[w] === undefined) { var c = LK.roh(w.replace(/ß/g, 'ss')); if (c) lex[w] = c; } });
        var o = LK.info(t.w.replace(/ß/g, 'ss')) || LK.info(klein(t.w).replace(/ß/g, 'ss'));
        if (o && o.lemma.length && o.v.length) o.lemma.forEach(function (lm) { if (lex['=' + lm] === undefined) lex['=' + lm] = LK.formen(lm).filter(function (f) { var x = LK.info(f); return x && x.v.length; }).map(function (f) { return f + ' ' + LK.roh(f); }).join('\n'); });
      });
    }

    var fehler = sauber.filter(function (m) { return m.stufe === 'fehler'; }).length;
    var woerterGesamt = tokens.filter(function (t) { return !t.abk; }).length;
    return {
      meldungen: sauber,
      fehler: fehler,
      hinweise: sauber.length - fehler,
      woerter: woerterGesamt,
      lex: lex,
      saetze: satzListe.map(function (s) { return { von: s.von, bis: s.bis, text: s.text, woerter: s.woerter, ende: s.ende }; })
    };
  }

  global.LektorKern = {
    start: start,
    pruefe: pruefe,
    vorschlaege: vorschlaege,
    woerterHinzufuegen: woerterHinzufuegen,
    korrekt: function (w) { return korrekt(w); },
    synonyme: function (w) { return global.LexikonKern ? global.LexikonKern.synonyme(w) : null; },
    saetze: function (text) { return saetze(text, zerlege(text)).map(function (s) { return text.slice(s.von, s.bis); }); }
  };
})(typeof self !== 'undefined' ? self : this);
