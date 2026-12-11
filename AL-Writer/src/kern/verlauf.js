/* AL-Writer – Verlauf eines Textes als Zeitleiste
   Beim Speichern wird nur die Aenderung zum letzten Stand gemerkt (Stelle, entfernte Zeichen, eingefuegter Text).
   Schritte innerhalb von 20 Sekunden werden zusammengefasst. So passt der ganze Verlauf in den Speicher.
   d.verlauf = { v: 1, start: { t, s }, schritte: [ { t, p, e, i } | { t, o: 1 } ] }   (o = Datei geoeffnet)
   Ein Stand s ist: Titel + \u0001 + Seiten, getrennt mit \u000c. */
(function () {
  'use strict';
  var W = window.W;
  var V = W.verlauf = {};
  var ZUSAMMEN_MS = 20000, MAX_SCHRITTE = 1200;
  var cache = {};   // id -> { letzt, vor }

  function stand(d) { return (d.titel || '') + '\u0001' + (d.blaetter || ['']).join('\u000c'); }
  function wende(s, x) { return x.o ? s : s.slice(0, x.p) + x.i + s.slice(x.p + x.e); }
  function diff(a, b, t) {
    var p = 0, n = Math.min(a.length, b.length);
    while (p < n && a.charCodeAt(p) === b.charCodeAt(p)) p++;
    var e = 0;
    while (e < n - p && a.charCodeAt(a.length - 1 - e) === b.charCodeAt(b.length - 1 - e)) e++;
    return { t: t, p: p, e: a.length - p - e, i: b.slice(p, b.length - e) };
  }
  function woerter(s) { return (s.replace(/^[^\u0001]*\u0001/, '').match(/[A-Za-zÀ-ÿß0-9]+/g) || []).length; }

  /* Alle Staende nachbauen */
  function staende(d) {
    var v = d.verlauf; if (!v) return [];
    var s = v.start.s, l = [{ t: v.start.t, s: s, start: true }];
    v.schritte.forEach(function (x) { var alt = s; s = wende(s, x); l.push({ t: x.t, s: s, o: !!x.o, x: x, alt: alt }); });
    return l;
  }
  V.staende = staende;

  /* Alte Texte ohne Verlauf: aus den Fassungen aufbauen */
  function anlegen(d) {
    var start = { t: d.erstellt || Date.now(), s: '\u0001' }, schritte = [], s = start.s;
    (d.fassungen || []).slice().sort(function (a, b) { return a.zeit - b.zeit; }).forEach(function (f) {
      var n = (f.titel || '') + '\u0001' + (f.blaetter || ['']).join('\u000c');
      if (n !== s) { schritte.push(diff(s, n, f.zeit)); s = n; }
    });
    d.verlauf = { v: 1, start: start, schritte: schritte };
    return s;
  }
  function neuAufbauen(d, l) {
    var v = d.verlauf, s = l[0].s, sch = [];
    l.slice(1).forEach(function (z) { if (z.o) sch.push({ t: z.t, o: 1 }); else if (z.s !== s) { sch.push(diff(s, z.s, z.t)); s = z.s; } });
    v.start = { t: l[0].t, s: l[0].s }; v.schritte = sch;
  }
  /* Zu viele Schritte: in der aelteren Haelfte jeden zweiten Stand weglassen */
  function ausduennen(d, ziel) {
    var l = staende(d); if (l.length < 4) return;
    var grenze = Math.floor(l.length / 2), aus = [l[0]];
    for (var i = 1; i < l.length; i++) if (i >= grenze || l[i].o || i % 2 === 0) aus.push(l[i]);
    neuAufbauen(d, aus);
    delete cache[d.id];
    if (ziel && d.verlauf.schritte.length > ziel) ausduennen(d, ziel);
  }
  V.ausduennen = ausduennen;

  function letzter(d) {
    var c = cache[d.id];
    if (c) return c;
    var l = staende(d);
    c = cache[d.id] = { letzt: l.length ? l[l.length - 1].s : '', vor: l.length > 1 ? l[l.length - 2].s : null };
    return c;
  }

  /* Wird bei jedem Speichern aufgerufen */
  V.erfasse = function (d) {
    var jetzt = stand(d), t = Date.now();
    if (!d.verlauf) { if (d.fassungen && d.fassungen.length || woerter(jetzt) > 0) anlegen(d); else { d.verlauf = { v: 1, start: { t: d.erstellt || t, s: jetzt }, schritte: [] }; } delete cache[d.id]; }
    var v = d.verlauf, c = letzter(d);
    if (jetzt === c.letzt) return;
    var last = v.schritte[v.schritte.length - 1];
    // Zusammenfassen nur innerhalb von 20 Sekunden ab Beginn des Schritts (a), sonst entstuende bei Dauerschreiben nur ein Schritt
    if (last && !last.o && t - (last.a || last.t) < ZUSAMMEN_MS && c.vor != null) {
      var neu = diff(c.vor, jetzt, t); neu.a = last.a || last.t;
      v.schritte[v.schritte.length - 1] = neu;
      if (v.schritte[v.schritte.length - 1].i === '' && v.schritte[v.schritte.length - 1].e === 0) { v.schritte.pop(); c.letzt = c.vor; c.vor = null; delete cache[d.id]; return; }
    } else {
      var x = diff(c.letzt, jetzt, t); x.a = t;
      v.schritte.push(x);
      c.vor = c.letzt;
    }
    c.letzt = jetzt;
    if (v.schritte.length > MAX_SCHRITTE) ausduennen(d);
  };
  /* Text geoeffnet: Marke auf der Zeitleiste */
  V.geoeffnet = function (d) {
    V.erfasse(d);
    var s = d.verlauf.schritte, last = s[s.length - 1];
    if (last && last.o && Date.now() - last.t < 10 * 60000) return;
    if (!s.length && Date.now() - d.verlauf.start.t < 60000) return;   // gerade erst erstellt
    s.push({ t: Date.now(), o: 1 });
    if (cache[d.id]) cache[d.id].vor = null;
  };

  // ---------- Anzeige ----------
  function esc(s) { return W.esc(s); }
  function koerper(s, von, bis, weg) {
    // s ohne Titel; markiert [von,bis) als neu und zeigt «weg» an der Stelle von als gestrichen
    function teil(x) { return esc(x).replace(/\u000c/g, '<span class="vl-seite"></span>').replace(/\n/g, '<br>'); }
    if (von == null || von < 0) return teil(s);
    von = Math.min(von, s.length); bis = Math.max(von, Math.min(bis, s.length));
    return teil(s.slice(0, von)) + (weg ? '<del class="vl-weg">' + teil(weg) + '</del>' : '') +
      (bis > von ? '<ins class="vl-neu" id="vl-marke">' + teil(s.slice(von, bis)) + '</ins>' : (weg ? '<span id="vl-marke"></span>' : '')) + teil(s.slice(bis));
  }
  function wann(t) {
    var d = new Date(t);
    return d.toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' }) + ', ' + d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
  }

  V.zeige = function (d) {
    V.erfasse(d);
    var l = staende(d);
    if (!l.length) { W.meldung('Noch kein Verlauf.'); return; }
    var fassZeiten = (d.fassungen || []).map(function (f) { return f.zeit; });
    var max = 0; l.forEach(function (z) { z.w = woerter(z.s); if (z.w > max) max = z.w; });
    var n = l.length;
    // Tage fuer die Beschriftung
    var tage = [], letzterTag = '';
    l.forEach(function (z, i) { var k = new Date(z.t).toLocaleDateString('de-CH'); if (k !== letzterTag) { tage.push({ i: i, text: new Date(z.t).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' }) }); letzterTag = k; } });
    var balken = l.map(function (z, i) {
      var fass = fassZeiten.some(function (f) { return Math.abs(f - z.t) < 3000; });
      return '<i class="' + (z.o ? 'vl-auf' : '') + (fass ? ' vl-fass' : '') + '" style="left:' + (n > 1 ? 100 * i / (n - 1) : 0) + '%;height:' + Math.max(3, 100 * z.w / Math.max(1, max)) + '%"></i>';
    }).join('');
    var html = '<div class="vl"><div class="vl-kopf"><h2>Verlauf <small>' + esc(d.titel || 'Ohne Titel') + '</small></h2>' +
      '<p class="vl-hilfe">Ziehe am Regler, scrolle über der Zeitleiste oder benutze die Pfeiltasten. Grün: neu dazugekommen. Rot durchgestrichen: gelöscht.</p></div>' +
      '<div class="vl-zeit"><button class="vl-spiel" title="Abspielen" aria-label="Abspielen">▶</button>' +
      '<div class="vl-band"><div class="vl-balken">' + balken + '</div>' +
      '<input type="range" class="vl-regler" min="0" max="' + (n - 1) + '" value="' + (n - 1) + '" aria-label="Zeitpunkt im Verlauf">' +
      '<div class="vl-tage">' + tage.map(function (t) { return '<span style="left:' + (n > 1 ? 100 * t.i / (n - 1) : 0) + '%">' + esc(t.text) + '</span>'; }).join('') + '</div></div></div>' +
      '<div class="vl-legende"><span><i class="lg-auf"></i>Datei geöffnet</span><span><i class="lg-fass"></i>Fassung gesichert</span><span><i class="lg-w"></i>Höhe = Anzahl Wörter</span></div>' +
      '<div class="vl-info" aria-live="polite"></div>' +
      '<div class="vl-papier"><h3 class="vl-titel"></h3><div class="vl-text"></div></div></div>';
    var dl = W.dialog(html, [{ text: 'Schliessen' }], null, true);
    var el = dl.el || document;
    el.classList && el.classList.add('vl-dialog');
    var regler = W.$('.vl-regler', el), info = W.$('.vl-info', el), titel = W.$('.vl-titel', el), text = W.$('.vl-text', el), spiel = W.$('.vl-spiel', el), band = W.$('.vl-band', el);
    var timer = null;
    function zeige(i) {
      i = Math.max(0, Math.min(n - 1, i)); regler.value = i;
      var z = l[i], tl = z.s.indexOf('\u0001'), ti = z.s.slice(0, tl), body = z.s.slice(tl + 1);
      var von = null, bis = null, weg = '', titelNeu = false;
      if (z.x && !z.x.o) {
        var p = z.x.p - tl - 1;
        if (p < 0) titelNeu = true;
        else { von = p; bis = p + z.x.i.length; weg = z.alt.slice(z.x.p, z.x.p + z.x.e); }
      }
      titel.textContent = ti || 'Ohne Titel'; titel.classList.toggle('vl-neu', titelNeu);
      text.innerHTML = koerper(body, von, bis, weg) || '<i class="vl-leer">(noch leer)</i>';
      var vorher = i > 0 ? l[i - 1].w : 0, dw = z.w - vorher;
      var was = z.start ? 'Datei erstellt' : (i === n - 1 ? 'Jetzt' : (z.o ? 'Datei geöffnet' : ''));
      info.innerHTML = '<b>' + esc(wann(z.t)) + '</b>' + (was ? '<span class="vl-was">' + was + '</span>' : '') +
        '<span>' + z.w + (z.w === 1 ? ' Wort' : ' Wörter') + (i > 0 && dw ? ' (' + (dw > 0 ? '+' : '') + dw + ')' : '') + '</span><span class="vl-nr">Schritt ' + (i + 1) + ' von ' + n + '</span>';
      W.$$('.vl-balken i', el).forEach(function (b, j) { b.classList.toggle('akt', j === i); b.classList.toggle('nach', j > i); });
      var m = W.$('#vl-marke', el), box = W.$('.vl-papier', el);
      if (m && box) { var r = m.offsetTop - box.clientHeight / 3; box.scrollTop = Math.max(0, r); }
    }
    regler.addEventListener('input', function () { halt(); zeige(+regler.value); });
    band.addEventListener('wheel', function (e) { e.preventDefault(); halt(); zeige(+regler.value + ((e.deltaY || e.deltaX) > 0 ? 1 : -1) * (e.shiftKey ? 10 : 1)); }, { passive: false });
    W.$('.vl-balken', el).addEventListener('click', function (e) { var r = this.getBoundingClientRect(); halt(); zeige(Math.round((e.clientX - r.left) / r.width * (n - 1))); });
    function halt() { if (timer) { clearInterval(timer); timer = null; spiel.textContent = '▶'; spiel.setAttribute('aria-label', 'Abspielen'); } }
    spiel.addEventListener('click', function () {
      if (timer) { halt(); return; }
      var i = +regler.value >= n - 1 ? 0 : +regler.value;
      zeige(i); spiel.textContent = '❚❚'; spiel.setAttribute('aria-label', 'Anhalten');
      timer = setInterval(function () { i++; if (i >= n) { halt(); return; } zeige(i); }, Math.max(60, Math.min(500, 15000 / n)));
    });
    el.addEventListener && el.addEventListener('keydown', function (e) {
      if (e.target === regler) return;
      if (e.key === 'ArrowRight') { halt(); zeige(+regler.value + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { halt(); zeige(+regler.value - 1); e.preventDefault(); }
    });
    var beob = new MutationObserver(function () { if (!document.contains(regler)) { halt(); beob.disconnect(); } });
    beob.observe(document.body, { childList: true, subtree: true });
    zeige(n - 1);
    regler.focus();
  };
})();
