/* AL-Mindmap – Knöpfe, Fenster, Startseite, Raum, Abstimmen, Zeigen, Export */
let toastT; const toast = (t, knopf, f) => { const e = $('toast'); e.textContent = t; e.classList.toggle('mit', !!knopf); if (knopf) { const b = document.createElement('button'); b.textContent = knopf; b.onclick = () => { e.classList.remove('an', 'mit'); f(); }; e.append(b); } e.classList.add('an'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('an', 'mit'), knopf ? 7000 : 3200); };
const zeigeStand = t => { $('stand').textContent = t; };
const helpAn = () => document.body.classList.contains('helpmode');

/* ---------- Werkzeuge ---------- */
const WZ = {
  sel: ['mouse-pointer-2', 'Auswahl', 'Auswählen|Antippen wählt aus, ziehen verschiebt, doppelt tippen schreibt. Lange drücken öffnet ein Menü. Mit gedrückter Umschalttaste wählst du mehreres aus.'],
  hand: ['hand', 'Hand', 'Hand|Verschiebt die Ansicht. Mit zwei Fingern oder gedrückter Leertaste geht es immer.'],
  stift: ['pencil', 'Stift', 'Stift|Zeichnet frei. Beim Antippen wählst du Farbe und Dicke. Sobald du den Eingabestift benutzt, verschiebt der Finger nur noch die Ansicht.'],
  marker: ['highlighter', 'Leuchtstift', 'Leuchtstift|Hebt etwas durchsichtig hervor.'],
  radierer: ['eraser', 'Radierer', 'Radierer|Löscht ganze Striche. Formen und Zettel bleiben.'],
  notiz: ['sticky-note', 'Zettel', 'Zettel|Klebt eine Haftnotiz auf die Fläche. Nochmals antippen: andere Farbe.'],
  text: ['type', 'Text', 'Text|Schreibt Text an eine beliebige Stelle.'],
  form: ['shapes', 'Formen', 'Formen|Wähle eine Form und tippe dann auf die Fläche. Ziehen bestimmt die Grösse.'],
  linie: ['spline', 'Pfeil', 'Pfeil|Ziehe von einem Element zum anderen. Der Pfeil bleibt daran haften, auch wenn du etwas verschiebst.'],
  bild: ['image-plus', 'Bild', 'Bild|Fügt ein Foto oder Bild ein. Einfügen mit Strg + V geht auch.'],
  symbol: ['star', 'Symbol', 'Symbol|Wähle ein Bildzeichen und tippe dann auf die Fläche.'],
  chart: ['chart-column', 'Zahlen', 'Zahlen|Setzt ein Diagramm mit Balken, Kreis oder Linie. Doppelt tippen ändert die Zahlen.'],
  mlinie: ['spline', 'Verbinden', 'Verbinden|Ziehe von einem Ast zu einem anderen. So zeigst du, was zusammenhängt.'],
  mlay: ['network', 'Anordnen', 'Anordnen|Zeigt deine Mindmap anders an: klassisch, als Baum, als Zeitstrahl oder als Fischgrät. Der Inhalt bleibt gleich.'],
  mliste: ['list-tree', 'Liste', 'Liste|Schreibe deine Gedanken als Liste. Die Mindmap entsteht dabei von selbst.'],
  mzu: ['fold-vertical', 'Einklappen', 'Einklappen|Klappt alle Äste ein oder wieder auf. Das ändert nur deine Ansicht.'],
  blatt: ['wallpaper', 'Blatt', 'Blatt|Ändert den Hintergrund oder das Format.']
};
const EINFACH = { mind: ['sel', 'mliste', 'mlay'], dia: ['sel', 'form', 'linie', 'text'], white: ['sel', 'stift', 'radierer', 'notiz', 'text', 'bild'], info: ['sel', 'text', 'symbol', 'chart', 'bild'] };
let profi = ls.get('profi') === '1';
const LEISTE = { mind: ['sel', 'hand', 'mlinie', '-', 'mliste', 'mlay', 'mzu', 'blatt'], dia: ['sel', 'hand', '-', 'form', 'linie', 'text', 'notiz', 'symbol', 'bild', '-', 'stift', 'radierer', 'blatt'], white: ['sel', 'hand', '-', 'stift', 'marker', 'radierer', '-', 'notiz', 'text', 'form', 'linie', 'symbol', 'bild', 'blatt'], info: ['sel', 'hand', '-', 'text', 'form', 'symbol', 'chart', 'bild', 'linie', 'stift', 'radierer', '-', 'blatt'] };
function baueLeiste() { $('tools').innerHTML = (profi ? LEISTE : EINFACH)[typ()].map(t => t === '-' ? '<div style="height:1px;background:var(--line);margin:3px 6px;flex:none"></div>' : `<button class="tool" data-t="${t}" data-h="${WZ[t][2]}">${ic(WZ[t][0], 24)}<span>${WZ[t][1]}</span></button>`).join('') + `<span class="sp"></span><button class="tool prof" id="bProfi" data-h="${profi ? 'Einfach-Modus|Zeigt nur noch die wichtigsten Werkzeuge.' : 'Profi-Modus|Zeigt alle Werkzeuge und Einstellungen. Du kannst jederzeit zurück.'}">${ic(profi ? 'chevrons-down-up' : 'chevrons-up-down', 24)}<span>${profi ? 'Einfach' : 'Profi'}</span></button>`; document.body.classList.toggle('profi', profi); setTool('sel'); }
function setTool(t) { tool = t; document.querySelectorAll('#tools .tool').forEach(b => b.classList.toggle('on', b.dataset.t === t || (t === 'linie' && b.dataset.t === 'mlinie') || (b.dataset.t === 'mliste' && document.body.classList.contains('mit-liste')))); maleOver(); }
$('tools').onclick = e => {
  const b = e.target.closest('.tool'); if (!b || helpAn()) return; if (b.id === 'bProfi') { profi = !profi; ls.set('profi', profi ? '1' : '0'); ctxK = ''; popZu(); baueLeiste(); return S.neu(); } const t = b.dataset.t, noch = tool === t; if (edId) fertig();
  if (t === 'bild') { bildZiel = null; return $('fBild').click(); }
  if (t === 'mliste') { document.body.classList.toggle('mit-liste'); maleListe(); setTool(tool); return; }
  if (t === 'mzu') { const mit = kinder('root').filter(k => kinder(k.id).length).map(k => k.id); if (mit.some(i => !zu.has(i))) mit.forEach(i => zu.add(i)); else zu.clear(); male(); return allesZeigen(true); }
  if (t === 'mlay') return pop(b, `<div class="pl">${Object.entries(LAYOUTS).map(([k, n]) => `<button data-v="${k}" class="${metaVon(S.objs).layout === k ? 'an' : ''}">${ic({ klassisch: 'network', rechts: 'list-tree', baum: 'git-fork', zeit: 'milestone', fisch: 'fish' }[k])}${n}</button>`).join('')}</div>`, v => { tu(() => upd('meta', { layout: v })); popZu(); male(); allesZeigen(true); });
  if (t === 'blatt') return blatt(b);
  setTool(t === 'mlinie' ? (tool === 'linie' ? 'sel' : 'linie') : t); sel = []; S.neu();
  if (t === 'form' ) pop(b, `<div class="mgrid">${Object.entries(FORMEN).map(([k, n]) => `<button data-v="${k}" class="${opt.form === k ? 'an' : ''}"><svg width="46" height="34" viewBox="0 0 46 34"><path d="${formPfad(k, 3, 3, 40, 28)}" fill="#e3edff" stroke="#1f4fa6" stroke-width="2" stroke-linejoin="round"/></svg>${n}</button>`).join('')}</div>`, v => { opt.form = v; popZu(); });
  else if (t === 'symbol') symbolWahl(b, v => { opt.symbol = v; popZu(); });
  else if (t === 'notiz' && noch) pop(b, `<div class="fgrid">${NF.map((c, i) => `<button data-v="${i}" class="${opt.notiz === i ? 'an' : ''}" style="background:${c}" aria-label="Zettelfarbe ${i + 1}"></button>`).join('')}</div>`, v => { opt.notiz = +v; popZu(); });
  else if ((t === 'stift' || t === 'marker') ) stiftWahl(b);
  else if (t === 'linie') pop(b, linienWahl(opt.linie), v => { opt.linie = v; popZu(); });
};
const linienWahl = a => `<div class="pl">${[['gerade', 'Gerade', 'move-up-right'], ['winkel', 'Mit Ecken', 'corner-down-right'], ['bogen', 'Geschwungen', 'spline']].map(([k, n, i]) => `<button data-v="${k}" class="${a === k ? 'an' : ''}">${ic(i)}${n}</button>`).join('')}</div>`;
function stiftWahl(b) { const h = () => `<h4>Farbe</h4><div class="fgrid">${PAL.map(c => `<button data-v="${c}" class="${opt.col === c ? 'an' : ''}" style="background:${c}" aria-label="Farbe"></button>`).join('')}</div><h4>Dicke</h4><div class="seg">${[2, 4, 8, 14].map(w => `<button data-v="${w}" class="${opt.lw === w ? 'an' : ''}" aria-label="Dicke ${w}"><svg width="40" height="18"><path d="M5 9h30" stroke="#231c33" stroke-width="${w}" stroke-linecap="round"/></svg></button>`).join('')}</div><div class="pl" style="margin-top:10px"><button data-v="sauber" class="${opt.sauber ? 'an' : ''}">${ic('shapes')}<span>Striche werden Formen: ${opt.sauber ? 'an' : 'aus'}<br><small>Kreis, Rechteck, Dreieck, Raute, Linie</small></span></button></div>`; pop(b, h(), v => { if (v === 'sauber') { opt.sauber = !opt.sauber; ls.set('sauber', opt.sauber ? '1' : '0'); } else if (v[0] === '#') { opt.col = v; merkeFarbe(v); } else opt.lw = +v; $('pop').innerHTML = h(); }); }
const SYM = () => Object.keys(ICONS).filter(k => k.startsWith('s-')).map(k => k.slice(2));
const symbolWahl = (b, f, kein) => pop(b, `${kein ? '<div class="pl"><button data-v="">Kein Symbol</button></div>' : ''}<div class="sgrid">${SYM().map(n => `<button data-v="${n}" aria-label="${n}"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#231c33" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS['s-' + n]}</svg></button>`).join('')}</div>`, f);
function blatt(b) {
  const M = metaVon(S.objs), i = M.typ === 'info';
  pop(b, i ? `<h4>Format</h4><div class="pl">${Object.entries(SEITEN).map(([k, s]) => `<button data-v="p:${k}" class="${M.page === k ? 'an' : ''}">${s[2]}</button>`).join('')}</div><h4>Farbe des Blatts</h4><div class="fgrid">${HELL.map(c => `<button data-v="c:${c}" class="${M.col === c ? 'an' : ''}" style="background:${c}" aria-label="Blattfarbe"></button>`).join('')}</div>` : `<div class="pl">${[['leer', 'Leer'], ['punkte', 'Punkte'], ['karo', 'Häuschen'], ['linien', 'Linien']].map(([k, n]) => `<button data-v="b:${k}" class="${(M.bg || 'leer') === k ? 'an' : ''}">${n}</button>`).join('')}</div>`,
    v => { const [a, w] = v.split(':'); tu(() => upd('meta', { [{ p: 'page', c: 'col', b: 'bg' }[a]]: w })); popZu(); male(); if (a === 'p') allesZeigen(true); });
}

/* ---------- Kleine Auswahl ---------- */
let popF = null, popAn = null;
function pop(an, html, f) { const p = $('pop'); if (popAn === an && !p.classList.contains('hidden')) return popZu(); popAn = an; popF = f; p.innerHTML = html; p.classList.remove('hidden'); const r = an.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, seite = an.closest('#tools'); p.style.left = clamp(seite ? r.left > innerWidth / 2 ? r.left - w - 10 : r.right + 10 : r.left + r.width / 2 - w / 2, 10, innerWidth - w - 10) + 'px'; p.style.top = clamp(seite ? r.top - 10 : r.bottom + 8, 10, Math.max(10, innerHeight - h - 10)) + 'px'; }
function popZu() { $('pop').classList.add('hidden'); popAn = null; }
$('pop').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b && popF) popF(b.dataset.v); });
addEventListener('pointerdown', e => { if (!e.target.closest('#pop,#ctx,#tools,.proj .mehr,.dz .fb')) popZu(); }, true);

/* ---------- Leiste zur Auswahl ---------- */
let ctxK = '', ctxAuf = false, ctxSel = '';
function maleCtx() {
  const c = $('ctx'); if (!sel.length || edId || praes.an || voteAn() || akt?.los) { if (!c.classList.contains('hidden')) { c.classList.add('hidden'); ctxK = ''; } return; }
  const O = sel.map(lebt).filter(Boolean), o = O[0]; if (!o) return; const einz = O.length === 1, art = new Set(O.map(a => a.t)), nur = t => art.size === 1 && art.has(t);
  const K = [], b = (v, i, n, h, an) => K.push(`<button data-c="${v}" data-h="${h}" class="${an ? 'an' : ''}">${i}<span>${n}</span></button>`), f = c => `<i class="f ${!c || c === 'none' ? 'kein' : ''}" style="${c && c !== 'none' ? 'background:' + c : ''}"></i>`;
  if (o.t === 'n') {
    b('ast', ic('corner-down-right'), 'Neuer Ast', 'Neuer Ast|Hängt einen neuen Gedanken an. Taste: Tab'); if (o.id !== 'root') b('neben', ic('list-plus'), 'Daneben', 'Daneben|Neuer Gedanke auf der gleichen Stufe. Taste: Enter');
    b('text', ic('pencil'), 'Schreiben', 'Schreiben|Ändert den Text. Doppelt tippen geht auch.'); if (o.id !== 'root') b('acol', f(VW.B.get(o.id)?.n.col), 'Farbe', 'Farbe|Färbt diesen Ast und alles, was daran hängt.'); b('hand', ic('pen-line'), 'Von Hand', 'Von Hand|Schreibe mit dem Stift in diesen Ast. Mit dem Stift doppelt tippen geht auch.'); b('asym', ic('star'), 'Symbol', 'Symbol|Setzt ein Bildzeichen vor den Text.');
    if (profi) { b('nbild', ic('image-plus'), 'Bild', 'Bild|Setzt ein Bild in den Ast. Du kannst es auch hineinziehen oder mit Strg + V einfügen.', o.src); b('nlink', ic('link'), 'Link', 'Link|Verbindet den Ast mit einer Internetseite.', o.url); b('nnote', ic('notebook-text'), 'Notiz', 'Notiz|Längerer Text, der hinter dem Ast versteckt ist.', o.note); b('kom', ic('message-square'), 'Kommentar', 'Kommentar|Heftet eine Rückmeldung an.'); }
  } else if (o.t === 'x') { b('text', ic('pencil'), 'Schreiben', 'Schreiben|Beschriftet die Verbindung.'); b('lcol', f(o.col || '#6b6380'), 'Farbe', 'Farbe|Farbe der Verbindung.'); }
  else {
    if (einz && (o.t === 's' || o.t === 'c')) b('text', ic('pencil'), 'Schreiben', 'Schreiben|Ändert den Text.');
    if (einz && kannTinte(o)) b('hand', ic('pen-line'), 'Von Hand', 'Von Hand|Schreibe mit dem Stift hinein. Mit dem Stift doppelt tippen geht auch.');
    if (einz && o.t === 'h') b('zahl', ic('table'), 'Zahlen', 'Zahlen|Ändert Zahlen, Namen und Art des Diagramms.');
    if (nur('s')) { b('fill', f(o.fill || (o.k === 'text' ? 'none' : '#ffffff')), 'Füllung', 'Füllung|Farbe der Fläche.'); if (O.some(a => a.k !== 'text' && a.k !== 'notiz')) profi && b('stroke', f(o.stroke || '#231c33'), 'Rand', 'Rand|Farbe der Linie rundherum.'); b('tc', `<b style="font-size:21px;line-height:22px;font-weight:600;color:${o.tc && !hell(o.tc) ? o.tc : 'inherit'}">A</b>`, 'Schrift', 'Schrift|Farbe, Grösse und Ausrichtung des Textes.'); if (O.every(a => a.k !== 'text' && a.k !== 'notiz') && profi) b('form', ic('shapes'), 'Form', 'Form|Verwandelt in eine andere Form.'); }
    if (nur('g') || nur('p') || nur('c')) b('lcol', f(o.col || '#231c33'), 'Farbe', 'Farbe|Ändert die Farbe.');
    if (nur('c')) { b('lst', ic('spline'), 'Verlauf', 'Verlauf|Gerade, mit Ecken oder geschwungen.'); b('lhd', ic(o.hd === 'ohne' ? 'minus' : o.hd === 'beide' ? 'move-horizontal' : 'move-right'), 'Spitze', 'Spitze|Eine Spitze, zwei Spitzen oder keine.'); b('ldash', ic('ellipsis'), 'Gestrichelt', 'Gestrichelt|Macht die Linie gestrichelt.', o.dash); }
    if (einz && profi && typ() !== 'info') b('kom', ic('message-square'), 'Kommentar', 'Kommentar|Heftet eine Rückmeldung an.');
    if (profi) b('vorn', ic('bring-to-front'), 'Nach vorne', 'Nach vorne|Legt es über alles andere.'); if (profi) b('hinten', ic('send-to-back'), 'Nach hinten', 'Nach hinten|Legt es unter alles andere.'); b('dup', ic('copy'), 'Kopie', 'Kopie|Macht eine Kopie. Taste: Strg + D');
  }
  if (O.filter(a => a.w).length > 1) K.unshift(`<button data-c="aus" data-h="Ausrichten|Bringt die ausgewählten Elemente in eine Reihe oder verteilt sie gleichmässig.">${ic('align-start-vertical')}<span>Ausrichten</span></button>`);
  if (profi && einz && 'nscpg'.includes(o.t) && o.id !== 'root') b('stil', ic('paintbrush'), 'Übertragen', 'Aussehen übertragen|Merkt sich Farbe und Schrift. Danach tippst du an, was gleich aussehen soll.');
  if (o.id !== 'root') b('weg', ic('trash-2'), 'Löschen', 'Löschen|Löscht die Auswahl. Mit «Rückgängig» kommt sie zurück.');
  if (ctxSel !== sel.join()) { ctxSel = sel.join(); ctxAuf = false; }
  const zeig = K.length > 7 && !ctxAuf ? [...K.slice(0, 5), `<button data-c="mehr" data-h="Mehr|Zeigt alle Knöpfe für dieses Element.">${ic('ellipsis')}<span>Mehr</span></button>`, K.at(-1)] : K;
  const k = zeig.join(''); if (k !== ctxK) { c.innerHTML = k; ctxK = k; } c.classList.remove('hidden'); platzCtx();
}
const farbKnopf = (c, akt0) => `<button data-v="${c}" class="${c === 'none' ? 'kein ' : ''}${akt0 === c ? 'an' : ''}" style="${c === 'none' ? '' : 'background:' + c}" aria-label="${c === 'none' ? 'Keine Farbe' : 'Farbe'}"></button>`;
const farbWahl = (an, liste, akt0, f) => pop(an, `${letzteFarben(liste).length ? `<h4>Zuletzt benutzt</h4><div class="fgrid">${letzteFarben(liste).map(c => farbKnopf(c, akt0)).join('')}</div><h4>Alle Farben</h4>` : ''}<div class="fgrid">${liste.map(c => `<button data-v="${c}" class="${c === 'none' ? 'kein ' : ''}${akt0 === c ? 'an' : ''}" style="${c === 'none' ? '' : 'background:' + c}" aria-label="${c === 'none' ? 'Keine Farbe' : 'Farbe'}"></button>`).join('')}</div>`, v => { merkeFarbe(v); popZu(); f(v); });
const alleSel = f => tu(() => sel.forEach(id => { const o = lebt(id); if (o) upd(id, typeof f === 'function' ? f(o) : f); }));
$('ctx').addEventListener('pointerdown', e => e.stopPropagation());
$('ctx').onclick = e => {
  const b = e.target.closest('[data-c]'); if (b && !helpAn()) ctxTu(b.dataset.c, b);
};
function ctxTu(v, b) {
  const id = sel[0], o = lebt(id); if (!o) return;
  const F = {
    mehr: () => { ctxAuf = true; maleCtx(); }, stil: () => pinselStart(o), aus: () => ausrichtWahl(b),
    hand: () => hand(id), nbild: () => { if (o.src) pop(b, `<div class="pl"><button data-v="n">${ic('image-plus')} Anderes Bild</button><button data-v="w">${ic('trash-2')} Bild entfernen</button></div>`, v => { popZu(); if (v === 'w') tu(() => upd(id, { src: undefined, bw: undefined, bh: undefined })); else { bildZiel = id; $('fBild').click(); } }); else { bildZiel = id; $('fBild').click(); } }, nlink: () => linkFenster(id), nnote: () => notiz(id), kom: () => kommentare(id),
    ast: () => astDazu(id), neben: () => astDaneben(id), text: () => schreibe(id), zahl: () => zahlen(id), weg: () => loesche(), dup: () => { kopiere(); fuegeEin(); S.neu(); },
    acol: () => farbWahl(b, PAL, o.col, c => tu(() => upd(id, { col: c }))), asym: () => symbolWahl(b, s => { tu(() => upd(id, { ic: s || undefined })); popZu(); }, true),
    lcol: () => farbWahl(b, PAL, o.col, c => alleSel({ col: c })), fill: () => farbWahl(b, [...HELL, ...PAL, ...NF, 'none'], o.fill, c => alleSel({ fill: c })), stroke: () => farbWahl(b, [...PAL, '#ffffff', 'none'], o.stroke, c => alleSel({ stroke: c })),
    tc: () => { const h = () => { const q = lebt(id) || o; return `<h4>Grösse</h4><div class="seg">${[14, 18, 22, 30, 42, 60].map(s => `<button data-v="s:${s}" class="${(q.fs || 18) === s ? 'an' : ''}">${s}</button>`).join('')}</div><h4>Ausrichtung</h4><div class="seg">${[['start', 'text-align-start', 'Links'], ['middle', 'text-align-center', 'Mitte'], ['end', 'text-align-end', 'Rechts']].map(([k, i, n]) => `<button data-v="a:${k}" aria-label="${n}" class="${(q.al || (q.k === 'text' ? 'start' : 'middle')) === k ? 'an' : ''}" style="display:grid;place-items:center">${ic(i)}</button>`).join('')}</div><h4>Farbe</h4><div class="fgrid">${[...PAL, '#ffffff'].map(c => `<button data-v="c:${c}" class="${q.tc === c ? 'an' : ''}" style="background:${c}" aria-label="Schriftfarbe"></button>`).join('')}</div>`; }; pop(b, h(), v => { const [a, w] = v.split(':'); alleSel(q => { const n = { [{ s: 'fs', a: 'al', c: 'tc' }[a]]: a === 's' ? +w : w }; if (q.k === 'text' && a === 's') n.h = passText({ ...q, ...n }).z.length * n.fs * ZH; return n; }); $('pop').innerHTML = h(); }); },
    form: () => pop(b, `<div class="mgrid">${Object.entries(FORMEN).map(([k, n]) => `<button data-v="${k}" class="${o.k === k ? 'an' : ''}"><svg width="46" height="34" viewBox="0 0 46 34"><path d="${formPfad(k, 3, 3, 40, 28)}" fill="#e3edff" stroke="#1f4fa6" stroke-width="2"/></svg>${n}</button>`).join('')}</div>`, k => { alleSel({ k }); popZu(); }),
    lst: () => pop(b, linienWahl(o.st || 'gerade'), k => { alleSel({ st: k, sa: undefined, sb: undefined }); popZu(); }), lhd: () => alleSel(q => ({ hd: q.hd === 'ohne' ? undefined : q.hd === 'beide' ? 'ohne' : 'beide' })), ldash: () => alleSel(q => ({ dash: q.dash ? undefined : 1 })),
    vorn: () => tu(() => { let z = oben(); [...sel].map(lebt).sort((a, b) => a.z - b.z).forEach(q => upd(q.id, { z: z++ })); }), hinten: () => tu(() => { let z = unten(); [...sel].map(lebt).sort((a, b) => b.z - a.z).forEach(q => upd(q.id, { z: z-- })); })
  };
  F[v]?.();
}

/* ---------- Kopfzeile ---------- */
function maleKopf() {
  const t = $('titel'); if (document.activeElement !== t) t.value = titelVon(S.objs); document.title = titelVon(S.objs) + ' – AL-Mindmap';
  $('bUndo').disabled = !S.undo.length; $('bRedo').disabled = !S.redo.length; maleVote();
}
$('titel').oninput = e => { S.titelN ??= (beginne(), 1); put({ id: 'title', t: 'm', text: e.target.value }); };
$('titel').onblur = () => { if (S.titelN) { S.titelN = undefined; if (!titelVon(S.objs).trim()) put({ id: 'title', t: 'm', text: BEREICHE[typ()].neu }); beende(); } };
$('titel').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('bUndo').onclick = rueck; $('bRedo').onclick = vor; $('bPlus').onclick = () => zoom(1.25); $('bMinus').onclick = () => zoom(.8); $('bAlles').onclick = () => allesZeigen(true);

/* ---------- Listenansicht ---------- */
function maleListe() {
  if (typ() !== 'mind') return; const K = baumVon(sicht(S.objs)), L = [], G = VW.B; const geh = (id, d) => { L.push([lebt(id), d]); (K.get(id) || []).forEach(k => geh(k.id, d + 1)); }; if (lebt('root')) geh('root', 0);
  const z = $('zeilen'); let v = null; const da = new Set();
  for (const [o, d] of L) {
    da.add(o.id); let e = z.querySelector(`[data-z="${o.id}"]`);
    if (!e) { e = document.createElement('div'); e.className = 'lz'; e.dataset.z = o.id; e.innerHTML = '<i></i><input aria-label="Gedanke">'; }
    const s = v ? v.nextSibling : z.firstChild; if (s !== e) { const fo = e.contains(document.activeElement), i = e.lastChild, a = i.selectionStart; z.insertBefore(e, s); if (fo) { i.focus(); i.setSelectionRange(a, a); } } v = e;
    e.style.paddingLeft = d * 20 + 'px'; e.firstChild.style.background = G.get(o.id)?.n.col || e.firstChild.style.background || '#6b6380'; const i = e.lastChild; if (document.activeElement !== i) i.value = o.text || ''; i.placeholder = o.ink?.length ? '(von Hand)' : o.src ? '(Bild)' : d ? 'Gedanke' : 'Thema';
  }
  [...z.children].forEach(e => { if (!da.has(e.dataset.z)) e.remove(); });
}
const zFokus = (id, ende) => { male(); maleListe(); const i = $('zeilen').querySelector(`[data-z="${id}"] input`); if (i) { i.focus(); if (ende) i.setSelectionRange(i.value.length, i.value.length); } };
$('zeilen').addEventListener('focusin', e => { const id = e.target.closest('.lz')?.dataset.z; if (id) { sel = [id]; beginne(); S.neu(); } });
$('zeilen').addEventListener('focusout', () => beende());
$('zeilen').addEventListener('input', e => { upd(e.target.closest('.lz').dataset.z, { text: e.target.value.slice(0, 3000) }); });
$('zeilen').addEventListener('keydown', e => {
  const id = e.target.closest('.lz')?.dataset.z, o = id && lebt(id); if (!o || e.isComposing) return; e.stopPropagation(); const el = e.target.closest('.lz'); beende();
  if (e.key === 'Enter') { e.preventDefault(); const n = tu(() => id === 'root' ? neuerAst('root') : zu.has(id) || !kinder(id).length ? neuerAst(o.p, {}, o) : (() => { const f = kinder(id)[0], x = neuerAst(id); upd(x, { o: f.o - 1 }); return x; })()); zFokus(n); }
  else if (e.key === 'Tab') { e.preventDefault(); if (id === 'root') return; const g = kinder(o.p), i = g.findIndex(k => k.id === id); if (!e.shiftKey && i > 0) { const z = g[i - 1].id; tu(() => upd(id, { p: z, o: (kinder(z).at(-1)?.o || 0) + 1, ...(o.p === 'root' ? { col: undefined } : {}) })); } else if (e.shiftKey && o.p !== 'root' && lebt(o.p)) { const P = lebt(o.p), h = kinder(P.p), j = h.findIndex(k => k.id === P.id), n = h[j + 1]; tu(() => upd(id, { p: P.p, o: n ? (P.o + n.o) / 2 : P.o + 1, side: P.side || o.side, ...(P.p === 'root' && !o.col ? { col: PAL[kinder('root').length % 10] } : {}) })); } zFokus(id, true); }
  else if (e.key === 'Backspace' && !e.target.value && id !== 'root' && !kinder(id).length) { e.preventDefault(); const v = el.previousElementSibling?.dataset.z; tu(() => weg(id)); zFokus(v || 'root', true); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); (e.key === 'ArrowDown' ? el.nextElementSibling : el.previousElementSibling)?.querySelector('input').focus(); }
  else if (e.key === 'Escape') e.target.blur(); else beginne();
});
$('zeilen').addEventListener('paste', e => { const t = e.clipboardData.getData('text/plain'); if (!/\n/.test(t.trim())) return; e.preventDefault(); beende(); const id = e.target.closest('.lz').dataset.z; textZuAesten(t, id); zFokus(id); });
$('bListeZu').onclick = () => { document.body.classList.remove('mit-liste'); setTool(tool); };

/* ---------- Fenster ---------- */
let mZu = null;
function modal(html, klasse = '', zuF = null) { popZu(); const m = $('modal'), d = m.firstElementChild; d.className = 'dlg ' + klasse; d.innerHTML = `<button class="ib d zu" data-zu aria-label="Schliessen">${ic('x')}</button>` + html; m.classList.remove('hidden'); d.scrollTop = 0; mZu = zuF; d.querySelector('[autofocus]')?.focus(); return d; }
function modalZu() { $('modal').classList.add('hidden'); const f = mZu; mZu = null; f?.(); }
$('modal').addEventListener('click', e => { if (e.target === $('modal') || e.target.closest('[data-zu]')) modalZu(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('modal').classList.contains('hidden')) { e.stopPropagation(); modalZu(); } }, true);
function zahlen(id) {
  const o = lebt(id); if (!o) return; let d = structuredClone(o.data || []), kind = o.kind || 'balken', titel = o.text || ''; const el = modal('<div id="zahlDlg"></div>', '', () => { });
  const m = () => {
    el.querySelector('#zahlDlg').innerHTML = `<h2>Zahlen ändern</h2><div class="seg">${[['balken', 'Balken'], ['kreis', 'Kreis'], ['linie', 'Linie']].map(([k, n]) => `<button data-k="${k}" class="${kind === k ? 'an' : ''}">${n}</button>`).join('')}</div><label class="feld">Titel<input id="zT" value="${esc(titel)}" maxlength="80"></label>${d.map((e, i) => `<div class="dz" data-i="${i}"><button class="fb" style="background:${e.c}" aria-label="Farbe"></button><input data-f="l" value="${esc(e.l)}" maxlength="40" aria-label="Name"><input data-f="w" value="${String(e.w).replace('.', ',')}" inputmode="decimal" aria-label="Zahl"><button class="ib" data-x aria-label="Zeile löschen">${ic('trash-2')}</button></div>`).join('')}<div class="knr"><button class="kn" data-n ${d.length >= 12 ? 'disabled' : ''}>${ic('plus')} Zeile</button><span class="sp"></span><button class="gross" data-ok>Fertig</button></div>`;
  };
  const lies = () => { titel = el.querySelector('#zT').value; el.querySelectorAll('.dz').forEach(z => { const e = d[+z.dataset.i]; e.l = z.querySelector('[data-f=l]').value; const w = parseFloat(z.querySelector('[data-f=w]').value.replace(',', '.').replace(/['’\s]/g, '')); e.w = isFinite(w) && w > 0 ? w : 0; }); };
  const setz = () => { if (lebt(id)) tu(() => upd(id, { kind, text: titel, data: structuredClone(d) })); };
  m(); el.onclick = e => {
    if (e.target.closest('[data-zu]')) return; const k = e.target.closest('[data-k]'), x = e.target.closest('[data-x]'), f = e.target.closest('.fb'); if (!el.querySelector('#zahlDlg')) return; if (!k && !x && !f && !e.target.closest('[data-n],[data-ok]')) return; lies();
    if (e.target.closest('[data-ok]')) { setz(); return modalZu(); } if (k) kind = k.dataset.k; else if (x) { if (d.length > 1) d.splice(+x.closest('.dz').dataset.i, 1); } else if (f) { const e2 = d[+f.closest('.dz').dataset.i]; e2.c = PAL[(PAL.indexOf(e2.c) + 1) % PAL.length]; } else d.push({ l: 'Neu', w: 1, c: PAL[d.length % 10] }); setz(); m();
  };
}

/* ---------- Abstimmen ---------- */
const voteDa = () => { const v = S.objs.get('vote'); return v && !v.del ? v : null; };
const voteAn = () => !!(voteDa()?.on) && !praes.an;
const meineP = () => { const v = voteDa(); return v ? { ...(lebt(`v~${v.r}~${UID}`)?.pkt || {}) } : {}; };
const benutzt = p => Object.entries(p).reduce((a, [k, n]) => a + (lebt(k) ? n : 0), 0);
function stimme(id, d) { const v = voteDa(); if (!id || !v || !VW.B.get(id)) return; const o = lebt(id); if (id === 'root' || !o || ['p', 'c', 'x'].includes(o.t)) return; const p = meineP(); if (d > 0 && benutzt(p) >= v.n) return toast('Du hast alle Punkte verteilt. Tippe auf die rote Zahl, um einen zurückzunehmen.'); if (d < 0 && !p[id]) return toast('Hier liegt kein Punkt von dir.'); p[id] = Math.max(0, (p[id] || 0) + d); put({ id: `v~${v.r}~${UID}`, t: 'v', r: v.r, pkt: p }); }
let vk = '';
function maleVote() {
  const v = voteDa(), b = $('voteBar'), an = v?.on && !praes.an; const p = an ? benutzt(meineP()) : 0, k = an ? v.n + '|' + p : ''; if (k === vk) return; vk = k; b.classList.toggle('hidden', !an);
  if (an) b.innerHTML = `<span>${p < v.n ? 'Tippe auf die besten Ideen' : 'Alle Punkte verteilt'}</span><span class="pk">${Array.from({ length: v.n }, (_, i) => `<i class="${i < v.n - p ? 'voll' : ''}"></i>`).join('')}</span><button id="vEnde">Abstimmung beenden</button>`;
}
$('voteBar').addEventListener('pointerdown', e => e.stopPropagation());
$('voteBar').onclick = e => { if (e.target.id === 'vEnde') { S.objs.has('vote') && put({ ...voteDa(), on: 0 }); rangliste(); } };
function rangliste() {
  const T = [...punkte(S.objs)].map(([id, n]) => [lebt(id), n]).filter(x => x[0]).sort((a, b) => b[1] - a[1]); let pl = 0, vn = -1; const nam = o => (o.text || '').trim() || { i: 'Bild', g: 'Symbol', h: 'Diagramm' }[o.t] || 'Ohne Text';
  const d = modal(`<h2>Rangliste</h2>${T.length ? `<ol class="rang">${T.slice(0, 12).map(([o, n], i) => { if (n !== vn) { pl = i + 1; vn = n; } return `<li><b>${pl}.</b><span>${esc(nam(o))}</span><em>${n} ${n === 1 ? 'Punkt' : 'Punkte'}</em></li>`; }).join('')}</ol>` : '<p>Es wurden noch keine Punkte verteilt.</p>'}<div class="knr"><button class="kn" data-v="neu">Neue Abstimmung</button><button class="kn" data-v="weiter">Weiter abstimmen</button><button class="kn rot" data-v="weg">Punkte entfernen</button></div>`);
  d.onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return; modalZu(); if (v === 'neu') voteStart(); else if (v === 'weiter') put({ ...voteDa(), on: 1 }); else weg('vote'); };
}
function voteStart() { const d = modal(`<h2>Abstimmen</h2><p>${Raum.leute.size ? 'Alle im Raum verteilen' : 'Du verteilst'} Punkte an die besten Ideen. Wie viele Punkte bekommt jedes Kind?</p><div class="seg" style="font-size:22px">${[1, 2, 3, 5, 8].map(n => `<button data-n="${n}" class="${n === 3 ? 'an' : ''}">${n}</button>`).join('')}</div>`); d.onclick = e => { const n = e.target.closest('[data-n]')?.dataset.n; if (n) { modalZu(); sel = []; setTool('sel'); put({ id: 'vote', t: 'm', r: Date.now() % 1000000, n: +n, on: 1 }); } }; }
const abstimmen = () => { voteDa() ? rangliste() : voteStart(); };

/* ---------- Zeigen ---------- */
const praes = {
  an: false, i: 0, st: [], zeigt: null,
  start() { if (edId) fertig(); popZu(); sel = []; this.an = true; this.i = 0; document.body.classList.add('pres'); $('presNav').classList.remove('hidden'); document.documentElement.requestFullscreen?.().catch(() => { }); male(); this.st = [null]; if (istMind()) { const K = baumVon(S.objs), R = (K.get('root') || []); const zw = id => [id, ...(K.get(id) || []).flatMap(k => zw(k.id))]; this.st.push(...R.map(k => zw(k.id))); if (R.length) this.st.push(null); } setTimeout(() => this.zeig(), 60); },
  zeig() { const s = this.st[this.i]; this.zeigt = s ? new Set(['root', ...s, ...s.map(i => 'e~' + i)]) : null; male(); const l = s && s.map(i => VW.B.get(i)).filter(Boolean); passe(l ? huelle(l, 30) : VW.box, true, l ? 50 : 16); $('pStand').textContent = this.i + 1 + ' / ' + this.st.length; $('presNav').querySelectorAll('span,#pZur,#pVor').forEach(e => e.classList.toggle('hidden', this.st.length < 2)); },
  geh(d) { const n = clamp(this.i + d, 0, this.st.length - 1); if (n !== this.i) { this.i = n; this.zeig(); } },
  stop() { if (!this.an) return; this.an = false; this.zeigt = null; document.body.classList.remove('pres'); $('presNav').classList.add('hidden'); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); male(); setTimeout(() => allesZeigen(), 80); }
};
$('bPraes').onclick = () => praes.start(); $('pZur').onclick = () => praes.geh(-1); $('pVor').onclick = () => praes.geh(1); $('pZu').onclick = () => praes.stop();
addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && praes.an) praes.stop(); else if (praes.an) setTimeout(() => praes.zeig(), 100); });

/* ---------- Sichern und Export ---------- */
const dName = e => titelVon(S.objs).normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 60).replace(/\.+$/, '') || 'Mindmap', zeitS = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}`; };
function lade(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
function alsDatei() { const p = paket(); delete p.code; lade(new Blob([JSON.stringify(p)], { type: 'application/json' }), `${dName()}_${zeitS()}.almap`); toast('Als Datei gespeichert.'); }
let schriftCss = '';
async function alsCanvas(max = 3600) {
  const M0 = { ...SICHT }; SICHT.kontrast = SICHT.gross = false; try {
  const v = svgVon(S.objs, { schrift: schriftCss, breite: 1, export: 1 }), k = Math.min(max > 4000 ? 9 : 3, max / Math.max(v.w, v.h)), W = Math.round(v.w * k), H = Math.round(v.h * k), u = URL.createObjectURL(new Blob([svgVon(S.objs, { schrift: schriftCss, breite: W, export: 1 }).svg], { type: 'image/svg+xml' })), i = new Image();
  try { i.src = u; await i.decode(); await new Promise(r => setTimeout(r, 120)); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(i, 0, 0, W, H); return c; } finally { URL.revokeObjectURL(u); }
  } finally { Object.assign(SICHT, M0); }
}
$('bSichern').onclick = e => pop($('bSichern'), `<div class="pl"><button data-v="d">${ic('save')}<span>Als Datei speichern<br><small>zum Weiterarbeiten, z. B. in OneDrive</small></span></button><button data-v="p">${ic('image')}<span>Als Bild (PNG)</span></button><button data-v="f">${ic('file-text')}<span>Als PDF oder zum Drucken<br><small>A4, A3 oder Poster</small></span></button></div>`, async v => { popZu(); if (edId) fertig(); if (v === 'd') return alsDatei(); if (v === 'f') return druckFenster(); toast('Einen Moment …'); try { lade(await new Promise(async r => (await alsCanvas()).toBlob(r, 'image/png')), dName() + '.png'); toast('Gespeichert.'); } catch (x) { toast('Das hat nicht geklappt. Versuche es nochmals.'); } });

/* ---------- Raum ---------- */
Raum.wechsel = neu => {
  const n = Net.up(), a = Raum.an, L = [...Raum.leute.values()]; $('bRaum').innerHTML = a ? `<i class="pt ${n ? 'gut' : ''}"></i>${ic('users')}<span>${S.code}</span>` : `${ic('users')}<span>Zusammen</span>`;
  $('leute').innerHTML = a ? L.slice(0, 6).map(p => `<i style="background:${p.c};color:${tinte(p.c)}" title="${esc(p.n)}">${esc(p.n.slice(0, 2))}</i>`).join('') + (L.length > 6 ? `<i style="background:#6b6380">+${L.length - 6}</i>` : '') : '';
  maleNetz(); if (neu && S.id) toast(neu + ' ist im Raum.'); if (a) meld(); maleZeiger(); const f = $('raumInfo'); if (f) f.innerHTML = raumInfo();
};
const raumInfo = () => `<p>${Net.up() ? 'Verbunden.' : 'Verbindung wird gesucht. Du kannst weiterarbeiten, alles wird nachgeholt.'}</p><ul class="ll"><li><i style="background:${Raum.farbe}"></i>${esc(Raum.name || 'Ich')} (du)</li>${[...Raum.leute.values()].map(p => `<li><i style="background:${p.c}"></i>${esc(p.n)}</li>`).join('')}</ul>`;
const raumLink = () => /^https?:/.test(location.protocol) ? location.href.split('#')[0] + '#raum=' + S.code : null;
function raumFenster() {
  if (!Raum.an) {
    const d = modal(`<h2>Zusammen arbeiten</h2><p>Du öffnest einen Raum für dieses Projekt und bekommst einen Code. Wer ihn eingibt, arbeitet gleichzeitig mit und hat das Projekt danach auch auf dem eigenen Gerät.</p><label class="feld">Dein Vorname<input id="rName" maxlength="16" value="${esc(Raum.name)}" autofocus></label><div class="knr"><button class="gross" data-o>Raum öffnen</button></div>`);
    const los = () => { if (!nimmName(d.querySelector('#rName').value)) return toast('Schreibe zuerst deinen Vornamen.'); modalZu(); raumAuf(S.code || Raum.neuerCode()); }; d.onclick = e => { if (e.target.closest('[data-o]')) los(); }; d.querySelector('#rName').onkeydown = e => { if (e.key === 'Enter') los(); }; return;
  }
  const l = raumLink(), d = modal(`<h2>Euer Raum</h2><p>Die anderen wählen auf der Startseite «Raum betreten» und geben diesen Code ein:</p><div class="codeGross">${S.code}</div><div id="raumInfo">${raumInfo()}</div><div class="knr"><button class="kn" data-r="gross">${ic('presentation')} Code gross zeigen</button>${l ? `<button class="kn" data-r="link">${ic('link')} Link kopieren</button>` : ''}<span class="sp"></span><button class="kn rot" data-r="raus">${ic('log-out')} Raum verlassen</button></div>`);
  d.onclick = e => { const r = e.target.closest('[data-r]')?.dataset.r; if (r === 'gross') { modal(`<div class="codeGross">${S.code}</div>`, 'riesig'); } else if (r === 'link') navigator.clipboard.writeText(l).then(() => toast('Link kopiert.'), () => toast(l)); else if (r === 'raus') { modalZu(); Raum.stop(); sichere(true); toast('Du arbeitest jetzt allein weiter. Das Projekt bleibt bei dir gespeichert.'); } };
}
const nimmName = n => { n = String(n).trim().slice(0, 16); if (!n) return false; Raum.name = n; ls.set('name', n); return true; };
function raumAuf(code, still) { if (!crypto.subtle) return toast('Zusammenarbeiten geht nur, wenn die App als Datei oder über https geöffnet ist.'); Raum.start(code); meld(); sichere(true); if (!still) raumFenster(); }
$('bRaum').onclick = () => { if (edId) fertig(); raumFenster(); };
let suche = null;
async function betrete(code) {
  code = String(code).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[1L]/g, 'I'); const m = (t, rot) => { const e = $('reinMsg'); e.textContent = t; e.classList.toggle('rot', !!rot); };
  if (!nimmName($('iName').value)) return m('Schreibe zuerst deinen Vornamen.', true); if (code.length !== 6) return m('Der Code hat 6 Zeichen.', true); if (!crypto.subtle) return m('Öffne die App als Datei oder über https.', true);
  const eig = (await DB.alle().catch(() => [])).filter(p => p.code === code).sort((a, b) => b.updated - a.updated)[0]; if (eig) { oeffne(eig); raumAuf(code, true); return m(''); }
  neuLeer(); S.id = null; $('bRein').disabled = true; m('Suche den Raum …'); clearTimeout(suche);
  suche = setTimeout(() => { Raum.stop(); S.code = null; $('bRein').disabled = false; m(Net.up() ? 'Niemand antwortet in diesem Raum. Stimmt der Code, und ist jemand im Raum?' : 'Keine Verbindung zum Internet oder das Netz sperrt den Dienst.', true); }, 20000);
  await Raum.start(code);
  Raum.offen = async () => {
    const M = lebt('meta'); if (!M || !istId(M.did) || !lebt('title')) return; Raum.offen = null; clearTimeout(suche); $('bRein').disabled = false; m(''); S.id = M.did;
    const alt = await DB.hole(M.did).catch(() => null); if (alt) mische(alt.objs); S.log.clear(); insWerk(); meld(); sichere(true); let n = 0; const t = setInterval(() => { if (!sel.length && !edId) allesZeigen(); if (++n > 3) clearInterval(t); }, 500);
  };
}

/* ---------- Startseite ---------- */
let art = 'allein';
function setArt(a) { art = a; document.querySelectorAll('.art').forEach(b => { b.classList.toggle('an', b.dataset.art === a); b.setAttribute('aria-pressed', b.dataset.art === a); }); $('fName').classList.toggle('hidden', a === 'allein'); $('lCode').classList.toggle('hidden', a !== 'rein'); $('bRein').classList.toggle('hidden', a !== 'rein'); $('wasSec').classList.toggle('hidden', a === 'rein'); $('reinMsg').textContent = a === 'neu' ? 'Wähle unten, was ihr zusammen machen wollt. Danach bekommst du den Code.' : ''; $('reinMsg').classList.remove('rot'); const i = document.querySelector('.karte[data-b=info]'); if (i) { i.disabled = a === 'neu'; i.querySelector('span').textContent = a === 'neu' ? 'Eine Infografik gestaltest du allein' : BEREICHE.info.info; } if (a !== 'allein' && !$('iName').value) $('iName').focus(); }
document.querySelector('.arten').onclick = e => { const b = e.target.closest('.art'); if (b && !helpAn()) setArt(b.dataset.art); };
$('fName').onsubmit = e => { e.preventDefault(); if (art === 'rein') betrete($('iCode').value); };
const vorschau = l => svgVon(l instanceof Map ? l : ausVorlage(l, '')).svg.replace(/ width="[\d.]+" height="[\d.]+">/, ' preserveAspectRatio="xMidYMid meet">').replace('<rect ', '<rect data-hg ');
$('karten').onclick = async e => {
  const b = e.target.closest('.karte'); if (!b || helpAn()) return; const t = b.dataset.b, B = BEREICHE[t]; if (art === 'neu' && !nimmName($('iName').value)) { $('iName').focus(); return toast('Schreibe zuerst deinen Vornamen.'); }
  const eigV = (await DB.tu('vorlagen', 'readonly', s => s.getAll()).catch(() => [])).filter(v => v.typ === t);
  const d = modal(`<h2>${B.name}</h2><p>Wähle eine Vorlage. Du kannst danach alles ändern.</p>${eigV.length ? `<h3>Eigene Vorlagen</h3><div class="vgrid">${eigV.map((v, i) => `<div class="vl ev"><button class="evb" data-e="${i}"><div class="vb">${vorschau(new Map(v.objs.map(pruefe).filter(Boolean).map(o => [o.id, o])))}</div><b>${esc(v.name)}</b></button><button class="ib d" data-ew="${i}" aria-label="Vorlage löschen">${ic('trash-2')}</button></div>`).join('')}</div>` : ''}<div class="vfilter"><input id="vSuche" type="search" placeholder="Vorlage suchen" aria-label="Vorlage suchen"><button class="an" data-z="">Alle</button>${Object.keys(ZWECK).filter(z => VORLAGEN[t].some(v => zweckVon(v.name) === z)).map(z => `<button data-z="${z}">${z}</button>`).join('')}</div>${Object.keys(ZWECK).map(z => { const L = VORLAGEN[t].map((v, i) => [v, i]).filter(([v]) => zweckVon(v.name) === z); return L.length ? `<section class="vsec" data-sec="${z}"><h3>${z}</h3><div class="vgrid">${L.map(([v, i]) => `<button class="vl" data-i="${i}"><div class="vb">${v.name === 'Leer' ? '' : vorschau(v.f())}</div><b>${v.name}</b><span>${v.info}</span></button>`).join('')}</div></section>` : ''; }).join('')}<p class="vnix hidden">Keine passende Vorlage gefunden.</p>`, 'breit'); vorlagenFilter(d);
  d.onclick = async x => { const w = x.target.closest('[data-ew]'); if (w) { await DB.tu('vorlagen', 'readwrite', s => s.delete(eigV[+w.dataset.ew].id)); w.closest('.vl').remove(); return; } const i = x.target.closest('[data-i]')?.dataset.i, ei = x.target.closest('[data-e]')?.dataset.e; if (i === undefined && ei === undefined) return; modalZu(); const v = ei !== undefined ? { name: eigV[+ei].name, f: () => eigV[+ei].objs.map(pruefe).filter(o => o && o.id !== 'title') } : VORLAGEN[t][i], D = ausVorlage(v.f(), v.name === 'Leer' || t === 'mind' && i < 4 ? B.neu : v.name); neuLeer(); S.id = 'd' + rnd(12); D.get('meta').did = S.id; S.objs = D; S.lam = 1; insWerk(); if (art === 'neu') raumAuf(Raum.neuerCode()); else sichere(true); if (t === 'mind') { sel = ['root']; S.neu(); } };
};
function neuLeer() { if (Raum.an) Raum.stop(); S.objs = new Map(); S.lam = 0; S.undo = []; S.redo = []; S.cap = null; S.code = null; S.kl = 0; S.raus.clear(); S.log.clear(); S.ansicht = null; werAn = false; tutorial.stop(); handZu(); sel = []; zu = new Set(); edId = null; ed.classList.add('hidden'); teile.forEach(e => e.g.remove()); teile.clear(); $('zeilen').innerHTML = ''; }
function insWerk() { document.body.className = 't-' + typ() + (SICHT.kontrast ? ' kontrast' : '') + (SICHT.gross ? ' grs' : '') + TAB.klassen(); maleWer(); maleStill(); verlauf.basis(); $('leute').innerHTML = ''; baueLeiste(); $('bRaum').classList.toggle('hidden', typ() === 'info'); Raum.wechsel(); male(); allesZeigen(); $('tipp').textContent = { mind: 'Tab: neuer Ast. Enter: daneben. Ziehen: umhängen.', dia: 'Tippe auf einen grünen Pfeil, um weiterzubauen.', white: 'Doppelt tippen zum Schreiben. Zwei Finger verschieben die Ansicht.', info: 'Doppelt tippen zum Ändern.' }[typ()]; }
function oeffne(p) { neuLeer(); S.id = p.id; mische(p.objs || []); S.log.clear(); S.code = p.code || null; S.kl = p.kl || 0; if (!lebt('meta')) return toast('Dieses Projekt ist beschädigt.'); S.raus.clear(); insWerk(); zeigeStand('Gespeichert'); }
async function heim() { await klasse.zu(); if (handId) handZu(); Raum.lehr = 0; if (edId) fertig(); if ($('titel') === document.activeElement) $('titel').blur(); verlauf.zu(); await verlauf.schreib(); await sichere(true); const zurK = S.id && S.kl; S.kl = 0; if (Raum.an) Raum.stop(); S.id = null; tutorial.stop(); if (zurK) return klasse.auf(); document.body.className = 'home' + (SICHT.kontrast ? ' kontrast' : '') + TAB.klassen(); document.title = 'AL-Mindmap'; setArt('allein'); projekte(); }
$('bHeim').onclick = () => { if (!document.body.classList.contains('home') && !helpAn()) heim(); };
const datum = t => new Date(t).toLocaleDateString('de-CH', { day: 'numeric', month: 'long' }) + ', ' + new Date(t).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
let PR = [];
async function projekte() {
  const z = $('projekte'); try { PR = (await DB.alle()).filter(p => !p.kl).sort((a, b) => b.updated - a.updated); } catch (e) { z.innerHTML = '<p>Dieser Browser kann hier nichts speichern. Sichere deine Arbeit als Datei.</p>'; return; }
  maleWeiter(PR[0]); z.innerHTML = PR.length ? PR.map((p, i) => { let v = ''; try { v = vorschau(new Map(p.objs.map(pruefe).filter(Boolean).map(o => [o.id, o]))); } catch (e) { } return `<div class="proj"><button class="auf" data-i="${i}"><span class="vb">${v}</span><span class="tx"><b>${esc(p.title)}</b><span>${BEREICHE[p.typ]?.name || ''}, ${datum(p.updated)}</span></span></button><button class="ib mehr" data-m="${i}" aria-label="Mehr">${ic('ellipsis-vertical')}</button></div>`; }).join('') : '<p>Hier erscheinen deine Projekte. Sie werden laufend in diesem Browser gespeichert.</p>';
}
$('projekte').onclick = e => {
  if (helpAn()) return; const a = e.target.closest('[data-i]'), m = e.target.closest('[data-m]'); if (a) { const p = PR[+a.dataset.i]; return p && oeffne(p); }
  if (m) { const p = PR[+m.dataset.m]; pop(m, `<div class="pl">${p.code && p.typ !== 'info' ? `<button data-v="raum">${ic('users')} Wieder in den Raum ${esc(p.code)}</button>` : ''}<button data-v="kopie">${ic('copy')} Kopie machen</button><button data-v="weg">${ic('trash-2')} Löschen</button></div>`, async v => { popZu(); if (v === 'raum') { if (!Raum.name) { oeffne(p); return raumFenster(); } oeffne(p); raumAuf(p.code); } else if (v === 'kopie') { const id = 'd' + rnd(12); await DB.lege({ ...p, id, code: null, title: p.title + ' (Kopie)', updated: Date.now(), objs: p.objs.map(o => o.id === 'meta' ? { ...o, did: id } : o.id === 'title' ? { ...o, text: (o.text || '') + ' (Kopie)' } : o) }); projekte(); } else { const d = modal(`<h2>Projekt löschen?</h2><p>«${esc(p.title)}» wird von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.</p><div class="knr"><button class="gross" style="background:var(--red)" data-ja>Löschen</button><button class="kn" data-zu>Abbrechen</button></div>`); d.onclick = async x => { if (x.target.closest('[data-ja]')) { await DB.loesche(p.id); modalZu(); projekte(); } }; } }); }
};
$('bDatei').onclick = () => { if (!helpAn()) $('fDatei').click(); };
async function dateiAuf(f) { try { const p = JSON.parse(await f.text()); if (p.format !== 'al-mindmap' || !Array.isArray(p.objs)) throw 0; let id = istId(p.id) ? p.id : 'd' + rnd(12); if (p.vorlage || await DB.hole(id).catch(() => null)) { id = 'd' + rnd(12); p.objs = p.objs.map(o => o?.id === 'meta' ? { ...o, did: id } : o); } oeffne({ id, objs: p.objs, code: null }); if (lebt('meta')) sichere(true); else heim(); } catch (e) { toast('Das ist keine AL-Mindmap-Datei.'); } }
$('fDatei').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) dateiAuf(f); };
$('fBild').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) bildRein(f, null, bildZiel && lebt(bildZiel) ? bildZiel : undefined); bildZiel = null; };
$('heim').addEventListener('dragover', e => e.preventDefault()); $('heim').addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files[0]) dateiAuf(e.dataTransfer.files[0]); });

/* ---------- Basisschrift ---------- */
const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
async function schriftAn(buf) { const f = new FontFace('Basis', buf.slice(0)); await f.load(); [...document.fonts].filter(x => x.family.replace(/["']/g, '') === 'Basis').forEach(x => document.fonts.delete(x)); document.getElementById('fBasis')?.remove(); document.fonts.add(f); mCache.clear(); schriftCss = SCHRIFT_UI + `@font-face{font-family:Basis;src:url(data:font/ttf;base64,${b64(buf)})}`; }
$('bEinst').onclick = async () => {
  if (helpAn()) return; const da = await DB.extra('schrift').catch(() => null); const d = modal(`<h2>Einstellungen</h2><p><b>Deutschschweizer Basisschrift:</b> ${da ? 'Sie ist auf diesem Gerät geladen.' : 'Aus rechtlichen Gründen ist sie nicht in der App enthalten. Lade hier die Datei DCH-Basisschrift.ttf einmal hinein. Bis dahin erscheint eine ähnliche Schulschrift.'}</p><div class="knr"><button class="gross" data-s>${da ? 'Andere Datei laden' : 'Schriftdatei laden'}</button></div><h3 style="margin:22px 0 8px">Ansicht auf diesem Gerät</h3><div class="pl"><button data-si="kontrast" class="${SICHT.kontrast ? 'an' : ''}">${ic('contrast')} Hoher Kontrast: ${SICHT.kontrast ? 'an' : 'aus'}</button><button data-si="gross" class="${SICHT.gross ? 'an' : ''}">${ic('a-large-small')} Grosse Schrift: ${SICHT.gross ? 'an' : 'aus'}</button></div>${einstMehr()}<p style="margin:22px 0 0">AL-Mindmap Alpha ${VERSION}, Schulhaus Altstetterstrasse, Zürich. Im gemeinsamen Raum gehen Vorname und Inhalt verschlüsselt über öffentliche Vermittlungsdienste. Gespeichert wird nur auf den Geräten im Raum.</p>`);
  d.onclick = e => { if (e.target.closest('[data-s]')) $('fSchrift').click(); einstKlick(e); const w = e.target.closest('[data-si]')?.dataset.si; if (w) { sichtSetz(w); const b = e.target.closest('[data-si]'); b.classList.toggle('an', SICHT[w]); b.lastChild.textContent = ` ${w === 'gross' ? 'Grosse Schrift' : 'Hoher Kontrast'}: ${SICHT[w] ? 'an' : 'aus'}`; } };
};
$('fSchrift').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const b = await f.arrayBuffer(); await schriftAn(b); await DB.extra('schrift', b); modalZu(); toast('Die Schrift ist geladen.'); karten(); projekte(); } catch (x) { toast('Diese Datei ist keine Schrift.'); } };

/* ---------- Hilfe-Modus ---------- */
$('helpBtn').onclick = () => { const an = document.body.classList.toggle('helpmode'); $('helpBtn').classList.toggle('on', an); $('helpTxt').textContent = an ? 'Hilfe beenden' : 'Hilfe'; $('helpBar').classList.toggle('hidden', !an); if (!an) hilfeWeg(); popZu(); };
const hilfeWeg = () => { $('helpTip').classList.add('hidden'); $('helpBox').classList.add('hidden'); };
function hilfe(e) { if (!helpAn()) return; const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-h]'); if (!t) return hilfeWeg(); const [a, b] = t.dataset.h.split('|'), r = t.getBoundingClientRect(), T = $('helpTip'), B = $('helpBox'); T.innerHTML = `<b>${esc(a)}</b>${esc(b || '')}`; T.classList.remove('hidden'); B.classList.remove('hidden'); Object.assign(B.style, { left: r.left - 5 + 'px', top: r.top - 5 + 'px', width: r.width + 10 + 'px', height: r.height + 10 + 'px' }); T.style.left = clamp(r.width < 100 && r.left < 90 ? r.right + 14 : r.left, 10, innerWidth - T.offsetWidth - 10) + 'px'; T.style.top = (r.width < 100 && r.left < 90 ? clamp(r.top, 10, innerHeight - T.offsetHeight - 10) : r.bottom + 14 + T.offsetHeight > innerHeight ? Math.max(10, r.top - T.offsetHeight - 14) : r.bottom + 14) + 'px'; }
addEventListener('pointermove', hilfe); addEventListener('pointerdown', hilfe, true);
addEventListener('click', e => { if (helpAn() && !e.target.closest('#helpBtn')) { e.preventDefault(); e.stopPropagation(); } }, true);

/* ---------- Start ---------- */
function karten() { $('karten').innerHTML = Object.entries(BEREICHE).map(([k, b]) => `<button class="karte" data-b="${k}" style="--c:${b.col}" data-h="${b.name}|${b.info}. Danach wählst du eine Vorlage."><div class="bild">${vorschau(VORLAGEN[k][{ mind: 4, dia: 1, white: 1, info: 2 }[k]].f())}</div><b>${b.name}</b><span>${b.info}</span></button>`).join(''); }
addEventListener('pagehide', () => { if (S.id) { sichere(true); verlauf.schreib(); } for (const R of IN) R.send({ y: 'bye' }); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S.id) { sichere(true); verlauf.schreib(); } });
let bildZiel = null;
(async () => {
  $('iName').value = Raum.name; schriftCss = SCHRIFT_UI + SCHRIFT_BASIS;
  try { const b = await DB.extra('schrift'); if (b) await schriftAn(b); } catch (e) { }
  try { await Promise.all([document.fonts.load('20px Basis', 'Aä'), document.fonts.load('600 20px Fredoka', 'Aä')]); } catch (e) { } mCache.clear();
  karten(); setArt('allein'); await projekte(); navigator.storage?.persist?.().catch(() => { });
  const h = location.hash.match(/raum=([A-Za-z0-9]{6})/); if (h) { setArt('rein'); $('iCode').value = h[1].toUpperCase(); history.replaceState(null, '', location.pathname + location.search); if (Raum.name) betrete(h[1]); }
  document.body.dataset.bereit = 1;
})();
