/* AL-Mindmap – Zeichnen: aus einem Dokument werden SVG-Teile (für Bühne, Vorschau und Export) */
const mctx = document.createElement('canvas').getContext('2d');
let mCache = new Map();
const breite = (t, fs) => { const k = fs + '|' + t; let w = mCache.get(k); if (w === undefined) { mctx.font = `${fs}px Basis`; w = mctx.measureText(t).width; if (mCache.size > 9000) mCache.clear(); mCache.set(k, w); } return w; };
const ZH = 1.5;
function umbruch(text, fs, max) {
  const out = [];
  for (const abs of String(text ?? '').split('\n')) {
    let z = '';
    for (let w of abs.split(' ')) {
      const t = z ? z + ' ' + w : w;
      if (breite(t, fs) <= max || !t) { z = t; continue; }
      if (z) out.push(z);
      while (breite(w, fs) > max && w.length > 1) { let n = w.length; while (n > 1 && breite(w.slice(0, n), fs) > max) n--; out.push(w.slice(0, n)); w = w.slice(n); }
      z = w;
    }
    out.push(z);
  }
  return out;
}
const hell = c => { if (!istFarbe(c) || c === 'none') return true; const n = parseInt(c.slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 > 165; };
const tinte = c => hell(c) ? '#231c33' : '#ffffff';
function mix(c, d, a) { const p = x => [parseInt(x.slice(1, 3), 16), parseInt(x.slice(3, 5), 16), parseInt(x.slice(5, 7), 16)], A = p(c), B = p(d); return '#' + A.map((v, i) => Math.round(v * (1 - a) + B[i] * a).toString(16).padStart(2, '0')).join(''); }
function textSvg(z, x, y, fs, farbe, al = 'middle') {   // y = Mitte des Blocks
  const lh = fs * ZH, y0 = y - (z.length - 1) * lh / 2 + fs * .34;
  return `<text font-family="Basis" font-size="${fs}" fill="${farbe}" text-anchor="${al}" xml:space="preserve">` + z.map((t, i) => `<tspan x="${r1(x)}" y="${r1(y0 + i * lh)}">${esc(t)}</tspan>`).join('') + '</text>';
}
const symbol = (n, x, y, s, c, sw = 2) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${r1(s / 24 * 100) / 100})" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS['s-' + n] || ''}</g>`;

/* ================= Mindmap ================= */
const THEMEN = {
  bunt: ['Bunt', '#1f4fa6', PAL.slice(0, 10)], wald: ['Wald', '#2d5a2f', ['#3f7d3a', '#7a9a3a', '#a0702f', '#5e8c61', '#c19a2e', '#6b4f2f', '#8fae4b', '#2f6b5a', '#b5651d', '#4d6b2f']],
  meer: ['Meer', '#0b3c5d', ['#1178a8', '#17a596', '#2f6fdf', '#4fb3bf', '#0f7173', '#5b8def', '#e0a458', '#3d5a80', '#6fc3d0', '#24527a']], sonne: ['Sonnenuntergang', '#6d1f4f', ['#d1495b', '#f0803c', '#edae49', '#a23b72', '#e36588', '#8f2d56', '#f4a259', '#c8553d', '#7b2d6b', '#e8871e']],
  pastell: ['Pastell', '#7d6b9e', ['#a8c8f0', '#b5e2d5', '#f7c9d4', '#fbe3a4', '#d3c4f1', '#c9e7b8', '#f9d0ab', '#b9dff0', '#e7c1e8', '#dbd0bd']], grau: ['Schwarzweiss', '#111318', ['#3c3c44', '#6a6a72', '#8d8d95', '#55555d', '#77777f', '#2c2c33', '#9a9aa2', '#494951', '#82828a', '#606068']]
};
const SICHT = { kontrast: false, gross: false };
const inhalt = o => 'nsicpghx'.includes(o.t);
/* Stille Ideenphase: Was andere gerade schreiben, bleibt verdeckt */
function sicht(D) { const s = stillAn(D); if (!s) return D; const E = new Map(); for (const [k, o] of D) { if (!o.del && inhalt(o) && o.sr === s.r && o.by !== UID) { if (o.t === 's') E.set(k, { ...o, text: '', ink: undefined }); } else E.set(k, o); } return E; }
function tinteBox(ink) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const s of ink) for (let i = 0; i < s.length; i += 2) { a = Math.min(a, s[i]); c = Math.max(c, s[i]); b = Math.min(b, s[i + 1]); d = Math.max(d, s[i + 1]); } return { x: a - 4, y: b - 4, w: c - a + 8, h: d - b + 8 }; }
const tinteSvg = (ink, B, x, y, k, c) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${Math.round(k * 1000) / 1000}) translate(${r1(-B.x)} ${r1(-B.y)})" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${ink.map(s => `<path d="${strichPfad(s)}"/>`).join('')}</g>`;
const LAYOUTS = { klassisch: 'Klassisch', rechts: 'Nach rechts', baum: 'Baum', zeit: 'Zeitstrahl', fisch: 'Fischgrät' };
function baumVon(D) {
  const N = [...D.values()].filter(o => o.t === 'n' && !o.del).sort((a, b) => (a.o || 0) - (b.o || 0) || (a.id < b.id ? -1 : 1));
  const K = new Map(N.map(n => [n.id, []])), da = new Set(['root']);
  for (const n of N) if (n.id !== 'root' && K.has(n.p)) K.get(n.p).push(n);
  const geh = id => (K.get(id) || []).forEach(k => { if (!da.has(k.id)) { da.add(k.id); geh(k.id); } });
  geh('root');
  for (const n of N) if (!da.has(n.id) && K.has('root')) { // verwaist oder im Kreis: an die Mitte hängen
    for (const l of K.values()) { const i = l.indexOf(n); if (i >= 0) l.splice(i, 1); }
    K.get('root').push(n); da.add(n.id); geh(n.id);
  }
  return K;
}
function mindLayout(D, zu) {
  const K = baumVon(D), lay = metaVon(D).layout || 'klassisch', P = new Map(), kanten = [], extra = [];
  const wurzel = D.get('root'); if (!wurzel || wurzel.del) return { P, kanten, extra };
  let i1 = 0; const TH = THEMEN[metaVon(D).th] || THEMEN.bunt, tf = c => { const i = PAL.indexOf(c); return i >= 0 && i < 10 ? TH[2][i] : c; }, GF = SICHT.gross ? 1.3 : 1;
  const bau = (o, d, col, el) => {
    const c = d === 0 ? TH[1] : o.col && o.col !== 'none' ? tf(o.col) : d === 1 ? TH[2][i1 % 10] : col; if (d === 1) i1++;
    const fs = Math.round((d === 0 ? 24 : d === 1 ? 18 : 15) * GF), nurB = !o.text && (o.ink?.length || o.src), z = nurB ? [] : umbruch(o.text || ' ', fs, (d === 0 ? 300 : 230) * GF), px = d === 0 ? 26 : d === 1 ? 16 : 10, py = d === 0 ? 16 : d === 1 ? 8 : 4;
    const iw = o.ic ? fs * 1.5 + 8 : 0, ab = [o.url && 'link', o.note && 'note'].filter(Boolean), abw = ab.length * (fs * 1.25 + 5), bk = o.src ? Math.min(180 / (o.bw || 180), 130 / (o.bh || 130)) : 0, bi = o.src ? { w: (o.bw || 180) * bk, h: (o.bh || 130) * bk } : null, tb = o.ink?.length ? tinteBox(o.ink) : null, tk = tb ? Math.min(fs * 2.6 / 200, 300 / tb.w) : 0, th = z.length * fs * ZH, tw = Math.max(d < 2 ? 30 : 18, bi ? bi.w : 0, tb ? tb.w * tk : 0, ...z.map(t => breite(t, fs)));
    const kids = K.get(o.id) || [], n = { o, id: o.id, d, col: c, fs, z, iw, ab, abw, bi, tb, tk, th, py, w: tw + iw + abw + px * 2, h: th + (bi ? bi.h + 6 : 0) + (tb ? tb.h * tk + 6 : 0) + py * 2 + (bi ? 6 : 0), px, el, kids: [], zahl: 0 };
    P.set(o.id, n);
    n.zu = zu.has(o.id) && kids.length > 0 && d > 0;
    const alle = x => (K.get(x) || []).reduce((s, k) => s + 1 + alle(k.id), 0);
    if (n.zu) n.zahl = alle(o.id); else n.kids = kids.map(k => bau(k, d + 1, c, n));
    n.hatKids = kids.length > 0;
    return n;
  };
  const W = bau(wurzel, 0, '#1f4fa6', null);
  const dick = d => d === 1 ? 5 : d === 2 ? 3 : 2;
  const bez = (a, b, d, c, w, id) => kanten.push({ id, d, col: c, w });
  /* waagrechter Baum */
  const GX = 54, GY = d => d === 0 ? 22 : d === 1 ? 10 : 6;
  const hoch = (n, l = n.kids) => { l.forEach(k => k.sh = hoch(k)); const s = l.reduce((a, k) => a + k.sh, 0) + Math.max(0, l.length - 1) * GY(n.d); return Math.max(n.h, s); };
  const setz = (n, l, r) => {
    const s = l.reduce((a, k) => a + k.sh, 0) + Math.max(0, l.length - 1) * GY(n.d); let y = n.y - s / 2;
    for (const k of l) {
      k.r = r; k.x = n.x + r * (n.w / 2 + GX + (n.d === 0 ? 20 : 0) + k.w / 2); k.y = y + k.sh / 2; y += k.sh + GY(n.d);
      const ax = n.d === 0 ? n.x + r * n.w * .3 : n.x + r * n.w / 2, ay = n.y, bx = k.x - r * k.w / 2, m = (ax + bx) / 2;
      bez(n, k, `M${r1(ax)} ${r1(ay)}C${r1(n.d === 0 ? ax + r * n.w * .35 : m)} ${r1(ay)} ${r1(m)} ${r1(k.y)} ${r1(bx)} ${r1(k.y)}`, k.col, dick(k.d), k.id);
      setz(k, k.kids, r);
    }
  };
  W.x = 0; W.y = 0;
  const flach = n => n.kids.flatMap(k => [k, ...flach(k)]);
  if (lay === 'klassisch' || lay === 'rechts') {
    const R = lay === 'rechts' ? W.kids : W.kids.filter(k => k.o.side !== 'l'), L = lay === 'rechts' ? [] : W.kids.filter(k => k.o.side === 'l');
    hoch(W, R); hoch(W, L); setz(W, R, 1); setz(W, L, -1);
  } else if (lay === 'baum') {
    const G = 22, br = n => { n.kids.forEach(br); n.sw = Math.max(n.w, n.kids.reduce((a, k) => a + k.sw, 0) + Math.max(0, n.kids.length - 1) * G); };
    const st = n => { const s = n.kids.reduce((a, k) => a + k.sw, 0) + Math.max(0, n.kids.length - 1) * G, ho = Math.max(0, ...n.kids.map(k => k.h)); let x = n.x - s / 2; for (const k of n.kids) { k.r = 0; k.x = x + k.sw / 2; x += k.sw + G; k.y = n.y + n.h / 2 + 52 + k.h / 2; const ay = n.y + n.h / 2, by = k.y - k.h / 2, m = (ay + by) / 2; bez(n, k, `M${r1(n.x)} ${r1(ay)}C${r1(n.x)} ${r1(m)} ${r1(k.x)} ${r1(m)} ${r1(k.x)} ${r1(by)}`, k.col, dick(k.d), k.id); st(k); } };
    br(W); st(W);
  } else if (lay === 'zeit') {
    let vx = W.w / 2 + 40; const cur = [vx, vx];
    W.kids.forEach((t, i) => {
      const F = flach(t), H = t.h + F.reduce((a, k) => a + k.h + 5, 0), B = Math.max(t.w, ...F.map(k => k.w + (k.d - 1) * 20)), s = i % 2, x0 = Math.max(cur[s], vx);
      cur[s] = x0 + B + 34; vx = x0 + 80;
      let y = s ? 46 : -46 - H; t.r = 1; t.x = x0 + t.w / 2; t.y = y + t.h / 2;
      bez(W, t, `M${r1(x0 + 14)} 0V${r1(s ? y : y + t.h)}`, t.col, 3, t.id);
      extra.push(`<circle cx="${r1(x0 + 14)}" cy="0" r="9" fill="#fff" stroke="${t.col}" stroke-width="5"/>`);
      y += t.h + 5;
      for (const k of F) { const x = x0 + (k.d - 1) * 20; k.r = 1; k.x = x + k.w / 2; k.y = y + k.h / 2; bez(k.el, k, `M${r1(x - 6)} ${r1(k.el.y + k.el.h / 2)}V${r1(k.y)}H${r1(x)}`, k.col, 2, k.id); y += k.h + 5; }
    });
    const e = Math.max(...cur, W.w / 2 + 160);
    extra.unshift(`<path d="M${r1(W.w / 2)} 0H${r1(e)}" stroke="#231c33" stroke-width="6" stroke-linecap="round"/><path d="M${r1(e - 4)} -14L${r1(e + 20)} 0L${r1(e - 4)} 14Z" fill="#231c33"/>`);
    P.rand = { x: e + 20, y: 0 };
  } else {
    let x = -W.w / 2 - 30;
    for (let i = 0; i < W.kids.length; i += 2) {
      const paar = W.kids.slice(i, i + 2).map(t => { const F = flach(t), R = 46 + F.reduce((a, k) => a + k.h + 7, 0) + t.h / 2; return { t, F, R, B: Math.max(t.w / 2 + 10, ...F.map(k => k.w + 26 + (k.d - 2) * 18)) + R * .35 }; });
      paar.forEach(({ t, F, R }, j) => {
        const s = j ? 1 : -1, sx = y => x - Math.abs(y) * .35; t.r = -1; t.y = s * R; t.x = sx(R);
        bez(W, t, `M${r1(x)} 0L${r1(sx(R - t.h / 2))} ${r1(s * (R - t.h / 2))}`, t.col, 5, t.id);
        let y = s < 0 ? -R + t.h / 2 + 8 : 24;
        for (const k of F) { k.r = -1; k.y = y + k.h / 2; const e = sx(k.y) - 18 - (k.d - 2) * 18; k.x = e - k.w / 2; bez(k.el, k, k.d === 2 ? `M${r1(e)} ${r1(k.y)}H${r1(sx(k.y))}` : `M${r1(e)} ${r1(k.y)}h9V${r1(k.y - k.h * .7)}`, k.col, 2, k.id); y += k.h + 7; }
      });
      x -= Math.max(...paar.map(p => p.B)) + 34;
    }
    extra.push(`<path d="M${r1(-W.w / 2)} 0H${r1(x)}" stroke="#231c33" stroke-width="6" stroke-linecap="round"/><path d="M${r1(x)} 0l-22 -20v40z" fill="#231c33"/>`);
    P.rand = { x: x - 22, y: 0 };
  }
  return { P, kanten, extra };
}
function knotenSvg(n) {
  const { w, h, d, col } = n, x = n.x - w / 2, y = n.y - h / 2, f = d === 0 ? col : d === 1 ? col : mix(col, '#ffffff', .86), K = SICHT.kontrast, t = K ? d ? '#000000' : '#ffffff' : d < 2 ? tinte(f) : '#231c33';
  let s = `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${d === 0 ? 22 : d === 1 ? 13 : 8}" fill="${K ? d ? '#ffffff' : '#000000' : f}"${K ? ` stroke="${d ? mix(col, '#000000', .25) : '#000000'}" stroke-width="${d < 2 ? 5 : 3}"` : d > 1 ? ` stroke="${mix(col, '#ffffff', .45)}" stroke-width="1.5"` : ''}/>`;
  if (n.o.ic) s += symbol(n.o.ic, x + n.px - 2, n.y - n.fs * .75, n.fs * 1.5, d < 2 ? t : col);
  let yy = y + n.py + (n.bi ? 6 : 0); const mx = n.x + (n.iw - n.abw) / 2;
  if (n.bi) { s += `<image href="${n.o.src}" x="${r1(mx - n.bi.w / 2)}" y="${r1(yy)}" width="${r1(n.bi.w)}" height="${r1(n.bi.h)}" preserveAspectRatio="none"/>`; yy += n.bi.h + 6; }
  n.ty = yy + n.th / 2; if (n.z.length) { s += textSvg(n.z, mx, n.ty, n.fs, t); yy += n.th; }
  if (n.tb) s += tinteSvg(n.o.ink, n.tb, mx - n.tb.w * n.tk / 2, yy + 3, n.tk, t);
  n.ab.forEach((a, i) => { const g = n.fs * 1.25, ax = x + w - n.px * .6 - (n.ab.length - i) * (g + 5) + 5; s += `<g data-${a}="${n.id}" style="cursor:pointer"><rect x="${r1(ax - 3)}" y="${r1(n.y - g / 2 - 6)}" width="${r1(g + 6)}" height="${r1(g + 12)}" fill="transparent"/>${symbol(a === 'link' ? 'external-link' : 'notebook-text', ax, n.y - g / 2, g, t)}</g>`; });
  if (n.hatKids && d > 0) { const [fx, fy] = faltPunkt(n); s += `<g data-falt="${n.id}" class="falt${n.zu ? ' zu' : ''}"><circle cx="${r1(fx)}" cy="${r1(fy)}" r="17" fill="transparent"/><circle cx="${r1(fx)}" cy="${r1(fy)}" r="${n.zu ? 11 : 7}" fill="${n.zu ? col : '#fff'}" stroke="${col}" stroke-width="2"/>${n.zu ? `<text x="${r1(fx)}" y="${r1(fy + 4)}" text-anchor="middle" font-family="Fredoka" font-size="12" fill="${tinte(col)}">${n.zahl}</text>` : `<path d="M${r1(fx - 3)} ${r1(fy)}h6" stroke="${col}" stroke-width="2"/>`}</g>`; }
  return s;
}
const faltPunkt = n => n.r === 0 ? [n.x, n.y + n.h / 2 + 9] : [n.x + (n.r || 1) * (n.w / 2 + 9), n.y];

/* ================= Formen ================= */
const FORMEN = { rechteck: 'Rechteck', rund: 'Abgerundet', oval: 'Start / Ende', raute: 'Entscheidung', para: 'Eingabe / Ausgabe', kreis: 'Kreis', dreieck: 'Dreieck', stern: 'Stern', herz: 'Herz', wolke: 'Wolke', sprech: 'Sprechblase', pfeil: 'Pfeil' };
function formPfad(k, x, y, w, h) {
  const P = (...a) => 'M' + a.map(([u, v]) => r1(x + u * w) + ' ' + r1(y + v * h)).join('L') + 'Z';
  const C = s => s.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, u, v) => r1(x + u * w) + ' ' + r1(y + v * h));
  const rr = r => { r = Math.min(r, w / 2, h / 2); return `M${r1(x + r)} ${r1(y)}h${r1(w - 2 * r)}a${r1(r)} ${r1(r)} 0 0 1 ${r1(r)} ${r1(r)}v${r1(h - 2 * r)}a${r1(r)} ${r1(r)} 0 0 1 ${r1(-r)} ${r1(r)}h${r1(2 * r - w)}a${r1(r)} ${r1(r)} 0 0 1 ${r1(-r)} ${r1(-r)}v${r1(2 * r - h)}a${r1(r)} ${r1(r)} 0 0 1 ${r1(r)} ${r1(-r)}z`; };
  switch (k) {
    case 'rund': return rr(16); case 'oval': return rr(1e4); case 'raute': return P([.5, 0], [1, .5], [.5, 1], [0, .5]); case 'para': return P([.16, 0], [1, 0], [.84, 1], [0, 1]);
    case 'kreis': return `M${r1(x)} ${r1(y + h / 2)}a${r1(w / 2)} ${r1(h / 2)} 0 1 1 ${r1(w)} 0a${r1(w / 2)} ${r1(h / 2)} 0 1 1 ${r1(-w)} 0z`;
    case 'dreieck': return P([.5, 0], [1, 1], [0, 1]);
    case 'stern': return P(...Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .22 : .525; return [.5 + r * Math.cos(a), .525 + r * Math.sin(a)]; }));
    case 'herz': return C('M.5,1C.5,1 0,.68 0,.32C0,.1 .14,0 .27,0C.38,0 .47,.08 .5,.18C.53,.08 .62,0 .73,0C.86,0 1,.1 1,.32C1,.68 .5,1 .5,1Z');
    case 'wolke': return C('M.25,.92C.08,.92 0,.78 0,.65C0,.5 .08,.4 .2,.39C.2,.2 .32,.06 .47,.06C.6,.06 .7,.14 .74,.28C.9,.26 1,.42 1,.6C1,.8 .9,.92 .76,.92Z');
    case 'sprech': return C('M.08,0L.92,0C.97,0 1,.04 1,.1L1,.7C1,.76 .97,.8 .92,.8L.38,.8L.2,1L.22,.8L.08,.8C.03,.8 0,.76 0,.7L0,.1C0,.04 .03,0 .08,0Z');
    case 'pfeil': return P([0, .25], [.62, .25], [.62, 0], [1, .5], [.62, 1], [.62, .75], [0, .75]);
    default: return P([0, 0], [1, 0], [1, 1], [0, 1]);
  }
}
const TEXTRAUM = { raute: [.56, .56], kreis: [.74, .74], dreieck: [.52, .46, .2], stern: [.46, .4, .03], herz: [.66, .5, -.07], wolke: [.7, .56, .06], sprech: [.9, .7, -.1], para: [.7, .9], pfeil: [.72, .46], oval: [.84, .9], notiz: [.88, .9] };
function passText(o) {
  const [a, b, dy = 0] = TEXTRAUM[o.k] || [1, 1], pad = o.k === 'text' ? 0 : 12, bw = Math.max(12, o.w * a - pad), bh = o.h * b - (o.k === 'text' ? 0 : 6);
  const ha = o.ink?.length && o.text ? .45 : 1; let fs = Math.round((o.fs || 18) * (SICHT.gross && o.k !== 'text' ? 1.3 : 1)), z = umbruch(o.text || '', fs, bw);
  if (o.k !== 'text') while (fs > 8 && z.length * fs * ZH > bh * ha) { fs--; z = umbruch(o.text || '', fs, bw); }
  return { fs, z, bw, bh, cy: o.y + o.h / 2 + dy * o.h - (ha < 1 ? bh * .27 : 0) };
}
function formSvg(o) {
  const t = passText(o), al = o.al || (o.k === 'text' ? 'start' : 'middle'), fill = o.fill || (o.k === 'text' ? 'none' : '#ffffff'), tc = o.tc || (o.k === 'text' ? '#231c33' : tinte(fill));
  let s = '';
  if (o.k === 'notiz') s = `<path d="M${r1(o.x + 3)} ${r1(o.y + 5)}h${r1(o.w)}v${r1(o.h)}h${r1(-o.w)}z" fill="#231c33" opacity=".13"/><path d="${formPfad('rechteck', o.x, o.y, o.w, o.h)}" fill="${fill}"/>`;
  else if (o.k === 'text') s = `<rect x="${r1(o.x)}" y="${r1(o.y)}" width="${r1(o.w)}" height="${r1(o.h)}" fill="${fill === 'none' ? 'transparent' : fill}"/>`;
  else s = `<path d="${formPfad(o.k, o.x, o.y, o.w, o.h)}" fill="${fill === 'none' ? 'transparent' : fill}"${o.op ? ` fill-opacity="${clamp(o.op, .1, 1)}"` : ''}${o.stroke === 'none' ? '' : ` stroke="${o.stroke || '#231c33'}" stroke-width="${o.lw || 2.5}" stroke-linejoin="round"`}/>`;
  if (o.text) s += textSvg(t.z, al === 'middle' ? o.x + o.w / 2 : al === 'end' ? o.x + o.w - (o.k === 'text' ? 0 : 10) : o.x + (o.k === 'text' ? 0 : 10), t.cy, t.fs, tc, al);
  if (o.ink?.length) { const B = tinteBox(o.ink), hh = o.text ? t.bh * .5 : t.bh, k = Math.min(t.bw / B.w, hh / B.h, .55), my = o.text ? t.cy + t.bh * .52 : t.cy; s += tinteSvg(o.ink, B, o.x + o.w / 2 - B.w * k / 2, my - B.h * k / 2, k, tc); }
  return s;
}
/* Diagramme mit Zahlen */
function chartSvg(o) {
  const d = o.data || [], x = o.x, y = o.y + (o.text ? 34 : 6), w = o.w, h = o.h - (o.text ? 34 : 6), max = Math.max(1e-9, ...d.map(e => e.w)), sum = d.reduce((a, e) => a + e.w, 0) || 1;
  const T = (t, X, Y, fs, al = 'middle', c = '#231c33') => `<text x="${r1(X)}" y="${r1(Y)}" font-family="Basis" font-size="${r1(fs)}" fill="${c}" text-anchor="${al}">${esc(t)}</text>`;
  const kurz = (t, fs, b) => { if (breite(t, fs) <= b) return t; while (t.length > 1 && breite(t + '…', fs) > b) t = t.slice(0, -1); return t + '…'; }, Z = v => String(r1(v)).replace('.', ',');
  let s = `<rect x="${r1(o.x)}" y="${r1(o.y)}" width="${r1(w)}" height="${r1(o.h)}" fill="transparent"/>`;
  if (o.text) s += T(kurz(o.text, 18, w), o.x + w / 2, o.y + 20, 18);
  if (!d.length) return s;
  if (o.kind === 'kreis') {
    const lw = Math.min(w * .5, 24 + Math.max(...d.map(e => breite(e.l + ' ' + Z(e.w), 14)))), r = Math.max(10, Math.min((w - lw - 16) / 2, h / 2 - 4)), cx = x + r + 4, cy = y + h / 2; let a = -Math.PI / 2;
    d.forEach((e, i) => {
      const b = a + e.w / sum * 2 * Math.PI, p = q => r1(cx + r * Math.cos(q)) + ' ' + r1(cy + r * Math.sin(q));
      s += e.w / sum > .9999 ? `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${e.c}"/>` : e.w ? `<path d="M${r1(cx)} ${r1(cy)}L${p(a)}A${r1(r)} ${r1(r)} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}Z" fill="${e.c}" stroke="#fff" stroke-width="2"/>` : ''; a = b;
      const ly = cy + (i - (d.length - 1) / 2) * Math.min(26, h / d.length); s += `<rect x="${r1(cx + r + 16)}" y="${r1(ly - 7)}" width="14" height="14" rx="4" fill="${e.c}"/>` + T(kurz(e.l + ' ' + Z(e.w), 14, w - 2 * r - 44), cx + r + 36, ly + 5, 14, 'start');
    });
  } else {
    const u = 26, H = h - u - 22, b = w / d.length, base = y + h - u;
    s += `<path d="M${r1(x)} ${r1(base)}h${r1(w)}" stroke="#231c33" stroke-width="2"/>`;
    const pt = d.map((e, i) => [x + b * (i + .5), base - e.w / max * H]);
    if (o.kind === 'linie') s += `<path d="M${pt.map(p => r1(p[0]) + ' ' + r1(p[1])).join('L')}" fill="none" stroke="${d[0].c}" stroke-width="4" stroke-linejoin="round"/>`;
    d.forEach((e, i) => {
      s += o.kind === 'linie' ? `<circle cx="${r1(pt[i][0])}" cy="${r1(pt[i][1])}" r="6" fill="${d[0].c}" stroke="#fff" stroke-width="2"/>` : `<rect x="${r1(x + b * i + b * .16)}" y="${r1(pt[i][1])}" width="${r1(b * .68)}" height="${r1(Math.max(0, base - pt[i][1]))}" rx="${r1(Math.min(6, b * .1))}" fill="${e.c}"/>`;
      s += T(Z(e.w), pt[i][0], pt[i][1] - 9, 14) + T(kurz(e.l, 13, b - 4), pt[i][0], base + 18, 13);
    });
  }
  return s;
}
const strichPfad = p => { if (p.length < 4) return `M${p[0]} ${p[1]}h.1`; let s = `M${p[0]} ${p[1]}`; for (let i = 2; i < p.length - 2; i += 2) s += `Q${p[i]} ${p[i + 1]} ${r1((p[i] + p[i + 2]) / 2)} ${r1((p[i + 1] + p[i + 3]) / 2)}`; return s + `L${p[p.length - 2]} ${p[p.length - 1]}`; };

/* ---------- Verbindungen ---------- */
const N4 = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
const mitte = b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const seitenPunkt = (b, s) => { const m = mitte(b), n = N4[s]; return { x: m.x + n[0] * b.w / 2, y: m.y + n[1] * b.h / 2 }; };
function schnitt(b, z) {
  const m = mitte(b), dx = z.x - m.x, dy = z.y - m.y; if (!dx && !dy) return m; const u = Math.abs(dx) / (b.w / 2 || 1), v = Math.abs(dy) / (b.h / 2 || 1);
  const t = b.k === 'kreis' || b.k === 'oval' ? 1 / Math.hypot(u, v) : b.k === 'raute' ? 1 / (u + v) : 1 / Math.max(u, v); return { x: m.x + dx * t, y: m.y + dy * t };
}
function winkelWeg(a, da, b, db) {
  const T = da[0] === 0, sw = p => T ? { x: p.y, y: p.x } : p; let A = sw(a), B = sw(b), dA = T ? da[1] : da[0], hB = T ? db[1] : db[0], vB = T ? db[0] : db[1]; const G = 26, p = [A], p1 = A.x + dA * G;
  if (hB) { const p2 = B.x + hB * G; if (hB === dA) { const x = dA > 0 ? Math.max(p1, p2) : Math.min(p1, p2); p.push({ x, y: A.y }, { x, y: B.y }); } else if ((p2 - p1) * dA >= -2 * G + 8) { const x = (A.x + B.x) / 2; p.push({ x, y: A.y }, { x, y: B.y }); } else { const y = (A.y + B.y) / 2; p.push({ x: p1, y: A.y }, { x: p1, y }, { x: p2, y }, { x: p2, y: B.y }); } }
  else if ((B.x - A.x) * dA > 0 && (A.y - B.y) * vB > 0) p.push({ x: B.x, y: A.y });
  else { const y = B.y + vB * G; p.push({ x: p1, y: A.y }, { x: p1, y }, { x: B.x, y }); }
  p.push(B); return p.map(sw);
}
function linie(o, B) {
  const g = e => e.id ? B.get(e.id) : { x: e.x, y: e.y, w: 0, h: 0 }, A = g(o.a), Z = g(o.b); if (!A || !Z) return null;
  const ma = mitte(A), mz = mitte(Z), st = o.st || 'gerade'; let a, b, d, m, ra, rb;
  if (st === 'kurve') { const l = Math.hypot(mz.x - ma.x, mz.y - ma.y) || 1, s = mz.x >= ma.x ? 1 : -1, c = { x: (ma.x + mz.x) / 2 + (mz.y - ma.y) / l * s * l * .28, y: (ma.y + mz.y) / 2 - Math.abs(mz.x - ma.x) * .3 - 20 }; a = schnitt(A, c); b = schnitt(Z, c); const u = Math.hypot(b.x - c.x, b.y - c.y) || 1, v = Math.hypot(a.x - c.x, a.y - c.y) || 1; rb = [(b.x - c.x) / u, (b.y - c.y) / u]; ra = [(a.x - c.x) / v, (a.y - c.y) / v]; d = `M${r1(a.x)} ${r1(a.y)}Q${r1(c.x)} ${r1(c.y)} ${r1(b.x)} ${r1(b.y)}`; m = { x: (a.x + 2 * c.x + b.x) / 4, y: (a.y + 2 * c.y + b.y) / 4 }; }
  else if (st === 'gerade') { a = o.sa && A.w ? seitenPunkt(A, o.sa) : A.w ? schnitt(A, o.sb && Z.w ? seitenPunkt(Z, o.sb) : mz) : ma; b = o.sb && Z.w ? seitenPunkt(Z, o.sb) : Z.w ? schnitt(Z, a) : mz; const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; rb = [(b.x - a.x) / l, (b.y - a.y) / l]; ra = [-rb[0], -rb[1]]; d = `M${r1(a.x)} ${r1(a.y)}L${r1(b.x)} ${r1(b.y)}`; m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  else {
    const dx = mz.x - ma.x, dy = mz.y - ma.y, wa = Math.abs(dx) - (A.w + Z.w) / 2 >= Math.abs(dy) - (A.h + Z.h) / 2;
    const s1 = o.sa || (wa ? dx > 0 ? 'e' : 'w' : dy > 0 ? 's' : 'n'), s2 = o.sb || (wa ? dx > 0 ? 'w' : 'e' : dy > 0 ? 'n' : 's'), n1 = N4[s1], n2 = N4[s2];
    a = seitenPunkt(A, s1); b = seitenPunkt(Z, s2); rb = [-n2[0], -n2[1]]; ra = [-n1[0], -n1[1]];
    if (st === 'bogen') { const l = Math.max(36, Math.hypot(b.x - a.x, b.y - a.y) * .42), c = { x: a.x + n1[0] * l, y: a.y + n1[1] * l }, e = { x: b.x + n2[0] * l, y: b.y + n2[1] * l }; d = `M${r1(a.x)} ${r1(a.y)}C${r1(c.x)} ${r1(c.y)} ${r1(e.x)} ${r1(e.y)} ${r1(b.x)} ${r1(b.y)}`; m = { x: (a.x + 3 * c.x + 3 * e.x + b.x) / 8, y: (a.y + 3 * c.y + 3 * e.y + b.y) / 8 }; }
    else { const p = winkelWeg(a, n1, b, n2); d = 'M' + p.map(q => r1(q.x) + ' ' + r1(q.y)).join('L'); let bi = 0, bl = -1; for (let i = 0; i < p.length - 1; i++) { const l = Math.hypot(p[i + 1].x - p[i].x, p[i + 1].y - p[i].y); if (l > bl) { bl = l; bi = i; } } m = { x: (p[bi].x + p[bi + 1].x) / 2, y: (p[bi].y + p[bi + 1].y) / 2 }; }
  }
  return { a, b, d, m, ra, rb };
}
function linieSvg(o, B, papier = '#ffffff') {
  const L = linie(o, B); if (!L) return ''; const c = o.col || '#231c33', w = o.lw || 3, S1 = 9 + w * 1.6;
  const sp = (p, r) => { const [ux, uy] = r, bx = p.x - ux * S1, by = p.y - uy * S1; return `<path d="M${r1(p.x)} ${r1(p.y)}L${r1(bx - uy * S1 * .5)} ${r1(by + ux * S1 * .5)}L${r1(bx + uy * S1 * .5)} ${r1(by - ux * S1 * .5)}Z" fill="${c}" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`; };
  let s = `<path d="${L.d}" fill="none" stroke="transparent" stroke-width="22"/><path d="${L.d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${w * 3} ${w * 2.4}"` : ''}/>`;
  if (o.hd !== 'ohne') s += sp(L.b, L.rb); if (o.hd === 'beide') s += sp(L.a, L.ra);
  if (o.text) { const z = umbruch(o.text, 15, 170), bw = Math.max(...z.map(t => breite(t, 15))) + 14, bh = z.length * 15 * ZH + 4; s += `<rect x="${r1(L.m.x - bw / 2)}" y="${r1(L.m.y - bh / 2)}" width="${r1(bw)}" height="${r1(bh)}" rx="7" fill="${papier}"/>` + textSvg(z, L.m.x, L.m.y, 15, '#231c33'); }
  return s;
}
const SEITEN = { hoch: [794, 1123, 'Hochformat A4'], quer: [1123, 794, 'Querformat A4'], quadrat: [900, 900, 'Quadrat'] };
function kasten(o) {
  if (o.t === 'p') { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < o.pts.length; i += 2) { a = Math.min(a, o.pts[i]); c = Math.max(c, o.pts[i]); b = Math.min(b, o.pts[i + 1]); d = Math.max(d, o.pts[i + 1]); } const w = (o.lw || 4) / 2; return { x: a - w, y: b - w, w: c - a + 2 * w, h: d - b + 2 * w }; }
  return { x: o.x, y: o.y, w: o.w, h: o.h, k: o.k };
}
const huelle = (l, r = 0) => { if (!l.length) return null; const a = Math.min(...l.map(b => b.x)) - r, b = Math.min(...l.map(b => b.y)) - r; return { x: a, y: b, w: Math.max(...l.map(b => b.x + b.w)) + r - a, h: Math.max(...l.map(b => b.y + b.h)) + r - b }; };
/* Punkte beim Abstimmen */
function punkte(D) {
  const v = D.get('vote'), T = new Map(); if (!v || v.del) return T;
  for (const o of D.values()) if (o.t === 'v' && !o.del && o.r === v.r && o.pkt) for (const k in o.pkt) if (o.pkt[k] > 0) { const e = D.get(k); if (e && !e.del) T.set(k, (T.get(k) || 0) + o.pkt[k]); }
  return T;
}
/* Alles zusammen: Liste von Teilen mit Kennung */
function baue(D, zu = new Set(), alles) {
  if (!alles) D = sicht(D);
  const M = metaVon(D), items = [], B = new Map();
  if (M.typ === 'mind') {
    const L = mindLayout(D, zu);
    if (L.extra.length) items.push({ id: '~achse', html: `<g fill="none" pointer-events="none">${L.extra.join('')}</g>` });
    for (const k of L.kanten) items.push({ id: 'e~' + k.id, html: `<path d="${k.d}" fill="none" stroke="${k.col}" stroke-width="${k.w}" stroke-linecap="round" pointer-events="none"/>` });
    for (const n of L.P.values()) B.set(n.id, { x: n.x - n.w / 2, y: n.y - n.h / 2, w: n.w, h: n.h, n });
    for (const o of D.values()) if (o.t === 'x' && !o.del) { const h = linieSvg({ ...o, st: 'kurve', dash: 1, lw: 2.5, col: o.col || '#6b6380' }, B); if (h) { items.push({ id: o.id, html: h }); const g = linie({ ...o, st: 'kurve' }, B); B.set(o.id, { x: g.m.x, y: g.m.y, w: 0, h: 0, linie: g }); } }
    for (const n of L.P.values()) items.push({ id: n.id, html: knotenSvg(n) });
    B.rand = L.P.rand;
  } else {
    const l = [...D.values()].filter(o => !o.del && 'sicpgh'.includes(o.t)).sort((a, b) => (a.z || 0) - (b.z || 0) || (a.id < b.id ? -1 : 1));
    for (const o of l) if (o.t !== 'c') B.set(o.id, kasten(o));
    for (const o of l) {
      let h = '';
      if (o.t === 's') h = formSvg(o);
      else if (o.t === 'i') h = `<image href="${o.src}" x="${r1(o.x)}" y="${r1(o.y)}" width="${r1(o.w)}" height="${r1(o.h)}" preserveAspectRatio="none"/>`;
      else if (o.t === 'g') { const s = Math.min(o.w, o.h); h = `<rect x="${r1(o.x)}" y="${r1(o.y)}" width="${r1(o.w)}" height="${r1(o.h)}" fill="transparent"/>` + symbol(o.ic, o.x + (o.w - s) / 2, o.y + (o.h - s) / 2, s, o.col || '#1f4fa6', 1.8); }
      else if (o.t === 'h') h = chartSvg(o);
      else if (o.t === 'p') { const d = strichPfad(o.pts); h = `<path d="${d}" fill="none" stroke="transparent" stroke-width="${(o.lw || 4) + 14}"/><path d="${d}" fill="none" stroke="${o.col || '#231c33'}" stroke-width="${o.lw || 4}" stroke-linecap="round" stroke-linejoin="round"${o.op ? ` opacity="${clamp(o.op, .1, 1)}"` : ''}/>`; }
      else if (o.t === 'c') { h = linieSvg(o, B, M.typ === 'info' ? M.col || '#ffffff' : '#ffffff'); const g = linie(o, B); if (g) B.set(o.id, { x: Math.min(g.a.x, g.b.x, g.m.x), y: Math.min(g.a.y, g.b.y, g.m.y), w: Math.max(g.a.x, g.b.x, g.m.x) - Math.min(g.a.x, g.b.x, g.m.x), h: Math.max(g.a.y, g.b.y, g.m.y) - Math.min(g.a.y, g.b.y, g.m.y), linie: g }); }
      if (h) items.push({ id: o.id, html: h });
    }
  }
  for (const [id, n] of punkte(D)) { const b = B.get(id); if (b && b.w !== undefined) { const t = String(n), w = 24 + t.length * 9; items.push({ id: 'v~' + id, html: `<g data-pkt="${id}"><rect x="${r1(b.x + b.w - w / 2)}" y="${r1(b.y - 15)}" width="${w}" height="26" rx="13" fill="#e2373f" stroke="#fff" stroke-width="2.5"/><circle cx="${r1(b.x + b.w - w / 2 + 12)}" cy="${r1(b.y - 2)}" r="4" fill="#fff"/><text x="${r1(b.x + b.w + 6)}" y="${r1(b.y + 3)}" text-anchor="middle" font-family="Fredoka" font-size="15" font-weight="600" fill="#fff">${t}</text></g>` }); } }
  const KO = new Map(); for (const o of D.values()) if (o.t === 'k' && !o.del && !o.ok) KO.set(o.ref, (KO.get(o.ref) || 0) + 1);
  for (const [id, n] of KO) { const b = B.get(id); if (b) { const x = b.linie ? b.linie.m.x : b.x, y = b.linie ? b.linie.m.y - 16 : b.y; items.push({ id: 'k~' + id, html: `<g data-kom="${id}" class="kom" style="cursor:pointer"><path d="M${r1(x - 16)} ${r1(y - 16)}h24a6 6 0 0 1 6 6v12a6 6 0 0 1 -6 6h-13l-7 7v-7h-4a6 6 0 0 1 -6 -6v-12a6 6 0 0 1 6 -6z" fill="#ffd23f" stroke="#231c33" stroke-width="1.8"/><text x="${r1(x - 4)}" y="${r1(y + 1)}" text-anchor="middle" font-family="Fredoka" font-size="14" font-weight="600" fill="#231c33">${n}</text></g>` }); } }
  let box;
  if (M.typ === 'info') { const p = SEITEN[M.page] || SEITEN.hoch; box = { x: 0, y: 0, w: p[0], h: p[1] }; }
  else { const l = [...B.values()]; if (B.rand) l.push({ ...B.rand, w: 0, h: 0 }); box = huelle(l, 40) || { x: 0, y: 0, w: 800, h: 500 }; }
  return { items, B, box };
}
/* Eigenständiges SVG, z. B. für Vorschaubilder und Export */
function svgVon(D, { zu, schrift = '', breite: bw, alles, export: ex } = {}) {
  const V = baue(D, zu, alles), b = V.box, M = metaVon(D), W = bw || b.w;
  return { w: b.w, h: b.h, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r1(b.x)} ${r1(b.y)} ${r1(b.w)} ${r1(b.h)}" width="${r1(W)}" height="${r1(W * b.h / b.w)}">${schrift ? `<style>${schrift}</style>` : ''}<rect x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}" fill="${M.typ === 'info' ? M.col || '#ffffff' : '#ffffff'}"/>${V.items.filter(i => !ex || !i.id.startsWith('k~')).map(i => i.html.replace(/<g data-falt="[^"]*" class="falt">.*?<\/g>/g, '')).join('')}</svg>` };
}
