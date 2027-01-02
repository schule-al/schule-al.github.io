/* AL-Mindmap – Handschrift, Kommentare, wer hat was gemacht, Ideenphase, Verlauf, Tutorial, Lehrpersonen-Ansicht, Poster */

/* ---------- Von Hand schreiben ---------- */
let handId = null, handS = null;
const kannTinte = o => !!o && (o.t === 'n' || (o.t === 's' && o.k !== 'text'));
function hand(id) {
  if (!kannTinte(lebt(id))) return; if (edId) fertig(); popZu(); beginne(); handId = id; sel = [id]; $('hand').classList.remove('hidden'); document.body.classList.add('mit-hand'); maleHand(); sichtbarUeber(id); S.neu();
}
function handZu() { if (!handId) return; const id = handId, o = lebt(id); handId = handS = null; $('hand').classList.add('hidden'); document.body.classList.remove('mit-hand'); if (o?.t === 'n' && id !== 'root' && !o.text && !o.ink?.length && !o.src && !kinder(id).length) { weg(id); sel = []; } beende(); S.neu(); }
function sichtbarUeber(id) { male(); const b = VW.B.get(id), r = stage.getBoundingClientRect(), frei = r.height - $('hand').offsetHeight - 30; if (!b) return; const y = cam.y + (b.y + b.h) * cam.z; if (y > frei - 20) { cam.y -= y - frei + 40; setzCam(); } }
function maleHand() {
  const o = lebt(handId); if (!o) return handZu(); const ink = o.ink || [];
  $('handSv').innerHTML = '<rect width="1000" height="200" fill="#fff"/><path d="M0 60H1000M0 140H1000" stroke="#9db7dc" stroke-width="2"/><path d="M0 20H1000M0 180H1000" stroke="#e4ebf5" stroke-width="2"/>' + `<g fill="none" stroke="#231c33" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${ink.map(s => `<path d="${strichPfad(s)}"/>`).join('')}${handS ? `<path d="${strichPfad(handS)}"/>` : ''}</g>`;
  const k = `<button class="kn" data-k="zur" ${ink.length ? '' : 'disabled'}>${ic('undo-2')} Strich zurück</button><button class="kn" data-k="leer" ${ink.length ? '' : 'disabled'}>${ic('trash-2')} Leeren</button><span class="sp"></span>${o.t === 'n' ? `${o.id !== 'root' ? `<button class="kn" data-k="neben">${ic('list-plus')} Daneben</button>` : ''}<button class="kn" data-k="ast">${ic('corner-down-right')} Neuer Ast</button>` : ''}<button class="gross" data-k="ok">Fertig</button>`; if ($('handK').innerHTML !== k) $('handK').innerHTML = k;
}
{
  const sv = $('handSv'), p = e => { const r = sv.getBoundingClientRect(); return [r1((e.clientX - r.left) / r.width * 1000), r1((e.clientY - r.top) / r.height * 200)]; }; let zeiger = null;
  $('hand').addEventListener('pointerdown', e => e.stopPropagation());
  sv.addEventListener('pointerdown', e => { if (helpAn() || (zeiger !== null && e.pointerType === 'touch')) return; e.preventDefault(); zeiger = e.pointerId; try { sv.setPointerCapture(e.pointerId); } catch (x) { } handS = p(e); maleHand(); });
  sv.addEventListener('pointermove', e => { if (e.pointerId !== zeiger || !handS) return; for (const c of e.getCoalescedEvents?.() || [e]) { const [x, y] = p(c); if (handS.length < 1190 && Math.hypot(x - handS.at(-2), y - handS.at(-1)) > 2) handS.push(clamp(x, 0, 1000), clamp(y, 0, 200)); } maleHand(); });
  const ende = e => { if (e.pointerId !== zeiger) return; zeiger = null; const s = handS; handS = null; const o = lebt(handId); if (s && o) { upd(handId, { ink: [...(o.ink || []), s].slice(0, 300), ...(o.t === 'n' && !o.text ? { text: '' } : {}) }); } maleHand(); };
  sv.addEventListener('pointerup', ende); sv.addEventListener('pointercancel', ende);
  $('handK').onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k, id = handId, o = id && lebt(id); if (!o || helpAn()) return; if (k === 'zur') { upd(id, { ink: o.ink.slice(0, -1) }); maleHand(); } else if (k === 'leer') { upd(id, { ink: undefined }); maleHand(); } else if (k === 'ok') handZu(); else { handZu(); const da = lebt(id) ? id : o.p; const n = tu(() => k === 'ast' ? neuerAst(da) : neuerAst(o.p && lebt(o.p) ? o.p : 'root', {}, lebt(id) ? o : null)); hand(n); } };
}

/* ---------- Links und Notizen ---------- */
const linkAuf = id => { const o = lebt(id); if (istUrl(o?.url)) window.open(o.url, '_blank', 'noopener,noreferrer'); };
function linkFenster(id) {
  const o = lebt(id), d = modal(`<h2>Link</h2><p>Kopiere die Adresse der Internetseite hierhin. Im Ast erscheint ein kleines Zeichen zum Antippen.</p><label class="feld">Adresse<input id="lU" value="${esc(o.url || '')}" placeholder="www.beispiel.ch" autofocus></label><div class="knr"><button class="gross" data-ok>Fertig</button>${o.url ? '<button class="kn rot" data-weg>Link entfernen</button>' : ''}</div>`);
  const ok = () => { let u = d.querySelector('#lU').value.trim(); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u; if (!u) { modalZu(); return tu(() => upd(id, { url: undefined })); } if (!istUrl(u) || !/\.[a-z]{2,}/i.test(u)) return toast('Diese Adresse stimmt noch nicht.'); modalZu(); tu(() => upd(id, { url: u })); };
  d.onclick = e => { if (e.target.closest('[data-ok]')) ok(); else if (e.target.closest('[data-weg]')) { modalZu(); tu(() => upd(id, { url: undefined })); } }; d.querySelector('#lU').onkeydown = e => { if (e.key === 'Enter') ok(); };
}
function notiz(id) {
  const o = lebt(id); if (!o) return; const nurLesen = praes.an;
  const d = modal(`<h2>Notiz</h2><p>${esc(o.text || 'Ast')}</p><textarea class="nt" ${nurLesen ? 'readonly' : 'autofocus'} maxlength="3000" placeholder="Schreibe hier, was hinter diesem Gedanken steckt.">${esc(o.note || '')}</textarea>${nurLesen ? '' : '<div class="knr"><button class="gross" data-zu>Fertig</button></div>'}`, '', () => { const t = d.querySelector('.nt').value; if (!nurLesen && lebt(id) && t !== (o.note || '')) tu(() => upd(id, { note: t.trim() ? t : undefined })); });
}

/* ---------- Personen: wer hat was gemacht ---------- */
let werAn = false;
function person(u) { const p = S.objs.get('u~' + u); if (p && !p.del) return { n: p.text || 'Kind', c: istFarbe(p.col) ? p.col : '#6b6380' }; return u === UID ? { n: Raum.name || 'Ich', c: Raum.farbe } : { n: 'Unbekannt', c: '#6b6380' }; }
function meld() {
  if (!S.id || !Raum.an || !Raum.name || !lebt('meta')) return; const id = 'u~' + UID, ich = lebt(id), andere = [...S.objs.values()].filter(o => o.t === 'u' && !o.del && o.id !== id); let c = ich?.col || Raum.farbe;
  if (andere.some(o => o.col === c && (!ich || o.id < id))) c = LEUTE.find(f => !andere.some(o => o.col === f)) || c;
  Raum.farbe = c; if (!ich || ich.col !== c || ich.text !== Raum.name) put({ id, t: 'u', text: Raum.name, col: c });
}
function maleWer() {
  const b = $('werBar'); b.classList.toggle('hidden', !werAn); if (!werAn) { b.innerHTML = ''; return; } const Z = new Map(); for (const o of (S.ansicht || S.objs).values()) if (!o.del && o.by && inhalt(o) && o.t !== 'c') Z.set(o.by, (Z.get(o.by) || 0) + 1);
  const h = `<b>Wer hat was gemacht?</b>${[...Z].sort((a, b) => b[1] - a[1]).map(([u, n]) => { const p = person(u); return `<span><i style="background:${p.c}"></i>${esc(p.n)}: ${n}</span>`; }).join('') || '<span>Noch keine Beiträge</span>'}<button class="ib d" data-w aria-label="Schliessen">${ic('x')}</button>`; if (b._h !== h) b.innerHTML = b._h = h;
}
$('werBar').addEventListener('pointerdown', e => e.stopPropagation()); $('werBar').onclick = e => { if (e.target.closest('[data-w]')) { werAn = false; $('werBar')._h = ''; maleWer(); S.neu(); } };

/* ---------- Kommentare ---------- */
let komZ = null;
const kommVon = id => [...S.objs.values()].filter(o => o.t === 'k' && !o.del && (!id || o.ref === id) && lebt(o.ref)).sort((a, b) => (a.ts || 0) - (b.ts || 0));
const wort = o => (o?.text || '').trim().slice(0, 60) || { n: 'Ast', i: 'Bild', g: 'Symbol', h: 'Diagramm', c: 'Pfeil', x: 'Verbindung', p: 'Zeichnung', s: 'Form' }[o?.t] || '';
const komListe = id => { const L = kommVon(id); return L.length ? L.map(k => { const p = person(k.by); return `<li class="${k.ok ? 'ok' : ''}"><div><i style="background:${p.c}"></i><b>${esc(p.n)}</b><span>${k.ts ? datum(k.ts) : ''}</span></div>${id ? '' : `<button class="zu2" data-hin="${k.ref}">zu «${esc(wort(lebt(k.ref)))}»</button>`}<p>${esc(k.text)}</p><button class="kn" data-ok="${k.id}">${ic(k.ok ? 'rotate-ccw' : 'check', 16)} ${k.ok ? 'Wieder öffnen' : 'Erledigt'}</button>${k.by === UID ? `<button class="kn" data-weg="${k.id}">${ic('trash-2', 16)} Löschen</button>` : ''}</li>`; }).join('') : '<li class="leer">Noch keine Kommentare.</li>'; };
function kommentare(id) {
  const d = modal(`<h2>Kommentare</h2><p>${id ? 'zu «' + esc(wort(lebt(id))) + '»' : 'Alle Kommentare in diesem Projekt'}</p><ul class="kom-l" id="komL"></ul>${id ? `<div class="chips">${['Gefällt mir', 'Das verstehe ich nicht', 'Hast du ein Beispiel?', 'Stimmt das?'].map(t => `<button class="kn" data-chip="${t}">${t}</button>`).join('')}</div><form class="komf"><input maxlength="500" placeholder="Kommentar schreiben" autofocus><button class="gross">Senden</button></form>` : ''}`, '', () => { komZ = null; });
  komZ = { id, h: '' }; maleKom(); const neu = t => { t = t.trim(); if (t && lebt(id)) { put({ id: 'k' + rnd(9), t: 'k', ref: id, text: t, by: UID, ts: Date.now() }); maleKom(); d.querySelector('#komL').scrollTop = 1e6; } };
  if (id) d.querySelector('.komf').onsubmit = e => { e.preventDefault(); const i = e.target.querySelector('input'); neu(i.value); i.value = ''; i.focus(); };
  d.onclick = e => { const q = s => e.target.closest(`[data-${s}]`)?.dataset[s]; if (q('chip')) neu(q('chip')); else if (q('ok')) { const k = lebt(q('ok')); if (k) put({ ...k, ok: k.ok ? undefined : 1 }); maleKom(); } else if (q('weg')) { weg(q('weg')); maleKom(); } else if (q('hin')) { const z = q('hin'); modalZu(); sel = [z]; S.neu(); male(); sichtbar(z); } };
}
function maleKom() { const l = $('komL'); if (!komZ || !l) return; const h = komListe(komZ.id); if (h !== komZ.h) { l.innerHTML = h; komZ.h = h; } }

/* ---------- Stille Ideenphase ---------- */
function stillStart() { if (stillAn(S.objs)) return toast('Die Ideenphase läuft schon.'); const d = modal(`<h2>Stille Ideenphase</h2><p>Zuerst sammelt jedes Kind für sich. Neue Ideen der anderen bleiben verdeckt und erscheinen am Schluss alle gleichzeitig. Wie viele Minuten?</p><div class="seg" style="font-size:22px">${[1, 2, 3, 5, 8, 10].map(n => `<button data-n="${n}">${n}</button>`).join('')}</div>`); d.onclick = e => { const n = +e.target.closest('[data-n]')?.dataset.n; if (n) { modalZu(); put(stillObj(n)); maleStill(); } }; }
const stillObj = min => ({ id: 'still', t: 'm', on: 1, r: Date.now() % 1000000, ende: Date.now() + min * 60000 });
let stillWar = false;
const uhr = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function maleStill() {
  const s = S.id && stillAn(S.objs), b = $('stillBar'); b.classList.toggle('hidden', !s || praes.an);
  if (s) { const n = [...S.objs.values()].filter(o => !o.del && inhalt(o) && o.sr === s.r && o.by !== UID).length; if (!b.firstChild) b.innerHTML = `${ic('eye-off')}<span>Stille Ideenphase</span><b></b><em></em><button>Aufdecken</button>`; b.querySelector('b').textContent = uhr(s.ende - Date.now()); b.querySelector('em').textContent = n === 1 ? '1 Idee von anderen verdeckt' : n + ' Ideen von anderen verdeckt'; }
  if (stillWar && !s && S.id) { S.neu(); toast('Alle Ideen sind aufgedeckt.'); if (!edId && !handId) setTimeout(() => allesZeigen(true), 100); } stillWar = !!s;
}
$('stillBar').addEventListener('pointerdown', e => e.stopPropagation()); $('stillBar').onclick = e => { if (e.target.tagName === 'BUTTON' && lebt('still')) { put({ ...lebt('still'), on: 0 }); maleStill(); } };

/* ---------- Verlauf als Zeitleiste ---------- */
const verlauf = {
  an: false, E: [], i: 0, kette: Promise.resolve(), src: new Map(), lauf: 0,
  schlank(l) { return l.map(o => { if (!o.src) return o; const k = o.src.length + o.src.slice(-60); if (this.src.get(o.id) === k) return { ...o, src: undefined, gleich: 1 }; this.src.set(o.id, k); return o; }); },
  nur: o => !['k', 'u', 'v'].includes(o.t) && o.id !== 'still' && o.id !== 'vote',
  lade(id) { return DB.tu('verlauf', 'readonly', s => s.index('d').getAll(IDBKeyRange.only(id))); },
  spiel(M, e) { for (const o of e.o) { const a = M.get(o.id); M.set(o.id, o.gleich ? { ...o, src: a?.src } : o); } return M; },
  basis() {
    const id = S.id, O = [...S.objs.values()].filter(this.nur); this.src.clear(); S.log.clear();
    this.kette = this.kette.then(async () => {
      let E = await this.lade(id);
      if (E.length > 1000) { const h = E.slice(0, 600), M = h.reduce((m, e) => this.spiel(m, e), new Map()), ts = h.at(-1).ts; await DB.tu('verlauf', 'readwrite', s => { const q = s.index('d').openKeyCursor(IDBKeyRange.only(id)); let n = 0; q.onsuccess = () => { const c = q.result; if (c && n++ < 600) { s.delete(c.primaryKey); c.continue(); } }; return q; }); const rest = E.slice(600); await DB.tu('verlauf', 'readwrite', s => { const q = s.index('d').openKeyCursor(IDBKeyRange.only(id)); q.onsuccess = () => { const c = q.result; if (c) { s.delete(c.primaryKey); c.continue(); } }; s.add({ d: id, ts, o: [...M.values()] }); let r; for (const e of rest) r = s.add(e); return r; }); E = [{ o: [...M.values()] }, ...rest]; }
      const M = E.reduce((m, e) => this.spiel(m, e), new Map()), neu = O.filter(o => { const a = M.get(o.id); return !a || a.v[0] !== o.v[0] || a.v[1] !== o.v[1]; });
      if (neu.length) await DB.tu('verlauf', 'readwrite', s => s.add({ d: id, ts: Date.now(), o: this.schlank(neu) }));
    }).catch(() => { });
  },
  schreib() { if (!S.id || !S.log.size) return this.kette; const id = S.id, l = [...S.log.values()].filter(this.nur); S.log.clear(); if (l.length) this.kette = this.kette.then(() => DB.tu('verlauf', 'readwrite', s => s.add({ d: id, ts: Date.now(), o: this.schlank(l) }))).catch(() => { }); return this.kette; },
  async auf() {
    if (handId) handZu(); await this.schreib(); this.E = await this.lade(S.id); if (this.E.length < 2) return toast('Hier gibt es noch keinen Verlauf. Arbeite zuerst etwas weiter.');
    this.an = true; sel = []; document.body.classList.add('zeitreise'); this.i = this.E.length - 1; const b = $('zeitBar'); b.classList.remove('hidden');
    b.innerHTML = `<button class="ib" data-v="los" aria-label="Abspielen">${ic('play')}</button><input type="range" min="0" max="${this.E.length - 1}" value="${this.i}" aria-label="Zeitpunkt"><span></span><button class="zk" data-v="hol">Diese Fassung zurückholen</button><button class="ib" data-v="zu" aria-label="Schliessen">${ic('x')}</button>`;
    b.querySelector('input').oninput = e => { clearInterval(this.lauf); this.zeig(+e.target.value); }; this.zeig(this.i);
  },
  stand(i) { return this.E.slice(0, i + 1).reduce((m, e) => this.spiel(m, e), new Map()); },
  zeig(i) { this.i = i; S.ansicht = this.stand(i); const b = $('zeitBar'); b.querySelector('input').value = i; b.querySelector('span').textContent = datum(this.E[i].ts); b.querySelector('.zk').disabled = i === this.E.length - 1; allesZeigen(); S.neu(); },
  zu() { if (!this.an) return; clearInterval(this.lauf); this.an = false; S.ansicht = null; this.E = []; document.body.classList.remove('zeitreise'); $('zeitBar').classList.add('hidden'); S.neu(); setTimeout(() => S.id && allesZeigen(), 40); },
  hol() { const M = this.stand(this.i); this.zu(); beginne(); S.zur = true; for (const [id, o] of M) { const c = lebt(id); if (!o.del && this.nur(o) && (!c || JSON.stringify({ ...c, v: 0 }) !== JSON.stringify({ ...o, v: 0 }))) { const q = { ...o }; delete q.gleich; put(q); } } for (const o of [...S.objs.values()]) if (!o.del && this.nur(o) && (!M.has(o.id) || M.get(o.id).del)) weg(o.id); S.zur = false; beende(); toast('Die frühere Fassung ist zurück. Mit «Rückgängig» machst du das ungeschehen.'); }
};
$('zeitBar').addEventListener('pointerdown', e => e.stopPropagation());
$('zeitBar').onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (v === 'zu') verlauf.zu(); else if (v === 'hol') verlauf.hol(); else if (v === 'los') { clearInterval(verlauf.lauf); let i = verlauf.i >= verlauf.E.length - 1 ? 0 : verlauf.i; verlauf.zeig(i); verlauf.lauf = setInterval(() => { if (!verlauf.an || ++i >= verlauf.E.length) return clearInterval(verlauf.lauf); verlauf.zeig(i); }, clamp(12000 / verlauf.E.length, 120, 900)); } };

/* ---------- Menü «Mehr» ---------- */
$('bMehr').onclick = () => {
  if (helpAn()) return; if (edId) fertig(); const M = typ(), k = kommVon(null).filter(x => !x.ok).length, z = (v, i, t, an) => `<button data-v="${v}" class="${an ? 'an' : ''}">${ic(i)}${t}</button>`;
  pop($('bMehr'), `<div class="pl">${M !== 'info' ? z('vote', 'vote', 'Abstimmen', voteDa()?.on) + z('still', 'eye-off', 'Stille Ideenphase') + z('kom', 'message-square', `Kommentare${k ? ` (${k})` : ''}`) + z('wer', 'users', 'Wer hat was gemacht?', werAn) : ''}${z('zeit', 'history', 'Verlauf')}${M === 'mind' ? z('farbe', 'palette', 'Farbthema') : ''}${z('vorl', 'bookmark-plus', 'Als eigene Vorlage speichern')}</div>`, v => {
    popZu(); ({ vote: abstimmen, still: stillStart, kom: () => kommentare(null), wer: () => { werAn = !werAn; $('werBar')._h = ''; maleWer(); S.neu(); }, zeit: () => verlauf.auf(), farbe: farbthema, vorl: alsVorlage })[v]?.();
  });
};
function farbthema() { const d = modal(`<h2>Farbthema</h2><p>Färbt die ganze Mindmap um. Das sehen alle im Raum.</p><div class="thg">${Object.entries(THEMEN).map(([k, t]) => `<button data-t="${k}" class="${(metaVon(S.objs).th || 'bunt') === k ? 'an' : ''}"><span><i style="background:${t[1]}"></i>${t[2].slice(0, 5).map(c => `<i style="background:${c}"></i>`).join('')}</span>${t[0]}</button>`).join('')}</div>`); d.onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if (t) { tu(() => upd('meta', { th: t })); modalZu(); } }; }
const reineObjs = () => [...S.objs.values()].filter(o => !o.del && verlauf.nur(o)).map(o => { const q = { ...o }; delete q.by; delete q.sr; if (q.id === 'meta') delete q.did; return q; });
function alsVorlage() {
  const d = modal(`<h2>Eigene Vorlage</h2><p>Speichert dieses Projekt als Vorlage auf diesem Gerät. Sie erscheint danach bei «${BEREICHE[typ()].name}» zuoberst. Als Datei kannst du sie auch anderen geben: Wer sie öffnet, beginnt ein eigenes Projekt.</p><label class="feld">Name der Vorlage<input id="vN" maxlength="40" value="${esc(titelVon(S.objs))}" autofocus></label><div class="knr"><button class="gross" data-s>Speichern</button><button class="kn" data-d>${ic('save')} Als Datei weitergeben</button></div>`);
  d.onclick = async e => { const n = d.querySelector('#vN').value.trim() || 'Vorlage'; if (e.target.closest('[data-s]')) { await DB.tu('vorlagen', 'readwrite', s => s.put({ id: 'v' + rnd(10), name: n, typ: typ(), objs: reineObjs() })); modalZu(); toast('Vorlage gespeichert.'); } else if (e.target.closest('[data-d]')) { lade(new Blob([JSON.stringify({ format: 'al-mindmap', version: 1, vorlage: 1, typ: typ(), title: n, objs: reineObjs() })], { type: 'application/json' }), 'Vorlage ' + dName() + '.almap'); modalZu(); } };
}
function sichtSetz(w) { SICHT[w] = !SICHT[w]; ls.set(w, SICHT[w] ? '1' : '0'); document.body.classList.toggle(w === 'gross' ? 'grs' : w, SICHT[w]); }
for (const w of ['kontrast', 'gross']) { SICHT[w] = ls.get(w) === '1'; document.body.classList.toggle(w === 'gross' ? 'grs' : w, SICHT[w]); }

/* ---------- Drucken ---------- */
function druckFenster() {
  const d = modal(`<h2>PDF und Drucken</h2><p>Drucke das PDF danach in Originalgrösse (100 %).</p><div class="pl gr">${[['a4', 'A4', 'ein Blatt'], ['a3', 'A3', 'ein Blatt, für einen A3-Drucker'], ['p3', 'Poster A3', '2 Blätter A4 zum Zusammenkleben'], ['p2', 'Poster A2', '4 Blätter A4 zum Zusammenkleben'], ['p1', 'Poster A1', '8 Blätter A4 zum Zusammenkleben']].map(([k, n, t]) => `<button data-f="${k}">${ic(k[0] === 'p' ? 'layout-grid' : 'file-text')}<span><b>${n}</b><br><small>${t}</small></span></button>`).join('')}</div>`);
  d.onclick = async e => { const f = e.target.closest('[data-f]')?.dataset.f; if (!f) return; modalZu(); toast('Einen Moment …'); try { lade(await alsPdf(f), dName() + (f === 'a4' ? '' : ' ' + { a3: 'A3', p3: 'Poster A3', p2: 'Poster A2', p1: 'Poster A1' }[f]) + '.pdf'); toast('Gespeichert.'); } catch (x) { toast('Das hat nicht geklappt. Versuche es nochmals.'); } };
}
async function alsPdf(f = 'a4') {
  const c = await alsCanvas({ a4: 3400, a3: 4000, p3: 4800, p2: 6000, p1: 7600 }[f]), j = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .92))).arrayBuffer()), q = c.width > c.height, A = [595.28, 841.89], G = f === 'a3' ? [841.89, 1190.55] : A;
  const [sp, ze, quer] = f === 'p3' ? q ? [2, 1, 0] : [1, 2, 1] : f === 'p2' ? [2, 2, q] : f === 'p1' ? q ? [4, 2, 0] : [2, 4, 1] : [1, 1, q], [PW, PH] = quer ? [G[1], G[0]] : G, n = sp * ze, m = n > 1 ? 28 : typ() === 'info' ? 0 : 24, uw = PW - 2 * m, uh = PH - 2 * m, k = Math.min(sp * uw / c.width, ze * uh / c.height), w = c.width * k, h = c.height * k, ox = (sp * uw - w) / 2, oy = (ze * uh - h) / 2;
  const T = [], off = []; let len = 0; const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; T.push(b); len += b.length; }, obj = (i, s) => { off[i] = len; add(`${i} 0 obj\n${s}`); }, F = v => v.toFixed(2);
  add('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); obj(2, `<</Type/Pages/Kids[${Array.from({ length: n }, (_, i) => 5 + i * 2 + ' 0 R').join(' ')}]/Count ${n}>>\nendobj\n`); obj(3, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>\nendobj\n');
  obj(4, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`); add(j); add('\nendstream\nendobj\n');
  for (let i = 0; i < n; i++) { const s0 = i % sp, z = Math.floor(i / sp); let s = `q ${F(m)} ${F(m)} ${F(uw)} ${F(uh)} re W n ${F(w)} 0 0 ${F(h)} ${F(m + ox - s0 * uw)} ${F(m + oy - (ze - 1 - z) * uh)} cm /B Do Q`; if (n > 1) s += ` 0.7 G 0.5 w ${F(m)} ${F(m)} ${F(uw)} ${F(uh)} re S BT /H 8 Tf 0.4 g ${F(m)} ${F(m - 14)} Td (Blatt ${i + 1} von ${n}: Reihe ${z + 1}, Spalte ${s0 + 1}. Am Rahmen schneiden.) Tj ET`; obj(5 + i * 2, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${F(PW)} ${F(PH)}]/Resources<</XObject<</B 4 0 R>>/Font<</H 3 0 R>>>>/Contents ${6 + i * 2} 0 R>>\nendobj\n`); obj(6 + i * 2, `<</Length ${s.length}>>\nstream\n${s}\nendstream\nendobj\n`); }
  const x = len, N = 5 + n * 2; add(`xref\n0 ${N}\n0000000000 65535 f \n${off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(T, { type: 'application/pdf' });
}

/* ---------- Tutorial: fünf Schritte für jeden Bereich ---------- */
const viele = f => [...S.objs.values()].filter(o => !o.del && inhalt(o) && f(o)), ruhig = () => !edId && !handId && !akt && !S.cap;
const wzK = t => $('tools').querySelector(`[data-t=${t}]`), einK = id => itemsG.querySelector(`[data-id="${id}"]`), ctxB = c => $('ctx').querySelector(`[data-c=${c}]`);
const merkFeld = (...f) => ({ v: () => JSON.stringify(viele(() => true).map(o => [o.id, f.map(k => o[k] ?? null)])), ok: m => { const a = new Map(JSON.parse(m).map(([i, w]) => [i, JSON.stringify(w)])); return ruhig() && viele(() => true).some(o => a.has(o.id) && a.get(o.id) !== JSON.stringify(f.map(k => o[k] ?? null))); } });
const mehrVon = f => ({ v: () => String(viele(f).length), ok: m => ruhig() && viele(f).length > +m });
const TUT = {
  mind: { titel: 'Meine erste Mindmap', f: () => mind('klassisch', ['Mein Thema', ['Ast 1', 'Ast 2']]), ende: 'Probiere auch «Liste» und «Anordnen» in der Werkzeugleiste.', st: [
    { t: 'Dein Thema', x: 'Tippe doppelt auf «Mein Thema» und schreibe, worum es geht. Schliesse mit Enter ab.', ok: () => ruhig() && lebt('root').text !== 'Mein Thema' && (lebt('root').text || lebt('root').ink), z: () => einK('root') },
    { t: 'Ein neuer Ast', x: 'Tippe das Thema an und dann auf ein grünes Plus. Schreibe deinen ersten Gedanken.', ...mehrVon(o => o.t === 'n' && (o.text || o.ink)), z: () => overG.querySelector('[data-hd^=neu]') || einK('root') },
    { t: 'Gedanken weiterführen', x: 'Tippe einen Ast an und hänge mit dem grünen Plus einen weiteren Gedanken daran.', ok: () => ruhig() && viele(o => o.p && o.p !== 'root' && (o.text || o.ink)).length > 0, z: () => overG.querySelector('[data-hd=neu]') },
    { t: 'Farbe', x: 'Wähle einen Ast aus und gib ihm mit «Farbe» eine neue Farbe.', ...merkFeld('col'), z: () => ctxB('acol') },
    { t: 'Umordnen', x: 'Ziehe einen Ast auf einen anderen oder auf die andere Seite.', ...merkFeld('p', 'side', 'o'), z: () => null }] },
  dia: { titel: 'Mein erstes Diagramm', f: () => board('dia', [F('s1', 'oval', 0, 0, 200, 70, 'Start', { fill: '#dcf5ea', stroke: '#16935f' })]), ende: 'Mit «Pfeil» links verbindest du auch Formen, die weit auseinander liegen.', st: [
    { t: 'Beschriften', x: 'Tippe doppelt auf «Start» und schreibe, womit dein Ablauf beginnt. Tippe danach auf die leere Fläche.', ok: () => ruhig() && lebt('s1') && lebt('s1').text !== 'Start' && !!(lebt('s1').text || lebt('s1').ink), z: () => einK('s1') },
    { t: 'Weiterbauen', x: 'Tippe die Form an und dann auf einen grünen Pfeil. So entsteht der nächste Schritt.', ...mehrVon(o => o.t === 'c'), z: () => overG.querySelector('[data-hd=pf-s]') || einK('s1') },
    { t: 'Eine andere Form', x: 'Wähle links «Formen», dann zum Beispiel «Entscheidung», und tippe auf eine freie Stelle.', ...mehrVon(o => o.t === 's'), z: () => tool === 'form' ? null : wzK('form') },
    { t: 'Verbinden', x: 'Wähle links «Pfeil». Drücke auf eine Form und ziehe zu einer anderen.', ...mehrVon(o => o.t === 'c'), z: () => tool === 'linie' ? null : wzK('linie') },
    { t: 'Farbe', x: 'Tippe eine Form an und ändere mit «Füllung» ihre Farbe.', ...merkFeld('fill'), z: () => ctxB('fill') }] },
  white: { titel: 'Mein erstes Whiteboard', f: () => board('white', []), ende: 'Lade mit «Zusammen» andere ein, dann arbeitet ihr gleichzeitig auf dieser Fläche.', st: [
    { t: 'Ein Zettel', x: 'Wähle links «Zettel», tippe auf die Fläche und schreibe eine Idee. Tippe danach daneben.', ...mehrVon(o => o.k === 'notiz' && (o.text || o.ink)), z: () => tool === 'notiz' ? null : wzK('notiz') },
    { t: 'Verschieben', x: 'Ziehe deinen Zettel an eine andere Stelle.', ...merkFeld('x', 'y'), z: () => { const o = viele(o => o.k === 'notiz')[0]; return o && einK(o.id); } },
    { t: 'Zeichnen', x: 'Wähle links «Stift» und zeichne etwas neben den Zettel.', ...mehrVon(o => o.t === 'p' || (o.t === 's' && o.k !== 'notiz')), z: () => tool === 'stift' ? null : wzK('stift') },
    { t: 'Radieren', x: 'Wähle links «Radierer» und fahre über einen Strich.', v: () => String(viele(o => o.t === 'p').length), ok: m => ruhig() && (+m === 0 || viele(o => o.t === 'p').length < +m), z: () => tool === 'radierer' ? null : wzK('radierer') },
    { t: 'Farbe', x: 'Wähle links «Auswahl», tippe den Zettel an und ändere mit «Füllung» die Farbe.', ...merkFeld('fill'), z: () => ctxB('fill') || (tool === 'sel' ? null : wzK('sel')) }] },
  info: { titel: 'Meine erste Infografik', f: () => board('info', [T('t', 60, 60, 674, 66, 'Mein Titel', 40, { al: 'middle', tc: '#1f4fa6' }), { id: 'c1', t: 'h', kind: 'balken', x: 80, y: 480, w: 634, h: 320, text: 'Meine Zahlen', data: [{ l: 'A', w: 4, c: PAL[0] }, { l: 'B', w: 7, c: PAL[2] }, { l: 'C', w: 3, c: PAL[5] }], z: 900 }], { page: 'hoch', col: '#ffffff' }), ende: 'Unter «Sichern» machst du daraus ein Bild, ein PDF oder ein Poster.', st: [
    { t: 'Der Titel', x: 'Tippe doppelt auf «Mein Titel» und schreibe dein Thema. Tippe danach daneben.', ok: () => ruhig() && lebt('t') && lebt('t').text !== 'Mein Titel' && !!lebt('t').text, z: () => einK('t') },
    { t: 'Deine Zahlen', x: 'Tippe doppelt auf das Diagramm, ändere Namen und Zahlen und tippe auf «Fertig».', v: () => JSON.stringify(lebt('c1')?.data), ok: m => $('modal').classList.contains('hidden') && JSON.stringify(lebt('c1')?.data) !== m, z: () => einK('c1') },
    { t: 'Ein Symbol', x: 'Wähle links «Symbol», such dir ein Bild aus und tippe auf das Blatt.', ...mehrVon(o => o.t === 'g'), z: () => tool === 'symbol' ? null : wzK('symbol') },
    { t: 'Grösse', x: 'Ziehe an einem runden Punkt in der Ecke, um das Symbol grösser zu machen.', ...merkFeld('w', 'h'), z: () => overG.querySelector('[data-hd=g-se]') },
    { t: 'Text dazu', x: 'Wähle links «Text», tippe unter das Symbol und schreibe eine kurze Erklärung.', ...mehrVon(o => o.k === 'text' && o.text), z: () => tool === 'text' ? null : wzK('text') }] }
};
const tutorial = {
  an: false, i: 0, m: null, st: [], ende: '',
  start(t = 'mind') { const Q = TUT[t], D = ausVorlage(Q.f(), Q.titel); neuLeer(); S.id = 'd' + rnd(12); D.get('meta').did = S.id; S.objs = D; S.lam = 1; insWerk(); sichere(true); this.st = Q.st; this.ende = Q.ende; this.an = true; this.i = 0; this.setz(); },
  setz() { const s = this.st[this.i], b = $('tut'); this.m = s?.v ? s.v() : null; b.classList.remove('hidden'); b.innerHTML = s ? `<div class="tp">${this.st.map((_, i) => `<i class="${i < this.i ? 'f' : i === this.i ? 'j' : ''}"></i>`).join('')}</div><h3>${s.t}</h3><p>${s.x}</p><button class="zu2" data-e>Tutorial beenden</button>` : `<h3>Geschafft</h3><p>${this.ende} Mit «Profi» kommen noch mehr Werkzeuge dazu.</p><button class="gross" data-e>Weiterarbeiten</button>`; this.ring(); },
  pruef() { if (!this.an) return; const s = this.st[this.i]; if (!s) return; if (s.ok(this.m)) { this.i++; this.setz(); } this.ring(); },
  ring() { const s = this.an && this.st[this.i], e = s && !edId && !akt?.los && $('modal').classList.contains('hidden') && $('pop').classList.contains('hidden') ? s.z() : null, r = e?.getBoundingClientRect(), R = $('ring'); R.classList.toggle('hidden', !r || !r.width); if (r) Object.assign(R.style, { left: r.left - 7 + 'px', top: r.top - 7 + 'px', width: r.width + 14 + 'px', height: r.height + 14 + 'px' }); },
  stop() { this.an = false; $('tut').classList.add('hidden'); $('ring').classList.add('hidden'); }
};
$('tut').addEventListener('pointerdown', e => e.stopPropagation()); $('tut').onclick = e => { if (e.target.closest('[data-e]')) tutorial.stop(); };
$('bTut').onclick = () => { if (helpAn()) return; const d = modal(`<h2>Was möchtest du lernen?</h2><p>Jede Einführung hat fünf kleine Schritte.</p><div class="pl gr">${Object.entries(BEREICHE).map(([k, b]) => `<button data-t="${k}"><i style="width:18px;height:18px;border-radius:6px;background:${b.col}"></i><span><b>${b.name}</b><br><small>${b.info}</small></span></button>`).join('')}</div>`); d.onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if (t) { modalZu(); tutorial.start(t); } }; };

/* ---------- Lehrpersonen-Ansicht: alle Gruppen auf einen Blick ---------- */
const putD = (D, o) => { o = { ...o, v: [++D.lam, SID] }; D.objs.set(o.id, o); D.raus.set(o.id, o); D.neu(); };
const klasse = {
  G: [], an: false,
  async auf() { this.zu(); S.id = null; document.body.className = 'klasse' + (SICHT.kontrast ? ' kontrast' : ''); document.title = 'Lehrperson – AL-Mindmap'; this.an = true; const s = await DB.extra('klasse').catch(() => null); if (!s?.l?.length) return this.formular(); for (const g of s.l) this.dazu(g, await DB.hole(g.id || '-').catch(() => null)); this.male(); },
  dazu(g, p) {
    const D = leerDoc(), e = { id: g.id || null, code: g.code, name: g.name, D, R: new RaumV(D), neu: true, wann: p?.updated || 0 }; if (p) mische(p.objs, D); D.raus.clear(); D.log.clear();
    D.neu = fremd => { e.neu = true; e.sp = true; if (fremd) e.wann = Date.now(); D.log.clear(); const M = D.objs.get('meta'); if (!e.id && M && !M.del && istId(M.did)) { e.id = M.did; this.merke(); } }; e.R.lehr = 1; e.R.wechsel = () => { e.neu = true; }; this.G.push(e); e.R.start(g.code); return e;
  },
  merke() { return DB.extra('klasse', { l: this.G.map(({ id, code, name }) => ({ id, code, name })) }); },
  speichere() { return Promise.all(this.G.filter(e => e.sp && e.id && e.D.objs.get('meta')).map(e => { e.sp = false; return DB.lege({ format: 'al-mindmap', version: 1, id: e.id, title: titelVon(e.D.objs), typ: metaVon(e.D.objs).typ, code: e.code, kl: 1, updated: e.wann || Date.now(), objs: [...e.D.objs.values()] }); })).catch(() => { }); },
  zu() { if (!this.an) return; this.an = false; const p = this.speichere(); this.G.forEach(e => e.R.stop()); this.G = []; return p; },
  async formular() {
    const V = await DB.tu('vorlagen', 'readonly', s => s.getAll()).catch(() => []), T = ['mind', 'dia', 'white'];
    $('klasseIn').innerHTML = `<h1>Räume für die ganze Klasse</h1><p class="lead">Du öffnest für jede Gruppe einen eigenen Raum mit derselben Vorlage und siehst danach alle auf einen Blick. Die Kinder wählen «Raum betreten» und geben den Code ihrer Gruppe ein.</p><form class="kform" autocomplete="off"><label class="feld">Dein Name, so wie ihn die Kinder sehen<input id="kN" maxlength="16" value="${esc(Raum.name)}"></label><label class="feld">Anzahl Gruppen (1 bis 25)<input id="kZ" type="number" min="1" max="25" value="6"></label><label class="feld">Vorlage<select id="kV">${V.filter(v => T.includes(v.typ)).length ? `<optgroup label="Eigene Vorlagen">${V.map((v, i) => T.includes(v.typ) ? `<option value="e:${i}">${esc(v.name)}</option>` : '').join('')}</optgroup>` : ''}${T.map(t => `<optgroup label="${BEREICHE[t].name}">${VORLAGEN[t].map((v, i) => `<option value="${t}:${i}">${BEREICHE[t].name}: ${v.name}</option>`).join('')}</optgroup>`).join('')}</select></label><div class="knr"><button class="gross">Räume öffnen</button><button type="button" class="kn" id="kC">${ic('log-in')} Bestehenden Raum hinzufügen</button></div></form>`;
    $('klasseIn').querySelector('form').onsubmit = async e => { e.preventDefault(); if (!nimmName($('kN').value)) return toast('Schreibe zuerst deinen Namen.'); const n = clamp(Math.round(+$('kZ').value) || 1, 1, 25), [a, i] = $('kV').value.split(':'), v = a === 'e' ? V[+i] : VORLAGEN[a][+i]; for (let k = 1; k <= n; k++) { const id = 'd' + rnd(12), M = ausVorlage(a === 'e' ? v.objs.map(pruefe).filter(o => o && o.id !== 'title') : v.f(), v.name === 'Leer' ? BEREICHE[a].neu : v.name); M.get('meta').did = id; const g = this.dazu({ id, code: Raum.neuerCode(), name: 'Gruppe ' + k }, { objs: [...M.values()], updated: 0 }); g.sp = true; } await this.merke(); await this.speichere(); this.male(); };
    $('kC').onclick = () => { if (!nimmName($('kN').value)) return toast('Schreibe zuerst deinen Namen.'); this.code(); };
  },
  code() { const d = modal(`<h2>Raum hinzufügen</h2><p>Gib den Code eines Raums ein, der schon offen ist.</p><label class="feld">Code<input id="kc" maxlength="7" autofocus style="text-transform:uppercase"></label><div class="knr"><button class="gross" data-ok>Hinzufügen</button></div>`); const ok = () => { const c = d.querySelector('#kc').value.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[1L]/g, 'I'); if (c.length !== 6) return toast('Der Code hat 6 Zeichen.'); modalZu(); if (this.G.some(e => e.code === c)) return; this.dazu({ id: null, code: c, name: 'Gruppe ' + (this.G.length + 1) }); this.merke(); this.male(); }; d.onclick = e => { if (e.target.closest('[data-ok]')) ok(); }; d.querySelector('#kc').onkeydown = e => { if (e.key === 'Enter') ok(); }; },
  male() {
    $('klasseIn').innerHTML = `<div class="mkopf"><h1>Alle Gruppen</h1><span id="kNetz"></span><span class="sp"></span><button class="kn" data-a="codes">${ic('presentation')} Codes zeigen</button><button class="kn" data-a="still">${ic('eye-off')} Stille Ideenphase für alle</button><button class="kn" data-a="plus">${ic('plus')} Raum</button><button class="kn rot" data-a="ende">Beenden</button></div><div class="kgrid">${this.G.map((g, i) => `<article class="kg" data-g="${i}"><button class="kb0" data-auf="${i}" aria-label="${esc(g.name)} öffnen"></button><div class="kt"><input value="${esc(g.name)}" maxlength="24" aria-label="Name der Gruppe"><b>${g.code}</b></div><div class="kl"></div></article>`).join('')}</div>`; this.G.forEach(g => { g.neu = true; }); this.frisch();
  },
  frisch() {
    if (!this.an || !this.G.length) return; const n = $('kNetz'); if (n) n.innerHTML = `<i class="pt ${Net.up() ? 'gut' : ''}"></i>${Net.up() ? 'Verbunden' : 'Verbindung wird gesucht'}`;
    this.G.forEach((g, i) => { if (!g.neu && takt % 100) return; g.neu = false; const a = $('klasseIn').querySelector(`[data-g="${i}"]`); if (!a) return; const D = g.D.objs, s = stillAn(D), v = D.get('meta') ? svgVon(D, { alles: true }).svg.replace(/ width="[\d.]+" height="[\d.]+">/, ' preserveAspectRatio="xMidYMid meet">') : '<span>Wartet auf den Raum</span>', b = a.querySelector('.kb0'); if (g.svg !== v) { b.innerHTML = v; g.svg = v; } const L = [...g.R.leute.values()].filter(p => !p.l), m = g.wann ? Math.floor((Date.now() - g.wann) / 60000) : null; a.querySelector('.kl').innerHTML = (L.map(p => `<span><i style="background:${p.c}"></i>${esc(p.n)}</span>`).join('') || '<em>Niemand im Raum</em>') + `<em class="r">${s ? 'Ideenphase ' + uhr(s.ende - Date.now()) : m === null ? '' : m < 1 ? 'gerade aktiv' : m < 600 ? `vor ${m} Min. geändert` : ''}</em>`; if (s) g.neu = true; });
  },
  async oeffneG(i) { const g = this.G[i]; if (!g?.id) return toast('Dieser Raum antwortet noch nicht.'); g.sp = true; await this.zu(); const p = await DB.hole(g.id); if (!p) return this.auf(); oeffne(p); S.kl = 1; Raum.lehr = 1; raumAuf(g.code, true); toast(g.name + ': Du arbeitest jetzt mit. Über das Logo oben links kommst du zurück.'); }
};
$('klasseIn').addEventListener('click', e => {
  if (helpAn()) return; const o = e.target.closest('[data-auf]')?.dataset.auf, a = e.target.closest('[data-a]')?.dataset.a; if (o !== undefined) return klasse.oeffneG(+o);
  if (a === 'plus') klasse.code(); else if (a === 'codes') modal(`<h2>Codes der Gruppen</h2><div class="codes">${klasse.G.map(g => `<div><span>${esc(g.name)}</span><b>${g.code}</b></div>`).join('')}</div>`, 'riesig');
  else if (a === 'still') { const d = modal(`<h2>Stille Ideenphase für alle</h2><p>In jeder Gruppe sammelt zuerst jedes Kind für sich. Am Schluss erscheinen alle Ideen gleichzeitig. Wie viele Minuten?</p><div class="seg" style="font-size:22px">${[1, 2, 3, 5, 8, 10].map(n => `<button data-n="${n}">${n}</button>`).join('')}</div>`); d.onclick = x => { const n = +x.target.closest('[data-n]')?.dataset.n; if (n) { modalZu(); klasse.G.forEach(g => g.D.objs.get('meta') && putD(g.D, stillObj(n))); } }; }
  else if (a === 'ende') { const d = modal(`<h2>Klassenansicht beenden?</h2><p>Die Projekte aller Gruppen liegen danach bei dir unter «Meine Projekte». Die Kinder können in ihren Räumen weiterarbeiten.</p><div class="knr"><button class="gross" data-ja>Beenden</button><button class="kn" data-zu>Abbrechen</button></div>`); d.onclick = async x => { if (!x.target.closest('[data-ja]')) return; modalZu(); const L = klasse.G.map(g => [g.id, g.name]); klasse.G.forEach(g => { g.sp = true; }); await klasse.zu(); for (const [id, n] of L) { const p = id && await DB.hole(id); if (p) await DB.lege({ ...p, kl: 0, title: n + ': ' + p.title }); } await DB.extra('klasse', { l: [] }); heim(); }; }
});
$('klasseIn').addEventListener('change', e => { const i = e.target.closest('[data-g]')?.dataset.g; if (i !== undefined) { klasse.G[+i].name = e.target.value.trim() || 'Gruppe ' + (+i + 1); klasse.merke(); } });
$('bLehr').onclick = () => { if (!helpAn()) klasse.auf(); };

/* ---------- Takt ---------- */
jede.push(t => {
  if (klasse.an) { klasse.frisch(); if (t % 50 === 0) klasse.speichere(); }
  if (!S.id) return; maleStill(); maleKom(); tutorial.pruef(); if (werAn) maleWer(); if (t % 50 === 0 && !S.cap && !verlauf.an) verlauf.schreib();
});
