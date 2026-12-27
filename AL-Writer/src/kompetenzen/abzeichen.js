/* AL-Writer – Sammelkarten (Abzeichen) fuer die Ziele
   Gleiche Zeichnung in der App und auf dem Druckbogen.
   Form nach Bereich: A Schild, B Sechseck, C Rosette, D Medaille mit Baendern.
   Metall nach Sternen: 1–2 Bronze, 3–4 Silber, 5 Gold. Ziel (unterwegs) ohne Metall, Zurueck in Grau.
   Sammelwesen (wesen-daten.js, wesen-bilder.js): pro Ziel ein Wesen in drei Stufen, Bronze klein, Gold gross.
   K.abzeichenSvg(id, stufe)  K.karteGross(id, s, opts)  K.druckbogenHtml(opts) */
(function () {
  'use strict';
  var W = window.W, K = W.katalog;

  /* Zeichen in der Mitte des Abzeichens */
  K.zeichen = {
    A1: 'abc', A2: 'Ab', A3: 'Hund', A5: 'Lesen', A6: 'geht', A7: 'ie', A8: 'mm', A9: 'ck', A10: 'tz', A11: 'äu', A12: 'd/t', A13: '-ig', A14: 'Uhr',
    A15: 'v', A16: 'k', A18: 'DE', A19: 'dass', A20: 'seit', A21: 'viel', A22: 'a+b', A23: 'Lern', A24: 'ok!', A25: 'lief',
    B1: '.?!', B2: 'a, b', B3: ', dass', B4: 'wenn,', B5: ', der', B6: ', aber', B8: '«…»', B9: 'S+V', B10: 'wir', B11: 'Zeit', B12: 'ging',
    B13: 'dem', B14: 'kurz', B15: 'weil', B17: 'ich',
    C1: 'sagen', C2: 'gehen', C3: 'tun', C4: 'bunt', C5: 'schön', C6: 'wie', C7: 'Abc', C8: 'Am …', C9: '-end', C10: 'Als …', C11: '≠', C12: 'er',
    C13: 'froh', C14: 'Sinne', C15: 'Rede', C16: '!!', C17: 'zuerst', C18: 'cool', C19: 'halt', C20: '100',
    D1: 'Titel', D2: 'E H S', D3: '¶', D5: 'W?', D6: 'Ende', D7: '1 2 3', D8: 'Es war', D9: 'Info', D10: 'Erz.', D11: 'Wie?', D12: 'Brief',
    D13: 'Rezept', D14: 'Fabel', D15: 'Kern', D16: 'denn', D17: 'Elf'
  };

  var METALL = {
    bronze: ['#f0b27a', '#b8692e', '#7a3f17', 'Bronze'],
    silber: ['#ffffff', '#b9c4cc', '#6f7d87', 'Silber'],
    gold: ['#fff2a8', '#e9b21b', '#9a6a00', 'Gold'],
    ziel: ['#5a5148', '#3d362f', '#2a241f', 'Ziel'],
    grau: ['#d6d2cb', '#9a958a', '#6b665d', 'Grau'],
    druck: ['#ffffff', '#ffffff', '#ffffff', '']
  };
  K.stufeVon = function (s) {
    if (!s) return 'ziel';
    if (s.zurueck) return 'grau';
    if (s.status !== 'erreicht') return 'ziel';
    return s.sterne >= 5 ? 'gold' : s.sterne >= 3 ? 'silber' : 'bronze';
  };
  K.stufenName = function (st) { return (METALL[st] || METALL.ziel)[3]; };

  var FORM = {
    A: 'M50 4 L90 16 L90 50 C90 75 72 90 50 98 C28 90 10 75 10 50 L10 16 Z',
    B: 'M50 3 L92 27 L92 73 L50 97 L8 73 L8 27 Z',
    C: (function () { var p = [], n = 12; for (var i = 0; i < n * 2; i++) { var r = i % 2 ? 40 : 48, a = Math.PI * i / n - Math.PI / 2; p.push((50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1)); } return 'M' + p.join(' L') + ' Z'; })(),
    D: 'M50 6 A42 42 0 1 1 49.9 6 Z'
  };
  var INNEN = { A: 'M50 16 L79 25 L79 50 C79 68 66 80 50 86 C34 80 21 68 21 50 L21 25 Z', B: 'M50 15 L82 33 L82 67 L50 85 L18 67 L18 33 Z', C: 'M50 18 A32 32 0 1 1 49.9 18 Z', D: 'M50 17 A31 31 0 1 1 49.9 17 Z' };
  var nr = 0;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* Abzeichen als SVG. stufe: bronze|silber|gold|ziel|grau|druck */
  K.abzeichenSvg = function (id, stufe) {
    var k = K.nachId[id], b = k.b, f = (K.bereich(b) || {}).farbe || '#555', m = METALL[stufe] || METALL.ziel, i = ++nr;
    var z = K.zeichen[id] || id, gr = z.length <= 2 ? 30 : z.length <= 3 ? 25 : z.length <= 4 ? 20 : z.length <= 5 ? 16.5 : 13.5;
    var druck = stufe === 'druck', grau = stufe === 'grau', ziel = stufe === 'ziel';
    var innenF = grau ? '#8b867d' : f;
    var baender = b === 'D' ? '<path d="M30 80 L22 100 L33 95 L38 104 L44 86 Z M70 80 L78 100 L67 95 L62 104 L56 86 Z" fill="' + (druck ? f : innenF) + '" stroke="' + (druck ? '#fff' : m[2]) + '" stroke-width="1.5"/>' : '';
    return '<svg class="abz-svg" viewBox="0 0 100 106" aria-hidden="true">' +
      '<defs><linearGradient id="abm' + i + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + m[0] + '"/><stop offset=".55" stop-color="' + m[1] + '"/><stop offset="1" stop-color="' + m[2] + '"/></linearGradient>' +
      '<linearGradient id="abg' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      baender +
      '<path d="' + FORM[b] + '" fill="' + (druck ? '#fff' : 'url(#abm' + i + ')') + '" stroke="' + (druck ? f : ziel ? f : m[2]) + '" stroke-width="' + (druck || ziel ? 3 : 2) + '"' + (ziel ? ' stroke-dasharray="6 4"' : '') + '/>' +
      '<path d="' + INNEN[b] + '" fill="' + (druck ? f : innenF) + '"' + (ziel ? ' opacity=".55"' : '') + '/>' +
      (druck || ziel ? '' : '<path d="' + INNEN[b] + '" fill="url(#abg' + i + ')"/>') +
      '<text x="50" y="' + (b === 'A' ? 56 : 52) + '" text-anchor="middle" dominant-baseline="middle" font-family="Atkinson Hyperlegible, Arial, sans-serif" font-weight="700" font-size="' + gr + '" fill="#fff"' + (ziel ? ' opacity=".9"' : '') + '>' + esc(z) + '</text>' +
      '</svg>';
  };

  var STERN = '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
  K.sterneReihe = function (n, grau) {
    var h = ''; for (var i = 0; i < 5; i++) h += '<i class="' + (i < n ? 'voll' : '') + '">' + STERN + '</i>';
    return '<span class="abz-sterne' + (grau ? ' grau' : '') + '">' + h + '</span>';
  };

  // ---------------- Kartenstil ----------------
  /* Zwei Kartenformate: 'illustriert' (Sammelwesen, Standard) oder 'abzeichen' (AL-Writer Sammelkarten wie bisher).
     Gespeichert pro Geraet (localStorage). Druckbogen: opts.stil */
  var STIL_SCHLUESSEL = 'alwriter-kartenstil';
  K.kartenStil = function () {
    try { var v = localStorage.getItem(STIL_SCHLUESSEL); if (v === 'abzeichen' || v === 'illustriert') return v; } catch (e) {}
    return K.wesenBild ? 'illustriert' : 'abzeichen';
  };
  K.kartenStilSetzen = function (v) { try { localStorage.setItem(STIL_SCHLUESSEL, v); } catch (e) {} };
  K.stilNamen = { illustriert: 'Sammelkarten illustriert', abzeichen: 'AL-Writer Sammelkarten' };
  /* Kleines Bild im Ziel-Kaertchen */
  K.zielBild = function (id, stufe, sterne) { return K.kartenStil() === 'illustriert' ? K.wesenImg(id, stufe, sterne) : K.abzeichenSvg(id, stufe); };

  // ---------------- Sammelwesen ----------------
  /* Jede Kompetenz hat ein Wesen, das sich in drei Stufen entwickelt:
     Bronze Stufe 1 (klein), Silber Stufe 2, Gold Stufe 3 (gross). Noch nicht erreicht: Schatten von Stufe 1. */
  K.wesenStufe = function (stufe, sterne) {
    if (stufe === 'gold') return 3;
    if (stufe === 'silber') return 2;
    if (stufe === 'grau' || stufe === 'druck') return sterne >= 5 ? 3 : sterne >= 3 ? 2 : 1;
    return 1;
  };
  K.wesenName = function (id, stufe, sterne) {
    var w = K.wesen && K.wesen[id];
    if (!w) return K.nachId[id].kind;
    return stufe === 'ziel' ? '???' : w.n[K.wesenStufe(stufe, sterne) - 1];
  };
  K.wesenNr = function (id) {
    var w = K.wesen && K.wesen[id];
    var nr = w ? w.nr : K.liste.indexOf(K.nachId[id]) + 1;
    return (nr < 10 ? '0' : '') + nr + '/' + K.liste.length;
  };
  /* Bild des Wesens. Ohne Bilddaten: das alte Abzeichen */
  K.wesenImg = function (id, stufe, sterne) {
    var b = K.wesenBild && K.wesenBild[id];
    if (!b) return K.abzeichenSvg(id, stufe);
    var n = K.wesenStufe(stufe, sterne);
    return '<img class="ws-img ws-s' + n + (stufe === 'ziel' ? ' ws-schatten' : '') + '" src="data:image/png;base64,' + b[n - 1] + '" alt="" draggable="false">';
  };

  /* Grosse Sammelkarte (Album, Geschafft-Dialog).
     s = Stand der Kompetenz oder null (Platzhalter). opts.neu: Glanz-Animation */
  function karteWesen(id, s, opts) {
    opts = opts || {};
    var k = K.nachId[id], b = K.bereich(k.b), st = K.stufeVon(s), n = s ? s.sterne || 0 : 0, w = K.wesen && K.wesen[id];
    var unter = st === 'ziel' ? 'Ziel' : st === 'grau' ? 'Wieder am Üben' : K.stufenName(st);
    var wn = K.wesenStufe(st, n), name = K.wesenName(id, st, n);
    return '<div class="abz-karte ws-karte st-' + st + (opts.neu ? ' neu' : '') + '" data-id="' + id + '" style="--bf:' + b.farbe + '" tabindex="0" role="button" aria-label="' + esc(name + ', ' + k.kind + ', ' + unter + ', ' + n + ' von 5 Sternen') + '">' +
      '<span class="ws-kopf"><span>' + esc(b.etikett) + '</span><span>' + K.wesenNr(id) + '</span></span>' +
      '<span class="ws-fenster">' + K.wesenImg(id, st, n) + (st === 'gold' || st === 'silber' ? '<span class="ws-holo"></span>' : '') + '</span>' +
      '<span class="ws-name">' + esc(name) + '</span>' +
      (w ? '<span class="ws-rolle">' + esc(w.r) + '</span>' : '') +
      '<span class="abz-titel">' + esc(k.kind) + '</span>' +
      K.sterneReihe(n, st === 'grau') +
      '<span class="abz-fuss"><span>' + esc(unter) + '</span><span>' + (st === 'ziel' ? id : 'Stufe ' + wn + ' von 3') + '</span></span>' +
      (st === 'gold' ? '<span class="abz-glanz"></span>' : '') + '</div>';
  }
  /* Leerer Platz in der Sammlung */
  function leerWesen(bereichId, text) {
    var b = K.bereich(bereichId);
    return '<div class="abz-karte ws-karte st-leer" style="--bf:' + b.farbe + '"><span class="ws-kopf"><span>' + esc(b.etikett) + '</span></span><span class="abz-frage">?</span><span class="abz-titel">' + esc(text || 'Noch nicht entdeckt') + '</span></div>';
  }


  /* AL-Writer Sammelkarten (Abzeichen, bisheriges Format) */
  function karteAbzeichen(id, s, opts) {
    opts = opts || {};
    var k = K.nachId[id], b = K.bereich(k.b), st = K.stufeVon(s), n = s ? s.sterne || 0 : 0;
    var unter = st === 'ziel' ? 'Ziel' : st === 'grau' ? 'Wieder am Üben' : K.stufenName(st);
    return '<div class="abz-karte st-' + st + (opts.neu ? ' neu' : '') + '" data-id="' + id + '" style="--bf:' + b.farbe + '" tabindex="0" role="button" aria-label="' + esc(k.kind + ', ' + unter + ', ' + n + ' von 5 Sternen') + '">' +
      '<span class="abz-bereich">' + esc(b.etikett) + '</span>' +
      '<span class="abz-bild">' + K.abzeichenSvg(id, st) + '</span>' +
      '<span class="abz-titel">' + esc(k.kind) + '</span>' +
      K.sterneReihe(n, st === 'grau') +
      '<span class="abz-fuss"><span>' + esc(unter) + '</span><span>' + id + '</span></span>' +
      (st === 'gold' ? '<span class="abz-glanz"></span>' : '') + '</div>';
  }

  function leerAbzeichen(bereichId, text) {
    var b = K.bereich(bereichId);
    return '<div class="abz-karte st-leer" style="--bf:' + b.farbe + '"><span class="abz-bereich">' + esc(b.etikett) + '</span><span class="abz-frage">?</span><span class="abz-titel">' + esc(text || 'Noch nicht entdeckt') + '</span></div>';
  }
  K.karteGross = function (id, s, opts) { return K.kartenStil() === 'illustriert' && K.wesenBild ? karteWesen(id, s, opts) : karteAbzeichen(id, s, opts); };
  K.karteLeer = function (bereichId, text) { return K.kartenStil() === 'illustriert' && K.wesenBild ? leerWesen(bereichId, text) : leerAbzeichen(bereichId, text); };

  // ---------------- Druckbogen ----------------
  var DRUCK_CSS = '@page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;font-family:"Atkinson Hyperlegible",Arial,sans-serif;color:#222;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.seite{width:210mm;height:297mm;position:relative;page-break-after:always;break-after:page;overflow:hidden}.seite:last-child{page-break-after:auto;break-after:auto}' +
    '.bogen{position:absolute;left:7.5mm;top:9mm;display:grid;grid-template-columns:repeat(3,63mm);grid-auto-rows:88mm;gap:3mm}' +
    '.dk{position:relative;width:63mm;height:88mm;border-radius:3.5mm;border:.6mm solid var(--bf);background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--bf) 16%,#fff) 0,#fff 58%);display:flex;flex-direction:column;align-items:center;overflow:hidden;outline:.2mm dashed #bbb;outline-offset:1.4mm}' +
    '.dk-band{width:100%;background:var(--bf);color:#fff;font-size:2.6mm;font-weight:700;letter-spacing:.12mm;text-transform:uppercase;padding:1.6mm 3mm 1.4mm;display:flex;justify-content:space-between;gap:2mm;white-space:nowrap}' +
    '.dk-bild{width:49mm;height:31mm;margin-top:2mm;border-radius:2mm;background:radial-gradient(circle at 50% 60%,color-mix(in srgb,var(--bf) 22%,#fff) 0,color-mix(in srgb,var(--bf) 8%,#fff) 70%);border:.35mm solid color-mix(in srgb,var(--bf) 45%,#fff);display:flex;align-items:flex-end;justify-content:center;padding-bottom:1.5mm}.dk-bild svg{width:60%;height:100%}' +
    '.dk-bild .ws-img{image-rendering:pixelated;object-fit:contain;display:block}.dk-bild .ws-s1{height:58%;max-width:62%}.dk-bild .ws-s2{height:80%;max-width:80%}.dk-bild .ws-s3{height:100%;max-width:96%}' +
    '.dk-wname{font-size:4.4mm;font-weight:700;margin-top:1.3mm;line-height:1}.dk-rolle{font-size:2.5mm;color:#777;font-style:italic;margin-top:.6mm}' +
    '.dk-alt .dk-bild{width:31mm;height:33mm;margin-top:2.5mm;background:none;border:0;padding:0;display:block}.dk-alt .dk-bild svg{width:100%;height:100%}.dk-alt .dk-titel{font-size:4.1mm;margin-top:1.5mm;min-height:9.6mm}.dk-alt .dk-ich{font-size:2.85mm;line-height:1.3;margin-top:1mm}' +
    '.dk-bronze{border-color:#b8692e}.dk-silber{border-color:#9aa6ae}.dk-gold{border-color:#d9a400;box-shadow:inset 0 0 0 .5mm #f3d36b}' +
    '.dk-titel{font-size:3.4mm;font-weight:700;text-align:center;line-height:1.15;padding:0 3mm;margin-top:1.2mm;min-height:7.8mm;display:flex;align-items:center}' +
    '.dk-ich{font-size:2.6mm;text-align:center;line-height:1.25;padding:0 3.5mm;color:#444;margin-top:.6mm;flex:1;overflow:hidden}' +
    '.dk-sterne{display:flex;gap:1.2mm;margin:1mm 0 1.6mm}.dk-sterne svg{width:6.4mm;height:6.4mm;fill:none;stroke:#c98a00;stroke-width:1.6;stroke-linejoin:round}.dk-sterne .voll svg{fill:#e9b21b}' +
    '.dk-name{width:100%;border-top:.3mm solid #ddd;font-size:2.5mm;color:#777;padding:1.3mm 3mm 1.6mm;display:flex;justify-content:space-between;gap:2mm}.dk-name b{color:#222;font-size:2.9mm}' +
    '.dk-rueck{border-color:var(--bf);background:var(--bf);color:#fff;justify-content:center;outline-color:transparent}' +
    '.dk-rueck .muster{position:absolute;inset:3mm;border:.5mm solid rgba(255,255,255,.55);border-radius:2.5mm;background-image:radial-gradient(rgba(255,255,255,.18) .6mm,transparent .7mm);background-size:5mm 5mm}' +
    '.dk-rueck .logo{position:relative;width:24mm;height:24mm}.dk-rueck .rt{position:relative;font-size:5mm;font-weight:700;margin-top:2mm}.dk-rueck .rs{position:relative;font-size:3mm;opacity:.9;margin-top:1mm;text-transform:uppercase;letter-spacing:.3mm}' +
    '.hinweis{position:absolute;left:7.5mm;right:7.5mm;bottom:4mm;font-size:2.6mm;color:#888;display:flex;justify-content:space-between}' +
    '.pass{padding:12mm 12mm 0}.pass h1{font-size:8mm;margin:0 0 1mm}.pass h1 small{font-size:4mm;color:#888}.pass p{margin:0 0 4mm;color:#555;font-size:3.4mm}.pass h2{font-size:4.2mm;margin:4mm 0 1.5mm;padding:1mm 2.5mm;color:#fff;background:var(--bf);border-radius:1.5mm}' +
    '.pass-raster{display:grid;grid-template-columns:repeat(4,1fr);gap:1.4mm}.pf{display:flex;align-items:center;gap:1.8mm;border:.3mm solid #ccc;border-radius:1.5mm;padding:1mm 1.5mm;font-size:2.8mm;line-height:1.15;min-height:9mm}' +
    '.pf svg,.pf .ws-img{width:7mm;height:7.4mm;flex:none;object-fit:contain;image-rendering:pixelated}.pf b{display:block;font-size:2.6mm;color:#888}.pf .kreis{margin-left:auto;flex:none;width:5.5mm;height:5.5mm;border:.35mm solid #999;border-radius:50%}';

  /* stufeFest (1-3): Karte fuer genau diese Entwicklungsstufe (Druck mit Entwicklungen) */
  var AB = ['', 'Stufe 1/3', 'Stufe 2/3 · ab 3 Sternen', 'Stufe 3/3 · ab 5 Sternen'];
  function druckKarte(id, name, sterne, stufeFest) {
    var k = K.nachId[id], b = K.bereich(k.b), w = K.wesen && K.wesen[id], n = sterne || 0;
    var ws = stufeFest || K.wesenStufe('druck', n), nb = stufeFest ? [0, 0, 3, 5][stufeFest] : n;
    var metall = ['', 'bronze', 'silber', 'gold'][ws];
    return '<div class="dk dk-' + metall + '" style="--bf:' + b.farbe + '"><div class="dk-band"><span>' + esc(b.etikett) + '</span><span>Nr. ' + K.wesenNr(id) + '</span></div>' +
      '<div class="dk-bild">' + K.wesenImg(id, 'druck', nb) + '</div>' +
      '<div class="dk-wname">' + esc(K.wesenName(id, 'druck', nb)) + '</div>' + (w ? '<div class="dk-rolle">' + esc(w.r) + '</div>' : '') +
      '<div class="dk-titel">' + esc(k.kind) + '</div><div class="dk-ich">' + esc(k.ich) + '</div>' +
      '<div class="dk-sterne">' + [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i < n ? 'voll' : '') + '">' + STERN + '</i>'; }).join('') + '</div>' +
      '<div class="dk-name"><span>Gesammelt von <b>' + esc(name || '') + '</b></span><span>' + (stufeFest ? AB[ws] : 'Stufe ' + ws + '/3') + '</span></div></div>';
  }
  function druckAbzeichen(id, name, sterne) {
    var k = K.nachId[id], b = K.bereich(k.b);
    return '<div class="dk dk-alt" style="--bf:' + b.farbe + '"><div class="dk-band"><span>' + esc(b.etikett) + '</span><span>' + id + '</span></div>' +
      '<div class="dk-bild">' + K.abzeichenSvg(id, 'druck') + '</div><div class="dk-titel">' + esc(k.kind) + '</div><div class="dk-ich">' + esc(k.ich) + '</div>' +
      '<div class="dk-sterne">' + [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i < (sterne || 0) ? 'voll' : '') + '">' + STERN + '</i>'; }).join('') + '</div>' +
      '<div class="dk-name"><span>Gesammelt von <b>' + esc(name || '') + '</b></span><span>AL-Writer</span></div></div>';
  }
  var LOGO = '<svg class="logo" viewBox="0 0 120 120"><rect x="6" y="6" width="108" height="108" rx="26" fill="#2b2622"/><rect x="28" y="22" width="64" height="62" rx="4" fill="#f4ecd8"/><path d="M38 40h44M38 50h36M38 60h40" stroke="#b9ad93" stroke-width="3" stroke-linecap="round"/><text x="60" y="76" text-anchor="middle" font-family="Courier New,monospace" font-weight="700" font-size="20" fill="#2b2622">AL</text><rect x="18" y="84" width="84" height="16" rx="5" fill="#f2b705"/><circle cx="34" cy="92" r="3" fill="#2b2622"/><circle cx="48" cy="92" r="3" fill="#2b2622"/><circle cx="62" cy="92" r="3" fill="#2b2622"/><circle cx="76" cy="92" r="3" fill="#2b2622"/><circle cx="90" cy="92" r="3" fill="#2b2622"/></svg>';
  function rueckseite(id) {
    var b = K.bereich(K.nachId[id].b);
    return '<div class="dk dk-rueck" style="--bf:' + b.farbe + '"><div class="muster"></div>' + LOGO + '<div class="rt">Sammelkarte</div><div class="rs">' + esc(b.etikett) + '</div></div>';
  }
  /* opts: ids (Liste, sonst alle), name, sterne {id:n}, rueckseiten (true), pass (true), stil, entwicklungen (alle 3 Stufen) */
  K.druckbogenHtml = function (opts) {
    opts = opts || {};
    var ids = opts.ids && opts.ids.length ? opts.ids : K.liste.map(function (k) { return k.id; });
    var stil = (opts.stil || K.kartenStil()) === 'illustriert' && K.wesenBild ? 'illustriert' : 'abzeichen';
    var karte = stil === 'illustriert' ? druckKarte : druckAbzeichen;
    var seiten = [];
    /* Mit Entwicklungen (nur illustriert): pro Kompetenz eine Zeile mit Stufe 1, 2 und 3.
       Mit Sternen eines Kindes: nur die Stufen, die es schon erreicht hat. */
    var mitEntw = stil === 'illustriert' && opts.entwicklungen;
    var eintraege = [];
    ids.forEach(function (id) {
      if (!mitEntw) { eintraege.push({ id: id }); return; }
      var bis = opts.sterne ? K.wesenStufe('druck', opts.sterne[id] || 0) : 3;
      for (var st = 1; st <= 3; st++) eintraege.push(st <= bis ? { id: id, st: st } : { leer: true });
    });
    if (mitEntw && opts.sterne) eintraege = eintraege.filter(function (e) { return !e.leer; });
    for (var i = 0; i < eintraege.length; i += 9) {
      var teil = eintraege.slice(i, i + 9), nrS = Math.floor(i / 9) + 1, total = Math.ceil(eintraege.length / 9);
      seiten.push('<div class="seite"><div class="bogen">' + teil.map(function (e) { return e.leer ? '<div></div>' : karte(e.id, opts.name, opts.sterne && opts.sterne[e.id], e.st); }).join('') + '</div>' +
        '<div class="hinweis"><span>' + esc(K.stilNamen[stil]) + ' · Vorderseiten ' + nrS + ' von ' + total + '</span><span>Entlang der gestrichelten Linie ausschneiden. Ecken mit dem Eckenstanzer abrunden.</span></div></div>');
      if (opts.rueckseiten !== false) {
        // Rueckseite fuer beidseitigen Druck (lange Kante): Spalten gespiegelt
        var gesp = []; for (var r = 0; r < 3; r++) for (var c = 2; c >= 0; c--) { var x = teil[r * 3 + c]; gesp.push(x && !x.leer ? rueckseite(x.id) : '<div></div>'); }
        seiten.push('<div class="seite"><div class="bogen">' + gesp.join('') + '</div><div class="hinweis"><span>Rückseiten ' + nrS + ' von ' + total + '</span><span>Beidseitig drucken, an der langen Kante wenden.</span></div></div>');
      }
    }
    if (opts.pass !== false) {
      var pass = '';
      K.bereiche.forEach(function (b, bi) {
        if (bi % 2 === 0) pass += (bi ? '</div>' : '') + '<div class="seite pass"><h1>Mein Sammelpass' + (opts.name ? ': ' + esc(opts.name) : '') + (bi ? ' <small>(2)</small>' : '') + '</h1><p>Für jede Sammelkarte, die du bekommst, malst du den Kreis aus.</p>';
        var l = K.liste.filter(function (k) { return k.b === b.id; });
        pass += '<h2 style="--bf:' + b.farbe + '">' + b.id + ' ' + esc(b.name) + '</h2><div class="pass-raster">' + l.map(function (k) {
          return '<div class="pf">' + (stil === 'illustriert' ? K.wesenImg(k.id, 'druck', 0) : K.abzeichenSvg(k.id, 'druck')) + '<span><b>' + k.id + '</b>' + esc(k.kind) + '</span><span class="kreis"></span></div>';
        }).join('') + '</div>';
      });
      seiten.push(pass + '</div>');
    }
    return '<!doctype html><html lang="de"><head><meta charset="utf-8"><title>' + esc(K.stilNamen[stil]) + '</title><style>' + DRUCK_CSS + '</style></head><body>' + seiten.join('') + '</body></html>';
  };
  /* Druckbogen in neuem Fenster oeffnen und Drucken anbieten */
  K.druckbogenOeffnen = function (opts) {
    var html = K.druckbogenHtml(opts).replace('</body>', '<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body>');
    var url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    var w = window.open(url, '_blank');
    if (!w) { var a = document.createElement('a'); a.href = url; a.download = 'AL-Writer Sammelkarten.html'; document.body.appendChild(a); a.click(); a.remove(); }
  };
})();
