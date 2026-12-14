/* AL-Writer – Profil des Kindes: Name, Lernziele, Kompetenzstand, Lernwoerter, Datei und Verbindung zur Lehrperson.
   Gespeichert im Browser; zusaetzlich in EINER Datei «AL-Writer <Name>.alw», die immer wieder ueberschrieben wird. */
(function () {
  'use strict';
  var W = window.W, S = W.speicher, KAT = W.katalog;
  var PR = W.profil = {};
  var P = 'alwriter.profil.';
  var MAX_ZIELE = 2;

  function lies(k, std) { try { var v = localStorage.getItem(P + k); return v ? JSON.parse(v) : std; } catch (e) { return std; } }
  function schreib(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} geaendert(); }

  // ---------- Name ----------
  PR.name = function () { return lies('name', ''); };
  PR.setzeName = function (n) { schreib('name', String(n || '').trim().slice(0, 30)); };
  PR.id = function () { var i = lies('id', null); if (!i) { i = 'k' + S.neueId(); schreib('id', i); } return i; };

  // ---------- Ziele: [{id, von:'lp'|'auto', seit}] ----------
  /* Die Lehrperson setzt 1–2 Ziele. Ohne Ziele der Lehrperson wählt das Programm automatisch. Das Kind wählt nicht selbst. */
  PR.lernziele = function () { return lies('ziele', []).filter(function (z) { return KAT.nachId[z.id] && (z.von === 'lp' || z.von === 'auto'); }); };
  /* Freigegebene Hilfen (von der Lehrperson): { id: true|false }, fehlend = frei */
  PR.hilfen = function () { return lies('hilfen', {}); };
  PR.hilfeErlaubt = function (hid) { return !hid || PR.hilfen()[hid] !== false; };
  PR.hilfenSetzen = function (h) { schreib('hilfen', h || {}); };
  PR.istZiel = function (id) { return PR.lernziele().some(function (z) { return z.id === id; }); };
  /* Alle Kompetenzen, die schon einmal Ziel waren: id -> seit (für die Sammlung «Meine Sterne») */
  PR.zielchronik = function () { return lies('zielchronik', {}); };
  function zieleSchreiben(l) {
    var c = PR.zielchronik(), neu = false;
    l.forEach(function (z) { if (!c[z.id]) { c[z.id] = z.seit || Date.now(); neu = true; } });
    if (neu) schreib('zielchronik', c);
    schreib('ziele', l);
  }
  PR.lpZiele = function (ids) {
    ids = (ids || []).filter(function (id, i, a) { return KAT.nachId[id] && a.indexOf(id) === i; }).slice(0, MAX_ZIELE);
    var alt = PR.lernziele();
    if (ids.length) zieleSchreiben(ids.map(function (id) { var x = alt.filter(function (z) { return z.id === id; })[0]; return { id: id, von: 'lp', seit: x ? x.seit : Date.now() }; }));
    else { zieleSchreiben(alt.filter(function (z) { return z.von === 'auto'; })); PR.autoZiel(); }
  };
  /* Nicht automatisch: Selbsteinschätzung, Textsorten, Lernwörter, Fehler selbst finden, Wortvielfalt */
  var NICHT_AUTO = /^(A23|A24|C20|D7|D8|D9|D1[0-7])$/;
  /* Erweiterungen (etwas Zusätzliches einbauen) kommen nach den Grundlagen */
  var ERWEITERUNG = /^(B15|C[1-6]|C8|C9|C10|C1[3-6])$/;
  /* Automatische Ziele (nur ohne Ziele der Lehrperson):
     - ein Ziel bleibt, bis es 5 Sterne hat; dann kommt es in die Sammlung «Meine Sterne»
     - ist ein Ziel geschafft (2 gute Texte), kommt ein zweites dazu, damit immer etwas zu üben bleibt
     Gibt {geschafft:[ids mit 5 Sternen, die aus den Zielen gehen], neu:id|null} zurück. */
  PR.autoZiel = function () {
    var ziele = PR.lernziele(), r = { geschafft: [], neu: null };
    if (ziele.some(function (z) { return z.von === 'lp'; })) return r;
    var st = PR.stand();
    r.geschafft = ziele.filter(function (z) { return st[z.id].komplett; }).map(function (z) { return z.id; });
    var bleiben = ziele.filter(function (z) { return r.geschafft.indexOf(z.id) < 0; });
    var nochZuUeben = bleiben.filter(function (z) { return st[z.id].status !== 'erreicht'; });
    if (nochZuUeben.length || bleiben.length >= MAX_ZIELE) { if (r.geschafft.length) zieleSchreiben(bleiben); return r; }
    var A = auswertungen(), letzte = Object.keys(A).map(function (k) { return A[k]; }).sort(function (x, y) { return (y.zeit || y.datum || 0) - (x.zeit || x.datum || 0); })[0];
    var kand = KAT.liste.map(function (k, i) { return { k: k, i: i, s: st[k.id] }; }).filter(function (x) {
      if (NICHT_AUTO.test(x.k.id) || x.s.status !== 'unterwegs' || ziele.some(function (z) { return z.id === x.k.id; })) return false;
      var e = letzte && letzte.erg[x.k.id] ? letzte.erg[x.k.id].e : 'keine';
      return e === 'nicht' || e === 'teilweise';
    });
    /* Reihenfolge: Grundlagen vor Erweiterungen, dann was im letzten Text nicht geklappt hat, dann was bisher am seltensten geklappt hat */
    function erw(k) { return ERWEITERUNG.test(k.id) ? 1 : 0; }
    function letztes(x) { return letzte.erg[x.k.id].e === 'nicht' ? 0 : 1; }
    kand.sort(function (a, b) {
      var qa = a.s.geklappt / Math.max(1, a.s.texte), qb = b.s.geklappt / Math.max(1, b.s.texte);
      return erw(a.k) - erw(b.k) || letztes(a) - letztes(b) || qa - qb || a.i - b.i;
    });
    if (kand.length) { r.neu = kand[0].k.id; bleiben.push({ id: r.neu, von: 'auto', seit: Date.now() }); }
    zieleSchreiben(bleiben);
    return r;
  };

  // ---------- Auswertungen pro Text ----------
  function auswertungen() { return lies('auswertungen', {}); }
  PR.auswertungen = auswertungen;
  /* Von der Lehrperson von Hand gesetzt: id -> {s:'erreicht'|'offen', am} (ältere Fassung: nur der Text) */
  function lpStatus() {
    var L = lies('lpStatus', {});
    Object.keys(L).forEach(function (id) { if (typeof L[id] === 'string') L[id] = { s: L[id], am: 0 }; });
    return L;
  }
  var LEER = { neu: [], sterne: [], hinweise: [], zurueck: [], zielGeschafft: [], neuesZiel: null };
  var laeuft = {};
  /* Wird beim Knopf «Ich bin mit meinem Text zufrieden» aufgerufen */
  PR.auswerten = function (doc) {
    var woerter = S.woerterZaehlen(doc);
    if (woerter < 20 || doc.privat) return Promise.resolve(LEER);
    if (laeuft[doc.id]) return laeuft[doc.id];
    var vorher = PR.stand();
    laeuft[doc.id] = W.pruefer.kontext(doc).then(function (ctx) {
      var erg = {};
      KAT.liste.forEach(function (k) { var r = W.pruefer.pruefe(ctx, k.id); erg[k.id] = { e: r.erg, g: r.gel, t: r.tref }; });
      Object.keys(ctx.klass).forEach(function (rid) { ctx.klass[rid].forEach(function (x) { PR.lernwortDazu(x.s, x.m.wort, rid); }); });
      var A = auswertungen();
      var masse = null; try { masse = W.pruefer.masse(ctx); } catch (e) { masse = null; }
      A[doc.id] = { datum: doc.erstellt || Date.now(), zeit: Date.now(), geaendert: doc.geaendert, sorte: doc.textsorte || 'frei', karte: doc.schreibkarte && doc.schreibkarte.nr || undefined, woerter: woerter, titel: doc.titel || '', erg: erg, masse: masse };
      schreib('auswertungen', A);
      var nachher = PR.stand();
      delete laeuft[doc.id];
      var r = { neu: [], sterne: [], hinweise: [], zurueck: [] };
      KAT.liste.forEach(function (k) {
        var v = vorher[k.id], n = nachher[k.id];
        if (n.status === 'erreicht' && v.status !== 'erreicht') r.neu.push(k.id);
        else if (n.status === 'erreicht' && n.sterne > v.sterne) r.sterne.push(k.id);
        if (n.warnung && !v.warnung) r.hinweise.push(k.id);
        if (n.zurueck && v.status === 'erreicht' && n.status !== 'erreicht') r.zurueck.push(k.id);
      });
      var z = PR.autoZiel();
      r.zielGeschafft = z.geschafft; r.neuesZiel = z.neu;
      return r;
    }).catch(function (e) { delete laeuft[doc.id]; console.error(e); return LEER; });
    return laeuft[doc.id];
  };
  PR.textGeloescht = function (id) { var A = auswertungen(); if (A[id]) { delete A[id]; schreib('auswertungen', A); } };

  /* Stand aller Kompetenzen, aus den Texten der Reihe nach berechnet:
     - geschafft (erreicht): 2 Texte, in denen es geklappt hat
     - Sterne: 1 Stern pro Text, in dem es geklappt hat, höchstens 5; sie gehen nie verloren
     - geschafft und dann ein Text, in dem es nicht geklappt hat: Hinweis (warnung)
     - gleich danach noch einmal nicht geklappt: zurückgesetzt, die Sterne werden grau,
       nach 2 weiteren guten Texten ist es wieder geschafft
     Die Lehrperson kann den Stand von Hand setzen; das gilt ab diesem Zeitpunkt. */
  PR.MAX_STERNE = 5;
  PR.stand = function () {
    var A = auswertungen(), L = lpStatus(), ziele = PR.lernziele();
    var texte = Object.keys(A).map(function (k) { return A[k]; }).sort(function (x, y) { return (x.zeit || x.datum) - (y.zeit || y.datum); });
    var r = {};
    KAT.liste.forEach(function (k) {
      var ev = texte.map(function (t) { return { zeit: t.zeit || t.datum, e: t.erg[k.id] ? t.erg[k.id].e : 'keine' }; }).filter(function (x) { return x.e !== 'keine'; });
      var lp = L[k.id];
      if (lp && (lp.s === 'erreicht' || lp.s === 'offen')) ev.push({ zeit: lp.am || 0, lp: lp.s });
      ev.sort(function (x, y) { return x.zeit - y.zeit; });
      var sterne = 0, gut = 0, erreicht = false, warnung = false, zurueck = false, gek = 0, n = 0, verlauf = [];
      ev.forEach(function (x) {
        if (x.lp === 'erreicht') { erreicht = true; warnung = false; zurueck = false; return; }
        if (x.lp === 'offen') { erreicht = false; warnung = false; gut = 0; zurueck = sterne > 0; return; }
        n++; verlauf.push(x.e);
        if (x.e === 'geklappt') {
          gek++; gut++; sterne = Math.min(PR.MAX_STERNE, sterne + 1); warnung = false;
          if (!erreicht && gut >= 2) { erreicht = true; zurueck = false; }
        } else if (x.e === 'nicht' && erreicht) {
          if (warnung) { erreicht = false; warnung = false; zurueck = true; gut = 0; }
          else warnung = true;
        }
      });
      var status = erreicht ? 'erreicht' : (n ? 'unterwegs' : 'offen');
      var z = ziele.filter(function (x) { return x.id === k.id; })[0];
      var kurz = !n ? 'Kam in den Texten noch nicht vor.' : 'In ' + gek + ' von ' + n + (n === 1 ? ' Text' : ' Texten') + ' geklappt.';
      if (erreicht) kurz = 'Geschafft, ' + sterne + (sterne === 1 ? ' Stern. ' : ' Sterne. ') + kurz;
      else if (zurueck) kurz = 'Wieder am Üben (' + sterne + (sterne === 1 ? ' Stern grau). ' : ' Sterne grau). ') + kurz;
      r[k.id] = { status: status, texte: n, geklappt: gek, verlauf: verlauf.slice(-6), kurz: kurz, ziel: z ? z.von : null,
        sterne: sterne, warnung: warnung, zurueck: zurueck, gutSeitReset: gut, komplett: erreicht && sterne >= PR.MAX_STERNE };
    });
    return r;
  };
  PR.lpStatusSetzen = function (map) {
    var L = lpStatus();
    Object.keys(map || {}).forEach(function (id) {
      if (!KAT.nachId[id]) return;
      if (map[id] === 'erreicht' || map[id] === 'offen') L[id] = { s: map[id], am: Date.now() }; else delete L[id];
    });
    schreib('lpStatus', L);
  };

  // ---------- Lernwoerter ----------
  PR.lernwoerter = function () { return lies('lernwoerter', []); };
  PR.lernwortDazu = function (richtig, falsch, regel) {
    if (!richtig || !falsch || richtig === falsch || /\s/.test(richtig) || richtig.length < 3) return;
    var l = PR.lernwoerter(), x = l.filter(function (w) { return w.richtig.toLowerCase() === richtig.toLowerCase(); })[0];
    if (!x) { x = { richtig: richtig, falsch: [], regel: regel || null, seit: Date.now() }; l.push(x); }
    if (x.falsch.indexOf(falsch) < 0) x.falsch.push(falsch);
    if (l.length > 300) l.splice(0, l.length - 300);
    schreib('lernwoerter', l);
  };

  // ---------- Zusammenfassung fuer Lehrperson und Datei (Kennzahlen; die Texte gehen getrennt, siehe Abgleich) ----------
  PR.zusammenfassung = function () {
    var st = PR.stand();
    // Pro Text nur Kennzahlen (Wortzahl, Satzlaenge, Lesbarkeit), nie der Text, der Titel oder Fehler
    var A = auswertungen(), texte = Object.keys(A).map(function (k) { return A[k]; }).filter(function (x) { return x.masse; })
      .sort(function (x, y) { return x.zeit - y.zeit; }).slice(-40).map(function (x) { return { d: x.zeit, s: x.sorte, k: x.karte, m: x.masse }; });
    return { id: PR.id(), name: PR.name(), zeit: Date.now(), anzahlTexte: Object.keys(A).length, texte: texte, meldungen: W.meldungen ? W.meldungen.offen() : [],
      lernziele: PR.lernziele(), kompetenzen: KAT.liste.map(function (k) { var s = st[k.id]; return { id: k.id, s: s.status, t: s.texte, g: s.geklappt, v: s.verlauf.map(function (e) { return e.charAt(0); }).join(''), st: s.sterne, w: s.warnung ? 1 : 0, z: s.zurueck ? 1 : 0 }; }) };
  };

  // ---------- Datei ----------
  PR.dateiname = function () { return 'AL-Writer ' + (PR.name() || 'Kind').replace(/[^A-Za-zÀ-ÿ0-9 -]+/g, '').trim() + '.alw'; };
  PR.dateiInhalt = function () {
    var st = PR.stand(), texte = S.liste().map(function (x) { return S.lade(x.id); }).filter(Boolean);
    return JSON.stringify({
      format: 'al-writer-kind', version: 1, gespeichert: new Date().toISOString(),
      kind: { id: PR.id(), name: PR.name() },
      kompetenzen: KAT.liste.map(function (k) { var s = st[k.id]; return { id: k.id, name: k.kind, fuerLehrpersonen: k.lp, status: KAT.status[s.status].name, sterne: s.sterne + ' von ' + PR.MAX_STERNE + (s.zurueck ? ' (grau, wieder am Üben)' : ''), hinweis: s.warnung ? 'Im letzten Text hat es nicht geklappt.' : null, stand: s.kurz, verlauf: s.verlauf.map(function (e) { return KAT.ergebnisse[e].name; }), lernziel: s.ziel ? (s.ziel === 'lp' ? 'von der Lehrperson' : 'automatisch gewählt') : null }; }),
      lernziele: PR.lernziele(), lernwoerter: PR.lernwoerter(),
      zusammenfassung: PR.zusammenfassung(),
      texte: texte.map(function (d) { return { id: d.id, titel: d.titel, blaetter: d.blaetter, module: d.module, modulDaten: d.modulDaten, textsorte: d.textsorte, selbst: d.selbst, korrektur: d.korrektur, fertig: d.fertig, erstellt: d.erstellt, geaendert: d.geaendert, fassungen: d.fassungen, schreibkarte: d.schreibkarte || null, verlauf: d.verlauf || null, privat: d.privat || undefined }; }),
      intern: { auswertungen: auswertungen(), lpStatus: lpStatus(), zielchronik: PR.zielchronik(), code: PR.code(), schluessel: lies('schluessel', null), lpSchluessel: PR.lpSchluessel(), hilfen: PR.hilfen() }
    }, null, 1);
  };
  /* Kinder-Datei wieder einlesen (neues Geraet): Texte, Ziele, Stand */
  PR.ausDatei = function (j) {
    if (!j || j.format !== 'al-writer-kind') return false;
    if (j.kind) { if (j.kind.name) PR.setzeName(j.kind.name); if (j.kind.id) schreib('id', j.kind.id); }
    var vorhanden = new Set(S.liste().map(function (x) { return x.id; }));
    (j.texte || []).forEach(function (t) {
      var d = { id: t.id || S.neueId(), titel: t.titel || '', blaetter: t.blaetter || [''], module: t.module || [], modulDaten: t.modulDaten || {}, textsorte: t.textsorte, selbst: t.selbst, korrektur: t.korrektur,
        fertig: t.fertig, erstellt: t.erstellt || Date.now(), geaendert: t.geaendert || Date.now(), fassungen: t.fassungen || [], schreibkarte: t.schreibkarte || null, verlauf: t.verlauf || undefined, privat: t.privat || undefined };
      var alt = vorhanden.has(d.id) ? S.lade(d.id) : null;
      if (!alt || (alt.geaendert || 0) < d.geaendert) S.uebernehmen(d);
    });
    if (j.lernziele) schreib('ziele', j.lernziele);
    if (j.lernwoerter) schreib('lernwoerter', j.lernwoerter);
    if (j.intern) { if (j.intern.auswertungen) schreib('auswertungen', j.intern.auswertungen); if (j.intern.zielchronik) schreib('zielchronik', j.intern.zielchronik); if (j.intern.lpStatus) schreib('lpStatus', j.intern.lpStatus); if (j.intern.code) schreib('code', j.intern.code); if (j.intern.schluessel) schreib('schluessel', j.intern.schluessel); if (j.intern.lpSchluessel) schreib('lpSchluessel', j.intern.lpSchluessel); if (j.intern.hilfen) schreib('hilfen', j.intern.hilfen); }
    return true;
  };

  /* Datei-Zugriff: einmal auswaehlen, danach immer dieselbe Datei ueberschreiben (Chrome/Edge) */
  var handle = null, dateiStatus = 'keine';   // 'keine' | 'bereit' | 'erlaubnis' | 'fehler'
  var hoererStatus = [];
  PR.beiDateiStatus = function (fn) { hoererStatus.push(fn); };
  function meldeStatus(s, info) { dateiStatus = s; hoererStatus.forEach(function (f) { f(s, info); }); }
  PR.dateiStatus = function () { return dateiStatus; };
  var inVorschau = (function () { try { return window.self !== window.top || !!(window.claude && window.claude.use); } catch (e) { return true; } })();
  PR.inVorschau = function () { return inVorschau; };
  PR.kannDateiZugriff = function () { return typeof window.showSaveFilePicker === 'function' && !inVorschau; };
  function db() {
    return new Promise(function (ok, nein) {
      try { var r = indexedDB.open('alwriter', 1); r.onupgradeneeded = function () { r.result.createObjectStore('griffe'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { nein(r.error); }; } catch (e) { nein(e); }
    });
  }
  function griffSpeichern(h) { return db().then(function (d) { return new Promise(function (ok) { var t = d.transaction('griffe', 'readwrite'); t.objectStore('griffe').put(h, 'datei'); t.oncomplete = ok; t.onerror = ok; }); }).catch(function () {}); }
  function griffLaden() { return db().then(function (d) { return new Promise(function (ok) { var t = d.transaction('griffe', 'readonly'), r = t.objectStore('griffe').get('datei'); r.onsuccess = function () { ok(r.result || null); }; r.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); }
  PR.dateiStart = function () {
    if (!PR.kannDateiZugriff()) return;
    griffLaden().then(function (h) {
      if (!h) return meldeStatus('keine');
      handle = h;
      h.queryPermission({ mode: 'readwrite' }).then(function (p) { meldeStatus(p === 'granted' ? 'bereit' : 'erlaubnis', h.name); if (p === 'granted') PR.dateiSpeichern(); });
    });
  };
  /* Muss aus einem Klick heraus aufgerufen werden */
  PR.dateiWaehlen = function () {
    if (!PR.kannDateiZugriff()) { PR.dateiHerunterladen(); return Promise.resolve(); }
    return window.showSaveFilePicker({ suggestedName: PR.dateiname(), types: [{ description: 'AL-Writer', accept: { 'application/json': ['.alw'] } }] }).then(function (h) {
      handle = h; return griffSpeichern(h).then(function () { meldeStatus('bereit', h.name); return PR.dateiSpeichern(); });
    }).catch(function () {});
  };
  PR.dateiErlauben = function () {
    if (!handle) return PR.dateiWaehlen();
    return handle.requestPermission({ mode: 'readwrite' }).then(function (p) { meldeStatus(p === 'granted' ? 'bereit' : 'erlaubnis', handle.name); if (p === 'granted') return PR.dateiSpeichern(); });
  };
  var schreibtGerade = null, nochmal = false;
  PR.dateiSpeichern = function () {
    if (!handle || dateiStatus !== 'bereit') return Promise.resolve(false);
    if (schreibtGerade) { nochmal = true; return schreibtGerade; }
    schreibtGerade = handle.createWritable().then(function (w) { return w.write(PR.dateiInhalt()).then(function () { return w.close(); }); })
      .then(function () { schreibtGerade = null; zuletztGeschrieben = Date.now(); meldeStatus('bereit', handle.name); if (nochmal) { nochmal = false; PR.dateiSpeichern(); } return true; })
      .catch(function (e) { schreibtGerade = null; meldeStatus('fehler', String(e && e.message || e)); return false; });
    return schreibtGerade;
  };
  PR.dateiHerunterladen = function () { S.alsDatei(PR.dateiname(), PR.dateiInhalt(), 'application/json'); };
  var dateiTimer = null;
  var zuletztGeaendert = 0, zuletztGeschrieben = 0;
  function geaendert() { zuletztGeaendert = Date.now(); clearTimeout(dateiTimer); dateiTimer = setTimeout(function () { PR.dateiSpeichern(); }, 4000); }
  /* Gibt es etwas, das weder in der eigenen Datei noch bei der Lehrperson ist? (Warnung beim Schliessen) */
  PR.ungesichert = function () {
    if (!PR.syncStand().offen.length && !S.liste().some(function (x) { return x.privat && (x.geaendert || 0) > zuletztGeschrieben; })) return false;
    return !(dateiStatus === 'bereit' && zuletztGeschrieben >= zuletztGeaendert && !schreibtGerade);
  };
  PR.geaendert = geaendert;

  // ---------- Verbindung mit der Lehrperson (Code) ----------
  PR.code = function () { return lies('code', ''); };
  PR.letzteVerbindung = function () { return lies('verbunden', 0); };
  /* Schlüssel dieses Geräts (zeigt der Lehrer-App, dass die Daten wirklich von diesem Kind kommen) */
  function geraetePaar() { return W.sicher.paarAusSpeicher(function () { return lies('schluessel', null); }, function (x) { schreib('schluessel', x); }); }
  PR.lpSchluessel = function () { return lies('lpSchluessel', null); };   // {pub, fp}: die Lehrer-App, mit der das Kind verbunden war
  /* ---------- Abgleich mit der Lehrer-App ----------
     Alle Texte ausser den privaten gehen an die Lehrperson (nur neue oder geänderte), dazu eine kleine Sicherung
     (Ziele, Stand, Einstellungen), damit die Lehrperson alles zurückgeben kann, wenn es auf dem Gerät verloren geht. */
  function syncKarte() { return lies('sync', {}); }
  PR.syncStand = function () {
    var map = syncKarte(), alle = [], privat = 0, weg = [], offen = [], da = {};
    S.liste().forEach(function (x) {
      da[x.id] = 1;
      if (x.privat) { privat++; if (map[x.id]) weg.push(x.id); return; }
      alle.push(x.id);
      if (!map[x.id] || map[x.id] < (x.geaendert || 0)) offen.push(x.id);
    });
    return { alle: alle, privat: privat, weg: weg, offen: offen };
  };
  PR.sicherung = function () {
    return { name: PR.name(), ziele: lies('ziele', []), lernwoerter: PR.lernwoerter(), auswertungen: auswertungen(), zielchronik: PR.zielchronik(), lpStatus: lpStatus(), hilfen: PR.hilfen(),
      einstellungen: S.einstellungen() };
  };
  function syncGemerkt(ids, zeiten) {
    var map = syncKarte();
    ids.forEach(function (id) { if (zeiten[id]) map[id] = zeiten[id]; });
    S.liste().forEach(function (x) { if (x.privat) delete map[x.id]; });
    Object.keys(map).forEach(function (id) { if (!S.liste().some(function (x) { return x.id === id; })) delete map[id]; });
    schreib('sync', map);
  }
  /* Zurückgeben: Sicherung und Texte von der Lehrperson übernehmen. Was hier neuer ist, bleibt. */
  function zurueckSicherung(z) {
    if (z.id) schreib('id', z.id);
    var s = z.sicherung || {};
    if (s.name && !PR.name()) PR.setzeName(s.name);
    if (s.ziele) schreib('ziele', s.ziele);
    if (s.lernwoerter) schreib('lernwoerter', s.lernwoerter);
    if (s.auswertungen) { var A = auswertungen(); Object.keys(s.auswertungen).forEach(function (id) { if (!A[id]) A[id] = s.auswertungen[id]; }); schreib('auswertungen', A); }
    if (s.zielchronik) schreib('zielchronik', s.zielchronik);
    if (s.lpStatus) schreib('lpStatus', s.lpStatus);
    if (s.hilfen) schreib('hilfen', s.hilfen);
    if (s.einstellungen) Object.keys(s.einstellungen).forEach(function (k) { S.einstellungSetzen(k, s.einstellungen[k]); });
  }
  function zurueckTexte(texte) {
    var zeiten = {}, ids = [];
    texte.forEach(function (d) {
      if (!d || !d.id) return;
      var alt = S.lade(d.id);
      if (!alt || (alt.geaendert || 0) <= (d.geaendert || 0)) S.uebernehmen(d);
      zeiten[d.id] = d.geaendert || 0; ids.push(d.id);
    });
    syncGemerkt(ids, zeiten);
  }
  /* Datei von der Lehrperson (entschlüsselt): alles übernehmen, was dort neuer ist */
  PR.ausPaket = function (p) {
    if (!p || p.format !== 'al-writer-kind-paket' || !p.kind) return 0;
    if (p.kind.name) PR.setzeName(p.kind.name);
    zurueckSicherung({ id: p.kind.id, sicherung: p.sicherung ? p.sicherung.daten : null });
    var texte = (p.texte || []).filter(function (t) { return t && t.doc && !t.geloescht; }).map(function (t) { return t.doc; });
    zurueckTexte(texte);
    return texte.length;
  };
  /* Texte in Paketen bis etwa 400 KB */
  function textPakete(ids) {
    var pakete = [], akt = [], gr = 0;
    ids.forEach(function (id) {
      var d = S.lade(id); if (!d || d.privat) return;
      var n = JSON.stringify(d).length;
      if (akt.length && gr + n > 400000) { pakete.push(akt); akt = []; gr = 0; }
      akt.push(d); gr += n;
    });
    if (akt.length) pakete.push(akt);
    return pakete;
  }

  /* Verbindung mit der Lehrer-App. Alles nach dem Schlüsseltausch ist Ende-zu-Ende verschlüsselt (siehe kern/sicher.js).
     optionen.neueLp: eine andere Lehrer-App annehmen (nur wenn die Lehrperson es sagt) */
  PR.verbinden = function (code, fortschritt, optionen) {
    var SI = W.sicher;
    optionen = optionen || {};
    code = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return Promise.reject(new Error('Bitte gib den Code ein.'));
    if (typeof window.Peer !== 'function') return Promise.reject(new Error('Die Verbindung ist in dieser Version nicht verfügbar.'));
    if (!SI || !SI.verfuegbar()) return Promise.reject(new Error('Dieser Browser kann nicht verschlüsseln. Bitte Chrome oder Edge verwenden.'));
    if (inVorschau && !window.__test) return Promise.reject(new Error('In der Vorschau auf claude.ai geht das Verbinden nicht. Öffne die Datei «AL-Writer.html» im Browser.'));
    schreib('code', code);
    fortschritt = fortschritt || function () {};
    fortschritt('Verbinde mit der Lehrperson …');
    return Promise.all([SI.raumId(code), geraetePaar(), SI.neuesPaar()]).then(function (r) {
      var raum = r[0], ger = r[1], ein = r[2];
      return new Promise(function (ok, nein) {
        var peer = new window.Peer(), fertig = false, timer, kanal = null, lp = null;
        function ende(fehler, wert) {
          if (fertig) return; fertig = true; clearTimeout(timer);
          setTimeout(function () { try { peer.destroy(); } catch (e) {} }, 300);
          if (fehler) nein(fehler); else ok(wert);
        }
        function wach() { clearTimeout(timer); timer = setTimeout(function () { ende(new Error('Keine Antwort. Ist die Lehrer-App offen und stimmt der Code?')); }, 20000); }
        wach();
        var pakete = [], gesendet = 0, antwortX = null, rueckErwartet = 0, neueVonLp = 0;
        peer.on('error', function (e) { ende(new Error(e && e.type === 'peer-unavailable' ? 'Die Lehrperson ist gerade nicht erreichbar. Stimmt der Code?' : (e && e.type === 'network' || e && e.type === 'server-error' ? 'Keine Internetverbindung zum Verbindungsdienst.' : 'Verbindung fehlgeschlagen.'))); });
        peer.on('open', function () {
          var conn = peer.connect(raum, { reliable: true });
          conn.on('open', function () {
            fortschritt('Verschlüsselte Verbindung wird aufgebaut …');
            Promise.all([SI.oeffentlich(ein), SI.oeffentlich(ger)]).then(function (k) { conn.send({ typ: 'hallo', v: 2, ek: k[0], sk: k[1] }); });
          });
          conn.on('data', function (d) {
            if (!d || typeof d !== 'object') return;
            if (d.typ === 'fehler') return ende(new Error(String(d.text || 'Die Lehrer-App hat die Verbindung abgelehnt.')));
            if (d.typ === 'hallo-lp' && !kanal && typeof d.st === 'string' && typeof d.et === 'string') {
              SI.fingerabdruck(d.st).then(function (fp) {
                var pin = PR.lpSchluessel();
                if (pin && pin.pub !== d.st && !optionen.neueLp) {
                  var f = new Error('Achtung: Das ist nicht die gleiche Lehrer-App wie beim letzten Mal. Verbinde dich nur, wenn deine Lehrperson es dir sagt.');
                  f.art = 'fremd'; f.alt = pin.fp; f.neu = fp;
                  throw f;
                }
                lp = { pub: d.st, fp: fp };
                return SI.sitzung('kind', code, { ein: ein, ger: ger }, { ein: d.et, ger: d.st });
              }).then(function (k) {
                kanal = k;
                fortschritt('Daten werden verschlüsselt übermittelt …');
                var daten = PR.zusammenfassung(), st = PR.syncStand();
                daten.sync = { alle: st.alle, privat: st.privat, weg: st.weg, offen: st.offen.length, sicherung: PR.sicherung() };
                pakete = textPakete(st.offen);
                return kanal.zu({ typ: 'daten', daten: daten });
              }).then(function (m) { conn.send(m); }).catch(function (e) { ende(e.art ? e : new Error('Die verschlüsselte Verbindung hat nicht geklappt.')); });
              return;
            }
            if (d.typ === 'geheim' && kanal) {
              wach();
              kanal.auf(d).then(function (x) {
                if (x.typ === 'abgelehnt') return ende(new Error(String(x.text || 'Die Lehrer-App hat die Daten nicht angenommen.')));
                function senden(obj) { return kanal.zu(obj).then(function (m) { conn.send(m); }); }
                function abschluss() {
                  senden({ typ: 'danke' }).catch(function () {});
                  ende(null, { lernziele: PR.lernziele(), lehrperson: antwortX.lehrperson || '', fingerabdruck: lp.fp, texte: gesendet, zurueck: antwortX.zurueck ? antwortX.zurueck.anzahl : null, neueTexte: neueVonLp });
                }
                function naechstesPaket() {
                  if (!pakete.length) return abschluss();
                  fortschritt('Texte werden übertragen … (' + (gesendet + pakete[0].length) + ')');
                  senden({ typ: 'texte', texte: pakete[0] });
                }
                if (x.typ === 'texteOk') {
                  var p0 = pakete.shift() || [], zeiten = {};
                  p0.forEach(function (t) { zeiten[t.id] = t.geaendert; });
                  syncGemerkt((x.ids || []).filter(function (id) { return zeiten[id]; }), zeiten);
                  gesendet += p0.length;
                  return naechstesPaket();
                }
                if (x.typ === 'rueck') {
                  zurueckTexte(x.texte || []);
                  rueckErwartet -= (x.texte || []).length;
                  fortschritt('Deine Texte kommen zurück …');
                  if (x.letzte) { pakete = textPakete(PR.syncStand().offen); naechstesPaket(); }
                  return;
                }
                if (x.typ !== 'antwort') return;
                antwortX = x;
                if (x.hilfen && typeof x.hilfen === 'object') { PR.hilfenSetzen(x.hilfen); if (W.module && W.module.sperrenAnwenden) W.module.sperrenAnwenden(); }
                if (W.schreibkarten && W.schreibkarten.oeffne) { if (typeof x.schreibkarten === 'string') W.schreibkarten.oeffne(x.schreibkarten); else if (x.schreibkarten === false) W.schreibkarten.sperren(); }
                if (W.meldungen && x.meldungenOk) W.meldungen.angekommen(x.meldungenOk);
                if (x.lernziele) PR.lpZiele(x.lernziele);
                else if (!PR.lernziele().some(function (z) { return z.von === 'lp'; })) PR.autoZiel();
                if (x.status) PR.lpStatusSetzen(x.status);
                schreib('lpSchluessel', lp);
                schreib('verbunden', Date.now());
                if (Array.isArray(x.neueTexte) && x.neueTexte.length) {
                  var neu = x.neueTexte.filter(function (d) { return d && d.id && Array.isArray(d.blaetter) && !S.lade(d.id); });
                  zurueckTexte(x.neueTexte);
                  neueVonLp = neu.length;
                  // Wie ein eigener Text auswerten (zählt für die Kompetenzen), nacheinander im Hintergrund
                  var kette = Promise.resolve();
                  neu.forEach(function (d) { kette = kette.then(function () { var dd = S.lade(d.id); return dd ? PR.auswerten(dd).catch(function () {}) : null; }); });
                  kette.then(function () { if (W.kind && W.kind.karten) W.kind.karten(); });
                }
                if (x.zurueck) {
                  zurueckSicherung(x.zurueck);
                  rueckErwartet = x.zurueck.anzahl || 0;
                  fortschritt('Deine Daten kommen zurück …');
                  if (!rueckErwartet) { pakete = textPakete(PR.syncStand().offen); naechstesPaket(); }
                  return;   // weiter bei den «rueck»-Paketen
                }
                naechstesPaket();
              }).catch(function () { ende(new Error('Die Antwort konnte nicht entschlüsselt werden.')); });
            }
          });
          conn.on('error', function () { ende(new Error('Verbindung fehlgeschlagen.')); });
        });
      });
    }).then(function (r) { PR.dateiSpeichern(); return r; });
  };
  /* Ersatzweg ohne Internet: Lernziel-Code der Lehrperson, z. B. «C7+A8» */
  PR.zielCode = function (code) {
    var ids = String(code || '').toUpperCase().split(/[^A-Z0-9]+/).filter(function (x) { return KAT.nachId[x]; });
    if (!ids.length) return false;
    PR.lpZiele(ids); return ids;
  };
})();
