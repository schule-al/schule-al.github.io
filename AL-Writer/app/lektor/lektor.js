/*
 * Lektor – Offline-Rechtschreibpruefung fuer Schulprojekte (Deutsch, Schweiz)
 * ----------------------------------------------------------------------------
 * Einbinden:   <script src="lektor/lektor.js"></script>
 *
 *   const lektor = await Lektor.start();                 // laedt das Woerterbuch (einmal)
 *   const r = await lektor.pruefe('der hund rante.', { minWoerter: 4 });
 *   // r.meldungen = [{von, bis, wort, art, stufe:'fehler'|'hinweis', text, vorschlaege}]
 *   // r.fehler, r.hinweise, r.woerter, r.saetze
 *   const liste = await lektor.vorschlaege('Klasenzimmer');   // ['Klassenzimmer', ...]
 *   lektor.woerterHinzufuegen(['Triops', 'Velo/Auto']);
 *
 *   // Fertiges Eingabefeld mit Markierungen und Vorschlaegen:
 *   const feld = lektor.verbinde(document.querySelector('textarea'), {
 *     optionen: { minWoerter: 4, maxSaetze: 2 },
 *     beiErgebnis: r => console.log(r.fehler),
 *     beiName: wort => console.log('Name erlaubt:', wort)   // optional: Knopf «Das ist ein Name»
 *   });
 *
 * Alles laeuft im Browser, ohne Internet und ohne KI.
 */
(function (global) {
  'use strict';

  var aktuellesSkript = document.currentScript;
  var BASIS = (function () {
    var src = aktuellesSkript && aktuellesSkript.src ? aktuellesSkript.src : 'lektor/lektor.js';
    return src.replace(/[^\/]*$/, '');
  })();
  var DATEIEN = ['hunspell-wasm.js', 'daten/de_CH_aff.js', 'daten/de_CH_dic.js', 'daten/zusatzwoerter.js', 'daten/lexikon.js', 'daten/thesaurus.js', 'lexikon-kern.js', 'grammatik-kern.js', 'lektor-kern.js'];

  function ladeSkript(url) {
    return new Promise(function (ok, nein) {
      var s = document.createElement('script');
      s.src = url; s.onload = ok; s.onerror = function () { nein(new Error('Datei fehlt: ' + url)); };
      document.head.appendChild(s);
    });
  }

  // ---------- Motor: Worker oder direkt ----------
  function MotorWorker(basis) {
    var w = new Worker(basis + 'lektor-worker.js');
    var zaehler = 0, warten = {};
    w.onmessage = function (e) {
      var d = e.data, p = warten[d.id];
      if (!p) return; delete warten[d.id];
      if (d.ok) p.ok(d.r); else p.nein(new Error(d.fehler));
    };
    this.frage = function (nachricht) {
      return new Promise(function (ok, nein) {
        var id = ++zaehler; warten[id] = { ok: ok, nein: nein };
        nachricht.id = id; w.postMessage(nachricht);
      });
    };
    this.worker = w;
  }

  function MotorDirekt(basis) {
    var bereit = DATEIEN.reduce(function (p, f) {
      return p.then(function () { return global.LektorKern ? null : ladeSkript(basis + f); });
    }, Promise.resolve()).then(function () { return global.LektorKern.start(); });
    this.frage = function (n) {
      return bereit.then(function () {
        var K = global.LektorKern;
        if (n.typ === 'pruefe') return K.pruefe(n.text, n.optionen);
        if (n.typ === 'vorschlaege') return K.vorschlaege(n.wort, n.max);
        if (n.typ === 'woerter') { K.woerterHinzufuegen(n.liste); return true; }
        if (n.typ === 'korrekt') return K.korrekt(n.wort);
        if (n.typ === 'saetze') return K.saetze(n.text);
        if (n.typ === 'synonyme') return K.synonyme(n.wort);
        return true;
      });
    };
  }

  // ---------- Lektor ----------
  function LektorInstanz(motor) {
    this.motor = motor;
  }
  LektorInstanz.prototype.pruefe = function (text, optionen) {
    return this.motor.frage({ typ: 'pruefe', text: text, optionen: optionen || {} });
  };
  LektorInstanz.prototype.vorschlaege = function (wort, max) {
    return this.motor.frage({ typ: 'vorschlaege', wort: wort, max: max || 6 });
  };
  LektorInstanz.prototype.woerterHinzufuegen = function (liste) {
    return this.motor.frage({ typ: 'woerter', liste: liste });
  };
  LektorInstanz.prototype.korrekt = function (wort) {
    return this.motor.frage({ typ: 'korrekt', wort: wort });
  };
  LektorInstanz.prototype.saetze = function (text) {
    return this.motor.frage({ typ: 'saetze', text: text });
  };
  LektorInstanz.prototype.verbinde = function (textarea, einstellungen) {
    return new Feld(this, textarea, einstellungen || {});
  };

  var startVersprechen = null;
  function start(optionen) {
    if (startVersprechen) return startVersprechen;
    optionen = optionen || {};
    var basis = optionen.pfad || BASIS;
    startVersprechen = new Promise(function (ok, nein) {
      var motor = null;
      if (location.protocol !== 'file:' && typeof Worker !== 'undefined' && !optionen.ohneWorker) {
        try { motor = new MotorWorker(basis); } catch (e) { motor = null; }
      }
      function direkt() {
        var m = new MotorDirekt(basis);
        m.frage({ typ: 'start' }).then(function () { ok(new LektorInstanz(m)); }, nein);
      }
      if (!motor) return direkt();
      var fertig = false;
      motor.worker.onerror = function () { if (!fertig) { fertig = true; direkt(); } };
      motor.frage({ typ: 'start' }).then(function () {
        if (!fertig) { fertig = true; ok(new LektorInstanz(motor)); }
      }, function () { if (!fertig) { fertig = true; direkt(); } });
    });
    return startVersprechen;
  }

  // ---------- Hilfen ----------
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Text mit Markierungen als HTML (fuer Anzeigen ausserhalb von Eingabefeldern)
  function markiere(text, meldungen, klassen) {
    klassen = klassen || {};
    var liste = (meldungen || []).filter(function (m) { return m.bis > m.von && !m.allgemein; })
      .slice().sort(function (a, b) { return a.von - b.von || (a.stufe === 'fehler' ? -1 : 1); });
    var html = '', pos = 0;
    liste.forEach(function (m) {
      if (m.von < pos) return;
      html += esc(text.slice(pos, m.von));
      html += '<span class="lk-m lk-' + m.stufe + '" data-id="' + m.id + '">' + esc(text.slice(m.von, m.bis)) + '</span>';
      pos = m.bis;
    });
    html += esc(text.slice(pos));
    return html;
  }

  var stilDa = false;
  function stilEinfuegen() {
    if (stilDa) return; stilDa = true;
    var css =
      '.lk-rahmen{position:relative}' +
      '.lk-spiegel{position:absolute;inset:0;overflow:hidden;pointer-events:none;color:transparent;white-space:pre-wrap;overflow-wrap:break-word;word-wrap:break-word}' +
      '.lk-spiegel .lk-m{border-radius:2px}' +
      '.lk-fehler{background:var(--lektor-fehler-grund,rgba(200,40,30,.16));box-shadow:inset 0 -2px 0 var(--lektor-fehler,#b3261e)}' +
      '.lk-hinweis{background:var(--lektor-hinweis-grund,rgba(190,140,0,.16));box-shadow:inset 0 -2px 0 var(--lektor-hinweis,#a87b00)}' +
      '.lk-rahmen textarea{position:relative;background:transparent!important;z-index:1}' +
      '.lk-blase{position:absolute;z-index:20;min-width:220px;max-width:340px;background:var(--lektor-blase,#fffdf6);color:#222;' +
      'border:2px solid #2b2b2b;box-shadow:4px 4px 0 rgba(0,0,0,.25);padding:10px 12px;font:15px/1.35 system-ui,sans-serif}' +
      '.lk-blase p{margin:0 0 8px}.lk-blase .lk-titel{font-weight:700;margin-bottom:4px}' +
      '.lk-blase .lk-knopf{display:inline-block;margin:3px 6px 3px 0;padding:5px 10px;border:1.5px solid #2b2b2b;background:#fff;cursor:pointer;font:inherit;border-radius:3px}' +
      '.lk-blase .lk-knopf:hover,.lk-blase .lk-knopf:focus{background:#2b2b2b;color:#fff}' +
      '.lk-blase .lk-leise{opacity:.7;font-size:13px}';
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
  }

  // ---------- Feld: Textarea mit Markierungen ----------
  function Feld(lektor, ta, e) {
    stilEinfuegen();
    var self = this;
    this.lektor = lektor; this.ta = ta; this.e = e; this.ergebnis = null; this.namen = new Set();
    var rahmen = document.createElement('div'); rahmen.className = 'lk-rahmen';
    ta.parentNode.insertBefore(rahmen, ta);
    var spiegel = document.createElement('div'); spiegel.className = 'lk-spiegel'; spiegel.setAttribute('aria-hidden', 'true');
    rahmen.appendChild(spiegel); rahmen.appendChild(ta);
    var blase = document.createElement('div'); blase.className = 'lk-blase'; blase.hidden = true;
    rahmen.appendChild(blase);
    this.rahmen = rahmen; this.spiegel = spiegel; this.blase = blase;

    function stileKopieren() {
      var cs = getComputedStyle(ta);
      ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'paddingTop', 'paddingRight',
        'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
        'boxSizing', 'textIndent', 'wordSpacing', 'tabSize', 'textAlign', 'textTransform'].forEach(function (k) { spiegel.style[k] = cs[k]; });
      spiegel.style.borderStyle = 'solid'; spiegel.style.borderColor = 'transparent';
      spiegel.style.width = ta.offsetWidth + 'px'; spiegel.style.height = ta.offsetHeight + 'px';
      spiegel.style.left = ta.offsetLeft + 'px'; spiegel.style.top = ta.offsetTop + 'px'; spiegel.style.right = 'auto'; spiegel.style.bottom = 'auto';
    }
    this.stileKopieren = stileKopieren;
    stileKopieren();
    if (global.ResizeObserver) { this.ro = new ResizeObserver(stileKopieren); this.ro.observe(ta); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(stileKopieren);

    var timer = null, version = 0;
    this.version = 0;
    function zeichne() {
      var text = ta.value;
      var meld = self.ergebnis && self.ergebnis.text === text ? self.ergebnis.meldungen : [];
      spiegel.innerHTML = markiere(text, meld) + (text.slice(-1) === '\n' ? '​' : '');
      spiegel.scrollTop = ta.scrollTop;
    }
    this.zeichne = zeichne;

    function optionen() {
      var o = typeof e.optionen === 'function' ? e.optionen() : (e.optionen || {});
      var kopie = {}; for (var k in o) kopie[k] = o[k];
      var erlaubt = (kopie.erlaubt || []).slice();
      self.namen.forEach(function (n) { erlaubt.push(n); });
      if (e.erlaubteNamen) erlaubt = erlaubt.concat(e.erlaubteNamen() || []);
      kopie.erlaubt = erlaubt;
      return kopie;
    }

    this.pruefeJetzt = function () {
      var text = ta.value, v = ++version;
      return lektor.pruefe(text, optionen()).then(function (r) {
        if (v !== version) return self.ergebnis; // veraltet
        r.text = text;
        r.meldungen.forEach(function (m) { m.original = text.slice(m.von, m.bis); });
        self.ergebnis = r;
        zeichne();
        if (e.beiErgebnis) e.beiErgebnis(r);
        return r;
      });
    };

    this.beiEingabe = function () {
      self.blase.hidden = true;
      if (self.ergebnis) self.ergebnis = Object.assign({}, self.ergebnis, { veraltet: true });
      zeichne();
      if (e.beiTippen) e.beiTippen();
      clearTimeout(timer);
      timer = setTimeout(self.pruefeJetzt, e.verzoegerung || 450);
    };
    ta.addEventListener('input', this.beiEingabe);
    ta.addEventListener('scroll', function () { spiegel.scrollTop = ta.scrollTop; });

    function meldungBei(pos) {
      if (!self.ergebnis || self.ergebnis.text !== ta.value) return null;
      var treffer = self.ergebnis.meldungen.filter(function (m) { return !m.allgemein && pos >= m.von && pos <= m.bis && m.bis > m.von; });
      treffer.sort(function (a, b) { return (a.stufe === 'fehler' ? 0 : 1) - (b.stufe === 'fehler' ? 0 : 1); });
      return treffer[0] || null;
    }
    function caret() {
      if (ta.selectionStart !== ta.selectionEnd) { self.blase.hidden = true; return; }
      var m = meldungBei(ta.selectionStart);
      if (m) self.zeige(m.id, true); else self.blase.hidden = true;
    }
    ta.addEventListener('click', caret);
    ta.addEventListener('keyup', function (ev) {
      if (/^Arrow|Home|End/.test(ev.key)) caret();
      if (ev.key === 'Escape') self.blase.hidden = true;
    });
    document.addEventListener('mousedown', function (ev) {
      if (!rahmen.contains(ev.target)) self.blase.hidden = true;
    });
  }

  Feld.prototype.ersetze = function (m, neu) {
    var ta = this.ta, text = ta.value;
    if (text.slice(m.von, m.bis) !== m.original) return false;
    ta.value = text.slice(0, m.von) + neu + text.slice(m.bis);
    var p = m.von + neu.length;
    ta.focus(); ta.setSelectionRange(p, p);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  };

  Feld.prototype.zeige = function (id, ohneFokus) {
    var self = this, r = this.ergebnis;
    if (!r) return;
    var m = r.meldungen.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    var b = this.blase;
    var html = '<div class="lk-titel">' + (m.stufe === 'fehler' ? 'Fehler' : 'Hinweis') + '</div><p>' + esc(m.text) + '</p>';
    var knoepfe = [];
    (m.vorschlaege || []).forEach(function (v) { knoepfe.push({ t: v, f: function () { self.ersetze(m, v); } }); });
    if (m.ersatz && !(m.vorschlaege || []).length) knoepfe.push({ t: 'Korrigieren', f: function () { self.ersetze(m, m.ersatz); } });
    html += '<div class="lk-knoepfe"></div>';
    b.innerHTML = html;
    var box = b.querySelector('.lk-knoepfe');
    function knopf(t, f, leise) {
      var k = document.createElement('button'); k.type = 'button'; k.className = 'lk-knopf' + (leise ? ' lk-leise' : ''); k.textContent = t;
      k.addEventListener('click', function (ev) { ev.preventDefault(); f(); });
      box.appendChild(k); return k;
    }
    knoepfe.forEach(function (k) { knopf(k.t, k.f); });
    if (m.art === 'rechtschreibung' && m.wort) {
      var mehr = knopf('Weitere Vorschläge', function () {
        mehr.textContent = 'Suche …'; mehr.disabled = true;
        self.lektor.vorschlaege(m.wort).then(function (liste) {
          mehr.remove();
          var neu = liste.filter(function (v) { return (m.vorschlaege || []).indexOf(v) === -1; });
          if (!neu.length && !(m.vorschlaege || []).length) { var p = document.createElement('p'); p.className = 'lk-leise'; p.textContent = 'Keine Vorschläge gefunden. Versuch es anders zu schreiben.'; box.appendChild(p); }
          neu.forEach(function (v) { knopf(v, function () { self.ersetze(m, v); }); });
        });
      }, true);
      if (m.name && this.e.beiName) {
        knopf('Das ist ein Name', function () {
          self.namen.add(m.wort);
          self.e.beiName(m.wort);
          self.blase.hidden = true;
          self.pruefeJetzt();
        }, true);
      }
    }
    // Position: unter der Markierung
    this.zeichne();
    var span = this.spiegel.querySelector('[data-id="' + id + '"]');
    var top = 0, left = 0;
    if (span) {
      top = span.offsetTop + span.offsetHeight - this.ta.scrollTop + this.spiegel.offsetTop + 6;
      left = span.offsetLeft + this.spiegel.offsetLeft;
    } else {
      top = this.ta.offsetTop + this.ta.offsetHeight + 6;
    }
    b.hidden = false;
    var maxLeft = this.rahmen.clientWidth - b.offsetWidth - 4;
    b.style.left = Math.max(0, Math.min(left, maxLeft)) + 'px';
    b.style.top = top + 'px';
    if (!ohneFokus && span) {
      this.ta.focus();
      this.ta.setSelectionRange(m.von, m.bis);
    }
  };

  Feld.prototype.namenErlauben = function (liste) {
    var self = this; (liste || []).forEach(function (n) { self.namen.add(n); });
  };

  Feld.prototype.zerstoere = function () {
    if (this.ro) this.ro.disconnect();
    this.ta.removeEventListener('input', this.beiEingabe);
    this.rahmen.parentNode.insertBefore(this.ta, this.rahmen);
    this.rahmen.remove();
  };

  global.Lektor = { start: start, markiere: markiere, esc: esc };
})(window);
