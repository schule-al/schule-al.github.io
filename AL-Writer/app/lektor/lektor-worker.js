/* Lektor im Hintergrund (Web Worker): laedt das Woerterbuch einmal und prueft dann Texte. */
importScripts('hunspell-wasm.js', 'daten/de_CH_aff.js', 'daten/de_CH_dic.js', 'daten/zusatzwoerter.js', 'daten/lexikon.js', 'daten/thesaurus.js', 'lexikon-kern.js', 'grammatik-kern.js', 'lektor-kern.js');

var bereit = self.LektorKern.start();

self.onmessage = function (e) {
  var d = e.data || {};
  bereit.then(function () {
    var r = null;
    if (d.typ === 'pruefe') r = self.LektorKern.pruefe(d.text, d.optionen);
    else if (d.typ === 'vorschlaege') r = self.LektorKern.vorschlaege(d.wort, d.max);
    else if (d.typ === 'woerter') { self.LektorKern.woerterHinzufuegen(d.liste); r = true; }
    else if (d.typ === 'korrekt') r = self.LektorKern.korrekt(d.wort);
    else if (d.typ === 'saetze') r = self.LektorKern.saetze(d.text);
    else if (d.typ === 'synonyme') r = self.LektorKern.synonyme(d.wort);
    else if (d.typ === 'start') r = true;
    self.postMessage({ id: d.id, ok: true, r: r });
  }).catch(function (err) {
    self.postMessage({ id: d.id, ok: false, fehler: String(err && err.message || err) });
  });
};
