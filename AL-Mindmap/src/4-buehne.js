/* AL-Mindmap – Bühne: Ansicht, Werkzeuge, Ziehen, Schreiben */
const cam = { x: 0, y: 0, z: 1 };
let sel = [], tool = 'sel', VW = { items: [], B: new Map(), box: { x: 0, y: 0, w: 1, h: 1 } }, zu = new Set(), akt = null, stiftDa = false, leer = false, malt = false, klemm = null, ueberIns = 0;
const opt = { form: 'rund', col: '#231c33', lw: 4, notiz: 0, linie: 'winkel', symbol: 'star' };
const stage = $('stage'), itemsG = $('items'), overG = $('over'), welt = $('welt');
const istMind = () => typ() === 'mind';
const NS = 'http://www.w3.org/2000/svg';
const inWelt = e => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left - cam.x) / cam.z, y: (e.clientY - r.top - cam.y) / cam.z }; };

/* ---------- Bild auffrischen ---------- */
S.neu = fremd => { if (!malt) { malt = true; requestAnimationFrame(male); } if (S.id && !document.body.classList.contains('home')) sichere(); };
const teile = new Map();
function male() {
  malt = false; if (!S.id || document.body.classList.contains('home')) return;
  VW = baue(S.ansicht || S.objs, praes.an ? new Set() : zu);
  if (S.ansicht) sel = [];
  sel = sel.filter(id => lebt(id));
  const da = new Set(); let vorher = null;
  for (const it of VW.items) {
    da.add(it.id); let e = teile.get(it.id);
    if (!e) { const g = document.createElementNS(NS, 'g'); g.dataset.id = it.id; e = { g, h: null }; teile.set(it.id, e); }
    if (e.h !== it.html) { e.g.innerHTML = it.html; e.h = it.html; }
    const soll = vorher ? vorher.nextSibling : itemsG.firstChild; if (soll !== e.g) itemsG.insertBefore(e.g, soll); vorher = e.g;
    e.g.style.opacity = praes.an && praes.zeigt && !praes.zeigt.has(it.id) ? .1 : '';
  }
  for (const [id, e] of teile) if (!da.has(id)) { e.g.remove(); teile.delete(id); }
  maleRand(); maleOver(); maleKopf(); if (document.body.classList.contains('mit-liste')) maleListe();
}
function setzCam() { welt.setAttribute('transform', `translate(${cam.x} ${cam.y}) scale(${cam.z})`); maleRand(); maleOver(); maleZeiger(); setzEd(); }
function maleRand() {
  const M = metaVon(S.ansicht || S.objs), m = $('muster'), r = stage.getBoundingClientRect(), info = M.typ === 'info', bl = $('blatt');
  if (info) { const p = SEITEN[M.page] || SEITEN.hoch, k = p[0] + '|' + (M.col || '#ffffff'); if (bl.dataset.k !== k) { bl.dataset.k = k; bl.innerHTML = `<rect x="5" y="8" width="${p[0]}" height="${p[1]}" fill="#231c33" opacity=".16"/><rect width="${p[0]}" height="${p[1]}" fill="${M.col || '#ffffff'}"/>`; } }
  else if (bl.dataset.k) { bl.innerHTML = ''; delete bl.dataset.k; }
  const bg = { punkte: 'muPunkte', karo: 'muKaro', linien: 'muLinien' }[M.bg];
  m.setAttribute('fill', !info && bg && cam.z > .35 ? `url(#${bg})` : 'none');
  for (const [k, v] of [['x', -cam.x / cam.z], ['y', -cam.y / cam.z], ['width', r.width / cam.z], ['height', r.height / cam.z]]) m.setAttribute(k, v);
}
function maleOver() {
  const u = 1 / cam.z; let s = '';
  const rahmen = (b, c, w, r = 6) => `<rect x="${b.x - r * u}" y="${b.y - r * u}" width="${b.w + 2 * r * u}" height="${b.h + 2 * r * u}" rx="${8 * u}" fill="none" stroke="${c}" stroke-width="${w * u}" pointer-events="none"/>`;
  for (const p of Raum.leute.values()) for (const id of p.s || []) { const b = VW.B.get(id); if (b) s += rahmen(b, p.c, 3, 9); }
  const M = istMind();
  for (const id of sel) { const b = VW.B.get(id); if (!b) continue; if (b.linie) s += `<path d="${b.linie.d}" fill="none" stroke="#2f6fdf" stroke-width="${8 * u}" opacity=".28" pointer-events="none"/>`; else if (!edId || edId !== id) s += rahmen(b, '#2f6fdf', M ? 3 : 2, M ? 5 : 0); }
  const e = sel.length === 1 && !akt?.los && !edId && !voteAn() ? sel[0] : null, o = e && lebt(e), b = e && VW.B.get(e);
  if (o && b) {
    const u = TAB.f() / cam.z;
    const punkt = (hd, x, y, c = 'nwse-resize') => `<g data-hd="${hd}" style="cursor:${c}"><circle cx="${x}" cy="${y}" r="${17 * u}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${6.5 * u}" fill="#fff" stroke="#2f6fdf" stroke-width="${2.5 * u}"/></g>`;
    const plus = (hd, x, y) => `<g data-hd="${hd}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${21 * u}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${14 * u}" fill="#16935f" stroke="#fff" stroke-width="${2 * u}"/><path d="M${x - 6 * u} ${y}h${12 * u}M${x} ${y - 6 * u}v${12 * u}" stroke="#fff" stroke-width="${2.6 * u}" stroke-linecap="round"/></g>`;
    if (o.t === 'n') {
      const n = b.n, r = n.r ?? 1, lay = metaVon(S.objs).layout, D = 36 * u;
      if (n.d === 0) { if (lay === 'klassisch') s += plus('neu-r', b.x + b.w + D * .8, n.y) + plus('neu-l', b.x - D * .8, n.y); else s += plus('neu', n.x, b.y + b.h + D * .8); }
      else { s += r === 0 ? plus('neu', n.x, b.y + b.h + D) : plus('neu', r > 0 ? b.x + b.w + D : b.x - D, n.y); s += r === 0 ? plus('nach', b.x + b.w + D * .7, n.y) : plus('nach', n.x, b.y + b.h + D * .7); }
    } else if (b.linie) { if (o.t === 'c') s += punkt('ende-a', b.linie.a.x, b.linie.a.y, 'move') + punkt('ende-b', b.linie.b.x, b.linie.b.y, 'move'); }
    else if (o.t !== 'p') {
      for (const [hd, x, y, c] of [['nw', 0, 0, 'nwse-resize'], ['ne', 1, 0, 'nesw-resize'], ['sw', 0, 1, 'nesw-resize'], ['se', 1, 1, 'nwse-resize']]) s += punkt('g-' + hd, b.x + x * b.w, b.y + y * b.h, c);
      if (o.t === 's' && o.k !== 'text' && typ() !== 'info') for (const sd of ['n', 'e', 's', 'w']) { const p = seitenPunkt(b, sd), n = N4[sd], x = p.x + n[0] * 34 * u, y = p.y + n[1] * 34 * u, w = 11 * u; s += `<g data-hd="pf-${sd}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${18 * u}" fill="transparent"/><path transform="translate(${x} ${y}) rotate(${{ e: 0, s: 90, w: 180, n: 270 }[sd]})" d="M${-w} ${-w * .5}H${w * .1}V${-w * 1.2}L${w * 1.5} 0L${w * .1} ${w * 1.2}V${w * .5}H${-w}Z" fill="#16935f" stroke="#fff" stroke-width="${1.5 * u}"/></g>`; }
    }
  }
  if (werAn) for (const [id, b] of VW.B) { const o = (S.ansicht || S.objs).get(id); if (!o?.by) continue; const p = person(o.by); s += b.linie ? `<path d="${b.linie.d}" fill="none" stroke="${p.c}" stroke-width="${9 * u}" opacity=".4" pointer-events="none"/>` : rahmen(b, p.c, 4, 4); }
  if (akt?.over) s += akt.over(u);
  overG.innerHTML = s;
  stage.className = tool === 'hand' || leer ? leer && akt?.a === 'pan' || akt?.a === 'pan' ? 'zieht' : 'hand' : tool !== 'sel' ? 'kreuz' : '';
  maleCtx(); maleKarte();
}
function maleZeiger() {
  const z = $('zeiger'), da = new Set();
  for (const [f, p] of Raum.leute) {
    if (p.x === undefined || p.x === null) continue; da.add(f);
    let e = z.querySelector(`[data-f="${f}"]`); if (!e) { e = document.createElement('div'); e.className = 'zg'; e.dataset.f = f; z.append(e); }
    const k = p.n + p.c; if (e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = `<svg viewBox="0 0 22 22"><path d="M2 2l6 17 3-7 7-3z" fill="${p.c}" stroke="#fff" stroke-width="1.6"/></svg><span style="background:${p.c};color:${tinte(p.c)}">${esc(p.n)}</span>`; }
    e.style.transform = `translate(${cam.x + p.x * cam.z}px,${cam.y + p.y * cam.z}px)`;
  }
  z.querySelectorAll('.zg').forEach(e => { if (!da.has(e.dataset.f)) e.remove(); });
}
Raum.bewegt = () => { maleZeiger(); maleOver(); };

/* ---------- Kamera ---------- */
let flug = 0;
function passe(b, sanft, rand = 40) {
  const r = stage.getBoundingClientRect(); if (!r.width || !b) return;
  const oben = praes.an ? 0 : 54, z = clamp(Math.min((r.width - rand * 2) / b.w, (r.height - oben - rand * 2) / b.h), .12, praes.an ? 2.4 : 1.4), Z = { z, x: r.width / 2 - (b.x + b.w / 2) * z, y: (r.height + oben) / 2 - (b.y + b.h / 2) * z };
  cancelAnimationFrame(flug);
  if (!sanft || matchMedia('(prefers-reduced-motion:reduce)').matches) { Object.assign(cam, Z); return setzCam(); }
  const A = { ...cam }, t0 = performance.now(), f = t => { const q = clamp((t - t0) / 600, 0, 1), k = q * q * (3 - 2 * q); for (const i of ['x', 'y', 'z']) cam[i] = A[i] + (Z[i] - A[i]) * k; setzCam(); if (q < 1) flug = requestAnimationFrame(f); }; flug = requestAnimationFrame(f);
}
const allesZeigen = s => { VW = baue(S.ansicht || S.objs, praes.an ? new Set() : zu); passe(VW.box, s, typ() === 'info' ? 24 : 10); };
function zoom(f, px, py) { const r = stage.getBoundingClientRect(); px ??= r.width / 2; py ??= r.height / 2; const z = clamp(cam.z * f, .1, 5), k = z / cam.z; cam.x = px - (px - cam.x) * k; cam.y = py - (py - cam.y) * k; cam.z = z; setzCam(); }
stage.addEventListener('wheel', e => { if (e.target.closest('#ctx,#voteBar')) return; e.preventDefault(); const r = stage.getBoundingClientRect(); if (e.ctrlKey || (!e.shiftKey && Math.abs(e.deltaX) < 1 && Math.abs(e.deltaY) >= 60)) zoom(Math.exp(-clamp(e.deltaY, -120, 120) * (e.ctrlKey && Math.abs(e.deltaY) < 50 ? .012 : .0018)), e.clientX - r.left, e.clientY - r.top); else { cam.x -= e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; cam.y -= e.shiftKey && !e.deltaX ? 0 : e.deltaY; setzCam(); } }, { passive: false });
new ResizeObserver(() => { if (S.id) { maleRand(); maleOver(); } }).observe(stage);

/* ---------- Mindmap bearbeiten ---------- */
const kinder = id => [...S.objs.values()].filter(o => o.t === 'n' && !o.del && o.p === id).sort((a, b) => (a.o || 0) - (b.o || 0));
const zweig = id => [id, ...kinder(id).flatMap(k => zweig(k.id))];
function neuerAst(p, m = {}, nach = null) {
  const g = kinder(p), id = 'n' + rnd(9), f = { id, t: 'n', p, text: '', ...m }; let o = g.length ? g[g.length - 1].o + 1 : 1;
  if (nach) { const i = g.findIndex(k => k.id === nach.id), n = g[i + 1]; o = n ? (nach.o + n.o) / 2 : nach.o + 1; }
  f.o = o;
  if (p === 'root') { const c = PAL.slice(0, 10), z = c.map(x => g.filter(k => k.col === x).length), m0 = Math.min(...z); f.col ??= c[z.indexOf(m0)]; f.side ??= nach ? nach.side : g.filter(k => k.side !== 'l').length <= g.filter(k => k.side === 'l').length ? 'r' : 'l'; }
  zu.delete(p); return put(f).id;
}
function astDazu(id, m) { beginne(); const n = neuerAst(id, m); sel = [n]; male(); sichtbar(n); schreibe(n, { neu: true }); }
function astDaneben(id) { const o = lebt(id); if (!o || id === 'root') return astDazu('root'); beginne(); const n = neuerAst(o.p && lebt(o.p) ? o.p : 'root', {}, o); sel = [n]; male(); sichtbar(n); schreibe(n, { neu: true }); }
function sichtbar(id) { const b = VW.B.get(id); if (!b) return; const r = stage.getBoundingClientRect(), x = cam.x + b.x * cam.z, y = cam.y + b.y * cam.z, w = b.w * cam.z, h = b.h * cam.z; let dx = 0, dy = 0; if (x < 60) dx = 60 - x; else if (x + w > r.width - 60) dx = r.width - 60 - x - w; if (y < 80) dy = 80 - y; else if (y + h > r.height - 80) dy = r.height - 80 - y - h; if (dx || dy) { cam.x += dx; cam.y += dy; setzCam(); } }
function loesche(ids = sel) {
  if (!ids.length) return; const vorher = S.undo.length ? S.undo.at(-1) : null, anz = ids.filter(i => i !== 'root').length;
  tu(() => { const w = new Set(); for (const id of ids) { if (id === 'root') { toast('Das Thema in der Mitte bleibt.'); continue; } if (lebt(id)?.t === 'n') zweig(id).forEach(x => w.add(x)); else w.add(id); }
    for (const o of [...S.objs.values()]) if (!o.del && (o.t === 'c' || o.t === 'x') && (w.has(o.a.id) || w.has(o.b.id))) w.add(o.id);
    w.forEach(weg); });
  sel = []; const e = S.undo.at(-1); if (!S.cap && e && e !== vorher) toast(anz > 1 ? anz + ' Elemente gelöscht.' : 'Gelöscht.', 'Zurückholen', () => zurueckholen(e));
}
const oben = () => Math.max(0, ...[...S.objs.values()].filter(o => !o.del).map(o => o.z || 0)) + 1;
const unten = () => Math.min(0, ...[...S.objs.values()].filter(o => !o.del).map(o => o.z || 0)) - 1;
function kopiere() { if (!sel.length) return; const ids = istMind() ? new Set(sel.flatMap(zweig)) : new Set(sel); klemm = { mind: istMind(), wurzel: sel.filter(i => i !== 'root'), l: [...S.objs.values()].filter(o => !o.del && (ids.has(o.id))).map(o => structuredClone(o)) }; ueberIns = 0; }
function fuegeEin() {
  if (!klemm || klemm.mind !== istMind()) return; const M = new Map(klemm.l.map(o => [o.id, (o.t === 'n' ? 'n' : 'e') + rnd(9)])); ueberIns++;
  if (klemm.mind) { const ziel = sel[0] && lebt(sel[0])?.t === 'n' ? sel[0] : 'root'; tu(() => klemm.l.forEach(o => { if (o.t !== 'n' || o.id === 'root') return; const p = M.has(o.p) && !klemm.wurzel.includes(o.id) && o.p !== 'root' ? M.get(o.p) : ziel; put({ ...o, by: undefined, sr: undefined, id: M.get(o.id), p, o: klemm.wurzel.includes(o.id) ? (kinder(ziel).at(-1)?.o || 0) + 1 : o.o }); })); sel = klemm.wurzel.slice(0, 1).map(i => M.get(i)); return; }
  const d = 26 * ueberIns; let z = oben();
  tu(() => klemm.l.sort((a, b) => a.z - b.z).forEach(o => { const q = { ...structuredClone(o), id: M.get(o.id), z: z++, by: undefined, sr: undefined }; if (q.pts) q.pts = q.pts.map(v => v + d); else if (q.a) for (const k of ['a', 'b']) q[k] = q[k].id ? { id: M.get(q[k].id) || q[k].id } : { x: q[k].x + d, y: q[k].y + d }; else { q.x += d; q.y += d; } put(q); }));
  sel = [...M.values()];
}

/* ---------- Schreiben ---------- */
let edId = null, edM = {};
const ed = $('ed');
function schreibe(id, m = {}) {
  if (edId) fertig(); const o = lebt(id); if (!o || !['n', 's', 'c', 'x'].includes(o.t) || voteAn()) return;
  beginne(); edId = id; edM = m; sel = [id]; ed.value = m.ersetze ?? o.text ?? ''; ed.classList.remove('hidden'); setzEd(); ed.focus({ preventScroll: true }); if (m.ersetze === undefined) ed.select(); else edEin(); maleOver();
}
function setzEd() {
  if (!edId) return; const o = lebt(edId), b = VW.B.get(edId); if (!o) return fertig(); if (!b) return;
  let x, y, w, h, fs, bg = '#fff', c = '#231c33', al = 'center';
  if (o.t === 'n') { const n = b.n; fs = n.fs; const mehr = n.bi || n.tb; h = (mehr ? Math.max(n.th, fs * ZH) : b.h) + 6; w = Math.max(b.w + 26, 90); x = n.x - w / 2; y = (mehr ? n.ty : n.y) - h / 2; }
  else if (o.t === 's') { const t = passText(o); fs = o.k === 'text' ? t.fs : Math.max(t.fs, 12); w = o.k === 'text' ? o.w + 10 : Math.max(t.bw + 12, 90); h = Math.max(t.z.length * fs * ZH + 8, 34); if (o.k === 'notiz') { bg = o.fill || bg; } x = o.x + o.w / 2 - w / 2; y = o.k === 'text' ? o.y - 4 : t.cy - h / 2; al = { start: 'left', end: 'right' }[o.al || (o.k === 'text' ? 'start' : '')] || 'center'; if (o.k === 'text' && o.tc && hell(o.tc)) bg = '#5b5370', c = o.tc; }
  else { const m = b.linie?.m || linie({ ...o, st: 'kurve' }, VW.B)?.m || { x: b.x, y: b.y }; fs = 15; w = 180; h = Math.max(1, ed.value.split('\n').length) * 23 + 8; x = m.x - w / 2; y = m.y - h / 2; }
  Object.assign(ed.style, { left: cam.x + x * cam.z + 'px', top: cam.y + y * cam.z + 'px', width: w * cam.z + 'px', height: h * cam.z + 'px', fontSize: fs * cam.z + 'px', background: bg, color: c, textAlign: al });
  if (ed.scrollHeight > ed.clientHeight + 4) ed.style.height = ed.scrollHeight + 6 + 'px';
}
function edEin() { const o = lebt(edId); if (!o) return; const f = { text: ed.value.slice(0, 3000) }; if (o.k === 'text') { const t = passText({ ...o, ...f }); f.h = Math.max(t.fs * ZH, t.z.length * t.fs * ZH); } upd(edId, f); }
ed.addEventListener('input', () => { edEin(); male(); setzEd(); });
function fertig() {
  if (!edId) return; const id = edId, o = lebt(id), m = edM; edId = null; ed.classList.add('hidden'); if (document.activeElement === ed) ed.blur();
  if (o && !String(o.text || '').trim() && !o.ink?.length && !o.src && (m.neu || o.k === 'text' || (o.t === 'n' && id !== 'root' && !kinder(id).length))) { weg(id); sel = lebt(o.p) ? [o.p] : []; }
  beende(); S.neu();
}
ed.addEventListener('keydown', e => {
  e.stopPropagation(); if (e.isComposing) return; const o = lebt(edId), M = o?.t === 'n';
  if (e.key === 'Escape' || (e.key === 'Enter' && ((M || o?.t !== 's') ? !e.shiftKey : e.ctrlKey))) { e.preventDefault(); fertig(); male(); stage.focus?.(); }
  else if (e.key === 'Tab') { e.preventDefault(); const id = edId; fertig(); if (M && lebt(id)) astDazu(id); }
});
ed.addEventListener('blur', () => setTimeout(() => { if (edId && document.activeElement !== ed && !document.activeElement?.closest?.('#pop,#ctx')) fertig(); }, 0));

/* ---------- Zeiger ---------- */
const finger = new Map(); let griff = null, tipp = { id: null, at: 0 };
const idUnter = e => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#items [data-id]'); return t && lebt(t.dataset.id) ? t.dataset.id : null; };
const ziele = (p, ohne = []) => { let r = null; for (const [id, b] of VW.B) if (!ohne.includes(id) && !b.linie && b.w && lebt(id) && lebt(id).t !== 'p' && p.x >= b.x - 6 && p.x <= b.x + b.w + 6 && p.y >= b.y - 6 && p.y <= b.y + b.h + 6) { if (!r || VW.B.get(r).w * VW.B.get(r).h >= b.w * b.h) r = id; } return r; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('#ctx,#voteBar,#ed') || helpAn()) return;
  if (e.pointerType === 'pen') stiftDa = true;
  finger.set(e.pointerId, { x: e.clientX, y: e.clientY }); popZu(); clearTimeout(lang.t);
  if (finger.size === 2) { if (akt?.ab) akt.ab(); akt = null; const [a, b] = [...finger.values()]; griff = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; S.neu(); return; }
  if (finger.size > 2) return;
  if (edId) { fertig(); male(); }
  if (handId) handZu();
  e.preventDefault(); document.activeElement?.blur?.();
  try { stage.setPointerCapture(e.pointerId); } catch (x) { }
  const p = inWelt(e), hd = e.target.closest('[data-hd]')?.dataset.hd, pz = e.target.closest('[data-pkt]')?.dataset.pkt, fa = e.target.closest('[data-falt]')?.dataset.falt, id = e.target.closest('#items [data-id]')?.dataset.id;
  const o = id && lebt(id), malen = ['stift', 'marker', 'radierer'].includes(tool);
  const lk = e.target.closest('[data-link]')?.dataset.link, nt = e.target.closest('[data-note]')?.dataset.note, ko = e.target.closest('[data-kom]')?.dataset.kom;
  if ((lk || nt || ko) && !S.ansicht && (praes.an || tool === 'sel') && !voteAn()) { akt = pan(e); akt.tap = () => lk ? linkAuf(lk) : nt ? notiz(nt) : kommentare(ko); return; }
  if (S.ansicht) return void (akt = pan(e));
  if (praes.an) { akt = pan(e); akt.tap = () => praes.geh(1); return; }
  if (e.button === 1 || leer || tool === 'hand' || (malen && stiftDa && e.pointerType === 'touch')) return void (akt = pan(e), maleOver());
  if (e.button > 1) return;
  if (voteAn()) { akt = pan(e); akt.tap = () => stimme(pz || (o ? id : null), pz ? -1 : 1); return; }
  if (fa) { zu.has(fa) ? zu.delete(fa) : zu.add(fa); return S.neu(); }
  if (hd) return griffAn(hd, p, e);
  const f = { sel: waehle, stift: mal, marker: mal, radierer: radiere, linie: ziehLinie, notiz: setze, text: setze, form: setze, symbol: setze, chart: setze }[tool];
  if (f) f(p, e, o ? id : null);
  if (tool === 'sel' && e.pointerType !== 'mouse') lang.start(e, o ? id : null);
});
stage.addEventListener('pointermove', e => {
  if (finger.has(e.pointerId)) finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (griff && finger.size >= 2) { const [a, b] = [...finger.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, r = stage.getBoundingClientRect(); cam.x += x - griff.x; cam.y += y - griff.y; if (griff.d > 0) zoom(d / griff.d, x - r.left, y - r.top); griff = { d, x, y }; return; }
  const p = inWelt(e); if (!praes.an) Raum.maus(p.x, p.y, sel);
  if (akt?.zieh) { if (!akt.los && Math.hypot(e.clientX - akt.sx, e.clientY - akt.sy) < (e.pointerType === 'mouse' ? 5 : 9)) return; clearTimeout(lang.t); akt.los = true; akt.zieh(p, e); }
});
function hoch(e) {
  clearTimeout(lang.t);
  finger.delete(e.pointerId); if (griff) { if (finger.size < 2) griff = null; return; }
  const a = akt; akt = null; if (!a) return; const p = inWelt(e);
  if (e.type === 'pointercancel') { a.ab ? a.ab() : a.ende?.(p, e); } else if (a.los) a.ende?.(p, e); else a.tap?.(p, e);
  S.neu();
}
stage.addEventListener('pointerup', hoch); stage.addEventListener('pointercancel', hoch);
const start = (e, m) => (akt = { sx: e.clientX, sy: e.clientY, los: false, ...m });
function pan(e) { let x = e.clientX, y = e.clientY; return start(e, { a: 'pan', zieh: (p, q) => { cam.x += q.clientX - x; cam.y += q.clientY - y; x = q.clientX; y = q.clientY; setzCam(); }, tap: () => { } }); }
function waehle(p, e, id) {
  const doppelt = () => { const j = Date.now(), d = id && tipp.id === id && j - tipp.at < 380; tipp = { id, at: j }; return d; };
  if (pinsel) return pinselAuf(id, e);
  if (!id) {
    if (mehrere) { mehrere = false; toast('Mehrfachauswahl beendet.'); pan(e); return S.neu(); }
    if (!e.shiftKey) sel = [];
    if (istMind() || e.pointerType === 'touch') { pan(e); return; }
    let q = p; start(e, { zieh: n => { q = n; maleOver(); }, over: u => `<rect x="${Math.min(p.x, q.x)}" y="${Math.min(p.y, q.y)}" width="${Math.abs(q.x - p.x)}" height="${Math.abs(q.y - p.y)}" fill="#2f6fdf" fill-opacity=".1" stroke="#2f6fdf" stroke-width="${u}"/>`, ende: () => { const a = Math.min(p.x, q.x), b = Math.min(p.y, q.y), c = Math.max(p.x, q.x), d = Math.max(p.y, q.y); sel = [...new Set([...sel, ...[...VW.B].filter(([i, k]) => lebt(i) && k.x >= a && k.y >= b && k.x + k.w <= c && k.y + k.h <= d).map(k => k[0])])]; }, tap: () => { } });
    S.neu(); return;
  }
  const o = lebt(id);
  if (o.t === 'n') { sel = [id]; ziehAst(p, e, id, doppelt); return S.neu(); }
  if (e.shiftKey || mehrere) sel = sel.includes(id) ? sel.filter(i => i !== id) : [...sel, id]; else if (!sel.includes(id)) sel = [id];
  const tap = (q, ev) => { if (doppelt()) ev?.pointerType === 'pen' && kannTinte(lebt(id)) ? hand(id) : bearbeite(id); };
  if (o.t === 'x' || (o.t === 'c' && sel.length === 1)) { start(e, { tap }); return S.neu(); }
  const A = sel.map(i => structuredClone(lebt(i))).filter(Boolean), start0 = huelle(A.filter(a => a.t !== 'c').map(kasten)), rest = [...VW.B].filter(([i, b]) => !sel.includes(i) && !b.linie && lebt(i)?.t !== 'p').map(b => b[1]); let hilf = [];
  if (typ() === 'info') rest.push(VW.box);
  beginne();
  start(e, {
    zieh: q => {
      let dx = q.x - p.x, dy = q.y - p.y; hilf = [];
      if (start0) { const t = 7 / cam.z, fang = (von, w, k1, k2) => { let best = null; for (const r of rest) for (const z of [r[k1], r[k1] + r[k2] / 2, r[k1] + r[k2]]) for (const f of [0, .5, 1]) { const d = z - (von + w * f); if (Math.abs(d) < t && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, z }; } return best; }; const fx = fang(start0.x + dx, start0.w, 'x', 'w'), fy = fang(start0.y + dy, start0.h, 'y', 'h'); if (fx) { dx += fx.d; hilf.push(['x', fx.z]); } if (fy) { dy += fy.d; hilf.push(['y', fy.z]); } }
      for (const a of A) { if (a.pts) upd(a.id, { pts: a.pts.map((v, i) => r1(v + (i % 2 ? dy : dx))) }); else if (a.a) upd(a.id, { a: a.a.id ? a.a : { x: a.a.x + dx, y: a.a.y + dy }, b: a.b.id ? a.b : { x: a.b.x + dx, y: a.b.y + dy } }); else upd(a.id, { x: r1(a.x + dx), y: r1(a.y + dy) }); }
    },
    over: u => hilf.map(([r, z]) => `<path d="${r === 'x' ? `M${z} -9999V9999` : `M-9999 ${z}H9999`}" stroke="#e2477a" stroke-width="${1.5 * u}"/>`).join(''),
    ende: beende, ab: () => { A.forEach(a => put(a)); beende(); }, tap: (q, ev) => { beende(); tap(q, ev); }
  });
  S.neu();
}
function ziehAst(p, e, id, doppelt) {
  if (id === 'root') { const a = pan(e); a.tap = (q, ev) => { if (doppelt()) ev?.pointerType === 'pen' ? hand(id) : schreibe(id); }; return; }
  const eigene = new Set(zweig(id)), n0 = VW.B.get(id); let q = p, ziel = null, vorI = null, frei = false;
  start(e, {
    zieh: r => {
      q = r; ziel = null; vorI = null; let best = 1e9;
      for (const [i, b] of VW.B) if (b.n && !eigene.has(i)) { const dx = Math.max(b.x - q.x, 0, q.x - b.x - b.w), dy = Math.max(b.y - q.y, 0, q.y - b.y - b.h), d = Math.hypot(dx, dy); if (d < best) { best = d; ziel = i; } }
      frei = best > 46 / cam.z; if (frei) ziel = lebt(id).p && lebt(lebt(id).p) ? lebt(id).p : 'root';
      const b = VW.B.get(ziel); if (ziel !== 'root' && b && b.n.o.p && best > 0 && best < 60 / cam.z) { const senk = b.n.r === 0 ? q.x < b.x || q.x > b.x + b.w : q.y < b.y || q.y > b.y + b.h; if (senk) { vorI = { id: ziel, vor: b.n.r === 0 ? q.x < b.n.x : q.y < b.n.y }; ziel = b.n.o.p; } }
      maleOver();
    },
    over: u => { const b = VW.B.get(vorI ? vorI.id : ziel); let s = `<g transform="translate(${q.x - n0.n.x} ${q.y - n0.n.y})" opacity=".55" pointer-events="none">${knotenSvg({ ...n0.n, hatKids: false })}</g>`; if (b && vorI) { const l = b.n.r === 0; s += l ? `<path d="M${vorI.vor ? b.x - 6 : b.x + b.w + 6} ${b.y - 6}v${b.h + 12}" stroke="#16935f" stroke-width="${5 * u}" stroke-linecap="round"/>` : `<path d="M${b.x} ${vorI.vor ? b.y - 4 : b.y + b.h + 4}h${b.w}" stroke="#16935f" stroke-width="${5 * u}" stroke-linecap="round"/>`; } else if (b) s += `<rect x="${b.x - 7}" y="${b.y - 7}" width="${b.w + 14}" height="${b.h + 14}" rx="14" fill="none" stroke="#16935f" stroke-width="${4 * u}"/>`; return s; },
    ende: () => {
      if (!ziel) return; const g = kinder(ziel).filter(k => k.id !== id), f = { p: ziel };
      if (vorI) { const i = g.findIndex(k => k.id === vorI.id), a = vorI.vor ? g[i - 1] : g[i], b = vorI.vor ? g[i] : g[i + 1]; f.o = a && b ? (a.o + b.o) / 2 : a ? a.o + 1 : b.o - 1; } else if (lebt(id).p !== ziel) f.o = (g.at(-1)?.o || 0) + 1;
      else if (frei) { const lay = metaVon(S.objs).layout, quer = lay === 'baum' || lay === 'zeit' || (lay === 'fisch' && ziel === 'root'), l = lay === 'klassisch' && ziel === 'root' ? g.filter(k => (k.side === 'l') === (q.x < VW.B.get('root').n.x)) : g, i = l.findIndex(k => { const n = VW.B.get(k.id)?.n; return n && (quer ? (lay === 'fisch' ? n.x < q.x : n.x > q.x) : n.y > q.y); }), b = l[i], a = i < 0 ? l.at(-1) : l[i - 1]; const gi = b ? g.indexOf(b) : -1, va = b ? g[gi - 1] : null; f.o = b ? (va ? (va.o + b.o) / 2 : b.o - 1) : a ? (() => { const n = g[g.indexOf(a) + 1]; return n ? (a.o + n.o) / 2 : a.o + 1; })() : lebt(id).o; }
      if (ziel === 'root') { if (metaVon(S.objs).layout === 'klassisch') f.side = q.x < VW.B.get('root').n.x ? 'l' : 'r'; if (!lebt(id).col) f.col = n0.n.col; } else if (lebt(id).p === 'root') f.col = undefined;
      zu.delete(ziel); tu(() => upd(id, f));
    },
    tap: (q, ev) => { if (doppelt()) ev?.pointerType === 'pen' ? hand(id) : schreibe(id); }
  });
}
function griffAn(hd, p, e) {
  const id = sel[0], o = structuredClone(lebt(id)), b = VW.B.get(id); if (!o) return;
  if (hd.startsWith('neu')) return start(e, { tap: () => astDazu(id, hd === 'neu-l' ? { side: 'l' } : hd === 'neu-r' ? { side: 'r' } : {}) });
  if (hd === 'nach') return start(e, { tap: () => astDaneben(id) });
  if (hd.startsWith('g-')) {
    const w = hd[3] === 'w', n = hd[2] === 'n', fest = o.t === 'i' || o.t === 'g' || ['kreis', 'stern', 'herz'].includes(o.k) && e.shiftKey; beginne();
    return start(e, { zieh: q => { let W = Math.max(24, o.w + (w ? p.x - q.x : q.x - p.x)), H = Math.max(18, o.h + (n ? p.y - q.y : q.y - p.y)); if (fest) { const k = Math.max(W / o.w, H / o.h); W = o.w * k; H = o.h * k; } const f = { w: r1(W), h: r1(H) }; if (o.k === 'text') { const t = passText({ ...o, w: W }); f.h = r1(t.z.length * t.fs * ZH); } f.x = r1(w ? o.x + o.w - W : o.x); f.y = r1(n && o.k !== 'text' ? o.y + o.h - f.h : o.y); upd(id, f); }, ende: beende, tap: beende, ab: () => { put(o); beende(); } });
  }
  if (hd.startsWith('ende-')) { const k = hd[5], and = o[k === 'a' ? 'b' : 'a']; beginne(); return start(e, { zieh: q => { const z = ziele(q, [and.id, id]); upd(id, { [k]: z ? { id: z } : { x: r1(q.x), y: r1(q.y) }, [k === 'a' ? 'sa' : 'sb']: undefined }); }, ende: beende, tap: beende, ab: () => { put(o); beende(); } }); }
  if (hd.startsWith('pf-')) {
    const s = hd[3]; let q = p, z = null;
    return start(e, {
      zieh: r => { q = r; z = ziele(q, [id]); maleOver(); }, over: u => vorLinie({ id }, z ? { id: z } : q, u, s),
      ende: () => tu(() => { const c = { id: 'c' + rnd(9), t: 'c', a: { id }, st: opt.linie, sa: s, z: oben() }; if (z) sel = [put({ ...c, b: { id: z } }).id]; else { const n = put({ ...o, by: undefined, sr: undefined, ink: undefined, id: 's' + rnd(9), x: r1(q.x - o.w / 2), y: r1(q.y - o.h / 2), text: '', z: oben() }).id; delete c.sa; put({ ...c, b: { id: n } }); sel = [n]; } }),
      tap: () => { const n = N4[s], d = 70; let x = o.x + n[0] * (o.w + d), y = o.y + n[1] * (o.h + d); while ([...VW.B.values()].some(k => !k.linie && Math.abs(k.x - x) < 20 && Math.abs(k.y - y) < 20)) { if (n[0]) y += o.h + 30; else x += o.w + 30; } beginne(); const i = put({ ...o, by: undefined, sr: undefined, ink: undefined, id: 's' + rnd(9), x, y, text: '', z: oben() }).id; put({ id: 'c' + rnd(9), t: 'c', a: { id }, b: { id: i }, st: opt.linie, z: oben() }); sel = [i]; male(); sichtbar(i); schreibe(i); }
    });
  }
}
const vorLinie = (a, b, u, sa) => `<g opacity=".7">${linieSvg({ a, b, sa, st: opt.linie, col: '#16935f', lw: 3 }, VW.B)}</g>` + (b.id ? (() => { const k = VW.B.get(b.id); return `<rect x="${k.x - 5}" y="${k.y - 5}" width="${k.w + 10}" height="${k.h + 10}" rx="10" fill="none" stroke="#16935f" stroke-width="${4 * u}"/>`; })() : '');
function ziehLinie(p, e) {
  const a = ziele(p), A = a ? { id: a } : { x: p.x, y: p.y }; let q = p, z = null; sel = [];
  if (istMind() && !a) return void pan(e);
  start(e, { zieh: r => { q = r; z = ziele(q, [a]); maleOver(); }, over: u => vorLinie(A, z ? { id: z } : q, u), ende: () => { if (istMind()) { if (z) { tu(() => { sel = [put({ id: 'x' + rnd(9), t: 'x', a: A, b: { id: z } }).id]; }); } else toast('Ziehe von einem Ast zu einem anderen.'); } else tu(() => { sel = [put({ id: 'c' + rnd(9), t: 'c', a: A, b: z ? { id: z } : { x: r1(q.x), y: r1(q.y) }, st: a || z ? opt.linie : 'gerade', z: oben() }).id]; }); setTool('sel'); }, tap: () => toast('Drücken und zum Ziel ziehen.') });
}
function mal(p, e) {
  sel = []; const mk = tool === 'marker', pts = [r1(p.x), r1(p.y)], st = { t: 'p', col: mk && opt.col === '#231c33' ? '#f2b705' : opt.col, lw: mk ? opt.lw * 4 + 6 : opt.lw, ...(mk ? { op: .4 } : {}) };
  const fert = () => tu(() => { const f = !mk && opt.sauber && erkenne(pts); if (f) put({ ...f, z: oben() }); else put({ id: 'p' + rnd(9), ...st, pts: glaette(pts), z: oben() }); });
  start(e, { los: true, zieh: (q, ev) => { for (const c of ev.getCoalescedEvents?.() || [ev]) { const w = inWelt(c); if (Math.hypot(w.x - pts.at(-2), w.y - pts.at(-1)) > 1.2 / cam.z) pts.push(r1(w.x), r1(w.y)); } maleOver(); }, over: () => `<path d="${strichPfad(pts)}" fill="none" stroke="${st.col}" stroke-width="${st.lw}" stroke-linecap="round" stroke-linejoin="round" opacity="${st.op || 1}"/>`, ende: fert }); akt.los = true;
}
function glaette(p) { const o = [p[0], p[1]]; const t = .9 / cam.z; for (let i = 2; i < p.length - 2; i += 2) { const a = o.at(-2), b = o.at(-1), c = p[i + 2], d = p[i + 3], l = Math.hypot(c - a, d - b) || 1, ab = Math.abs((c - a) * (b - p[i + 1]) - (a - p[i]) * (d - b)) / l; if (ab > t * .35 || Math.hypot(p[i] - a, p[i + 1] - b) > 14 / cam.z) o.push(p[i], p[i + 1]); } if (p.length > 2) o.push(p.at(-2), p.at(-1)); return o.slice(0, 11998); }
function radiere(p, e) { beginne(); const f = ev => { const i = idUnter(ev); if (i && lebt(i).t === 'p') { weg(i); male(); } }; f(e); start(e, { zieh: (q, ev) => (ev.getCoalescedEvents?.() || [ev]).forEach(f), ende: beende, tap: beende, ab: beende }); }
function setze(p, e) {
  sel = []; const w0 = tool; let q = p; const G0 = { notiz: [180, 160], text: [280, 34], form: ['raute'].includes(opt.form) ? [210, 130] : ['kreis', 'stern', 'herz'].includes(opt.form) ? [150, 150] : opt.form === 'pfeil' ? [180, 90] : [190, 80], symbol: [80, 80], chart: [380, 260] }[w0];
  const neu = gez => {
    let x = Math.min(p.x, q.x), y = Math.min(p.y, q.y), w = Math.abs(q.x - p.x), h = Math.abs(q.y - p.y); if (!gez || w < 25 || h < 18) { [w, h] = G0; x = p.x - (w0 === 'text' ? 0 : w / 2); y = p.y - h / 2; }
    const b = { x: r1(x), y: r1(y), w: r1(w), h: r1(h), z: oben() }; beginne(); let id;
    if (w0 === 'notiz') id = put({ id: 's' + rnd(9), t: 's', k: 'notiz', ...b, fill: NF[opt.notiz], stroke: 'none', text: '', fs: 20 }).id;
    else if (w0 === 'text') id = put({ id: 's' + rnd(9), t: 's', k: 'text', ...b, h: 33, text: '', fs: 22 }).id;
    else if (w0 === 'form') id = put({ id: 's' + rnd(9), t: 's', k: opt.form, ...b, text: '', fill: { raute: '#fff6c9', oval: '#dcf5ea', stern: '#ffd23f', herz: '#ffe3e3' }[opt.form] || '#e3edff', stroke: { raute: '#f2b705', oval: '#16935f', stern: '#f29d12', herz: '#e2373f' }[opt.form] || '#2f6fdf' }).id;
    else if (w0 === 'symbol') id = put({ id: 'g' + rnd(9), t: 'g', ic: opt.symbol, ...b, col: opt.col === '#231c33' ? '#1f4fa6' : opt.col }).id;
    else id = put({ id: 'h' + rnd(9), t: 'h', kind: 'balken', ...b, text: 'Titel', data: ['A', 'B', 'C'].map((l, i) => ({ l, w: [4, 7, 3][i], c: PAL[[0, 5, 2][i]] })) }).id;
    sel = [id]; setTool('sel'); male();
    if (w0 === 'notiz' || w0 === 'text') schreibe(id); else { beende(); if (w0 === 'chart') zahlen(id); }
  };
  start(e, { zieh: r => { q = r; maleOver(); }, over: u => `<rect x="${Math.min(p.x, q.x)}" y="${Math.min(p.y, q.y)}" width="${Math.abs(q.x - p.x)}" height="${Math.abs(q.y - p.y)}" fill="#2f6fdf" fill-opacity=".1" stroke="#2f6fdf" stroke-width="${2 * u}"/>`, ende: () => neu(true), tap: () => neu(false) });
}
const bearbeite = id => { const o = lebt(id); if (o?.t === 'h') zahlen(id); else schreibe(id); };

/* ---------- Bilder ---------- */
async function bildRein(datei, p, ast) {
  if (!datei?.type.startsWith('image/')) return toast('Das ist kein Bild.');
  try {
    const b = await createImageBitmap(datei), k = Math.min(1, (ast ? 520 : 1000) / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, b.width * k); c.height = Math.max(1, b.height * k); const x = c.getContext('2d'); x.drawImage(b, 0, 0, c.width, c.height);
    let src = datei.type === 'image/jpeg' ? '' : c.toDataURL('image/webp', .85), g = .82; if (!src || src.length > 240000) do { src = c.toDataURL('image/webp', g); g -= .12; } while (src.length > 240000 && g > .2);
    if (ast) { tu(() => upd(ast, { src, bw: c.width, bh: c.height })); male(); sichtbar(ast); return; }
    const r = stage.getBoundingClientRect(), m = p || { x: (r.width / 2 - cam.x) / cam.z, y: (r.height / 2 - cam.y) / cam.z }, s = 340 / Math.max(c.width, c.height), w = c.width * s, h = c.height * s;
    tu(() => { sel = [put({ id: 'i' + rnd(9), t: 'i', src, x: r1(m.x - w / 2), y: r1(m.y - h / 2), w: r1(w), h: r1(h), z: oben() }).id]; }); setTool('sel');
  } catch (e) { toast('Dieses Bild lässt sich nicht öffnen.'); }
}
stage.addEventListener('dragover', e => e.preventDefault());
stage.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (!f) return; if (!istMind()) return bildRein(f, inWelt(e)); const z = ziele(inWelt(e)); z ? bildRein(f, null, z) : toast('Lass das Bild auf einem Ast los.'); });
/* Text mit Einrückungen wird zu Ästen */
function textZuAesten(t, p) {
  const z = t.split(/\r?\n/).filter(l => l.trim()).slice(0, 200), st = [{ e: -1, id: p }];
  tu(() => { for (const l of z) { const e = l.match(/^[\t ]*/)[0].replace(/\t/g, '    ').length; while (st.at(-1).e >= e) st.pop(); if (!st.length) st.push({ e: -1, id: p }); const id = neuerAst(st.at(-1).id, { text: l.trim().replace(/^[-*•]\s+/, '') }); st.push({ e, id }); } });
}
addEventListener('paste', e => {
  if (!S.id || document.body.classList.contains('home') || e.target.closest?.('input,textarea')) return;
  const f = [...e.clipboardData.files].find(d => d.type.startsWith('image/')), t = e.clipboardData.getData('text/plain'); e.preventDefault();
  if (f) { if (!istMind()) return bildRein(f); const a = sel[0] && lebt(sel[0]); return a?.t === 'n' ? bildRein(f, null, a.id) : toast('Wähle zuerst einen Ast aus.'); } if (t === 'AL-Mindmap' && klemm) return fuegeEin();
  if (t && istMind()) textZuAesten(t, sel[0] && lebt(sel[0])?.t === 'n' ? sel[0] : 'root'); else if (t) { const r = stage.getBoundingClientRect(); tu(() => { const o = { id: 's' + rnd(9), t: 's', k: 'text', x: (r.width / 2 - cam.x) / cam.z - 160, y: (r.height / 2 - cam.y) / cam.z, w: 320, h: 33, fs: 20, text: t.slice(0, 3000), z: oben() }; o.h = passText(o).z.length * 20 * ZH; sel = [put(o).id]; }); }
});
addEventListener('copy', e => { if (!S.id || !sel.length || document.body.classList.contains('home') || e.target.closest?.('input,textarea')) return; kopiere(); e.clipboardData.setData('text/plain', 'AL-Mindmap'); e.preventDefault(); });

/* ---------- Tastatur ---------- */
addEventListener('keydown', e => {
  if (document.body.classList.contains('home') || !S.id || e.target.closest?.('input,textarea,#modal')) return;
  if (praes.an) { if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); praes.geh(1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) praes.geh(-1); else if (e.key === 'Escape') praes.stop(); return; }
  if (!$('modal').classList.contains('hidden')) return;
  if (S.ansicht) { if (e.key === 'Escape') verlauf.zu(); return; }
  const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), M = istMind(), id = sel[0], o = id && lebt(id), knopf = e.target.closest?.('button');
  if (c) { if (k === 'z') { e.preventDefault(); e.shiftKey ? vor() : rueck(); } else if (k === 'y') { e.preventDefault(); vor(); } else if (k === 'd') { e.preventDefault(); kopiere(); fuegeEin(); S.neu(); } else if (k === 'a' && !M) { e.preventDefault(); sel = [...VW.B.keys()].filter(lebt); S.neu(); } else if (k === 's') { e.preventDefault(); alsDatei(); } else if (k === 'x' && sel.length) { kopiere(); navigator.clipboard?.writeText('AL-Mindmap').catch(() => { }); loesche(); } return; }
  if (e.key === ' ' && !knopf) { e.preventDefault(); if (!leer) { leer = true; maleOver(); } return; }
  if (e.key === 'Escape') { if (handId) return handZu(); pinsel = null; mehrere = false; popZu(); sel = []; setTool('sel'); return S.neu(); }
  if (voteAn()) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel.length) { e.preventDefault(); return loesche(); }
  if (!o || (knopf && (e.key === 'Enter' || e.key === 'Tab'))) return;
  if (o.t === 'n') {
    if (e.key === 'Tab') { e.preventDefault(); return astDazu(id); }
    if (e.key === 'Enter') { e.preventDefault(); return astDaneben(id); }
    if (e.key.startsWith('Arrow')) { e.preventDefault(); const b = VW.B.get(id), v = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; let best = null, bd = 1e9; for (const [i, x] of VW.B) if (x.n && i !== id) { const dx = x.n.x - b.n.x, dy = x.n.y - b.n.y, l = dx * v[0] + dy * v[1], q = Math.abs(dx * v[1] + dy * v[0]); if (l > 4 && l + q * 2.2 < bd) { bd = l + q * 2.2; best = i; } } if (best) { sel = [best]; sichtbar(best); S.neu(); } return; }
  } else if (e.key.startsWith('Arrow') && !M) { e.preventDefault(); const d = e.shiftKey ? 20 : 4, v = { ArrowRight: [d, 0], ArrowLeft: [-d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key]; return tu(() => sel.forEach(i => { const a = lebt(i); if (a.x !== undefined) upd(i, { x: a.x + v[0], y: a.y + v[1] }); })); }
  if (e.key === 'F2' || (e.key === 'Enter' && sel.length === 1)) { e.preventDefault(); return bearbeite(id); }
  if (e.key.length === 1 && !e.altKey && sel.length === 1 && ['n', 's'].includes(o.t)) { e.preventDefault(); schreibe(id, { ersetze: e.key }); }
});
addEventListener('keyup', e => { if (e.key === ' ' && leer) { leer = false; maleOver(); } });
addEventListener('blur', () => { leer = false; });
