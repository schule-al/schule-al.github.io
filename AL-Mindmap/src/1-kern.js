'use strict';
/* AL-Mindmap – Kern: Hilfsfunktionen, Dokument, Rückgängig, Speichern, gemeinsamer Raum */
const VERSION = '0.2';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = n => { const A = 'abcdefghijkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => A[x % 32]).join(''); };
const ic = (n, s = 20) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const ls = { get(k) { try { return localStorage.getItem('al-mindmap-' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('al-mindmap-' + k, v); } catch (e) { } } };

const PAL = ['#2f6fdf', '#17a596', '#16935f', '#7ab648', '#f2b705', '#f29d12', '#e2373f', '#e2477a', '#7c4ddb', '#8a6a4f', '#6b6380', '#231c33'];
const HELL = ['#ffffff', '#e3edff', '#d5f1ec', '#dcf5ea', '#eaf5d8', '#fff6c9', '#ffe7c2', '#ffe3e3', '#fbe1eb', '#efe7ff', '#efe6dc', '#ebe9f0'];
const LEUTE = ['#e2477a', '#2f6fdf', '#16935f', '#f29d12', '#7c4ddb', '#17a596', '#e2373f', '#8a6a4f', '#5a8f00', '#b0208f', '#0b7fab', '#6b6380'];

const SID = rnd(8);                                   // dieses Fenster
let UID = ls.get('uid'); if (!UID) { UID = rnd(8); ls.set('uid', UID); }   // dieses Gerät (für Punkte beim Abstimmen)

/* ---------- Prüfen: Alles aus dem Netz oder aus Dateien geht hier durch ---------- */
const TYPEN = new Set(['n', 'x', 's', 'i', 'c', 'p', 'g', 'h', 'v', 'm', 'k', 'u']);
const F_NUM = ['x', 'y', 'w', 'h', 'o', 'z', 'fs', 'op', 'n', 'r', 'on', 'lw', 'dash', 'bw', 'bh', 'sr', 'ende', 'ts', 'ok'];
const F_WORT = ['k', 'ic', 'side', 'st', 'hd', 'layout', 'typ', 'kind', 'bg', 'page', 'p', 'did', 'sa', 'sb', 'al', 'by', 'ref', 'th'];
const F_FARBE = ['col', 'fill', 'stroke', 'tc'];
const istId = s => typeof s === 'string' && /^[\w~\-]{1,48}$/.test(s);
const istFarbe = s => typeof s === 'string' && (/^#[0-9a-f]{6}$/i.test(s) || s === 'none');
const zahl = v => typeof v === 'number' && isFinite(v) ? clamp(v, -1e6, 1e6) : null;
const istUrl = s => typeof s === 'string' && s.length < 600 && /^https?:\/\/[^\s"'<>]+$/i.test(s);
function pruefe(o) {
  if (!o || typeof o !== 'object' || !istId(o.id) || !TYPEN.has(o.t) || !Array.isArray(o.v) || !Number.isInteger(o.v[0]) || o.v[0] < 0 || o.v[0] > 1e12 || !istId(o.v[1])) return null;
  const q = { id: o.id, t: o.t, v: [o.v[0], o.v[1]] };
  if (o.del) { q.del = 1; return q; }
  for (const f of F_NUM) { const z = zahl(o[f]); if (z !== null) q[f] = z; }
  for (const f of ['ende', 'ts']) if (typeof o[f] === 'number' && o[f] > 0 && o[f] < 1e14) q[f] = o[f];
  if (istUrl(o.url)) q.url = o.url;
  if (typeof o.note === 'string' && o.note) q.note = o.note.slice(0, 3000);
  if (Array.isArray(o.ink)) q.ink = o.ink.slice(0, 300).filter(Array.isArray).map(s => s.slice(0, 1200).map(v => zahl(v) ?? 0)).filter(s => s.length >= 2);
  for (const f of F_WORT) if (istId(o[f])) q[f] = o[f];
  for (const f of F_FARBE) if (istFarbe(o[f])) q[f] = o[f];
  if (typeof o.text === 'string') q.text = o.text.slice(0, 3000);
  if (typeof o.src === 'string' && o.src.length < 700000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(o.src)) q.src = o.src;
  if (Array.isArray(o.pts)) q.pts = o.pts.slice(0, 12000).map(v => zahl(v) ?? 0);
  for (const f of ['a', 'b']) if (o[f] && typeof o[f] === 'object') { if (istId(o[f].id)) q[f] = { id: o[f].id }; else q[f] = { x: zahl(o[f].x) ?? 0, y: zahl(o[f].y) ?? 0 }; }
  if (Array.isArray(o.data)) q.data = o.data.slice(0, 12).map(d => ({ l: String(d?.l ?? '').slice(0, 40), w: Math.max(0, zahl(d?.w) ?? 0), c: istFarbe(d?.c) ? d.c : PAL[0] }));
  if (o.pkt && typeof o.pkt === 'object') { q.pkt = {}; for (const k of Object.keys(o.pkt).slice(0, 20)) if (istId(k)) q.pkt[k] = clamp(Math.round(zahl(o.pkt[k]) ?? 0), 0, 9); }
  if ((q.t === 'c' || q.t === 'x') && !(q.a && q.b)) return null;
  if (q.t === 'p' && !(q.pts && q.pts.length >= 2)) return null;
  if (q.t === 'i' && !q.src) return null;
  if ('sigh'.includes(q.t)) { q.x ??= 0; q.y ??= 0; q.w = Math.max(4, q.w ?? 100); q.h = Math.max(4, q.h ?? 60); }
  return q;
}
const neuer = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);

/* ---------- Dokument ---------- */
const leerDoc = () => ({ objs: new Map(), lam: 0, raus: new Map(), log: new Map(), neu() { } });
const S = { log: new Map(), ansicht: null, kl: 0, objs: new Map(), id: null, code: null, lam: 0, undo: [], redo: [], cap: null, neu: () => { }, raus: new Map() };
const lebt = id => { const o = S.objs.get(id); return o && !o.del ? o : null; };
const metaVon = D => D.get('meta') || { typ: 'white', layout: 'klassisch' };
const titelVon = D => (D.get('title') || {}).text || 'Ohne Titel';
const typ = () => metaVon(S.objs).typ;
function put(o) {
  const alt = S.objs.get(o.id);
  if (S.cap && !S.cap.has(o.id)) S.cap.set(o.id, alt && !alt.del ? alt : null);
  const st = stillAn(S.objs);
  if (!S.zur && !o.del && 'nsicpghx'.includes(o.t)) {
    if (!alt || alt.del) { o = { ...o, by: o.by || UID }; if (st) o.sr = st.r; }
    else if (!alt.by && (o.text !== alt.text || o.ink !== alt.ink || o.src !== alt.src)) { o = { ...o, by: UID }; if (st && o.t === 's' && !alt.text && !alt.ink) o.sr = st.r; }
  }
  o = { ...o, v: [++S.lam, SID] };
  S.objs.set(o.id, o); S.raus.set(o.id, o); S.log.set(o.id, o); S.neu();
  return o;
}
const upd = (id, f) => { const o = lebt(id); return o && put({ ...o, ...f }); };
const weg = id => { const o = lebt(id); if (o) put({ id, t: o.t, del: 1 }); };
const beginne = () => { if (!S.cap) S.cap = new Map(); };
function beende() {
  const c = S.cap; S.cap = null; if (!c || !c.size) return;
  const e = [];
  for (const [id, vor] of c) { const nach = lebt(id); if (JSON.stringify({ ...vor, v: 0 }) !== JSON.stringify({ ...nach, v: 0 })) e.push([id, vor, nach]); }
  if (e.length) { S.undo.push(e); if (S.undo.length > 120) S.undo.shift(); S.redo = []; }
  S.neu();
}
function tu(f) { const offen = S.cap; if (!offen) beginne(); const r = f(); if (!offen) beende(); return r; }
function zurueck(von, nach, i) {
  if (S.cap) beende();
  const e = von.pop(); if (!e) return;
  S.zur = true; for (const x of e) { if (x[i]) put(x[i]); else weg(x[0]); } S.zur = false;
  nach.push(e); S.neu();
}
const rueck = () => zurueck(S.undo, S.redo, 1), vor = () => zurueck(S.redo, S.undo, 2);
/* Änderungen von anderen einarbeiten: pro Element gewinnt die neueste Fassung */
const stillAn = D => { const s = D.get('still'); return s && !s.del && s.on && s.ende > Date.now() ? s : null; };
function mische(liste, D = S) {
  let n = 0;
  for (const roh of liste) {
    const o = pruefe(roh); if (!o) continue;
    const c = D.objs.get(o.id);
    if (!c || neuer(o.v, c.v)) { D.objs.set(o.id, o); D.raus.delete(o.id); D.log.set(o.id, o); n++; }
    if (o.v[0] > D.lam) D.lam = o.v[0];
  }
  if (n) D.neu(true);
  return n;
}

/* ---------- Speichern im Browser ---------- */
const DB = {
  p: null,
  auf() { return this.p ||= new Promise((ok, no) => { const r = indexedDB.open('al-mindmap', 2); r.onupgradeneeded = e => { const d = r.result; if (e.oldVersion < 1) { d.createObjectStore('projekte', { keyPath: 'id' }); d.createObjectStore('extra'); } d.createObjectStore('verlauf', { autoIncrement: true }).createIndex('d', 'd'); d.createObjectStore('vorlagen', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  async tu(st, art, f) { const d = await this.auf(); return new Promise((ok, no) => { const t = d.transaction(st, art), r = f(t.objectStore(st)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); },
  alle() { return this.tu('projekte', 'readonly', s => s.getAll()); },
  hole(id) { return this.tu('projekte', 'readonly', s => s.get(id)); },
  lege(p) { return this.tu('projekte', 'readwrite', s => s.put(p)); },
  async loesche(id) { await this.tu('projekte', 'readwrite', s => s.delete(id)); await this.tu('verlauf', 'readwrite', s => { const q = s.index('d').openKeyCursor(IDBKeyRange.only(id)); q.onsuccess = () => { const c = q.result; if (c) { s.delete(c.primaryKey); c.continue(); } }; return q; }); },
  extra(k, v) { return v === undefined ? this.tu('extra', 'readonly', s => s.get(k)) : this.tu('extra', 'readwrite', s => s.put(v, k)); }
};
const paket = () => ({ format: 'al-mindmap', version: 1, id: S.id, title: titelVon(S.objs), typ: typ(), code: S.code, kl: S.kl, updated: Date.now(), objs: [...S.objs.values()] });
let spTimer = 0;
function sichere(sofort) {
  if (!S.id) return Promise.resolve();
  clearTimeout(spTimer);
  const f = () => DB.lege(paket()).then(() => zeigeStand('Gespeichert ' + new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })), () => zeigeStand('Bitte als Datei speichern'));
  if (sofort) return f();
  zeigeStand('Speichert …'); spTimer = setTimeout(f, 500);
}

/* ---------- Verbindung: Ende-zu-Ende verschlüsselt über öffentliche MQTT-Server (wie AL-Planer) ---------- */
const BROKERS = window.__BROKERS || [
  { name: 'EMQX', url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'Eclipse', url: 'wss://mqtt.eclipseprojects.io:443/mqtt' },
  { name: 'Shiftr', url: 'wss://public.cloud.shiftr.io:443', user: 'public', pass: 'public' },
  { name: 'Mosquitto', url: 'wss://test.mosquitto.org:8081/mqtt' }];
const enc = new TextEncoder(), dec = new TextDecoder();
const mstr = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function mpkt(h, ...parts) { const n = parts.reduce((a, p) => a + p.length, 0), L = []; let r = n; do { let d = r % 128; r = Math.floor(r / 128); if (r) d |= 128; L.push(d); } while (r); const o = new Uint8Array(1 + L.length + n); o[0] = h; o.set(L, 1); let k = 1 + L.length; for (const p of parts) { o.set(p, k); k += p.length; } return o; }
class Mq {
  constructor(b, on, st) { Object.assign(this, { b, on, st, ok: false, wait: 1500, dead: false }); this.go(); }
  go() {
    if (this.dead) return; let ws; this.buf = new Uint8Array(0);
    try { ws = this.ws = new WebSocket(this.b.url, 'mqtt'); } catch (e) { return this.again(); }
    ws.binaryType = 'arraybuffer'; this.last = Date.now();
    const to = setTimeout(() => { if (!this.ok) ws.close(); }, 9000);
    ws.onopen = () => { const u = this.b.user; ws.send(mpkt(0x10, mstr('MQTT'), [4, 2 | (u ? 0xC0 : 0), 0, 60], mstr('alm' + rnd(10)), u ? mstr(u) : [], u ? mstr(this.b.pass) : [])); };
    ws.onmessage = e => { if (this.ws !== ws) return; this.last = Date.now(); this.feed(new Uint8Array(e.data)); };
    ws.onclose = () => { clearTimeout(to); if (this.ws !== ws) return; this.ok = false; this.st(false); this.again(); };
  }
  again() { if (this.dead) return; clearTimeout(this.rt); this.rt = setTimeout(() => this.go(), this.wait + Math.random() * 800); this.wait = Math.min(this.wait * 1.7, 15000); }
  feed(d) {
    const j = new Uint8Array(this.buf.length + d.length); j.set(this.buf); j.set(d, this.buf.length); let buf = j;
    for (; ;) {
      if (buf.length < 2) break; let m = 1, len = 0, i = 1, x, more = false;
      do { if (i >= buf.length) { more = true; break; } x = buf[i++]; len += (x & 127) * m; m *= 128; } while (x & 128);
      if (more || buf.length < i + len) break;
      const h = buf[0], b = buf.subarray(i, i + len), t = h >> 4; buf = buf.subarray(i + len);
      if (t === 2) { if (b[1] !== 0) { this.ws.close(); return; } this.ok = true; this.wait = 1500; for (const t of Net.raeume.keys()) this.sub(t); this.st(true); }
      else if (t === 9) this.st(true);
      else if (t === 3) { let k = 2 + (b[0] << 8 | b[1]); const th = dec.decode(b.subarray(2, k)); if (h & 6) k += 2; this.on(th, b.slice(k)); }
    }
    this.buf = buf.slice();
  }
  sub(t) { if (this.ok && this.ws.readyState === 1) this.ws.send(mpkt(0x82, [0, 1], mstr(t), [0])); }
  pub(t, data) { if (this.ok && this.ws.readyState === 1) this.ws.send(mpkt(0x30, mstr(t), data)); }
  ping() { if (!this.ok) return; if (Date.now() - this.last > 70000) return this.ws.close(); if (this.ws.readyState === 1) this.ws.send(new Uint8Array([0xC0, 0])); }
  end() { this.dead = true; clearTimeout(this.rt); try { this.ws.close(); } catch (e) { } }
}
/* Eine Verbindung pro Server für alle Räume (die Lehrpersonen-Ansicht ist in vielen Räumen gleichzeitig) */
const Net = {
  conns: [], raeume: new Map(), seen: new Set(),
  auf() { if (!this.conns.length) this.conns = BROKERS.map(b => new Mq(b, (t, d) => this.raeume.get(t)?.roh(d), bereit => { for (const r of this.raeume.values()) r.bereit(bereit); })); },
  sub(t, r) { this.raeume.set(t, r); this.auf(); this.conns.forEach(c => c.sub(t)); if (this.up()) r.bereit(true); },
  unsub(t) { this.raeume.delete(t); if (!this.raeume.size) { const c = this.conns; this.conns = []; c.forEach(x => x.end()); } },
  up() { return this.conns.filter(c => c.ok).length; }
};
const eigeneFarbe = LEUTE[[...UID].reduce((a, c) => a + c.charCodeAt(0), 0) % 8];
const IN = new Set();
/* ---------- Gemeinsamer Raum: alle sind gleichberechtigt, jedes Gerät hat das ganze Projekt ---------- */
class RaumV {
  constructor(D) { Object.assign(this, { D, leute: new Map(), an: false, letzteOp: 0, vvZeit: 0, antwort: new Map(), gesehen: new Map(), offen: null, wechsel() { }, bewegt() { }, zeiger: 0, gen: 0, key: null, topic: null, lehr: 0, farbe: eigeneFarbe }); }
  get name() { return RaumV.name0; } set name(n) { RaumV.name0 = n; }
  neuerCode() { return rnd(6).toUpperCase(); }
  async start(code) {
    this.stop(true); const g = ++this.gen; this.code = code; if (this.D === S) S.code = code; this.an = true; this.D.raus.clear(); this.letzteOp = 0; this.vvZeit = 0; IN.add(this); this.wechsel();
    const raw = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('al-mindmap-v2'), iterations: 250000 }, raw, 384));
    const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    if (g !== this.gen) return;
    this.key = key; this.topic = 'almindmap2/' + [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join('');
    Net.sub(this.topic, this);
  }
  bereit(b) { if (b) { this.hallo(); this.vergleich(true); } this.wechsel(); }
  async roh(d) {
    if (d.length < 29) return; const g = this.gen, iv = d.slice(0, 12), h = iv.join(); if (Net.seen.has(h)) return; Net.seen.add(h);
    if (Net.seen.size > 9000) Net.seen = new Set([...Net.seen].slice(-4000));
    let m; try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, this.key, d.slice(12)))); } catch (e) { return; }
    if (g === this.gen && m && m.f !== SID) this.kommt(m);
  }
  async send(obj) {
    if (!this.key || !Net.up()) return; const t = this.topic, iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify({ ...obj, f: SID }))));
    const o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12); Net.conns.forEach(c => c.pub(t, o));
  }
  stop() { const t = this.topic; this.gen++; this.an = false; IN.delete(this); this.leute.clear(); this.offen = null; if (t) { const weg = () => { if (Net.raeume.get(t) === this && this.topic !== t || Net.raeume.get(t) === this && !this.an) Net.unsub(t); }; this.send({ y: 'bye' }).then(() => setTimeout(weg, 60)); } this.key = null; this.topic = null; this.wechsel(); }
  pruefsumme() { let h = 0; for (const o of this.D.objs.values()) { let x = 2166136261; const s = o.id + o.v[0] + o.v[1]; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); h = (h + (x >>> 0)) % 4294967296; } return h; }
  hallo() { this.send({ y: 'hi', n: this.name, c: this.farbe, h: this.pruefsumme(), z: this.D.objs.size, l: this.lehr }); }
  vergleich(sofort) { const j = Date.now(); if (!sofort && j - this.vvZeit < 2500) return; this.vvZeit = j; this.send({ y: 'vv', l: [...this.D.objs.values()].map(o => [o.id, o.v[0], o.v[1]]) }); }
  schicke(liste) {
    let st = [], n = 0;
    for (const o of liste) { const l = JSON.stringify(o).length; if (n && n + l > 60000) { this.send({ y: 'op', o: st }); st = []; n = 0; } st.push(o); n += l; }
    if (st.length) this.send({ y: 'op', o: st });
  }
  kommt(m) {
    const f = m.f; if (!istId(f)) return;
    const p = this.leute.get(f); if (p) p.at = Date.now();
    if (m.y === 'op' && Array.isArray(m.o)) { this.letzteOp = Date.now(); mische(m.o, this.D); if (this.offen) this.offen(); }
    else if (m.y === 'hi') {
      const neu = !p; this.leute.set(f, { ...(p || {}), n: String(m.n || 'Gast').slice(0, 16), c: istFarbe(m.c) && m.c !== 'none' ? m.c : LEUTE[0], l: m.l ? 1 : 0, at: Date.now() });
      if (neu) { this.hallo(); }
      if (neu || p.n !== m.n) this.wechsel(neu ? String(m.n || 'Gast').slice(0, 16) : null);
      if (m.h !== this.pruefsumme() && Date.now() - this.letzteOp > 1200 && !this.D.raus.size) this.vergleich();
    }
    else if (m.y === 'vv' && Array.isArray(m.l)) {
      if (this.antwort.has(f)) return;
      const hat = new Map(m.l.filter(e => Array.isArray(e)).map(e => [e[0], [e[1], e[2]]]));
      const wartet = setTimeout(() => {
        this.antwort.delete(f);
        const l = [...this.D.objs.values()].filter(o => { const v = hat.get(o.id); return (!v || neuer(o.v, v)) && !(this.gesehen.get(o.id) > Date.now() - 900); });
        if (l.length) { this.letzteOp = Date.now(); this.schicke(l); }
        let fehlt = false; for (const [id, v] of hat) { const o = this.D.objs.get(id); if (!o || neuer(v, o.v)) { fehlt = true; break; } }
        if (fehlt) this.vergleich();
      }, this.leute.size > 1 ? Math.random() * 700 : 30);
      this.antwort.set(f, wartet);
    }
    else if (m.y === 'cur' && p) { p.x = zahl(m.px); p.y = zahl(m.py); p.s = Array.isArray(m.s) ? m.s.filter(istId).slice(0, 20) : []; this.bewegt(); }
    else if (m.y === 'bye') { this.leute.delete(f); this.wechsel(); }
    if (m.y === 'op' && Array.isArray(m.o)) for (const o of m.o) if (o) this.gesehen.set(o.id, Date.now());
  }
  maus(x, y, sel) { const j = Date.now(); if (!this.an || !this.leute.size || j - this.zeiger < Math.max(120, this.leute.size * 40)) return; this.zeiger = j; this.send({ y: 'cur', px: Math.round(x), py: Math.round(y), s: sel }); }
}
RaumV.name0 = ls.get('name') || '';
const Raum = new RaumV(S);
/* Takt aus einem Worker, damit die Verbindung auch in einem Hintergrund-Tab lebt */
let takt = 0;
const jede = [];
function ticke() {
  takt++; if (!Raum.an) S.raus.clear();
  for (const R of IN) {
    if (R.D.raus.size && Net.up() && R.key) { const l = [...R.D.raus.values()]; R.D.raus.clear(); R.letzteOp = Date.now(); R.schicke(l); }
    if (takt % 40 === 0) R.hallo();
    if (takt % 20 === 0) { let w = false; for (const [k, p] of R.leute) if (Date.now() - p.at > 17000) { R.leute.delete(k); w = true; } if (w) R.wechsel(); }
  }
  if (takt % 250 === 0) Net.conns.forEach(c => c.ping());
  if (takt % 5 === 0) jede.forEach(f => f(takt));
}
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),100)'], { type: 'text/javascript' }))); w.onmessage = ticke; w.onerror = () => setInterval(ticke, 100); } catch (e) { setInterval(ticke, 100); }
