/* AL-Writer – Schreibmaschinen-Editor: Blaetter, Markierungen, Tipps beim Darueberfahren */
(function () {
  'use strict';
  var W = window.W, T = W.text;
  var E = W.editor = {};

  var doc = null;
  var felder = [];          // [{art:'titel'|'text', i, ta, sp, wrap, wert}]
  var marken = [];          // [{id, modul, feld:'titel'|'text', von, bis, klasse, ...}]
  var markenNr = 0;
  var tippt = false, tippTimer = null, letztesFeld = null;
  var stapel, tisch;
  var hoerer = { text: [], speichern: [] };

  E.beiAenderung = function (fn) { hoerer.text.push(fn); };
  E.dokument = function () { return doc; };
  E.text = function () { return doc ? doc.blaetter.join('\n') : ''; };
  E.titel = function () { return doc ? doc.titel : ''; };
  E.marken = function () { return marken; };

  function blattStart(i) {
    var s = 0;
    for (var k = 0; k < i; k++) s += doc.blaetter[k].length + 1;
    return s;
  }
  E.blattStart = blattStart;

  // ---------- Aufbau ----------
  E.oeffne = function (d) {
    doc = d;
    marken = [];
    stapel = W.$('#papierstapel'); tisch = W.$('#tisch');
    baue();
    var t = felder.filter(function (f) { return f.art === 'text'; });
    var ziel = doc.titel ? t[t.length - 1] : felder[0];
    ziel.ta.focus();
    var n = ziel.ta.value.length; ziel.ta.setSelectionRange(n, n);
    letztesFeld = ziel;
    if (ziel.art === 'text' && n) setTimeout(function () { zentriere(ziel, true); }, 30);
  };

  function baue() {
    stapel.innerHTML = '';
    felder = [];
    doc.blaetter.forEach(function (txt, i) {
      var blatt = W.el('div', { class: 'blatt', 'data-blatt': i });
      if (i === 0) {
        var ft = neuesFeld('titel', 0, doc.titel, 'Titel');
        blatt.appendChild(ft.wrap);
      }
      var f = neuesFeld('text', i, txt, i === 0 ? 'Hier schreiben …' : '');
      blatt.appendChild(f.wrap);
      blatt.appendChild(W.el('span', { class: 'blatt-nr' }, 'Seite ' + (i + 1)));
      if (i > 0) {
        var weg = W.el('button', { class: 'blatt-loeschen', title: 'Diese Seite mit der vorherigen zusammenfügen' }, 'Seitenumbruch entfernen');
        weg.addEventListener('click', function () { zusammenfuegen(i); });
        blatt.appendChild(weg);
      }
      stapel.appendChild(blatt);
    });
    felder.forEach(groesse);
    zeichne();
  }

  function neuesFeld(art, i, wert, platzhalter) {
    var wrap = W.el('div', { class: 'feld feld-' + art });
    var sp = W.el('div', { class: 'spiegel', 'aria-hidden': 'true' });
    var ta = W.el('textarea', { spellcheck: 'false', autocapitalize: 'sentences', autocomplete: 'off', 'aria-label': art === 'titel' ? 'Titel' : 'Text Seite ' + (i + 1), placeholder: platzhalter || '', rows: 1 });
    ta.value = wert || '';
    wrap.appendChild(sp); wrap.appendChild(ta);
    var f = { art: art, i: i, ta: ta, sp: sp, wrap: wrap, wert: ta.value };
    ta.addEventListener('input', function () { beiEingabe(f); });
    ta.addEventListener('keydown', function (e) { beiTaste(f, e); });
    ta.addEventListener('focus', function () { letztesFeld = f; zeichne(); });
    ta.addEventListener('blur', function () { tippt = false; zeichne(); });
    ta.addEventListener('click', function () { tippt = false; zeichne(); });
    ta.addEventListener('keyup', function (e) { if (/^(Arrow|Home|End|Page)/.test(e.key)) zeichne(); });
    felder.push(f);
    return f;
  }

  function groesse(f) {
    var y = tisch.scrollTop;
    f.ta.style.height = 'auto';
    f.ta.style.height = f.ta.scrollHeight + 'px';
    tisch.scrollTop = y;
  }
  E.alleGroessen = function () { felder.forEach(groesse); zeichne(); };

  // ---------- Eingabe ----------
  function beiEingabe(f) {
    var alt = f.wert, neu = f.ta.value;
    if (f.art === 'titel' && /\n/.test(neu)) { neu = neu.replace(/\n/g, ' '); f.ta.value = neu; }
    // Aenderungsbereich bestimmen und Markierungen verschieben
    var p = 0, maxP = Math.min(alt.length, neu.length);
    while (p < maxP && alt.charCodeAt(p) === neu.charCodeAt(p)) p++;
    var s = 0;
    while (s < maxP - p && alt.charCodeAt(alt.length - 1 - s) === neu.charCodeAt(neu.length - 1 - s)) s++;
    var basis = f.art === 'text' ? blattStart(f.i) : 0;
    var vonAlt = basis + p, bisAlt = basis + alt.length - s, delta = neu.length - alt.length;
    var eingefuegt = neu.slice(p, neu.length - s);
    var buchstabe = /[A-Za-zÀ-ÖØ-öø-ÿß'’-]/;
    marken = marken.filter(function (m) {
      if (m.feld !== f.art) return true;
      if (m.bis < vonAlt || (m.bis === vonAlt && !(eingefuegt && buchstabe.test(eingefuegt.charAt(0))))) return true;
      if (m.von > bisAlt || (m.von === bisAlt && !(eingefuegt && buchstabe.test(eingefuegt.charAt(eingefuegt.length - 1))))) {
        if (m.von === bisAlt && bisAlt === vonAlt && !eingefuegt) return false;
        m.von += delta; m.bis += delta; return true;
      }
      if (m.zaehlt) { m.durchLoesung = loesungLaeuft; entfernte.push(m); }
      return false;
    });
    f.wert = neu;
    if (f.art === 'titel') doc.titel = neu; else doc.blaetter[f.i] = neu;
    groesse(f);
    tippt = true;
    clearTimeout(tippTimer);
    tippTimer = setTimeout(function () { tippt = false; zeichne(); }, 1600);
    zeichne();
    if (f.art === 'text' && W.speicher.einstellungen().mitte) zentriere(f);
    verstecke();
    hoerer.text.forEach(function (fn) { fn(f.art); });
  }

  function beiTaste(f, e) {
    if (f.art === 'titel' && e.key === 'Enter') {
      e.preventDefault();
      var t0 = felder.filter(function (x) { return x.art === 'text'; })[0];
      t0.ta.focus(); t0.ta.setSelectionRange(0, 0);
      return;
    }
    if (f.art === 'text' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); E.neueSeite(); return; }
    if (f.art === 'text' && e.key === 'Backspace' && f.i > 0 && f.ta.selectionStart === 0 && f.ta.selectionEnd === 0) {
      e.preventDefault(); zusammenfuegen(f.i); return;
    }
    if (e.key === 'Escape') verstecke(true);
  }

  // ---------- Seiten ----------
  E.neueSeite = function () {
    var f = letztesFeld && letztesFeld.art === 'text' ? letztesFeld : felder[felder.length - 1];
    var pos = document.activeElement === f.ta ? f.ta.selectionStart : f.ta.value.length;
    var vorher = f.ta.value.slice(0, pos).replace(/\n+$/, ''), nachher = f.ta.value.slice(pos).replace(/^\n+/, '');
    doc.blaetter.splice(f.i, 1, vorher, nachher);
    marken = [];
    baue();
    var neu = felder.filter(function (x) { return x.art === 'text' && x.i === f.i + 1; })[0];
    neu.ta.focus(); neu.ta.setSelectionRange(0, 0);
    neu.wrap.scrollIntoView({ block: 'center' });
    hoerer.text.forEach(function (fn) { fn('text'); });
  };
  function zusammenfuegen(i) {
    if (i < 1) return;
    var vorne = doc.blaetter[i - 1], hinten = doc.blaetter[i];
    var verbinder = vorne && hinten && !/\n$/.test(vorne) ? '\n' : '';
    doc.blaetter.splice(i - 1, 2, vorne + verbinder + hinten);
    marken = [];
    baue();
    var f = felder.filter(function (x) { return x.art === 'text' && x.i === i - 1; })[0];
    var pos = vorne.length + verbinder.length;
    f.ta.focus(); f.ta.setSelectionRange(pos, pos);
    zentriere(f, true);
    hoerer.text.forEach(function (fn) { fn('text'); });
  }

  // ---------- Schreibmaschinen-Modus: aktuelle Zeile in der Mitte ----------
  function caretRect(f, pos) {
    var m = W.el('div', { class: 'spiegel' });
    m.style.visibility = 'hidden'; m.style.color = 'transparent';
    m.textContent = f.ta.value.slice(0, pos);
    var mark = W.el('span', null, '|');
    m.appendChild(mark);
    f.wrap.appendChild(m);
    var r = mark.getBoundingClientRect();
    m.remove();
    return r;
  }
  function zentriere(f, sofort) {
    if (!f || f.art !== 'text') return;
    var r = caretRect(f, f.ta.selectionStart);
    var tr = tisch.getBoundingClientRect();
    var ziel = tr.top + tisch.clientHeight * 0.42;
    var diff = r.top - ziel;
    if (sofort || Math.abs(diff) > r.height * 0.6) tisch.scrollTop += diff;
  }

  // ---------- Markierungen ----------
  /* Ein Modul setzt seine Markierungen (ersetzt die alten dieses Moduls) */
  /* Fuer «Fehler selbst finden» (A24): Fehler-Markierungen, die durch eine Eingabe verschwinden */
  var entfernte = [], loesungLaeuft = false;
  E.nimmEntfernte = function (modul) {
    var r = entfernte.filter(function (m) { return m.modul === modul; });
    entfernte = entfernte.filter(function (m) { return m.modul !== modul; });
    return r;
  };
  E.setzeMarken = function (modul, liste) {
    marken = marken.filter(function (m) { return m.modul !== modul; });
    var t = E.text();
    (liste || []).forEach(function (m) {
      if (!(m.bis > m.von)) return;
      m.modul = modul; m.feld = m.feld || 'text'; m.id = 'm' + (++markenNr);
      if (m.feld === 'text') { m.orig = t.slice(m.von, m.bis); m.zaehlt = m.klasse === 'm-fehler' || m.klasse === 'm-regel'; }
      marken.push(m);
    });
    zeichne();
  };
  E.markeNachId = function (id) { for (var i = 0; i < marken.length; i++) if (marken[i].id === id) return marken[i]; return null; };

  /* Der Satz, an dem gerade geschrieben wird, bleibt ohne Markierungen:
     beim Tippen immer, sonst solange der Cursor am Ende des Satzes steht. */
  function aktuellerSatz(f) {
    if (document.activeElement !== f.ta) return null;
    var v = f.ta.value, c = f.ta.selectionStart, a = c, b = c;
    while (a > 0 && !/[.!?\n]/.test(v.charAt(a - 1))) a--;
    while (b < v.length && !/[.!?\n]/.test(v.charAt(b))) b++;
    var amEnde = !/\S/.test(v.slice(c, b));
    if (!tippt && !amEnde) return null;
    return { von: a, bis: b + 1 };
  }

  var zeichneGeplant = false;
  function zeichne() {
    if (zeichneGeplant) return;
    zeichneGeplant = true;
    requestAnimationFrame(function () { zeichneGeplant = false; zeichneJetzt(); });
  }
  E.zeichne = zeichne;
  function zeichneJetzt() {
    if (!doc) return;
    felder.forEach(function (f) {
      var basis = f.art === 'text' ? blattStart(f.i) : 0, len = f.ta.value.length;
      var still = aktuellerSatz(f);
      var lokal = [];
      marken.forEach(function (m) {
        if (m.feld !== f.art) return;
        var von = m.von - basis, bis = m.bis - basis;
        if (bis <= 0 || von >= len) return;
        von = Math.max(0, von); bis = Math.min(len, bis);
        if (still && !m.immer && bis > still.von && von < still.bis) return;
        lokal.push({ von: von, bis: bis, m: m });
      });
      f.sp.innerHTML = spiegelHtml(f.ta.value, lokal);
    });
  }
  function spiegelHtml(text, lokal) {
    if (!lokal.length) return W.esc(text) + '​';
    var grenzen = [0, text.length];
    lokal.forEach(function (x) { grenzen.push(x.von, x.bis); });
    grenzen = grenzen.filter(function (g, i, a) { return a.indexOf(g) === i; }).sort(function (a, b) { return a - b; });
    var html = '';
    for (var k = 0; k < grenzen.length - 1; k++) {
      var a = grenzen[k], b = grenzen[k + 1], stueck = text.slice(a, b);
      var drin = lokal.filter(function (x) { return x.von <= a && x.bis >= b; });
      if (!drin.length) { html += W.esc(stueck); continue; }
      var kl = {}, ids = [];
      drin.forEach(function (x) { kl[x.m.klasse || 'm-hinweis'] = 1; if (!x.m.still) ids.push(x.m.id); });
      html += '<span class="' + Object.keys(kl).join(' ') + '"' + (ids.length ? ' data-m="' + ids.join(' ') + '"' : '') + '>' + W.esc(stueck) + '</span>';
    }
    return html + '​';
  }

  // ---------- Text ersetzen (mit Rueckgaengig) ----------
  E.ersetze = function (feldArt, von, bis, neu) {
    var f = null, basis = 0;
    if (feldArt === 'titel') f = felder[0];
    else {
      for (var i = doc.blaetter.length - 1; i >= 0; i--) { if (von >= blattStart(i)) { basis = blattStart(i); f = felder.filter(function (x) { return x.art === 'text' && x.i === i; })[0]; break; } }
    }
    if (!f) return;
    f.ta.focus();
    f.ta.setSelectionRange(von - basis, bis - basis);
    var ok = false;
    loesungLaeuft = true;
    try { ok = document.execCommand('insertText', false, neu); } catch (e) { ok = false; }
    if (!ok) {
      var v = f.ta.value;
      f.ta.value = v.slice(0, von - basis) + neu + v.slice(bis - basis);
      f.ta.setSelectionRange(von - basis + neu.length, von - basis + neu.length);
      f.ta.dispatchEvent(new Event('input'));
    }
    loesungLaeuft = false;
    tippt = false;
    zeichne();
  };

  /* Stelle im Text zeigen (z. B. aus der Checkliste) */
  var fundTimer = null;
  E.zeigeBereiche = function (bereiche, feldArt) {
    E.setzeMarken('_fund', bereiche.map(function (b) { return { feld: b.feld || feldArt || 'text', von: b.von, bis: b.bis, klasse: 'm-fund', still: true, immer: true }; }));
    clearTimeout(fundTimer);
    fundTimer = setTimeout(function () { E.setzeMarken('_fund', []); }, 5000);
    if (!bereiche.length) return;
    var b = bereiche[0];
    var f = b.feld === 'titel' ? felder[0] : null, basis = 0;
    if (!f) for (var i = doc.blaetter.length - 1; i >= 0; i--) { if (b.von >= blattStart(i)) { basis = blattStart(i); f = felder.filter(function (x) { return x.art === 'text' && x.i === i; })[0]; break; } }
    if (!f) return;
    var r = caretRect(f, b.von - basis), tr = tisch.getBoundingClientRect();
    tisch.scrollTop += r.top - (tr.top + tisch.clientHeight * 0.35);
  };

  // ---------- Tipps beim Darueberfahren ----------
  var tippEl, offenFuer = '', versteckTimer = null, zuletzt = null;
  function trefferBei(x, y) {
    for (var k = 0; k < felder.length; k++) {
      var f = felder[k];
      var wr = f.wrap.getBoundingClientRect();
      if (y < wr.top - 4 || y > wr.bottom + 4) continue;
      var spans = f.sp.querySelectorAll('span[data-m]');
      for (var i = 0; i < spans.length; i++) {
        var rects = spans[i].getClientRects();
        for (var j = 0; j < rects.length; j++) {
          var r = rects[j];
          if (x >= r.left - 1 && x <= r.right + 1 && y >= r.top - 2 && y <= r.bottom + 2) return { span: spans[i], rect: r, ids: spans[i].getAttribute('data-m') };
        }
      }
    }
    return null;
  }
  function pruefeZeiger(x, y) {
    var t = trefferBei(x, y);
    if (t) {
      clearTimeout(versteckTimer);
      if (offenFuer !== t.ids) {
        offenFuer = t.ids;
        var ms = t.ids.split(' ').map(E.markeNachId).filter(Boolean);
        W.module.zeigeTipp(ms, t.rect);
      }
    } else if (offenFuer && !tippEl.matches(':hover')) {
      clearTimeout(versteckTimer);
      versteckTimer = setTimeout(function () { verstecke(); }, 450);
    }
  }
  function verstecke(sofort) {
    if (!tippEl) return;
    if (!sofort && tippEl.matches(':hover')) return;
    tippEl.hidden = true; offenFuer = '';
  }
  E.versteckeTipp = function () { verstecke(true); };

  E.start = function () {
    tippEl = W.$('#tipp');
    tisch = W.$('#tisch');
    var geplant = false;
    tisch.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      zuletzt = e;
      if (geplant) return; geplant = true;
      requestAnimationFrame(function () { geplant = false; pruefeZeiger(zuletzt.clientX, zuletzt.clientY); });
    });
    tisch.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'mouse') return;   // Finger und Stift: Antippen zeigt den Tipp
      var x = e.clientX, y = e.clientY;
      setTimeout(function () { offenFuer = ''; pruefeZeiger(x, y); }, 30);
    });
    tisch.addEventListener('pointerleave', function () { clearTimeout(versteckTimer); versteckTimer = setTimeout(function () { verstecke(); }, 450); });
    tippEl.addEventListener('pointerleave', function () { clearTimeout(versteckTimer); versteckTimer = setTimeout(function () { verstecke(); }, 450); });
    tippEl.addEventListener('pointerenter', function () { clearTimeout(versteckTimer); });
    tisch.addEventListener('scroll', function () { verstecke(true); });
    window.addEventListener('resize', W.entprellt(function () { if (doc) E.alleGroessen(); }, 150));
  };

  E.fokus = function () { (letztesFeld || felder[felder.length - 1]).ta.focus(); };
  E.befehl = function (b) {
    var f = letztesFeld || felder[felder.length - 1];
    f.ta.focus();
    try { document.execCommand(b); } catch (e) {}
  };
})();
