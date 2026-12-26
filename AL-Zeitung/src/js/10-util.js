/* Kleine Helfer, Icons, Meldungen, Hilfe-Modus */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const uid=()=>Date.now().toString(36).slice(-5)+Math.random().toString(36).slice(2,8);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const klon=o=>JSON.parse(JSON.stringify(o));
const mische=(a,r=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const woerter=s=>(String(s||'').match(/\S+/g)||[]).length;
const datumLang=d=>{if(!d)return '';const x=new Date(d+'T12:00');return isNaN(x)?'':x.toLocaleDateString('de-CH',{day:'numeric',month:'long',year:'numeric'});};
const LS={get(k,d){try{const v=localStorage.getItem('alzeitung.'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('alzeitung.'+k,JSON.stringify(v));}catch(e){}}};
const IC={
 rahmen:'<rect x="4" y="6" width="16" height="12" rx="1"/>',wetter:'<circle cx="9" cy="8" r="3.500"/><path d="M9 1.500v1.500M3 8H1.500M4.500 3.500l1 1M13.500 3.500l-1 1"/><path d="M9 20h9a3.500 3.500 0 000-7 5 5 0 00-9.500 1A3 3 0 009 20z"/>',kalender:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',marke:'<path d="M3 12V4h8l10 10-8 8z"/><path d="M7.500 8.500h.1" stroke-width="3"/>',kuchen:'<path d="M4 21v-8h16v8zM4 17c2 0 2-1.500 4-1.500s2 1.500 4 1.500 2-1.500 4-1.500 2 1.500 4 1.500M12 13V8M12 5.500V4"/>',qr:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 19h3v1M20 18v2"/>',frage:'<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 114 2c-1 .7-1.500 1.200-1.500 2.300M12 17v.1"/>',rechnen:'<path d="M4 7h6M7 4v6M14 7h6M5 15l4 4M9 15l-4 4M14 15.500h6M14 19h6"/>',tabelle:'<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M9 4v16M3 14.500h18"/>',lupe:'<circle cx="10" cy="10" r="6.500"/><path d="M15 15l6 6M7.500 10h5M10 7.500v5"/>',mikro:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',ton:'<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/>',stopp:'<rect x="6" y="6" width="12" height="12" rx="1"/>',welt:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
 spalten:'<path d="M4 5h6M4 9h6M4 13h6M4 17h6M14 5h6M14 9h6M14 13h6M14 17h6"/>',voll:'<rect x="2" y="5" width="10" height="14"/><rect x="12" y="5" width="10" height="14"/>',
 uhr:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
 fit:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
 books:'<path d="M4 5h4v15H4zM10 5h4v15h-4zM15.5 6.5l3.8-1 3.2 13.5-3.8 1z"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
 up:'<path d="M6 15l6-6 6 6"/>',down:'<path d="M6 9l6 6 6-6"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
 photo:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
 print:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
 book:'<path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5zM12 6v14.5"/>',
 open:'<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v1"/><path d="M3 7v10a2 2 0 002 2h13l3-8H7l-3 8"/>',
 sparkle:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
 pencil:'<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13.5 6.5l4 4"/>',check:'<path d="M5 12l5 5 9-10"/>',warn:'<path d="M12 3.5L22 20H2z"/><path d="M12 10v5M12 17.6v.2"/>',
 text:'<path d="M5 5h14M5 9.5h14M5 14h14M5 18.5h8"/>',talk:'<path d="M4 5h11v8H9l-3 3v-3H4z"/><path d="M18 9h3v8h-2v3l-3-3h-5v-1.5"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',star:'<path d="M12 3.5l2.6 5.6 6 .7-4.500 4.100 1.200 6L12 16.900l-5.300 3 1.200-6L3.400 9.800l6-.7z"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7"/>',users:'<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 2.800-6 6.500-6s6.500 2 6.500 6"/><path d="M16 4.800a3.500 3.500 0 010 6.400M18 14.500c2.300.8 3.500 2.700 3.500 5.500"/>',
 ball:'<circle cx="12" cy="12" r="9"/><path d="M12 8l3.800 2.800-1.500 4.400H9.700l-1.500-4.400zM12 3v5M20.500 9.500l-4.700 1.300M17.500 19l-3.200-3.800M6.500 19l3.200-3.800M3.500 9.500l4.700 1.300"/>',
 chart:'<path d="M4 20V4M4 20h16"/><path d="M8 7h9M8 11h6M8 15h11" stroke-width="3"/>',pot:'<path d="M4 10h16v7a3 3 0 01-3 3H7a3 3 0 01-3-3zM2 12h2M20 12h2M9 3v3M12 2v4M15 3v3"/>',
 list:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.500 6h.1M4.500 12h.1M4.500 18h.1" stroke-width="3"/>',comic:'<rect x="3" y="4" width="8" height="16"/><rect x="13" y="4" width="8" height="7"/><rect x="13" y="13" width="8" height="7"/>',
 grid:'<path d="M3 3h6v18H3zM3 9h18v6H3zM15 9v12"/>',grid9:'<rect x="3" y="3" width="18" height="18"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',search:'<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',
 maze:'<path d="M3 8V3h18v18H3v-9M7 7h10v10H7v-5h6M11 21v-4"/>',smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14c1 2 2.500 3 4 3s3-1 4-3M9 9.500h.1M15 9.500h.1"/>',
 link:'<path d="M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1"/>',swap:'<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',flag:'<path d="M5 21V4M5 5h13l-3 4 3 4H5"/>',news:'<rect x="3" y="5" width="15" height="15" rx="1"/><path d="M18 9h3v9a2 2 0 01-3 1.700M6 9h9M6 12.500h4M6 16h4M12.500 12.500H15V16h-2.500z"/>',
 quote:'<path d="M9 7C6 8 4.500 10 4.500 13.500V17H10v-5H7.500M19 7c-3 1-4.500 3-4.500 6.500V17H20v-5h-2.500"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',next:'<path d="M5 12h14M13 6l6 6-6 6"/>',dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.1M15 15h.1M12 12h.1M15 9h.1M9 15h.1" stroke-width="3"/>'};
const icon=(n,s=20)=>`<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||''}</svg>`;
function toast(t,ms=2800){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(e._h);e._h=setTimeout(()=>e.classList.remove('show'),ms);}

/* ---------- Dialoge ---------- */
let modalZu=null;
function modal(html,{breit=false,zu=null,fest=false}={}){const m=$('#modal');m.innerHTML=`<div class="mcard${breit?' breit':''}" role="dialog" aria-modal="true"><button class="mh${HP.on?' on':''}${fest?' allein':''}" data-act="hilfe" data-h="Hilfe|Schaltet die Hilfe ein und aus." aria-label="Hilfe">?</button>${fest?'':`<button class="mx" data-act="modalZu" data-h="Schliessen|Schliesst dieses Fenster." aria-label="Schliessen">${icon('x')}</button>`}${html}</div>`;m.classList.remove('hidden');m.dataset.fest=fest?'1':'';modalZu=zu;return m.firstElementChild;}
function modalWeg(){const m=$('#modal');if(m.classList.contains('hidden'))return;m.classList.add('hidden');m.innerHTML='';const z=modalZu;modalZu=null;if(z)z();}
function frage(titel,text,ja='Ja',nein='Abbrechen',gefahr=false){return new Promise(ok=>{let r=false;const c=modal(`<h2>${esc(titel)}</h2><p>${esc(text)}</p><div class="btnrow re"><button class="btn" data-x="0">${esc(nein)}</button><button class="btn ${gefahr?'rot':'pri'}" data-x="1">${esc(ja)}</button></div>`,{zu:()=>ok(r)});c.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b){r=b.dataset.x==='1';modalWeg();}});c.querySelector('.pri,.rot').focus();});}

/* ---------- Dateien ---------- */
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);}
function dateiWahl(accept,cb){const i=$('#datei');i.value='';i.accept=accept;i.onchange=()=>{if(i.files[0])cb(i.files[0]);};i.click();}
const dateiName=s=>String(s||'Zeitung').replace(/[^\wäöüÄÖÜéèà -]/g,'').trim().replace(/\s+/g,'-')||'Zeitung';
function ladeBild(src){return new Promise((ok,nein)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>nein(new Error('Das Bild kann nicht gelesen werden.'));i.src=src;});}

/* ---------- Hilfe-Modus: Texte stehen als data-h="Titel|Erklärung" am Knopf ---------- */
const HP={on:false};
function hilfe(an){HP.on=an;document.body.classList.toggle('helpmode',an);$$('[data-act=hilfe]').forEach(b=>b.classList.toggle('on',an));$('#helpBar').classList.toggle('hidden',!an);if(!an){$('#helpTip').classList.add('hidden');$('#helpBox').classList.add('hidden');}}
const HILFE_FREI='#helpBtn,[data-act=hilfe],[data-act^="schritt"],[data-act^="seite:"],[data-act="modalZu"],[data-act^="reiter"]';
function hilfeZeig(e){if(!HP.on)return;const t=e.target.closest('[data-h]'),tip=$('#helpTip'),box=$('#helpBox');if(!t||t.dataset.act==='hilfe'){tip.classList.add('hidden');box.classList.add('hidden');return;}
 const[a,b]=t.dataset.h.split('|'),r=t.getBoundingClientRect();tip.innerHTML=`<b>${esc(a)}</b><span>${esc(b||'')}</span>`;tip.classList.remove('hidden');box.classList.remove('hidden');
 Object.assign(box.style,{left:r.left-4+'px',top:r.top-4+'px',width:r.width+8+'px',height:r.height+8+'px'});const w=tip.offsetWidth,h=tip.offsetHeight;
 let y=r.bottom+12;if(y+h>innerHeight-8)y=r.top-h-12;if(y<8)y=clamp(e.clientY+20,8,innerHeight-h-8);tip.style.left=clamp(r.left+r.width/2-w/2,8,innerWidth-w-8)+'px';tip.style.top=y+'px';}
document.addEventListener('pointermove',hilfeZeig);
document.addEventListener('pointerdown',e=>{hilfeZeig(e);if(HP.on&&!e.target.closest(HILFE_FREI)){e.preventDefault();e.stopPropagation();}},true);
document.addEventListener('click',e=>{if(HP.on&&!e.target.closest(HILFE_FREI)){e.preventDefault();e.stopPropagation();}},true);
