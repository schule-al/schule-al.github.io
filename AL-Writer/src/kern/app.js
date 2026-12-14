/* AL-Writer – Ablage, Schreibtools, Speichern, Start */
(function () {
  'use strict';
  var W = window.W, S = W.speicher, E = W.editor, M = W.module;
  var doc = null;
  var speicherTimer = null, fassungTimer = null, fassungFrageTimer = null;
  var FASSUNG_MS = 5 * 60 * 1000;
  var geaendertSeitFassung = false;

  // ---------- Dialog ----------
  W.dialog = function (html, knoepfe, beiOffen) {
    var s = W.el('div', { class: 'schleier' });
    var d = W.el('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true' }, html);
    var leiste = W.el('div', { class: 'dialog-knoepfe' });
    function zu() { s.remove(); document.removeEventListener('keydown', taste, true); }
    function taste(e) { if (e.key === 'Escape') { e.stopPropagation(); zu(); } }
    (knoepfe || [{ text: 'OK' }]).forEach(function (k) {
      var b = W.el('button', { class: 'knopf' + (k.leise ? ' leise' : '') }, W.esc(k.text));
      b.addEventListener('click', function () { var r = k.fn ? k.fn(d) : null; if (r !== false) zu(); });
      leiste.appendChild(b);
    });
    d.appendChild(leiste);
    s.appendChild(d);
    s.addEventListener('mousedown', function (e) { if (e.target === s) zu(); });
    document.body.appendChild(s);
    document.addEventListener('keydown', taste, true);
    var letzter = leiste.lastChild; if (letzter) letzter.focus();
    if (beiOffen) beiOffen(d);
    return { zu: zu, el: d };
  };

  function zeit(t) {
    var d = new Date(t), h = new Date();
    var uhr = d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === h.toDateString()) return 'heute, ' + uhr;
    var g = new Date(h); g.setDate(h.getDate() - 1);
    if (d.toDateString() === g.toDateString()) return 'gestern, ' + uhr;
    return d.toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: d.getFullYear() === h.getFullYear() ? undefined : 'numeric' }) + ', ' + uhr;
  }

  // ---------- Einstellungen anwenden ----------
  function anwenden() {
    var e = S.einstellungen();
    var b = document.body;
    b.classList.remove('schrift-elite', 'schrift-courier', 'schrift-klar', 'kontrast-hell', 'kontrast-dunkel');
    b.classList.add('schrift-' + e.schrift);
    if (e.kontrast !== 'normal') b.classList.add('kontrast-' + e.kontrast);
    var r = document.documentElement.style;
    r.setProperty('--text-schrift', 'var(--schrift-' + e.schrift + ')');
    r.setProperty('--text-groesse', e.groesse + 'px');
    r.setProperty('--zeilen', e.zeilen === 'gross' ? '2.1' : '1.6');
    r.setProperty('--papier-breite', Math.max(720, Math.min(1100, Math.round(e.groesse * 33))) + 'px');
    W.$('#groesse-wert').textContent = e.groesse;
    W.$$('[data-schrift]').forEach(function (k) { k.setAttribute('aria-pressed', k.getAttribute('data-schrift') === e.schrift ? 'true' : 'false'); });
    W.$('#kontrast-wert').textContent = { normal: 'normal', hell: 'hoch, hell', dunkel: 'hoch, dunkel' }[e.kontrast];
    W.$('#zeilen-wert').textContent = e.zeilen === 'gross' ? 'gross' : 'normal';
    W.$('#mitte-wert').textContent = e.mitte ? 'ein' : 'aus';
    if (doc) { if (document.fonts && document.fonts.ready) document.fonts.ready.then(E.alleGroessen); E.alleGroessen(); }
  }

  // ---------- Ablage ----------
  function zeigeAblage() {
    if (doc) { speichernJetzt(); M.schliesseDokument(); }
    doc = null;
    clearInterval(fassungTimer); versteckeFassungFrage();
    W.$('#schreiben').hidden = true; W.$('#ablage').hidden = false;
    E.versteckeTipp();
    var l = S.liste(), st = W.$('#stapel');
    st.innerHTML = '';
    if (!l.length) {
      st.innerHTML = '<div class="ablage-leer" style="grid-column:1/-1">Noch keine Texte. Klicke auf «Neuer Text», um zu beginnen.</div>';
    }
    l.forEach(function (x) {
      var k = W.el('article', { class: 'karte' });
      var o = W.el('button', { class: 'karte-oeffnen', title: 'Öffnen' });
      o.innerHTML = (x.privat ? '<span class="karte-privat" title="Privater Text: geht nicht an deine Lehrperson">' + PRIVAT_SVG + 'privat</span>' : '') + (x.fertig ? '<span class="karte-zufrieden" title="Du warst mit diesem Text zufrieden.">zufrieden</span>' : '') + '<h3>' + W.esc(x.titel || 'Ohne Titel') + '</h3><p>' + W.esc(x.auszug || '(leer)') + '</p>' +
        (x.module && x.module.length ? '<div class="karte-module">' + x.module.filter(function (id) { return M.nachId[id]; }).map(function (id) { return '<span class="mini-taste" title="' + W.esc(M.nachId[id].name) + '">' + W.esc(M.nachId[id].kuerzel) + '</span>'; }).join('') + '</div>' : '');
      o.addEventListener('click', function () { oeffne(x.id); });
      k.appendChild(o);
      var fuss = W.el('div', { class: 'karte-fuss' }, '<span>' + x.woerter + ' Wörter · ' + zeit(x.geaendert) + (x.vonLp ? ' · abgetippt von ' + W.esc(x.vonLp) : '') + '</span>');
      var akt = W.el('div', { class: 'karte-aktionen' });
      var dl = W.el('button', { title: 'Als Datei sichern', 'aria-label': 'Als Datei sichern' }, '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>');
      dl.addEventListener('click', function () { var d = S.lade(x.id); if (d) S.alsDatei(S.dateiname(d.titel, 'alw'), S.alsAlw([d]), 'application/json'); });
      var weg = W.el('button', { title: 'Löschen', 'aria-label': 'Löschen' }, '<svg class="ic" viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>');
      weg.addEventListener('click', function () {
        W.dialog('<h2>Text löschen?</h2><p>«' + W.esc(x.titel || 'Ohne Titel') + '» wird gelöscht. Den zuletzt gelöschten Text kannst du zurückholen.</p>',
          [{ text: 'Abbrechen', leise: true }, { text: 'Löschen', fn: function () { S.loesche(x.id); zeigeAblage(); } }]);
      });
      akt.appendChild(dl); akt.appendChild(weg);
      fuss.appendChild(akt);
      k.appendChild(fuss);
      st.appendChild(k);
    });
    var pk = S.papierkorb();
    if (pk) {
      var z = W.el('button', { class: 'knopf klein', style: 'grid-column:1/-1;justify-self:start' }, 'Gelöschten Text «' + W.esc(pk.titel || 'Ohne Titel') + '» zurückholen');
      z.addEventListener('click', function () { S.ausPapierkorb(); zeigeAblage(); });
      st.appendChild(z);
    }
    if (W.kind) W.kind.ablageKopf();
  }

  var PRIVAT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function oeffne(id) {
    var d = S.lade(id);
    if (!d) { W.meldung('Dieser Text wurde nicht gefunden.'); zeigeAblage(); return; }
    doc = d;
    W.$('#ablage').hidden = true; W.$('#schreiben').hidden = false;
    W.$('#wz-titel').textContent = d.titel || 'Ohne Titel';
    status('gespeichert');
    anwenden();
    E.oeffne(d);
    if (W.verlauf) { try { W.verlauf.geoeffnet(d); S.speichereStill(d); } catch (e) { console.error(e); } }
    M.oeffneDokument(d);
    geaendertSeitFassung = false;
    clearInterval(fassungTimer);
    fassungTimer = setInterval(frageFassung, FASSUNG_MS);
    try { history.replaceState(null, '', '#text=' + d.id); } catch (e) {}
    if (W.kind) W.kind.karten();
    if (W.schreibkarten && W.schreibkarten.zeigeTisch) W.schreibkarten.zeigeTisch();
    privatAnzeigen();
  }

  // ---------- Privater Text: geht nicht an die Lehrperson ----------
  function privatAnzeigen() {
    var b = W.$('#privat-knopf'); if (!b || !doc) return;
    b.setAttribute('aria-pressed', doc.privat ? 'true' : 'false');
    W.$('#schreiben').classList.toggle('ist-privat', !!doc.privat);
  }
  function privatUmschalten() {
    if (!doc) return;
    if (!doc.privat) {
      W.dialog('<h2>Privater Text</h2><p>Dieser Text wird <b>nicht</b> an deine Lehrperson übertragen. Er ist geheim und bleibt nur auf diesem Gerät.</p>' +
        '<p><b>Wenn du ihn verlierst, ist er weg.</b> Deine Lehrperson kann ihn dir nicht zurückgeben.</p><p class="klein-grau">Ein privater Text zählt nicht für deine Sammelkarten.</p>',
        [{ text: 'Abbrechen', leise: true }, { text: 'Privat machen', fn: function () {
          doc.privat = true; S.speichere(doc); if (W.profil) W.profil.textGeloescht(doc.id); privatAnzeigen(); W.meldung('Dieser Text ist jetzt privat.');
        } }]);
    } else {
      W.dialog('<h2>Text wieder teilen?</h2><p>Dann geht dieser Text beim nächsten Verbinden an deine Lehrperson. Sie kann ihn lesen und dir zurückgeben, wenn er verloren geht.</p>',
        [{ text: 'Abbrechen', leise: true }, { text: 'Wieder teilen', fn: function () { doc.privat = false; S.speichere(doc); privatAnzeigen(); W.meldung('Der Text ist nicht mehr privat.'); } }]);
    }
  }

  // ---------- Speichern ----------
  function status(t) { W.$('#wz-status').textContent = t; }
  function speichernJetzt() {
    if (!doc) return;
    clearTimeout(speicherTimer); speicherTimer = null;
    var ok = S.speichere(doc);
    var uhr = new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    status(ok ? 'gespeichert ' + uhr : 'Speicher voll! Bitte als Datei sichern.');
  }
  E.beiAenderung(function () {
    if (!doc) return;
    geaendertSeitFassung = true;
    W.$('#wz-titel').textContent = doc.titel || 'Ohne Titel';
    status('speichert …');
    clearTimeout(speicherTimer);
    speicherTimer = setTimeout(speichernJetzt, 700);   // sobald du kurz innehältst
  });
  window.addEventListener('pagehide', speichernJetzt);
  document.addEventListener('visibilitychange', function () { if (document.hidden) speichernJetzt(); });

  // ---------- Fassungen (alle 5 Minuten fragen) ----------
  function fassungSichern() {
    if (!doc) return;
    speichernJetzt();
    var neu = S.fassungSichern(doc);
    geaendertSeitFassung = false;
    versteckeFassungFrage();
    W.meldung(neu ? 'Fassung gesichert' : 'Schon gesichert, nichts Neues');
  }
  function frageFassung() {
    if (!doc || !geaendertSeitFassung || W.$('.schleier')) return;
    var f = W.$('#fassung-frage');
    f.hidden = false;
    clearTimeout(fassungFrageTimer);
    fassungFrageTimer = setTimeout(versteckeFassungFrage, 30000);
  }
  function versteckeFassungFrage() { W.$('#fassung-frage').hidden = true; clearTimeout(fassungFrageTimer); }
  document.addEventListener('keydown', function (e) {
    var f = W.$('#fassung-frage');
    if (!f.hidden && e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) { e.preventDefault(); e.stopPropagation(); fassungSichern(); E.fokus(); return; }
    if (!f.hidden && e.key === 'Escape') { versteckeFassungFrage(); return; }
    if (doc && (e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); fassungSichern(); }
  }, true);

  function zeigeFassungen() {
    if (!doc) return;
    speichernJetzt();
    var f = doc.fassungen.slice().reverse();
    var html = '<h2>Frühere Fassungen</h2><p>Eine Fassung ist ein gesicherter Zwischenstand. Wenn du eine Fassung zurückholst, wird dein jetziger Text vorher auch als Fassung gesichert.</p>';
    if (!f.length) html += '<p><i>Noch keine Fassungen. Sichere eine mit dem Knopf «Sichern» oder mit Ctrl + S.</i></p>';
    else html += '<ul class="fassungen">' + f.map(function (x, i) {
      return '<li><span><b>' + zeit(x.zeit) + '</b><br><span style="font-size:14px">' + W.esc(x.titel || 'Ohne Titel') + ' · ' + (x.woerter || 0) + ' Wörter</span></span>' +
        '<button class="knopf klein leise" data-i="' + (f.length - 1 - i) + '">Zurückholen</button></li>';
    }).join('') + '</ul>';
    var dl = W.dialog(html, [{ text: 'Schliessen' }], function (d) {
      W.$$('[data-i]', d).forEach(function (b) {
        b.addEventListener('click', function () {
          var x = doc.fassungen[+b.getAttribute('data-i')];
          S.fassungSichern(doc);
          doc.titel = x.titel; doc.blaetter = x.blaetter.slice();
          S.speichere(doc);
          dl.zu();
          oeffne(doc.id);
          W.meldung('Fassung zurückgeholt');
        });
      });
    });
  }

  // ---------- Dateien ----------
  function ladeDateien(dateien) {
    var liste = Array.prototype.slice.call(dateien || []);
    if (!liste.length) return;
    Promise.all(liste.map(function (f) { return S.ausDatei(f).catch(function () { W.meldung('«' + f.name + '» konnte ich nicht lesen.'); return []; }); }))
      .then(function (r) {
        var alle = [].concat.apply([], r);
        if (!alle.length) return;
        if (alle.length === 1) oeffne(alle[0].id);
        else { zeigeAblage(); W.meldung(alle.length + ' Texte geladen'); }
      });
  }

  // ---------- Start ----------
  function start() {
    E.start();
    M.start();
    anwenden();
    W.app = { doc: function () { return doc; }, speichernJetzt: speichernJetzt, zeigeAblage: zeigeAblage, oeffne: oeffne };
    if (W.kind) W.kind.start();
    W.$('#zufrieden-knopf').addEventListener('click', function () { if (W.kind) W.kind.zufrieden(); });

    W.$('#neu-knopf').addEventListener('click', function () { var d = S.neu('', ['']); oeffne(d.id); if (W.kind) W.kind.textformWaehlen(true); });
    W.$('#laden-knopf').addEventListener('click', function () { W.$('#laden-datei').click(); });
    W.$('#laden-datei').addEventListener('change', function (e) { ladeDateien(e.target.files); e.target.value = ''; });
    W.$('#alle-sichern').addEventListener('click', function () {
      var alle = S.liste().map(function (x) { return S.lade(x.id); }).filter(Boolean);
      if (!alle.length) { W.meldung('Noch keine Texte zum Sichern.'); return; }
      S.alsDatei('Meine-Texte-' + new Date().toISOString().slice(0, 10) + '.alw', S.alsAlw(alle), 'application/json');
    });
    var ab = W.$('#ablage');
    ab.addEventListener('dragover', function (e) { e.preventDefault(); ab.classList.add('ablage-drop'); });
    ab.addEventListener('dragleave', function () { ab.classList.remove('ablage-drop'); });
    ab.addEventListener('drop', function (e) { e.preventDefault(); ab.classList.remove('ablage-drop'); ladeDateien(e.dataTransfer.files); });

    W.$('#ablage-lp').addEventListener('click', function () { W.lehrpersonen(); });
    W.$('#ablage-melden').addEventListener('click', function () { W.meldungen.kindMelden(); });
    W.$('#zur-ablage').addEventListener('click', function () { try { history.replaceState(null, '', '#'); } catch (e) {} zeigeAblage(); });
    W.$$('[data-schrift]').forEach(function (k) { k.addEventListener('click', function () { S.einstellungSetzen('schrift', k.getAttribute('data-schrift')); anwenden(); E.fokus(); }); });
    W.$('#kleiner').addEventListener('click', function () { var e = S.einstellungen(); S.einstellungSetzen('groesse', Math.max(14, e.groesse - 2)); anwenden(); });
    W.$('#groesser').addEventListener('click', function () { var e = S.einstellungen(); S.einstellungSetzen('groesse', Math.min(48, e.groesse + 2)); anwenden(); });
    W.$('#neue-seite').addEventListener('click', function () { E.neueSeite(); });
    W.$('#rueckgaengig').addEventListener('click', function () { E.befehl('undo'); });
    W.$('#wiederholen').addEventListener('click', function () { E.befehl('redo'); });
    W.$('#fassung-knopf').addEventListener('click', fassungSichern);
    W.$('#privat-knopf').addEventListener('click', privatUmschalten);
    /* Beim Schliessen warnen, wenn etwas weder in der eigenen Datei noch bei der Lehrperson gesichert ist.
       Der Browser zeigt dabei seine eigene Meldung («Website verlassen?»), eigener Text ist nicht möglich. */
    window.addEventListener('beforeunload', function (e) {
      try { speichernJetzt(); } catch (x) {}
      if (W.profil && W.profil.ungesichert && W.profil.ungesichert()) { e.preventDefault(); e.returnValue = ''; return ''; }
    });
    W.$('#ff-ja').addEventListener('click', function () { fassungSichern(); E.fokus(); });
    W.$('#ff-nein').addEventListener('click', function () { versteckeFassungFrage(); E.fokus(); });

    var mehr = W.$('#mehr-menue'), mk = W.$('#mehr-knopf');
    mk.addEventListener('click', function (e) { e.stopPropagation(); mehr.hidden = !mehr.hidden; mk.setAttribute('aria-expanded', String(!mehr.hidden)); });
    document.addEventListener('click', function (e) { if (!mehr.hidden && !mehr.contains(e.target)) { mehr.hidden = true; mk.setAttribute('aria-expanded', 'false'); } });
    mehr.addEventListener('click', function (e) {
      var b = e.target.closest('[data-aktion]'); if (!b) return;
      var a = b.getAttribute('data-aktion'), ein = S.einstellungen();
      if (a === 'kontrast') { S.einstellungSetzen('kontrast', { normal: 'hell', hell: 'dunkel', dunkel: 'normal' }[ein.kontrast]); anwenden(); return; }
      if (a === 'zeilen') { S.einstellungSetzen('zeilen', ein.zeilen === 'gross' ? 'normal' : 'gross'); anwenden(); return; }
      if (a === 'mitte') { S.einstellungSetzen('mitte', !ein.mitte); anwenden(); return; }
      mehr.hidden = true;
      if (a === 'fassungen') zeigeFassungen();
      if (a === 'verlauf' && doc && W.verlauf) { speichernJetzt(); W.verlauf.zeige(doc); }
      if (a === 'txt') { speichernJetzt(); S.alsDatei(S.dateiname(doc.titel, 'txt'), S.alsText(doc)); }
      if (a === 'alw') { speichernJetzt(); S.alsDatei(S.dateiname(doc.titel, 'alw'), S.alsAlw([doc]), 'application/json'); }
      if (a === 'drucken') { E.versteckeTipp(); window.print(); }
      if (a === 'lehrpersonen') W.lehrpersonen();
      if (a === 'melden') W.meldungen.kindMelden();
      if (a === 'textform' && W.kind) W.kind.textformWaehlen(false);
    });

    var m = /#text=([\w]+)/.exec(location.hash);
    if (m && S.lade(m[1])) oeffne(m[1]); else zeigeAblage();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
