/* AL-Writer – Uebersichtsseite der Kompetenzen (fuer Lehrpersonen), gemeinsam fuer Kinder-App und Lehrer-App */
(function () {
  'use strict';
  var W = window.W, K = W.katalog;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sortenName(ids) { return ids.map(function (id) { var t = K.textsorten.filter(function (x) { return x.id === id; })[0]; return t ? t.name : id; }).join(', '); }

  K.regelnHtml = function () {
    return '<div class="ue-regeln">' +
      '<div><b>Pro Text</b><p>Tippt das Kind auf «Ich bin mit meinem Text zufrieden», prüft das Programm still alle Kompetenzen. Jede bekommt für diesen Text: ' +
      '<span class="ue-erg">● geklappt</span> <span class="ue-erg">◐ teilweise</span> <span class="ue-erg">○ noch nicht</span> <span class="ue-erg">· kam nicht vor</span>. Die Kinder sehen keine Kompetenzliste und keine Fehlerzahlen, nur ihre Ziele.</p></div>' +
      '<div><b>Stand pro Kompetenz</b><p><b>Geschafft</b>: in 2 Texten geklappt. <b>Sterne</b>: 1 Stern pro Text, in dem es geklappt hat, höchstens 5. ' +
      '<b>Rückfall</b>: Klappt es nach «geschafft» in einem Text nicht, bekommt das Kind einen Hinweis. Klappt es gleich im nächsten Text wieder nicht, wird die Kompetenz zurückgesetzt: Die Sterne bleiben, werden aber grau, und nach 2 guten Texten ist sie wieder geschafft. ' +
      '<b>Unterwegs</b>: kam schon vor, aber noch nicht geschafft. <b>Noch offen</b>: kam noch in keinem Text vor. Sie können den Stand von Hand setzen.</p></div>' +
      '<div><b>Ziele</b><p>Jedes Kind hat 1 oder 2 Ziele, die beim Schreiben als Kärtchen unten links stehen (Ich-Satz, Farbe des Bereichs, Sterne, Anleitung beim Darüberfahren). Die Lehrperson setzt sie in der Lehrer-App. Ohne Ziele der Lehrperson wählt das Programm: eine Kompetenz, die im letzten Text nicht oder nur teilweise geklappt hat, Grundlagen zuerst. Ist sie geschafft, kommt ein zweites Ziel dazu; mit 5 Sternen wandert sie in die Sammlung «Meine Sterne».</p></div>' +
      '<div><b>Was übermittelt wird</b><p>Beim Verbinden mit dem Code, Ende-zu-Ende verschlüsselt (AES-256-GCM, Schlüsseltausch mit ECDH P-256, nur die Lehrer-App kann lesen): Name, Ziele und pro Kompetenz der Stand mit «in x von y Texten geklappt». Dazu pro Text Kennzahlen (Wortzahl, Satzlänge, Lesbarkeit, Wortvielfalt) und die Texte selbst mit früheren Fassungen und Zeitleiste, damit die Lehrperson sie lesen und bei Verlust zurückgeben kann. Texte, die das Kind als <b>privat</b> markiert, gehen nicht mit; die Lehrperson sieht nur, wie viele es gibt. Gespeichert wird alles nur im Browser der Lehrer-App und in ihrer verschlüsselten Sicherung.</p></div>' +
      '</div>';
  };

  /* Gliederung nach dem Zuercher Textanalyseraster (Nussbaumer & Sieber 1994) */
  K.rasterHtml = function () {
    var R = K.raster;
    var h = '<section class="ue-bereich ue-raster" id="ue-raster" style="--bf:#444"><h3>Nach dem Zürcher Textanalyseraster <small>Nussbaumer und Sieber (1994): Bezugsgrössen, Richtigkeit, Angemessenheit</small></h3>' +
      '<p class="ue-ich">Dieselben ' + K.liste.length + ' Kompetenzen, geordnet nach dem Zürcher Textanalyseraster. In der Lehrer-App können Sie Übersicht und Kinder-Details mit dem Schalter «Zürcher Raster» so anzeigen. ' +
      'Das Raster trennt <b>Richtigkeit</b> (richtig oder falsch nach Regel) von <b>Angemessenheit</b> (passt der Text zu Zweck und Lesenden). Gezählte Fehler betreffen nur die Richtigkeit.</p>' +
      '<table class="ue-tabelle"><thead><tr><th>Raster</th><th>Bereich</th><th>Kompetenzen im AL-Writer</th></tr></thead><tbody>';
    h += '<tr><td class="ue-nr" style="border-left:5px solid ' + R.teile[0].farbe + '">0</td><td><b>Bezugsgrössen</b><br><span class="ue-ich">' + esc(R.teile[0].text) + '</span></td><td>' + R.masse.map(function (m) { return '<b>' + esc(m.name) + '</b> (' + esc(m.raster) + '): ' + esc(m.text); }).join('<br>') + '</td></tr>';
    R.teile.slice(1).forEach(function (t) {
      var gs = R.gruppen.filter(function (g) { return g.teil === t.id; });
      if (!gs.length) { h += '<tr><td class="ue-nr" style="border-left:5px solid ' + t.farbe + '">' + t.id + '</td><td><b>' + esc(t.name) + '</b></td><td>' + esc(t.text) + '</td></tr>'; return; }
      gs.forEach(function (g, i) {
        h += '<tr>' + (i === 0 ? '<td class="ue-nr" rowspan="' + gs.length + '" style="border-left:5px solid ' + t.farbe + '">' + t.id + '<br><small>' + esc(t.name) + '</small></td>' : '') +
          '<td><b>' + esc(g.id + ' ' + g.name) + '</b><br><span class="ue-ich">' + esc(g.fach) + '</span></td><td>' + g.ids.map(function (id) { return '<b>' + id + '</b> ' + esc(K.nachId[id].lp); }).join(' · ') + '</td></tr>';
      });
    });
    return h + '</tbody></table></section>';
  };

  /* Ganze Uebersicht als HTML. opts.kompakt: ohne Regeln */
  K.uebersichtHtml = function (opts) {
    opts = opts || {};
    var h = '';
    if (!opts.kompakt) h += K.regelnHtml();
    h += '<nav class="ue-nav">' + K.bereiche.map(function (b) { return '<a href="#ue-' + b.id + '" style="--bf:' + (b.farbe || '#555') + '">' + b.id + ' ' + esc(b.name) + '</a>'; }).join('') + (K.raster ? '<a href="#ue-raster" style="--bf:#444">Zürcher Raster</a>' : '') + '</nav>';
    K.bereiche.forEach(function (b) {
      var l = K.liste.filter(function (k) { return k.b === b.id; });
      h += '<section class="ue-bereich" id="ue-' + b.id + '" style="--bf:' + (b.farbe || '#555') + '"><h3>' + b.id + ' ' + esc(b.name) + ' <small>Etikett auf den Kärtchen: «' + esc(b.etikett || b.kind) + '» · ' + l.length + ' Kompetenzen</small></h3>' +
        '<table class="ue-tabelle"><thead><tr><th>Nr.</th><th>Kärtchen für das Kind</th><th>Für Lehrpersonen</th><th>Beispiel</th><th>Das prüft das Programm</th><th>Geklappt, wenn …</th></tr></thead><tbody>';
      l.forEach(function (k) {
        h += '<tr><td class="ue-nr">' + k.id + '</td>' +
          '<td><b>' + esc(k.ich) + '</b><br><span class="ue-ich">Kurz: ' + esc(k.kind) + (K.tipps && K.tipps[k.id] ? '<br>So geht\'s: ' + esc(K.tipps[k.id]) : '') + '</span></td>' +
          '<td>' + esc(k.lp) + (k.nur ? '<br><span class="ue-nur">nur: ' + esc(sortenName(k.nur)) + '</span>' : '') + '</td>' +
          '<td>' + (k.gut ? '<span class="ue-so">So: ' + esc(k.gut) + '</span>' : '') + (k.nicht ? '<br><span class="ue-nicht">Nicht so: ' + esc(k.nicht) + '</span>' : '') + '</td>' +
          '<td class="ue-prueft">' + esc(k.prueft) + '</td>' +
          '<td class="ue-geklappt">' + esc(k.geklappt) + '</td></tr>';
      });
      h += '</tbody></table></section>';
    });
    return h;
  };
})();
