/* Modul Synonymfinder – markiert Allerweltswoerter (sagte, ging, machte, dann, sehr …) und schlaegt andere Woerter vor */
(function () {
  'use strict';
  var W = window.W, T = W.text;
  var formen = null;      // Wortform -> {verb, form}
  function formenVon(inf) { return T.formenVon(inf); }
  var REIHENFOLGE = ['v3', 'v6', 'p3', 'pp', 'p6', 'v1', 'v2', 'v5', 'p1', 'p2', 'p5', 'inf'];
  function baue() {
    if (formen) return;
    formen = new Map();
    Object.keys(W.daten.synonyme).forEach(function (verb) {
      var f = formenVon(verb);
      REIHENFOLGE.forEach(function (k) { if (f[k] && !formen.has(f[k])) formen.set(f[k], { verb: verb, form: k }); });
    });
  }
  function eintrag(verb) {
    var e = W.daten.synonyme[verb];
    return e && e.verweis ? W.daten.synonyme[e.verweis] : e;
  }

  function pruefe(ctx) {
    baue();
    var a = ctx.analyse, treffer = [], zaehler = {};
    a.woerter.forEach(function (w) {
      if (w.zahl) return;
      var lw = w.satzAnfang ? T.klein(w.w) : w.w;
      var f = formen.get(lw);
      var vorher = a.woerter[w.i - 1];
      var nachher = a.woerter[w.i + 1];
      if (f && f.verb === 'geben' && ((vorher && /^es$/i.test(vorher.w)) || (nachher && /^es$/i.test(nachher.w)))) f = null;   // "es gibt" heisst nicht "geben"
      if (f && !T.istGross(lw)) {
        // "kommen" + Hilfsverb vermeiden: "gegangen" in "ist gegangen" ist trotzdem ok
        treffer.push({ w: w, art: 'verb', verb: f.verb, form: f.form });
        zaehler[f.verb] = (zaehler[f.verb] || 0) + 1;
        return;
      }
      var andere = W.daten.synonymeAndere;
      var key = andere[w.w] ? w.w : (andere[lw] && !T.istGross(lw) ? lw : null);
      if (key) { treffer.push({ w: w, art: 'wort', key: key }); zaehler[key] = (zaehler[key] || 0) + 1; }
    });
    var marken = [];
    treffer.forEach(function (t) {
      var n = zaehler[t.verb || t.key];
      if (t.key === 'dann' && n < 3) return;
      if (t.key === 'plötzlich' && n < 2) return;
      if (t.w.rede && t.art === 'wort') return;
      marken.push({ von: t.w.von, bis: t.w.bis, klasse: 'm-wort', art: t.art, verb: t.verb, form: t.form, key: t.key, wort: t.w.w, anzahl: n, gross: T.istGross(t.w.w) });
    });
    var liste = Object.keys(zaehler).map(function (k) { return { wort: k, n: zaehler[k] }; }).sort(function (x, y) { return y.n - x.n; });
    return { marken: marken, abzeichen: marken.length || '', liste: liste,
      status: marken.length ? marken.length + ' Allerweltswörter markiert' : 'Keine Allerweltswörter gefunden' };
  }

  /* Ergaenzung aus OpenThesaurus (im Lektor), schon in der passenden Form */
  function ausThesaurus(wort, schon) {
    if (!W.lektor.synonyme) return Promise.resolve([]);
    return W.lektor.synonyme(wort).then(function (r) {
      if (!r) return [];
      var aus = [], gesehen = new Set(schon.map(function (x) { return x.text.toLowerCase(); }));
      r.gruppen.forEach(function (g) { g.forEach(function (s) { var k = s.toLowerCase(); if (gesehen.has(k) || k === wort.toLowerCase()) return; gesehen.add(k); aus.push({ gruppe: aus.length ? null : 'Mehr aus dem Wörterbuch', text: s, ersatz: s.indexOf('…') >= 0 ? null : s }); }); });
      return aus.filter(function (x) { return x.ersatz; }).slice(0, 12);
    }).catch(function () { return []; });
  }
  function vorschlaegeVerb(m) {
    var e = eintrag(m.verb), aus = [];
    if (!e) return aus;
    e.gruppen.forEach(function (g) {
      W.liste(g[1]).forEach(function (syn, i) {
        if (syn === m.verb) return;
        var f = formenVon(syn)[m.form] || syn;
        if (m.gross) f = T.gross(f);
        aus.push({ gruppe: i === 0 ? g[0] : null, text: f, ersatz: f });
      });
    });
    return aus;
  }
  function mehrwort(s) {
    return W.liste(s.replace(/kurz darauf/g, 'kurz_darauf').replace(/wenig später/g, 'wenig_später').replace(/auf einmal/g, 'auf_einmal').replace(/im selben Moment/g, 'im_selben_Moment'))
      .map(function (x) { return x.replace(/_/g, ' '); });
  }
  function vorschlaegeWort(m) {
    var e = W.daten.synonymeAndere[m.key], aus = [];
    e.gruppen.forEach(function (g) {
      mehrwort(g[1]).forEach(function (s, i) {
          if (m.gross) s = T.gross(s);
          aus.push({ gruppe: i === 0 ? g[0] : null, text: s, ersatz: s });
        });
    });
    return aus;
  }

  /* Nachschlagen in der Seitenleiste */
  function nachschlagen(wort) {
    baue();
    var w = wort.trim(); if (!w) return null;
    var lw = w.toLowerCase();
    var f = formen.get(lw);
    if (f) { var e = eintrag(f.verb); return { titel: f.verb, gruppen: e.gruppen.map(function (g) { return [g[0], W.liste(g[1]).map(function (s) { return formenVon(s)[f.form] || s; }).join(', ')]; }) }; }
    if (W.daten.synonyme[lw]) { var e2 = eintrag(lw); return { titel: lw, gruppen: e2.gruppen.map(function (g) { return [g[0], W.liste(g[1]).join(', ')]; }) }; }
    var bl = W.daten.blass[lw] || W.daten.blass[lw.replace(/(e|en|er|es|em)$/, '')];
    if (bl) return { titel: lw, gruppen: bl.map(function (g) { return [g[0], W.liste(g[1]).join(', ')]; }) };
    var an = W.daten.synonymeAndere[w] || W.daten.synonymeAndere[lw];
    if (an) return { titel: w, gruppen: an.gruppen.map(function (g) { return [g[0], mehrwort(g[1]).join(', ')]; }), tipp: an.tipp };
    return null;
  }

  W.module.registriere({
    id: 'synonyme', name: 'Synonymfinder', kuerzel: 'Syn', gruppe: 'Wortschatz',
    kurz: 'Markiert Allerweltswörter wie «sagte», «ging», «machte» oder viele «dann» und zeigt andere Wörter.',
    einsatz: 'danach',
    einsatzText: 'Am besten beim Überarbeiten: Schreib zuerst, was du erzählen willst. Danach ersetzt du Allerweltswörter durch genauere. Das Modul markiert nur und stört nicht, wenn du es beim Schreiben eingeschaltet lässt.',
    pause: 1500,
    seitenleiste: 'optional',
    info: {
      so: ['Strichlinie: ein Allerweltswort. Es ist nicht falsch, aber oft gibt es ein genaueres Wort.',
        'Fahre über das Wort. Zuerst kommt eine Frage zum Nachdenken («Wie wird es gesagt?»).',
        'Mit «Andere Wörter zeigen» bekommst du Vorschläge in der richtigen Form: aus «sagte» wird «flüsterte», aus «ging» wird «schlenderte».',
        'In der Seitenleiste siehst du, wie oft du ein Wort verwendet hast, und kannst Wörter nachschlagen.'],
      rasterTitel: 'Was das Modul sucht',
      raster: [
        { kriterium: 'Häufige Verben', sucht: 'sagen, gehen, laufen, machen, tun, sehen, schauen, kommen, geben, nehmen, essen, trinken, denken, weinen, lachen, fallen, bekommen, kriegen in allen Formen (sagte, sagt, gesagt …)' },
        { kriterium: 'dann', sucht: 'wird markiert, wenn es dreimal oder öfter vorkommt' },
        { kriterium: 'plötzlich', sucht: 'wird markiert, wenn es zweimal oder öfter vorkommt' },
        { kriterium: 'sehr', sucht: 'Statt «sehr gross» passt oft ein stärkeres Wort wie «riesig».' },
        { kriterium: 'Ding, Sache, Zeug', sucht: 'Nenne die Sache beim Namen.' }
      ],
      grenzen: 'Ein Synonym passt nicht immer genau gleich. «rennen» heisst etwas anderes als «schleichen». Wähle das Wort, das zu deiner Stelle passt. Manchmal ist auch «sagte» genau richtig.'
    },
    pruefe: pruefe,
    tipp: function (m) {
      if (m.art === 'verb') {
        var e = eintrag(m.verb);
        return {
          titel: 'Anderes Wort?',
          html: '«<b>' + W.esc(m.wort) + '</b>» ist ein Allerweltswort' + (m.anzahl > 1 ? ' (in deinem Text ' + m.anzahl + '-mal).' : '.') + ' ' + W.esc(e ? e.tipp : ''),
          loesungKnopf: 'Andere Wörter zeigen',
          loesung: function () { var l = vorschlaegeVerb(m); return ausThesaurus(m.wort, l).then(function (x) { return l.concat(x); }); }
        };
      }
      var a = W.daten.synonymeAndere[m.key];
      return {
        titel: 'Anderes Wort?',
        html: '«<b>' + W.esc(m.wort) + '</b>»' + (m.anzahl > 1 ? ' kommt ' + m.anzahl + '-mal vor. ' : ' ') + W.esc(a.tipp),
        loesungKnopf: a.gruppen.length ? 'Andere Wörter zeigen' : null,
        loesung: a.gruppen.length ? function () { return vorschlaegeWort(m); } : null
      };
    },
    panel: function (k, r) {
      k.innerHTML = '<h3><span class="mini-taste">Syn</span>Synonymfinder</h3>';
      var such = W.el('form', { class: 'wortsuche' });
      such.innerHTML = '<input type="text" placeholder="Wort nachschlagen, z. B. sagte" aria-label="Wort nachschlagen"><button class="knopf klein" type="submit">Suchen</button>';
      var aus = W.el('div', { class: 'sl-unter' });
      such.addEventListener('submit', function (e) {
        e.preventDefault();
        var w = such.querySelector('input').value.trim(), n = nachschlagen(w);
        if (!w) return;
        function zeige(n, wb) {
          aus.innerHTML = n ? n.gruppen.map(function (g) { return '<div class="sl-gruppe">' + W.esc(g[0]) + '</div><div>' + W.esc(g[1]) + '</div>'; }).join('') + (wb ? '<div class="sl-quelle">Aus OpenThesaurus. Prüfe, ob das Wort in deinen Satz passt.</div>' : '')
            : 'Zu «' + W.esc(w) + '» habe ich keine Liste. Probiere die Grundform, zum Beispiel «sagen».';
        }
        if (n) return zeige(n);
        aus.innerHTML = 'Ich suche …';
        (W.lektor.synonyme ? W.lektor.synonyme(w) : Promise.resolve(null)).then(function (r) {
          zeige(r ? { gruppen: r.gruppen.map(function (g, i) { return [i ? 'oder' : 'Ähnliche Wörter' + (r.grundform !== w ? ' (zu «' + r.grundform + '»)' : ''), g.join(', ')]; }) } : null, !!r);
        }, function () { zeige(null); });
      });
      k.appendChild(such); k.appendChild(aus);
      var liste = r.liste || [];
      k.appendChild(W.el('div', { class: 'sl-gruppe' }, liste.length ? 'In deinem Text' : 'In deinem Text sind noch keine Allerweltswörter.'));
      var wl = W.el('div', { class: 'wortliste' });
      liste.forEach(function (x) {
        var b = W.el('button', { class: 'k-fund', title: 'Im Text zeigen' }, '<b>' + W.esc(x.wort) + '</b> ' + x.n + '×');
        b.addEventListener('click', function () {
          var ber = W.editor.marken().filter(function (m) { return m.modul === 'synonyme' && (m.verb === x.wort || m.key === x.wort); });
          W.editor.zeigeBereiche(ber.map(function (m) { return { von: m.von, bis: m.bis }; }));
        });
        wl.appendChild(b);
      });
      k.appendChild(wl);
    }
  });
})();
