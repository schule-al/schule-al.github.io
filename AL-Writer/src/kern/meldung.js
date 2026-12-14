/* AL-Writer – «Fehler oder Idee melden» (Kinder-App und Lehrer-App).
   Kinder: Die Meldung wird gespeichert und geht beim Verbinden (Ende-zu-Ende verschlüsselt) an die Lehrer-App.
   Lehrer-App: sammelt die Meldungen; «Für Claude kopieren» macht daraus einen Text zum Einfügen in den Chat.
   Mitgeschickt wird nur der Zustand der App (Version, Ansicht, Textform, Hilfen, Bildschirm, Programmfehler),
   der Text des Kindes nur, wenn es das Häkchen setzt. */
(function () {
  'use strict';
  var W = window.W, MD = W.meldungen = {};
  var VERSION = '%%VERSION%%', LOG = 'alwriter.fehlerlog', OFFEN = 'alwriter.meldungen';
  function lies(k, s) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : s; } catch (e) { return s; } }
  function schreib(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function kurz(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + ' …' : s; }
  MD.version = VERSION;

  // ---------- Programmfehler mitschreiben (die letzten 10) ----------
  function merke(text, stapel) {
    var log = lies(LOG, []);
    var ort = String(stapel || '').split('\n').slice(1, 3).map(function (z) { return z.trim().replace(/^at /, '').replace(/file:\/\/\/.*\//, ''); }).join(' < ');
    log.push({ t: Date.now(), x: kurz(text, 200), o: kurz(ort, 200) });
    schreib(LOG, log.slice(-10));
  }
  window.addEventListener('error', function (e) { if (e && e.message) merke(e.message, e.error && e.error.stack); });
  window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; merke('Promise: ' + (r && r.message || r), r && r.stack); });
  MD.fehlerLog = function () { var grenze = Date.now() - 2 * 86400000; return lies(LOG, []).filter(function (f) { return f.t > grenze; }); };

  // ---------- Zustand der App ----------
  function browser() {
    var u = navigator.userAgent, m;
    var b = (m = u.match(/Edg\/(\d+)/)) ? 'Edge ' + m[1] : (m = u.match(/Firefox\/(\d+)/)) ? 'Firefox ' + m[1] : (m = u.match(/Chrome\/(\d+)/)) ? 'Chrome ' + m[1] : (m = u.match(/Version\/(\d+).*Safari/)) ? 'Safari ' + m[1] : 'Browser';
    var s = /Windows/.test(u) ? 'Windows' : /iPad|iPhone/.test(u) ? 'iPadOS/iOS' : /Mac OS/.test(u) ? 'macOS' : /Android/.test(u) ? 'Android' : /CrOS/.test(u) ? 'ChromeOS' : /Linux/.test(u) ? 'Linux' : '';
    return b + (s ? ' / ' + s : '');
  }
  MD.zustand = function (app) {
    var z = { app: app || 'Kinder-App', version: VERSION, bildschirm: innerWidth + '×' + innerHeight + (devicePixelRatio > 1 ? ' (Zoom ' + Math.round(devicePixelRatio * 100) + ' %)' : '') + (navigator.maxTouchPoints > 0 ? ', Touch' : ''), browser: browser() };
    try {
      var schreiben = W.$('#schreiben');
      if (schreiben) {
        z.ansicht = schreiben.hidden ? 'Meine Texte' : 'Schreiben';
        var d = W.app && W.app.doc && W.app.doc();
        if (d && !schreiben.hidden) {
          var tf = W.kind && W.kind.aktiveTextform ? W.kind.aktiveTextform() : d.textsorte, ts = (W.katalog && W.katalog.textsorten || []).filter(function (t) { return t.id === tf; })[0];
          z.textform = (ts ? ts.name : tf || 'frei') + (d.schreibkarte && d.schreibkarte.nr ? ' (Karte ' + d.schreibkarte.nr + (d.schreibkarte.wurf && d.schreibkarte.wurf.length ? ', gewürfelt ' + d.schreibkarte.wurf.join('/') : '') + ')' : '');
          z.hilfen = (W.module && W.module.aktiv ? W.module.aktiv() : []).map(function (id) { var m = W.module.nachId[id]; return m ? m.name : id; }).join(', ') || 'keine';
          z.woerter = String((W.editor && W.editor.text ? W.editor.text() : '').split(/\s+/).filter(Boolean).length);
        }
        var offen = W.$$('.dialog h2').map(function (h) { return h.textContent; }).filter(function (t) { return t !== 'Fehler oder Idee melden'; });
        if (offen.length) z.fenster = offen.join(', ');
        if (W.$('.sk-schleier')) z.fenster = (z.fenster ? z.fenster + ', ' : '') + 'Kartenbrett';
      }
    } catch (e) {}
    return z;
  };

  // ---------- Text für Claude ----------
  function datum(t) { var d = new Date(t); return d.toLocaleDateString('de-CH') + ' ' + d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }); }
  var ZNAMEN = [['app', 'App'], ['version', 'Version'], ['ansicht', 'Ansicht'], ['textform', 'Textform'], ['hilfen', 'Hilfen an'], ['woerter', 'Wörter im Text'], ['fenster', 'Offenes Fenster'], ['bildschirm', 'Bildschirm'], ['browser', 'Browser']];
  MD.feldName = function (k) { var n = ZNAMEN.filter(function (x) { return x[0] === k; })[0]; return n ? n[1] : k; };
  MD.alsText = function (liste, titel) {
    var t = (titel || 'AL-Writer – Meldungen') + ' (' + liste.length + ', kopiert am ' + datum(Date.now()) + ')\n';
    liste.forEach(function (m, i) {
      var z = m.zustand || {};
      t += '\n' + (i + 1) + '. ' + (m.art === 'idee' ? 'IDEE' : 'FEHLER') + ' von ' + (m.von || 'unbekannt') + ', ' + datum(m.zeit) + '\n';
      t += 'Beschreibung: ' + (m.text || '(leer)') + '\n';
      t += 'Zustand: ' + ZNAMEN.filter(function (n) { return z[n[0]]; }).map(function (n) { return n[1] + ': ' + z[n[0]]; }).join(' · ') + '\n';
      if (m.art !== 'idee' || (m.fehler && m.fehler.length)) t += 'Programmfehler: ' + (m.fehler && m.fehler.length ? m.fehler.map(function (f) { return datum(f.t) + ' ' + f.x + (f.o ? ' [' + f.o + ']' : ''); }).join(' | ') : 'keine aufgezeichnet') + '\n';
      if (m.kindText) t += 'Text des Kindes:\n«' + m.kindText + '»\n';
    });
    return t;
  };
  MD.kopieren = function (text) {
    function alt() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return alt(); });
    return Promise.resolve(alt());
  };

  // ---------- Formular ----------
  /* o: { app, von, mitText: Funktion -> Text des Kindes oder '', knoepfe: [{text, art, fn(meldung, dialog)}] } */
  MD.formular = function (o) {
    var zustand = MD.zustand(o.app), kindText = o.mitText ? o.mitText() : '';
    var html = '<h2>Fehler oder Idee melden</h2>' +
      '<div class="md-art" role="radiogroup" aria-label="Was möchtest du melden?"><button role="radio" aria-checked="true" data-art="fehler">Etwas funktioniert nicht</button><button role="radio" aria-checked="false" data-art="idee">Ich habe eine Idee</button></div>' +
      '<label class="md-label" for="md-text" id="md-frage">Was ist passiert? Was hast du gerade gemacht?</label><textarea id="md-text" rows="5" maxlength="2000"></textarea>' +
      (kindText ? '<label class="md-haken"><input type="checkbox" id="md-mit"> Meinen Text mitschicken (nur wenn er mit dem Fehler zu tun hat)</label>' : '') +
      '<p class="klein-grau md-info">Mitgeschickt wird, was gerade offen ist: ' + W.esc([zustand.ansicht, zustand.textform, zustand.version].filter(Boolean).join(', ')) + ', Bildschirm und Browser.' + (kindText ? ' Dein Text nur mit Häkchen.' : '') + '</p>';
    var art = 'fehler';
    function meldung(d) {
      var m = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), zeit: Date.now(), art: art, von: o.von || '', text: W.$('#md-text', d).value.trim(), zustand: zustand, fehler: MD.fehlerLog() };
      var mit = W.$('#md-mit', d);
      if (mit && mit.checked) m.kindText = kurz(kindText, 3000);
      return m;
    }
    var dl = W.dialog(html, o.knoepfe.map(function (k) {
      return { text: k.text, leise: k.leise, fn: k.fn ? function (d) {
        var m = meldung(d);
        if (!m.text) { W.$('#md-text', d).focus(); W.$('#md-frage', d).classList.add('md-fehlt'); return false; }
        return k.fn(m, dl);
      } : null };
    }), function (d) {
      W.$$('[data-art]', d).forEach(function (b) {
        b.addEventListener('click', function () {
          art = b.getAttribute('data-art');
          W.$$('[data-art]', d).forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
          W.$('#md-frage', d).textContent = art === 'idee' ? 'Was wünschst du dir? Was soll die App können?' : 'Was ist passiert? Was hast du gerade gemacht?';
        });
      });
      W.$('#md-text', d).focus();
    });
    if (dl && dl.el) dl.el.classList.add('md-dialog');
    return dl;
  };

  // ---------- Kinder-App: Warteschlange bis zum nächsten Verbinden ----------
  MD.offen = function () { return lies(OFFEN, []); };
  MD.angekommen = function (ids) {
    if (!Array.isArray(ids) || !ids.length) return;
    schreib(OFFEN, MD.offen().filter(function (m) { return ids.indexOf(m.id) < 0; }));
  };
  MD.kindMelden = function () {
    var PR = W.profil;
    MD.formular({ app: 'Kinder-App', von: PR && PR.name ? PR.name() : '',
      mitText: function () { var s = W.$('#schreiben'); return s && !s.hidden && W.editor && W.editor.text ? W.editor.text().trim() : ''; },
      knoepfe: [
        { text: 'Abbrechen', leise: true },
        { text: 'Kopieren', leise: true, fn: function (m) {
          MD.kopieren(MD.alsText([m], 'AL-Writer – Meldung')).then(function (ok) { W.meldung(ok ? 'Kopiert. Du kannst die Meldung jetzt einfügen.' : 'Kopieren hat nicht geklappt.'); });
          return false;
        } },
        { text: 'Senden', fn: function (m) {
          var liste = MD.offen(); liste.push(m); schreib(OFFEN, liste.slice(-20));
          schreib(LOG, []);   // diese Programmfehler sind jetzt gemeldet
          var code = PR && PR.code && PR.code();
          if (!code || !(PR.lpSchluessel && PR.lpSchluessel())) { W.meldung('Gespeichert. Die Meldung geht beim nächsten Verbinden an deine Lehrperson.', 6000); return; }
          W.meldung('Wird gesendet …');
          PR.verbinden(code).then(function () { W.meldung('Deine Lehrperson hat die Meldung bekommen. Danke!', 5000); if (W.kind && W.kind.karten) W.kind.karten(); },
            function () { W.meldung('Gespeichert. Die Meldung geht beim nächsten Verbinden an deine Lehrperson.', 6000); });
        } }
      ] });
  };
})();
