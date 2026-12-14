/* AL-Writer – Speichern im Browser (localStorage), Fassungen, Einstellungen, Dateien */
(function () {
  'use strict';
  var W = window.W;
  var P = 'alwriter.';
  var S = W.speicher = {};
  var MAX_FASSUNGEN = 15;

  function lies(k, standard) {
    try { var v = localStorage.getItem(P + k); return v ? JSON.parse(v) : standard; } catch (e) { return standard; }
  }
  function schreib(k, v) {
    try { localStorage.setItem(P + k, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  }
  function loesch(k) { try { localStorage.removeItem(P + k); } catch (e) {} }

  S.neueId = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };

  // ---- Einstellungen (gelten fuer das ganze Geraet) ----
  var STANDARD = { schrift: 'courier', groesse: 22, kontrast: 'normal', zeilen: 'normal', mitte: true, leisteOffen: true, eigeneWoerter: [] };
  S.einstellungen = function () { var e = lies('einstellungen', {}); Object.keys(STANDARD).forEach(function (k) { if (e[k] === undefined) e[k] = STANDARD[k]; }); return e; };
  S.einstellungSetzen = function (k, v) { var e = S.einstellungen(); e[k] = v; schreib('einstellungen', e); return e; };

  // ---- Texte ----
  S.liste = function () { return lies('liste', []); };   // [{id, titel, auszug, woerter, geaendert, module}]
  function listeSpeichern(l) { schreib('liste', l); }

  S.neu = function (titel, blaetter) {
    var d = { id: S.neueId(), titel: titel || '', blaetter: blaetter && blaetter.length ? blaetter : [''], module: [], modulDaten: {},
      erstellt: Date.now(), geaendert: Date.now(), fassungen: [] };
    S.speichere(d);
    return d;
  };
  S.lade = function (id) {
    var d = lies('text.' + id, null);
    if (d) { d.fassungen = d.fassungen || []; d.module = d.module || []; d.modulDaten = d.modulDaten || {}; if (!d.blaetter || !d.blaetter.length) d.blaetter = ['']; }
    return d;
  };
  S.woerterZaehlen = function (d) { return (d.blaetter.join(' ').match(/[A-Za-zÀ-ÿß0-9]+/g) || []).length; };
  S.speichere = function (d) {
    d.geaendert = Date.now();
    if (W.verlauf) { try { W.verlauf.erfasse(d); } catch (e) { console.error('Verlauf', e); } }
    var ok = schreib('text.' + d.id, d);
    if (!ok && d.verlauf && d.verlauf.schritte.length > 200 && W.verlauf) { W.verlauf.ausduennen(d, 200); ok = schreib('text.' + d.id, d); }
    if (!ok && d.fassungen.length > 2) { d.fassungen = d.fassungen.slice(-2); ok = schreib('text.' + d.id, d); }
    var l = S.liste().filter(function (x) { return x.id !== d.id; });
    l.unshift(listenEintrag(d));
    listeSpeichern(l);
    return ok;
  };
  function listenEintrag(d) { return { id: d.id, titel: d.titel, auszug: d.blaetter.join('\n').slice(0, 300), woerter: S.woerterZaehlen(d), geaendert: d.geaendert, module: d.module.slice(), fertig: d.fertig || null, privat: !!d.privat, vonLp: d.vonLp ? (d.vonLp.name || 'Lehrperson') : undefined }; }
  /* Einen Text so übernehmen, wie er ist (Zurückgeben durch die Lehrperson): ohne neue Änderungszeit, ohne Verlaufsschritt */
  S.uebernehmen = function (d) {
    d.fassungen = d.fassungen || []; d.module = d.module || []; d.modulDaten = d.modulDaten || {}; if (!d.blaetter || !d.blaetter.length) d.blaetter = [''];
    var ok = schreib('text.' + d.id, d);
    if (!ok && d.verlauf && W.verlauf) { W.verlauf.ausduennen(d, 100); ok = schreib('text.' + d.id, d); }
    var l = S.liste().filter(function (x) { return x.id !== d.id; });
    l.push(listenEintrag(d)); l.sort(function (a, b) { return (b.geaendert || 0) - (a.geaendert || 0); });
    listeSpeichern(l);
    return ok;
  };
  /* Nur den Text sichern, ohne Aenderungszeit und Liste (z. B. Verlauf beim Oeffnen) */
  S.speichereStill = function (d) { return schreib('text.' + d.id, d); };
  S.loesche = function (id) {
    var d = S.lade(id);
    if (d) schreib('papierkorb', d);   // der zuletzt geloeschte Text bleibt zur Sicherheit
    loesch('text.' + id);
    listeSpeichern(S.liste().filter(function (x) { return x.id !== id; }));
  };
  S.papierkorb = function () { return lies('papierkorb', null); };
  S.ausPapierkorb = function () {
    var d = S.papierkorb(); if (!d) return null;
    loesch('papierkorb'); S.speichere(d); return d;
  };

  // ---- Fassungen ----
  S.fassungSichern = function (d) {
    var letzte = d.fassungen[d.fassungen.length - 1];
    var inhalt = JSON.stringify([d.titel, d.blaetter]);
    if (letzte && JSON.stringify([letzte.titel, letzte.blaetter]) === inhalt) { letzte.zeit = Date.now(); S.speichere(d); return false; }
    d.fassungen.push({ zeit: Date.now(), titel: d.titel, blaetter: d.blaetter.slice(), woerter: S.woerterZaehlen(d) });
    if (d.fassungen.length > MAX_FASSUNGEN) d.fassungen.splice(0, d.fassungen.length - MAX_FASSUNGEN);
    S.speichere(d);
    return true;
  };

  // ---- Dateien ----
  // In der claude.ai-Vorschau laufen Downloads ueber die Plattform; in der Offline-Datei ueber einen normalen Link.
  var plattform = null;
  try { if (window.claude && window.claude.use) window.claude.use('downloads').then(function (d) { plattform = d; }, function () {}); } catch (e) {}
  S.alsDatei = function (name, inhalt, typ) {
    if (plattform) { plattform.save({ filename: name, data: inhalt }).catch(function () { W.meldung('Die Datei wurde nicht gespeichert.'); }); return; }
    var blob = new Blob([inhalt], { type: typ || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
  S.dateiname = function (titel, endung) {
    var n = (titel || 'Text').replace(/[^A-Za-zÀ-ÿ0-9 ._-]+/g, '').trim().slice(0, 60) || 'Text';
    return n + '.' + endung;
  };
  S.alsText = function (d) {
    return (d.titel ? d.titel + '\n\n' : '') + d.blaetter.join('\n\n\f\n\n');
  };
  S.alsAlw = function (dokumente) {
    return JSON.stringify({ format: 'al-writer', version: 1, texte: dokumente.map(function (d) {
      return { titel: d.titel, blaetter: d.blaetter, module: d.module, modulDaten: d.modulDaten, erstellt: d.erstellt, geaendert: d.geaendert, fassungen: d.fassungen, verlauf: d.verlauf || null, schreibkarte: d.schreibkarte || null };
    }) }, null, 1);
  };
  /* Liest eine Datei und gibt eine Liste neuer Texte zurueck */
  S.ausDatei = function (datei) {
    return datei.text().then(function (inhalt) {
      var name = datei.name.replace(/\.[^.]+$/, '');
      var neu = [];
      if (/\.(alw|json)$/i.test(datei.name)) {
        var j = JSON.parse(inhalt);
        (j.texte || []).forEach(function (t) {
          var d = S.neu(t.titel, t.blaetter);
          d.module = t.module || []; d.modulDaten = t.modulDaten || {}; d.fassungen = t.fassungen || []; d.erstellt = t.erstellt || d.erstellt; if (t.verlauf) d.verlauf = t.verlauf; if (t.schreibkarte) d.schreibkarte = t.schreibkarte;
          S.speichere(d); neu.push(d);
        });
      } else {
        var text = inhalt.replace(/\r\n?/g, '\n');
        var blaetter = text.split(/\n*\f\n*/);
        var titel = name;
        var erste = blaetter[0].split('\n');
        if (erste.length > 2 && erste[0].trim() && erste[0].length < 80 && !erste[1].trim()) { titel = erste[0].trim(); blaetter[0] = erste.slice(2).join('\n'); }
        neu.push(S.neu(titel, blaetter));
      }
      return neu;
    });
  };
})();
