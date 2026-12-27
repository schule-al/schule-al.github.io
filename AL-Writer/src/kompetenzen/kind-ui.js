/* AL-Writer – Oberfläche für das Kind: Name, Ziel-Kärtchen, Textform, «Ich bin zufrieden», Verbinden, Datei.
   Die Kinder sehen keine Kompetenzliste. Sie sehen nur ihre 1–2 Ziele als Kärtchen unten links. */
(function () {
  'use strict';
  var W = window.W, K = W.katalog, PR = W.profil, S = W.speicher;
  var KI = W.kind = {};

  var ICON = {
    haken: '<svg class="ic" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    ziel: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    verbinden: '<svg class="ic" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
    datei: '<svg class="ic" viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg>'
  };
  function zeit(t) {
    if (!t) return 'noch nie';
    var d = new Date(t), h = new Date(), uhr = d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === h.toDateString()) return 'heute, ' + uhr;
    return d.toLocaleDateString('de-CH', { day: 'numeric', month: 'long' }) + ', ' + uhr;
  }
  function zieleNeu() { KI.ablageKopf(); KI.karten(); }

  // ---------------- Start ----------------
  KI.start = function () {
    PR.beiDateiStatus(function () { KI.ablageKopf(); });
    PR.dateiStart();
    var speichere = S.speichere;
    S.speichere = function () { var r = speichere.apply(S, arguments); PR.geaendert(); return r; };
    var loesche = S.loesche;
    S.loesche = function (id) { var r = loesche.apply(S, arguments); PR.textGeloescht(id); return r; };
    var ausDatei = S.ausDatei;
    S.ausDatei = function (datei) {
      if (!/\.(alw|json)$/i.test(datei.name)) return ausDatei(datei);
      return datei.text().then(function (inhalt) {
        var j = null; try { j = JSON.parse(inhalt); } catch (e) {}
        if (j && j.format === 'al-writer-kind-verschluesselt') {
          return new Promise(function (ok) {
            var dl = W.dialog('<h2>Datei von deiner Lehrperson</h2><p>Diese Datei ist mit einem Passwort geschützt. Deine Lehrperson hat es dir gesagt.</p><p><input type="password" id="pk-pw" autocomplete="off" aria-label="Passwort"></p><p id="pk-pw-info" class="klein-grau" aria-live="polite"></p>',
              [{ text: 'Abbrechen', leise: true, fn: function () { ok([]); } }, { text: 'Öffnen', fn: function (d) { pruefe(d); return false; } }],
              function (d) { var f = W.$('#pk-pw', d); f.focus(); f.addEventListener('keydown', function (e) { if (e.key === 'Enter') pruefe(d); }); });
            function pruefe(d) {
              var info = W.$('#pk-pw-info', d); info.textContent = 'Einen Moment …';
              W.sicher.ohnePasswort(j, W.$('#pk-pw', d).value).then(function (p) {
                var n = PR.ausPaket(p);
                dl.zu(); zieleNeu(); KI.ablageKopf(); if (W.app) W.app.zeigeAblage();
                W.dialog('<h2>Alles wieder da</h2><p>Hallo ' + W.esc(PR.name()) + '! ' + n + (n === 1 ? ' Text ist' : ' Texte sind') + ' wieder auf diesem Gerät, dazu deine Ziele und Sammelkarten.</p><p class="klein-grau">Private Texte hat deine Lehrperson nicht. Die sind nur dort, wo du sie geschrieben hast.</p>', [{ text: 'Super' }]);
                ok([]);
              }, function () { info.textContent = 'Das Passwort stimmt nicht.'; W.$('#pk-pw', d).select(); });
            }
          });
        }
        if (j && j.format === 'al-writer-kind') {
          return new Promise(function (ok) {
            var n = (j.kind && j.kind.name) || '?';
            W.dialog('<h2>Deine AL-Writer-Datei</h2><p>Diese Datei gehört <b>' + W.esc(n) + '</b>. Darin sind ' + (j.texte || []).length + ' Texte und deine Ziele.</p>' +
              '<p>Wenn du sie lädst, holt der AL-Writer alles auf dieses Gerät. Texte, die hier neuer sind, bleiben erhalten.</p>',
              [{ text: 'Abbrechen', leise: true, fn: function () { ok([]); } },
               { text: 'Alles laden', fn: function () { PR.ausDatei(j); zieleNeu(); W.meldung('Datei geladen'); ok([]); if (W.app) W.app.zeigeAblage(); } }]);
          });
        }
        return ausDatei({ name: datei.name, text: function () { return Promise.resolve(inhalt); } });
      });
    };
    // Ziel-Kärtchen beim Schreiben (unten links), passen sich dem freien Platz neben dem Blatt an
    var box = W.el('div', { id: 'ziel-karten', class: 'ziel-karten', 'aria-label': 'Meine Ziele' });
    W.$('#schreiben').appendChild(box);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { platziereKarten(); });
      ro.observe(W.$('#tisch')); ro.observe(W.$('#papierstapel'));
    }
    window.addEventListener('resize', platziereKarten);
    if (!PR.name()) setTimeout(KI.willkommen, 50);
    KI.ablageKopf();
  };

  // ---------------- Willkommen: Name und Datei ----------------
  KI.willkommen = function () {
    W.dialog('<h2>Willkommen beim AL-Writer</h2><p>Wie heisst du? Dein Name steht auf deiner Datei. Deine Lehrperson sieht ihn, wenn du dich mit ihr verbindest.</p>' +
      '<p><input type="text" id="kind-name" maxlength="30" placeholder="Vorname" autocomplete="off"></p>' +
      '<p class="klein-grau">Hast du schon eine AL-Writer-Datei, zum Beispiel von einem anderen Gerät? Dann wähle «Ich habe schon eine Datei».</p>',
      [{ text: 'Ich habe schon eine Datei', leise: true, fn: function () { W.$('#laden-datei').click(); } },
       { text: 'Weiter', fn: function (d) {
         var n = W.$('#kind-name', d).value.trim();
         if (!n) { W.$('#kind-name', d).focus(); return false; }
         PR.setzeName(n); KI.ablageKopf();
         setTimeout(KI.dateiEinrichten, 30);
       } }],
      function (d) { var i = W.$('#kind-name', d); i.focus(); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); W.$$('.dialog-knoepfe .knopf', d).pop().click(); } }); });
  };
  KI.dateiEinrichten = function () {
    var kann = PR.kannDateiZugriff();
    W.dialog('<h2>Deine Datei</h2><p>Alles, was du schreibst, speichert der AL-Writer auf diesem Gerät. Damit nichts verloren geht, kommt zusätzlich alles in <b>eine Datei</b>:</p>' +
      '<p class="datei-name">' + ICON.datei + ' ' + W.esc(PR.dateiname()) + '</p>' +
      (kann ? '<p>Wähle einmal, wo die Datei liegen soll, zum Beispiel in «Dokumente». Danach speichert der AL-Writer immer wieder von selbst in diese Datei. Sie heisst immer gleich.</p>'
        : '<p>Dieser Browser kann die Datei nicht selbst überschreiben. Du kannst sie aber jederzeit auf der Startseite herunterladen.</p>'),
      [{ text: 'Später', leise: true },
       { text: kann ? 'Datei festlegen' : 'Datei herunterladen', fn: function () { PR.dateiWaehlen().then(KI.ablageKopf); } }]);
  };

  // ---------------- Ziel-Kärtchen ----------------
  var STERN = '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
  /* 5 Sterne; gefüllt = Texte, in denen es geklappt hat. Grau, wenn zurückgesetzt. */
  function sterneHtml(s) {
    if (!s || (s.status !== 'erreicht' && !s.zurueck)) return '';
    var h = '';
    for (var i = 0; i < PR.MAX_STERNE; i++) h += '<i class="' + (i < s.sterne ? 'voll' : '') + '">' + STERN + '</i>';
    return '<span class="zk-sterne' + (s.zurueck ? ' grau' : '') + '" title="' + s.sterne + ' von ' + PR.MAX_STERNE + ' Sternen' + (s.zurueck ? ', grau: wieder am Üben' : '') + '">' + h + '</span>';
  }
  KI.sterneHtml = sterneHtml;
  /* art: 'ziel' (Ziel), 'hinweis' (Pass auf), 'sammlung' (früheres Ziel) */
  /* Ziel als Abzeichen-Kärtchen wie bei einem Spiel: links das Abzeichen, rechts Ich-Satz und Sterne */
  function karteHtml(z, st, art) {
    var k = K.nachId[z.id], b = K.bereich(k.b), s = st[z.id];
    art = art || 'ziel';
    var stufe = K.stufeVon(s);
    var etikett = art === 'hinweis' ? 'Pass auf' : (stufe === 'ziel' ? 'Ziel' : K.stufenName(stufe === 'grau' ? 'grau' : stufe)) + ' · ' + b.etikett;
    if (stufe === 'grau' && art !== 'hinweis') etikett = 'Wieder üben · ' + b.etikett;
    var fort = '';
    if (stufe === 'ziel' || stufe === 'grau') { var g = Math.min(2, s.gutSeitReset || 0); fort = '<span class="zk-fort" title="' + g + ' von 2 guten Texten"><i class="' + (g > 0 ? 'ja' : '') + '"></i><i class="' + (g > 1 ? 'ja' : '') + '"></i></span>'; }
    return '<div class="ziel-k art-' + art + ' st-' + stufe + (s.warnung ? ' warnung' : '') + '" tabindex="0" role="button" data-id="' + z.id + '" style="--bf:' + b.farbe + '" aria-label="' + (art === 'hinweis' ? 'Pass auf: ' : 'Ziel: ') + W.esc(k.ich) + '">' +
      '<span class="zk-abz">' + K.zielBild(z.id, stufe, s.sterne || 0) + '</span>' +
      '<span class="zk-text"><span class="zk-bereich">' + W.esc(etikett) + '</span>' +
      '<span class="zk-ich">' + W.esc(k.ich) + '</span>' +
      '<span class="zk-kurz">' + W.esc(k.kind) + '</span>' +
      '<span class="zk-unten">' + (stufe === 'ziel' ? fort : K.sterneReihe(s.sterne || 0, stufe === 'grau')) + '</span>' +
      (s.warnung && art === 'ziel' ? '<span class="zk-hinweis">Pass auf: Im letzten Text hat es nicht geklappt.</span>' : '') + '</span></div>';
  }
  function tutorialHtml(id) {
    var k = K.nachId[id], b = K.bereich(k.b), z = PR.lernziele().filter(function (x) { return x.id === id; })[0], s = PR.stand()[id];
    return '<div class="zt-kopf" style="--bf:' + b.farbe + '"><span>' + W.esc(b.etikett) + '</span>' + (z && z.von === 'lp' ? '<small>Ziel von deiner Lehrperson</small>' : '') + '</div>' +
      '<p class="zt-ich">' + W.esc(k.ich) + '</p>' +
      '<p class="zt-tipp"><b>So geht\'s:</b> ' + W.esc(K.tipps[id] || '') + '</p>' +
      (k.gut ? '<p class="zt-bsp"><span class="so">So</span>' + W.esc(k.gut) + '</p>' : '') +
      (k.nicht ? '<p class="zt-bsp"><span class="nicht">Nicht so</span>' + W.esc(k.nicht) + '</p>' : '') +
      sterneText(s);
  }
  function sterneText(s) {
    if (!s) return '';
    if (s.warnung) return '<p class="zt-warnung"><b>Pass auf:</b> Im letzten Text hat es nicht geklappt. Wenn es im nächsten Text wieder nicht klappt, werden deine Sterne grau.</p>';
    if (s.zurueck) return '<p class="zt-warnung">' + sterneHtml(s) + ' Das übst du wieder. Deine Sterne bleiben, sie sind nur grau. Nach zwei guten Texten leuchten sie wieder.</p>';
    if (s.status === 'erreicht') return '<p class="zt-geschafft">' + sterneHtml(s) + (s.komplett ? ' Fünf Sterne! Das kannst du.' : ' Geschafft! Für jeden guten Text bekommst du einen Stern, bis du fünf hast.') + '</p>';
    var noch = Math.max(0, 2 - (s.gutSeitReset || 0));
    return '<p class="zt-fortschritt">Noch ' + (noch === 1 ? 'ein guter Text' : 'zwei gute Texte') + ', dann hast du es geschafft.</p>';
  }
  var tut = null, tutFuer = null, tutTimer = null;
  function zeigeTutorial(el) {
    clearTimeout(tutTimer);
    if (!tut) {
      tut = W.el('div', { class: 'ziel-tutorial', role: 'tooltip' });
      document.body.appendChild(tut);
      tut.addEventListener('mouseenter', function () { clearTimeout(tutTimer); });
      tut.addEventListener('mouseleave', versteckeTutorial);
    }
    tutFuer = el;
    tut.innerHTML = tutorialHtml(el.getAttribute('data-id'));
    tut.hidden = false;
    var r = el.getBoundingClientRect(), w = Math.min(360, window.innerWidth - 24);
    tut.style.width = w + 'px';
    var links = r.right + 10;
    if (links + w > window.innerWidth - 12) links = Math.max(12, r.left);
    tut.style.left = links + 'px';
    var h = tut.offsetHeight, oben = Math.min(r.bottom - h, window.innerHeight - h - 12);
    if (links === Math.max(12, r.left)) oben = r.top - h - 10;
    tut.style.top = Math.max(12, oben) + 'px';
  }
  function versteckeTutorial(sofort) {
    clearTimeout(tutTimer);
    var weg = function () { if (tut) tut.hidden = true; tutFuer = null; };
    if (sofort === true) weg(); else tutTimer = setTimeout(weg, 180);
  }
  function bindeKarten(box) {
    W.$$('.ziel-k, .abz-karte[data-id]', box).forEach(function (el) {
      el.addEventListener('mouseenter', function () { zeigeTutorial(el); });
      el.addEventListener('mouseleave', function () { versteckeTutorial(); });
      el.addEventListener('focus', function () { zeigeTutorial(el); });
      el.addEventListener('blur', function () { versteckeTutorial(); });
      el.addEventListener('click', function (e) { e.stopPropagation(); if (tutFuer === el && !tut.hidden) versteckeTutorial(true); else zeigeTutorial(el); });
    });
  }
  document.addEventListener('pointerdown', function (e) { if (tut && !tut.hidden && !tut.contains(e.target) && !(e.target.closest && e.target.closest('.ziel-k, .abz-karte'))) versteckeTutorial(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tut && !tut.hidden) versteckeTutorial(true); });

  /* Kärtchen beim Schreiben */
  KI.karten = function () {
    var box = W.$('#ziel-karten'); if (!box) return;
    var ziele = PR.lernziele(), st = PR.stand(), hinweise = KI.hinweise(st, ziele);
    box.innerHTML = ziele.map(function (z) { return karteHtml(z, st); }).join('') + hinweise.map(function (id) { return karteHtml({ id: id }, st, 'hinweis'); }).join('');
    box.hidden = !ziele.length && !hinweise.length;
    bindeKarten(box);
    platziereKarten();
  };
  /* Geschaffte Kompetenzen, bei denen es im letzten Text nicht geklappt hat (ohne die Ziele), höchstens 2 */
  KI.hinweise = function (st, ziele) {
    return K.liste.filter(function (k) { return st[k.id].warnung && !ziele.some(function (z) { return z.id === k.id; }); }).slice(0, 2).map(function (k) { return k.id; });
  };
  function platziereKarten() {
    var box = W.$('#ziel-karten'), tisch = W.$('#tisch'), blatt = W.$('#papierstapel > *');
    if (!box || box.hidden || W.$('#schreiben').hidden || !tisch || !blatt) return;
    var t = tisch.getBoundingClientRect(), p = blatt.getBoundingClientRect();
    var frei = p.left - t.left - 28;
    box.classList.toggle('kompakt', frei < 190);
    box.classList.toggle('schmal', frei < 124);
    box.classList.toggle('mini', frei < 84);
    if (frei < 84) { box.style.left = '9px'; box.style.width = ''; }
    else { box.style.left = (t.left + 14) + 'px'; box.style.width = Math.min(250, frei) + 'px'; }
    box.style.bottom = '16px';
  }
  KI.platziereKarten = platziereKarten;

  // ---------------- Kopf auf der Startseite ----------------
  KI.ablageKopf = function () {
    var box = W.$('#profil-kopf'); if (!box) return;
    var name = PR.name(), ziele = PR.lernziele(), st = PR.stand();
    var html = '<div class="pk-zeile"><div class="pk-hallo">' + (name ? 'Hallo ' + W.esc(name) : 'Hallo') + '</div>' +
      '<div class="pk-knoepfe"><button class="knopf" id="pk-verbinden">' + ICON.verbinden + 'Mit Lehrperson verbinden</button></div></div>';
    var hinweise = KI.hinweise(st, ziele);
    html += '<div class="pk-ziele"><span class="pk-label">' + (ziele.length > 1 ? 'Meine Ziele' : 'Mein Ziel') + '</span>' +
      (ziele.length ? ziele.map(function (z) { return karteHtml(z, st); }).join('')
        : '<div class="pk-ziel-leer">Schreib einen Text und tippe danach auf «Ich bin zufrieden». Dann bekommst du dein Ziel. Auch deine Lehrperson kann dir Ziele geben.</div>') +
      hinweise.map(function (id) { return karteHtml({ id: id }, st, 'hinweis'); }).join('') + '</div>';
    var samm = KI.gesammelt(st);
    html += '<div class="pk-sammlung"><div class="pk-s-kopf"><span class="pk-label">Meine Sammlung</span><span class="pk-zaehler"><b>' + samm.length + '</b> von ' + K.liste.length + ' Karten</span>' +
      '<button class="link-knopf" id="pk-album">Ganzes Album ansehen</button></div>' +
      (samm.length ? '<div class="abz-reihe">' + samm.map(function (id) { return K.karteGross(id, st[id]); }).join('') + '</div>'
        : '<div class="pk-ziel-leer">Noch keine Karte. Wenn du etwas zwei Mal gut machst, bekommst du eine Sammelkarte.</div>') + '</div>';
    html += '<div class="pk-fuss">' + dateiZeile() + '<span>Zuletzt verbunden: ' + zeit(PR.letzteVerbindung()) + '</span>' +
      '<button class="link-knopf" id="pk-name">' + (name ? 'Name ändern' : 'Name eingeben') + '</button></div>';
    box.innerHTML = html;
    bindeKarten(box);
    W.$('#pk-verbinden', box).addEventListener('click', function () { KI.verbinden(); });
    W.$('#pk-name', box).addEventListener('click', KI.nameAendern);
    W.$('#pk-album', box).addEventListener('click', KI.album);

    var da = W.$('#pk-datei', box);
    if (da) da.addEventListener('click', function () {
      var s = PR.dateiStatus();
      if (s === 'erlaubnis') PR.dateiErlauben().then(KI.ablageKopf);
      else if (s === 'bereit') PR.dateiSpeichern().then(function (ok) { W.meldung(ok ? 'In der Datei gespeichert' : 'Speichern hat nicht geklappt'); });
      else if (!PR.kannDateiZugriff()) PR.dateiHerunterladen();
      else KI.dateiEinrichten();
    });
  };
  /* Gesammelte Karten: geschafft oder zurueckgesetzt mit Sternen, nach Gold, Silber, Bronze, Grau */
  KI.gesammelt = function (st) {
    st = st || PR.stand();
    var rang = { gold: 0, silber: 1, bronze: 2, grau: 3 };
    return K.liste.filter(function (k) { var s = st[k.id]; return s.sterne > 0 && (s.status === 'erreicht' || s.zurueck); })
      .map(function (k) { return k.id; })
      .sort(function (a, b) { return rang[K.stufeVon(st[a])] - rang[K.stufeVon(st[b])] || K.liste.indexOf(K.nachId[a]) - K.liste.indexOf(K.nachId[b]); });
  };
  /* Album: alle Bereiche, gesammelte Karten offen, die anderen als Fragezeichen */
  KI.album = function () {
    var st = PR.stand(), samm = KI.gesammelt(st), ziele = PR.lernziele().map(function (z) { return z.id; });
    var h = '<div class="album"><h2>Mein Album <small>' + samm.length + ' von ' + K.liste.length + ' Karten</small></h2>' +
      '<p class="album-info">Für jede Sache, die du zwei Mal gut machst, bekommst du eine Karte. Mit jedem weiteren guten Text bekommt sie einen Stern: Bronze, dann Silber, mit fünf Sternen Gold.' +
      (K.wesenBild ? ' Bei den illustrierten Karten wächst dein Wesen mit: Bei Silber und bei Gold entwickelt es sich weiter.' : '') + '</p>' +
      (K.wesenBild ? '<div class="album-stil" role="group" aria-label="Kartenformat">' + ['illustriert', 'abzeichen'].map(function (v) {
        return '<button class="knopf' + (K.kartenStil() === v ? ' aktiv' : ' leise') + '" data-stil="' + v + '" aria-pressed="' + (K.kartenStil() === v) + '">' + W.esc(K.stilNamen[v]) + '</button>'; }).join('') + '</div>' : '');
    K.bereiche.forEach(function (b) {
      var l = K.liste.filter(function (k) { return k.b === b.id; }), hat = l.filter(function (k) { return samm.indexOf(k.id) >= 0 || ziele.indexOf(k.id) >= 0; });
      var gold = l.filter(function (k) { return K.stufeVon(st[k.id]) === 'gold'; }).length;
      h += '<h3 style="--bf:' + b.farbe + '">' + W.esc(b.etikett) + ' <small>' + l.filter(function (k) { return samm.indexOf(k.id) >= 0; }).length + ' von ' + l.length + (gold ? ' · ' + gold + ' Gold' : '') + '</small></h3><div class="abz-raster">' +
        hat.map(function (k) { return K.karteGross(k.id, st[k.id]); }).join('') +
        (l.length > hat.length ? K.karteLeer(b.id, 'Noch ' + (l.length - hat.length) + ' Karten zu entdecken') : '') + '</div>';
    });
    var dl = W.dialog(h + '</div>', [{ text: 'Schliessen' }]), d = dl.el || dl;
    d.classList.add('album-dialog');
    d.scrollTop = 0;
    W.$$('.album-stil [data-stil]', d).forEach(function (b) { b.addEventListener('click', function () {
      K.kartenStilSetzen(b.getAttribute('data-stil'));
      if (dl.zu) dl.zu();
      KI.album();
      KI.karten(); KI.ablageKopf();
    }); });
    bindeKarten(d);
  };
  function dateiZeile() {
    var s = PR.dateiStatus();
    if (!PR.kannDateiZugriff()) return '<button class="pk-datei" id="pk-datei">' + ICON.datei + 'Datei herunterladen</button>';
    if (s === 'bereit') return '<button class="pk-datei ok" id="pk-datei" title="Jetzt in die Datei speichern">' + ICON.datei + 'Gespeichert in «' + W.esc(PR.dateiname()) + '»</button>';
    if (s === 'erlaubnis') return '<button class="pk-datei achtung" id="pk-datei">' + ICON.datei + 'Speichern in die Datei erlauben</button>';
    if (s === 'fehler') return '<button class="pk-datei achtung" id="pk-datei">' + ICON.datei + 'Datei neu festlegen</button>';
    return '<button class="pk-datei achtung" id="pk-datei">' + ICON.datei + 'Datei festlegen</button>';
  }
  KI.nameAendern = function () {
    W.dialog('<h2>Dein Name</h2><p><input type="text" id="kind-name" maxlength="30" value="' + W.esc(PR.name()) + '"></p><p class="klein-grau">Der Name steht auf deiner Datei. Ändere ihn nur, wenn er falsch ist.</p>',
      [{ text: 'Abbrechen', leise: true }, { text: 'Speichern', fn: function (d) { var n = W.$('#kind-name', d).value.trim(); if (!n) return false; PR.setzeName(n); KI.ablageKopf(); } }],
      function (d) { W.$('#kind-name', d).focus(); });
  };

  // ---------------- Textform wählen ----------------
  KI.textformen = function () {
    return K.textsorten.filter(function (t) { return !t.karte; }).map(function (t) { var m = W.module.nachId[t.id]; return { id: t.id, name: t.name, kurz: m ? m.kurz : 'Ohne Checkliste. Du schreibst einfach los.' }; });
  };
  KI.aktiveTextform = function () {
    var doc = W.app && W.app.doc(); if (!doc) return 'frei';
    return (doc.module || []).filter(function (id) { return W.module.nachId[id] && W.module.nachId[id].gruppe === 'Textsorten'; })[0] || 'frei';
  };
  KI.textformSetzen = function (id) {
    var doc = W.app && W.app.doc(); if (!doc) return;
    if (id === 'frei') {
      var akt = KI.aktiveTextform();
      if (akt !== 'frei') W.module.schalte(akt, false);
      doc.textsorte = 'frei';
    } else W.module.schalte(id, true);
    S.speichere(doc);
  };
  KI.textformWaehlen = function (neu) {
    var akt = KI.aktiveTextform();
    /* Unten rechts: Schreibkarten (nur wenn die Kartenbilder in der App sind) */
    function karten() {
      var SK = W.schreibkarten;
      if (!SK || !SK.vorhanden || !SK.vorhanden()) return '';
      if (!SK.verfuegbar()) return '<button class="tf-wahl tf-karten gesperrt" data-karten="zu" title="Noch nicht freigeschaltet"><b>Schreibkarten</b><span>Deine Lehrperson muss die Karten zuerst freischalten.</span><i class="tf-schloss">' + SK.schloss + '</i></button>';
      return '<button class="tf-wahl tf-karten' + (akt === 'schreibkarte' ? ' gewaehlt' : '') + '" data-karten="1"><b>Schreibkarten</b><span>Zieh eine Karte mit einer Schreibidee vom Kartenbrett.</span>' +
        '<i class="tf-stapel" aria-hidden="true">' + [12, 2, 22].map(function (n) { return '<img alt="" src="' + SK.bild(n) + '">'; }).join('') + '</i></button>';
    }
    var dl = W.dialog('<h2>' + (neu ? 'Was schreibst du?' : 'Textform') + '</h2><p>Wähle eine Textform. Rechts siehst du dann, was dazugehört, und kannst abhaken, was du schon hast.</p>' +
      '<div class="tf-raster">' + KI.textformen().map(function (t) {
        return '<button class="tf-wahl' + (t.id === akt ? ' gewaehlt' : '') + '" data-tf="' + t.id + '"><b>' + W.esc(t.id === 'frei' ? 'Einfach schreiben' : t.name) + '</b><span>' + W.esc(t.kurz) + '</span></button>';
      }).join('') + karten() + '</div>', [{ text: neu ? 'Später' : 'Schliessen', leise: true }], function (d) {
        W.$$('.tf-wahl', d).forEach(function (b) {
          b.addEventListener('click', function () {
            if (b.getAttribute('data-karten') === 'zu') { dl.zu(); if (!W.schreibkarten.frei()) W.schreibkarten.freischalten(W.schreibkarten.starten); else W.meldung('Diese Hilfe hat deine Lehrperson gesperrt.'); return; }
            if (b.hasAttribute('data-karten')) { dl.zu(); W.schreibkarten.starten(); return; }
            KI.textformSetzen(b.getAttribute('data-tf'));
            dl.zu();
            if (W.editor.fokus) W.editor.fokus();
          });
        });
      });
  };

  // ---------------- Ich bin mit meinem Text zufrieden ----------------
  KI.zufrieden = function () {
    var doc = W.app && W.app.doc(); if (!doc) return;
    W.app.speichernJetzt();
    if (S.woerterZaehlen(doc) < 20) { W.dialog('<h2>Fast</h2><p>Dein Text ist noch sehr kurz. Schreib noch etwas weiter.</p>', [{ text: 'Weiterschreiben' }]); return; }
    doc.textsorte = KI.aktiveTextform();
    doc.fertig = Date.now();
    S.speichere(doc);
    if (doc.privat) {
      W.dialog('<h2>Super</h2><p>Dein Text ist gespeichert. Er ist privat: Er geht nicht an deine Lehrperson und zählt nicht für deine Sammelkarten.</p>',
        [{ text: 'Weiterschreiben', leise: true }, { text: 'Zu meinen Texten', fn: function () { if (W.app) W.app.zeigeAblage(); } }]);
      return;
    }
    var dl = W.dialog('<h2>Super</h2><p id="zf-text" class="zf-laeuft">Dein Text wird gespeichert …</p><div id="zf-ziele"></div>', [
      { text: 'Weiterschreiben', leise: true },
      { text: 'Zu meinen Texten', leise: true, fn: function () { if (W.app) W.app.zeigeAblage(); } },
      { text: 'Mit Lehrperson verbinden', fn: function () { setTimeout(KI.verbinden, 30); } }
    ]);
    var zieleVorher = PR.lernziele().map(function (z) { return z.id; });
    PR.auswerten(doc).then(function (r) {
      var h = '', st = PR.stand(), fertig = r.zielGeschafft || [];
      function abschnitt(titel, ids, text, art) {
        if (!ids.length) return;
        h += '<p class="zf-titel"><b>' + titel + '</b>' + (text ? ' ' + text : '') + '</p><div class="zf-karten">' + ids.slice(0, 3).map(function (id) { return karteHtml({ id: id }, st, art); }).join('') + '</div>';
      }
      /* Gewonnene Sammelkarten gross, mit Glanz wie bei einem Spiel */
      function gewonnen(titel, ids, text) {
        if (!ids.length) return;
        h += '<p class="zf-titel"><b>' + titel + '</b>' + (text ? ' ' + text : '') + '</p><div class="zf-gewonnen">' + ids.slice(0, 4).map(function (id) { return K.karteGross(id, st[id], { neu: true }); }).join('') + '</div>';
      }
      function istZiel(id) { return zieleVorher.indexOf(id) >= 0 && fertig.indexOf(id) < 0; }
      gewonnen('Ziel geschafft!', r.neu.filter(istZiel), 'Zweimal hat es gut geklappt. Die Karte ist jetzt in deinem Album. Für jeden weiteren guten Text bekommt sie einen Stern.');
      gewonnen('Neue Sammelkarte!', r.neu.filter(function (id) { return zieleVorher.indexOf(id) < 0; }), 'Das hast du schon zwei Mal gut gemacht.');
      var aufstieg = r.sterne.filter(function (id) { var s = st[id]; return zieleVorher.indexOf(id) >= 0 && (s.sterne === 3 || s.sterne === 5); });
      gewonnen('Ein Stern mehr!', r.sterne.filter(istZiel).filter(function (id) { return aufstieg.indexOf(id) < 0; }), '');
      gewonnen('Aufgestiegen!', aufstieg.filter(function (id) { return fertig.indexOf(id) < 0; }), 'Deine Karte ist jetzt aus Silber.');
      gewonnen('Gold!', fertig, 'Fünf Sterne: Das kannst du jetzt. Die goldene Karte bleibt in deinem Album.');
      abschnitt('Pass auf:', r.hinweise, 'In diesem Text hat es nicht so gut geklappt. Achte im nächsten Text wieder darauf.', 'hinweis');
      abschnitt('Das übst du wieder:', r.zurueck, 'Deine Sterne bleiben, sie sind jetzt grau. Nach zwei guten Texten leuchten sie wieder.');
      if (r.neuesZiel) abschnitt(zieleVorher.length ? 'Dazu kommt ein neues Ziel:' : 'Dein Ziel:', [r.neuesZiel], '');
      W.$('#zf-text', dl.el).className = '';
      W.$('#zf-text', dl.el).textContent = 'Dein Text ist gespeichert. Am Ende der Stunde verbindest du dich mit deiner Lehrperson.';
      W.$('#zf-ziele', dl.el).innerHTML = h;
      bindeKarten(W.$('#zf-ziele', dl.el));
      zieleNeu();
    });
  };

  // ---------------- Mit der Lehrperson verbinden ----------------
  KI.verbinden = function () {
    var dl = W.dialog('<h2>Mit der Lehrperson verbinden</h2>' +
      '<p>Gib den Code ein, den deine Lehrperson zeigt. Dein Name, dein Stand und deine Texte werden verschlüsselt übermittelt. Private Texte (mit Schloss) bleiben nur bei dir.</p>' +
      '<p><input type="text" id="vb-code" class="code-feld" maxlength="8" autocomplete="off" spellcheck="false" value="' + W.esc(PR.code()) + '" placeholder="CODE"></p>' +
      '<p id="vb-status" class="vb-status">Zuletzt verbunden: ' + zeit(PR.letzteVerbindung()) + '</p>' +
      '<p class="klein-grau"><button class="link-knopf dunkel" id="vb-ohne">Kein Internet? Ziel-Code eingeben</button></p>',
      [{ text: 'Schliessen', leise: true },
       { text: 'Verbinden', fn: function (d) {
         if (!PR.name()) { W.meldung('Gib zuerst deinen Namen ein.'); setTimeout(KI.nameAendern, 30); return; }
         var st = W.$('#vb-status', d), knopf = W.$$('.dialog-knoepfe .knopf', d).pop();
         function los(optionen) {
           knopf.disabled = true; st.className = 'vb-status laeuft';
           PR.verbinden(W.$('#vb-code', d).value, function (t) { st.textContent = t; }, optionen).then(function (r) {
             st.className = 'vb-status ok';
             st.innerHTML = 'Verschlüsselt verbunden.' + (r.lernziele.length ? ' ' + (r.lernziele.length > 1 ? 'Deine Ziele: ' : 'Dein Ziel: ') + r.lernziele.map(function (z) { return '<b>' + W.esc(K.nachId[z.id].ich) + '</b>'; }).join(' ') : '') +
               (r.zurueck != null ? '<span class="vb-zurueck">Deine Daten sind zurück: ' + r.zurueck + (r.zurueck === 1 ? ' Text' : ' Texte') + ', deine Ziele und Sammelkarten.</span>' : '') +
               (r.neueTexte ? '<span class="vb-zurueck">Deine Lehrperson hat ' + (r.neueTexte === 1 ? 'einen Text' : r.neueTexte + ' Texte') + ' von dir abgetippt. Du findest ' + (r.neueTexte === 1 ? 'ihn' : 'sie') + ' in «Meine Texte».</span>' : '') +
               (r.texte ? '<span class="vb-fp">' + r.texte + (r.texte === 1 ? ' Text' : ' Texte') + ' an die Lehrperson übertragen</span>' : '') +
               '<span class="vb-fp">Lehrer-App ' + W.esc(r.fingerabdruck) + '</span>';
             knopf.disabled = false; knopf.textContent = 'Nochmals verbinden';
             zieleNeu();
             if ((r.zurueck != null || r.neueTexte) && W.app && !W.$('#ablage').hidden) W.app.zeigeAblage();
           }).catch(function (e) {
             st.className = 'vb-status fehler'; knopf.disabled = false;
             st.textContent = e.message || 'Verbindung fehlgeschlagen.';
             if (e.art === 'fremd') {
               st.innerHTML = W.esc(e.message) + '<span class="vb-fp">Bisher: ' + W.esc(e.alt) + ' · Jetzt: ' + W.esc(e.neu) + '</span>';
               var b = W.el('button', { class: 'knopf klein leise' }, 'Neue Lehrer-App annehmen');
               b.addEventListener('click', function () { b.remove(); los({ neueLp: true }); });
               st.appendChild(b);
             }
           });
         }
         los();
         return false;
       } }],
      function (d) {
        var i = W.$('#vb-code', d); i.focus(); i.select();
        i.addEventListener('input', function () { i.value = i.value.toUpperCase(); });
        i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); W.$$('.dialog-knoepfe .knopf', d).pop().click(); } });
        W.$('#vb-ohne', d).addEventListener('click', function () { dl.zu(); KI.zielCode(); });
      });
  };
  KI.zielCode = function () {
    W.dialog('<h2>Ziel-Code</h2><p>Deine Lehrperson kann dir einen Ziel-Code geben, zum Beispiel <b>A3+C7</b>. Damit bekommst du deine Ziele auch ohne Internet.</p>' +
      '<p><input type="text" id="lz-code" class="code-feld" maxlength="12" autocomplete="off" placeholder="A3+C7"></p>',
      [{ text: 'Abbrechen', leise: true }, { text: 'Übernehmen', fn: function (d) {
        var ids = PR.zielCode(W.$('#lz-code', d).value);
        if (!ids) { W.meldung('Diesen Code kenne ich nicht.'); return false; }
        zieleNeu();
        W.meldung(ids.length > 1 ? 'Du hast neue Ziele.' : 'Du hast ein neues Ziel.');
      } }], function (d) { W.$('#lz-code', d).focus(); });
  };
})();
