/* AL-Writer – Schreibkarten: Freischalten, Kartenbrett, Karte auf dem Tisch, Würfel.
   Die Karten (Texte, Bedingungen, Bilder) sind verschlüsselt in der App (window.SCHREIBKARTEN_GESCHUETZT, app/schreibkarten/karten-geschuetzt.js).
   Die Lehrperson schaltet sie einmal frei: mit ihrem Passwort auf diesem Gerät oder über die Lehrer-App beim Verbinden.
   Gespeichert wird nur der abgeleitete Schlüssel, nie das Passwort. Ohne Freischaltung sind die Karten ausgegraut.
   Die Checkliste ist in module/schreibkarten.js. */
(function () {
  'use strict';
  var W = window.W, SK = W.schreibkarten = W.schreibkarten || {};
  var G = window.SCHREIBKARTEN_GESCHUETZT || null, BILDER = null, LS = 'alwriter.schreibkarten.schluessel';
  var SCHLOSS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  SK.schloss = SCHLOSS;

  // ---------------- Freischalten ----------------
  function bytes(b64) { var s = atob(b64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function b64(u) { var s = '', a = new Uint8Array(u); for (var i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
  SK.vorhanden = function () { return !!G; };
  SK.frei = function () { return !!BILDER; };
  /* Schlüssel aus dem Passwort (PBKDF2-SHA256, gleich wie in der Lehrer-App) */
  SK.schluesselAus = function (pw, salz, runden) {
    var c = crypto.subtle;
    return c.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return c.deriveBits({ name: 'PBKDF2', salt: bytes(salz), iterations: runden, hash: 'SHA-256' }, k, 256);
    }).then(b64);
  };
  /* Karten mit einem Schlüssel öffnen. true, wenn es geklappt hat. */
  SK.oeffne = function (roh) {
    if (!G || !roh) return Promise.resolve(false);
    if (BILDER) return Promise.resolve(true);
    return crypto.subtle.importKey('raw', bytes(roh), 'AES-GCM', false, ['decrypt']).then(function (k) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(G.iv) }, k, bytes(G.daten));
    }).then(function (buf) {
      var j = JSON.parse(new TextDecoder().decode(buf));
      W.daten.schreibkarten = j.karten; BILDER = j.bilder;
      try { localStorage.setItem(LS, roh); } catch (e) {}
      SK.zeigeTisch(); W.module.allePruefen(true);
      return true;
    }).catch(function () { return false; });
  };
  SK.mitPasswort = function (pw) { return G ? SK.schluesselAus(pw, G.salz, G.runden).then(SK.oeffne) : Promise.resolve(false); };
  /* Die Lehrperson hat die Karten wieder gesperrt */
  SK.sperren = function () {
    try { localStorage.removeItem(LS); } catch (e) {}
    if (!BILDER) return;
    BILDER = null; W.daten.schreibkarten = [];
    schliesseBrett(); SK.zeigeTisch(); W.module.allePruefen(true);
  };
  /* Fenster für das Passwort der Lehrperson. danach() läuft, wenn es geklappt hat. */
  SK.freischalten = function (danach) {
    var dl = W.dialog('<h2>Schreibkarten freischalten</h2><p>Die Schreibkarten schaltet deine Lehrperson frei. Sie gibt hier einmal ihr Passwort ein. Oder die Karten kommen beim nächsten Verbinden mit der Lehrer-App.</p>' +
      '<p><input type="password" id="sk-pw" autocomplete="off" placeholder="Passwort der Lehrperson" aria-label="Passwort der Lehrperson"></p><p id="sk-pw-info" class="klein-grau" aria-live="polite"></p>',
      [{ text: 'Abbrechen', leise: true }, { text: 'Freischalten', fn: function (d) { pruefe(d); return false; } }],
      function (d) { var f = W.$('#sk-pw', d); f.focus(); f.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); pruefe(d); } }); });
    var laeuft = false;
    function pruefe(d) {
      var f = W.$('#sk-pw', d), info = W.$('#sk-pw-info', d);
      if (laeuft || !f.value) return;
      laeuft = true; info.textContent = 'Einen Moment …';
      SK.mitPasswort(f.value).then(function (ok) {
        laeuft = false;
        if (!ok) { info.textContent = 'Das Passwort stimmt nicht.'; f.select(); return; }
        dl.zu(); W.meldung('Die Schreibkarten sind freigeschaltet.');
        if (danach) setTimeout(danach, 50);
      });
    }
  };
  if (G) { var gespeichert = null; try { gespeichert = localStorage.getItem(LS); } catch (e) {} if (gespeichert) SK.oeffne(gespeichert); }

  SK.verfuegbar = function () { return !!(BILDER && BILDER.length && SK.alle && SK.alle().length && W.module.nachId.schreibkarte && W.module.erlaubt('schreibkarte')); };
  SK.bild = function (nr) { return BILDER && BILDER[nr - 1] ? BILDER[nr - 1].b : ''; };
  SK.farbe = function (nr) { return BILDER && BILDER[nr - 1] ? BILDER[nr - 1].f : '#888'; };
  function doc() { return W.app && W.app.doc(); }
  function zufall(n) { var a = new Uint32Array(1); (window.crypto || window.msCrypto).getRandomValues(a); return 1 + a[0] % n; }

  /* Aus «Was schreibst du?»: Checkliste einschalten und das Brett zeigen */
  SK.starten = function () {
    var d = doc(); if (!d || !SK.verfuegbar()) return;
    W.module.schalte('schreibkarte', true);
    SK.brett();
  };

  // ---------------- Würfel ----------------
  var AUGEN = { 1: [[50, 50]], 2: [[29, 29], [71, 71]], 3: [[27, 27], [50, 50], [73, 73]], 4: [[29, 29], [71, 29], [29, 71], [71, 71]],
    5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[29, 25], [71, 25], [29, 50], [71, 50], [29, 75], [71, 75]] };
  function wuerfelSvg(n) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="skwg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2304f"/><stop offset="1" stop-color="#a50d27"/></linearGradient></defs>' +
      '<rect x="5" y="5" width="90" height="90" rx="20" fill="url(#skwg)" stroke="#7d0a1d" stroke-width="3"/>' +
      (n ? AUGEN[n].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="#fff"/>'; }).join('')
        : '<text x="50" y="66" text-anchor="middle" font-size="48" font-weight="700" fill="#fff" font-family="Atkinson Hyperlegible, Arial">?</text>') + '</svg>';
  }
  function wurfText(karte, wurf) {
    var e = SK.wurfErgebnis(karte, wurf);
    if (e) return karte.wuerfel === 2 ? e.text : (karte.wahl ? wurf[0] + ': ' + e.wert : '');
    if (karte.wuerfel === 2 && wurf && (wurf[0] || wurf[1])) return 'Würfle auch den anderen Würfel.';
    return karte.wuerfel === 2 ? 'Klicke auf beide Würfel.' : 'Klicke auf den Würfel.';
  }
  function wuerfle(i, knopf) {
    var d = doc(); if (!d || !d.schreibkarte || knopf.classList.contains('rollt')) return;
    var s = d.schreibkarte; s.wurf = s.wurf || [];
    knopf.classList.add('rollt');
    var n = 0, t = setInterval(function () {
      knopf.innerHTML = wuerfelSvg(zufall(6));
      if (++n < 10) return;
      clearInterval(t);
      s.wurf[i] = zufall(6);
      knopf.innerHTML = wuerfelSvg(s.wurf[i]);
      knopf.setAttribute('aria-label', 'Würfel: ' + s.wurf[i] + '. Klicken, um neu zu würfeln');
      knopf.classList.remove('rollt');
      W.speicher.speichere(d);
      var txt = W.$('#sk-tisch .sk-wurf-text'); if (txt) txt.textContent = wurfText(SK.vonDoc(d), s.wurf);
      W.module.allePruefen(true);
    }, 65);
  }

  // ---------------- Karte auf dem Tisch ----------------
  SK.zeigeTisch = function (vonRect) {
    var box = W.$('#sk-tisch');
    if (!box) {
      box = W.el('div', { id: 'sk-tisch', class: 'sk-tisch', 'aria-label': 'Meine Schreibkarte' });
      W.$('#schreiben').appendChild(box);
      if (window.ResizeObserver) { var ro = new ResizeObserver(platziere); ro.observe(W.$('#tisch')); ro.observe(W.$('#papierstapel')); }
      window.addEventListener('resize', platziere);
    }
    var d = doc(), karte = d && W.module.istAktiv('schreibkarte') ? SK.vonDoc(d) : null;
    if (!karte || !SK.verfuegbar()) { box.hidden = true; box.innerHTML = ''; return; }
    var wurf = SK.wurf(d);
    box.hidden = false;
    var w = '';
    if (karte.wuerfel) {
      w = '<div class="sk-wuerfel-spalte"><p class="sk-wurf-text" aria-live="polite">' + W.esc(wurfText(karte, wurf)) + '</p><div class="sk-wuerfel-reihe">';
      for (var i = 0; i < karte.wuerfel; i++) w += '<button class="sk-wuerfel" data-i="' + i + '" aria-label="' + (wurf[i] ? 'Würfel: ' + wurf[i] + '. Klicken, um neu zu würfeln' : 'Würfeln') + '" title="Würfeln">' + wuerfelSvg(wurf[i]) + '</button>';
      w += '</div></div>';
    }
    box.innerHTML = w + '<button class="sk-tisch-karte" style="--f:' + SK.farbe(karte.nr) + '" title="Karte gross ansehen"><img alt="Schreibkarte ' + karte.nr + ': ' + W.esc(karte.text) + '" src="' + SK.bild(karte.nr) + '"></button>';
    W.$$('.sk-wuerfel', box).forEach(function (b) { b.addEventListener('click', function () { wuerfle(+b.getAttribute('data-i'), b); }); });
    W.$('.sk-tisch-karte', box).addEventListener('click', SK.ansehen);
    platziere();
    if (vonRect) flug(vonRect, W.$('.sk-tisch-karte', box));
  };
  function platziere() {
    var box = W.$('#sk-tisch'), tisch = W.$('#tisch');
    if (!box || box.hidden || W.$('#schreiben').hidden || !tisch) return;
    var t = tisch.getBoundingClientRect(), blatt = W.$('#papierstapel > *');
    var p = blatt ? blatt.getBoundingClientRect() : { right: t.left + t.width / 2 };
    var balken = tisch.offsetWidth - tisch.clientWidth;
    var frei = t.right - balken - p.right - 24;
    var g = Math.round(Math.max(110, Math.min(200, frei - (box.querySelector('.sk-wuerfel-spalte') ? 64 : 0))));
    box.style.setProperty('--sk-g', g + 'px');
    box.style.right = Math.max(8, window.innerWidth - t.right + balken + 12) + 'px';
    box.style.bottom = '14px';
    box.classList.toggle('eng', frei < g);
  }
  SK.platziere = platziere;
  function flug(von, ziel) {
    ziel.style.visibility = 'hidden';
    var z = ziel.getBoundingClientRect();
    var img = W.el('img', { class: 'sk-flug', alt: '', src: W.$('img', ziel).src });
    img.style.cssText = 'left:' + von.left + 'px;top:' + von.top + 'px;width:' + von.width + 'px;height:' + von.height + 'px';
    document.body.appendChild(img);
    img.getBoundingClientRect();
    img.style.cssText = 'left:' + z.left + 'px;top:' + z.top + 'px;width:' + z.width + 'px;height:' + z.height + 'px;transform:rotate(-2deg)';
    var fertig = false;
    function ende() { if (fertig) return; fertig = true; img.remove(); ziel.style.visibility = ''; }
    img.addEventListener('transitionend', ende); setTimeout(ende, 900);
  }

  // ---------------- Grosse Ansicht ----------------
  /* knoepfe: [{text, art:'gruen'|'rot'|'', fn}] */
  function zoom(nr, vonEl, knoepfe, eltern, hinweis) {
    var karte = SK.karte(nr);
    if (hinweis == null) hinweis = karte.wuerfel ? 'Für diese Karte brauchst du ' + (karte.wuerfel === 2 ? 'zwei Würfel' : 'einen Würfel') + '. Er liegt dann neben der Karte.' : '';
    var z = W.el('div', { class: 'sk-zoom', role: 'dialog', 'aria-label': 'Schreibkarte ' + nr });
    z.innerHTML = '<div class="sk-zoom-karte"><img alt="Schreibkarte ' + nr + ': ' + W.esc(karte.text) + '" src="' + SK.bild(nr) + '"></div>' +
      (hinweis ? '<p class="sk-zoom-hinweis">' + W.esc(hinweis) + '</p>' : '') +
      '<div class="sk-zoom-knoepfe"></div>';
    var leiste = W.$('.sk-zoom-knoepfe', z);
    (eltern || document.body).appendChild(z);
    var kz = W.$('.sk-zoom-karte', z), von = vonEl ? vonEl.getBoundingClientRect() : null;
    function zu(zurueck) {
      document.removeEventListener('keydown', taste, true);
      if (zurueck && von) {
        var r = kz.getBoundingClientRect();
        kz.style.transform = 'translate(' + (von.left - r.left) + 'px,' + (von.top - r.top) + 'px) scale(' + von.width / r.width + ')';
        z.classList.add('weg');
        setTimeout(function () { z.remove(); }, 260);
      } else z.remove();
    }
    knoepfe.forEach(function (k) {
      var b = W.el('button', { class: 'sk-knopf ' + (k.art || '') }, W.esc(k.text));
      b.addEventListener('click', function (e) { e.stopPropagation(); var r = kz.getBoundingClientRect(); zu(k.zurueck); if (k.fn) k.fn(r); });
      leiste.appendChild(b);
    });
    z.addEventListener('click', function (e) { if (e.target === z) zu(true); });
    function taste(e) { if (e.key === 'Escape') { e.stopPropagation(); zu(true); } }
    document.addEventListener('keydown', taste, true);
    if (von) {
      var r = kz.getBoundingClientRect();
      kz.style.transition = 'none';
      kz.style.transform = 'translate(' + (von.left - r.left) + 'px,' + (von.top - r.top) + 'px) scale(' + von.width / r.width + ')';
      kz.getBoundingClientRect();
      kz.style.transition = '';
      kz.style.transform = '';
    }
    var letzter = leiste.lastChild; if (letzter) letzter.focus();
    return z;
  }
  /* Karte auf dem Tisch gross ansehen */
  SK.ansehen = function () {
    var d = doc(), karte = SK.vonDoc(d); if (!karte) { SK.brett(); return; }
    var e = SK.wurfErgebnis(karte, SK.wurf(d));
    zoom(karte.nr, W.$('#sk-tisch .sk-tisch-karte'), [
      { text: 'Zurück aufs Brett', art: 'rot', fn: function () { SK.zuruecklegen(); } },
      { text: 'Weiterschreiben', art: 'gruen', zurueck: true, fn: function () { if (W.editor.fokus) W.editor.fokus(); } }
    ], null, karte.wuerfel ? (e ? 'Gewürfelt: ' + e.text + '. Zum neu Würfeln klickst du auf den Würfel neben der Karte.' : 'Noch nicht gewürfelt. Der Würfel liegt neben der Karte.') : '');
  };
  /* Karte zurück aufs Brett legen und eine andere wählen */
  SK.zuruecklegen = function () {
    var d = doc(); if (!d) return;
    d.schreibkarte = null; d.modulDaten.schreibkarte = {};
    W.speicher.speichere(d);
    SK.zeigeTisch();
    W.module.allePruefen(true);
    SK.brett();
  };
  SK.nehmen = function (nr, vonRect) {
    var d = doc(); if (!d) return;
    var alt = d.schreibkarte && d.schreibkarte.nr;
    if (alt !== nr) d.modulDaten.schreibkarte = {};
    d.schreibkarte = { nr: nr, wurf: [], genommen: Date.now() };
    W.module.schalte('schreibkarte', true);   // speichert, prüft und öffnet die Checkliste
    schliesseBrett();
    SK.zeigeTisch(vonRect);
    if (W.editor.fokus) setTimeout(W.editor.fokus, 700);
  };

  // ---------------- Kartenbrett ----------------
  var brett = null;
  function schliesseBrett() {
    if (!brett) return;
    var s = brett.schleier;
    document.removeEventListener('keydown', brett.taste);
    window.removeEventListener('resize', brett.neu);
    brett = null;
    s.classList.add('weg');
    setTimeout(function () { s.remove(); }, 220);
  }
  SK.schliesseBrett = schliesseBrett;
  SK.brett = function () {
    if (!SK.verfuegbar()) return;
    if (brett) return;
    if (W.module.menue) W.module.menue(false);
    var s = W.el('div', { class: 'sk-schleier', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Kartenbrett mit Schreibkarten' });
    s.innerHTML = '<div class="sk-brett"><div class="sk-kopf"><div><h2>Schreibkarten</h2><p>Zieh die Karten herum, leg sie übereinander und sortiere sie. Doppelklick: Karte gross ansehen.</p></div>' +
      '<div class="sk-knoepfe"><button class="sk-knopf hell" data-o="nr">Nach Nummer</button><button class="sk-knopf hell" data-o="farbe">Nach Farbe</button><button class="sk-knopf hell" data-o="mischen">Mischen</button>' +
      '<button class="sk-knopf sk-zu">Schliessen</button></div></div><div class="sk-flaeche"></div></div>';
    document.body.appendChild(s);
    var flaeche = W.$('.sk-flaeche', s), oben = 50, groesse = 120;
    var karten = SK.alle().map(function (k) {
      var b = W.el('button', { class: 'sk-karte', 'data-nr': k.nr, style: '--f:' + SK.farbe(k.nr), 'aria-label': 'Karte ' + k.nr + ': ' + k.text },
        '<img alt="" draggable="false" src="' + SK.bild(k.nr) + '">');
      flaeche.appendChild(b);
      return b;
    });
    function setze(b, x, y, rot) { b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px'; b.style.setProperty('--rot', (rot || 0).toFixed(1) + 'deg'); }
    function masse() {
      var w = flaeche.clientWidth, h = flaeche.clientHeight, n = karten.length;
      for (var g = 190; g >= 56; g -= 2) {
        var abst = Math.round(g * 0.1), sp = Math.floor((w - 12) / (g + abst)), zl = Math.ceil(n / Math.max(1, sp));
        if (sp >= 1 && zl * (g + abst) + 12 <= h) return { g: g, abst: abst, sp: sp, w: w, h: h };
      }
      return { g: 56, abst: 5, sp: Math.max(1, Math.floor((w - 12) / 61)), w: w, h: h };
    }
    function ordne(art) {
      var m = masse(); groesse = m.g;
      flaeche.style.setProperty('--sk-k', m.g + 'px');
      var liste = karten.slice();
      if (art === 'farbe') {
        var reihe = []; karten.forEach(function (b) { var f = SK.farbe(+b.getAttribute('data-nr')); if (reihe.indexOf(f) < 0) reihe.push(f); });
        liste.sort(function (a, b) { var fa = reihe.indexOf(SK.farbe(+a.getAttribute('data-nr'))), fb = reihe.indexOf(SK.farbe(+b.getAttribute('data-nr'))); return fa - fb || a.getAttribute('data-nr') - b.getAttribute('data-nr'); });
      }
      if (art === 'mischen') {
        liste.sort(function () { return Math.random() - 0.5; });
        liste.forEach(function (b) { b.style.zIndex = ++oben; setze(b, Math.random() * (m.w - m.g), Math.random() * (m.h - m.g), Math.random() * 24 - 12); });
        return;
      }
      var breite = m.sp * (m.g + m.abst) - m.abst, x0 = Math.max(6, (m.w - breite) / 2);
      liste.forEach(function (b, i) {
        b.style.zIndex = ++oben;
        var wackel = art === 'start' ? 1 : 0;
        setze(b, x0 + (i % m.sp) * (m.g + m.abst) + wackel * (Math.random() * 6 - 3), 6 + Math.floor(i / m.sp) * (m.g + m.abst) + wackel * (Math.random() * 6 - 3), wackel * (Math.random() * 6 - 3));
      });
    }
    ordne('start');
    W.$$('[data-o]', s).forEach(function (b) { b.addEventListener('click', function () { flaeche.classList.add('ordnet'); ordne(b.getAttribute('data-o')); setTimeout(function () { flaeche.classList.remove('ordnet'); }, 420); }); });
    W.$('.sk-zu', s).addEventListener('click', schliesseBrett);

    // Ziehen mit Maus, Finger oder Stift. Kurz zweimal tippen = gross ansehen.
    var zug = null, letzter = { b: null, t: 0 };
    flaeche.addEventListener('pointerdown', function (e) {
      var b = e.target.closest && e.target.closest('.sk-karte');
      if (!b || zug || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
      b.style.zIndex = ++oben;
      zug = { b: b, id: e.pointerId, x0: e.clientX, y0: e.clientY, l0: parseFloat(b.style.left) || 0, t0: parseFloat(b.style.top) || 0, weg: false };
    });
    flaeche.addEventListener('pointermove', function (e) {
      if (!zug || e.pointerId !== zug.id) return;
      var dx = e.clientX - zug.x0, dy = e.clientY - zug.y0;
      if (!zug.weg && Math.abs(dx) + Math.abs(dy) > 6) { zug.weg = true; zug.b.classList.add('zieht'); }
      if (!zug.weg) return;
      var w = flaeche.clientWidth, h = flaeche.clientHeight;
      setze(zug.b, Math.max(-groesse * 0.4, Math.min(w - groesse * 0.6, zug.l0 + dx)), Math.max(-groesse * 0.2, Math.min(h - groesse * 0.6, zug.t0 + dy)), 0);
    });
    function los(e) {
      if (!zug || e.pointerId !== zug.id) return;
      var b = zug.b, weg = zug.weg; zug = null;
      b.classList.remove('zieht');
      if (weg) { b.style.setProperty('--rot', (Math.random() * 6 - 3).toFixed(1) + 'deg'); return; }
      if (e.type === 'pointercancel') return;
      var jetzt = Date.now();
      if (letzter.b === b && jetzt - letzter.t < 450) { letzter = { b: null, t: 0 }; gross(b); }
      else letzter = { b: b, t: jetzt };
    }
    flaeche.addEventListener('pointerup', los);
    flaeche.addEventListener('pointercancel', los);
    flaeche.addEventListener('keydown', function (e) {
      var b = e.target.closest && e.target.closest('.sk-karte');
      if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); gross(b); }
    });
    function gross(b) {
      var nr = +b.getAttribute('data-nr');
      zoom(nr, b, [
        { text: 'Zurücklegen', art: 'rot', zurueck: true },
        { text: 'Nehmen', art: 'gruen', fn: function (r) { SK.nehmen(nr, r); } }
      ], s);
    }
    var taste = function (e) { if (e.key === 'Escape' && !W.$('.sk-zoom', s)) schliesseBrett(); };
    var neuT = null, neu = function () { clearTimeout(neuT); neuT = setTimeout(function () { ordne('nr'); }, 200); };
    document.addEventListener('keydown', taste);
    window.addEventListener('resize', neu);
    brett = { schleier: s, taste: taste, neu: neu };
    var erste = karten[0]; if (erste) erste.focus({ preventScroll: true });
  };
})();
