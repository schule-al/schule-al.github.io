/* AL-Writer Lehrperson – Klassenübersicht. Kinder verbinden sich mit dem Code und senden ihren Kompetenzstand.
   Gespeichert wird nur im Browser dieses Geräts (und als Export-Datei). Texte der Kinder (ohne private) liegen in IndexedDB. */
(function () {
  'use strict';
  var W = window.W, K = W.katalog;
  var P = 'alwriter-lp.';
  var ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var STATUS_NAME = { erreicht: 'Geschafft', unterwegs: 'Unterwegs', offen: 'Noch offen' };

  function lies(k, std) { try { var v = localStorage.getItem(P + k); return v ? JSON.parse(v) : std; } catch (e) { return std; } }
  var NICHT_SICHERN = { letzteSicherung: 1, ordnung: 1, sort: 1, rueckgabe: 1 };
  function schreib(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); if (!NICHT_SICHERN[k] && window.__lpGeaendert) window.__lpGeaendert(); return true; } catch (e) { W.meldung('Speicher voll. Bitte Daten exportieren.'); return false; } }
  function kinder() { return lies('kinder', {}); }

  /* ---------- Texte und Sicherungen der Kinder (IndexedDB, viel Platz) ----------
     texte:     { key: kind|text, kind, id, doc, empfangen, geloescht }
     sicherung: { kind, daten (Ziele, Stand, Einstellungen), zeit } */
  var DB = (function () {
    var p = null;
    function db() {
      if (!p) p = new Promise(function (ok, nein) {
        var r = indexedDB.open('alwriter-lehrer', 2);
        r.onupgradeneeded = function () { var d = r.result; ['texte:key', 'sicherung:kind', 'einst:key'].forEach(function (x) { var t = x.split(':'); if (!d.objectStoreNames.contains(t[0])) d.createObjectStore(t[0], { keyPath: t[1] }); }); };
        r.onsuccess = function () { ok(r.result); }; r.onerror = function () { nein(r.error); };
      });
      return p;
    }
    function tx(store, modus, fn) {
      return db().then(function (d) { return new Promise(function (ok, nein) {
        var t = d.transaction(store, modus), s = t.objectStore(store), erg;
        var r = fn(s); if (r && 'onsuccess' in r) r.onsuccess = function () { erg = r.result; };
        t.oncomplete = function () { ok(erg); }; t.onerror = function () { nein(t.error); }; t.onabort = function () { nein(t.error); };
      }); });
    }
    return {
      put: function (store, werte) { if (store !== 'einst' && window.__lpGeaendert) window.__lpGeaendert(); return tx(store, 'readwrite', function (s) { (Array.isArray(werte) ? werte : [werte]).forEach(function (v) { s.put(v); }); }); },
      get: function (store, key) { return tx(store, 'readonly', function (s) { return s.get(key); }); },
      del: function (store, keys) { if (store !== 'einst' && window.__lpGeaendert) window.__lpGeaendert(); return tx(store, 'readwrite', function (s) { (Array.isArray(keys) ? keys : [keys]).forEach(function (k) { s.delete(k); }); }); },
      alle: function (store) { return tx(store, 'readonly', function (s) { return s.getAll(); }); },
      leeren: function () { if (window.__lpGeaendert) window.__lpGeaendert(); return Promise.all([tx('texte', 'readwrite', function (s) { s.clear(); }), tx('sicherung', 'readwrite', function (s) { s.clear(); })]); }
    };
  })();
  function texteVon(kind) { return DB.alle('texte').then(function (l) { return l.filter(function (t) { return t.kind === kind; }); }); }
  /* Abgleich: Sicherung speichern, private oder gelöschte Texte nachführen */
  function syncAufnehmen(kind, sync) {
    if (!sync || typeof sync !== 'object') return Promise.resolve();
    var a = kinder(); if (a[kind]) { a[kind].privat = +sync.privat || 0; kinderSpeichern(a); }
    var alle = {}; (sync.alle || []).forEach(function (id) { alle[id] = 1; });
    var weg = {}; (sync.weg || []).forEach(function (id) { weg[id] = 1; });
    return Promise.all([sync.sicherung ? DB.put('sicherung', { kind: kind, daten: sync.sicherung, zeit: Date.now() }) : null, texteVon(kind)]).then(function (r) {
      var loeschen = [], aendern = [];
      r[1].forEach(function (t) {
        if (t.ausstehend) return;
        if (weg[t.id]) loeschen.push(t.key);
        else if (!alle[t.id] !== !!t.geloescht) { t.geloescht = !alle[t.id]; aendern.push(t); }
      });
      return Promise.all([loeschen.length ? DB.del('texte', loeschen) : null, aendern.length ? DB.put('texte', aendern) : null]);
    });
  }
  function texteAufnehmen(kind, texte) {
    var ok = [], recs = [];
    (Array.isArray(texte) ? texte : []).forEach(function (d) {
      if (!d || typeof d.id !== 'string' || d.privat || !Array.isArray(d.blaetter)) return;
      recs.push({ key: kind + '|' + d.id, kind: kind, id: d.id, doc: d, empfangen: Date.now(), geloescht: false }); ok.push(d.id);
    });
    return (recs.length ? DB.put('texte', recs) : Promise.resolve()).then(function () { return ok; });
  }
  function norm(s) { return String(s || '').trim().toLowerCase(); }
  function sortenName(id) { var x = K.textsorten.filter(function (s) { return s.id === id; })[0]; return x ? x.name : id; }
  function kinderSpeichern(k) { schreib('kinder', k); }
  function logbuch() { return lies('log', []); }
  function neuerCode() { var c = ''; for (var i = 0; i < 5; i++) c += ZEICHEN.charAt(Math.floor(Math.random() * ZEICHEN.length)); return c; }
  function code() { var c = lies('code', null); if (!c) { c = neuerCode(); schreib('code', c); } return c; }
  function zeit(t) {
    if (!t) return 'noch nie';
    var d = new Date(t), h = new Date(), uhr = d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === h.toDateString()) return 'heute, ' + uhr;
    var g = new Date(h); g.setDate(h.getDate() - 1);
    if (d.toDateString() === g.toDateString()) return 'gestern, ' + uhr;
    return d.toLocaleDateString('de-CH', { day: 'numeric', month: 'short', year: d.getFullYear() === h.getFullYear() ? undefined : 'numeric' }) + ', ' + uhr;
  }
  function heute(t) { return t && new Date(t).toDateString() === new Date().toDateString(); }
  var ERG = { g: 'geklappt', t: 'teilweise', n: 'noch nicht', k: 'kam nicht vor' };
  function punkte(v) { return '<span class="verlauf">' + String(v || '').split('').map(function (c) { return '<i class="v-' + ({ g: 'geklappt', t: 'teilweise', n: 'nicht', k: 'keine' }[c] || 'keine') + '" title="' + (ERG[c] || '') + '"></i>'; }).join('') + '</span>'; }
  function esc(s) { return W.esc(s); }

  // ---------- Dialog ----------
  function dialog(html, knoepfe, beiOffen, breit) {
    var s = W.el('div', { class: 'schleier' });
    var d = W.el('div', { class: 'dialog' + (breit ? ' dialog-breit' : ''), role: 'dialog', 'aria-modal': 'true' }, html);
    var leiste = W.el('div', { class: 'dialog-knoepfe' });
    function zu() { s.remove(); document.removeEventListener('keydown', taste, true); }
    function taste(e) { if (e.key === 'Escape') { e.stopPropagation(); zu(); } }
    (knoepfe || [{ text: 'OK' }]).forEach(function (k) {
      var b = W.el('button', { class: 'knopf' + (k.leise ? ' leise' : '') }, esc(k.text));
      b.addEventListener('click', function () { var r = k.fn ? k.fn(d) : null; if (r !== false) zu(); });
      leiste.appendChild(b);
    });
    d.appendChild(leiste); s.appendChild(d);
    s.addEventListener('mousedown', function (e) { if (e.target === s) zu(); });
    document.body.appendChild(s);
    document.addEventListener('keydown', taste, true);
    if (beiOffen) beiOffen(d);
    return { zu: zu, el: d };
  }
  if (!W.dialog) W.dialog = function (html, knoepfe, beiOffen) { return dialog(html, knoepfe, beiOffen); };

  // ---------- Meldungen (Fehler und Ideen) ----------
  function meldungen() { return lies('meldungen', []); }
  function meldungenAufnehmen(liste, name) {
    if (!Array.isArray(liste) || !liste.length) return [];
    var alle = meldungen(), ids = {}, neu = [];
    alle.forEach(function (m) { ids[m.id] = 1; });
    liste.slice(0, 20).forEach(function (m) {
      if (!m || typeof m.id !== 'string' || typeof m.text !== 'string') return;
      neu.push(m.id);
      if (ids[m.id]) return;
      var z = {}; Object.keys(m.zustand || {}).slice(0, 15).forEach(function (k) { z[k] = String(m.zustand[k]).slice(0, 200); });
      alle.push({ id: m.id.slice(0, 40), zeit: +m.zeit || Date.now(), art: m.art === 'idee' ? 'idee' : 'fehler', von: String(name || m.von || '?').slice(0, 40), text: m.text.slice(0, 2000), zustand: z,
        fehler: (Array.isArray(m.fehler) ? m.fehler : []).slice(-10).map(function (f) { return { t: +f.t || 0, x: String(f.x || '').slice(0, 200), o: String(f.o || '').slice(0, 200) }; }),
        kindText: typeof m.kindText === 'string' ? m.kindText.slice(0, 3000) : undefined, erledigt: false });
      ids[m.id] = 1;
    });
    schreib('meldungen', alle.slice(-300));
    zeichneMeldungsZahl();
    return neu;
  }
  function zeichneMeldungsZahl() {
    var b = W.$('.lp-tabs [data-tab="meldungen"]'); if (!b) return;
    var n = meldungen().filter(function (m) { return !m.erledigt; }).length;
    b.innerHTML = 'Meldungen' + (n ? ' <span class="md-zahl">' + n + '</span>' : '');
  }
  function zeichneMeldungen() {
    var box = W.$('#tab-meldungen'), alle = meldungen().slice().sort(function (a, b) { return (a.erledigt - b.erledigt) || (b.zeit - a.zeit); });
    var offen = alle.filter(function (m) { return !m.erledigt; });
    function datum(t) { var d = new Date(t); return d.toLocaleDateString('de-CH') + ', ' + d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }); }
    box.innerHTML = '<div class="md-kopf"><div><h2>Fehler und Ideen</h2><p class="klein-grau">Die Kinder melden im AL-Writer unter «Mehr» oder in «Meine Texte» Fehler und Ideen. Die Meldungen kommen beim Verbinden hier an. ' +
      '«Für Claude kopieren» legt die offenen Meldungen in die Zwischenablage. Fügen Sie sie im Chat mit Claude ein.</p></div>' +
      '<div class="md-knoepfe"><button class="knopf" id="md-kopieren"' + (offen.length ? '' : ' disabled') + '>Für Claude kopieren (' + offen.length + ')</button><button class="knopf leise" id="md-eigene">Eigene Meldung</button>' +
      (alle.length > offen.length ? '<button class="knopf leise" id="md-aufraeumen">Erledigte löschen</button>' : '') + '</div></div>' +
      (alle.length ? '<div class="md-liste">' + alle.map(function (m) {
        var z = m.zustand || {};
        return '<article class="md-eintrag' + (m.erledigt ? ' erledigt' : '') + '" data-id="' + esc(m.id) + '"><div class="md-zeile"><span class="md-typ ' + m.art + '">' + (m.art === 'idee' ? 'Idee' : 'Fehler') + '</span><b>' + esc(m.von) + '</b><span class="klein-grau">' + datum(m.zeit) + (z.version ? ' · ' + esc(z.version) : '') + '</span>' +
          '<span class="md-aktionen"><button class="knopf klein leise" data-md="erledigt">' + (m.erledigt ? 'Wieder offen' : 'Erledigt') + '</button><button class="knopf klein leise" data-md="weg">Löschen</button></span></div>' +
          '<p class="md-text">' + esc(m.text) + '</p><details><summary>Zustand der App' + (m.fehler && m.fehler.length ? ' und ' + m.fehler.length + ' Programmfehler' : '') + (m.kindText ? ' und Text des Kindes' : '') + '</summary><ul>' +
          Object.keys(z).map(function (k) { return '<li>' + esc(W.meldungen.feldName(k)) + ': ' + esc(z[k]) + '</li>'; }).join('') +
          (m.fehler || []).map(function (f) { return '<li>Fehler ' + datum(f.t) + ': ' + esc(f.x) + '</li>'; }).join('') + '</ul>' +
          (m.kindText ? '<p class="md-kindtext">' + esc(m.kindText) + '</p>' : '') + '</details></article>';
      }).join('') + '</div>' : '<p class="leer-hinweis">Noch keine Meldungen.</p>');
    var kb = W.$('#md-kopieren', box);
    kb.addEventListener('click', function () {
      W.meldungen.kopieren(W.meldungen.alsText(offen, 'AL-Writer – Meldungen für Claude')).then(function (ok) {
        if (ok) W.meldung('Kopiert. Jetzt im Chat mit Claude einfügen.');
        else dialog('<h2>Für Claude kopieren</h2><p>Bitte alles markieren und kopieren:</p><textarea class="md-feld" rows="14" readonly>' + esc(W.meldungen.alsText(offen)) + '</textarea>', [{ text: 'Schliessen' }], function (d) { W.$('textarea', d).select(); });
      });
    });
    W.$('#md-eigene', box).addEventListener('click', function () {
      W.meldungen.formular({ app: 'Lehrer-App', von: lies('lpName', '') || 'Lehrperson', knoepfe: [
        { text: 'Abbrechen', leise: true },
        { text: 'Kopieren', leise: true, fn: function (m) { W.meldungen.kopieren(W.meldungen.alsText([m], 'AL-Writer – Meldung')).then(function (ok) { W.meldung(ok ? 'Kopiert' : 'Kopieren hat nicht geklappt'); }); return false; } },
        { text: 'Speichern', fn: function (m) { var a = meldungen(); a.push(m); schreib('meldungen', a); zeichneMeldungsZahl(); zeichneMeldungen(); } }
      ] });
    });
    var ab = W.$('#md-aufraeumen', box);
    if (ab) ab.addEventListener('click', function () { schreib('meldungen', meldungen().filter(function (m) { return !m.erledigt; })); zeichneMeldungsZahl(); zeichneMeldungen(); });
    W.$$('[data-md]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.closest('[data-id]').getAttribute('data-id'), a = meldungen();
        if (b.getAttribute('data-md') === 'weg') a = a.filter(function (m) { return m.id !== id; });
        else a.forEach(function (m) { if (m.id === id) m.erledigt = !m.erledigt; });
        schreib('meldungen', a); zeichneMeldungsZahl(); zeichneMeldungen();
      });
    });
  }

  // ---------- Daten eines Kindes ----------
  function stand(kind, id) {
    var k = (kind.kompetenzen || {})[id] || { s: 'offen', t: 0, g: 0, v: '' };
    var aus = kind.ausstehend && kind.ausstehend.status && kind.ausstehend.status[id];
    return { s: k.s, t: k.t, g: k.g, v: k.v, st: k.st || 0, w: !!k.w, z: !!k.z, aus: aus };
  }
  var STERN = '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
  function sterne(s) {
    if (s.s !== 'erreicht' && !s.z) return '';
    var h = ''; for (var i = 0; i < 5; i++) h += '<i class="' + (i < s.st ? 'voll' : '') + '">' + STERN + '</i>';
    return '<span class="zk-sterne' + (s.z ? ' grau' : '') + '" title="' + s.st + ' von 5 Sternen' + (s.z ? ' (grau: zurückgesetzt)' : '') + '">' + h + '</span>';
  }
  function zaehle(kind) {
    var z = { erreicht: 0, unterwegs: 0, offen: 0 };
    K.liste.forEach(function (k) { z[stand(kind, k.id).s]++; });
    return z;
  }
  /* Ziele der Lehrperson, die als naechstes gelten (ausstehend oder schon beim Kind) */
  function lpZiele(kind) {
    if (kind.ausstehend && kind.ausstehend.lernziele) return kind.ausstehend.lernziele.slice();
    return (kind.lernziele || []).filter(function (z) { return z.von === 'lp'; }).map(function (z) { return z.id; });
  }
  function zielCode(ids) { return ids.join('+'); }

  /* Daten vom Kind aufnehmen (Verbindung oder Datei) */
  function aufnehmen(d, quelle, geraet) {
    if (!d || !d.id) return null;
    var alle = kinder(), k = alle[d.id] || { id: d.id, zuerst: Date.now(), verbindungen: 0, verlauf: [] };
    if (geraet && !k.geraet) k.geraet = geraet;
    var vorher = {};
    Object.keys(k.kompetenzen || {}).forEach(function (id) { if (k.kompetenzen[id].s === 'erreicht') vorher[id] = 1; });
    var komp = {}, alt = k.kompetenzen || {};
    (d.kompetenzen || []).forEach(function (x) { if (K.nachId[x.id]) komp[x.id] = { s: x.s, t: x.t, g: x.g, v: x.v, st: x.st || 0, w: x.w || 0, z: x.z || 0 }; });
    var neu = Object.keys(komp).filter(function (id) { return komp[id].s === 'erreicht' && !vorher[id]; });
    var hinweise = Object.keys(komp).filter(function (id) { return komp[id].w && !(alt[id] && alt[id].w); });
    var zurueck = Object.keys(komp).filter(function (id) { return komp[id].z && komp[id].s !== 'erreicht' && vorher[id]; });
    var ersteVerbindung = !k.kompetenzen;
    k.name = d.name || k.name || '?';
    meldungenAufnehmen(d.meldungen, k.name);
    k.kompetenzen = komp;
    k.lernziele = (d.lernziele || []).map(function (z) { return { id: z.id, von: z.von }; });
    k.anzahlTexte = d.anzahlTexte || 0;
    if (d.texte) k.texte = d.texte.filter(function (t) { return t && t.m; }).slice(-40).map(function (t) { return { d: t.d, s: t.s, m: t.m }; });
    k.zuletzt = Date.now();
    k.verbindungen = (k.verbindungen || 0) + (quelle === 'verbindung' ? 1 : 0);
    k.neu = ersteVerbindung ? [] : neu;
    k.neuHinweise = ersteVerbindung ? [] : hinweise;
    k.neuZurueck = ersteVerbindung ? [] : zurueck;
    k.neuAm = Date.now();
    k.verlauf = (k.verlauf || []).concat([{ zeit: Date.now(), erreicht: Object.keys(komp).filter(function (id) { return komp[id].s === 'erreicht'; }).length, neu: neu, texte: k.anzahlTexte }]).slice(-60);
    alle[d.id] = k;
    kinderSpeichern(alle);
    var log = logbuch(); log.push({ zeit: Date.now(), id: d.id, name: k.name, neu: ersteVerbindung ? [] : neu, hinweise: k.neuHinweise, zurueck: k.neuZurueck, erste: ersteVerbindung, quelle: quelle });
    schreib('log', log.slice(-300));
    return k;
  }
  // ---------- Hilfen freigeben oder sperren ----------
  function klassenHilfen() { return lies('hilfen', {}); }
  /* Gilt fuer dieses Kind: Ausnahme beim Kind, sonst Einstellung der Klasse. true = frei */
  function hilfenFuer(id) {
    var k = kinder()[id] || {}, kl = klassenHilfen(), r = {};
    K.hilfen.forEach(function (h) { r[h.id] = k.hilfen && typeof k.hilfen[h.id] === 'boolean' ? k.hilfen[h.id] : kl[h.id] !== false; });
    return r;
  }
  /* Leere Sammelkarten fuer den Vorrat: alle oder ein Bereich, mit Rueckseiten und Sammelpass */
  function kartenDialog() {
    var dl = dialog('<h2>Sammelkarten drucken</h2><p>Karten im Format 63 × 88 mm, 9 pro A4-Seite, mit gestrichelter Schnittlinie. Die Rückseiten kommen jeweils auf die nächste Seite: beidseitig drucken, an der langen Kante wenden. ' +
      'Am Schluss kommt der Sammelpass zum Ausmalen. Für die Karten eines einzelnen Kindes mit Name und Sternen: beim Kind auf «Sammelkarten drucken» (bei den illustrierten Karten mit allen Stufen, die das Kind schon erreicht hat).</p>' +
      '<div class="karten-wahl">' + [{ id: '', n: 'Alle ' + K.liste.length + ' Karten' }].concat(K.bereiche.map(function (b) { return { id: b.id, n: b.id + ' ' + b.name, f: b.farbe }; })).map(function (x) {
        return '<label><input type="radio" name="kb" value="' + x.id + '"' + (x.id ? '' : ' checked') + '> ' + esc(x.n) + '</label>'; }).join('') + '</div>' +
      '<h3>Kartenformat</h3><div class="karten-wahl">' + ['illustriert', 'abzeichen'].map(function (v) {
        return '<label><input type="radio" name="ks" value="' + v + '"' + (K.kartenStil() === v ? ' checked' : '') + '> ' + esc(K.stilNamen[v]) + (v === 'illustriert' ? ' (Sammelwesen, wachsen mit den Sternen)' : ' (Abzeichen)') + '</label>'; }).join('') + '</div>' +
      '<label class="karten-opt"><input type="checkbox" id="ke" checked> Mit Entwicklungen: jedes Wesen in allen drei Stufen (nur illustriert)</label><br>' +
      '<label class="karten-opt"><input type="checkbox" id="kr" checked> Rückseiten</label><label class="karten-opt"><input type="checkbox" id="kp" checked> Sammelpass</label>',
      [{ text: 'Abbrechen', leise: true }, { text: 'Druckansicht öffnen', fn: function () {
        var b = (W.$('input[name="kb"]:checked', dl.el) || {}).value, ks = (W.$('input[name="ks"]:checked', dl.el) || {}).value || K.kartenStil();
        K.kartenStilSetzen(ks);
        K.druckbogenOeffnen({ stil: ks, entwicklungen: W.$('#ke', dl.el).checked, ids: b ? K.liste.filter(function (k) { return k.b === b; }).map(function (k) { return k.id; }) : null, rueckseiten: W.$('#kr', dl.el).checked, pass: W.$('#kp', dl.el).checked });
      } }]);
  }
  /* Schreibkarten («45 Schreibideen», IQES online): einmal mit dem Passwort freischalten.
     Gespeichert wird nur der abgeleitete Schlüssel. Die Kinder bekommen ihn beim nächsten Verbinden (Ende-zu-Ende verschlüsselt). */
  var SKP = window.SCHREIBKARTEN_PRUEF || null;
  function skBytes(s) { var t = atob(s), u = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
  function skFreischalten(pw) {
    var c = crypto.subtle, roh;
    return c.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return c.deriveBits({ name: 'PBKDF2', salt: skBytes(SKP.salz), iterations: SKP.runden, hash: 'SHA-256' }, k, 256);
    }).then(function (bits) {
      roh = btoa(String.fromCharCode.apply(null, new Uint8Array(bits)));
      return c.importKey('raw', bits, 'AES-GCM', false, ['decrypt']);
    }).then(function (k) { return c.decrypt({ name: 'AES-GCM', iv: skBytes(SKP.pruefIv) }, k, skBytes(SKP.pruef)); })
      .then(function (t) { if (new TextDecoder().decode(t) !== 'AL-Writer Schreibkarten') throw new Error('falsch'); schreib('skSchluessel', roh); schreib('skGesperrt', false); return true; })
      .catch(function () { return false; });
  }
  function skHtml() {
    if (!SKP) return '';
    var frei = !!lies('skSchluessel', null), zu = lies('skGesperrt', false);
    return '<h2 style="margin-top:22px">Schreibkarten</h2><div class="hilfe-zeile"><div><b>45 Schreibideen (IQES online)</b><span>' +
      (!frei ? 'Noch nicht freigeschaltet. Ohne Freischaltung sehen die Kinder die Karten nur ausgegraut. Geben Sie einmal Ihr Passwort ein.' :
        zu ? 'Gesperrt. Beim nächsten Verbinden werden die Karten beim Kind wieder ausgegraut.' : 'Freigeschaltet. Jedes Kind bekommt die Karten beim nächsten Verbinden.') + '</span></div>' +
      (!frei ? '<div class="sk-lp-pw"><input type="password" id="sk-lp-pw" autocomplete="off" placeholder="Passwort" aria-label="Passwort für die Schreibkarten"><button class="knopf klein" id="sk-lp-los">Freischalten</button></div>'
        : '<div class="frei-wahl" role="group" aria-label="Schreibkarten"><button id="sk-lp-frei" aria-pressed="' + !zu + '">Frei</button><button id="sk-lp-zu" aria-pressed="' + zu + '">Gesperrt</button></div>') +
      '</div><p class="klein-grau" id="sk-lp-info" aria-live="polite"></p>';
  }
  function skBinden(box, neu) {
    var los = W.$('#sk-lp-los', box), f = W.$('#sk-lp-pw', box), info = W.$('#sk-lp-info', box);
    function pruefe() {
      if (!f.value) return;
      info.textContent = 'Einen Moment …';
      skFreischalten(f.value).then(function (ok) { if (ok) { neu(); W.meldung('Schreibkarten freigeschaltet'); } else { info.textContent = 'Das Passwort stimmt nicht.'; f.select(); } });
    }
    if (los) { los.addEventListener('click', pruefe); f.addEventListener('keydown', function (e) { if (e.key === 'Enter') pruefe(); }); }
    var a = W.$('#sk-lp-frei', box), b = W.$('#sk-lp-zu', box);
    if (a) a.addEventListener('click', function () { schreib('skGesperrt', false); neu(); });
    if (b) b.addEventListener('click', function () { schreib('skGesperrt', true); neu(); });
  }
  function hilfenDialog() {
    var dl = dialog('<div id="hd"></div>', [{ text: 'Schliessen' }]);
    var box = W.$('#hd', dl.el);
    function zeichne() {
      var kl = klassenHilfen();
      box.innerHTML = '<h2>Hilfen für die Klasse</h2><p>Die Kinder sehen alle Hilfen im Menü. Gesperrte Hilfen erscheinen mit einem Schloss und lassen sich nicht einschalten. ' +
        'Die Einstellung kommt beim nächsten Verbinden zu jedem Kind. Ausnahmen für einzelne Kinder stellen Sie beim Kind ein.</p>' +
        '<div class="hilfen-liste">' + K.hilfen.map(function (h) {
          var frei = kl[h.id] !== false;
          return '<div class="hilfe-zeile"><div><b>' + esc(h.name) + '</b><span>' + esc(h.text) + '</span></div>' +
            '<div class="frei-wahl" role="group" aria-label="' + esc(h.name) + '"><button data-h="' + h.id + '" data-w="1" aria-pressed="' + frei + '">Frei</button><button data-h="' + h.id + '" data-w="0" aria-pressed="' + !frei + '">Gesperrt</button></div></div>';
        }).join('') + '</div>' + skHtml();
      skBinden(box, zeichne);
      W.$$('[data-h]', box).forEach(function (b) {
        b.addEventListener('click', function () { var kl2 = klassenHilfen(); if (b.getAttribute('data-w') === '1') delete kl2[b.getAttribute('data-h')]; else kl2[b.getAttribute('data-h')] = false; schreib('hilfen', kl2); zeichne(); zeichneAlles(); });
      });
    }
    zeichne();
  }
  function hilfenKind(k) {
    var kl = klassenHilfen(), jetzt = hilfenFuer(k.id), gesendet = k.hilfenGesendet;
    var offen = gesendet && K.hilfen.some(function (h) { return gesendet[h.id] !== jetzt[h.id]; });
    return '<div class="kd-hilfen"><h3>Hilfen</h3><div class="hilfen-liste">' + K.hilfen.map(function (h) {
      var w = k.hilfen && typeof k.hilfen[h.id] === 'boolean' ? (k.hilfen[h.id] ? 'frei' : 'gesperrt') : 'klasse';
      return '<div class="hilfe-zeile"><div><b>' + esc(h.name) + '</b></div><select data-kh="' + h.id + '">' +
        '<option value="klasse"' + (w === 'klasse' ? ' selected' : '') + '>Wie die Klasse (' + (kl[h.id] === false ? 'gesperrt' : 'frei') + ')</option>' +
        '<option value="frei"' + (w === 'frei' ? ' selected' : '') + '>Frei</option><option value="gesperrt"' + (w === 'gesperrt' ? ' selected' : '') + '>Gesperrt</option></select></div>';
    }).join('') + '</div><p class="klein-grau">' + (offen || !gesendet ? 'Änderungen kommen beim nächsten Verbinden zum Kind.' : 'So ist es beim Kind eingestellt (seit dem letzten Verbinden).') + '</p></div>';
  }

  function antwortFuer(id) {
    var k = kinder()[id];
    var a = { typ: 'antwort', lehrperson: lies('lpName', ''), hilfen: hilfenFuer(id) };
    var skS = lies('skSchluessel', null);
    if (skS) a.schreibkarten = lies('skGesperrt', false) ? false : skS;
    if (k && k.ausstehend) {
      if (k.ausstehend.lernziele) a.lernziele = k.ausstehend.lernziele;
      if (k.ausstehend.status && Object.keys(k.ausstehend.status).length) a.status = k.ausstehend.status;
    }
    return a;
  }
  function zugestellt(id, antwort) {
    if (antwort.neueTexte && antwort.neueTexte.length) {
      var ids = {}; antwort.neueTexte.forEach(function (d) { ids[d.id] = 1; });
      texteVon(id).then(function (l) { var u = l.filter(function (t) { return ids[t.id]; }); u.forEach(function (t) { t.ausstehend = false; t.uebergeben = Date.now(); }); return DB.put('texte', u); }).catch(function () {});
    }
    var alle = kinder(), k = alle[id];
    if (k && antwort.hilfen) { k.hilfenGesendet = antwort.hilfen; kinderSpeichern(alle); }
    if (!k || !k.ausstehend) return;
    if (antwort.lernziele) {
      // Ziele des Kindes wie beim Kind berechnen (Lehrperson zuerst, eigene danach, max. 2)
      k.lernziele = antwort.lernziele.length ? antwort.lernziele.map(function (id) { return { id: id, von: 'lp' }; }).slice(0, 2)
        : (k.lernziele || []).filter(function (z) { return z.von === 'auto'; });
    }
    if (antwort.status) Object.keys(antwort.status).forEach(function (id) {
      var st = antwort.status[id];
      k.kompetenzen[id] = k.kompetenzen[id] || { s: 'offen', t: 0, g: 0, v: '' };
      if (st === 'erreicht') k.kompetenzen[id].s = 'erreicht';
      else if (st === 'offen') { k.kompetenzen[id].s = k.kompetenzen[id].t ? 'unterwegs' : 'offen'; k.kompetenzen[id].z = k.kompetenzen[id].st ? 1 : 0; k.kompetenzen[id].w = 0; }
      k.lpStatus = k.lpStatus || {}; k.lpStatus[id] = st;
    });
    delete k.ausstehend;
    k.zugestellt = Date.now();
    kinderSpeichern(alle);
  }

  // ---------- Verbindung (PeerJS) ----------
  var peer = null, verbStatus = 'start', neuVerbindenTimer = null;
  function zeigeVerb(s, text) {
    verbStatus = s;
    var e = W.$('#lp-verb'); e.className = 'lp-verb ' + s;
    W.$('span', e).textContent = text;
  }
  /* Schlüssel der Lehrer-App: Nur mit dem privaten Teil kann man lesen, was die Kinder schicken.
     Er bleibt auf diesem Gerät und kommt verschlüsselt in die Sicherungsdatei. */
  var lpPaar = null, lpFp = '';
  function lpSchluessel() {
    if (lpPaar) return Promise.resolve(lpPaar);
    return W.sicher.paarAusSpeicher(function () { return lies('schluessel', null); }, function (x) { schreib('schluessel', x); })
      .then(function (p) { lpPaar = p; return W.sicher.oeffentlich(p); })
      .then(function (pub) { return W.sicher.fingerabdruck(pub); })
      .then(function (fp) { lpFp = fp; ['#lp-fp', '#lp-fp-kopf'].forEach(function (q) { var e = W.$(q); if (e) e.textContent = fp; }); return lpPaar; });
  }
  function starteVerbindung() {
    if (typeof window.Peer !== 'function') { zeigeVerb('aus', 'Verbindung nicht verfügbar'); return; }
    if (!W.sicher || !W.sicher.verfuegbar()) { zeigeVerb('fehler', 'Dieser Browser kann nicht verschlüsseln. Bitte Chrome oder Edge verwenden.'); return; }
    if (peer) { try { peer.destroy(); } catch (e) {} peer = null; }
    zeigeVerb('start', 'verbindet …');
    var c = code();
    W.$('#lp-code').textContent = c;
    Promise.all([lpSchluessel(), W.sicher.raumId(c)]).then(function (r) { verbinde(r[1], c); });
  }
  function verbinde(raum, c) {
    peer = new window.Peer(raum);
    peer.on('open', function () { zeigeVerb('bereit', 'bereit – verschlüsselt'); });
    peer.on('connection', function (conn) {
      var kanal = null, kindId = null, sk = null, antwort = null;
      function fehler(text) { try { conn.send({ typ: 'fehler', text: text }); } catch (e) {} setTimeout(function () { try { conn.close(); } catch (e) {} }, 500); }
      conn.on('data', function (d) {
        if (!d || typeof d !== 'object') return;
        // Ältere Fassungen schickten den Namen unverschlüsselt: nicht annehmen
        if (d.typ === 'hallo' && d.daten) return fehler('Bitte die neue Fassung des AL-Writers verwenden. Diese überträgt verschlüsselt.');
        if (d.typ === 'hallo' && d.v === 2 && !kanal && typeof d.ek === 'string' && typeof d.sk === 'string') {
          sk = d.sk;
          W.sicher.neuesPaar().then(function (ein) {
            return Promise.all([W.sicher.oeffentlich(ein), W.sicher.oeffentlich(lpPaar)]).then(function (k) {
              conn.send({ typ: 'hallo-lp', v: 2, et: k[0], st: k[1] });
              return W.sicher.sitzung('lp', c, { ein: ein, ger: lpPaar }, { ein: d.ek, ger: d.sk });
            });
          }).then(function (k) { kanal = k; }).catch(function () { fehler('Die verschlüsselte Verbindung hat nicht geklappt.'); });
          return;
        }
        if (d.typ === 'geheim' && kanal) {
          kanal.auf(d).then(function (x) {
            if (x.typ === 'daten' && x.daten) {
              var bekannt = kinder()[x.daten.id];
              /* Daten zurückgeben: Die Lehrperson hat es beim Kind gewählt (gilt 15 Minuten) */
              var rg = lies('rueckgabe', null), ziel = rg && rg.bis > Date.now() && kinder()[rg.kind];
              if (ziel && (x.daten.id === rg.kind || (!bekannt && norm(x.daten.name) === norm(ziel.name)))) {
                schreib('rueckgabe', null);
                var alleK = kinder(); alleK[rg.kind].geraet = sk; alleK[rg.kind].zuletzt = Date.now(); kinderSpeichern(alleK);
                kindId = rg.kind;
                protokolliere({ zeit: Date.now(), id: kindId, name: ziel.name, rueckgabe: true });
                return Promise.all([DB.get('sicherung', kindId), texteVon(kindId)]).then(function (r) {
                  var texte = r[1].filter(function (t) { return !t.geloescht; }).map(function (t) { return t.doc; });
                  antwort = antwortFuer(kindId);
                  if (Array.isArray(x.daten.meldungen)) { meldungenAufnehmen(x.daten.meldungen, ziel.name); antwort.meldungenOk = x.daten.meldungen.map(function (m) { return m && m.id; }).filter(Boolean); }
                  antwort.zurueck = { id: kindId, name: ziel.name, sicherung: r[0] ? r[0].daten : null, anzahl: texte.length };
                  W.meldung('Daten an ' + ziel.name + ' zurückgegeben (' + texte.length + ' Texte)');
                  zeichneAlles();
                  var pakete = [], akt = [], gr = 0;
                  texte.forEach(function (d) { var n = JSON.stringify(d).length; if (akt.length && gr + n > 400000) { pakete.push(akt); akt = []; gr = 0; } akt.push(d); gr += n; });
                  if (akt.length) pakete.push(akt);
                  var kette = kanal.zu(antwort).then(function (m) { conn.send(m); });
                  pakete.forEach(function (pk, i) { kette = kette.then(function () { return kanal.zu({ typ: 'rueck', texte: pk, letzte: i === pakete.length - 1 }); }).then(function (m) { conn.send(m); }); });
                  return kette;
                });
              }
              if (bekannt && bekannt.geraet && bekannt.geraet !== sk && bekannt.geraetFrei > Date.now()) {
                var ak = kinder(); ak[x.daten.id].geraet = sk; delete ak[x.daten.id].geraetFrei; kinderSpeichern(ak); bekannt = ak[x.daten.id];
              }
              if (bekannt && bekannt.geraet && bekannt.geraet !== sk) {
                protokolliere({ zeit: Date.now(), id: x.daten.id, name: bekannt.name, abgelehnt: true });
                zeichneAlles();
                return kanal.zu({ typ: 'abgelehnt', text: 'Die Lehrer-App kennt dieses Gerät noch nicht. Deine Lehrperson muss bei dir zuerst «Daten zurückgeben» wählen.' }).then(function (m) { conn.send(m); });
              }
              var kk = aufnehmen(x.daten, 'verbindung', sk);
              if (!kk) return;
              kindId = kk.id; antwort = antwortFuer(kindId);
              if (Array.isArray(x.daten.meldungen)) antwort.meldungenOk = x.daten.meldungen.map(function (m) { return m && m.id; }).filter(Boolean);
              W.meldung(kk.name + ' ist verbunden' + (kk.neu && kk.neu.length ? ' – neu geschafft: ' + kk.neu.length : ''));
              zeichneAlles();
              return syncAufnehmen(kindId, x.daten.sync).catch(function () {})
                .then(function () { return texteVon(kindId).then(function (l) { var n = l.filter(function (t) { return t.ausstehend; }).map(function (t) { return t.doc; }); if (n.length) antwort.neueTexte = n; }, function () {}); })
                .then(function () { return kanal.zu(antwort); }).then(function (m) { conn.send(m); });
            }
            if (x.typ === 'texte' && kindId) {
              return texteAufnehmen(kindId, x.texte).then(function (ids) {
                return kanal.zu({ typ: 'texteOk', ids: ids });
              }, function () { W.meldung('Texte konnten nicht gespeichert werden.'); return kanal.zu({ typ: 'texteOk', ids: [] }); })
                .then(function (m) { conn.send(m); if (aktiverTab === 'klasse') zeichneAlles(); });
            }
            if (x.typ === 'danke' && kindId) { zugestellt(kindId, antwort || {}); zeichneAlles(); }
          }).catch(function () { /* nicht entschlüsselbar: falscher Code oder fremde Nachricht – nichts annehmen */ });
        }
      });
    });
    peer.on('disconnected', function () {
      zeigeVerb('start', 'Verbindung unterbrochen, verbindet neu …');
      clearTimeout(neuVerbindenTimer);
      neuVerbindenTimer = setTimeout(function () { try { if (peer && !peer.destroyed) peer.reconnect(); } catch (e) {} }, 2000);
    });
    peer.on('error', function (e) {
      var t = e && e.type;
      if (t === 'unavailable-id') zeigeVerb('fehler', 'Code ist schon in Gebrauch. Ist die App zweimal offen?');
      else if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') {
        zeigeVerb('fehler', 'Keine Internetverbindung. Neuer Versuch …');
        clearTimeout(neuVerbindenTimer);
        neuVerbindenTimer = setTimeout(starteVerbindung, 8000);
      } else if (t !== 'peer-unavailable') zeigeVerb('fehler', 'Verbindungsfehler (' + t + ')');
    });
  }
  function protokolliere(eintrag) { var log = logbuch(); log.push(eintrag); schreib('log', log.slice(-300)); }

  // ---------- Tabs ----------
  var aktiverTab = 'klasse';
  function tab(name) {
    aktiverTab = name; kindSeiteGezeigt = null;
    W.$$('.lp-tabs button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === name ? 'true' : 'false'); });
    W.$$('.lp-tab').forEach(function (s) { s.hidden = s.id !== 'tab-' + name; });
    zeichneAlles();
  }
  function zeichneAlles() {
    if (aktiverTab === 'klasse') zeichneKlasse();
    if (aktiverTab === 'matrix') zeichneMatrix();
    if (aktiverTab === 'kompetenzen') zeichneKompetenzen();
    if (aktiverTab === 'daten') zeichneDaten();
    if (aktiverTab === 'meldungen') zeichneMeldungen();
    if (aktiverTab === 'texte') zeichneTexteTab();
    zeichneMeldungsZahl();
  }

  // ---------- Ordnung: Bereiche A–D oder Zuercher Textanalyseraster ----------
  var ordnung = lies('ordnung', 'bereiche');
  function gruppen() {
    if (ordnung === 'raster') return K.raster.gruppen.map(function (g) { return { id: g.id, name: g.name, titel: g.id + ' ' + g.name, farbe: g.farbe, ids: g.ids, unter: g.fach }; });
    return K.bereiche.map(function (b) { return { id: b.id, name: b.name, titel: b.id + ' ' + b.name, farbe: b.farbe, ids: K.liste.filter(function (k) { return k.b === b.id; }).map(function (k) { return k.id; }) }; });
  }
  function ordnungsSchalter() {
    return '<div class="ordnung-wahl" role="group" aria-label="Ordnen nach"><button data-ord="bereiche" aria-pressed="' + (ordnung === 'bereiche') + '">Bereiche A–D</button>' +
      '<button data-ord="raster" aria-pressed="' + (ordnung === 'raster') + '" title="Gliederung nach dem Zürcher Textanalyseraster (Nussbaumer und Sieber)">Zürcher Raster</button></div>';
  }
  function bindeOrdnung(box, neu) {
    W.$$('[data-ord]', box).forEach(function (b) { b.addEventListener('click', function () { ordnung = b.getAttribute('data-ord'); schreib('ordnung', ordnung); matrixBereich = gruppen()[0].id; neu(); }); });
  }
  function rasterKopf(g) {
    var t = K.raster.teile.filter(function (x) { return x.id === (K.raster.gruppen.filter(function (y) { return y.id === g.id; })[0] || {}).teil; })[0];
    return t ? '<small class="raster-teil" style="--bf:' + t.farbe + '">' + t.id + ' ' + esc(t.name) + '</small>' : '';
  }

  // ---------- Textmasse und Lesbarkeit (Raster 0) ----------
  function masseHtml(k) {
    var t = (k.texte || []).filter(function (x) { return x.m; });
    if (!t.length) return '<div class="kd-masse"><h3>Texte in Zahlen</h3><p class="klein-grau">Noch keine Kennzahlen. Sie kommen ab dem nächsten Text, mit dem das Kind zufrieden ist (neue Fassung des AL-Writers).</p></div>';
    var M = K.raster.masse, sorte = function (id) { var x = K.textsorten.filter(function (s) { return s.id === id; })[0]; return x ? x.name : id; };
    function mittel(l, key) { var v = l.map(function (x) { return x.m[key]; }).filter(function (x) { return typeof x === 'number'; }); return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; }
    var h = '<div class="kd-masse"><h3>Texte in Zahlen <small>Zürcher Raster 0, Bezugsgrössen, und Lesbarkeit</small></h3>' +
      '<p class="klein-grau">Pro Text nur Kennzahlen, nie der Text selbst. Fahren Sie über eine Spalte für die Erklärung.</p>';
    if (t.length >= 4) {
      var n = Math.min(3, Math.floor(t.length / 2)), a = t.slice(0, n), b = t.slice(-n);
      h += '<div class="masse-vergleich">' + M.map(function (m) {
        var x = mittel(a, m.k), y = mittel(b, m.k); if (x == null || y == null) return '';
        return '<span title="' + esc(m.text) + '"><b>' + esc(m.name) + '</b> ' + (Math.round(x * 10) / 10) + ' → ' + (Math.round(y * 10) / 10) + '</span>';
      }).join('') + '<small>Durchschnitt der ersten ' + n + ' und der letzten ' + n + ' Texte</small></div>';
    }
    h += '<div class="masse-rahmen"><table class="kd-tabelle masse"><thead><tr><th>Datum</th><th>Textform</th>' + M.map(function (m) { return '<th title="' + esc(m.raster + ': ' + m.text) + '">' + esc(m.name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      t.slice().reverse().map(function (x) {
        return '<tr><td>' + new Date(x.d).toLocaleDateString('de-CH') + '</td><td>' + esc(sorte(x.s)) + (x.k ? ' ' + x.k : '') + '</td>' + M.map(function (m) { var v = x.m[m.k]; return '<td>' + (v == null ? '–' : v + (m.k === 'mv' || m.k === 'sel' ? ' %' : '')) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div></div>';
    return h;
  }

  // ---------- Klasse ----------
  var sortierung = lies('sort', 'name');
  function sortiert() {
    var alle = kinder(), l = Object.keys(alle).map(function (id) { return alle[id]; });
    if (sortierung === 'zuletzt') l.sort(function (a, b) { return (b.zuletzt || 0) - (a.zuletzt || 0); });
    else l.sort(function (a, b) { return (a.name || '').localeCompare(b.name || '', 'de'); });
    return l;
  }
  function zielChips(k) {
    var aus = k.ausstehend && k.ausstehend.lernziele;
    var h = (k.lernziele || []).map(function (z) {
      var kk = K.nachId[z.id], b = kk ? K.bereich(kk.b) : null;
      return '<span class="chip' + (z.von === 'lp' ? ' lp' : ' auto') + '" style="--bf:' + (b ? b.farbe : '#555') + '" title="' + esc(kk ? kk.lp : z.id) + '">' + z.id + ' ' + esc(kk ? kk.kind : '') + ' <small>' + (z.von === 'lp' ? '(LP)' : '(automatisch)') + '</small></span>';
    }).join('');
    if (!(k.lernziele || []).length) h = '<span class="chip leer">noch kein Ziel</span>';
    if (aus) h += '<span class="chip neu" title="Wird beim nächsten Verbinden übertragen">als Nächstes: ' + (aus.length ? aus.join(', ') : 'automatisch') + '</span>';
    return h;
  }
  var kindSeiteGezeigt = null;
  function zeichneKlasse(erzwingen) {
    if (aktivesKind) {
      if (kindSeiteGezeigt === aktivesKind && !erzwingen) return;
      kindSeiteGezeigt = aktivesKind; return kindSeite(W.$('#tab-klasse'), aktivesKind);
    }
    kindSeiteGezeigt = null;
    var box = W.$('#tab-klasse'), l = sortiert();
    var heuteN = l.filter(function (k) { return heute(k.zuletzt); }).length;
    var h = '<div class="lp-leiste"><div><b>' + l.length + (l.length === 1 ? ' Kind' : ' Kinder') + '</b> · heute verbunden: ' + heuteN + '</div>' +
      '<div class="lp-leiste-r"><label>Sortieren <select id="sort"><option value="name"' + (sortierung === 'name' ? ' selected' : '') + '>nach Name</option><option value="zuletzt"' + (sortierung === 'zuletzt' ? ' selected' : '') + '>zuletzt verbunden</option></select></label>' +
      '<button class="knopf klein" id="hilfen-knopf">Hilfen freigeben</button><button class="knopf klein" id="mehrere">Ziel für mehrere Kinder</button></div></div>';
    if (!l.length) {
      h += '<div class="lp-leer"><h2>Noch keine Kinder</h2><p>Die Kinder öffnen den AL-Writer, tippen auf <b>«Mit Lehrperson verbinden»</b> und geben diesen Code ein:</p><p class="lp-code gross">' + esc(code()) + '</p>' +
        '<p>Dann erscheinen sie hier. Übermittelt werden Name, Ziele, der Stand bei den Kompetenzen und die Texte, ausser denen, die ein Kind als privat markiert. Alles Ende-zu-Ende verschlüsselt, gespeichert nur in diesem Browser.</p></div>';
      box.innerHTML = h; bindeKlasse(box); return;
    }
    var gesichert = lies('letzteSicherung', 0);
    if ((ungesichert && !(sitzungsPw && griff)) || Date.now() - gesichert > 7 * 86400000) h += '<div class="lp-erinnerung"><div><b>Bitte sichern.</b> Die Texte und Daten der Kinder sind nur in diesem Browser gespeichert. ' + (gesichert ? 'Letzte Sicherung: ' + zeit(gesichert) + '.' : 'Es gibt noch keine Sicherung.') + ' Mit dem Passwort sichert die App danach bis zum Schliessen von selbst.</div><button class="knopf klein" id="jetzt-sichern">Jetzt sichern</button></div>';
    h += '<div class="kinder">';
    l.forEach(function (k) {
      var z = zaehle(k), neuH = heute(k.neuAm) && k.neu && k.neu.length;
      h += '<article class="kind-karte' + (heute(k.zuletzt) ? ' heute' : '') + '" data-id="' + esc(k.id) + '"><button class="kk-oeffnen">' +
        '<div class="kind-kopf"><b>' + esc(k.name) + '</b><span>' + zeit(k.zuletzt) + '</span></div>' +
        '<div class="kind-balken" title="' + z.erreicht + ' geschafft, ' + z.unterwegs + ' unterwegs, ' + z.offen + ' noch offen"><i class="b-e" style="width:' + (100 * z.erreicht / K.liste.length) + '%"></i><i class="b-u" style="width:' + (100 * z.unterwegs / K.liste.length) + '%"></i></div>' +
        '<div class="kind-zahlen">' + z.erreicht + ' geschafft · ' + z.unterwegs + ' unterwegs · ' + (k.anzahlTexte || 0) + (k.anzahlTexte === 1 ? ' Text' : ' Texte') + '</div>' +
        '<div class="kind-ziele">' + zielChips(k) + '</div>' +
        (neuH ? '<div class="kind-neu">Neu geschafft: ' + k.neu.map(function (id) { return '<b>' + id + '</b> ' + esc(K.nachId[id] ? K.nachId[id].kind : ''); }).join(', ') + '</div>' : '') +
        (heute(k.neuAm) && (k.neuHinweise || []).length ? '<div class="kind-hinweis">Hinweis (einmal nicht geklappt): ' + k.neuHinweise.map(function (id) { return '<b>' + id + '</b>'; }).join(', ') + '</div>' : '') +
        (heute(k.neuAm) && (k.neuZurueck || []).length ? '<div class="kind-zurueck">Zurückgesetzt: ' + k.neuZurueck.map(function (id) { return '<b>' + id + '</b> ' + esc(K.nachId[id] ? K.nachId[id].kind : ''); }).join(', ') + '</div>' : '') +
        '</button></article>';
    });
    h += '</div>';
    var log = logbuch().filter(function (x) { return heute(x.zeit); }).reverse();
    if (log.length) {
      h += '<h3 class="lp-h3">Heute</h3><ul class="logbuch">' + log.slice(0, 40).map(function (x) {
        if (x.importiert) return '<li><span>' + new Date(x.zeit).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) + '</span><b>' + esc(x.name) + '</b> importiert</li>';
        if (x.rueckgabe) return '<li><span>' + new Date(x.zeit).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) + '</span><b>' + esc(x.name) + '</b>: Daten zurückgegeben (neues Gerät)</li>';
        if (x.abgelehnt) return '<li class="abgelehnt"><span>' + new Date(x.zeit).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) + '</span><b>' + esc(x.name) + '</b>: Daten von einem unbekannten Gerät abgelehnt. Wenn das Kind ein neues Gerät hat: bei «' + esc(x.name) + '» auf «Neues Gerät zulassen» tippen.</li>';
        return '<li><span>' + new Date(x.zeit).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) + '</span><b>' + esc(x.name) + '</b> ' + (x.quelle === 'datei' ? 'Datei eingelesen' : 'verbunden') +
          (x.erste ? ' (zum ersten Mal)' : '') + (x.neu && x.neu.length ? ' – neu geschafft: ' + x.neu.map(function (id) { return id + ' ' + esc(K.nachId[id] ? K.nachId[id].kind : ''); }).join(', ') : '') +
          (x.hinweise && x.hinweise.length ? ' – Hinweis: ' + x.hinweise.join(', ') : '') + (x.zurueck && x.zurueck.length ? ' – zurückgesetzt: ' + x.zurueck.join(', ') : '') + '</li>';
      }).join('') + '</ul>';
    }
    box.innerHTML = h;
    bindeKlasse(box);
    var js = W.$('#jetzt-sichern', box); if (js) js.addEventListener('click', klasseSichern);
  }
  function bindeKlasse(box) {
    var s = W.$('#sort', box); if (s) s.addEventListener('change', function () { sortierung = s.value; schreib('sort', sortierung); zeichneKlasse(); });
    var m = W.$('#mehrere', box); if (m) m.addEventListener('click', function () { mehrereKinder(); });
    var hk = W.$('#hilfen-knopf', box); if (hk) hk.addEventListener('click', hilfenDialog);
    W.$$('.kind-karte', box).forEach(function (a) { W.$('button', a).addEventListener('click', function () { kindDetail(a.getAttribute('data-id')); }); });
  }

  // ---------- Kind im Detail ----------
  function optionenKompetenzen(gewaehlt, leerText) {
    return '<option value="">' + esc(leerText || '–') + '</option>' + K.bereiche.map(function (b) {
      return '<optgroup label="' + b.id + ' ' + esc(b.name) + '">' + K.liste.filter(function (k) { return k.b === b.id; }).map(function (k) {
        return '<option value="' + k.id + '"' + (k.id === gewaehlt ? ' selected' : '') + '>' + k.id + ' ' + esc(k.lp) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
  }
  /* Texte eines Kindes im Detail */
  function zeichneTexte(id, el) {
    if (!el) return;
    var k = kinder()[id] || {}, priv = k.privat || 0;
    texteVon(id).then(function (l) {
      l.sort(function (a, b) { return (b.doc.geaendert || 0) - (a.doc.geaendert || 0); });
      var h = '<h3>Texte <small class="klein-grau">' + l.filter(function (t) { return !t.geloescht; }).length + ' gespeichert' + (priv ? ' · ' + priv + (priv === 1 ? ' privater Text' : ' private Texte') + ' (nur beim Kind)' : '') + '</small></h3>';
      h += '<p><button class="knopf klein" id="kd-neuer-text">Text für ' + esc(k.name) + ' eingeben</button></p>';
      if (!l.length) h += '<p class="klein-grau">Noch keine Texte übertragen. Sie kommen beim nächsten Verbinden.</p>';
      else h += '<table class="kd-tabelle kd-textliste"><thead><tr><th>Titel</th><th>Textform</th><th>Wörter</th><th>Geändert</th><th></th></tr></thead><tbody>' + l.map(function (t) {
        var d = t.doc, w = (d.blaetter.join(' ').match(/[A-Za-zÀ-ÿß0-9]+/g) || []).length;
        return '<tr' + (t.geloescht ? ' class="kd-geloescht"' : '') + '><td><b>' + esc(d.titel || 'Ohne Titel') + '</b>' + textMarken(t) + '</td>' +
          '<td>' + esc(sortenName(d.textsorte || 'frei')) + (d.schreibkarte && d.schreibkarte.nr ? ' ' + d.schreibkarte.nr : '') + '</td><td>' + w + '</td><td>' + zeit(d.geaendert) + '</td><td><button class="knopf klein leise" data-lesen="' + esc(t.key) + '">Lesen</button></td></tr>';
      }).join('') + '</tbody></table>';
      el.innerHTML = h;
      W.$$('[data-lesen]', el).forEach(function (b) { b.addEventListener('click', function () { var t = l.filter(function (x) { return x.key === b.getAttribute('data-lesen'); })[0]; if (t) textLesen(k, t); }); });
      W.$('#kd-neuer-text', el).addEventListener('click', function () { textEingeben(id); });
    }).catch(function () { el.innerHTML = '<h3>Texte</h3><p class="klein-grau">Die Texte konnten nicht geladen werden.</p>'; });
  }
  function textLesen(k, t) {
    var d = t.doc;
    dialog('<h2>' + esc(d.titel || 'Ohne Titel') + '</h2><p class="klein-grau">' + esc(k.name) + ' · ' + esc(sortenName(d.textsorte || 'frei')) + ' · geändert ' + zeit(d.geaendert) + (d.fassungen && d.fassungen.length ? ' · ' + d.fassungen.length + ' frühere Fassungen' : '') + '</p>' +
      '<div class="kd-lesetext">' + d.blaetter.map(function (b) { return '<p>' + esc(b).replace(/\n/g, '<br>') + '</p>'; }).join('<hr>') + '</div>',
      [{ text: 'Zeitleiste', leise: true, fn: function () { if (!d.verlauf) { W.meldung('Zu diesem Text gibt es keine Zeitleiste.'); return false; } W.verlauf.zeige(JSON.parse(JSON.stringify(d))); return false; } },
       { text: 'Schliessen' }], null, true);
  }
  /* ---------- Reiter «Texte»: alle Texte aller Kinder ---------- */
  var texteFilter = { kind: '', suche: '' };
  function zeichneTexteTab() {
    var box = W.$('#tab-texte'), alle = kinder(), l = sortiert();
    box.innerHTML = '<div class="lp-leiste"><div><h2 class="lp-seitentitel">Texte</h2></div><div class="lp-leiste-r">' +
      '<select id="tx-kind"><option value="">Alle Kinder</option>' + l.map(function (k) { return '<option value="' + esc(k.id) + '"' + (texteFilter.kind === k.id ? ' selected' : '') + '>' + esc(k.name) + '</option>'; }).join('') + '</select>' +
      '<input type="search" id="tx-suche" placeholder="Titel oder Text suchen" value="' + esc(texteFilter.suche) + '">' +
      '<button class="knopf klein" id="tx-neu"' + (l.length ? '' : ' disabled') + '>Text für ein Kind eingeben</button></div></div><div id="tx-liste"><p class="klein-grau">Wird geladen …</p></div>';
    W.$('#tx-kind', box).addEventListener('change', function (e) { texteFilter.kind = e.target.value; liste(); });
    W.$('#tx-suche', box).addEventListener('input', function (e) { texteFilter.suche = e.target.value; liste(); });
    W.$('#tx-neu', box).addEventListener('click', function () { textEingeben(texteFilter.kind || null); });
    var daten = [];
    DB.alle('texte').then(function (r) { daten = r.filter(function (t) { return alle[t.kind]; }); liste(); }).catch(function () { W.$('#tx-liste', box).innerHTML = '<p>Die Texte konnten nicht geladen werden.</p>'; });
    function liste() {
      var q = norm(texteFilter.suche);
      var f = daten.filter(function (t) { return (!texteFilter.kind || t.kind === texteFilter.kind) && (!q || norm(t.doc.titel).indexOf(q) >= 0 || norm(t.doc.blaetter.join(' ')).indexOf(q) >= 0); })
        .sort(function (a, b) { return (b.doc.geaendert || 0) - (a.doc.geaendert || 0); });
      var el = W.$('#tx-liste', box);
      if (!daten.length) { el.innerHTML = '<p class="lp-leer">Noch keine Texte. Sie kommen, wenn sich die Kinder verbinden. Handgeschriebene Texte können Sie mit «Text für ein Kind eingeben» erfassen.</p>'; return; }
      el.innerHTML = '<p class="klein-grau">' + f.length + ' von ' + daten.length + ' Texten</p><table class="kd-tabelle kd-textliste"><thead><tr><th>Kind</th><th>Titel</th><th>Textform</th><th>Wörter</th><th>Geändert</th><th></th></tr></thead><tbody>' + f.map(function (t) {
        var d = t.doc, w = (d.blaetter.join(' ').match(/[A-Za-zÀ-ÿß0-9]+/g) || []).length;
        return '<tr' + (t.geloescht ? ' class="kd-geloescht"' : '') + '><td>' + esc(alle[t.kind].name) + '</td><td><b>' + esc(d.titel || 'Ohne Titel') + '</b>' + textMarken(t) + '</td><td>' + esc(sortenName(d.textsorte || 'frei')) + '</td><td>' + w + '</td><td>' + zeit(d.geaendert) + '</td>' +
          '<td class="tx-akt"><button class="knopf klein leise" data-lesen="' + esc(t.key) + '">Lesen</button>' + (t.ausstehend ? '<button class="knopf klein leise" data-bearb="' + esc(t.key) + '">Bearbeiten</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
      W.$$('[data-lesen]', el).forEach(function (b) { b.addEventListener('click', function () { var t = daten.filter(function (x) { return x.key === b.getAttribute('data-lesen'); })[0]; textLesen(alle[t.kind], t); }); });
      W.$$('[data-bearb]', el).forEach(function (b) { b.addEventListener('click', function () { var t = daten.filter(function (x) { return x.key === b.getAttribute('data-bearb'); })[0]; textEingeben(t.kind, t); }); });
    }
  }
  function textMarken(t) {
    return (t.geloescht ? ' <small class="hinweis">beim Kind gelöscht</small>' : '') + (t.doc.fertig ? ' <small class="klein-grau">zufrieden</small>' : '') +
      (t.doc.vonLp ? ' <small class="tx-lp">' + (t.ausstehend ? 'von Ihnen, wird beim nächsten Verbinden übergeben' : 'von der Lehrperson eingegeben') + '</small>' : '');
  }
  /* Text für ein Kind eingeben (z. B. ein handgeschriebener Text). Er kommt beim nächsten Verbinden zum Kind und zählt dort für die Kompetenzen. */
  function textEingeben(kindId, vorhanden) {
    var l = sortiert(), d0 = vorhanden ? vorhanden.doc : null;
    var formen = K.textsorten.filter(function (t) { return !t.karte; });
    dialog('<h2>' + (vorhanden ? 'Text bearbeiten' : 'Text für ein Kind eingeben') + '</h2><p class="klein-grau">Zum Beispiel einen handgeschriebenen Text. Schreiben Sie ihn so ab, wie das Kind ihn geschrieben hat, auch mit Fehlern. Er kommt beim nächsten Verbinden zum Kind und wird dort ausgewertet wie ein eigener Text.</p>' +
      '<div class="te-zeile"><label>Kind <select id="te-kind"' + (vorhanden ? ' disabled' : '') + '>' + l.map(function (k) { return '<option value="' + esc(k.id) + '"' + (k.id === kindId ? ' selected' : '') + '>' + esc(k.name) + '</option>'; }).join('') + '</select></label>' +
      '<label>Textform <select id="te-form">' + formen.map(function (t) { return '<option value="' + t.id + '"' + ((d0 ? d0.textsorte : 'frei') === t.id ? ' selected' : '') + '>' + esc(t.id === 'frei' ? 'Freier Text' : t.name) + '</option>'; }).join('') + '</select></label></div>' +
      '<p><input type="text" id="te-titel" class="te-titel" placeholder="Titel" value="' + esc(d0 ? d0.titel : '') + '"></p>' +
      '<textarea id="te-text" class="te-text" rows="14" placeholder="Text">' + esc(d0 ? d0.blaetter.join('\n') : '') + '</textarea><p class="pw-fehler" id="te-f"></p>',
      [{ text: 'Abbrechen', leise: true }].concat(vorhanden ? [{ text: 'Löschen', leise: true, fn: function () { if (!confirmDialog('Diesen Text löschen? Er wurde noch nicht übergeben.')) return false; DB.del('texte', vorhanden.key).then(zeichneAlles); } }] : []).concat([{ text: 'Speichern', fn: function (d) {
        var kid = W.$('#te-kind', d).value, text = W.$('#te-text', d).value.replace(/\r/g, '').trim(), f = W.$('#te-f', d);
        if (!kid) { f.textContent = 'Bitte ein Kind wählen.'; return false; }
        if (!text) { f.textContent = 'Der Text ist leer.'; return false; }
        var form = W.$('#te-form', d).value, jetzt = Date.now();
        var doc = d0 ? JSON.parse(JSON.stringify(d0)) : { id: 'lp' + jetzt.toString(36) + Math.random().toString(36).slice(2, 6), erstellt: jetzt, fassungen: [], modulDaten: {} };
        doc.titel = W.$('#te-titel', d).value.trim(); doc.blaetter = [text]; doc.textsorte = form; doc.module = form !== 'frei' ? [form] : []; doc.geaendert = jetzt;
        doc.vonLp = { name: lies('lpName', '') || 'Lehrperson', zeit: jetzt };
        DB.put('texte', { key: kid + '|' + doc.id, kind: kid, id: doc.id, doc: doc, empfangen: jetzt, geloescht: false, ausstehend: true }).then(function () {
          W.meldung('Gespeichert. Der Text kommt beim nächsten Verbinden zu ' + kinder()[kid].name + '.'); kindSeiteGezeigt = null; zeichneAlles();
        });
      } }]), function (d) { W.$(vorhanden ? '#te-text' : '#te-titel', d).focus(); }, true);
  }
  /* Daten zurückgeben: das nächste Verbinden dieses Kindes (auch von einem neuen Gerät) bekommt alles zurück */
  function rueckgabe(id) {
    var k = kinder()[id]; if (!k) return;
    texteVon(id).then(function (l) {
      var n = l.filter(function (t) { return !t.geloescht; }).length;
      dialog('<h2>Daten zurückgeben</h2><p>' + esc(k.name) + ' bekommt beim nächsten Verbinden alles zurück: ' + n + (n === 1 ? ' Text' : ' Texte') + ', Ziele, Sterne, Sammelkarten und Einstellungen. Private Texte hat nur das Kind; die kann es nicht zurückbekommen.</p>' +
        '<ol><li>Das Kind öffnet den AL-Writer auf seinem Gerät und gibt seinen Namen <b>' + esc(k.name) + '</b> ein, falls es danach gefragt wird.</li><li>Es wählt «Mit Lehrperson verbinden» und gibt den Code <b>' + esc(code()) + '</b> ein.</li></ol>' +
        '<p class="klein-grau">Das gilt für die nächsten 15 Minuten. Das neue Gerät des Kindes wird dabei angenommen.</p>',
        [{ text: 'Abbrechen', leise: true }, { text: 'Bereit machen', fn: function () { schreib('rueckgabe', { kind: id, bis: Date.now() + 15 * 60000 }); W.meldung('Bereit: ' + k.name + ' kann sich jetzt verbinden.'); } }]);
    });
  }
  /* Kind-Seite im Reiter «Kinder»: Überblick, Texte, Kompetenzen, Einstellungen */
  var aktivesKind = null, aktiverTeil = 'ueberblick';
  function kindDetail(id, teil) { aktivesKind = id; aktiverTeil = teil || 'ueberblick'; kindSeiteGezeigt = null; tab('klasse'); window.scrollTo(0, 0); }
  function kindSeite(outer, id) {
    var k = kinder()[id]; if (!k) { aktivesKind = null; return zeichneKlasse(); }
    var TEILE = [['ueberblick', 'Überblick'], ['texte', 'Texte'], ['kompetenzen', 'Kompetenzen'], ['einstellungen', 'Einstellungen']];
    var aktionen = {
      karten: function () {
        var kk = kinder()[id], ids = [], st = {};
        K.liste.forEach(function (x) { var s = stand(kk, x.id); if (s.st > 0 && (s.s === 'erreicht' || s.z)) { ids.push(x.id); st[x.id] = s.st; } });
        if (!ids.length) { W.meldung(kk.name + ' hat noch keine Sammelkarte.'); return; }
        K.druckbogenOeffnen({ ids: ids, name: kk.name, sterne: st, pass: false, entwicklungen: true });
      },
      rueckgabe: function () { rueckgabe(id); },
      export: function () { exportDialog(id); },
      entfernen: function () { if (!confirmDialog('«' + k.name + '» und alle gespeicherten Angaben zu diesem Kind entfernen, auch seine Texte?')) return; aktivesKind = null; entferneKind(id).then(zeichneAlles); zeichneAlles(); },
      neuerText: function () { textEingeben(id); }
    };
    var aktionenHtml = '<div class="kd-aktionen"><h3>Für dieses Kind</h3>' +
      '<div class="kd-aktion"><div><b>Sammelkarten drucken</b><span>Die geschafften Karten mit Name und Sternen, zum Ausschneiden.</span></div><button class="knopf klein" data-akt="karten">Drucken</button></div>' +
      '<div class="kd-aktion"><div><b>Daten zurückgeben</b><span>Wenn beim Kind alles weg ist: Es bekommt beim nächsten Verbinden alles zurück, auch auf einem neuen Gerät.</span></div><button class="knopf klein" data-akt="rueckgabe">Zurückgeben</button></div>' +
      '<div class="kd-aktion"><div><b>Exportieren</b><span>Eine verschlüsselte Datei mit allem, für eine andere Lehrperson oder für das Kind selbst.</span></div><button class="knopf klein" data-akt="export">Exportieren</button></div>' +
      '<div class="kd-aktion gefahr"><div><b>Kind entfernen</b><span>Alle Angaben und Texte dieses Kindes aus dieser Lehrer-App löschen.</span></div><button class="knopf klein gefahr" data-akt="entfernen">Entfernen</button></div></div>';
    outer.innerHTML = '<div class="kd-seite"><div class="kd-zurueck"><button class="knopf klein leise" id="kd-alle">‹ Alle Kinder</button>' +
      '<select id="kd-wechsel" aria-label="Anderes Kind">' + sortiert().map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>' +
      '<div id="kd"></div></div>';
    W.$('#kd-alle', outer).addEventListener('click', function () { aktivesKind = null; zeichneKlasse(true); });
    W.$('#kd-wechsel', outer).addEventListener('change', function (e) { kindDetail(e.target.value, aktiverTeil); });
    var box = W.$('#kd', outer), offenB = kindSeite.offen || (kindSeite.offen = {});
    function zeichne() {
      k = kinder()[id];
      var z = zaehle(k), lz = lpZiele(k);
      var h = '<h2>' + esc(k.name) + '</h2><p class="kd-meta">Zuletzt verbunden: ' + zeit(k.zuletzt) + ' · ' + (k.anzahlTexte || 0) + (k.anzahlTexte === 1 ? ' Text' : ' Texte') + ' ausgewertet · ' +
        z.erreicht + ' geschafft, ' + z.unterwegs + ' unterwegs, ' + z.offen + ' noch offen' + (k.privat ? ' · ' + k.privat + (k.privat === 1 ? ' privater Text' : ' private Texte') : '') + '</p>' +
        '<nav class="kd-teile" role="tablist">' + TEILE.map(function (t) { return '<button role="tab" data-teil="' + t[0] + '" aria-selected="' + (t[0] === aktiverTeil) + '">' + t[1] + '</button>'; }).join('') + '</nav>';
      var kopf = h; h = '';
      h += '<div class="kd-ziele"><h3>Ziele</h3><div class="kind-ziele">' + zielChips(k) + '</div>' +
        '<div class="kd-setzen"><span>Ziele der Lehrperson. Leer lassen: Das Programm wählt automatisch ein Ziel.</span>' +
        '<select id="z1">' + optionenKompetenzen(lz[0], '– automatisch –') + '</select><select id="z2">' + optionenKompetenzen(lz[1], '– kein zweites –') + '</select>' +
        '<button class="knopf klein" id="z-setzen">Übernehmen</button></div>' +
        '<p class="klein-grau">Die Ziele kommen beim nächsten Verbinden zum Kind und stehen dort als Kärtchen unten links. Ohne Internet kann das Kind diesen Ziel-Code eingeben: <b class="code-klein">' + esc(zielCode(lz) || '–') + '</b></p></div>';
      var teilTexte = '<div class="kd-texte" id="kd-texte"><h3>Texte</h3><p class="klein-grau">Wird geladen …</p></div>';
      var teilEinst = hilfenKind(k) + aktionenHtml;
      if (k.neu && k.neu.length) h += '<p class="kind-neu">Beim letzten Verbinden neu geschafft: ' + k.neu.map(function (x) { return '<b>' + x + '</b> ' + esc(K.nachId[x] ? K.nachId[x].lp : ''); }).join(', ') + '</p>';
      if ((k.verlauf || []).length > 1) {
        h += '<div class="kd-entwicklung"><h3>Entwicklung</h3><div class="kd-kurve">' + k.verlauf.slice(-24).map(function (v) {
          return '<i style="height:' + Math.max(4, 100 * v.erreicht / K.liste.length) + '%" title="' + zeit(v.zeit) + ': ' + v.erreicht + ' geschafft' + (v.neu && v.neu.length ? ', neu: ' + v.neu.join(', ') : '') + '"></i>';
        }).join('') + '</div><p class="klein-grau">Geschaffte Kompetenzen bei den letzten Verbindungen (Balken antippen oder darüberfahren für Details).</p></div>';
      }
      h += masseHtml(k);
      var teilUeber = h; h = '';
      h += '<div class="kd-ordnung"><h3>Kompetenzen</h3>' + ordnungsSchalter() + '</div>';
      var letzterTeil = null;
      gruppen().forEach(function (b) {
        var l = b.ids.map(function (id) { return K.nachId[id]; });
        var zb = { erreicht: 0, unterwegs: 0, offen: 0 }; l.forEach(function (x) { zb[stand(k, x.id).s]++; });
        if (ordnung === 'raster') {
          var g = K.raster.gruppen.filter(function (y) { return y.id === b.id; })[0];
          if (g.teil !== letzterTeil) { var tt = K.raster.teile.filter(function (x) { return x.id === g.teil; })[0]; h += '<h4 class="raster-titel" style="--bf:' + tt.farbe + '">' + tt.id + ' ' + esc(tt.name) + ' <small>' + esc(tt.text) + '</small></h4>'; letzterTeil = g.teil; }
        }
        var offen = offenB[b.id] !== undefined ? offenB[b.id] : ordnung !== 'raster';
        h += '<details class="kd-bereich"' + (offen ? ' open' : '') + ' data-b="' + b.id + '" style="--bf:' + b.farbe + '"><summary><b>' + esc(b.titel) + '</b>' + (b.unter ? ' <small class="klein-grau">' + esc(b.unter) + '</small>' : '') + ' <span>' + zb.erreicht + ' geschafft · ' + zb.unterwegs + ' unterwegs · ' + zb.offen + ' offen</span></summary>' +
          '<table class="kd-tabelle"><thead><tr><th>Nr.</th><th>Kompetenz</th><th>Stand</th><th>Texte</th><th>Verlauf</th><th></th></tr></thead><tbody>';
        l.forEach(function (x) {
          var s = stand(k, x.id), istZ = (k.lernziele || []).some(function (y) { return y.id === x.id; }), lpS = (k.lpStatus || {})[x.id];
          h += '<tr class="st-' + s.s + (istZ ? ' ist-ziel' : '') + '"><td class="ue-nr">' + x.id + '</td><td><b>' + esc(x.lp) + '</b><br><span class="klein-grau">Kärtchen: ' + esc(x.ich) + '</span></td>' +
            '<td><span class="st-punkt st-' + s.s + '"></span>' + STATUS_NAME[s.s] + ' ' + sterne(s) + (s.w ? '<br><small class="hinweis">Hinweis: im letzten Text nicht geklappt</small>' : '') + (s.z && s.s !== 'erreicht' ? '<br><small class="hinweis">zurückgesetzt</small>' : '') + (lpS && lpS !== 'auto' ? ' <small>(von Ihnen gesetzt)</small>' : '') + (s.aus ? '<br><small class="neu">als Nächstes: ' + ({ erreicht: 'geschafft', offen: 'zurücksetzen', auto: 'automatisch' }[s.aus]) + '</small>' : '') + '</td>' +
            '<td>' + (s.t ? s.g + ' von ' + s.t : '–') + '</td><td>' + punkte(s.v) + '</td>' +
            '<td class="kd-akt"><select data-st="' + x.id + '" title="Stand von Hand setzen"><option value="">Stand …</option><option value="erreicht">als geschafft setzen</option><option value="offen">zurücksetzen</option><option value="auto">automatisch</option></select>' +
            (istZ ? '' : '<button class="knopf klein leise" data-ziel="' + x.id + '">Ziel</button>') + '</td></tr>';
        });
        h += '</tbody></table></details>';
      });
      if (ordnung === 'raster') { var t3 = K.raster.teile.filter(function (x) { return x.id === 'B3'; })[0]; h += '<h4 class="raster-titel" style="--bf:' + t3.farbe + '">B3 ' + esc(t3.name) + ' <small>' + esc(t3.text) + '</small></h4>'; }
      box.innerHTML = kopf + '<div class="kd-teil">' + ({ ueberblick: teilUeber, texte: teilTexte, kompetenzen: h, einstellungen: teilEinst })[aktiverTeil] + '</div>';
      W.$$('[data-teil]', box).forEach(function (b) { b.addEventListener('click', function () { aktiverTeil = b.getAttribute('data-teil'); zeichne(); }); });
      W.$$('[data-akt]', box).forEach(function (b) { b.addEventListener('click', function () { aktionen[b.getAttribute('data-akt')](); }); });
      if (aktiverTeil === 'kompetenzen') bindeOrdnung(box, zeichne);
      if (aktiverTeil === 'texte') zeichneTexte(id, W.$('#kd-texte', box));
      var zs = W.$('#z-setzen', box); if (zs) zs.addEventListener('click', function () {
        var ids = [W.$('#z1', box).value, W.$('#z2', box).value].filter(function (v, i, a) { return v && a.indexOf(v) === i; });
        setzeZiele(id, ids); zeichne(); zeichneAlles();
        W.meldung('Wird beim nächsten Verbinden übertragen');
      });
      W.$$('[data-kh]', box).forEach(function (s) {
        s.addEventListener('change', function () {
          var a = kinder(), kk = a[id]; kk.hilfen = kk.hilfen || {};
          if (s.value === 'klasse') delete kk.hilfen[s.getAttribute('data-kh')]; else kk.hilfen[s.getAttribute('data-kh')] = s.value === 'frei';
          kinderSpeichern(a); zeichne(); W.meldung('Wird beim nächsten Verbinden übertragen');
        });
      });
      W.$$('[data-ziel]', box).forEach(function (b) {
        b.addEventListener('click', function () {
          var ids = [b.getAttribute('data-ziel')].concat(lpZiele(kinder()[id]).filter(function (x) { return x !== b.getAttribute('data-ziel'); })).slice(0, 2);
          setzeZiele(id, ids); zeichne(); zeichneAlles();
          W.meldung('Ziel ' + b.getAttribute('data-ziel') + ' wird beim nächsten Verbinden übertragen');
        });
      });
      W.$$('[data-st]', box).forEach(function (s) {
        s.addEventListener('change', function () {
          if (!s.value) return;
          var a = kinder(), kk = a[id]; kk.ausstehend = kk.ausstehend || {}; kk.ausstehend.status = kk.ausstehend.status || {};
          kk.ausstehend.status[s.getAttribute('data-st')] = s.value; kinderSpeichern(a); zeichne();
        });
      });
      W.$$('details.kd-bereich', box).forEach(function (d) { d.addEventListener('toggle', function () { offenB[d.getAttribute('data-b')] = d.open; }); });
    }
    zeichne();
  }
  function confirmDialog(t) { return window.confirm(t); }
  function setzeZiele(id, ids) {
    var a = kinder(), k = a[id]; if (!k) return;
    k.ausstehend = k.ausstehend || {};
    k.ausstehend.lernziele = ids.slice(0, 2);
    kinderSpeichern(a);
  }

  /* Ein Ziel fuer mehrere Kinder */
  function mehrereKinder(vorwahl) {
    var l = sortiert();
    if (!l.length) { W.meldung('Noch keine Kinder verbunden.'); return; }
    var dl = dialog('<h2>Ziel für mehrere Kinder</h2><p>Wählen Sie eine Kompetenz und die Kinder. Das Ziel kommt beim nächsten Verbinden zum Kind. Ein bestehendes Ziel der Lehrperson bleibt als zweites erhalten.</p>' +
      '<p><select id="mk-k" class="auswahl">' + optionenKompetenzen(vorwahl, '– Kompetenz wählen –') + '</select></p><div id="mk-liste" class="mk-liste"></div>' +
      '<p><button class="link-knopf dunkel" id="mk-alle">alle wählen</button> · <button class="link-knopf dunkel" id="mk-keine">keine</button> · <button class="link-knopf dunkel" id="mk-nicht">alle, die es noch nicht geschafft haben</button></p>',
      [{ text: 'Abbrechen', leise: true }, { text: 'Übernehmen', fn: function (d) {
        var kid = W.$('#mk-k', d).value; if (!kid) { W.meldung('Bitte eine Kompetenz wählen.'); return false; }
        var n = 0;
        W.$$('#mk-liste input:checked', d).forEach(function (c) {
          var id = c.value, k = kinder()[id];
          setzeZiele(id, [kid].concat(lpZiele(k).filter(function (x) { return x !== kid; })).slice(0, 1 + 1));
          n++;
        });
        zeichneAlles(); W.meldung(n + (n === 1 ? ' Kind bekommt' : ' Kinder bekommen') + ' das Ziel ' + kid);
      } }], null, true);
    function liste() {
      var kid = W.$('#mk-k', dl.el).value;
      W.$('#mk-liste', dl.el).innerHTML = l.map(function (k) {
        var s = kid ? stand(k, kid) : null;
        return '<label class="mk-zeile"><input type="checkbox" value="' + esc(k.id) + '"><b>' + esc(k.name) + '</b>' + (s ? '<span class="st-punkt st-' + s.s + '"></span><span class="klein-grau">' + STATUS_NAME[s.s] + (s.t ? ', ' + s.g + ' von ' + s.t : '') + '</span>' : '') + '</label>';
      }).join('');
    }
    liste();
    W.$('#mk-k', dl.el).addEventListener('change', liste);
    W.$('#mk-alle', dl.el).addEventListener('click', function () { W.$$('#mk-liste input', dl.el).forEach(function (c) { c.checked = true; }); });
    W.$('#mk-keine', dl.el).addEventListener('click', function () { W.$$('#mk-liste input', dl.el).forEach(function (c) { c.checked = false; }); });
    W.$('#mk-nicht', dl.el).addEventListener('click', function () {
      var kid = W.$('#mk-k', dl.el).value; if (!kid) { W.meldung('Zuerst eine Kompetenz wählen.'); return; }
      W.$$('#mk-liste input', dl.el).forEach(function (c) { c.checked = stand(kinder()[c.value], kid).s !== 'erreicht'; });
    });
  }

  // ---------- Matrix ----------
  var matrixBereich = 'A';
  function zeichneMatrix() {
    var box = W.$('#tab-matrix'), l = sortiert();
    var G = gruppen(); if (!G.some(function (g) { return g.id === matrixBereich; })) matrixBereich = G[0].id;
    var aktG = G.filter(function (g) { return g.id === matrixBereich; })[0];
    var h = '<div class="lp-leiste">' + ordnungsSchalter() + '<div class="bereich-wahl' + (ordnung === 'raster' ? ' raster' : '') + '">' + G.map(function (b) { return '<button data-b="' + b.id + '" style="--bf:' + b.farbe + '" aria-pressed="' + (b.id === matrixBereich) + '" title="' + esc(b.unter || '') + '">' + esc(ordnung === 'raster' ? b.id + ' ' + b.name : b.id + ' ' + b.name) + '</button>'; }).join('') + '</div>' +
      '<div class="legende"><span><span class="mx-stern">' + STERN + '<b>3</b></span>geschafft, Sterne</span><span><span class="mx-stern grau">' + STERN + '<b>2</b></span>zurückgesetzt</span><span><span class="st-punkt st-unterwegs"></span>unterwegs</span><span><span class="st-punkt st-offen"></span>noch offen</span><span><span class="st-punkt ring"></span>Ziel</span></div></div>';
    if (!l.length) { box.innerHTML = h + '<p class="lp-leer">Noch keine Kinder verbunden.</p>'; bindeMatrix(box); return; }
    var komp = aktG.ids.map(function (id) { return K.nachId[id]; });
    if (ordnung === 'raster') h += '<p class="klein-grau raster-hinweis">' + rasterKopf(aktG) + ' ' + esc(aktG.unter || '') + '</p>';
    h += '<div class="matrix-rahmen" style="--bf:' + aktG.farbe + '"><table class="matrix"><thead><tr><th class="mx-name">Kind</th>' + komp.map(function (k) {
      return '<th class="mx-k" title="' + esc(k.id + ' ' + k.lp) + '"><button data-mk="' + k.id + '"><span>' + k.id + '</span><small>' + esc(k.kind) + '</small></button></th>';
    }).join('') + '</tr></thead><tbody>';
    l.forEach(function (kind) {
      var ziele = (kind.lernziele || []).map(function (z) { return z.id; });
      h += '<tr><th class="mx-name"><button data-kind="' + esc(kind.id) + '">' + esc(kind.name) + '</button></th>' + komp.map(function (k) {
        var s = stand(kind, k.id), z = ziele.indexOf(k.id) >= 0;
        var inhalt = s.s === 'erreicht' || s.z ? '<span class="mx-stern' + (s.z && s.s !== 'erreicht' ? ' grau' : '') + (s.w ? ' warnung' : '') + '">' + STERN + '<b>' + s.st + '</b></span>' : '<span class="st-punkt st-' + s.s + '"></span>';
        return '<td class="mx-z' + (z ? ' ziel' : '') + '" title="' + esc(kind.name + ' – ' + k.lp + ': ' + STATUS_NAME[s.s] + (s.st && (s.s === 'erreicht' || s.z) ? ', ' + s.st + ' von 5 Sternen' : '') + (s.t ? ', in ' + s.g + ' von ' + s.t + ' Texten geklappt' : '') + (s.w ? ', Hinweis: im letzten Text nicht geklappt' : '') + (s.z && s.s !== 'erreicht' ? ', zurückgesetzt' : '') + (z ? ' (Ziel)' : '')) + '">' + inhalt + '</td>';
      }).join('') + '</tr>';
    });
    h += '</tbody><tfoot><tr><th class="mx-name">geschafft</th>' + komp.map(function (k) {
      var n = l.filter(function (kind) { return stand(kind, k.id).s === 'erreicht'; }).length;
      return '<td class="mx-summe">' + n + '/' + l.length + '</td>';
    }).join('') + '</tr></tfoot></table></div><p class="klein-grau">Tippen Sie auf eine Kompetenz, um sie mehreren Kindern als Ziel zu geben, oder auf einen Namen für die Details.</p>';
    box.innerHTML = h;
    bindeMatrix(box);
  }
  function bindeMatrix(box) {
    W.$$('[data-b]', box).forEach(function (b) { b.addEventListener('click', function () { matrixBereich = b.getAttribute('data-b'); zeichneMatrix(); }); });
    bindeOrdnung(box, zeichneMatrix);
    W.$$('[data-kind]', box).forEach(function (b) { b.addEventListener('click', function () { kindDetail(b.getAttribute('data-kind')); }); });
    W.$$('[data-mk]', box).forEach(function (b) { b.addEventListener('click', function () { mehrereKinder(b.getAttribute('data-mk')); }); });
  }

  // ---------- Kompetenzen (Uebersichtsseite) ----------
  function zeichneKompetenzen() {
    var box = W.$('#tab-kompetenzen');
    if (box.getAttribute('data-fertig')) return;
    box.innerHTML = '<div class="lp-leiste"><div><h2 class="lp-h2">Kompetenzen und Ziele</h2><p class="klein-grau">' + K.liste.length + ' Kompetenzen in 4 Bereichen. Der AL-Writer prüft sie nach jedem Text still im Hintergrund.</p></div>' +
      '<button class="knopf klein" id="ue-karten">Sammelkarten drucken</button><button class="knopf klein" id="ue-druck">Drucken</button></div><div class="papier-seite">' + K.uebersichtHtml() + K.rasterHtml() + '</div>';
    box.setAttribute('data-fertig', '1');
    W.$('#ue-karten', box).addEventListener('click', kartenDialog);
    W.$('#ue-druck', box).addEventListener('click', function () { document.body.classList.add('druck-kompetenzen'); window.print(); setTimeout(function () { document.body.classList.remove('druck-kompetenzen'); }, 500); });
    W.$$('.ue-nav a', box).forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var z = W.$(a.getAttribute('href'), box); if (z) z.scrollIntoView({ behavior: 'smooth' }); }); });
  }

  // ---------- Daten ----------
  function zeichneDaten() {
    var box = W.$('#tab-daten'), n = Object.keys(kinder()).length;
    box.innerHTML = '<h2 class="lp-seitentitel">Einstellungen</h2><div class="daten-raster">' +
      '<section><h3>Hilfen und Schreibkarten</h3><p>Welche Hilfen die Klasse nutzen darf, und die Schreibkarten freischalten. Einzelne Kinder: beim Kind unter «Einstellungen».</p><p><button class="knopf klein" id="hilfen-knopf2">Hilfen freigeben</button></p></section>' +
      '<section><h3>Name der Lehrperson</h3><p class="klein-grau">Freiwillig. Wird den Kindern beim Verbinden angezeigt.</p><p><input type="text" id="lp-name" value="' + esc(lies('lpName', '')) + '" placeholder="z. B. Herr Breitenstein"></p></section>' +
      '<section><h3>Code</h3><p>Der Code bleibt gleich, bis Sie einen neuen erstellen. Die Kinder müssen sich dann den neuen Code merken.</p><p><button class="knopf klein" id="neuer-code">Neuen Code erstellen</button></p></section>' +
      '<section><h3>Verschlüsselung</h3><p>Name und Stand der Kinder kommen Ende-zu-Ende verschlüsselt an (AES-256-GCM, Schlüsseltausch mit ECDH P-256). Lesen kann sie nur diese Lehrer-App mit ihrem Schlüssel. Er bleibt auf diesem Gerät und kommt verschlüsselt in die Sicherungsdatei.</p>' +
      '<p class="klein-grau">Fingerabdruck dieser Lehrer-App: <b class="code-klein" id="lp-fp">' + esc(lpFp || '…') + '</b>. Die Kinder sehen ihn nach dem Verbinden und können ihn vergleichen.</p></section>' +
      '<section><h3>Sichern und auf ein anderes Gerät bringen</h3><p>Die Klassendaten und alle Texte der Kinder sind nur in diesem Browser gespeichert. Sichern Sie sie regelmässig, am besten jede Woche. Die Datei wird mit einem Passwort verschlüsselt und enthält auch den Schlüssel der Lehrer-App.' + (lies('letzteSicherung', 0) ? ' Letzte Sicherung: ' + zeit(lies('letzteSicherung', 0)) + '.' : '') + '</p>' +
      '<p><button class="knopf klein" id="export">Klassendaten sichern (' + n + ' Kinder)</button> <button class="knopf klein leise" id="import">Klassendaten laden</button></p><input type="file" id="import-datei" accept=".json" hidden></section>' +
      '<section><h3>Kinder-Datei einlesen</h3><p>Falls ein Kind keine Verbindung hat: Seine Datei «AL-Writer Name.alw» hier einlesen. Gelesen wird nur der Kompetenzstand, nicht die Texte.</p>' +
      '<p><button class="knopf klein leise" id="kind-datei">Kinder-Dateien einlesen</button></p><input type="file" id="kind-datei-in" accept=".alw,.json" multiple hidden></section>' +
      '<section><h3>Kinder exportieren, weitergeben, importieren</h3><p>Pro Kind eine Datei mit allem: Texte mit Fassungen und Zeitleiste, Kompetenzen, Sterne, Ziele, Einstellungen. Immer mit Passwort verschlüsselt. ' +
      'Für eine andere Lehrperson (sie importiert die Datei hier) oder für das Kind selbst (es öffnet die Datei im AL-Writer mit «Text laden» und gibt das Passwort ein).</p>' +
      '<p><button class="knopf klein" id="kinder-export"' + (n ? '' : ' disabled') + '>Kinder exportieren</button> <button class="knopf klein leise" id="kinder-import">Kinder importieren</button></p><input type="file" id="kinder-import-in" accept=".alw,.json" multiple hidden></section>' +
      '<section><h3>Neues Schuljahr</h3><p>Alle Kinder und Verbindungen auf diesem Gerät löschen. Sichern Sie die Daten vorher.</p><p><button class="knopf klein gefahr" id="alles-weg">Alle Daten löschen</button></p></section>' +
      '</div>';
    W.$('#lp-name', box).addEventListener('change', function (e) { schreib('lpName', e.target.value.trim()); W.meldung('Gespeichert'); });
    W.$('#neuer-code', box).addEventListener('click', function () {
      if (!confirmDialog('Neuen Code erstellen? Die Kinder müssen dann den neuen Code eingeben.')) return;
      schreib('code', neuerCode()); starteVerbindung();
    });
    W.$('#export', box).addEventListener('click', klasseSichern);
    W.$('#import', box).addEventListener('click', function () { W.$('#import-datei', box).click(); });
    W.$('#import-datei', box).addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) {
        var j = JSON.parse(t);
        if (j.format === 'al-writer-klasse-verschluesselt') passwortDialog(false, function (pw) { return W.sicher.ohnePasswort(j, pw).then(uebernehmen); });
        else if (j.format === 'al-writer-klasse') uebernehmen(j);
        else throw new Error();
      }).catch(function () { W.meldung('Diese Datei konnte ich nicht lesen.'); });
      function uebernehmen(j) {
        var a = kinder(), n = 0;
        Object.keys(j.kinder || {}).forEach(function (id) { var x = j.kinder[id]; if (!a[id] || (a[id].zuletzt || 0) < (x.zuletzt || 0)) { a[id] = x; n++; } });
        if (Array.isArray(j.texte)) DB.alle('texte').then(function (vorh) {
          var alt = {}; vorh.forEach(function (t) { alt[t.key] = t; });
          var neu = j.texte.filter(function (t) { return t && t.key && (!alt[t.key] || (alt[t.key].doc.geaendert || 0) < ((t.doc || {}).geaendert || 0)); });
          return DB.put('texte', neu);
        }).catch(function () { W.meldung('Texte aus der Sicherung konnten nicht gespeichert werden.'); });
        if (Array.isArray(j.sicherungen)) DB.put('sicherung', j.sicherungen.filter(function (x) { return x && x.kind; })).catch(function () {});
        kinderSpeichern(a); if (j.hilfen) schreib('hilfen', j.hilfen); if (Array.isArray(j.meldungen)) schreib('meldungen', j.meldungen); if (j.skSchluessel) { schreib('skSchluessel', j.skSchluessel); schreib('skGesperrt', !!j.skGesperrt); } if (j.lpName && !lies('lpName', '')) schreib('lpName', j.lpName);
        var neuerSchluessel = j.schluessel && JSON.stringify(j.schluessel) !== JSON.stringify(lies('schluessel', null));
        if (neuerSchluessel && confirmDialog('Die Sicherung enthält den Schlüssel einer Lehrer-App. Übernehmen? Dann erkennen die Kinder diese Lehrer-App wieder.')) {
          schreib('schluessel', j.schluessel); lpPaar = null;
          if (j.code && confirmDialog('Auch den Code ' + j.code + ' aus der Sicherung übernehmen?')) schreib('code', j.code);
          starteVerbindung();
        }
        W.meldung(n + ' Kinder übernommen'); zeichneAlles();
      }
      e.target.value = '';
    });
    W.$('#hilfen-knopf2', box).addEventListener('click', hilfenDialog);
    W.$('#kinder-export', box).addEventListener('click', function () { exportDialog(); });
    W.$('#kinder-import', box).addEventListener('click', function () { W.$('#kinder-import-in', box).click(); });
    W.$('#kinder-import-in', box).addEventListener('change', function (e) { var fs = Array.prototype.slice.call(e.target.files || []); e.target.value = ''; if (fs.length) importieren(fs); });
    W.$('#kind-datei', box).addEventListener('click', function () { W.$('#kind-datei-in', box).click(); });
    W.$('#kind-datei-in', box).addEventListener('change', function (e) {
      var fs = Array.prototype.slice.call(e.target.files || []);
      Promise.all(fs.map(function (f) {
        return f.text().then(function (t) { var j = JSON.parse(t); if (j.format !== 'al-writer-kind' || !j.zusammenfassung) return null; return aufnehmen(j.zusammenfassung, 'datei'); }).catch(function () { return null; });
      })).then(function (r) { var n = r.filter(Boolean).length; W.meldung(n + (n === 1 ? ' Kind eingelesen' : ' Kinder eingelesen')); zeichneAlles(); });
      e.target.value = '';
    });
    W.$('#alles-weg', box).addEventListener('click', function () {
      if (!confirmDialog('Wirklich alle Kinder und Verbindungen auf diesem Gerät löschen?')) return;
      kinderSpeichern({}); schreib('log', []); DB.leeren().catch(function () {}); zeichneAlles(); W.meldung('Alle Daten gelöscht');
    });
  }
  /* ---------- Kinder exportieren und importieren (pro Kind eine verschlüsselte Datei) ---------- */
  function kindPaket(id) {
    var k = kinder()[id];
    return Promise.all([texteVon(id), DB.get('sicherung', id)]).then(function (r) {
      return { format: 'al-writer-kind-paket', version: 1, gespeichert: new Date().toISOString(), lehrperson: lies('lpName', ''), kind: k, texte: r[0], sicherung: r[1] || null,
        meldungen: meldungen().filter(function (m) { return m.von === k.name; }) };
    });
  }
  function dateiName(k) { return 'AL-Writer ' + String(k.name || 'Kind').replace(/[^A-Za-zÀ-ÿ0-9 -]+/g, '').trim() + ' (Lehrperson ' + new Date().toISOString().slice(0, 10) + ').alw'; }
  function exportDialog(nurId) {
    var l = sortiert();
    var dl = dialog('<h2>Kinder exportieren</h2><p>Pro Kind entsteht eine eigene Datei. Sie ist mit dem Passwort verschlüsselt, das Sie hier wählen. Geben Sie das Passwort getrennt von der Datei weiter, zum Beispiel mündlich.</p>' +
      '<div class="ex-auswahl"><label class="ex-alle"><input type="checkbox" id="ex-alle"> Alle</label>' + l.map(function (k) {
        return '<label><input type="checkbox" data-ex="' + esc(k.id) + '"' + (!nurId || nurId === k.id ? ' checked' : '') + '> ' + esc(k.name) + '</label>';
      }).join('') + '</div>' +
      '<p><input type="password" id="ex-pw1" placeholder="Passwort (mindestens 6 Zeichen)" autocomplete="new-password"></p><p><input type="password" id="ex-pw2" placeholder="Passwort wiederholen" autocomplete="new-password"></p>' +
      '<label class="ex-opt"><input type="checkbox" id="ex-kind"> Die Datei ist für das Kind selbst: sein nächstes Gerät beim Verbinden annehmen (14 Tage)</label>' +
      '<label class="ex-opt"><input type="checkbox" id="ex-weg"> Nach dem Export aus dieser Klasse entfernen (Weitergabe an eine andere Lehrperson)</label>' +
      '<p class="klein-grau" id="ex-info" aria-live="polite"></p>',
      [{ text: 'Abbrechen', leise: true }, { text: 'Exportieren', fn: function (d) { los(d); return false; } }], function (d) {
        var alle = W.$('#ex-alle', d), boxen = W.$$('[data-ex]', d);
        alle.checked = boxen.every(function (b) { return b.checked; });
        alle.addEventListener('change', function () { boxen.forEach(function (b) { b.checked = alle.checked; }); });
      }, true);
    var laeuft = false;
    function los(d) {
      if (laeuft) return;
      var ids = W.$$('[data-ex]', d).filter(function (b) { return b.checked; }).map(function (b) { return b.getAttribute('data-ex'); });
      var p1 = W.$('#ex-pw1', d).value, p2 = W.$('#ex-pw2', d).value, info = W.$('#ex-info', d);
      if (!ids.length) { info.textContent = 'Bitte mindestens ein Kind wählen.'; return; }
      if (p1.length < 6) { info.textContent = 'Das Passwort braucht mindestens 6 Zeichen.'; return; }
      if (p1 !== p2) { info.textContent = 'Die beiden Passwörter sind nicht gleich.'; return; }
      var fuerKind = W.$('#ex-kind', d).checked, weg = W.$('#ex-weg', d).checked;
      if (weg && !confirmDialog(ids.length + (ids.length === 1 ? ' Kind' : ' Kinder') + ' nach dem Export aus dieser Klasse entfernen, mit allen Texten? Prüfen Sie zuerst, ob die Dateien gespeichert sind.')) return;
      laeuft = true;
      var kette = Promise.resolve(), n = 0;
      ids.forEach(function (id, i) {
        kette = kette.then(function () {
          info.textContent = 'Datei ' + (i + 1) + ' von ' + ids.length + ' …';
          return kindPaket(id).then(function (p) { return W.sicher.mitPasswort(p, p1, 'al-writer-kind-verschluesselt'); }).then(function (box) {
            speichereDatei(dateiName(kinder()[id]), JSON.stringify(box)); n++;
            if (fuerKind) { var a = kinder(); a[id].geraetFrei = Date.now() + 14 * 86400000; kinderSpeichern(a); }
            return new Promise(function (ok) { setTimeout(ok, 400); });   // Browser lässt mehrere Downloads nacheinander zu
          });
        });
      });
      kette.then(function () {
        if (weg) return Promise.all(ids.map(function (id) { return entferneKind(id); }));
      }).then(function () {
        dl.zu(); W.meldung(n + (n === 1 ? ' Datei' : ' Dateien') + ' exportiert' + (weg ? ', aus der Klasse entfernt' : '')); zeichneAlles();
      }).catch(function () { laeuft = false; info.textContent = 'Der Export hat nicht geklappt.'; });
    }
  }
  function entferneKind(id) {
    var a = kinder(); delete a[id]; kinderSpeichern(a);
    return texteVon(id).then(function (l) { return DB.del('texte', l.map(function (t) { return t.key; })); }).then(function () { return DB.del('sicherung', id); }).catch(function () {});
  }
  /* Mehrere Dateien auf einmal. Gleiches Passwort wird für alle versucht, sonst wird nochmals gefragt. */
  function importieren(dateien) {
    var pakete = [], fehler = [];
    Promise.all(dateien.map(function (f) { return f.text().then(function (t) { try { return { name: f.name, j: JSON.parse(t) }; } catch (e) { return { name: f.name, j: null }; } }); })).then(function (l) {
      var boxen = l.filter(function (x) { return x.j && x.j.format === 'al-writer-kind-verschluesselt'; });
      l.forEach(function (x) { if (!x.j || x.j.format !== 'al-writer-kind-verschluesselt') fehler.push(x.name); });
      if (!boxen.length) { W.meldung('Keine exportierten Kinder-Dateien gefunden. Für Kinder-Dateien «AL-Writer Name.alw» bitte «Kinder-Dateien einlesen» verwenden.', 7000); return; }
      var offen = boxen.slice(), pw = null, letztesGutes = null;
      function weiter() {
        if (!offen.length) return uebernehmen();
        if (pw === null) return frage();
        var x = offen[0];
        W.sicher.ohnePasswort(x.j, pw).then(function (p) { letztesGutes = pw; pakete.push(p); offen.shift(); weiter(); }, function () { pw = null; frage(x.name); });
      }
      function frage(name) {
        dialog('<h2>Passwort</h2><p>' + (name ? 'Das Passwort passt nicht zu «' + esc(name) + '». Bitte das Passwort für diese Datei eingeben.' : boxen.length + (boxen.length === 1 ? ' Datei' : ' Dateien') + ' importieren. Passwort eingeben:') + '</p><p><input type="password" id="im-pw" autocomplete="off"></p>',
          [{ text: name ? 'Diese Datei überspringen' : 'Abbrechen', leise: true, fn: function () { if (name) { fehler.push(name); offen.shift(); pw = letztesGutes; setTimeout(weiter, 10); } } },
           { text: 'Weiter', fn: function (d) { pw = W.$('#im-pw', d).value; setTimeout(weiter, 10); } }],
          function (d) { var f = W.$('#im-pw', d); f.focus(); f.addEventListener('keydown', function (e) { if (e.key === 'Enter') W.$('.dialog-knoepfe .knopf:last-child', d).click(); }); });
      }
      weiter();
    });
    function uebernehmen() {
      var n = 0, kette = Promise.resolve();
      pakete.forEach(function (p) {
        if (!p || p.format !== 'al-writer-kind-paket' || !p.kind || !p.kind.id) return;
        kette = kette.then(function () {
          var a = kinder(), alt = a[p.kind.id];
          if (alt && !confirmDialog('«' + p.kind.name + '» ist schon in der Klasse. Mit der Datei zusammenführen? (Neuere Texte und der neuere Stand gewinnen.)')) return;
          if (!alt || (alt.zuletzt || 0) <= (p.kind.zuletzt || 0)) { var k = p.kind; delete k.geraetFrei; a[k.id] = k; }
          kinderSpeichern(a); n++;
          return DB.alle('texte').then(function (vorh) {
            var da = {}; vorh.forEach(function (t) { da[t.key] = t; });
            var neu = (p.texte || []).filter(function (t) { return t && t.key && (!da[t.key] || (da[t.key].doc.geaendert || 0) < ((t.doc || {}).geaendert || 0)); });
            return DB.put('texte', neu);
          }).then(function () {
            if (p.sicherung) return DB.get('sicherung', p.kind.id).then(function (s) { if (!s || (s.zeit || 0) < (p.sicherung.zeit || 0)) return DB.put('sicherung', p.sicherung); });
          }).then(function () {
            if (Array.isArray(p.meldungen) && p.meldungen.length) { var m = meldungen(), ids = {}; m.forEach(function (x) { ids[x.id] = 1; }); schreib('meldungen', m.concat(p.meldungen.filter(function (x) { return !ids[x.id]; }))); }
          });
        });
      });
      kette.then(function () {
        protokolliere({ zeit: Date.now(), id: '-', name: n + (n === 1 ? ' Kind' : ' Kinder'), importiert: true });
        W.meldung(n + (n === 1 ? ' Kind importiert' : ' Kinder importiert') + (fehler.length ? ' · nicht gelesen: ' + fehler.join(', ') : ''), 6000); zeichneAlles();
      }).catch(function () { W.meldung('Der Import hat nicht ganz geklappt.'); });
    }
  }
  /* ---------- Sicherung der ganzen Klasse: eine Datei, verschlüsselt, wird jedes Mal überschrieben ----------
     Das Passwort gilt nur, solange die Lehrer-App offen ist (nie gespeichert). Danach sichert die App nach jeder
     Änderung von selbst in dieselbe Datei (Chrome, Edge). Ohne Dateizugriff: Download. */
  var sitzungsPw = null, ungesichert = false, sicherTimer = null, griff = null, sichertGerade = false, gefragt = false;
  var DATEINAME = 'AL-Writer Klasse Sicherung.json';
  window.__lpGeaendert = function () {
    if (!ungesichert) { ungesichert = true; sicherStatus(); }
    clearTimeout(sicherTimer);
    if (sitzungsPw && griff) sicherTimer = setTimeout(function () { sichern(true); }, 15000);
    else if (!gefragt) { gefragt = true; setTimeout(function () { if (ungesichert && !sitzungsPw && !W.$('.schleier')) sicherungEinrichten(); }, 60000); }
  };
  function sicherStatus(text) {
    var b = W.$('#lp-sicher'); if (!b) return;
    var t = lies('letzteSicherung', 0);
    b.className = 'lp-sicher ' + (sichertGerade ? 'laeuft' : ungesichert ? 'offen' : t ? 'ok' : 'offen');
    W.$('span', b).textContent = text || (sichertGerade ? 'Sichert …' : ungesichert ? (sitzungsPw && griff ? 'Sichert gleich …' : 'Nicht gesichert') : t ? 'Gesichert ' + new Date(t).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) : 'Noch keine Sicherung');
    b.title = sitzungsPw && griff ? 'Automatische Sicherung ist an: ' + (griff.name || DATEINAME) : 'Klicken: Klasse sichern (verschlüsselt)';
  }
  function klassenPaket() {
    return Promise.all([DB.alle('texte'), DB.alle('sicherung')]).then(function (r) {
      return { format: 'al-writer-klasse', version: 3, gespeichert: new Date().toISOString(), kinder: kinder(), log: logbuch(), lpName: lies('lpName', ''), code: code(), schluessel: lies('schluessel', null),
        hilfen: klassenHilfen(), skSchluessel: lies('skSchluessel', null), skGesperrt: lies('skGesperrt', false), meldungen: meldungen(), texte: r[0], sicherungen: r[1] };
    });
  }
  function griffSchreiben(h, inhalt) { return h.createWritable().then(function (w) { return w.write(inhalt).then(function () { return w.close(); }); }).then(function () { return true; }); }
  function dateiSchreiben(inhalt, still) {
    if (griff) {
      return griff.queryPermission({ mode: 'readwrite' }).then(function (p) { return p === 'granted' || still ? p : griff.requestPermission({ mode: 'readwrite' }); })
        .then(function (p) { return p === 'granted' ? griffSchreiben(griff, inhalt) : false; });
    }
    if (still) return Promise.resolve(false);
    if (typeof window.showSaveFilePicker === 'function') {
      return window.showSaveFilePicker({ suggestedName: DATEINAME, types: [{ description: 'AL-Writer Sicherung', accept: { 'application/json': ['.json'] } }] }).then(function (h) {
        griff = h; DB.put('einst', { key: 'griff', h: h }).catch(function () {});
        return griffSchreiben(h, inhalt);
      }, function () { return false; });
    }
    speichereDatei(DATEINAME, inhalt); return Promise.resolve(true);
  }
  /* still: automatisch, ohne Fragen */
  function sichern(still) {
    if (!sitzungsPw) { if (!still) sicherungEinrichten(); return Promise.resolve(false); }
    if (sichertGerade) return Promise.resolve(false);
    sichertGerade = true; ungesichert = false; sicherStatus();
    return klassenPaket().then(function (d) { return W.sicher.mitPasswort(d, sitzungsPw, 'al-writer-klasse-verschluesselt'); })
      .then(function (box) { return dateiSchreiben(JSON.stringify(box), still); })
      .then(function (ok) {
        sichertGerade = false;
        if (ok) { localStorage.setItem(P + 'letzteSicherung', JSON.stringify(Date.now())); if (!still) W.meldung('Klasse gesichert'); }
        else ungesichert = true;
        sicherStatus(); if (aktiverTab === 'klasse' || aktiverTab === 'daten') zeichneAlles();
        return ok;
      }, function () { sichertGerade = false; ungesichert = true; sicherStatus('Sichern fehlgeschlagen'); return false; });
  }
  /* Passwort für diese Sitzung: bei bestehender Datei prüfen, sonst neu festlegen */
  function sicherungEinrichten(neuesPw) {
    gefragt = true;
    var hatDatei = !!griff && !neuesPw;
    dialog('<h2>Klasse sichern</h2><p>Alles kommt in <b>eine</b> verschlüsselte Datei: Kinder, Stand, Texte, Meldungen. Sie wird jedes Mal überschrieben. ' +
      (hatDatei ? 'Geben Sie das Passwort Ihrer Sicherung «' + esc(griff.name || DATEINAME) + '» ein.' : 'Wählen Sie ein Passwort (mindestens 8 Zeichen) und danach, wo die Datei liegen soll. Ohne Passwort lässt sie sich nicht öffnen.') + '</p>' +
      '<p><input type="password" id="sp1" autocomplete="' + (hatDatei ? 'current-password' : 'new-password') + '" placeholder="Passwort"></p>' + (hatDatei ? '' : '<p><input type="password" id="sp2" autocomplete="new-password" placeholder="Passwort wiederholen"></p>') +
      '<p class="klein-grau">Danach sichert die App bis zum Schliessen nach jeder Änderung von selbst. Das Passwort wird nicht gespeichert.</p><p class="pw-fehler" id="sp-f"></p>',
      [{ text: 'Später', leise: true }].concat(hatDatei ? [{ text: 'Neues Passwort und neue Datei', leise: true, fn: function () { setTimeout(function () { sicherungEinrichten(true); }, 10); } }] : []).concat([{ text: 'Sichern', fn: function (d) {
        var p1 = W.$('#sp1', d).value, f = W.$('#sp-f', d);
        if (!hatDatei) {
          if (p1.length < 8) { f.textContent = 'Mindestens 8 Zeichen.'; return false; }
          if (p1 !== W.$('#sp2', d).value) { f.textContent = 'Die beiden Passwörter sind nicht gleich.'; return false; }
          if (neuesPw) griff = null;
          sitzungsPw = p1; sichern(false).then(function (ok) { if (ok) d.closest('.schleier').remove(); else { sitzungsPw = null; f.textContent = 'Nicht gesichert. Bitte nochmals versuchen.'; } });
          return false;
        }
        f.textContent = 'Wird geprüft …';
        griff.queryPermission({ mode: 'readwrite' }).then(function (p) { return p === 'granted' ? p : griff.requestPermission({ mode: 'readwrite' }); })
          .then(function (p) { if (p !== 'granted') throw new Error('erlaubnis'); return griff.getFile(); })
          .then(function (file) { return file.text(); })
          .then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) {} return j ? W.sicher.ohnePasswort(j, p1).then(function () { return true; }, function () { return false; }) : true; })
          .then(function (ok) {
            if (!ok) { f.textContent = 'Das Passwort passt nicht zu dieser Sicherung.'; return; }
            sitzungsPw = p1; d.closest('.schleier').remove(); sichern(false);
          }, function () { f.textContent = 'Kein Zugriff auf die Datei. Bitte «Neues Passwort und neue Datei» wählen.'; });
        return false;
      } }]), function (d) { W.$('#sp1', d).focus(); });
  }
  function klasseSichern() { if (sitzungsPw) sichern(false); else sicherungEinrichten(); }
  DB.get('einst', 'griff').then(function (x) { if (x && x.h) griff = x.h; sicherStatus(); }).catch(function () {});
  /* Schliessen: warnen, wenn nicht gesichert (der Browser zeigt seine eigene Meldung) */
  window.addEventListener('beforeunload', function (e) { if (ungesichert || sichertGerade) { e.preventDefault(); e.returnValue = ''; return ''; } });
  /* Passwort für die Sicherungsdatei. neu: zweimal eingeben. aktion(pw) gibt ein Promise zurück. */
  function passwortDialog(neu, aktion) {
    dialog('<h2>' + (neu ? 'Sicherung verschlüsseln' : 'Sicherung öffnen') + '</h2>' +
      '<p>' + (neu ? 'Wählen Sie ein Passwort mit mindestens 8 Zeichen. Ohne dieses Passwort lässt sich die Sicherung nicht mehr öffnen.' : 'Geben Sie das Passwort der Sicherung ein.') + '</p>' +
      '<p><input type="password" id="pw1" autocomplete="new-password" placeholder="Passwort"></p>' + (neu ? '<p><input type="password" id="pw2" autocomplete="new-password" placeholder="Passwort wiederholen"></p>' : '') +
      '<p class="pw-fehler" id="pw-fehler"></p>',
      [{ text: 'Abbrechen', leise: true }, { text: neu ? 'Verschlüsseln und sichern' : 'Öffnen', fn: function (d) {
        var p1 = W.$('#pw1', d).value, p2 = neu ? W.$('#pw2', d).value : p1, f = W.$('#pw-fehler', d);
        if (neu && p1.length < 8) { f.textContent = 'Mindestens 8 Zeichen.'; return false; }
        if (p1 !== p2) { f.textContent = 'Die beiden Passwörter sind nicht gleich.'; return false; }
        f.textContent = neu ? 'Wird verschlüsselt …' : 'Wird entschlüsselt …';
        aktion(p1).then(function () { var s = d.closest('.schleier'); if (s) s.remove(); }).catch(function () { f.textContent = neu ? 'Das hat nicht geklappt.' : 'Falsches Passwort oder beschädigte Datei.'; });
        return false;
      } }], function (d) { W.$('#pw1', d).focus(); });
  }
  var plattform = null;
  try { if (window.claude && window.claude.use) window.claude.use('downloads').then(function (d) { plattform = d; }, function () {}); } catch (e) {}
  function speichereDatei(name, inhalt) {
    if (plattform) { plattform.save({ filename: name, data: inhalt }).catch(function () { W.meldung('Die Datei wurde nicht gespeichert.'); }); return; }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([inhalt], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // ---------- Start ----------
  function start() {
    W.$('#lp-sicher').addEventListener('click', klasseSichern);
    sicherStatus();
    W.$('#lp-code').textContent = code();
    W.$$('.lp-tabs button').forEach(function (b) { b.addEventListener('click', function () { tab(b.getAttribute('data-tab')); }); });
    W.$('#lp-code').addEventListener('click', function () {
      dialog('<div class="code-gross"><p>Code für die Kinder</p><div class="lp-code riesig">' + esc(code()) + '</div><p>Im AL-Writer: «Mit Lehrperson verbinden»</p></div>', [{ text: 'Schliessen' }], null, true);
    });
    window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf(P) === 0) zeichneAlles(); });
    tab('klasse');
    starteVerbindung();
    if (W.sicher && W.sicher.verfuegbar()) lpSchluessel();
  }
  W.lehrer = { neuVerbinden: starteVerbindung, aufnehmen: aufnehmen, kinder: kinder, antwortFuer: antwortFuer, zugestellt: zugestellt };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
