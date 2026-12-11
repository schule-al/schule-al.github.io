/* Rechtschreibregeln (Verwechslungen und Satzzeichen) – nach den Regeln auf ilern.ch.
   Diese Woerter gibt es alle; ob sie passen, haengt vom Satz ab. Die Module suchen typische Stellen
   und geben einen Hinweis mit einer Probe. */
(function () {
  'use strict';
  var W = window.W, T = W.text;

  var ARTIKEL = W.menge('der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner keines ' +
    'mein meine meinen meinem meiner dein deine deinen deinem deiner sein seine seinen seinem seiner ihr ihre ihren ihrem ihrer ' +
    'unser unsere unseren unserem euer eure euren eurem dieser diese dieses diesen diesem jeder jede jedes jeden jedem');
  var ARTIKEL_MANN = W.menge('der ein einen dem den des einem eines kein keinen keinem keines jeder jeden jedem dieser diesen diesem mein meinen meinem dein deinen sein seinen ihr ihren unser unseren');
  var ADV = W.menge('nicht auch gestern heute sofort schon noch dann nie immer sehr gern gerne an auf ab mit zu um weg los nach hinterher genau wieder bald jetzt einfach endlich lange nur kaum oft');
  var SUBJEKT = W.menge('ich du er sie es wir ihr man');
  var ZEIT_NOMEN = W.menge('Sommer Winter Herbst Frühling Januar Februar März April Mai Juni Juli August September Oktober November Dezember Moment Augenblick Jahr Monat Unterricht Schlaf Traum Dunkeln Freien Kino Zoo Bett Kreis');
  var ORT = null, NEUTRUM = null;
  function lex() {
    if (ORT) return;
    ORT = new Set(); NEUTRUM = new Set();
    Object.keys(W.daten.nomen).forEach(function (k) {
      W.liste(W.daten.nomen[k]).forEach(function (e) {
        var t = e.split(':'), f = t[0].split('/');
        if (k === 'ort' || k === 'natur' || k === 'wasser') f.forEach(function (x) { ORT.add(x); });
        if (t[1] === 'n') NEUTRUM.add(f[0]);
      });
    });
  }
  function istNeutrum(w) { lex(); return NEUTRUM.has(w) || /(chen|lein|ment|um|nis)$/.test(w); }
  function istVerb(w) { return T.zeitLexikon().has(w.toLowerCase()); }
  function gross(vorbild, w) { return T.istGross(vorbild) ? T.gross(w) : w; }

  /* Nachbarwort im selben Satz, nur durch Leerzeichen getrennt */
  function nah(a, w, richtung) {
    var x = a.woerter[w.i + richtung];
    if (!x || x.satz !== w.satz) return null;
    var zw = richtung > 0 ? a.text.slice(w.bis, x.von) : a.text.slice(x.bis, w.von);
    return /^\s+$/.test(zw) ? x : null;
  }
  function kommaDavor(a, w) {
    var x = a.woerter[w.i - 1];
    if (!x) return null;
    return /^\s*,\s*$/.test(a.text.slice(x.bis, w.von)) ? x : null;
  }
  function satzText(a, w) { var s = a.saetze[w.satz]; return s ? s.text : ''; }

  // ---------------- Verwechslungen ----------------
  var KONTEXT = [
    { id: 'r-ihn', name: 'ihn oder in, ihm oder im', kuerzel: 'ihn',
      kurz: 'Findet Stellen, an denen ihn/in oder ihm/im verwechselt sein könnten.',
      merke: 'ihn und ihm stehen für eine Person, ein Tier oder eine Sache (Fragen: wen? wem?). in und im sagen, wo, wohin oder wann (im = in dem).',
      beispiele: 'Ich sehe ihn. Ich helfe ihm. – Wir sind in der Schule. Im Sommer baden wir.',
      probe: 'Frag nach dem Wort: «Wen?» oder «Wem?» → ihn, ihm. «Wo?», «Wohin?» oder «Wann?» → in, im. Bei «im» hilft auch: Kannst du «in dem» sagen?',
      woerter: /^(ihn|in|ihm|im)$/i,
      finde: function (a) {
        lex();
        var r = [];
        a.woerter.forEach(function (w) {
          var lw = w.w.toLowerCase(), n = nah(a, w, 1), p = nah(a, w, -1);
          if (lw === 'ihn' && n && (ARTIKEL.has(n.w.toLowerCase()) || (T.istGross(n.w) && ORT.has(n.w)))) r.push({ w: w, ersatz: gross(w.w, 'in'), grund: 'Hier geht es vielleicht um einen Ort: wo? wohin?' });
          else if (lw === 'in' && p && istVerb(p.w) && (!n || ADV.has(n.w.toLowerCase()))) r.push({ w: w, ersatz: gross(w.w, 'ihn'), grund: 'Hier fehlt nach «in» der Ort. Ist eine Person gemeint (wen?)?' });
          else if (lw === 'ihm' && n && T.istGross(n.w) && (ORT.has(n.w) || ZEIT_NOMEN.has(n.w))) r.push({ w: w, ersatz: gross(w.w, 'im'), grund: 'Hier geht es vielleicht um einen Ort oder eine Zeit: wo? wann?' });
          else if (lw === 'im' && ((n && ARTIKEL.has(n.w.toLowerCase())) || (!n && p && istVerb(p.w)) || (n && ADV.has(n.w.toLowerCase()) && p && istVerb(p.w)))) r.push({ w: w, ersatz: gross(w.w, 'ihm'), grund: 'Nach «im» fehlt der Ort. Ist eine Person gemeint (wem?)?' });
        });
        return r;
      },
      lp: [['Markiert', '«ihn» vor einem Begleiter oder Ortsnomen («ihn der Schule») → in. «in» direkt nach einem Verb und am Satzende oder vor nicht, auch, gestern, sofort … («Ich sah in nicht») → ihn. «ihm» vor einem Orts- oder Zeitnomen («ihm Wald», «ihm Sommer») → im. «im» vor einem Begleiter («Ich gab im das Buch»), am Satzende nach einem Verb oder vor nicht/auch … → ihm.']] },

    { id: 'r-dass', name: 'das oder dass', kuerzel: 'dass',
      kurz: 'Findet Stellen, an denen das/dass verwechselt sein könnten.',
      merke: '«das» kannst du durch «dieses», «jenes» oder «welches» ersetzen. «dass» kannst du nicht ersetzen. Vor «dass» steht meistens ein Komma.',
      beispiele: 'Das Buch, das (welches) ich lese, ist spannend. – Ich hoffe, dass du kommst.',
      probe: 'Ersatzprobe: Setz «dieses» oder «welches» ein. Passt es? Dann «das». Passt es nicht? Dann «dass».',
      woerter: /^(das|dass)$/i,
      finde: function (a) {
        var r = [];
        a.woerter.forEach(function (w) {
          var lw = w.w.toLowerCase(), k = kommaDavor(a, w), p = nah(a, w, -1);
          if (lw === 'das' && k && !T.istGross(k.w) && !/^(alles|etwas|nichts|vieles|weniges|manches|einiges|das|dies|dasjenige|dasselbe)$/i.test(k.w)) r.push({ w: w, ersatz: 'dass', grund: 'Vor dem Komma steht kein Nomen, auf das sich «das» beziehen kann.' });
          else if (lw === 'das' && p && /^so$/i.test(p.w)) r.push({ w: w, ersatz: 'dass', grund: '«so dass» schreibt man mit ss.' });
          else if (lw === 'dass' && k && T.istGross(k.w) && istNeutrum(k.w)) r.push({ w: w, ersatz: 'das', grund: 'Bezieht sich das Wort auf «' + k.w + '»? Dann «das» (welches).' });
          else if (lw === 'dass' && p && /^(das|ein|kein|mein|dein|sein|dieses)$/i.test(p.w)) r.push({ w: w, ersatz: 'das', grund: 'Nach «' + p.w + '» passt meistens «das».' });
        });
        return r;
      },
      lp: [['Markiert', '«das» nach einem Komma, wenn davor kein Nomen steht (z. B. «Ich weiss, das er kommt») → dass (ausser nach alles, etwas, nichts, vieles …). «so das» → so dass. «dass» nach Komma und sächlichem Nomen («Das Haus, dass ich sah») → das. «dass» nach das, ein, kein, mein … → das.']] },

    { id: 'r-seit', name: 'seit oder seid', kuerzel: 'seit',
      kurz: 'Findet Stellen, an denen seit/seid verwechselt sein könnten.',
      merke: '«seid» gehört zum Verb sein: ihr seid. «seit» hat mit Zeit zu tun: seit gestern, seit einer Woche.',
      beispiele: 'Ihr seid meine Freunde. Seid leise! – Seit Montag ist es kalt.',
      probe: 'Steht «ihr» dabei oder ist es eine Aufforderung (Seid leise!)? Dann «seid». Geht es um Zeit (seit wann?)? Dann «seit».',
      woerter: /^(seit|seid)$/i,
      finde: function (a) {
        var r = [];
        a.woerter.forEach(function (w) {
          var lw = w.w.toLowerCase();
          var umgebung = a.woerter.filter(function (x) { return x.satz === w.satz && Math.abs(x.i - w.i) <= 3; });
          var mitIhr = umgebung.some(function (x) { return /^ihr$/i.test(x.w); });
          var st = satzText(a, w);
          if (lw === 'seid' && !mitIhr && !(w.satzAnfang && /!\s*$/.test(st))) r.push({ w: w, ersatz: gross(w.w, 'seit'), grund: 'Hier steht kein «ihr». Geht es um Zeit?' });
          var p = nah(a, w, -1), n = nah(a, w, 1);
          if (lw === 'seit' && p && /^ihr$/i.test(p.w)) r.push({ w: w, ersatz: 'seid', grund: 'Nach «ihr» kommt das Verb: ihr seid.' });
          else if (lw === 'seit' && w.satzAnfang && n && /^ihr$/i.test(n.w) && /\?\s*$/.test(st)) r.push({ w: w, ersatz: 'Seid', grund: 'Eine Frage mit «ihr»: Seid ihr …?' });
        });
        return r;
      },
      lp: [['Markiert', '«seid» ohne «ihr» in der Nähe (3 Wörter davor oder danach), ausser als Aufforderung am Satzanfang mit Ausrufezeichen → seit. «ihr seit» → seid. «Seit ihr …?» als Frage → Seid.']] },

    { id: 'r-wahr', name: 'war oder wahr', kuerzel: 'wahr',
      kurz: 'Findet Stellen, an denen war/wahr verwechselt sein könnten.',
      merke: '«war» ist eine Form von sein (früher): Es war einmal. «wahr» hat mit der Wahrheit zu tun: Das ist wahr.',
      beispiele: 'Es war kalt. Gestern war ich krank. – Das ist wahr. Ein Traum wird wahr.',
      probe: 'Setz «ist» ein: Passt «es ist kalt»? Dann «war». Kannst du «richtig» oder «stimmt» sagen? Dann «wahr».',
      woerter: /^(war|wahr)$/i,
      finde: function (a) {
        var r = [];
        a.woerter.forEach(function (w) {
          var lw = w.w.toLowerCase(), n = nah(a, w, 1), p = nah(a, w, -1);
          if (lw === 'wahr' && n && !/^(werden|wird|wurde|werde|sein|ist|sind|war|machen|gemacht|geworden|halten|haben|sagen|nehmen|genommen|und|oder|aber|sprechen)$/i.test(n.w)) r.push({ w: w, ersatz: gross(w.w, 'war'), grund: 'Geht es hier um die Wahrheit? Oder ist es eine Form von sein (es war)?' });
          else if (lw === 'war' && p && /^(ist|sind|nicht|bleibt|wird|stimmt|scheint|klingt)$/i.test(p.w) && (!n || /^(werden|wurde|geworden)$/i.test(n.w))) r.push({ w: w, ersatz: 'wahr', grund: 'Geht es hier um die Wahrheit (stimmt, richtig)?' });
          else if (lw === 'war' && n && /^(werden|wurde|geworden)$/i.test(n.w)) r.push({ w: w, ersatz: 'wahr', grund: '«wahr werden»: Etwas wird Wirklichkeit.' });
        });
        return r;
      },
      lp: [['Markiert', '«wahr», wenn im selben Satzteil noch ein Wort folgt, das nicht zu «wahr» passt (nicht werden, sein, machen, und …), z. B. «Es wahr einmal» → war. «war» am Ende eines Satzteils nach ist, sind, nicht, bleibt, stimmt … («Das ist nicht war») → wahr. «war werden» → wahr werden.']] },

    { id: 'r-denn', name: 'den oder denn', kuerzel: 'denn',
      kurz: 'Findet Stellen, an denen den/denn verwechselt sein könnten.',
      merke: '«den» kannst du durch «diesen» oder «welchen» ersetzen (den Mann = diesen Mann). «denn» nennt einen Grund (…, denn er hatte Hunger) oder steht in einer Frage (Wo bist du denn?).',
      beispiele: 'Ich sehe den Hund. Der Hund, den ich sah … – Ich bleibe drin, denn es regnet.',
      probe: 'Ersatzprobe: Passt «diesen» oder «welchen»? Dann «den». Nennt das Wort einen Grund (weil)? Dann «denn».',
      woerter: /^(den|denn)$/i,
      finde: function (a) {
        var r = [];
        a.woerter.forEach(function (w) {
          var lw = w.w.toLowerCase();
          if (lw === 'den' && kommaDavor(a, w)) {
            var n = nah(a, w, 1), n2 = n && nah(a, n, 1), n3 = n2 && nah(a, n2, 1);
            if (n && SUBJEKT.has(n.w.toLowerCase()) && n2 && istVerb(n2.w) && n3 && !/^(und|oder|aber)$/i.test(n3.w)) r.push({ w: w, ersatz: 'denn', grund: 'Nennt der Satzteil einen Grund (weil)?' });
          }
          if (lw === 'denn' && !kommaDavor(a, w) && !w.satzAnfang && !/\?\s*$/.test(satzText(a, w))) {
            var m = nah(a, w, 1), m2 = m && nah(a, m, 1);
            if (m && ((T.istGross(m.w) && !SUBJEKT.has(m.w.toLowerCase())) || (!T.istGross(m.w) && m2 && T.istGross(m2.w) && /(e|en|er|es)$/.test(m.w)))) r.push({ w: w, ersatz: 'den', grund: 'Steht danach ein Nomen? Dann ist es vielleicht der Begleiter «den» (diesen).' });
          }
        });
        return r;
      },
      lp: [['Markiert', '«den» nach einem Komma, wenn danach Subjekt + gebeugtes Verb + weitere Wörter folgen («…, den er hatte Hunger») → denn. Relativsätze («der Hund, den ich sah,») bleiben frei. «denn» ohne Komma davor und nicht in einer Frage, wenn danach ein Nomen oder Adjektiv + Nomen folgt («Er sah denn Hund») → den.']] },

    { id: 'r-man', name: 'Mann oder man', kuerzel: 'man',
      kurz: 'Findet Stellen, an denen Mann/man verwechselt sein könnten.',
      merke: '«Mann» ist eine Person (der Mann, ein Mann). «man» heisst «irgendwelche Leute» oder «jemand»: Man sagt … Das macht man nicht.',
      beispiele: 'Der Mann trägt einen Hut. – Im Winter kann man Schlitten fahren.',
      probe: 'Kannst du «der» oder «ein» davorsetzen und ist eine Person gemeint? Dann «Mann». Kannst du «jemand» einsetzen? Dann «man».',
      woerter: /^(mann|man)$/i,
      finde: function (a) {
        var r = [];
        a.woerter.forEach(function (w) {
          var p = nah(a, w, -1), n = nah(a, w, 1);
          if (w.w.toLowerCase() === 'man') {
            var pp = p && nah(a, p, -1);
            if (p && ARTIKEL_MANN.has(p.w.toLowerCase())) r.push({ w: w, ersatz: 'Mann', grund: 'Vor dem Wort steht ein Begleiter. Ist eine Person gemeint?' });
            else if (p && !T.istGross(p.w) && /(e|en|er)$/.test(p.w) && pp && ARTIKEL_MANN.has(pp.w.toLowerCase())) r.push({ w: w, ersatz: 'Mann', grund: 'Vor dem Wort stehen Begleiter und Adjektiv. Ist eine Person gemeint?' });
          } else if (w.w === 'Mann') {
            var verbDavor = p && istVerb(p.w) && !ARTIKEL.has(p.w.toLowerCase());
            var anfang = w.satzAnfang || (p && /^(dass|wenn|weil|ob|als|wie|so|da|dort|hier|dann|nun|jetzt|heute|oft)$/i.test(p.w));
            if ((verbDavor && (!n || !T.istGross(n.w))) || (anfang && n && istVerb(n.w))) r.push({ w: w, ersatz: w.satzAnfang ? 'Man' : 'man', grund: 'Hier steht kein Begleiter (der, ein). Heisst es «jemand»?' });
          }
        });
        return r;
      },
      lp: [['Markiert', '«man» direkt nach einem Begleiter (der, ein, einen, dem …) oder nach Begleiter + Adjektiv («der alte man») → Mann. «Mann» ohne Begleiter direkt nach einem gebeugten Verb («Da kann Mann nichts machen») oder am Satzanfang bzw. nach dass/wenn/dann … vor einem Verb («Mann kann …») → man.']] }
  ];

  // ---------------- Direkte Rede ----------------
  var AUF = /[«„"“‹]/, ZU = /[»“"”›]/;
  function findeRede(a) {
    var t = a.text, r = [], reden = a.reden, vorEnde = 0;
    reden.forEach(function (rd, k) {
      var geschlossen = ZU.test(t.charAt(rd.bis - 1)) && rd.bis - rd.von > 1;
      var innenVon = rd.von + 1, innenBis = geschlossen ? rd.bis - 1 : rd.bis;
      var innen = t.slice(innenVon, innenBis);
      // Anfang des Satzes vor der Rede
      var b0 = rd.von, mitte = false;
      while (b0 > vorEnde && !/[.!?\n]/.test(t.charAt(b0 - 1))) b0--;
      if (b0 === vorEnde && k > 0 && reden[k - 1].bis === vorEnde && !/\n/.test(t.slice(vorEnde, rd.von))) mitte = true;
      var vor = t.slice(b0, rd.von), vorTrim = vor.replace(/\s+$/, '');
      var vorLetztes = b0 + vorTrim.length;
      // Text nach der Rede bis Satzende oder naechste Rede
      var e = rd.bis; while (e < t.length && !/[.!?\n«„"“‹]/.test(t.charAt(e))) e++;
      var nach = t.slice(rd.bis, e);
      var begleitHinten = /^\s*,?\s*[a-zäöü]/.test(nach) && /[a-zäöü]/.test(nach);
      var begleitVorne = /[A-Za-zÀ-ÿ]/.test(vor);

      if (!geschlossen) r.push({ von: rd.von, bis: rd.bis, stufe: 'fehler', wort: t.slice(rd.von, rd.bis), text: 'Hier fehlt das Schlusszeichen (»).', hilfe: 'Jede wörtliche Rede hat ein Anführungszeichen am Anfang und ein Schlusszeichen am Ende.', ersatz: null });
      if (begleitVorne && !mitte && !/:$/.test(vorTrim)) {
        var lw = /([A-Za-zÀ-ÿß]+)\W*$/.exec(vorTrim);
        var mv = lw ? b0 + lw.index : rd.von - 1;
        r.push({ von: mv, bis: Math.max(mv + 1, vorLetztes), stufe: 'fehler', wort: t.slice(mv, vorLetztes), text: 'Der Begleitsatz steht vor der Rede. Was gehört vor das Anführungszeichen?',
          hilfe: 'Begleitsatz vorne: Er sagte: «…»', loesungVon: vorLetztes, loesungBis: vorLetztes, ersatz: ':', loesungText: 'Doppelpunkt setzen' });
      }
      if (mitte && begleitVorne && !/,$/.test(vorTrim)) {
        r.push({ von: Math.max(b0, vorLetztes - 1), bis: vorLetztes, stufe: 'fehler', wort: t.slice(b0, vorLetztes).trim(), text: 'Der Begleitsatz steht in der Mitte. Was gehört vor den zweiten Teil der Rede?',
          hilfe: 'Begleitsatz in der Mitte: «Komm», sagte er, «wir gehen.»', loesungVon: vorLetztes, loesungBis: vorLetztes, ersatz: ',', loesungText: 'Komma setzen' });
      }
      if (geschlossen && begleitHinten && !/^\s*,/.test(nach)) {
        r.push({ von: rd.bis - 1, bis: rd.bis, stufe: 'fehler', wort: t.charAt(rd.bis - 1), text: 'Nach der Rede kommt der Begleitsatz. Was fehlt nach dem Schlusszeichen?',
          hilfe: 'Begleitsatz hinten: «Komm mit», sagte er.', loesungVon: rd.bis, loesungBis: rd.bis, ersatz: ',', loesungText: 'Komma setzen' });
      }
      if (geschlossen && begleitHinten && /\.\s*$/.test(innen)) {
        var punkt = innenVon + innen.replace(/\s+$/, '').length - 1;
        r.push({ von: punkt, bis: punkt + 1, stufe: 'fehler', wort: '.', text: 'Wenn der Begleitsatz folgt, fällt der Punkt in der Rede weg.',
          hilfe: 'Frage- und Ausrufezeichen bleiben: «Kommst du?», fragte sie.', loesungVon: punkt, loesungBis: punkt + 1, ersatz: '', loesungText: 'Punkt weglassen' });
      }
      var erstes = /[A-Za-zÀ-ÿ]/.exec(innen);
      if (erstes && /[a-zäöüß]/.test(erstes[0]) && !mitte) {
        var p0 = innenVon + erstes.index, wm = /^[A-Za-zÀ-ÿß]+/.exec(t.slice(p0));
        r.push({ von: p0, bis: p0 + (wm ? wm[0].length : 1), stufe: 'fehler', wort: wm ? wm[0] : erstes[0], text: 'Wie beginnt eine wörtliche Rede?',
          hilfe: 'Die wörtliche Rede beginnt mit einem grossen Buchstaben.', ersatz: wm ? T.gross(wm[0]) : null, loesungText: wm ? T.gross(wm[0]) : null });
      }
      if (geschlossen && !begleitHinten && !/[.!?…]\s*$/.test(innen) && innen.trim()) {
        var ende = innenVon + innen.replace(/\s+$/, '').length;
        r.push({ von: Math.max(innenVon, ende - 1), bis: ende, stufe: 'hinweis', wort: innen.trim().split(/\s+/).pop(), text: 'Am Ende dieser Rede fehlt ein Satzzeichen.',
          hilfe: 'Ohne Begleitsatz danach endet die Rede mit . ! oder ? vor dem Schlusszeichen.', loesungVon: ende, loesungBis: ende, ersatz: '.', loesungText: 'Punkt setzen' });
      }
      vorEnde = rd.bis;
      // naechste Rede: nach Satzende neu beginnen
      var s = t.slice(rd.bis, (reden[k + 1] || { von: t.length }).von);
      var se = s.search(/[.!?\n]/);
      if (se >= 0) vorEnde = rd.bis + se + 1;
    });
    return r;
  }

  // ---------------- Kommas bei Aufzaehlungen ----------------
  var vn = null;
  function VORNAMEN() { return vn || (vn = W.menge(W.daten.vornamenText)); }
  var TITEL = W.menge('Frau Herr Tante Onkel Familie Doktor Dr Sankt Bad Grossmutter Grossvater Oma Opa Mami Papi Klasse Schulhaus');
  function findeAufzaehlung(a) {
    var r = [], t = a.text, ws = a.woerter, benutzt = new Set();
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i];
      if (benutzt.has(i) || !T.istGross(w.w) || w.satzAnfang || w.zahl || TITEL.has(w.w) || VORNAMEN().has(w.w)) continue;
      var glieder = [w], x = w;
      for (;;) {
        var n = nah(a, x, 1); if (!n) break;
        var det = null;
        if (/^(ein|eine|einen)$/i.test(n.w)) { det = n; n = nah(a, n, 1); if (!n) break; }
        if (!T.istGross(n.w) || TITEL.has(n.w) || SUBJEKT.has(n.w.toLowerCase())) break;
        glieder.push(n); x = n;
      }
      if (glieder.length < 2) continue;
      var und = nah(a, x, 1);
      if (!und || !/^(und|oder|sowie)$/.test(und.w)) continue;
      var nachUnd = nah(a, und, 1);
      if (nachUnd && /^(ein|eine|einen)$/i.test(nachUnd.w)) nachUnd = nah(a, nachUnd, 1);
      if (!nachUnd || !T.istGross(nachUnd.w)) continue;
      var von = w.von, bis = x.bis, stueck = t.slice(von, bis);
      var ersatz = stueck;
      for (var g = glieder.length - 1; g >= 1; g--) {
        var lueckeVon = glieder[g - 1].bis - von;
        ersatz = ersatz.slice(0, lueckeVon) + ',' + ersatz.slice(lueckeVon);
      }
      r.push({ von: von, bis: bis, stufe: 'hinweis', wort: stueck + ' ' + und.w, text: 'Ist das eine Aufzählung? Was steht zwischen den einzelnen Teilen?',
        hilfe: 'Zwischen den Teilen einer Aufzählung steht ein Komma. Vor «und», «oder», «sowie» steht kein Komma.', ersatz: ersatz, loesungText: ersatz });
      for (var q = i; q <= x.i; q++) benutzt.add(q);
    }
    var re = /([A-Za-zÀ-ÿß]+), ([A-Za-zÀ-ÿß]+(?: [A-Za-zÀ-ÿß]+)?)(,) (und|oder|sowie) ([A-Za-zÀ-ÿß]+)(?=\s*[.!?,;]|\s*$)/g, m;
    while ((m = re.exec(t))) {
      var kp = m.index + m[1].length + 2 + m[2].length;
      if (T.inBereich(kp, a.reden)) continue;
      r.push({ von: kp, bis: kp + 2 + m[4].length, stufe: 'hinweis', wort: ', ' + m[4], text: 'In dieser Aufzählung steht ein Komma vor «' + m[4] + '».',
        hilfe: 'Vor «und», «oder», «sowie» steht in einer Aufzählung kein Komma.', loesungVon: kp, loesungBis: kp + 1, ersatz: '', loesungText: 'Komma weglassen' });
    }
    return r;
  }

  // ---------------- Registrieren ----------------
  function registriereKontext(cfg) {
    W.module.registriere({
      id: cfg.id, name: cfg.name, kuerzel: cfg.kuerzel, gruppe: 'Rechtschreibregeln',
      kurz: cfg.kurz, einsatz: 'jederzeit',
      einsatzText: 'Du kannst das Modul jederzeit einschalten, zum Beispiel wenn du gerade diese Regel übst. Es lässt den Satz in Ruhe, an dem du schreibst. Schaltest du es später ein, wird sofort der ganze Text geprüft.',
      pause: 1100, seitenleiste: 'optional',
      info: {
        so: ['Punktlinie in Orange: Hier könnte das falsche Wort stehen. Das Programm ist sich nicht sicher, prüfe selbst.',
          'Fahre über das Wort. Zuerst bekommst du eine Probe, mit der du es selbst herausfindest.',
          'In der Seitenleiste steht die Regel als Merkkarte, dazu alle Stellen in deinem Text.'],
        rasterTitel: 'Die Regel',
        raster: [{ kriterium: 'Merke', sucht: W.esc(cfg.merke) }, { kriterium: 'Beispiele', sucht: W.esc(cfg.beispiele) }, { kriterium: 'Probe', sucht: W.esc(cfg.probe) }],
        grenzen: 'Beide Wörter gibt es. Ob das richtige dasteht, hängt vom Sinn ab. Das Programm erkennt nur typische Fehler und übersieht manche.'
      },
      pruefe: function (ctx) {
        var funde = cfg.finde(ctx.analyse);
        var alle = ctx.analyse.woerter.filter(function (w) { return cfg.woerter.test(w.w); });
        return { marken: funde.map(function (f) { return { von: f.w.von, bis: f.w.bis, klasse: 'm-regel-h', wort: f.w.w, ersatz: f.ersatz, grund: f.grund }; }),
          abzeichen: funde.length || '', alle: alle,
          status: funde.length ? funde.length + (funde.length === 1 ? ' Stelle' : ' Stellen') + ' zum Überprüfen' : 'Nichts gefunden' };
      },
      tipp: function (m) {
        return { titel: cfg.name, html: 'Stimmt «<b>' + W.esc(m.wort) + '</b>» hier? ' + W.esc(m.grund || ''), hilfe: '<b>Probe:</b> ' + W.esc(cfg.probe),
          loesungKnopf: 'Lösung zeigen', loesung: function () { return [{ text: m.ersatz, ersatz: m.ersatz }]; } };
      },
      panel: function (k, r) {
        var markiert = new Set(W.editor.marken().filter(function (m) { return m.modul === cfg.id; }).map(function (m) { return m.von; }));
        k.innerHTML = '<h3><span class="mini-taste">' + W.esc(cfg.kuerzel) + '</span>' + W.esc(cfg.name) + '</h3>' +
          '<p class="sl-unter" style="color:#e3dccb;font-size:14px"><b>Merke:</b> ' + W.esc(cfg.merke) + '</p><p class="sl-unter">' + W.esc(cfg.beispiele) + '</p>';
        if (!r.alle.length) { k.appendChild(W.el('p', { class: 'sl-leer' }, 'Diese Wörter kommen in deinem Text noch nicht vor.')); return; }
        k.appendChild(W.el('div', { class: 'sl-gruppe' }, 'In deinem Text (orange = prüfen)'));
        var box = W.el('div', { class: 'wortliste' });
        r.alle.slice(0, 30).forEach(function (w) {
          var b = W.el('button', { class: 'k-fund' + (markiert.has(w.von) ? ' problem' : ''), title: 'Im Text zeigen' }, W.esc(w.w));
          b.addEventListener('click', function () { W.editor.zeigeBereiche([{ von: w.von, bis: w.bis }]); });
          box.appendChild(b);
        });
        k.appendChild(box);
      }
    });
    W.daten.lehrpersonen[cfg.id] = {
      ziel: 'Verwechslung «' + cfg.name + '» im eigenen Text erkennen (Regel nach ilern.ch).',
      einsatz: 'Jederzeit, besonders wenn die Regel gerade geübt wird.',
      kriterien: [['Merke', 'Regel für die Kinder', cfg.merke], ['Probe', 'Stufe 1 (Tipp)', cfg.probe]].concat(cfg.lp.map(function (x) { return ['Suche', x[0], x[1]]; }))
        .concat([['Lösung', 'Stufe 2', 'Das andere Wort wird vorgeschlagen und kann eingesetzt werden.']]).map(function (x, i) { return [cfg.kuerzel + (i + 1), x[1], x[2]]; }),
      grenzen: 'Die Suche arbeitet mit Wortmustern, nicht mit dem Sinn. Sie markiert nur typische Fehler (Hinweis, Punktlinie) und übersieht andere. In der Seitenleiste sieht das Kind alle Stellen mit diesen Wörtern und kann sie selbst prüfen.'
    };
  }
  KONTEXT.forEach(registriereKontext);
  W.regeln = W.regeln || {};
  W.regeln.kontext = KONTEXT; W.regeln.findeRede = findeRede; W.regeln.findeAufzaehlung = findeAufzaehlung;

  function registriereSatzzeichen(cfg) {
    W.module.registriere({
      id: cfg.id, name: cfg.name, kuerzel: cfg.kuerzel, gruppe: 'Rechtschreibregeln',
      kurz: cfg.kurz, einsatz: 'jederzeit',
      einsatzText: 'Du kannst das Modul jederzeit einschalten. Es lässt den Satz in Ruhe, an dem du schreibst. Schaltest du es später ein, wird sofort der ganze Text geprüft.',
      pause: 1100, seitenleiste: 'optional',
      info: { so: cfg.so, rasterTitel: 'Die Regeln', raster: cfg.raster, grenzen: cfg.grenzen },
      pruefe: function (ctx) {
        var f = cfg.finde(ctx.analyse);
        return { marken: f.map(function (x) { var m = Object.assign({}, x); m.klasse = x.stufe === 'fehler' ? 'm-regel' : 'm-regel-h'; return m; }),
          abzeichen: f.length || '', anzahl: cfg.zaehle ? cfg.zaehle(ctx.analyse) : null,
          status: f.length ? f.length + (f.length === 1 ? ' Stelle' : ' Stellen') + ' zum Überprüfen' : 'Nichts gefunden' };
      },
      tipp: function (m) {
        return { titel: cfg.name, html: W.esc(m.text), hilfe: '<b>Regel:</b> ' + W.esc(m.hilfe),
          loesungKnopf: m.ersatz != null ? 'Lösung zeigen' : null,
          loesung: m.ersatz != null ? function () { return [{ text: m.loesungText || m.ersatz, ersatz: m.ersatz, von: m.loesungVon != null ? m.loesungVon : m.von, bis: m.loesungBis != null ? m.loesungBis : m.bis }]; } : null };
      },
      panel: function (k, r) {
        k.innerHTML = '<h3><span class="mini-taste">' + W.esc(cfg.kuerzel) + '</span>' + W.esc(cfg.name) + '</h3>' + cfg.karte +
          (r.anzahl != null ? '<p class="sl-unter">' + W.esc(r.anzahl) + '</p>' : '');
        var marken = W.editor.marken().filter(function (m) { return m.modul === cfg.id; });
        if (marken.length) {
          k.appendChild(W.el('div', { class: 'sl-gruppe' }, 'Zum Überprüfen'));
          var box = W.el('div', { class: 'wortliste' });
          marken.forEach(function (m) {
            var b = W.el('button', { class: 'k-fund problem', title: 'Im Text zeigen' }, W.esc((m.wort || '').slice(0, 30) || '…'));
            b.addEventListener('click', function () { W.editor.zeigeBereiche([{ von: m.von, bis: m.bis }]); });
            box.appendChild(b);
          });
          k.appendChild(box);
        }
      }
    });
    W.daten.lehrpersonen[cfg.id] = cfg.lehrperson;
  }

  registriereSatzzeichen({
    id: 'r-rede', name: 'Direkte Rede', kuerzel: '«»',
    kurz: 'Prüft Anführungszeichen, Doppelpunkt, Komma und Grossschreibung bei der wörtlichen Rede.',
    so: ['Wellenlinie in Orange: Hier stimmt ein Satzzeichen bei der wörtlichen Rede wahrscheinlich nicht.',
      'Fahre darüber. Zuerst bekommst du eine Frage und die passende Regel, dann auf Wunsch die Lösung.',
      'In der Seitenleiste stehen die drei Formen der direkten Rede als Merkkarte.'],
    raster: [
      { kriterium: 'Begleitsatz vorne', sucht: 'Er sagte: «Komm mit!» – Doppelpunkt vor dem Anführungszeichen.' },
      { kriterium: 'Begleitsatz hinten', sucht: '«Komm mit», sagte er. – Komma nach dem Schlusszeichen. Der Punkt in der Rede fällt weg, ! und ? bleiben.' },
      { kriterium: 'Begleitsatz in der Mitte', sucht: '«Komm», sagte er, «wir gehen.» – Komma vor und nach dem Begleitsatz.' },
      { kriterium: 'Anfang und Ende', sucht: 'Die Rede beginnt gross. Jede Rede hat ein Anführungs- und ein Schlusszeichen.' }
    ],
    grenzen: 'Das Programm erkennt die Rede nur an den Anführungszeichen « » „ “ ". Fehlen sie ganz, findet es die Rede nicht.',
    karte: '<p class="sl-unter" style="color:#e3dccb;font-size:14px"><b>Merke:</b> Die wörtliche Rede steht zwischen Anführungszeichen, wie in einer Sprechblase.</p>' +
      '<p class="sl-unter" style="color:#e3dccb">Vorne: Er sagte: «Komm mit!»<br>Hinten: «Komm mit», sagte er.<br>«Kommst du?», fragte sie.<br>Mitte: «Komm», sagte er, «wir gehen.»</p>',
    finde: findeRede,
    zaehle: function (a) { return a.reden.length ? 'In deinem Text: ' + a.reden.length + '-mal wörtliche Rede' : 'In deinem Text gibt es noch keine wörtliche Rede.'; },
    lehrperson: {
      ziel: 'Satzzeichen bei der direkten Rede richtig setzen (Regel nach ilern.ch: Begleitsatz vorne, hinten, in der Mitte).',
      einsatz: 'Jederzeit.',
      kriterien: [
        ['D1', 'Schlusszeichen', 'Eine Rede mit Anführungszeichen ohne Schlusszeichen wird als Fehler markiert.'],
        ['D2', 'Begleitsatz vorne', 'Steht im selben Satz vor der Rede Text (Begleitsatz) und endet er nicht mit «:», wird ein fehlender Doppelpunkt gemeldet.'],
        ['D3', 'Begleitsatz in der Mitte', 'Steht zwischen zwei Reden im selben Satz ein Begleitsatz, muss er mit einem Komma enden («Komm», sagte er, «wir gehen.»).'],
        ['D4', 'Begleitsatz hinten', 'Folgt nach dem Schlusszeichen ein klein geschriebenes Wort (sagte er …), muss direkt nach dem Schlusszeichen ein Komma stehen.'],
        ['D5', 'Punkt in der Rede', 'Folgt ein Begleitsatz, darf die Rede nicht mit einem Punkt enden. Frage- und Ausrufezeichen bleiben.'],
        ['D6', 'Grossschreibung', 'Die Rede beginnt mit einem Grossbuchstaben (nicht beim zweiten Teil einer Rede mit Begleitsatz in der Mitte).'],
        ['D7', 'Satzzeichen am Ende (Hinweis)', 'Folgt kein Begleitsatz, sollte die Rede mit . ! ? oder … vor dem Schlusszeichen enden.']
      ],
      grenzen: 'Erkannt werden die Anführungszeichen « » „ “ " und ‹ ›. Gedanken oder Titel in Anführungszeichen werden wie Rede behandelt.'
    }
  });

  registriereSatzzeichen({
    id: 'r-aufz', name: 'Kommas bei Aufzählungen', kuerzel: ',',
    kurz: 'Findet Aufzählungen ohne Kommas und ein Komma zu viel vor «und».',
    so: ['Punktlinie in Orange: In dieser Aufzählung fehlen vielleicht Kommas, oder vor «und» steht ein Komma zu viel.',
      'Fahre darüber. Zuerst kommt die Regel, dann auf Wunsch die Lösung.'],
    raster: [
      { kriterium: 'Hauptregel', sucht: 'Bei Aufzählungen steht zwischen den einzelnen Teilen ein Komma: Äpfel, Birnen, Bananen.' },
      { kriterium: 'Ausnahme', sucht: 'Vor «und», «oder», «sowie» zwischen den letzten zwei Teilen steht kein Komma: Äpfel, Birnen und Bananen.' }
    ],
    grenzen: 'Das Programm findet nur Aufzählungen von Nomen ohne Begleiter (Brot Milch und Käse) oder mit ein/eine/einen. Aufzählungen von Adjektiven, Verben oder Satzteilen erkennt es nicht.',
    karte: '<p class="sl-unter" style="color:#e3dccb;font-size:14px"><b>Merke:</b> Bei Aufzählungen steht zwischen den einzelnen Teilen ein Komma. Vor «und», «oder», «sowie» steht kein Komma.</p>' +
      '<p class="sl-unter">Ich kaufe Brot, Milch, Käse und Äpfel.</p>',
    finde: findeAufzaehlung,
    lehrperson: {
      ziel: 'Kommas bei Aufzählungen setzen (Regel nach ilern.ch).',
      einsatz: 'Jederzeit.',
      kriterien: [
        ['K1', 'Fehlende Kommas (Hinweis)', 'Mindestens zwei gross geschriebene Wörter (nicht am Satzanfang) folgen ohne Komma aufeinander, optional mit ein/eine/einen, und danach kommt und/oder/sowie + Nomen («Brot Milch und Käse», «Am Montag Dienstag und Mittwoch»). Ausgenommen sind Titel wie Frau, Herr, Tante, Onkel.'],
        ['K2', 'Komma vor und (Hinweis)', 'Muster «A, B, und C» bzw. «oder/sowie», wenn nach dem letzten Teil der Satz endet oder ein Satzzeichen folgt. «…, und dann ging er» wird nicht markiert, weil dort ein neuer Satzteil beginnt.']
      ],
      grenzen: 'Aufzählungen von Adjektiven, Verben oder ganzen Satzteilen werden nicht geprüft. Nomen mit der/die/das in einer Reihe («das Auto der Mutter») werden bewusst nicht als Aufzählung gewertet.'
    }
  });
})();
