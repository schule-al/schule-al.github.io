/* Stand aller Apps. NUR HIER ändern: Übersichtsseite und Infoseiten lesen diese Datei.
   Erlaubt sind 'alpha', 'beta' und 'veroeffentlicht'. */
(function () {
  'use strict';
  var APPS = {
    'AL-Writer': 'alpha',
    'AL-Podcast-Studio': 'beta',
    'ALComic': 'alpha',
    'AL-Zeitung': 'alpha',
    'AL-Mindmap': 'alpha',
    'AL3Dprint': 'alpha',
    'KPAL': 'alpha',
    'AL-PDF': 'alpha',
    'AL-DAW': 'alpha',
    'DrAwL': 'alpha',
    'AnimAL': 'alpha',
    'AL-Raster': 'alpha',
    'Sitzplan-Generator': 'alpha',
    'AL-Planer': 'alpha',
    'AL-Tafel': 'alpha'
  };
  var STUFEN = {
    alpha: ['Alpha', 'in Entwicklung', 'Wir sind noch dran. Die App wurde noch nicht mit Kindern getestet, Fehler sind möglich.'],
    beta: ['Beta', 'im Test', 'Wir testen die App gerade mit Kindern und Lehrpersonen.'],
    veroeffentlicht: ['Veröffentlicht', 'geprüft', 'Die App ist geprüft und bereit, auch für andere Schulen.']
  };
  var css = document.createElement('style');
  css.textContent =
    '.al-status{display:inline-block;font:600 15px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:4px 12px;border-radius:999px;background:#ffe3c2;color:#6b3400;white-space:nowrap}' +
    '.al-status[data-stand=beta]{background:#d6e6ff;color:#0f3a86}.al-status[data-stand=veroeffentlicht]{background:#cdeed8;color:#0d5229}' +
    '.al-status-box{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;max-width:46em;margin:14px 0;padding:10px 14px;border-radius:12px;background:#fff;color:#14161c;border:2px solid #f0a35a;font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left}' +
    '.al-status-box[data-stand=beta]{border-color:#6d9df0}.al-status-box[data-stand=veroeffentlicht]{border-color:#5bbd80}.al-status-box>span:last-child{flex:1 1 15em}';
  /* Stempel auf den Bildern der Übersichtsseite, solange eine App Alpha oder Beta ist */
  css.textContent +=
    '.screen{position:relative;container-type:inline-size}.al-stempel{position:absolute;top:7%;right:4%;transform:rotate(8deg);padding:.25em .6em .3em;border:.14em solid currentColor;border-radius:.3em;box-shadow:0 0 0 .1em #fff,0 .15em .6em rgba(20,22,28,.35);background:rgba(255,255,255,.93);color:#b34700;font:800 clamp(12px,9cqi,36px)/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.08em;text-transform:uppercase;text-align:center;pointer-events:none}' +
    '.al-stempel small{display:block;margin-top:.3em;font-size:max(.42em,7px);font-weight:700;letter-spacing:.02em}.al-stempel[data-stand=beta]{color:#1450b8}';
  document.head.appendChild(css);
  function badge(el, st) { el.dataset.stand = st; el.textContent = STUFEN[st][0] + ' · ' + STUFEN[st][1]; }
  function stempel(tile) {
    var el = tile.querySelector('.al-status[data-app]'), bild = tile.querySelector('.screen'), st = el && APPS[el.dataset.app];
    if (!bild || (st !== 'alpha' && st !== 'beta')) return;
    var s = document.createElement('span'), k = document.createElement('small');
    s.className = 'al-stempel'; s.dataset.stand = st; s.textContent = STUFEN[st][0]; k.textContent = STUFEN[st][1];
    s.appendChild(k); bild.appendChild(s);
  }
  function los() {
    document.querySelectorAll('.tile').forEach(stempel);
    document.querySelectorAll('.al-status[data-app]').forEach(function (el) { var st = APPS[el.dataset.app]; if (STUFEN[st]) badge(el, st); });
    document.querySelectorAll('.al-status-box[data-app]').forEach(function (el) {
      var st = APPS[el.dataset.app]; if (!STUFEN[st]) return;
      var b = document.createElement('span'), t = document.createElement('span');
      b.className = 'al-status'; badge(b, st); t.textContent = STUFEN[st][2];
      el.dataset.stand = st; el.replaceChildren(b, t);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
})();
