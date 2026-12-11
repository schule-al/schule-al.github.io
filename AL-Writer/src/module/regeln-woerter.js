/* Rechtschreibregeln (Wortschreibung) – nach den Regeln auf ilern.ch.
   Jedes Modul ordnet Rechtschreibfehler einer Regel zu: Ein Fehler gehoert zur Regel, wenn das falsche Wort
   und ein Vorschlag des Woerterbuchs gleich werden, sobald man den Unterschied der Regel weglaesst
   (Beispiel i oder ie: "Tieger" und "Tiger" werden beide zu "tiger"). */
(function () {
  'use strict';
  var W = window.W, T = W.text;
  W.regeln = W.regeln || {};

  var KLEINWOERTER = W.menge('und sind wird bald ob ab weg und mit bis bei um zum zur vom und auf aus ich mich dich sich nicht noch doch');

  var REGELN = [
    { id: 'r-ae', richtigText: 'Wörter mit ä oder äu', name: 'ä oder e, äu oder eu', kuerzel: 'ä',
      kurz: 'Findet Fehler bei ä/e und äu/eu und erinnert ans Ableiten.',
      norm: [function (w) { return w.replace(/äu/g, 'eu').replace(/ä/g, 'e'); }],
      merke: 'Gibt es ein verwandtes Wort mit a oder au? Dann schreibst du ä oder äu. Sonst meistens e oder eu.',
      beispiele: 'Bäume – Baum, Hände – Hand, Häuser – Haus, er läuft – laufen, aber: Bett, Leute',
      tipp: 'Suche ein verwandtes Wort. Gibt es eine Form mit a oder au?',
      richtig: /ä/i },
    { id: 'r-ck', richtigText: 'Wörter mit ck', name: 'k oder ck', kuerzel: 'ck',
      kurz: 'Findet Fehler bei k und ck.',
      norm: [function (w) { return w.replace(/ck/g, 'k').replace(/kk/g, 'k'); }],
      merke: 'Nach einem kurzen Vokal schreibst du ck (Decke, packen). Nach l, n, r und nach einem langen Vokal steht nur k (Wolke, Bank, Haken).',
      beispiele: 'Zucker, Glocke, backen – aber: Wolke, trinken, Haken, Ekel',
      tipp: 'Sprich das Wort deutlich. Ist der Vokal vor dem k-Laut kurz? Oder steht davor l, n oder r?',
      richtig: /ck/ },
    { id: 'r-tz', richtigText: 'Wörter mit tz', name: 'z oder tz', kuerzel: 'tz',
      kurz: 'Findet Fehler bei z und tz.',
      norm: [function (w) { return w.replace(/tz/g, 'z').replace(/zz/g, 'z'); }],
      merke: 'Nach einem kurzen Vokal schreibst du tz (Katze, sitzen). Nach l, n, r, nach einem langen Vokal und nach ei, au, eu steht nur z (Pilz, Kerze, Brezel, Kreuz).',
      beispiele: 'Katze, Mütze, putzen – aber: Pilz, Herz, Schnauze, heizen',
      tipp: 'Sprich das Wort deutlich. Ist der Vokal vor dem z-Laut kurz? Oder steht davor l, n, r oder ei, au, eu?',
      richtig: /tz/ },
    { id: 'r-ie', richtigText: 'Wörter mit ie', name: 'i oder ie', kuerzel: 'ie',
      kurz: 'Findet Fehler bei i, ie und ih.',
      norm: [function (w) { return w.replace(/ieh/g, 'i').replace(/ie/g, 'i').replace(/ih/g, 'i'); }],
      merke: 'Ein lang gesprochenes i schreibst du fast immer ie (Biene, spielen). Ausnahmen musst du dir merken: mir, dir, wir, gibt, ging, Igel, Tiger, Biber, Musik, Maschine, Krokodil, Kaninchen. Mit ih: ihm, ihn, ihr, ihnen.',
      beispiele: 'Biene, Brief, spielen, lieb – Ausnahmen: Tiger, Musik, ihn',
      tipp: 'Sprich das Wort deutlich. Ist das i lang oder kurz? Ist es eines der Merkwörter (Tiger, Musik, ihn …)?',
      richtig: /ie/ },
    { id: 'r-dt', richtigText: 'Wörter, die auf d, b oder g enden (ohne kurze Wörter wie und, ab, ob)', name: 'd oder t, b oder p am Wortende', kuerzel: 'd/t',
      kurz: 'Findet Fehler bei d/t, b/p und g/k am Wortende und erinnert ans Verlängern.',
      norm: [function (w) { return w.replace(/[dt](?=(s|st|t)?$)/, 'T').replace(/[bp](?=(s|st|t)?$)/, 'P').replace(/[gk](?=(s|st|t)?$)/, 'K'); }],
      merke: 'Am Wortende hörst du oft t, p oder k. Verlängere das Wort, dann hörst du den richtigen Buchstaben: Hund – Hunde, Korb – Körbe, Berg – Berge, gelb – gelbe.',
      beispiele: 'Hund (Hunde), Wald (Wälder), Korb (Körbe), Zug (Züge), aber: Brot (Brote)',
      tipp: 'Verlängere das Wort: Mach die Mehrzahl oder setz eine Endung an. Welchen Laut hörst du jetzt?',
      richtig: /[a-zäöü]{2,}[dbg]$/, richtigFilter: function (w) { return !KLEINWOERTER.has(w.toLowerCase()); } },
    { id: 'r-doppel', richtigText: 'Wörter mit doppeltem Mitlaut oder ss', name: 'Doppelkonsonant', kuerzel: 'mm',
      kurz: 'Findet Fehler bei doppelten Mitlauten (Sonne, Mutter, Fluss).',
      norm: [function (w) { return w.replace(/([bdfglmnprst])\1/g, '$1'); }],
      merke: 'Nach einem kurzen, betonten Vokal folgt oft ein doppelter Mitlaut (Tanne, Stoff, Mutter). Folgen zwei verschiedene Mitlaute, wird nicht verdoppelt (helfen, Wald). Nach ei, au, eu und nach einem langen Vokal kommt kein doppelter Mitlaut (laufen, Hase), ausser bei ss (Strasse, gross). Tipp für Verben: kommen – er kommt.',
      beispiele: 'Sonne, Mutter, Schiff, schwimmen – aber: helfen, Wald, laufen, Hose',
      tipp: 'Sprich das Wort langsam. Ist der Vokal kurz und betont? Hörst du danach nur einen Mitlaut?',
      richtig: /([bdfglmnprt])\1|ss/ },
    { id: 'r-v', richtigText: 'Wörter, die mit v, ver- oder vor- beginnen', name: 'v, f oder w', kuerzel: 'v',
      kurz: 'Findet Fehler bei v, f und w (ver-, vor-, viel/fiel).',
      norm: [function (w) { return w.replace(/v/g, 'f'); }, function (w) { return w.replace(/v/g, 'w'); }],
      merke: 'Den f-Laut schreibst du fast immer mit f. Die Vorsilben ver- und vor- schreibst du mit v (verlaufen, vorlesen). Merkwörter mit v: Vater, Vogel, viel, vier, voll, Volk, Vase, Video, Vulkan, Pulver. viel heisst «eine grosse Menge», fiel kommt von fallen.',
      beispiele: 'vergessen, vorlesen, Vogel – aber: Ferien, Form, fiel (von fallen)',
      tipp: 'Beginnt das Wort mit der Vorsilbe ver- oder vor-? Ist es ein Merkwort mit v?',
      richtig: /^(ver|vor|v)/i },
    { id: 'r-ch', richtigText: 'Wörter wie Kind, Küche, Katze, Kirche, Kopf, Kuchen und Fremdwörter mit ch (Chor, Chaos, Christ)', name: 'k oder ch', kuerzel: 'ch',
      kurz: 'Findet Wörter, die wie in der Mundart mit ch statt k geschrieben sind (Chind statt Kind), und Fremdwörter mit ch.',
      norm: [function (w) { return w.replace(/ch/g, 'k'); }],
      kandidaten: function (w) {
        var l = [];
        if (/^ch/i.test(w)) { var k = (T.istGross(w) ? 'K' : 'k') + w.slice(2); l.push(k, k + 'e', k.replace(/a/, 'ä') + 'e', k.replace(/u/, 'ü').replace(/i$/, 'e')); }
        if (/^k/i.test(w)) { var c = (T.istGross(w) ? 'Ch' : 'ch') + w.slice(1); l.push(c); }
        return l;
      },
      merke: 'In der Mundart sagen wir oft «ch», wo man auf Hochdeutsch k schreibt: Chind – Kind, Chatz – Katze, Chirche – Kirche. In einigen Fremdwörtern schreibt man ch und spricht k: Chor, Christ, Chaos, Charakter, Orchester, Chamäleon.',
      beispiele: 'Kind, Küche, Katze, Kirche, aber: Chor, Chaos, Orchester',
      tipp: 'Wie heisst das Wort auf Hochdeutsch? Hörst du dort ein k?',
      richtig: /^(?:ch[aorl]|chr|orchest|[Kk](?:ind|ü|atz|irch|opf|uch|äs|ugel|alt|auf|lein))/ },
    { id: 'r-ig', richtigText: 'Wörter auf -ig und -lich', name: '-ig und -lich', kuerzel: 'ig',
      kurz: 'Findet Wörter, die auf -ich statt auf -ig enden (lustich statt lustig).',
      norm: [function (w) { return w.replace(/i(ch|g)(?=(e|en|er|es|em|st|ste|sten|t)?$)/, 'IG'); }],
      kandidaten: function (w) { return [w.replace(/ich(?=(e|en|er|es|em|st|ste|sten|t)?$)/, 'ig')]; },
      merke: 'Am Wortende hörst du oft «ich», schreibst aber -ig: lustig, König, wenig. Verlängere das Wort: lustig – lustige, König – Könige. Hörst du dann ein g, schreibst du -ig. Wörter auf -lich bleiben -lich: freundlich, glücklich.',
      beispiele: 'lustig (lustige), König (Könige), wenig – aber: freundlich, plötzlich',
      tipp: 'Verlängere das Wort. Hörst du dann ein g (lustige, Könige)? Dann schreibst du -ig.',
      richtig: /[a-zäöü]{2,}(ig|lich)(e|en|er|es|em|st|ste)?$/i },
    { id: 'r-h', richtigText: 'Wörter mit Dehnungs-h vor l, m, n oder r', name: 'Dehnungs-h', kuerzel: 'h',
      kurz: 'Findet Fehler beim Dehnungs-h (Zahl, fahren, Schule).',
      norm: [function (w) { return w.replace(/([aeiouäöü])h/g, '$1'); }],
      merke: 'Für das Dehnungs-h gibt es keine sichere Regel. Oft steht es nach einem langen Vokal vor l, m, n oder r. Diese Wörter musst du dir merken: Ahnung, Bahn, Bühne, fahren, Fahne, Gefahr, Huhn, Jahr, Lehrer, Mehl, Ohr, sehr, Sohn, Uhr, Wahrheit, wohnen, Zahl.',
      beispiele: 'fahren, Zahl, wohnen, Uhr – ohne h: Schule, Tal, Name, holen',
      tipp: 'Das Dehnungs-h kannst du nicht hören. Ist es ein Merkwort? Schlag im Wörterbuch nach.',
      richtig: /[aeiouäöü]h[lmnr]/ }
  ];

  function gleich(norm, a, b) {
    a = a.toLowerCase(); b = b.toLowerCase();
    if (a === b) return false;
    return norm.some(function (n) { return n(a) === n(b); });
  }

  /* Sucht fuer ein falsches Wort den Vorschlag, der zur Regel passt */
  function passend(regel, m) {
    var schnell = (m.vorschlaege || []).filter(function (s) { return gleich(regel.norm, m.wort, s); })[0];
    if (schnell) return Promise.resolve(schnell);
    return W.lektor.vorschlaegeMemo(m.wort).then(function (v) {
      var s = (v || []).filter(function (x) { return gleich(regel.norm, m.wort, x); })[0];
      if (s || !regel.kandidaten) return s || null;
      // eigene Kandidaten pruefen (z. B. Mundart: Chind -> Kind)
      var kand = regel.kandidaten(m.wort).filter(function (x, i, a) { return x !== m.wort && a.indexOf(x) === i; });
      return Promise.all(kand.map(function (x) { return W.lektor.korrekt(x).then(function (ok) { return ok ? x : null; }); }))
        .then(function (r) { return r.filter(Boolean)[0] || null; });
    });
  }

  function registriere(regel) {
    W.module.registriere({
      id: regel.id, name: regel.name, kuerzel: regel.kuerzel, gruppe: 'Rechtschreibregeln',
      kurz: regel.kurz,
      einsatz: 'jederzeit',
      einsatzText: 'Du kannst das Modul jederzeit einschalten, zum Beispiel wenn du gerade diese Regel übst. Es prüft nur fertige Sätze und lässt den Satz in Ruhe, an dem du schreibst. Schaltest du es später ein, wird sofort der ganze Text geprüft.',
      pause: 1100,
      seitenleiste: 'optional',
      info: {
        so: ['Wellenlinie in Orange: Dieses Wort ist wahrscheinlich falsch geschrieben, und zwar bei dieser Regel.',
          'Fahre über das Wort. Zuerst siehst du eine Frage, die dir hilft, die Regel anzuwenden.',
          'Mit «Lösung zeigen» siehst du das richtige Wort.',
          'In der Seitenleiste steht die Regel als Merkkarte. Dort siehst du auch, welche Wörter mit dieser Regel du schon richtig geschrieben hast.'],
        rasterTitel: 'Die Regel',
        raster: [{ kriterium: 'Merke', sucht: W.esc(regel.merke) }, { kriterium: 'Beispiele', sucht: W.esc(regel.beispiele) }],
        grenzen: 'Das Modul findet nur Wörter, die es nicht gibt. Ein Wort, das es gibt, aber hier falsch ist (zum Beispiel «viel» statt «fiel»), findet es nicht. Das Wörterbuch wird beim Einschalten geladen.'
      },
      start: W.lektor.start,
      pruefe: function (ctx) {
        return W.lektor.pruefe(ctx.text, W.lektor.optionen()).then(function (r) {
          var fehler = r.meldungen.filter(function (m) { return m.art === 'rechtschreibung' && m.wort; });
          return Promise.all(fehler.map(function (m) { return passend(regel, m).then(function (s) { return s ? { m: m, s: s } : null; }); }));
        }).then(function (liste) {
          liste = liste.filter(Boolean);
          var falsch = new Set(liste.map(function (x) { return x.m.von; }));
          var gut = [], gesehen = new Set();
          ctx.analyse.woerter.forEach(function (w) {
            if (w.zahl || falsch.has(w.von) || gesehen.has(w.w)) return;
            if (regel.richtig.test(w.w) && (!regel.richtigFilter || regel.richtigFilter(w.w))) { gut.push({ von: w.von, bis: w.bis, wort: w.w }); gesehen.add(w.w); }
          });
          return {
            marken: liste.map(function (x) { return { von: x.m.von, bis: x.m.bis, klasse: 'm-regel', wort: x.m.wort, richtig: x.s }; }),
            abzeichen: liste.length || '', richtigListe: gut,
            status: (liste.length ? liste.length + (liste.length === 1 ? ' Wort' : ' Wörter') + ' zum Überprüfen' : 'Kein Fehler bei dieser Regel') + (gut.length ? ', ' + gut.length + ' richtig' : '')
          };
        });
      },
      tipp: function (m) {
        return {
          titel: regel.name,
          html: 'Prüfe «<b>' + W.esc(m.wort) + '</b>» mit der Regel.',
          hilfe: '<b>Tipp:</b> ' + W.esc(regel.tipp),
          loesungKnopf: 'Lösung zeigen',
          loesung: function () { return [{ text: m.richtig, ersatz: m.richtig }]; }
        };
      },
      panel: function (k, r) {
        var falsch = W.editor.marken().filter(function (m) { return m.modul === regel.id; });
        k.innerHTML = '<h3><span class="mini-taste">' + W.esc(regel.kuerzel) + '</span>' + W.esc(regel.name) + '</h3>' +
          '<p class="sl-unter" style="color:#e3dccb;font-size:14px"><b>Merke:</b> ' + W.esc(regel.merke) + '</p>' +
          '<p class="sl-unter">' + W.esc(regel.beispiele) + '</p>';
        function chips(titel, liste, problem) {
          if (!liste.length) return;
          k.appendChild(W.el('div', { class: 'sl-gruppe' }, W.esc(titel)));
          var box = W.el('div', { class: 'wortliste' });
          liste.slice(0, 16).forEach(function (f) {
            var b = W.el('button', { class: 'k-fund' + (problem ? ' problem' : ''), title: 'Im Text zeigen' }, W.esc(f.wort));
            b.addEventListener('click', function () { W.editor.zeigeBereiche([{ von: f.von, bis: f.bis }]); });
            box.appendChild(b);
          });
          k.appendChild(box);
        }
        chips('Zum Überprüfen', falsch, true);
        chips('Schon richtig geschrieben', r.richtigListe || [], false);
        if (!falsch.length && !(r.richtigListe || []).length) k.appendChild(W.el('p', { class: 'sl-leer' }, 'In deinem Text kommt diese Regel noch nicht vor.'));
      }
    });
    // Beschreibung fuer Lehrpersonen
    W.daten.lehrpersonen[regel.id] = {
      ziel: 'Rechtschreibregel «' + regel.name + '» im eigenen Text anwenden (Regel nach ilern.ch).',
      einsatz: 'Jederzeit, besonders wenn die Regel gerade geübt wird.',
      kriterien: [
        [regel.kuerzel + '1', 'Regel für die Kinder', regel.merke],
        [regel.kuerzel + '2', 'Was markiert wird', 'Wörter, die das Wörterbuch nicht kennt und bei denen ein Vorschlag des Wörterbuchs sich nur in dieser Regel unterscheidet. Beispiel: ' + regel.beispiele + '. Stufe 1 zeigt den Tipp: «' + regel.tipp + '», Stufe 2 das richtige Wort.'],
        [regel.kuerzel + '3', 'Positive Rückmeldung', 'In der Seitenleiste werden richtig geschriebene Wörter gezeigt, die zur Regel passen: ' + regel.richtigText + '.']
      ],
      grenzen: 'Echte Wörter an der falschen Stelle (viel/fiel, Wal/Wahl) werden nicht gefunden. Gibt das Wörterbuch keinen passenden Vorschlag, wird das Wort nur vom Modul Rechtschreibung markiert.'
    };
  }

  W.regeln.woerter = REGELN;
  W.regeln.passend = passend;
  REGELN.forEach(registriere);
})();
