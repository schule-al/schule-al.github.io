/* AL-Writer – gemeinsamer Woerterbuch-Motor (Lektor) fuer alle Module, die Rechtschreibung brauchen.
   Laeuft in einem Web Worker; wenn das nicht geht, direkt im Fenster. */
(function () {
  'use strict';
  var W = window.W;
  var motor = W.lektor = {};
  var bereit = null;

  motor.start = function () {
    if (bereit) return bereit;
    var code = document.getElementById('lektor-quelle').textContent;
    bereit = new Promise(function (ok, nein) {
      var fertig = false;
      function direkt() {
        if (fertig) return; fertig = true;
        try {
          var s = document.createElement('script'); s.textContent = code; document.head.appendChild(s);
          window.onmessage = null;
          window.LektorKern.start().then(function () {
            var K = window.LektorKern;
            motor.frage = function (n) {
              return Promise.resolve().then(function () {
                if (n.typ === 'pruefe') return K.pruefe(n.text, n.optionen);
                if (n.typ === 'vorschlaege') return K.vorschlaege(n.wort, n.max);
                if (n.typ === 'woerter') { K.woerterHinzufuegen(n.liste); return true; }
                if (n.typ === 'korrekt') return K.korrekt(n.wort);
                if (n.typ === 'synonyme') return K.synonyme(n.wort);
                return true;
              });
            };
            ok();
          }, nein);
        } catch (e) { nein(e); }
      }
      var w = null;
      try { w = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); } catch (e) { w = null; }
      if (!w) return direkt();
      var nr = 0, warten = {};
      w.onmessage = function (e) {
        var d = e.data, p = warten[d.id]; if (!p) return; delete warten[d.id];
        if (d.ok) p.ok(d.r); else p.nein(new Error(d.fehler));
      };
      w.onerror = function () { if (!fertig) { w.terminate(); direkt(); } };
      motor.frage = function (n) {
        return new Promise(function (a, b) { n.id = ++nr; warten[n.id] = { ok: a, nein: b }; w.postMessage(n); });
      };
      motor.frage({ typ: 'start' }).then(function () { if (!fertig) { fertig = true; ok(); } }, function () { if (!fertig) { w.terminate(); direkt(); } });
      setTimeout(function () { if (!fertig) { w.terminate(); direkt(); } }, 25000);
    }).then(function () {
      var eigene = W.speicher.einstellungen().eigeneWoerter || [];
      if (eigene.length) return motor.frage({ typ: 'woerter', liste: eigene });
    });
    return bereit;
  };

  /* Ganzen Text pruefen; mehrere Module teilen sich das Ergebnis fuer denselben Text */
  var letzte = { schluessel: null, p: null };
  motor.pruefe = function (text, optionen) {
    var schluessel = text + '\u0000' + JSON.stringify(optionen || {});
    if (letzte.schluessel === schluessel) return letzte.p;
    letzte.schluessel = schluessel;
    letzte.p = motor.start().then(function () { return motor.frage({ typ: 'pruefe', text: text, optionen: optionen || {} }); });
    return letzte.p;
  };
  motor.vorschlaege = function (wort, max) { return motor.start().then(function () { return motor.frage({ typ: 'vorschlaege', wort: wort, max: max || 6 }); }); };
  var vorschlagMemo = new Map();
  motor.vorschlaegeMemo = function (wort) {
    if (!vorschlagMemo.has(wort)) vorschlagMemo.set(wort, motor.vorschlaege(wort, 8).catch(function () { return []; }));
    return vorschlagMemo.get(wort);
  };
  motor.synonyme = function (wort) { return motor.start().then(function () { return motor.frage({ typ: 'synonyme', wort: wort }); }); };
  motor.korrekt = function (wort) { return motor.start().then(function () { return motor.frage({ typ: 'korrekt', wort: wort }); }); };
  /* Nach "Wort ist richtig": zwischengespeicherte Ergebnisse verwerfen */
  motor.neu = function () { letzte.schluessel = null; vorschlagMemo.clear(); };
  motor.optionen = function () { return { minWoerter: 0, maxWoerter: 35, erlaubt: W.speicher.einstellungen().eigeneWoerter || [] }; };
})();
