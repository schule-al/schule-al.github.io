/* AL-Writer – Modul-System
   Ein Modul meldet sich mit W.module.registriere({...}) an. Felder:
     id, name, kuerzel (2–3 Zeichen fuer die Taste), gruppe, kurz (ein Satz),
     einsatz: 'jederzeit' | 'danach', einsatzText,
     info: { so: [Saetze], raster: [{kriterium, sucht}], grenzen: Text },
     seitenleiste: 'auto' (oeffnet sie) | 'optional' | null,
     exklusiv: Name einer Gruppe, von der nur ein Modul aktiv sein kann (z. B. 'textsorte'),
     pause: Millisekunden Ruhe nach dem Tippen, bevor neu geprueft wird,
     start(): Promise (optional, z. B. Woerterbuch laden),
     pruefe(ctx): {marken, abzeichen, ...} oder Promise davon,
     tipp(marke, ctx): {text, hilfe, loesungKnopf, loesung(), aktionen},
     panel(container, ergebnis, ctx): Inhalt in der Seitenleiste zeichnen. */
(function () {
  'use strict';
  var W = window.W, E = W.editor;
  var M = W.module = { liste: [], nachId: {} };
  var zustand = {};   // id -> {laeuft, nochmal, ergebnis, timer, bereit}
  var doc = null;

  M.registriere = function (def) {
    def.pause = def.pause || 1200;
    M.liste.push(def); M.nachId[def.id] = def;
  };
  function zieleAn() { return !!(doc && M.nachId.lernziele && W.profil && W.profil.lernziele().length); }
  /* Darf das Kind dieses Modul brauchen? (Lehrperson kann Hilfen sperren) */
  M.erlaubt = function (id) {
    var d = M.nachId[id]; if (!d || !W.profil || !W.katalog || !W.katalog.hilfeVon) return true;
    return W.profil.hilfeErlaubt(W.katalog.hilfeVon(id, d.gruppe));
  };
  M.aktiv = function () { return doc ? (zieleAn() ? ['lernziele'] : []).concat(doc.module.filter(function (id) { return M.nachId[id] && id !== 'lernziele' && M.erlaubt(id); })) : []; };
  M.istAktiv = function (id) { return M.aktiv().indexOf(id) >= 0; };

  function kontext(def) {
    var text = E.text();
    doc.modulDaten[def.id] = doc.modulDaten[def.id] || {};
    return {
      text: text, titel: doc.titel, analyse: W.text.analyse(text), doc: doc,
      daten: doc.modulDaten[def.id], einstellungen: W.speicher.einstellungen(),
      speichere: function () { W.speicher.speichere(doc); },
      neuPruefen: function () { plane(def, 0); }
    };
  }

  // ---------- Pruefen ----------
  function plane(def, ms) {
    var z = zustand[def.id] = zustand[def.id] || {};
    clearTimeout(z.timer);
    z.timer = setTimeout(function () { lauf(def); }, ms == null ? def.pause : ms);
  }
  function lauf(def) {
    var z = zustand[def.id];
    if (!doc || !M.istAktiv(def.id)) return;
    if (z.laeuft) { z.nochmal = true; return; }
    z.laeuft = true;
    var ctx = kontext(def), stand = ctx.text + '\u0000' + ctx.titel;
    var bereit = z.bereit || (z.bereit = def.start ? Promise.resolve().then(def.start) : Promise.resolve());
    if (!z.ergebnis) tasteLaedt(def.id, true);
    bereit.then(function () { return def.pruefe(ctx); }).then(function (r) {
      z.laeuft = false; tasteLaedt(def.id, false);
      if (!M.istAktiv(def.id)) return;
      if (E.text() + '\u0000' + E.titel() !== stand) { plane(def, 300); return; }  // Text hat sich inzwischen geaendert
      z.ergebnis = r || {};
      z.ctx = ctx;
      if (def.id === 'rechtschreibung' || def.gruppe === 'Rechtschreibregeln') zaehleKorrekturen(def.id, (r && r.marken) || []);
      E.setzeMarken(def.id, (r && r.marken) || []);
      abzeichen(def.id, r && r.abzeichen);
      if (def.panel) zeichnePanel(def);
      if (z.nochmal) { z.nochmal = false; plane(def, 200); }
    }).catch(function (err) {
      z.laeuft = false; tasteLaedt(def.id, false);
      console.error(def.id, err);
      abzeichen(def.id, '!');
    });
  }
  /* Fehler selbst verbessert oder mit «Lösung zeigen»? (Kompetenz A24) */
  function zaehleKorrekturen(id, neue) {
    var weg = E.nimmEntfernte(id);
    if (!weg.length || !doc) return;
    var k = doc.korrektur = doc.korrektur || { selbst: 0, hilfe: 0 };
    var noch = new Set(neue.map(function (m) { return E.text().slice(m.von, m.bis); }));
    weg.forEach(function (m) {
      if (m.durchLoesung) k.hilfe++;
      else if (!noch.has(m.orig)) k.selbst++;
    });
  }
  M.allePruefen = function (sofort) { M.aktiv().forEach(function (id) { plane(M.nachId[id], sofort ? 0 : null); }); };

  // ---------- Ein- und Ausschalten ----------
  M.schalte = function (id, an) {
    var def = M.nachId[id];
    if (!doc || !def || def.versteckt) return;
    if (an && !M.erlaubt(id)) { W.meldung('Diese Hilfe hat deine Lehrperson gesperrt.'); return; }
    var liste = doc.module.filter(function (x) { return x !== id; });
    if (an) {
      if (def.gruppe === 'Textsorten') doc.textsorte = id;
      if (def.exklusiv) liste = liste.filter(function (x) { var d = M.nachId[x]; if (d && d.exklusiv === def.exklusiv) { E.setzeMarken(x, []); return false; } return true; });
      liste.push(id);
    } else {
      E.setzeMarken(id, []);
      if (zustand[id]) { clearTimeout(zustand[id].timer); zustand[id].ergebnis = null; }
    }
    doc.module = liste;
    W.speicher.speichere(doc);
    zeichneTasten();
    zeichneMenue();
    if (an) {
      plane(def, 0);   // ganzen Text sofort pruefen, auch wenn schon viel geschrieben ist
      if (def.seitenleiste === 'auto') leiste(true);
    }
    zeichneLeiste();
    if (W.schreibkarten && W.schreibkarten.zeigeTisch) W.schreibkarten.zeigeTisch();
  };

  M.oeffneDokument = function (d) {
    doc = d;
    Object.keys(zustand).forEach(function (k) { clearTimeout(zustand[k].timer); zustand[k].ergebnis = null; });
    zeichneTasten(); zeichneMenue(); zeichneLeiste();
    M.allePruefen(true);
  };
  M.schliesseDokument = function () { doc = null; menue(false); };
  /* Nach neuen Einstellungen der Lehrperson: gesperrte Module im offenen Text entfernen */
  M.sperrenAnwenden = function () {
    if (!doc) return;
    M.liste.forEach(function (d) { if (!M.erlaubt(d.id)) { E.setzeMarken(d.id, []); if (zustand[d.id]) { clearTimeout(zustand[d.id].timer); zustand[d.id].ergebnis = null; } } });
    zeichneTasten(); zeichneMenue(); zeichneLeiste();
  };

  E.beiAenderung(function () { M.aktiv().forEach(function (id) { plane(M.nachId[id]); }); });

  // ---------- Linke Leiste: Tasten der aktiven Module ----------
  function zeichneTasten() {
    var box = W.$('#aktive-module');
    box.innerHTML = '';
    var ids = M.aktiv();
    W.$('#leiste-trenner').hidden = !ids.length;
    ids.forEach(function (id) {
      var def = M.nachId[id];
      var t = W.el('button', { class: 'modul-taste' + (id === 'lernziele' ? ' ziel-taste' : ''), 'data-id': id, title: def.name + ' ist eingeschaltet', 'aria-label': def.name + ' (eingeschaltet)' }, W.esc(def.kuerzel));
      t.addEventListener('click', function (e) { e.stopPropagation(); tastenMenue(def, t); });
      box.appendChild(t);
      var z = zustand[id];
      if (z && z.ergebnis) abzeichen(id, z.ergebnis.abzeichen);
    });
  }
  function abzeichen(id, wert) {
    var t = W.$('.modul-taste[data-id="' + id + '"]');
    if (!t) return;
    var z = t.querySelector('.zahl');
    if (wert === undefined || wert === null || wert === '' || wert === 0) { if (z) z.remove(); return; }
    if (!z) { z = W.el('span', { class: 'zahl' }); t.appendChild(z); }
    z.textContent = wert;
  }
  function tasteLaedt(id, ja) {
    var t = W.$('.modul-taste[data-id="' + id + '"]');
    if (t) t.classList.toggle('laedt', !!ja);
  }

  var pop = null;
  function tastenMenue(def, taste) {
    if (pop) { var alt = pop.getAttribute('data-id'); pop.remove(); pop = null; if (alt === def.id) return; }
    pop = W.el('div', { class: 'ausklapp', 'data-id': def.id });
    pop.style.position = 'fixed';
    var r = taste.getBoundingClientRect();
    pop.style.left = (r.right + 12) + 'px'; pop.style.top = r.top + 'px'; pop.style.right = 'auto';
    var html = '<div style="padding:8px 12px 6px"><b>' + W.esc(def.name) + '</b><div style="font-size:13px;color:var(--hell-blass)">' +
      W.esc((zustand[def.id] && zustand[def.id].ergebnis && zustand[def.id].ergebnis.status) || def.kurz) + '</div></div>';
    pop.innerHTML = html;
    if (def.panel) pop.appendChild(W.el('button', { onclick: function () { leiste(true); schliessePop(); } }, 'In der Seitenleiste zeigen'));
    if (def.gruppe === 'Textsorten') pop.appendChild(W.el('button', { onclick: function () { schliessePop(); if (W.kind) W.kind.textformWaehlen(false); } }, 'Andere Textform'));
    pop.appendChild(W.el('button', { onclick: function () { schliessePop(); zeigeInfo(def); } }, 'Was macht das?'));
    pop.appendChild(W.el('button', { onclick: function () { schliessePop(); M.schalte(def.id, false); } }, 'Ausschalten'));
    document.body.appendChild(pop);
  }
  function schliessePop() { if (pop) { pop.remove(); pop = null; } }
  document.addEventListener('click', function (e) { if (pop && document.contains(e.target) && !pop.contains(e.target)) schliessePop(); });

  // ---------- Modul-Menue (Kreis mit drei Strichen) ----------
  function menue(offen) {
    var mm = W.$('#modulmenue'), k = W.$('#kreis-menue');
    if (offen === undefined) offen = mm.hidden;
    mm.hidden = !offen;
    k.setAttribute('aria-expanded', offen ? 'true' : 'false');
    if (offen) zeichneMenue();
  }
  M.menue = menue;
  var gruppeOffen = {};
  /* Menü für die Kinder: alle Hilfen sichtbar, gesperrte mit Schloss. Dazu die Textform. */
  var SCHLOSS = '<svg class="ic schloss" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  function modulZeile(def, titel, text) {
    var frei = M.erlaubt(def.id), an = frei && M.istAktiv(def.id);
    var z = W.el('div', { class: 'mm-zeile' + (frei ? '' : ' gesperrt') });
    z.innerHTML = '<span class="mini-taste">' + W.esc(def.kuerzel) + '</span><div class="mm-name"><b>' + W.esc(titel || def.name) + '</b>' +
      (frei ? (text ? '<span>' + W.esc(text) + '</span>' : '') : '<span class="mm-gesperrt">' + SCHLOSS + 'Gesperrt von deiner Lehrperson</span>') + '</div>';
    var info = W.el('button', { class: 'mm-info', title: 'Was macht das?', 'aria-label': def.name + ': Was macht das?' }, '?');
    info.addEventListener('click', function () { menue(false); zeigeInfo(def); });
    z.appendChild(info);
    var sch = W.el('button', { class: 'schalter', role: 'switch', 'aria-checked': an ? 'true' : 'false', 'aria-label': def.name + (an ? ' ausschalten' : ' einschalten') });
    if (!frei) { sch.disabled = true; sch.setAttribute('aria-disabled', 'true'); sch.title = 'Gesperrt von deiner Lehrperson'; }
    else sch.addEventListener('click', function () { M.schalte(def.id, !M.istAktiv(def.id)); });
    z.appendChild(sch);
    return z;
  }
  function zeichneMenue() {
    var mm = W.$('#modulmenue');
    if (mm.hidden) return;
    mm.innerHTML = '<h2>Hilfen</h2>';
    var rs = M.nachId.rechtschreibung;
    if (rs) mm.appendChild(modulZeile(rs, 'Rechtschreibhilfe', 'Unterstreicht Wörter, die vielleicht falsch geschrieben sind. Fahre mit der Maus darüber, dann bekommst du einen Tipp.'));
    mm.appendChild(W.el('div', { class: 'mm-gruppe' }, 'Textform'));
    mm.appendChild(W.el('p', { class: 'mm-unter' }, 'Was schreibst du? Rechts siehst du dann, was dazugehört.'));
    var akt = W.kind ? W.kind.aktiveTextform() : 'frei';
    var liste = W.el('div', { class: 'mm-textformen', role: 'radiogroup', 'aria-label': 'Textform' });
    (W.kind ? W.kind.textformen() : []).forEach(function (t) {
      var b = W.el('button', { class: 'mm-tf' + (t.id === akt ? ' gewaehlt' : ''), role: 'radio', 'aria-checked': t.id === akt ? 'true' : 'false', title: t.kurz },
        '<span class="mm-punkt"></span>' + W.esc(t.id === 'frei' ? 'Einfach schreiben' : t.name));
      b.addEventListener('click', function () { W.kind.textformSetzen(t.id); zeichneMenue(); });
      liste.appendChild(b);
    });
    var SKS = W.schreibkarten;
    if (SKS && SKS.vorhanden && SKS.vorhanden()) {
      var skFrei = SKS.verfuegbar();
      var sk = W.el('button', { class: 'mm-tf' + (akt === 'schreibkarte' ? ' gewaehlt' : '') + (skFrei ? '' : ' gesperrt'), role: 'radio', 'aria-checked': akt === 'schreibkarte' ? 'true' : 'false',
        title: skFrei ? 'Eine Karte mit einer Schreibidee vom Kartenbrett nehmen' : 'Deine Lehrperson muss die Karten zuerst freischalten' },
        '<span class="mm-punkt"></span>Schreibkarte' + (skFrei ? '' : ' ' + SCHLOSS));
      sk.addEventListener('click', function () {
        menue(false);
        if (skFrei) SKS.starten(); else if (!SKS.frei()) SKS.freischalten(SKS.starten); else W.meldung('Diese Hilfe hat deine Lehrperson gesperrt.');
      });
      liste.appendChild(sk);
    }
    mm.appendChild(liste);
    // Wortschatz: Synonymfinder, Adjektivfinder
    var wort = M.liste.filter(function (d) { return d.gruppe === 'Wortschatz' && !d.versteckt; });
    if (wort.length) {
      mm.appendChild(W.el('div', { class: 'mm-gruppe' }, 'Wortschatz'));
      wort.forEach(function (d) { mm.appendChild(modulZeile(d, null, d.kurz)); });
    }
    // Rechtschreibregeln: aufklappbar
    var regeln = M.liste.filter(function (d) { return d.gruppe === 'Rechtschreibregeln' && !d.versteckt; });
    if (regeln.length) {
      var anR = regeln.filter(function (d) { return M.istAktiv(d.id); }).length;
      var kopf = W.el('button', { class: 'mm-gruppe mm-aufklapp', 'aria-expanded': gruppeOffen.regeln ? 'true' : 'false' },
        'Rechtschreibregeln' + (anR ? ' <small>(' + anR + ' an)</small>' : '') + (M.erlaubt(regeln[0].id) ? '' : ' ' + SCHLOSS));
      kopf.addEventListener('click', function () { gruppeOffen.regeln = !gruppeOffen.regeln; zeichneMenue(); });
      mm.appendChild(kopf);
      if (gruppeOffen.regeln) {
        mm.appendChild(W.el('p', { class: 'mm-unter' }, 'Jede Regel sucht nur nach ihren Wörtern. Schalte die Regel ein, die du üben willst.'));
        regeln.forEach(function (d) { mm.appendChild(modulZeile(d, null, null)); });
      }
    }
  }

  function zeigeInfo(def) {
    var an = M.istAktiv(def.id);
    var i = def.info || {};
    var html = '<h2>' + W.esc(def.name) + '</h2><p>' + W.esc(def.kurz) + '</p>';
    html += '<div class="einsatz-box"><b>' + (def.einsatz === 'jederzeit' ? 'Jederzeit einsetzbar, auch während du schreibst' : 'Am meisten bringt es nach dem Schreiben') + '</b>' + W.esc(def.einsatzText || '') + '</div>';
    if (i.so && i.so.length) html += '<h3>So hilft das Modul</h3><ul>' + i.so.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul>';
    if (i.raster && i.raster.length) {
      html += '<h3>' + W.esc(i.rasterTitel || 'Kriterienraster') + '</h3><table class="raster"><thead><tr><th>Kriterium</th><th>Danach sucht das Programm</th></tr></thead><tbody>' +
        i.raster.map(function (r) { return '<tr><td>' + W.esc(r.kriterium) + '</td><td>' + r.sucht + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    if (i.grenzen) html += '<h3>Gut zu wissen</h3><p>' + i.grenzen + '</p>';
    W.dialog(html, [
      { text: 'Schliessen', leise: true },
      { text: an ? 'Ausschalten' : 'Einschalten', fn: function () { M.schalte(def.id, !an); } }
    ]);
  }
  M.zeigeInfo = zeigeInfo;

  // ---------- Rechte Seitenleiste ----------
  function hatLeiste() { return M.aktiv().some(function (id) { return !!M.nachId[id].panel; }); }
  function leiste(offen) {
    var e = W.speicher.einstellungSetzen('leisteOffen', !!offen);
    zeichneLeiste();
    return e;
  }
  M.leiste = leiste;
  function zeichneLeiste() {
    var sl = W.$('#seitenleiste'), pf = W.$('#seitenpfeil'), mitte = W.$('#mitte');
    var da = !!doc && hatLeiste();
    var offen = da && W.speicher.einstellungen().leisteOffen;
    pf.hidden = !da;
    sl.hidden = !offen;
    mitte.classList.toggle('leiste-offen', offen);
    pf.setAttribute('aria-expanded', offen ? 'true' : 'false');
    pf.innerHTML = offen ? '<svg class="ic" viewBox="0 0 24 24" style="width:18px;height:18px"><path d="M9 6l6 6-6 6"/></svg>' : '<svg class="ic" viewBox="0 0 24 24" style="width:18px;height:18px"><path d="M15 18l-6-6 6-6"/></svg>';
    pf.title = offen ? 'Seitenleiste ausblenden' : 'Seitenleiste einblenden';
    if (!da) return;
    var inhalt = W.$('#seitenleiste-inhalt');
    var ids = M.aktiv().filter(function (id) { return M.nachId[id].panel; });
    // Karten in Modul-Reihenfolge, vorhandene behalten
    W.$$('.sl-karte', inhalt).forEach(function (k) { if (ids.indexOf(k.getAttribute('data-id')) < 0) k.remove(); });
    ids.forEach(function (id) {
      var k = W.$('.sl-karte[data-id="' + id + '"]', inhalt);
      if (!k) { k = W.el('section', { class: 'sl-karte', 'data-id': id }); inhalt.appendChild(k); zeichnePanel(M.nachId[id]); }
      else inhalt.appendChild(k);
    });
    W.$('.sl-kopf h2', sl).textContent = ids.some(function (id) { return M.nachId[id].gruppe === 'Textsorten'; }) ? 'Checkliste' : 'Seitenleiste';
  }
  function zeichnePanel(def) {
    var k = W.$('.sl-karte[data-id="' + def.id + '"]');
    if (!k) return;
    var z = zustand[def.id];
    if (!z || !z.ergebnis) {
      k.innerHTML = '<h3><span class="mini-taste">' + W.esc(def.kuerzel) + '</span>' + W.esc(def.name) + '</h3><p class="sl-unter">Ich lese deinen Text …</p>';
      return;
    }
    var offen = W.$$('.kriterium.offen', k).map(function (x) { return x.getAttribute('data-k'); });
    var scroll = W.$('#seitenleiste').scrollTop;
    k.innerHTML = '';
    def.panel(k, z.ergebnis, z.ctx || kontext(def));
    offen.forEach(function (key) { var x = W.$('.kriterium[data-k="' + key + '"]', k); if (x) oeffneKriterium(x, true); });
    W.$('#seitenleiste').scrollTop = scroll;
  }
  M.zeichnePanel = function (id) { if (M.nachId[id]) zeichnePanel(M.nachId[id]); };
  /* Lernziele haben sich geaendert (Kind oder Lehrperson) */
  M.lernzieleNeu = function () {
    if (!doc) return;
    if (zustand.lernziele) zustand.lernziele.ergebnis = null;
    if (!zieleAn()) E.setzeMarken('lernziele', []);
    zeichneTasten(); zeichneMenue(); zeichneLeiste();
    if (zieleAn()) { var k = W.$('.sl-karte[data-id="lernziele"]'); if (k) zeichnePanel(M.nachId.lernziele); plane(M.nachId.lernziele, 0); }
  };

  /* Gemeinsame Checkliste fuer Textsorten-Module.
     kriterien: [{key, name, status:'ok'|'teil'|'fehlt'|'selbst', text, tipp, funde:[{von,bis,wort,problem,feld}], selbst:bool}] */
  M.checkliste = function (k, def, kriterien, ctx, unter) {
    var gezaehlt = kriterien.filter(function (x) { return !x.zusatz; });
    var erfuellt = gezaehlt.filter(function (x) { return x.status === 'ok' || (x.selbst && ctx.daten['selbst_' + x.key]); }).length;
    k.innerHTML = '<h3><span class="mini-taste">' + W.esc(def.kuerzel) + '</span>' + W.esc(def.name) + '</h3>' +
      '<p class="sl-unter">' + (unter || '') + erfuellt + ' von ' + gezaehlt.length + ' Punkten erfüllt</p>' +
      '<div class="fortschritt"><i style="width:' + Math.round(100 * erfuellt / Math.max(1, gezaehlt.length)) + '%"></i></div>';
    var ul = W.el('ul', { class: 'kriterien' });
    kriterien.forEach(function (x) {
      var st = x.selbst && ctx.daten['selbst_' + x.key] ? 'ok' : x.status;
      var li = W.el('li', { class: 'kriterium', 'data-k': x.key });
      var b = W.el('button', { 'aria-expanded': 'false' });
      b.innerHTML = W.icon[st] + '<span class="k-name">' + W.esc(x.name) + (x.zusatz ? ' <span style="font-weight:400;color:var(--hell-blass)">(freiwillig)</span>' : '') +
        '<span class="k-status">' + W.esc(x.text || '') + '</span></span><span class="k-pfeil">' + W.icon.pfeil + '</span>';
      b.addEventListener('click', function () { oeffneKriterium(li); });
      li.appendChild(b);
      var det = W.el('div', { class: 'k-detail', hidden: '' });
      if (x.tipp) det.appendChild(W.el('p', null, x.tipp));
      if (x.funde && x.funde.length) {
        var fb = W.el('div', { class: 'k-funde' });
        x.funde.slice(0, 14).forEach(function (f) {
          var kn = W.el('button', { class: 'k-fund' + (f.problem ? ' problem' : ''), title: 'Im Text zeigen' }, W.esc(f.wort.length > 34 ? f.wort.slice(0, 32) + '…' : f.wort));
          kn.addEventListener('click', function () { E.zeigeBereiche([f]); });
          fb.appendChild(kn);
        });
        det.appendChild(fb);
      }
      if (x.selbst) {
        var lab = W.el('label', { class: 'k-selbst' });
        var cb = W.el('input', { type: 'checkbox' });
        cb.checked = !!ctx.daten['selbst_' + x.key];
        cb.addEventListener('change', function () { ctx.daten['selbst_' + x.key] = cb.checked; ctx.speichere(); zeichnePanel(def); });
        lab.appendChild(cb); lab.appendChild(document.createTextNode(x.selbstText || 'Habe ich selbst geprüft'));
        det.appendChild(lab);
      }
      li.appendChild(det);
      ul.appendChild(li);
    });
    k.appendChild(ul);
    k.appendChild(W.el('p', { class: 'sl-hinweis' }, 'Das Programm sucht nach typischen Wörtern und kann sich irren. Lies deinen Text immer auch selbst durch.'));
    return erfuellt + '/' + gezaehlt.length;
  };
  function oeffneKriterium(li, offen) {
    var det = W.$('.k-detail', li), b = W.$('button', li);
    var auf = offen !== undefined ? offen : det.hidden;
    det.hidden = !auf; li.classList.toggle('offen', auf); b.setAttribute('aria-expanded', auf ? 'true' : 'false');
  }

  // ---------- Tipp-Fenster ----------
  M.zeigeTipp = function (ms, rect) {
    var el = W.$('#tipp');
    el.innerHTML = '';
    ms.forEach(function (m) {
      var def = M.nachId[m.modul];
      if (!def || !def.tipp) return;
      var z = zustand[def.id] || {};
      var t = def.tipp(m, z.ctx || kontext(def)) || {};
      var teil = W.el('div', { class: 'tipp-teil' });
      teil.innerHTML = '<div class="tipp-kopf"><span class="mini-taste">' + W.esc(def.kuerzel) + '</span>' + W.esc(t.titel || def.name) + '</div>' +
        '<p class="tipp-text">' + (t.html || W.esc(t.text || '')) + '</p>';
      var hilfe = W.el('p', { class: 'tipp-hilfe' });
      teil.appendChild(hilfe);
      if (t.hilfe) Promise.resolve(typeof t.hilfe === 'function' ? t.hilfe() : t.hilfe).then(function (h) { if (h) hilfe.innerHTML = h; });
      var akt = W.el('div', { class: 'tipp-aktionen' });
      var loes = W.el('div', { class: 'tipp-loesung tipp-aktionen', hidden: '' });
      if (t.loesung) {
        var knopf = W.el('button', null, W.esc(t.loesungKnopf || 'Lösung zeigen'));
        knopf.addEventListener('click', function () {
          knopf.remove();
          loes.hidden = false; loes.innerHTML = '<span class="tipp-gruppe">Einen Moment …</span>';
          Promise.resolve(t.loesung()).then(function (liste) {
            loes.innerHTML = '';
            if (!liste || !liste.length) { loes.innerHTML = '<span class="tipp-gruppe">Ich habe leider keinen Vorschlag.</span>'; return; }
            var gruppe = null;
            setTimeout(platziere, 0);
            liste.forEach(function (v) {
              if (v.gruppe && v.gruppe !== gruppe) { gruppe = v.gruppe; loes.appendChild(W.el('span', { class: 'tipp-gruppe' }, W.esc(gruppe))); }
              if (v.ersatz == null && !v.fn) { loes.appendChild(W.el('span', { class: 'tipp-gruppe', style: 'color:var(--tinte)' }, W.esc(v.text))); return; }
              var b = W.el('button', { title: v.titel || '' }, W.esc(v.text));
              b.addEventListener('click', function () {
                if (v.fn) v.fn(); else E.ersetze(m.feld, v.von != null ? v.von : m.von, v.bis != null ? v.bis : m.bis, v.ersatz);
                E.versteckeTipp();
              });
              loes.appendChild(b);
            });
          });
        });
        akt.appendChild(knopf);
      }
      (t.aktionen || []).forEach(function (a) {
        var b = W.el('button', { class: 'leise' }, W.esc(a.text));
        b.addEventListener('click', function () { a.fn(); E.versteckeTipp(); });
        akt.appendChild(b);
      });
      if (akt.children.length) teil.appendChild(akt);
      teil.appendChild(loes);
      el.appendChild(teil);
    });
    if (!el.children.length) { el.hidden = true; return; }
    el.hidden = false;
    tippRect = rect;
    platziere();
  };
  var tippRect = null;
  function platziere() {
    var el = W.$('#tipp'), rect = tippRect;
    if (el.hidden || !rect) return;
    el.style.maxHeight = '';
    var w = el.offsetWidth, h = el.offsetHeight;
    var x = Math.min(Math.max(8, rect.left - 10), window.innerWidth - w - 8);
    var unten = window.innerHeight - rect.bottom - 16, oben = rect.top - 16;
    var y;
    if (h <= unten || unten >= oben) { y = rect.bottom + 8; el.style.maxHeight = Math.max(160, unten) + 'px'; }
    else { el.style.maxHeight = Math.max(160, oben) + 'px'; h = Math.min(h, Math.max(160, oben)); y = rect.top - h - 8; }
    el.style.left = x + 'px'; el.style.top = Math.max(8, y) + 'px';
  }

  // ---------- Bedienung ----------
  M.start = function () {
    W.$('#kreis-menue').addEventListener('click', function (e) { e.stopPropagation(); menue(); });
    document.addEventListener('click', function (e) {
      var mm = W.$('#modulmenue');
      if (!document.contains(e.target)) return;   // Element wurde gerade neu gezeichnet
      if (!mm.hidden && !mm.contains(e.target) && !e.target.closest('.schleier') && e.target.id !== 'kreis-menue') menue(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { menue(false); schliessePop(); } });
    W.$('#seitenpfeil').addEventListener('click', function () { leiste(!W.speicher.einstellungen().leisteOffen); });
  };
})();
