/* AL-Mindmap – Bedienung: Leiste beim Element, Farben, Ausrichten, Übersichtskarte, Tablet, langes Drücken, Formen erkennen, Verbindung in Worten */

/* ---------- Leiste neben der Auswahl ---------- */
function platzCtx() {
  const c = $('ctx'), H = huelle(sel.map(i => VW.B.get(i)).filter(Boolean)); if (!H) return; const r = stage.getBoundingClientRect(), w = c.offsetWidth, h = c.offsetHeight, o = lebt(sel[0]), einz = sel.length === 1, g = TAB.f();
  const x = cam.x + H.x * cam.z, y = cam.y + H.y * cam.z, W = H.w * cam.z, U = H.h * cam.z, pfeile = einz && o?.t === 's' && o.k !== 'text' && typ() !== 'info';
  const ueber = y - h - (pfeile ? 58 * g : 24), unter = y + U + (pfeile ? 58 * g : o?.t === 'n' ? 58 * g : 24), platzU = r.height - 84;
  const zeichen = pfeile || (einz && o?.t === 'n'), mx = zeichen ? 58 * g : 14, mo = pfeile ? 54 * g : 10, mu = zeichen ? 54 * g : 10;
  const N = []; for (const [id, b] of VW.B) if (id !== 'rand' && !b.linie && b.w && !(b.w * b.h > 90000 && !sel.includes(id))) N.push([cam.x + b.x * cam.z, cam.y + b.y * cam.z, b.w * cam.z, b.h * cam.z]);
  /* freister Platz in der Nähe: wenig verdecken, nicht weit weg */
  let best = null; const X = [x + W / 2 - w / 2, x, x + W - w, x + W / 2, x + W / 2 - w, x + W + mx + 10, x - w - mx - 10].map(v => clamp(v, 8, Math.max(8, r.width - w - 8)));
  for (const Y of [ueber, unter, ueber - 40, ueber - 80, unter + 40, unter + 80, 8, platzU - h]) for (const L of X) {
    if (Y < 8 || Y + h > platzU + 1) continue; if (L < x + W + mx && L + w > x - mx && Y < y + U + mu && Y + h > y - mo && U + h * 2 < r.height) continue;
    let d = 0; for (const [a, b, c1, e] of N) d += Math.max(0, Math.min(L + w, a + c1) - Math.max(L, a)) * Math.max(0, Math.min(Y + h, b + e) - Math.max(Y, b));
    const ab = Math.max(0, y - Y - h, Y - y - U) + Math.abs(L + w / 2 - x - W / 2) * .5, k = d / (w * h) * 900 + ab; if (!best || k < best.k) best = { k, L, Y };
  }
  best ||= { L: X[0], Y: 8 }; c.style.left = best.L + 'px'; c.style.top = best.Y + 'px'; c.style.transform = 'none';
}

/* ---------- Zuletzt benutzte Farben, Aussehen übertragen ---------- */
let farbL = (ls.get('farben') || '').split(',').filter(istFarbe);
const merkeFarbe = c => { if (!istFarbe(c) || c === 'none') return; farbL = [c, ...farbL.filter(f => f !== c)].slice(0, 6); ls.set('farben', farbL.join()); };
const letzteFarben = liste => farbL.filter(c => liste.includes(c));
let pinsel = null, mehrere = false;
const STIL = { n: ['col'], s: ['fill', 'stroke', 'tc', 'fs', 'al', 'lw', 'op'], c: ['col', 'lw', 'st', 'hd', 'dash'], p: ['col', 'lw', 'op'], g: ['col'] };
function pinselStart(o) { pinsel = { t: o.t, f: Object.fromEntries(STIL[o.t].map(k => [k, o.t === 'n' && k === 'col' ? o.col || VW.B.get(o.id)?.n.col : o[k]])) }; sel = []; S.neu(); toast('Tippe an, was gleich aussehen soll. Ein Tipp auf die leere Fläche beendet.'); }
function pinselAuf(id, e) { const o = id && lebt(id); pan(e); akt.tap = () => { if (!o) { pinsel = null; return toast('Fertig übertragen.'); } if (o.t !== pinsel.t || id === 'root') return toast('Das geht nur bei gleichen Elementen, zum Beispiel von Form zu Form.'); tu(() => { const f = { ...pinsel.f }; if (o.k === 'text' && f.fs) f.h = passText({ ...o, ...f }).z.length * f.fs * ZH; upd(id, f); }); }; }

/* ---------- Ausrichten und verteilen ---------- */
function ausrichtWahl(an) {
  const n = sel.filter(i => lebt(i)?.w).length, k = (v, i, t) => `<button data-v="${v}" ${v[0] === 'v' && n < 3 ? 'disabled' : ''}>${ic(i)}${t}</button>`;
  pop(an, `<div class="pl zwei">${k('l', 'align-start-vertical', 'Links')}${k('o', 'align-start-horizontal', 'Oben')}${k('m', 'align-center-vertical', 'Mitte')}${k('z', 'align-center-horizontal', 'Mitte')}${k('r', 'align-end-vertical', 'Rechts')}${k('u', 'align-end-horizontal', 'Unten')}${k('vh', 'align-horizontal-space-around', 'Nebeneinander')}${k('vv', 'align-vertical-space-around', 'Untereinander')}</div>${n < 3 ? '<small>Verteilen geht ab drei Elementen.</small>' : ''}`, v => { ausrichten(v); popZu(); });
}
function ausrichten(v) {
  const L = sel.map(lebt).filter(o => o?.w), H = huelle(L); if (L.length < 2) return;
  tu(() => {
    if (v[0] === 'v') { const [p, g] = v === 'vh' ? ['x', 'w'] : ['y', 'h'], q = [...L].sort((a, b) => a[p] + a[g] / 2 - b[p] - b[g] / 2), sp = Math.max(12, (H[g] - q.reduce((a, o) => a + o[g], 0)) / (q.length - 1)); let c = H[p]; q.forEach(o => { upd(o.id, { [p]: r1(c) }); c += o[g] + sp; }); return; }
    L.forEach(o => upd(o.id, { l: { x: H.x }, m: { x: H.x + (H.w - o.w) / 2 }, r: { x: H.x + H.w - o.w }, o: { y: H.y }, z: { y: H.y + (H.h - o.h) / 2 }, u: { y: H.y + H.h - o.h } }[v]));
  });
}

/* ---------- Übersichtskarte: erscheint nur, wenn nicht alles sichtbar ist ---------- */
const karte = { k: 1, x: 0, y: 0 };
function maleKarte() {
  const e = $('karte'), r = stage.getBoundingClientRect(), b = VW.box, v = { x: -cam.x / cam.z, y: -cam.y / cam.z, w: r.width / cam.z, h: r.height / cam.z }, t = Math.max(b.w, b.h) * .04;
  const alles = b.x + 40 >= v.x - t && b.y + 40 >= v.y - t && b.x + b.w - 40 <= v.x + v.w + t && b.y + b.h - 40 <= v.y + v.h + t; const zu0 = alles || praes.an || !!edId || !S.id || r.width < 640; e.classList.toggle('hidden', zu0); if (zu0) return;
  const H = huelle([b, v]), K = Math.min(190 / H.w, 130 / H.h); Object.assign(karte, { k: K, x: H.x, y: H.y }); e.setAttribute('width', H.w * K); e.setAttribute('height', H.h * K);
  const f = (q, m) => `<rect x="${r1((q.x - H.x) * K)}" y="${r1((q.y - H.y) * K)}" width="${r1(Math.max(2, q.w * K))}" height="${r1(Math.max(2, q.h * K))}" ${m}/>`; let s = '';
  for (const [id, q] of VW.B) { if (id === 'rand' || q.linie || !q.w) continue; const o = (S.ansicht || S.objs).get(id); s += f(q, `rx="1.5" fill="${q.n ? q.n.col : o?.fill && o.fill !== 'none' && o.fill !== '#ffffff' ? o.fill : o?.col || '#b9b1c9'}"`); }
  e.innerHTML = s + f(v, 'fill="#2f6fdf" fill-opacity=".12" stroke="#2f6fdf" stroke-width="2"');
}
{ const e = $('karte'), geh = q => { const r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(), x = karte.x + (q.clientX - r.left) / karte.k, y = karte.y + (q.clientY - r.top) / karte.k; cam.x = s.width / 2 - x * cam.z; cam.y = s.height / 2 - y * cam.z; setzCam(); }; let an = false;
  e.addEventListener('pointerdown', q => { q.stopPropagation(); q.preventDefault(); an = true; try { e.setPointerCapture(q.pointerId); } catch (x) { } geh(q); }); e.addEventListener('pointermove', q => { if (an) { q.stopPropagation(); geh(q); } }); for (const t of ['pointerup', 'pointercancel']) e.addEventListener(t, q => { an = false; q.stopPropagation(); }); }

/* ---------- Tablet-Modus und Seite der Leiste ---------- */
const TAB = {
  wahl: ls.get('tablet') || 'auto', an: false, rechts: ls.get('leiste') === 'rechts',
  f() { return this.an && stage.clientWidth > 700 ? 1.35 : 1; },
  klassen() { return (this.an ? ' tablet' : '') + (this.rechts ? ' rechts' : ''); },
  setz(an) { if (this.wahl !== 'auto') an = this.wahl === 'an'; this.an = an; document.body.classList.toggle('tablet', an); document.body.classList.toggle('rechts', this.rechts); if (S.id) maleOver(); }
};
/* erst nach dem Loslassen umschalten, damit sich beim Tippen nichts unter dem Finger verschiebt */
addEventListener('pointerup', e => { if (TAB.wahl === 'auto' && e.isPrimary !== false) { const t = e.pointerType !== 'mouse'; if (t !== TAB.an) setTimeout(() => { if (!akt) TAB.setz(t); }, 260); } });
TAB.setz(false);
const einstMehr = () => `<h3 style="margin:18px 0 8px">Grosse Knöpfe für Finger und Stift</h3><div class="seg" data-seg="tablet">${[['auto', 'Automatisch'], ['an', 'Immer'], ['aus', 'Nie']].map(([k, n]) => `<button data-w="${k}" class="${TAB.wahl === k ? 'an' : ''}">${n}</button>`).join('')}</div><h3 style="margin:18px 0 8px">Werkzeugleiste</h3><div class="seg" data-seg="leiste">${[['links', 'Links'], ['rechts', 'Rechts']].map(([k, n]) => `<button data-w="${k}" class="${(TAB.rechts ? 'rechts' : 'links') === k ? 'an' : ''}">${n}</button>`).join('')}</div>`;
function einstKlick(e) { const b = e.target.closest('[data-seg] [data-w]'); if (!b) return; const s = b.parentElement, w = b.dataset.w; [...s.children].forEach(x => x.classList.toggle('an', x === b)); ls.set(s.dataset.seg, w); if (s.dataset.seg === 'tablet') TAB.wahl = w; else TAB.rechts = w === 'rechts'; TAB.setz(TAB.an); }

/* ---------- Langes Drücken (oder rechte Maustaste) öffnet ein Menü ---------- */
const punktAnker = (x, y) => ({ getBoundingClientRect: () => ({ left: x, right: x, top: y, bottom: y, width: 0, height: 0 }), closest: () => null });
const lang = {
  t: 0, zuletzt: 0,
  start(e, id) { const x = e.clientX, y = e.clientY; clearTimeout(this.t); this.t = setTimeout(() => { if (!akt || akt.los || finger.size !== 1) return; akt.ab?.(); if (S.cap && !edId && !handId) beende(); akt = null; this.zuletzt = Date.now(); this.menue(x, y, id); navigator.vibrate?.(12); }, 520); },
  menue(x, y, id) {
    tipp = { id: null, at: 0 }; if (id && !sel.includes(id)) sel = [id]; if (!id) sel = []; S.neu(); male(); const o = id && lebt(id), M = istMind(), z = (v, i, t) => `<button data-v="${v}">${ic(i)}${t}</button>`, an = punktAnker(x, y);
    const L = o ? [['n', 's', 'c', 'x'].includes(o.t) && sel.length === 1 && z('text', 'pencil', 'Schreiben'), sel.length === 1 && kannTinte(o) && z('hand', 'pen-line', 'Von Hand schreiben'), o.id !== 'root' && !'ih'.includes(o.t) && z('farbe', 'palette', 'Farbe'), !'cx'.includes(o.t) && z('kopie', 'copy', 'Kopieren'), !'cx'.includes(o.t) && klemm && klemm.mind === M && M && z('rein', 'clipboard-paste', 'Hier einfügen'), !M && z('mehrere', 'mouse-pointer-click', 'Mehrere auswählen'), sel.filter(i => lebt(i)?.w).length > 1 && z('aus', 'align-start-vertical', 'Ausrichten'), o.id !== 'root' && z('weg', 'trash-2', 'Löschen')]
      : [klemm && klemm.mind === M && z('rein', 'clipboard-paste', 'Einfügen'), !M && z('zettel', 'sticky-note', 'Zettel hier'), !M && z('txt', 'type', 'Text hier'), !M && z('alle', 'mouse-pointer-click', 'Alles auswählen'), z('zeig', 'maximize', 'Alles zeigen')];
    popAn = null; pop(an, `<div class="pl">${L.filter(Boolean).join('')}</div>`, v => {
      popZu(); const w = { ...an }; if (v === 'farbe') return ctxTu(o.t === 'n' ? 'acol' : o.t === 's' ? 'fill' : 'lcol', w); if (['text', 'hand', 'weg'].includes(v)) return ctxTu(v, w); if (v === 'aus') return ausrichtWahl(w);
      if (v === 'kopie') { kopiere(); toast('Kopiert. Drücke lange auf die Stelle, wo es hinsoll.'); } else if (v === 'rein') { const p = inWelt({ clientX: x, clientY: y }); ueberIns = 0; tu(() => { fuegeEin(); if (!M) { const K = sel.map(lebt).filter(Boolean), H = huelle(K.filter(a => !a.a).map(kasten)); if (H) { const dx = p.x - H.x - H.w / 2, dy = p.y - H.y - H.h / 2; K.forEach(a => { if (a.pts) upd(a.id, { pts: a.pts.map((q, i) => r1(q + (i % 2 ? dy : dx))) }); else if (a.x !== undefined) upd(a.id, { x: r1(a.x + dx), y: r1(a.y + dy) }); }); } } }); S.neu(); }
      else if (v === 'mehrere') { mehrere = true; toast('Tippe weitere Elemente an. Ein Tipp auf die leere Fläche beendet.'); } else if (v === 'alle') { sel = [...VW.B.keys()].filter(lebt); S.neu(); } else if (v === 'zeig') allesZeigen(true);
      else { tool = v === 'txt' ? 'text' : 'notiz'; setze(inWelt({ clientX: x, clientY: y }), { clientX: x, clientY: y }); const a = akt; akt = null; a.tap(); }
    });
  }
};
stage.addEventListener('contextmenu', e => { e.preventDefault(); if (e.target.closest('#ctx,#ed') || Date.now() - lang.zuletzt < 900 || helpAn() || praes.an || S.ansicht || voteAn() || tool !== 'sel' || (e.pointerType && e.pointerType !== 'mouse')) return; const id = idUnter(e); lang.menue(e.clientX, e.clientY, id); });

/* ---------- Gezeichnete Striche werden saubere Formen ---------- */
opt.sauber = ls.get('sauber') === '1';
function erkenne(p) {
  const n = p.length / 2; if (n < 6) return null; const P = Array.from({ length: n }, (_, i) => [p[2 * i], p[2 * i + 1]]), B = huelle(P.map(([x, y]) => ({ x, y, w: 0, h: 0 }))), dg = Math.hypot(B.w, B.h); if (dg < 36) return null;
  const a = P[0], z = P[n - 1], ab = Math.hypot(z[0] - a[0], z[1] - a[1]); let len = 0, fl = 0; for (let i = 0; i < n; i++) { const q = P[i], w = P[(i + 1) % n]; if (i < n - 1) len += Math.hypot(w[0] - q[0], w[1] - q[1]); fl += q[0] * w[1] - w[0] * q[1]; }
  if (ab > dg * .8 && len < ab * 1.12) { const m = Math.max(...P.map(q => Math.abs((z[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (z[1] - a[1])) / ab)); if (m < ab * .06) { const gerade = Math.abs(z[1] - a[1]) < ab * .07 ? { y: a[1] } : Math.abs(z[0] - a[0]) < ab * .07 ? { x: a[0] } : {}; return { id: 'c' + rnd(9), t: 'c', a: { x: a[0], y: a[1] }, b: { x: z[0], y: z[1], ...gerade }, st: 'gerade', hd: 'ohne', col: opt.col, lw: opt.lw }; } return null; }
  if (ab > dg * .3 || Math.min(B.w, B.h) < 18) return null;
  const E = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => Math.min(...P.map(q => Math.hypot((q[0] - B.x) / B.w - u, (q[1] - B.y) / B.h - v)))), f = Math.abs(fl) / 2 / (B.w * B.h), spitze = P.reduce((m, q) => q[1] < m[1] ? q : m);
  const k = E.every(e => e < .17) && f > .78 ? 'rechteck' : E[2] < .16 && E[3] < .16 && E[0] > .2 && E[1] > .2 && f < .66 && Math.abs((spitze[0] - B.x) / B.w - .5) < .25 ? 'dreieck' : E.every(e => e > .26) && f < .64 && f > .38 ? 'raute' : E.every(e => e > .1 && e < .36) && f > .66 && f < .9 ? 'kreis' : null; if (!k) return null;
  let { x, y, w, h } = B; if (Math.abs(w - h) < Math.max(w, h) * .14 && k !== 'dreieck') { const s = (w + h) / 2; x += (w - s) / 2; y += (h - s) / 2; w = h = s; }
  return { id: 's' + rnd(9), t: 's', k, x: r1(x), y: r1(y), w: r1(Math.max(24, w)), h: r1(Math.max(18, h)), text: '', fill: 'none', stroke: opt.col, lw: opt.lw };
}

/* ---------- Gelöschtes zurückholen ---------- */
function zurueckholen(e) { if (S.undo.at(-1) === e) { rueck(); return; } S.zur = true; tu(() => e.forEach(([id, vor0]) => { if (vor0 && !lebt(id)) put(vor0); })); S.zur = false; }

/* ---------- Verbindung in Worten ---------- */
const netz = { weg: 0, war: false, gut: 0 };
function maleNetz() {
  const b = $('netz'), an = Raum.an && !!S.id && !praes.an; b.classList.toggle('hidden', !an); if (!an) { netz.weg = 0; netz.war = false; netz.gut = 0; return; }
  const j = Date.now(), up = Net.up() > 0; if (up) { if (netz.war && netz.weg) netz.gut = j; netz.war = true; netz.weg = 0; } else netz.weg ||= j;
  const n = Raum.leute.size, seit = netz.weg ? j - netz.weg : 0, [art, t] = !up ? navigator.onLine === false ? ['rot', '<b>Kein Internet.</b> Prüfe das WLAN. Du kannst weiterarbeiten, alles wird nachgeholt.'] : seit < 9000 ? ['gelb', 'Verbindung wird aufgebaut …'] : netz.war ? ['rot', '<b>Verbindung unterbrochen.</b> Du kannst weiterarbeiten, alles wird nachgeholt.'] : ['rot', '<b>Keine Verbindung.</b> Vielleicht sperrt das Netz den Dienst. Deine Arbeit bleibt auf diesem Gerät gespeichert.'] : netz.gut && j - netz.gut < 5000 ? ['gruen', '<b>Wieder verbunden.</b> Alles wird abgeglichen.'] : n ? ['gruen', `Verbunden, ${n + 1} im Raum`] : ['gruen', `Verbunden. Noch niemand sonst da. Code: <b>${esc(S.code)}</b>`];
  const k = art + t; if (b._k !== k) { b._k = k; b.className = art; b.innerHTML = `<i></i><span>${t}</span>`; }
}
jede.push(() => { if (Raum.an) maleNetz(); });

/* ---------- Startseite: Weiterarbeiten, Vorlagen filtern ---------- */
function maleWeiter(p) {
  const w = $('weiter'); w.classList.toggle('hidden', !p); if (!p) return; let v = ''; try { v = vorschau(new Map(p.objs.map(pruefe).filter(Boolean).map(o => [o.id, o]))); } catch (e) { }
  w.innerHTML = `<button data-h="Weiterarbeiten|Öffnet das Projekt, an dem du zuletzt gearbeitet hast."><span class="vb">${v}</span><span class="wt"><small>Zuletzt bearbeitet, ${datum(p.updated)}</small><b>${esc(p.title)}</b><span>${BEREICHE[p.typ]?.name || ''}</span></span><span class="gross">Weiterarbeiten</span></button>`; w.firstChild.onclick = () => { if (!helpAn()) oeffne(p); };
}
function vorlagenFilter(d) {
  let z = ''; const f = () => { const q = d.querySelector('#vSuche').value.trim().toLowerCase(); let n = 0; d.querySelectorAll('.vsec').forEach(s => { let m = 0; s.querySelectorAll('.vl').forEach(v => { const an = (!z || s.dataset.sec === z) && (!q || (v.textContent + ' ' + s.dataset.sec).toLowerCase().includes(q)); v.classList.toggle('hidden', !an); m += an; }); s.classList.toggle('hidden', !m); n += m; }); d.querySelector('.vnix').classList.toggle('hidden', n > 0); };
  d.querySelector('#vSuche').oninput = f; d.querySelector('.vfilter').onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; z = b.dataset.z; d.querySelectorAll('.vfilter button').forEach(x => x.classList.toggle('an', x === b)); f(); };
}
