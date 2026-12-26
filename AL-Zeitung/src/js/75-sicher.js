/* AL-Zeitung – Verschlüsselung (Web Crypto, im Browser eingebaut, offline)
   Verbindung Kind <-> Lehrperson (zusätzlich zur Verschlüsselung, die WebRTC ohnehin hat):
     1. Kind -> LP (offen):  Einmalschlüssel ek, Geräteschlüssel sk (nur öffentliche Teile, keine Namen)
     2. LP -> Kind (offen):  Einmalschlüssel et, Schlüssel der Lehrer-App st
     3. Beide berechnen  ECDH(ek,et) + ECDH(ek,st) + ECDH(sk,et)  ->  HKDF (Salz aus dem Code)  ->  zwei AES-256-GCM-Schlüssel
        Nur wer den privaten Schlüssel der Lehrer-App hat, kann lesen, was das Kind schickt.
        Nur das Gerät des Kindes (sk) kann Daten unter seinem Namen schicken. Ohne den Code geht gar nichts.
     4. Alles Weitere (Name, Stand, Ziele) nur verschlüsselt, mit Zähler gegen Wiederholung.
   Sicherungsdatei der Lehrperson: AES-256-GCM, Schlüssel aus dem Passwort (PBKDF2, 310 000 Runden). */
(function () {
  'use strict';
  var W = window.W = window.W || {};
  var SI = W.sicher = {};
  var C = window.crypto && window.crypto.subtle, enc = new TextEncoder(), dec = new TextDecoder();
  var KURVE = { name: 'ECDH', namedCurve: 'P-256' };
  SI.verfuegbar = function () { return !!C; };

  function b64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function verbinde(teile) { var n = 0; teile.forEach(function (t) { n += t.byteLength; }); var u = new Uint8Array(n), o = 0; teile.forEach(function (t) { u.set(new Uint8Array(t), o); o += t.byteLength; }); return u; }
  SI.sha = function (x) { return C.digest('SHA-256', typeof x === 'string' ? enc.encode(x) : x); };
  SI.zufall = function (n) { return crypto.getRandomValues(new Uint8Array(n)); };

  // ---------- Schlüsselpaare ----------
  SI.neuesPaar = function () { return C.generateKey(KURVE, true, ['deriveBits']); };
  SI.paarExport = function (p) { return Promise.all([C.exportKey('jwk', p.privateKey), C.exportKey('jwk', p.publicKey)]).then(function (r) { return { priv: r[0], pub: r[1] }; }); };
  SI.paarImport = function (j) {
    return Promise.all([C.importKey('jwk', j.priv, KURVE, true, ['deriveBits']), C.importKey('jwk', j.pub, KURVE, true, [])])
      .then(function (r) { return { privateKey: r[0], publicKey: r[1] }; });
  };
  SI.oeffentlich = function (p) { return C.exportKey('raw', p.publicKey).then(b64); };
  /* Gespeichertes Paar laden oder neu erzeugen. lies/schreib: Funktionen für den Speicher */
  SI.paarAusSpeicher = function (lies, schreib) {
    var j = lies();
    if (j && j.priv && j.pub) return SI.paarImport(j).catch(function () { return neu(); });
    return neu();
    function neu() { return SI.neuesPaar().then(function (p) { return SI.paarExport(p).then(function (x) { schreib(x); return p; }); }); }
  };
  /* Kurzer Fingerabdruck zum Vergleichen, z. B. 4F2A-91C3 */
  SI.fingerabdruck = function (pubB64) { return SI.sha(unb64(pubB64)).then(function (h) { var x = hex(h).toUpperCase(); return x.slice(0, 4) + '-' + x.slice(4, 8); }); };
  /* Kennung beim Verbindungsdienst: aus dem Code abgeleitet, der Code selbst wird nicht übertragen */
  SI.raumId = function (code) { return SI.sha('al-zeitung-raum|' + String(code).toUpperCase()).then(function (h) { return 'alzeitung-' + hex(h).slice(0, 28); }); };

  function dh(privat, pubB64) {
    return C.importKey('raw', unb64(pubB64), KURVE, false, []).then(function (pub) { return C.deriveBits({ name: 'ECDH', public: pub }, privat, 256); });
  }
  /* Sitzungsschlüssel. rolle: 'kind' oder 'lp'. Gibt {aus, ein} zurück (Senden / Empfangen). */
  SI.sitzung = function (rolle, code, eigen, gegen) {
    // eigen: {ein: Einmalpaar, ger: Gerätepaar/Lehrer-Paar}; gegen: {ein: pubB64, ger: pubB64}; Reihenfolge immer Kind, LP
    var k = rolle === 'kind';
    var teile = k
      ? [dh(eigen.ein.privateKey, gegen.ein), dh(eigen.ein.privateKey, gegen.ger), dh(eigen.ger.privateKey, gegen.ein)]
      : [dh(eigen.ein.privateKey, gegen.ein), dh(eigen.ger.privateKey, gegen.ein), dh(eigen.ein.privateKey, gegen.ger)];
    return Promise.all([Promise.all(teile), Promise.all([SI.oeffentlich(eigen.ein), SI.oeffentlich(eigen.ger)])]).then(function (r) {
      var dhs = r[0], ich = r[1];
      var kind = k ? { ein: ich[0], ger: ich[1] } : gegen, lp = k ? gegen : { ein: ich[0], ger: ich[1] };
      var protokoll = ['al-zeitung|v2', kind.ein, kind.ger, lp.ein, lp.ger].join('|');
      return Promise.all([SI.sha('al-zeitung|v2|' + String(code).toUpperCase()), SI.sha(protokoll), C.importKey('raw', verbinde(dhs), 'HKDF', false, ['deriveBits'])]);
    }).then(function (r) {
      return C.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: r[0], info: r[1] }, r[2], 512);
    }).then(function (bits) {
      var a = bits.slice(0, 32), b = bits.slice(32, 64);
      return Promise.all([C.importKey('raw', a, 'AES-GCM', false, ['encrypt', 'decrypt']), C.importKey('raw', b, 'AES-GCM', false, ['encrypt', 'decrypt'])]);
    }).then(function (keys) {
      var kindZuLp = keys[0], lpZuKind = keys[1];
      return new Kanal(k ? kindZuLp : lpZuKind, k ? lpZuKind : kindZuLp, k ? 'kind>lp' : 'lp>kind', k ? 'lp>kind' : 'kind>lp');
    });
  };
  /* Verschlüsselter Kanal mit Zähler (Nachrichten kommen nur einmal und in der richtigen Reihenfolge an) */
  function Kanal(aus, ein, ausTag, einTag) { this.aus = aus; this.ein = ein; this.ausTag = ausTag; this.einTag = einTag; this.nAus = 0; this.nEin = 0; }
  Kanal.prototype.zu = function (obj) {
    var iv = SI.zufall(12), n = ++this.nAus;
    return C.encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc.encode(this.ausTag + '|' + n) }, this.aus, enc.encode(JSON.stringify(obj)))
      .then(function (ct) { return { typ: 'geheim', n: n, iv: b64(iv), ct: b64(ct) }; });
  };
  Kanal.prototype.auf = function (m) {
    var self = this;
    if (!m || m.typ !== 'geheim' || !(m.n > this.nEin)) return Promise.reject(new Error('ungültige Nachricht'));
    return C.decrypt({ name: 'AES-GCM', iv: unb64(m.iv), additionalData: enc.encode(this.einTag + '|' + m.n) }, this.ein, unb64(m.ct))
      .then(function (pt) { self.nEin = m.n; return JSON.parse(dec.decode(pt)); });
  };

  // ---------- Mit Passwort (Sicherungsdatei) ----------
  var RUNDEN = 310000;
  function pwSchluessel(pw, salz, runden) {
    return C.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salz, iterations: runden }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  SI.mitPasswort = function (obj, pw, format) {
    var salz = SI.zufall(16), iv = SI.zufall(12);
    return pwSchluessel(pw, salz, RUNDEN).then(function (k) { return C.encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc.encode(format) }, k, enc.encode(JSON.stringify(obj))); })
      .then(function (ct) { return { format: format, version: 1, verfahren: 'AES-256-GCM, PBKDF2-SHA-256', runden: RUNDEN, salz: b64(salz), iv: b64(iv), daten: b64(ct) }; });
  };
  SI.ohnePasswort = function (box, pw) {
    return pwSchluessel(pw, unb64(box.salz), box.runden || RUNDEN)
      .then(function (k) { return C.decrypt({ name: 'AES-GCM', iv: unb64(box.iv), additionalData: enc.encode(box.format) }, k, unb64(box.daten)); })
      .then(function (pt) { return JSON.parse(dec.decode(pt)); });
  };
})();
