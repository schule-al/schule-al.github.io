/* AL-Writer – Bereich fuer Lehrpersonen (nur lesen) */
(function () {
  'use strict';
  var W = window.W;
  function reihe() { return W.module.liste.map(function (d) { return d.id; }).filter(function (id) { return W.daten.lehrpersonen[id]; }); }

  function abschnitt(id) {
    var L = W.daten.lehrpersonen[id], def = W.module.nachId[id];
    if (!L || !def) return '';
    var h = '<section class="lp-abschnitt" id="lp-' + id + '"><h3><span class="mini-taste">' + W.esc(def.kuerzel) + '</span>' + W.esc(def.name) + '</h3>';
    h += '<p><b>Ziel:</b> ' + W.esc(L.ziel) + '</p><p><b>Einsatz:</b> ' + W.esc(L.einsatz) + '</p>';
    if (L.zaehlung) h += '<p><b>Zählweise:</b> ' + W.esc(L.zaehlung) + '</p>';
    if (L.abschnitte) h += '<p><b>Einleitung, Hauptteil, Schluss:</b> ' + W.esc(L.abschnitte) + '</p>';
    h += '<table class="raster lp-raster"><thead><tr><th>Nr.</th><th>Kriterium</th><th>Was genau geprüft wird</th></tr></thead><tbody>' +
      L.kriterien.map(function (k) { return '<tr><td>' + W.esc(k[0]) + '</td><td>' + W.esc(k[1]) + '</td><td>' + W.esc(k[2]) + '</td></tr>'; }).join('') + '</tbody></table>';
    h += '<p class="lp-grenzen"><b>Grenzen:</b> ' + W.esc(L.grenzen) + '</p></section>';
    return h;
  }

  W.lehrpersonen = function () {
    var A = W.daten.lehrpersonen.allgemein;
    var html = '<h2>Für Lehrpersonen <small class="lp-version">AL-Writer %%VERSION%%</small></h2><p>Hier steht genau, was die Module erwarten und prüfen. Die Vorgaben sind fest im Programm hinterlegt und lassen sich hier nicht ändern.</p>' +
      '<nav class="lp-nav"><a href="#lp-allgemein">Allgemein</a>' + (W.katalog ? '<a href="#lp-kompetenzen">Kompetenzen</a>' : '') + reihe().filter(function (id) { return W.module.nachId[id].gruppe !== 'Rechtschreibregeln'; }).map(function (id) { return '<a href="#lp-' + id + '">' + W.esc(W.module.nachId[id].name) + '</a>'; }).join('') +
      '<a href="#lp-regeln">Rechtschreibregeln</a><a href="#lp-geraet">Dieses Gerät</a></nav>' +
      '<section class="lp-abschnitt" id="lp-allgemein"><h3>Allgemein</h3><dl class="lp-liste">' +
      A.map(function (x) { return '<dt>' + W.esc(x[0]) + '</dt><dd>' + W.esc(x[1]) + '</dd>'; }).join('') + '</dl></section>' +
      (W.katalog ? '<section class="lp-abschnitt" id="lp-kompetenzen"><h3>Kompetenzen und Lernziele</h3><p>Diese ' + W.katalog.liste.length +
        ' Kompetenzen prüft der AL-Writer nach jedem Text still im Hintergrund. Die Übersicht der ganzen Klasse sehen Sie in der Lehrer-App «AL-Writer Lehrperson».</p>' + W.katalog.uebersichtHtml() + W.katalog.rasterHtml() + '</section>' : '') +
      reihe().map(function (id, i, l) {
        var kopf = '';
        if (W.module.nachId[id].gruppe === 'Rechtschreibregeln' && (i === 0 || W.module.nachId[l[i - 1]].gruppe !== 'Rechtschreibregeln')) {
          kopf = '<section class="lp-abschnitt" id="lp-regeln"><h3>Rechtschreibregeln</h3><p>' + W.esc(W.daten.lehrpersonen._regeln) + '</p>' +
            '<p>' + l.filter(function (x) { return W.module.nachId[x].gruppe === 'Rechtschreibregeln'; }).map(function (x) { return '<a href="#lp-' + x + '" class="lp-link">' + W.esc(W.module.nachId[x].name) + '</a>'; }).join(' · ') + '</p></section>';
        }
        return kopf + abschnitt(id);
      }).join('');
    var eigene = W.speicher.einstellungen().eigeneWoerter || [];
    html += '<section class="lp-abschnitt" id="lp-geraet"><h3>Dieses Gerät</h3><p><b>Freigegebene Wörter</b> («Wort ist richtig», Kriterium R9): ' +
      (eigene.length ? W.esc(eigene.join(', ')) : '<i>keine</i>') + '</p>' +
      (eigene.length ? '<p><button class="knopf klein leise" id="lp-leeren">Liste leeren</button></p>' : '') + '</section>';
    var dl = W.dialog(html, [{ text: 'Drucken', leise: true, fn: function () { document.body.classList.add('lp-druck'); window.print(); setTimeout(function () { document.body.classList.remove('lp-druck'); }, 500); return false; } }, { text: 'Schliessen' }], function (d) {
      d.classList.add('dialog-breit');
      W.$$('.lp-nav a, a.lp-link, .ue-nav a', d).forEach(function (a) {
        a.addEventListener('click', function (e) { e.preventDefault(); var z = W.$(a.getAttribute('href'), d); if (z) d.scrollTop = z.offsetTop - 10; });
      });
      var leer = W.$('#lp-leeren', d);
      if (leer) leer.addEventListener('click', function () {
        W.speicher.einstellungSetzen('eigeneWoerter', []);
        leer.parentNode.innerHTML = '<i>Die Liste ist leer. Die Wörter werden nach dem nächsten Neuladen der Seite wieder markiert.</i>';
      });
    });
    return dl;
  };
})();
