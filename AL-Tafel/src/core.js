'use strict';
/* ---------- Grundlagen ---------- */
const BEAM=location.hash==='#beamer',FILE=location.protocol==='file:',ORG=FILE?'*':location.origin;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,8)+Math.random().toString(36).slice(2,6);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rnd=n=>Math.floor(Math.random()*n),clone=o=>JSON.parse(JSON.stringify(o));
const shuffle=a=>{a=[...a];for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const ic=(n,x='')=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true" ${x}>${IC[n]||''}</svg>`;
const el=(html)=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild};
const setT=(e,t)=>{if(e&&e.textContent!==String(t))e.textContent=t};
const p2=n=>String(n).padStart(2,'0');
const okUrl=u=>{u=String(u||'').trim();if(!u)return'';if(!/^[a-z][a-z0-9+.-]*:/i.test(u))u='https://'+u;try{const x=new URL(u);return /^(https?|mailto):$/.test(x.protocol)?x.href:''}catch{return''}};
const okCol=(c,d='#1F3FA8')=>/^#[0-9a-f]{6}$/i.test(c)?c:d;
const lum=c=>{c=okCol(c,'#ffffff');const v=[1,3,5].map(i=>parseInt(c.substr(i,2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const onCol=c=>lum(c)>.32?'#1A1F36':'#FFFFFF';
const REDM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const PAL=['#C8372D','#E07B1A','#D9A400','#2E8B57','#148C94','#2B6CD4','#6A48C8','#B83A8E','#7A5236','#4A5170'];

/* ---------- Speicher ---------- */
let idb=null;const mem={kv:new Map,assets:new Map};
const openDb=()=>new Promise(r=>{try{const q=indexedDB.open('al-tafel',1);q.onupgradeneeded=()=>{q.result.createObjectStore('kv');q.result.createObjectStore('assets')};q.onsuccess=()=>r(idb=q.result);q.onerror=()=>r(null)}catch{r(null)}});
const tx=(st,mode,f)=>new Promise((ok,no)=>{const t=idb.transaction(st,mode),q=f(t.objectStore(st));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||Error('Speicher'))});
const dbGet=(st,k)=>idb?tx(st,'readonly',s=>s.get(k)):Promise.resolve(mem[st].get(k));
const dbSet=(st,k,v)=>idb?tx(st,'readwrite',s=>s.put(v,k)):(mem[st].set(k,v),Promise.reject(Error('kein Speicher')));
const dbDel=(st,k)=>idb?tx(st,'readwrite',s=>s.delete(k)):Promise.resolve(mem[st].delete(k));
const dbKeys=st=>idb?tx(st,'readonly',s=>s.getAllKeys()):Promise.resolve([...mem[st].keys()]);

/* ---------- Zustand ---------- */
const DEF={};               // Widget-Arten, siehe widgets.js
let D=null,P=0,DECKS=[];    // offene Mappe, Tafel, Verzeichnis {id,name,at,n}
let LISTS=[],PREF={fav:null,mode:'light',vol:.7,ink:{t:'pen',c:'#FFFFFF',w:7}};
let sel=new Set,anno=false,editing=null,spot=null,frozen=false,clip=null;
let undoS=[],redoS=[],lastTag='',lastTagAt=0;
const TR=new Map,LV={};     // flüchtige Daten je Widget, Pegel je Widget
const tr=id=>{let t=TR.get(id);if(!t)TR.set(id,t={});return t};
const page=()=>D.pages[P],vis=()=>[...page().w,...D.pins],allW=()=>[...D.pages.flatMap(p=>p.w),...D.pins];
const find=id=>allW().find(w=>w.id===id);
const isFront=()=>BEAM||document.body.classList.contains('show');
const SW=()=>1920,SH=()=>({'16:9':1080,'16:10':1200,'4:3':1440}[D?.ar]||1080);

function snap(tag){const n=Date.now();if(tag&&tag===lastTag&&n-lastTagAt<1500){lastTagAt=n;return}lastTag=tag||'';lastTagAt=n;undoS.push(JSON.stringify(D));if(undoS.length>80)undoS.shift();redoS=[];hist()}
function edit(f,tag){snap(tag);f();changed()}
function changed(){draw();save();send()}
function hist(){if(BEAM)return;$('#undo').disabled=!undoS.length;$('#redo').disabled=!redoS.length}
function step(a,b){if(!a.length)return;endText();const keep=new Map(allW().map(w=>[w.id,w.r]));b.push(JSON.stringify(D));D=JSON.parse(a.pop());for(const w of allW())if(keep.has(w.id))w.r=keep.get(w.id);P=clamp(P,0,D.pages.length-1);sel=new Set([...sel].filter(id=>vis().some(w=>w.id===id)));lastTag='';hist();tabs();changed();panel()}
const undo=()=>step(undoS,redoS),redo=()=>step(redoS,undoS);

let saveT=0,saving=false;
function save(){if(BEAM||!D)return;clearTimeout(saveT);status('Speichert …');saveT=setTimeout(saveNow,350)}
async function saveNow(){clearTimeout(saveT);saveT=0;if(!D)return;D.at=Date.now();const i=DECKS.findIndex(d=>d.id===D.id),m={id:D.id,name:D.name,at:D.at,n:D.pages.length};i<0?DECKS.unshift(m):DECKS[i]=m;
  try{await dbSet('kv','deck:'+D.id,clone(D));await dbSet('kv','last',{id:D.id,p:P});if(!saveT)status('Gespeichert')}catch(e){status('Nicht gespeichert',1)}}
const status=(t,bad)=>{const s=$('#saved');if(s){setT(s,t);s.classList.toggle('bad',!!bad);if(bad)s.title='Dieser Browser speichert hier nicht. Bitte die Mappe als Datei sichern.'}};
const savePref=()=>{if(!BEAM)dbSet('kv','pref',clone(PREF)).catch(()=>{})},saveLists=()=>dbSet('kv','lists',clone(LISTS)).catch(()=>status('Nicht gespeichert',1));

/* Bilder, Videos, PDF */
const URLS=new Map,WAITA=new Map;
async function getAsset(id){if(!id)return null;if(mem.assets.has(id))return mem.assets.get(id);if(BEAM){post({t:'need',id});return new Promise(r=>WAITA.set(id,[...(WAITA.get(id)||[]),r]))}const b=await dbGet('assets',id).catch(()=>null);if(b)mem.assets.set(id,b);return b||null}
async function assetUrl(id){if(URLS.has(id))return URLS.get(id);const b=await getAsset(id);if(!b)return'';if(!URLS.has(id))URLS.set(id,URL.createObjectURL(b));return URLS.get(id)}
async function putAsset(blob){const id='a'+uid();mem.assets.set(id,blob);try{await dbSet('assets',id,blob)}catch{toast('Die Datei passt nicht in den Speicher des Browsers. Sie ist nur sichtbar, bis das Fenster geschlossen wird.')}return id}
async function shrink(file,max=2400){if(/gif|svg/.test(file.type))return file;try{const b=await createImageBitmap(file);if(file.size<900000&&Math.max(b.width,b.height)<=max)return Object.assign(file,{});const k=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,/png|webp/.test(file.type)?'image/webp':'image/jpeg',.88))}catch{return null}}
const pick=(acc,multi)=>new Promise(r=>{const i=document.createElement('input');i.type='file';i.accept=acc;i.multiple=!!multi;i.onchange=()=>r(multi?[...i.files]:i.files[0]);i.click()});
const usedAssets=d=>{const s=new Set;JSON.stringify(d,(k,v)=>{if((k==='asset')&&v)s.add(v);return v});return s};

/* ---------- Beamer-Fenster ---------- */
let beamWin=null,sendT=0,lastState='';
const post=m=>{const t=BEAM?window.opener:beamWin;if(t&&!t.closed)try{t.postMessage({al:'tafel',...m},ORG)}catch{}};
function send(now){if(BEAM||frozen||!beamWin||beamWin.closed)return;if(now){sendT=0;const s=JSON.stringify({D:{...D,pages:[page()],trash:[]},spot,pool:pools(),vi:VI});if(s!==lastState||now===2){lastState=s;post({t:'state',s})}return}if(!sendT)sendT=setTimeout(()=>send(1),40)}
const pools=()=>{const o={};for(const w of vis())if(DEF[w.type].pool)o[w.id]=names(w);return o};let POOL={};
addEventListener('message',e=>{const m=e.data;if(!m||m.al!=='tafel')return;
  if(BEAM){if(e.source!==window.opener)return;
    if(m.t==='state'){const s=JSON.parse(m.s);D=s.D;P=0;spot=s.spot;POOL=s.pool;VI=s.vi||VI;$('#wait')?.remove();fitStage();draw()}
    if(m.t==='lv')Object.assign(LV,m.v);
    if(m.t==='asset'){mem.assets.set(m.id,m.b);for(const r of WAITA.get(m.id)||[])r(m.b);WAITA.delete(m.id)}
    if(m.t==='vid')DEF.video.remote(m);
  }else{let ok=false;try{ok=e.source.opener===window&&e.source.parent===e.source}catch{}if(!ok)return;
    if(m.t==='hello'){const neu=beamWin!==e.source;beamWin=e.source;if(neu||m.first){send(2);beamBtn()}}
    if(m.t==='need')getAsset(m.id).then(b=>b&&post({t:'asset',id:m.id,b}))}});
function openBeam(){if(beamWin&&!beamWin.closed){beamWin.focus();return}beamWin=window.open(location.href.split('#')[0]+'#beamer','al-tafel-beamer','popup,width=1100,height=660');if(!beamWin)toast('Der Browser hat das Fenster blockiert. Pop-ups für diese Seite bitte erlauben.');else toast('Das Beamer-Fenster auf den Beamer ziehen und dort auf «Vollbild» klicken.');beamBtn()}
function beamBtn(){const on=beamWin&&!beamWin.closed,b=$('#beamb');b.innerHTML=ic(frozen?'snowflake':'monitor-up')+`<span class="lb">${on?(frozen?'Standbild':'Beamer an'):'Beamer'}</span>`;b.setAttribute('aria-pressed',!!on);b.title=on?'Beamer: Standbild oder schliessen':'Tafel in einem zweiten Fenster für den Beamer zeigen'}

/* ---------- Bühne ---------- */
let K=1;const live=new Map,stage=$('#stage'),mainE=$('main');
function fitStage(){if(!D)return;const pad=isFront()?0:14,W=mainE.clientWidth-pad*2,H=mainE.clientHeight-pad*2;K=Math.max(.05,Math.min(W/SW(),H/SH()));stage.style.width=SW()+'px';stage.style.height=SH()+'px';stage.style.transform=`translate(${pad+(W-SW()*K)/2}px,${pad+(H-SH()*K)/2}px) scale(${K})`;stage.style.setProperty('--k',1/K);paintAnno();toolbar()}
const toS=e=>{const r=stage.getBoundingClientRect();return{x:(e.clientX-r.left)/K,y:(e.clientY-r.top)/K}};
const THEMES={hell:['Hell','#FFFFFF','#1A1F36','#1F3FA8'],dunkel:['Dunkel','#1A1E2A','#F2F4FB','#93A8FF'],tafel:['Tafel','#1C3B32','#F4F7F2','#F2C94C'],blau:['Blau','#DCE6FB','#14234F','#1F3FA8'],gruen:['Grün','#DDF1E3','#12361F','#23743F'],gelb:['Gelb','#FDEFB8','#3B2E00','#7A5B00'],rot:['Rot','#FBDDD8','#4A120D','#A9281C'],klarh:['Ohne Feld, weisse Schrift','','#FFFFFF','#F2C94C'],klard:['Ohne Feld, dunkle Schrift','','#1A1F36','#1F3FA8']};
function theme(n,w){const c=w.th==='eigen'?['',okCol(w.c1,'#ffffff'),okCol(w.c2,'#1a1f36'),okCol(w.c3)]:THEMES[w.th]||THEMES.hell,s=n.style;s.setProperty('--wb',c[1]||(c[2]==='#FFFFFF'?'#1c3b32':'#ffffff'));s.setProperty('--wi',c[2]);s.setProperty('--wa',c[3]);s.setProperty('--wx',onCol(c[3]));s.setProperty('--wq',`color-mix(in srgb,${c[2]} 13%,transparent)`);n.classList.toggle('klar',!c[1]||!!DEF[w.type].bare)}
function fit(b){for(const e of [b,...$$('[data-fit]',b)]){if(!e.dataset?.fit)continue;const [mn,mx]=e.dataset.fit.split(',').map(Number);if(!e.clientHeight)continue;let a=mn,z=mx;const ok=f=>{e.style.fontSize=f+'px';return e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1};if(ok(z))continue;for(let i=0;i<8;i++){const m=(a+z)/2;ok(m)?a=m:z=m}e.style.fontSize=a+'px'}}
const sizeOb=new ResizeObserver(es=>{for(const e of es){const n=e.target.closest('.wg');if(!n)continue;const L=live.get(n.dataset.id);if(L){fit(L.b);const w=vis().find(w=>w.id===n.dataset.id);if(w)DEF[w.type].size?.(L.b,w)}}});
let bgKey='';
function draw(){if(!D)return;const pg=page(),ws=vis(),ids=new Set(ws.map(w=>w.id));
  const k=JSON.stringify(pg.bg);if(k!==bgKey){bgKey=k;drawBg($('#bg'),pg.bg)}
  for(const [id,L] of live)if(!ids.has(id)){DEF[L.type].gone?.(L.b,L);sizeOb.unobserve(L.b);L.n.remove();live.delete(id)}
  for(const w of ws){const d=DEF[w.type];let L=live.get(w.id);
    if(!L){const n=el(`<div class="wg ${d.frame?'frame':''}" data-id="${esc(w.id)}" data-type="${w.type}"><div class="wt" hidden></div><div class="wb"></div></div>`);stage.append(n);L={n,b:n.lastElementChild,type:w.type,sig:null};live.set(w.id,L);sizeOb.observe(L.b)}
    const s=L.n.style,sp=spot===w.id;
    if(sp){const m=d.ratio?Math.min(SW()*.94/w.w,SH()*.92/w.h):0,W=m?w.w*m:SW()*.94,H=m?w.h*m:SH()*.92;s.left=(SW()-W)/2+'px';s.top=(SH()-H)/2+'px';s.width=W+'px';s.height=H+'px';s.transform='';s.zIndex=80001}
    else{s.left=w.x+'px';s.top=w.y+'px';s.width=w.w+'px';s.height=w.h+'px';s.transform=w.rot?`rotate(${w.rot}deg)`:'';s.zIndex=w.z}
    theme(L.n,w);L.n.classList.toggle('lock',!!w.lock);
    const t=L.n.firstElementChild;setT(t,w.n||'');t.hidden=!w.n;
    const sig=d.key?d.key(w):JSON.stringify([w.s,w.r,BEAM?POOL[w.id]:d.pool?names(w):0]);
    if(sig!==L.sig&&editing!==w.id){L.sig=sig;d.render(L.b,w,L);fit(L.b)}
    d.after?.(L.b,w,L)}
  let dim=$('#dim');if(spot&&ids.has(spot)){if(!dim)stage.append(dim=el('<div id="dim"></div>'))}else{dim?.remove();spot=null}
  const em=$('#empty');em.hidden=!!ws.length||isFront()||!!pg.ink.length;if(!em.hidden)em.innerHTML='<b>Leere Tafel</b>Unten ein Widget anklicken<br>oder ein Bild hierher ziehen';
  if(!BEAM)selBox();paintAnno()}

/* Auswahl, Griffe, Hilfslinien */
function selBox(){$$('.box',stage).forEach(b=>b.remove());if(isFront()||spot||anno)return toolbar();const ws=vis().filter(w=>sel.has(w.id));for(const w of ws){const b=el(`<div class="box ${ws.length>1?'multi':''}"></div>`);Object.assign(b.style,{left:w.x+'px',top:w.y+'px',width:w.w+'px',height:w.h+'px',transform:`rotate(${w.rot||0}deg)`});
    if(ws.length===1&&!w.lock){for(const [hx,hy] of DEF[w.type].ratio?[[-1,-1],[1,-1],[-1,1],[1,1]]:[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]]){const h=el('<i class="hd"></i>');h.style.left=(hx+1)*50+'%';h.style.top=(hy+1)*50+'%';h.style.cursor=hx*hy>0?'nwse-resize':hx*hy<0?'nesw-resize':hx?'ew-resize':'ns-resize';h.onpointerdown=e=>resize(e,w,hx,hy);b.append(h)}
      const r=el('<i class="hd rot" title="Drehen"></i>');r.style.left='50%';r.style.top=`calc(100% + 34px*var(--k))`;r.style.cursor='grab';r.onpointerdown=e=>rotate(e,w);b.append(r)}stage.append(b)}toolbar()}
function track(e,move,up){e.preventDefault();e.stopPropagation();const id=e.pointerId,m=v=>v.pointerId===id&&move(v),u=v=>{if(v.pointerId!==id)return;removeEventListener('pointermove',m);removeEventListener('pointerup',u);removeEventListener('pointercancel',u);up?.(v)};addEventListener('pointermove',m);addEventListener('pointerup',u);addEventListener('pointercancel',u)}
function resize(e,w,hx,hy){const a=toS(e),o={...w},t=(w.rot||0)*Math.PI/180,c=Math.cos(t),s=Math.sin(t),d=DEF[w.type];let first=true;track(e,v=>{if(first){snap();first=false}const b=toS(v),dx=b.x-a.x,dy=b.y-a.y,lx=dx*c+dy*s,ly=-dx*s+dy*c;let W=Math.max(d.minw||90,o.w+hx*lx),H=Math.max(d.minh||60,o.h+hy*ly);if((d.ratio||v.shiftKey)&&hx&&hy){const k=Math.max(W/o.w,H/o.h);W=o.w*k;H=o.h*k}const sx=hx*(W-o.w)/2,sy=hy*(H-o.h)/2,cx=o.x+o.w/2+sx*c-sy*s,cy=o.y+o.h/2+sx*s+sy*c;w.w=W;w.h=H;w.x=cx-W/2;w.y=cy-H/2;draw();send()},()=>{if(!first)changed()})}
function rotate(e,w){let first=true;const cx=w.x+w.w/2,cy=w.y+w.h/2;track(e,v=>{if(first){snap();first=false}const b=toS(v);let r=Math.atan2(b.y-cy,b.x-cx)*180/Math.PI-90;r=((r%360)+360)%360;for(const q of [0,45,90,135,180,225,270,315,360])if(Math.abs(r-q)<4)r=q%360;w.rot=Math.round(r);draw();send()},()=>{if(!first)changed()})}
function guides(l){$$('.guide',stage).forEach(g=>g.remove());for(const [ax,v] of l){const g=el('<div class="guide"></div>');Object.assign(g.style,ax==='x'?{left:v+'px',top:0,bottom:0,width:2/K+'px'}:{top:v+'px',left:0,right:0,height:2/K+'px'});stage.append(g)}}
function dragSel(e){const ws=vis().filter(w=>sel.has(w.id)&&!w.lock);if(!ws.length)return;const a=toS(e),o=ws.map(w=>[w.x,w.y]),ox=Math.min(...ws.map(w=>w.x)),oy=Math.min(...ws.map(w=>w.y)),bw=Math.max(...ws.map(w=>w.x+w.w))-ox,bh=Math.max(...ws.map(w=>w.y+w.h))-oy;
  const oth=vis().filter(w=>!sel.has(w.id)&&!w.rot),gx=[0,SW()/2,SW(),...oth.flatMap(w=>[w.x,w.x+w.w/2,w.x+w.w])],gy=[0,SH()/2,SH(),...oth.flatMap(w=>[w.y,w.y+w.h/2,w.y+w.h])];let mv=false;
  track(e,v=>{const b=toS(v);let dx=b.x-a.x,dy=b.y-a.y;if(!mv){if(Math.hypot(dx,dy)*K<5)return;snap();mv=true;document.body.style.cursor='grabbing'}
    const gl=[];if(!v.altKey){const near=(list,p,l)=>{let best=null;for(const g of list)for(const q of [0,l/2,l]){const d=g-(p+q);if(Math.abs(d)<9/K&&(!best||Math.abs(d)<Math.abs(best[0])))best=[d,g]}return best};const x=near(gx,ox+dx,bw),y=near(gy,oy+dy,bh);if(x){dx+=x[0];gl.push(['x',x[1]])}if(y){dy+=y[0];gl.push(['y',y[1]])}}
    ws.forEach((w,i)=>{w.x=clamp(o[i][0]+dx,60-w.w,SW()-60);w.y=clamp(o[i][1]+dy,60-w.h,SH()-60)});draw();send();guides(isFront()?[]:gl)},()=>{guides([]);document.body.style.cursor='';if(mv)changed()})}
const INTER='button,input,select,textarea,a,video,iframe,canvas.dr,[contenteditable=true],[data-own]';
function select(ids,add){const s=new Set(add?sel:[]);for(const id of ids){const w=find(id),g=w?.grp;const all=g?vis().filter(x=>x.grp===g).map(x=>x.id):[id];const has=add&&s.has(id);all.forEach(i=>has?s.delete(i):s.add(i))}sel=s;selBox();inkBar();if(!$('#panel').hidden)panel(sel.size===1?'w':0)}
stage.addEventListener('pointerdown',e=>{if(BEAM||anno||e.button>0)return;closeMenu();
  if(e.target.id==='dim'){spot=null;return changed()}
  const n=e.target.closest('.wg');if(n){const id=n.dataset.id;if(editing&&editing!==id)endText();
    if(spot)return;const inter=e.target.closest(INTER);
    if(e.shiftKey||e.ctrlKey||e.metaKey){if(!inter)select([id],true)}else if(!sel.has(id))select([id]);
    if(inter||editing===id)return;if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();dragSel(e);return}
  if(e.target.closest('.box'))return;endText();if(spot){spot=null;return changed()}
  if(!e.shiftKey)select([]);if(isFront())return;const a=toS(e),base=new Set(sel);let m=null;track(e,v=>{const b=toS(v),x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),w=Math.abs(a.x-b.x),h=Math.abs(a.y-b.y);if(!m){if(w+h<12/K)return;stage.append(m=el('<div id="marq"></div>'))}Object.assign(m.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});sel=new Set([...base,...vis().filter(q=>q.x<x+w&&q.x+q.w>x&&q.y<y+h&&q.y+q.h>y).map(q=>q.id)]);selBox()},()=>{m?.remove();if(m)select([...sel])})});
stage.addEventListener('click',e=>{const b=e.target.closest('[data-a]'),n=e.target.closest('.wg');if(!b||!n||BEAM)return;const w=find(n.dataset.id);if(w)DEF[w.type].act?.[b.dataset.a]?.(w,b,e)});
stage.addEventListener('dblclick',e=>{const n=e.target.closest('.wg');if(!n||BEAM||e.target.closest(INTER))return;const w=find(n.dataset.id);if(w.type==='text')editText(w);else if(!isFront()&&!spot)panel('w')});
stage.addEventListener('contextmenu',e=>{const n=e.target.closest('.wg');if(!n||isFront()||anno)return;e.preventDefault();if(!sel.has(n.dataset.id))select([n.dataset.id]);moreMenu(e.clientX,e.clientY)});
stage.addEventListener('dragstart',e=>e.preventDefault());

/* ---------- Widgets hinzufügen und bearbeiten ---------- */
const topZ=()=>Math.max(1,...vis().map(w=>w.z||1))+1;
function mk(type,o={}){const d=DEF[type],{s,...x}=o;return{id:uid(),type,x:0,y:0,w:d.w,h:d.h,rot:0,z:1,th:d.th||'hell',n:'',s:{...clone(typeof d.s==='function'?d.s():d.s||{}),...s},r:clone(d.r||{}),...x}}
function place(w){const o=vis();let best=null;const fits=(x,y)=>!o.some(q=>q.x<x+w.w+20&&q.x+q.w+20>x&&q.y<y+w.h+20&&q.y+q.h+20>y);const cx=(SW()-w.w)/2,cy=(SH()-w.h)/2;for(let y=40;y+w.h<=SH()-40;y+=40)for(let x=40;x+w.w<=SW()-40;x+=40)if(fits(x,y)){const d=Math.hypot(x-cx,y-cy);if(!best||d<best[0])best=[d,x,y]}const j=(o.length%6)*36;w.x=best?best[1]:clamp(cx+j,20,Math.max(20,SW()-w.w));w.y=best?best[2]:clamp(cy+j,20,Math.max(20,SH()-w.h))}
function add(type,o){endText();if(type==='bg')return panel('bg');const w=mk(type,o);if(!o||o.x==null)place(w);w.z=topZ();edit(()=>page().w.push(w));sel=new Set([w.id]);spot=null;setAnno(false);selBox();inkBar();if(type==='text'&&!w.s.html)editText(w);else if(DEF[type].open&&!isFront())panel('w');else if(!$('#panel').hidden)panel('w');DEF[type].added?.(w);return w}
const selW=()=>vis().filter(w=>sel.has(w.id));
function del(){const ws=selW().filter(w=>!w.lock);if(!ws.length)return toast('Gesperrte Widgets lassen sich nicht löschen.');edit(()=>{const s=new Set(ws.map(w=>w.id));D.trash=[...ws.map(w=>({k:'w',at:Date.now(),v:clone(w)})),...D.trash].slice(0,30);page().w=page().w.filter(w=>!s.has(w.id));D.pins=D.pins.filter(w=>!s.has(w.id))});select([]);panel(0);toast(ws.length>1?ws.length+' Widgets gelöscht':'Widget gelöscht',['Rückgängig',undo])}
function dup(ws=selW(),off=40){if(!ws.length)return;const g={},n=ws.map(w=>{const c=clone(w);c.id=uid();c.x+=off;c.y+=off;c.lock=false;if(c.grp)c.grp=g[c.grp]??=uid();return c});edit(()=>{let z=topZ();n.forEach(w=>w.z=z++);page().w.push(...n)});select(n.map(w=>w.id))}
const layer=f=>edit(()=>{const zs=vis().map(w=>w.z||1);selW().forEach((w,i)=>w.z=f?Math.max(...zs)+1+i:Math.min(...zs)-1-i);const mn=Math.min(...vis().map(w=>w.z));if(mn<1)vis().forEach(w=>w.z+=1-mn)});
function align(m){const ws=selW().filter(w=>!w.lock);const one=ws.length===1,x0=one?0:Math.min(...ws.map(w=>w.x)),x1=one?SW():Math.max(...ws.map(w=>w.x+w.w)),y0=one?0:Math.min(...ws.map(w=>w.y)),y1=one?SH():Math.max(...ws.map(w=>w.y+w.h));edit(()=>{if(m==='vx'||m==='vy'){const [p,l]=m==='vx'?['x','w']:['y','h'],s=[...ws].sort((a,b)=>a[p]-b[p]),A=m==='vx'?x0:y0,B=m==='vx'?x1:y1,gap=(B-A-s.reduce((t,w)=>t+w[l],0))/(s.length-1);let q=A;for(const w of s){w[p]=q;q+=w[l]+gap}return}for(const w of ws){if(m==='l')w.x=x0;if(m==='c')w.x=(x0+x1-w.w)/2;if(m==='r')w.x=x1-w.w;if(m==='t')w.y=y0;if(m==='m')w.y=(y0+y1-w.h)/2;if(m==='b')w.y=y1-w.h}})}
function pin(w){edit(()=>{if(D.pins.includes(w)){D.pins=D.pins.filter(q=>q!==w);page().w.push(w)}else{for(const p of D.pages)p.w=p.w.filter(q=>q!==w);D.pins.push(w)}});panel()}
function toolbar(){const tb=$('#tb');if(BEAM)return;const ws=D?selW():[];if(!ws.length||isFront()||spot||anno){tb.hidden=true;return}
  const key=JSON.stringify([ws.map(w=>[w.id,w.lock]),editing]);if(tb.dataset.k!==key||tb.hidden){tb.dataset.k=key;tb.hidden=false;editing?textBar(tb):wBar(tb,ws)}
  const r=stage.getBoundingClientRect(),m=mainE.getBoundingClientRect(),x0=Math.min(...ws.map(w=>w.x))*K+r.left-m.left,x1=Math.max(...ws.map(w=>w.x+w.w))*K+r.left-m.left,y0=Math.min(...ws.map(w=>w.y))*K+r.top-m.top,y1=Math.max(...ws.map(w=>w.y+w.h))*K+r.top-m.top,h=tb.offsetHeight,W=tb.offsetWidth;let y=y0-h-10;if(y<4)y=y1+48+h<m.height?y1+46:4;tb.style.left=clamp((x0+x1-W)/2,4,Math.max(4,m.width-W-4))+'px';tb.style.top=y+'px'}
const tbtn=(i,t,f,o={})=>{const b=el(`<button title="${esc(t)}" aria-label="${esc(t)}" ${o.p!=null?`aria-pressed="${!!o.p}"`:''}>${i?ic(i):''}${o.l?esc(o.l):''}</button>`);b.onclick=f;if(o.hold)b.onpointerdown=e=>e.preventDefault();return b};
function wBar(tb,ws){tb.replaceChildren();const w=ws[0],one=ws.length===1;const mv=tbtn('move','Verschieben',()=>{});mv.className='mv';mv.onpointerdown=e=>dragSel(e);tb.append(mv);
  if(one){if(w.type==='text')tb.append(tbtn('pencil','Schreiben',()=>editText(w),{l:'Schreiben'}));tb.append(tbtn('settings-2','Einstellungen',()=>panel($('#panel').hidden?'w':0),{l:'Einstellungen'}),tbtn('maximize-2','Gross zeigen',()=>{spot=w.id;sel=new Set;panel(0);changed()}))}
  else{for(const [i,t,m] of [['align-start-vertical','Links ausrichten','l'],['align-center-vertical','Waagrecht zentrieren','c'],['align-start-horizontal','Oben ausrichten','t'],['align-center-horizontal','Senkrecht zentrieren','m'],['align-horizontal-space-between','Waagrecht verteilen','vx'],['align-vertical-space-between','Senkrecht verteilen','vy']])tb.append(tbtn(i,t,()=>align(m)));const g=ws.every(w=>w.grp&&w.grp===ws[0].grp);tb.append(tbtn(g?'ungroup':'group',g?'Gruppe auflösen':'Gruppieren',()=>{const id=g?null:uid();edit(()=>ws.forEach(w=>id?w.grp=id:delete w.grp));tb.dataset.k='';toolbar()}))}
  const lk=ws.every(w=>w.lock);tb.append(tbtn(lk?'lock':'lock-open',lk?'Entsperren':'Sperren (nicht mehr verschiebbar)',()=>edit(()=>ws.forEach(w=>w.lock=!lk)),{p:lk}),tbtn('copy','Duplizieren (Ctrl+D)',()=>dup()),tbtn('trash-2','Löschen (Entf)',del),tbtn('ellipsis','Mehr',e=>{const r=e.currentTarget.getBoundingClientRect();moreMenu(r.left,r.bottom+4)}))}
function moreMenu(x,y){const ws=selW(),w=ws[0];if(!w)return;const pn=D.pins.includes(w);menu(x,y,[ws.length===1&&['settings-2','Einstellungen',()=>panel('w')],['copy','Kopieren',copy,'Ctrl+C'],['copy-plus','Duplizieren',()=>dup(),'Ctrl+D'],['scissors','Ausschneiden',()=>{copy();del()},'Ctrl+X'],0,['bring-to-front','Ganz nach vorne',()=>layer(1)],['send-to-back','Ganz nach hinten',()=>layer(0)],ws.length===1&&['align-center-vertical','In die Mitte der Tafel',()=>{align('c');align('m')}],ws.length===1&&[pn?'pin-off':'pin',pn?'Nur auf dieser Tafel zeigen':'Auf allen Tafeln zeigen',()=>pin(w)],0,['trash-2','Löschen',del,'Entf','bad']])}
let menuE=null;function closeMenu(){menuE?.remove();menuE=null}
function menu(x,y,items){closeMenu();menuE=el('<div class="menu" role="menu"></div>');for(const i of items){if(i===0){menuE.append(el('<hr>'));continue}if(!i)continue;const b=el(`<button role="menuitem" class="${i[4]||''}">${ic(i[0])}<span>${esc(i[1])}</span>${i[3]?`<kbd>${esc(i[3])}</kbd>`:''}</button>`);b.onclick=()=>{closeMenu();i[2]()};menuE.append(b)}document.body.append(menuE);const r=menuE.getBoundingClientRect();menuE.style.left=clamp(x,6,innerWidth-r.width-6)+'px';menuE.style.top=clamp(y,6,innerHeight-r.height-6)+'px';menuE.firstElementChild.focus()}
addEventListener('pointerdown',e=>{if(menuE&&!e.target.closest('.menu'))closeMenu()},true);
const copy=()=>{const ws=selW();if(!ws.length)return;clip=clone(ws);toast(ws.length>1?ws.length+' Widgets kopiert':'Widget kopiert')};
let toastT=0;function toast(t,act){if(BEAM)return;const b=$('#toast');b.replaceChildren(document.createTextNode(t));if(act){const a=el(`<button>${esc(act[0])}</button>`);a.onclick=()=>{b.hidden=true;act[1]()};b.append(a)}b.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>b.hidden=true,act?7000:4500)}

/* ---------- Text schreiben ---------- */
const OKTAG=new Set(['B','STRONG','I','EM','U','S','STRIKE','BR','DIV','P','H2','UL','OL','LI','SPAN','FONT','A']);
function clean(html){const d=new DOMParser().parseFromString('<body>'+html,'text/html');const go=n=>{for(const c of [...n.childNodes]){if(c.nodeType===3)continue;if(c.nodeType!==1||/^(SCRIPT|STYLE|IFRAME|OBJECT|SVG|TEMPLATE|TITLE|HEAD)$/i.test(c.tagName)){c.remove();continue}go(c);if(!OKTAG.has(c.tagName)){c.replaceWith(...c.childNodes);continue}const st={},s=c.style;for(const k of ['color','backgroundColor','textAlign','fontWeight','fontStyle','textDecorationLine'])if(s[k]&&!/url|expression/i.test(s[k]))st[k]=s[k];const href=c.tagName==='A'?okUrl(c.getAttribute('href')):'',fc=c.tagName==='FONT'?c.getAttribute('color'):'';for(const a of [...c.attributes])c.removeAttribute(a.name);Object.assign(c.style,st);if(fc)c.style.color=fc;if(href){c.href=href;c.target='_blank';c.rel='noopener'}}};go(d.body);return d.body.innerHTML}
function editText(w){if(BEAM||w.lock&&!isFront()&&0)return;endText();if(!sel.has(w.id)||sel.size>1)select([w.id]);const e=live.get(w.id)?.b.querySelector('.w-text');if(!e)return;snap();editing=w.id;e.contentEditable='true';e.focus();const r=document.createRange();r.selectNodeContents(e);r.collapse(false);getSelection().removeAllRanges();getSelection().addRange(r);
  e.oninput=()=>{w.s.html=clean(e.innerHTML);fit(live.get(w.id).b);save();send()};e.onpaste=v=>{const t=v.clipboardData.getData('text/plain');if(t){v.preventDefault();v.stopPropagation();document.execCommand('insertText',false,t)}};toolbar()}
function endText(){if(!editing)return;const w=find(editing),L=live.get(editing);editing=null;if(L){const e=L.b.querySelector('.w-text');if(e){e.contentEditable='false';e.oninput=null;if(w){w.s.html=clean(e.innerHTML).replace(/^(<br>|<div><br><\/div>)$/,'');L.sig=null}e.blur()}}changed();toolbar()}
function textBar(tb){tb.replaceChildren();const w=find(editing),x=(c,v)=>()=>{document.execCommand('styleWithCSS',false,true);document.execCommand(c,false,v);const e=live.get(w.id).b.querySelector('.w-text');w.s.html=clean(e.innerHTML);fit(live.get(w.id).b);save();send()},H={hold:1};
  tb.append(tbtn('heading','Titel',()=>{const v=document.queryCommandValue('formatBlock');x('formatBlock',/h2/i.test(v)?'div':'h2')()},H),tbtn('bold','Fett (Ctrl+B)',x('bold'),H),tbtn('italic','Kursiv (Ctrl+I)',x('italic'),H),tbtn('underline','Unterstrichen (Ctrl+U)',x('underline'),H),tbtn('strikethrough','Durchgestrichen',x('strikeThrough'),H),tbtn('list','Aufzählung',x('insertUnorderedList'),H),tbtn('list-ordered','Nummerierung',x('insertOrderedList'),H));
  const sz=d=>()=>{w.s.size=clamp(Math.round(w.s.size*d),16,400);const e=live.get(w.id).b.querySelector('.w-text');e.dataset.fit='14,'+w.s.size;fit(live.get(w.id).b);save();send()};tb.append(tbtn('a-arrow-down','Kleiner',sz(1/1.15),H),tbtn('a-arrow-up','Grösser',sz(1.15),H));
  for(const [i,t,v] of [['text-align-start','Links','left'],['text-align-center','Mitte','center'],['text-align-end','Rechts','right']])tb.append(tbtn(i,t,()=>{w.s.al=v;live.get(w.id).b.querySelector('.w-text').style.textAlign=v;save();send()},H));
  for(const c of ['#C8372D','#23743F','#2B6CD4']){const b=tbtn('type','Textfarbe',x('foreColor',c),H);b.style.color=c;tb.append(b)}const n=tbtn('type','Normale Textfarbe',()=>x('removeFormat')(),H);const m=tbtn('highlighter','Markieren',x('hiliteColor','#FFE14D'),H);tb.append(n,m,tbtn('check','Fertig (Esc)',endText,{l:'Fertig'}))}

/* ---------- Einstellungen ---------- */
let pMode=0,pSide=null;
function panel(m=pMode){const p=$('#panel');if(BEAM)return;if(m==='w'&&sel.size!==1)m=0;pMode=m;p.hidden=!m||isFront();if(p.hidden)return;const b=$('#pbody'),top=b.dataset.k===m+[...sel]?b.scrollTop:0;b.dataset.k=m+[...sel];b.replaceChildren();
  if(m==='bg'){$('h2',p).textContent='Hintergrund';bgPanel(b)}else{const w=selW()[0],d=DEF[w.type];$('h2',p).textContent=d.name;if(pSide==null||pSide.id!==w.id&&!pSide.fix)pSide={id:w.id,left:w.x+w.w/2>SW()/2};
    b.append(...(d.set?.(w)||[]).filter(Boolean).map(f=>field(w,f)));if(!d.bare)b.append(field(w,{t:'title'}));if(!d.bare)b.append(themeField(w))}
  p.style.left=pSide?.left?'8px':'auto';p.style.right=pSide?.left?'auto':'8px';b.scrollTop=top}
function themeField(w){const f=el('<div class="fd"><b>Farben</b><div class="sw"></div><div class="row"></div></div>'),s=$('.sw',f);for(const [k,t] of Object.entries(THEMES)){const b=el(`<button title="${t[0]}" aria-label="${t[0]}" aria-pressed="${w.th===k}">Aa</button>`);b.style.cssText=t[1]?`background:${t[1]};color:${t[2]}`:`background:repeating-conic-gradient(#8a93a5 0 25%,#aab1bf 0 50%) 0/12px 12px;color:${t[2]}`;b.onclick=()=>{edit(()=>w.th=k);panel()};s.append(b)}
  const r=$('.row',f);const own=el(`<button class="b" aria-pressed="${w.th==='eigen'}">Eigene Farben</button>`);own.onclick=()=>{edit(()=>{const t=THEMES[w.th]||THEMES.hell;w.c1??=t[1]||'#FFFFFF';w.c2??=t[2];w.c3??=t[3];w.th='eigen'});panel()};r.append(own);if(w.th==='eigen')for(const [k,t] of [['c1','Feld'],['c2','Schrift'],['c3','Akzent']]){const l=el(`<label class="soft">${t}<br><input type="color" value="${okCol(w[k])}"></label>`);$('input',l).oninput=e=>edit(()=>w[k]=e.target.value,'col'+k);r.append(l)}return f}
/* Ein Einstellungsfeld. o=Objekt, das geändert wird (normal w.s) */
function field(w,f){const o=f.o||w.s,put=(v,re)=>{edit(()=>{o[f.k]=v;f.on?.(v)},f.k+w.id);if(re||f.re)panel()};let e;
  const wrap=(inner)=>el(`<label class="fd"><span>${esc(f.l)}</span>${inner}</label>`);
  switch(f.t){
  case'title':e=el(`<label class="fd"><span>Titel über dem Widget</span><input class="f" value="${esc(w.n)}" placeholder="Kein Titel"></label>`);$('input',e).oninput=v=>edit(()=>w.n=v.target.value,'n'+w.id);break;
  case'range':{const u=v=>f.f?f.f(v):v+(f.u||'');e=wrap(`<div class="row"><input class="g" type="range" min="${f.min}" max="${f.max}" step="${f.step||1}" value="${+o[f.k]}"><output style="min-width:62px;text-align:right" class="tn">${u(o[f.k])}</output></div>`);$('input',e).oninput=v=>{$('output',e).textContent=u(+v.target.value);put(+v.target.value)};break}
  case'num':e=wrap(`<input class="f" type="number" min="${f.min}" max="${f.max}" value="${+o[f.k]}">`);$('input',e).onchange=v=>{const n=clamp(Math.round(+v.target.value||0),f.min,f.max);v.target.value=n;put(n)};break;
  case'text':case'date':case'time':e=wrap(`<input class="f" type="${f.t}" value="${esc(o[f.k])}" placeholder="${esc(f.ph||'')}">`);$('input',e).oninput=v=>put(v.target.value);break;
  case'area':e=wrap(`<textarea class="f" rows="${f.rows||4}" placeholder="${esc(f.ph||'')}">${esc(o[f.k])}</textarea>`);$('textarea',e).oninput=v=>put(v.target.value);break;
  case'chk':e=el(`<label class="chk"><input type="checkbox" ${o[f.k]?'checked':''}><span>${esc(f.l)}</span></label>`);$('input',e).onchange=v=>put(v.target.checked,1);break;
  case'sel':e=wrap(`<select class="f">${f.opt.map(([v,t])=>`<option value="${esc(v)}" ${String(o[f.k])===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select>`);$('select',e).onchange=v=>put(v.target.value,1);break;
  case'seg':e=el(`<div class="fd"><b>${esc(f.l)}</b><div class="seg"></div></div>`);for(const [v,t] of f.opt){const b=el(`<button class="b" aria-pressed="${o[f.k]===v}">${esc(t)}</button>`);b.onclick=()=>put(v,1);$('.seg',e).append(b)}break;
  case'ton':e=wrap(`<div class="row"><select class="f g">${Object.entries(TONE).map(([v,t])=>`<option value="${v}" ${o[f.k]===v?'selected':''}>${t[0]}</option>`).join('')}</select><button type="button" class="b ic" aria-label="Anhören">${ic('play')}</button></div>`);$('select',e).onchange=v=>{put(v.target.value);play(v.target.value)};$('button',e).onclick=()=>play(o[f.k]);break;
  case'btn':e=el(`<button class="b">${f.i?ic(f.i):''}${esc(f.l)}</button>`);e.onclick=()=>f.do(e);break;
  case'note':e=el(`<p class="soft" style="margin:0">${esc(f.l)}</p>`);break;
  case'icons':e=el(`<div class="fd"><b>${esc(f.l)}</b><div class="igrid"></div></div>`);for(const i of f.opt){const b=el(`<button aria-pressed="${o[f.k]===i}" aria-label="${i}">${ic(i)}</button>`);b.onclick=()=>put(i,1);$('.igrid',e).append(b)}break;
  case'cols':e=el(`<div class="fd"><b>${esc(f.l)}</b><div class="sw"></div></div>`);for(const c of f.opt||PAL){const b=el(`<button aria-label="Farbe ${c}" aria-pressed="${o[f.k]===c}" style="background:${c}"></button>`);b.onclick=()=>put(c,1);$('.sw',e).append(b)}break;
  case'list':e=listField(w,f);break;
  case'rows':e=rowsField(w,f,o);break;
  case'el':e=f.el;break}
  return e}
function rowsField(w,f,o){const e=el(`<div class="fd"><b>${esc(f.l)}</b><div class="rows"></div></div>`),c=$('.rows',e),L=o[f.k];
  L.forEach((r,i)=>{const n=el('<div class="rw"></div>');for(const q of f.cols){let x;const tag=f.k+i+q.k+w.id;
      if(q.t==='icon'){x=el(`<button class="x" title="Symbol wählen" aria-label="Symbol wählen">${ic(r[q.k]||'image-plus')}</button>`);x.onclick=()=>iconDlg(v=>{edit(()=>r[q.k]=v);panel()})}
      else if(q.t==='color'){x=el(`<input type="color" value="${okCol(r[q.k])}" aria-label="Farbe" style="width:38px;height:38px">`);x.oninput=()=>edit(()=>r[q.k]=x.value,tag)}
      else{x=el(`<input class="f" type="${q.t||'text'}" value="${esc(r[q.k])}" placeholder="${esc(q.ph||'')}" title="${esc(q.ph||'')}" aria-label="${esc(q.ph||'')}" style="${q.w?`width:${q.w}px;flex:none`:q.br?'flex:1 1 100%;order:9':'flex:1 1 90px'}">`);x.oninput=()=>edit(()=>r[q.k]=q.t==='number'?clamp(+x.value||0,q.min??-9999,q.max??9999):x.value,tag);x.onkeydown=v=>{if(v.key==='Enter'){edit(()=>L.splice(i+1,0,f.add(i+1)));panel();$$('.rw',$('#pbody'))[i+1]?.querySelector('input.f')?.focus()}}}n.append(x)}
    const s=el('<span style="display:flex;margin-left:auto"></span>');const up=el(`<button class="x" aria-label="Nach oben" ${i?'':'disabled'}>${ic('chevron-up')}</button>`);up.onclick=()=>{edit(()=>L.splice(i-1,0,L.splice(i,1)[0]));panel()};const rm=el(`<button class="x" aria-label="Entfernen">${ic('x')}</button>`);rm.onclick=()=>{edit(()=>L.splice(i,1));panel()};s.append(up,rm);n.append(s);c.append(n)});
  if(!f.max||L.length<f.max){const a=el(`<button class="b">${ic('plus')}${esc(f.addl||'Zeile')}</button>`);a.onclick=()=>{edit(()=>L.push(f.add(L.length)));panel();const r=$$('.rows .rw',$('#pbody'));r[r.length-1]?.querySelector('input.f')?.focus()};e.append(a)}return e}
function iconDlg(cb){const d=dlg('Symbol wählen',el(`<div><div class="igrid">${['',...SYM].map(i=>`<button data-i="${i}" aria-label="${i||'Kein Symbol'}">${i?ic(i):'–'}</button>`).join('')}</div></div>`));d.onclick=e=>{const b=e.target.closest('[data-i]');if(b){d.close();cb(b.dataset.i)}}}

/* ---------- Namenslisten ---------- */
const lines=t=>String(t||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
const curList=w=>LISTS.find(l=>l.id===w.s.src)||(w.s.src?null:LISTS.find(l=>l.def)||LISTS[0])||null;
function names(w){if(BEAM)return POOL[w.id]||[];const a=new Set(w.s.away||[]);const n=w.s.src==='own'?lines(w.s.own):curList(w)?.n||[];return n.filter(x=>!a.has(x))}
function listField(w,f){const own=w.s.src==='own',all=own?lines(w.s.own):curList(w)?.n||[],e=el(`<div class="fd"><b>Namen</b><div class="row"><select class="f g" aria-label="Namensliste">${LISTS.length?`<option value="">Standardliste (${esc((LISTS.find(l=>l.def)||LISTS[0]).name)})</option>`:'<option value="">Noch keine Liste</option>'}${LISTS.map(l=>`<option value="${l.id}" ${w.s.src===l.id?'selected':''}>${esc(l.name)}</option>`).join('')}<option value="own" ${own?'selected':''}>Nur für dieses Widget</option></select><button class="b">Listen</button></div></div>`);
  $('select',e).onchange=v=>{edit(()=>{w.s.src=v.target.value;w.s.away=[]});panel()};$('button',e).onclick=()=>listsDlg();
  if(own){const t=el(`<textarea class="f" rows="6" placeholder="Ein Name pro Zeile">${esc(w.s.own)}</textarea>`);t.oninput=()=>edit(()=>w.s.own=t.value,'own'+w.id);t.onchange=()=>panel();e.append(t)}
  if(all.length){const aw=new Set(w.s.away||[]),d=el(`<details ${aw.size?'open':''}><summary style="font-weight:600;cursor:pointer;padding:4px 0">Heute abwesend${aw.size?' ('+aw.size+')':''}</summary><div class="seg"></div></details>`);for(const n of [...new Set(all)]){const b=el(`<button class="b" style="flex:0 0 auto" aria-pressed="${aw.has(n)}">${esc(n)}</button>`);b.onclick=()=>{aw.has(n)?aw.delete(n):aw.add(n);edit(()=>w.s.away=[...aw]);b.setAttribute('aria-pressed',aw.has(n))};$('.seg',d).append(b)}e.append(d)}
  return e}
function listsDlg(id){let cur=LISTS.find(l=>l.id===id)||LISTS[0];const body=el('<div class="two"></div>');const d=dlg('Namenslisten',body);
  const neu=(name,n)=>{cur={id:uid(),name,n,rules:[],def:!LISTS.length};LISTS.push(cur);saveLists();go()};
  const done=()=>{draw();send();panel()};d.addEventListener('close',done);
  const go=()=>{body.innerHTML=`<div class="lst">${LISTS.map(l=>`<button class="b" data-l="${l.id}" aria-pressed="${l===cur}">${ic(l.def?'star':'users')}<span style="overflow:hidden;text-overflow:ellipsis">${esc(l.name)}</span></button>`).join('')}<button class="b" data-x="new">${ic('plus')}Neue Liste</button><button class="b" data-x="imp">${ic('file-up')}Textdatei öffnen</button></div>`;
    const r=el('<div style="display:flex;flex-direction:column;gap:14px"></div>');body.append(r);
    if(!cur){r.innerHTML='<p style="margin:0">Mit einer Namensliste verteilen Sie Gruppen und losen Kinder aus. Eine Textdatei mit einem Namen pro Zeile genügt, oder Sie tippen die Namen ein. Die Listen bleiben auf diesem Computer.</p>';return}
    r.innerHTML=`<label class="fd"><span>Name der Liste</span><input class="f" id="ln" value="${esc(cur.name)}"></label><label class="fd"><span>Kinder, ein Name pro Zeile (<span id="lc">${cur.n.length}</span>)</span><textarea class="f" id="lt" rows="9">${esc(cur.n.join('\n'))}</textarea></label><div class="fd"><b>Regeln für Gruppen</b><span class="soft" style="font-weight:400">Nur hier sichtbar, nie auf der Tafel.</span><div class="rows" id="rl"></div></div><div class="row"><button class="b" id="ld" aria-pressed="${!!cur.def}">${ic('star')}Standardliste</button><button class="b" id="lx">${ic('file-down')}Als Textdatei</button><button class="b bad" id="lr">${ic('trash-2')}Liste löschen</button></div>`;
    $('#ln',r).oninput=e=>{cur.name=e.target.value||'Liste';saveLists()};$('#ln',r).onchange=go;
    $('#lt',r).oninput=e=>{cur.n=[...new Set(lines(e.target.value))];$('#lc',r).textContent=cur.n.length;saveLists()};$('#lt',r).onchange=()=>rules();
    $('#ld',r).onclick=()=>{LISTS.forEach(l=>l.def=l===cur);saveLists();go()};$('#lx',r).onclick=()=>dl(new Blob([cur.n.join('\r\n')],{type:'text/plain'}),cur.name+'.txt');
    $('#lr',r).onclick=e=>sure(e.currentTarget,()=>{LISTS=LISTS.filter(l=>l!==cur);cur=LISTS[0];if(cur&&!LISTS.some(l=>l.def))cur.def=true;saveLists();go()});
    const rules=()=>{const b=$('#rl',r);b.innerHTML='';const op=v=>`<option value=""></option>`+cur.n.map(n=>`<option ${n===v?'selected':''}>${esc(n)}</option>`).join('');cur.rules.forEach((q,i)=>{const x=el(`<div class="rw"><select class="f" style="flex:1 1 100px">${op(q.a)}</select><select class="f" style="width:130px"><option value="no">nie mit</option><option value="yes" ${q.k==='yes'?'selected':''}>immer mit</option></select><select class="f" style="flex:1 1 100px">${op(q.b)}</select><button class="x" aria-label="Regel entfernen">${ic('x')}</button></div>`),s=$$('select',x);s.forEach((y,j)=>y.onchange=()=>{q[['a','k','b'][j]]=y.value;saveLists()});$('button',x).onclick=()=>{cur.rules.splice(i,1);saveLists();rules()};b.append(x)});const a=el(`<button class="b">${ic('plus')}Regel</button>`);a.onclick=()=>{cur.rules.push({a:'',b:'',k:'no'});rules()};b.append(a)};rules()};
  body.onclick=async e=>{const l=e.target.closest('[data-l]'),x=e.target.closest('[data-x]')?.dataset.x;if(l){cur=LISTS.find(q=>q.id===l.dataset.l);go()}if(x==='new')neu('Neue Liste',[]);if(x==='imp'){const f=await pick('.txt,.csv,text/plain');if(f){const b=await f.arrayBuffer();let t=new TextDecoder().decode(b);if(t.includes('\ufffd'))t=new TextDecoder('windows-1252').decode(b);neu(f.name.replace(/\.\w+$/,''),[...new Set(lines(t.replace(/^\ufeff/,'')))])}}};go()}
function sure(b,f){if(b.dataset.s){f();return}b.dataset.s=1;const h=b.innerHTML;b.textContent='Wirklich löschen?';setTimeout(()=>{if(b.isConnected){b.innerHTML=h;delete b.dataset.s}},3500)}

/* ---------- Dialoge ---------- */
function dlg(title,body){const d=el(`<dialog aria-label="${esc(title)}"><div class="dh"><h2>${esc(title)}</h2><button class="b ic" aria-label="Schliessen">${ic('x')}</button></div><div class="db"></div></dialog>`);$('.db',d).append(body);$('.dh button',d).onclick=()=>d.close();d.addEventListener('close',()=>d.remove());d.addEventListener('pointerdown',e=>{if(e.target===d)d.close()});document.body.append(d);d.showModal();return d}
function ask(title,label,val,cb,btn='Speichern'){const f=el(`<form class="fd" style="gap:12px"><label class="fd"><span>${esc(label)}</span><input class="f" value="${esc(val)}"></label><div class="row" style="justify-content:flex-end"><button class="b main">${esc(btn)}</button></div></form>`),d=dlg(title,f);d.style.width='min(440px,94vw)';$('input',f).select();f.onsubmit=e=>{e.preventDefault();const v=$('input',f).value.trim();d.close();if(v)cb(v)}}

/* ---------- Stift ---------- */
const INKC=['#FFFFFF','#1A1F36','#FFE14D','#FF9F43','#FF6B6B','#C8372D','#4CD787','#23743F','#6FB1FF','#2B6CD4','#D58CFF'];
let inkUndoLbl=0;
function paint(c,items,k,W){const x=c.getContext('2d');x.lineCap=x.lineJoin='round';for(const i of items){const p=i.p;x.globalAlpha=i.t==='mark'?.38:1;x.strokeStyle=x.fillStyle=i.c;const w=i.w*(i.t==='mark'?4:1)*k;x.lineWidth=w;const X=n=>p[n*3]*k,Y=n=>p[n*3+1]*k,n=p.length/3,L=n-1;
    if(i.t==='pen'||i.t==='mark'){x.beginPath();x.moveTo(X(0),Y(0));if(n===1)x.lineTo(X(0)+.1,Y(0));for(let j=1;j<L;j++)x.quadraticCurveTo(X(j),Y(j),(X(j)+X(j+1))/2,(Y(j)+Y(j+1))/2);if(n>1)x.lineTo(X(L),Y(L));x.stroke()}
    else if(i.t==='brush'){for(let j=0;j<n;j++){x.lineWidth=Math.max(.5,w*(.35+p[j*3+2]*1.9));x.beginPath();x.moveTo(X(Math.max(0,j-1)),Y(Math.max(0,j-1)));x.lineTo(X(j)+(n===1?.1:0),Y(j));x.stroke()}}
    else{const a=X(0),b=Y(0),e=X(L),f=Y(L);x.beginPath();if(i.t==='rect')x.rect(a,b,e-a,f-b);else if(i.t==='oval')x.ellipse((a+e)/2,(b+f)/2,Math.abs(e-a)/2,Math.abs(f-b)/2,0,0,7);else{x.moveTo(a,b);x.lineTo(e,f)}if(i.f&&(i.t==='rect'||i.t==='oval')){x.globalAlpha=.3;x.fill();x.globalAlpha=1}x.stroke();
      if(i.t==='arrow'){const g=Math.atan2(f-b,e-a),h=Math.max(16*k,w*3.4);x.beginPath();x.moveTo(e-h*Math.cos(g-.5),f-h*Math.sin(g-.5));x.lineTo(e,f);x.lineTo(e-h*Math.cos(g+.5),f-h*Math.sin(g+.5));x.stroke()}}}x.globalAlpha=1}
const hitInk=(i,x,y,r)=>{const p=i.p;const seg=(ax,ay,bx,by)=>{const d=(bx-ax)**2+(by-ay)**2,t=d?clamp(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/d,0,1):0;return Math.hypot(ax+t*(bx-ax)-x,ay+t*(by-ay)-y)<r+i.w};const L=p.length-3;if(i.t==='rect'){const [a,b]=p,c=p[L],d=p[L+1];return seg(a,b,c,b)||seg(c,b,c,d)||seg(c,d,a,d)||seg(a,d,a,b)}if(i.t==='oval'){const cx=(p[0]+p[L])/2,cy=(p[1]+p[L+1])/2,q=Math.hypot((x-cx)/(Math.abs(p[L]-p[0])/2||1),(y-cy)/(Math.abs(p[L+1]-p[1])/2||1));return Math.abs(q-1)<.2}for(let j=0;j<=L;j+=3)if(seg(p[Math.max(0,j-3)],p[Math.max(0,j-2)],p[j],p[j+1]))return true;return false};
/* get(): Liste; W: Breite in Zeicheneinheiten */
function inkOn(c,get,W,repaint){c.addEventListener('pointerdown',e=>{if(BEAM||e.button>0)return;const T=PREF.ink;if(c.id!=='ink'&&!isDrawing(c))return;e.stopPropagation();const wid=c.closest('.wg')?.dataset.id;if(wid&&!sel.has(wid))select([wid]);const at=v=>{const k=W()/c.clientWidth;return[v.offsetX*k,v.offsetY*k]};let [x,y]=at(e);c.setPointerCapture(e.pointerId);snap();let it=null;const er=T.t==='eraser'||e.pointerType==='pen'&&(e.buttons&32);
    const rub=()=>{const l=get();for(let i=l.length-1;i>=0;i--)if(hitInk(l[i],x,y,14))l.splice(i,1)};const pr=v=>v.pointerType==='mouse'||!v.pressure?.4:v.pressure;
    if(er)rub();else{it={t:T.t,c:T.c,w:T.w,f:!!T.f,p:[+x.toFixed(1),+y.toFixed(1),+pr(e).toFixed(2)]};get().push(it)}repaint();
    const mv=v=>{if(v.pointerId!==e.pointerId)return;[x,y]=at(v);if(er){rub();return repaint()}const free=/pen|brush|mark/.test(it.t);if(!free){let [a,b]=it.p;if(v.shiftKey){const dx=x-a,dy=y-b;if(it.t==='rect'||it.t==='oval'){const m=Math.max(Math.abs(dx),Math.abs(dy));x=a+m*Math.sign(dx||1);y=b+m*Math.sign(dy||1)}else if(Math.abs(dx)>Math.abs(dy))y=b;else x=a}it.p.length=3}it.p.push(+x.toFixed(1),+y.toFixed(1),+pr(v).toFixed(2));repaint();send()};
    const up=v=>{if(v.pointerId!==e.pointerId)return;c.removeEventListener('pointermove',mv);c.removeEventListener('pointerup',up);c.removeEventListener('pointercancel',up);changed()};c.addEventListener('pointermove',mv);c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up)})}
function sizeC(c,w,h){const q=Math.min(2,K*(devicePixelRatio||1)*1.0||1),a=Math.max(1,Math.round(w*Math.max(q,.6))),b=Math.max(1,Math.round(h*Math.max(q,.6)));if(c.width!==a||c.height!==b){c.width=a;c.height=b}else c.getContext('2d').clearRect(0,0,a,b)}
function paintAnno(){if(!D)return;const c=$('#ink');sizeC(c,SW(),SH());paint(c,page().ink,c.width/SW());c.style.zIndex=spot?80002:90000}
const isDrawing=c=>{const w=find(c.closest('.wg')?.dataset.id);return w&&(w.type==='draw'||w.type==='pdf'&&tr(w.id).pen)};
function setAnno(v){if(anno===v)return;anno=v;endText();if(v){sel=new Set;if(!$('#panel').hidden)panel(0)}document.body.classList.toggle('anno',v);selBox();inkBar();bar()}
function inkTarget(){if(anno)return{l:'Tafel',a:page().ink};const w=sel.size===1&&selW()[0];if(w&&w.type==='draw')return{a:w.s.items,w};if(w&&w.type==='pdf'&&tr(w.id).pen)return{a:DEF.pdf.items(w),w};return null}
function inkBar(){const b=$('#inkbar');if(BEAM)return;const t=inkTarget();b.hidden=!t||!!editing;if(b.hidden)return;b.replaceChildren();const T=PREF.ink,set=(k,v)=>()=>{T[k]=v;savePref();inkBar()};
  for(const [k,i,l] of [['pen','pencil','Stift'],['brush','brush','Pinsel, reagiert auf Druck'],['mark','highlighter','Leuchtstift'],['line','minus','Linie (Umschalt: gerade)'],['arrow','move-up-right','Pfeil'],['rect','square','Rechteck (Umschalt: Quadrat)'],['oval','circle','Ellipse (Umschalt: Kreis)'],['eraser','eraser','Radierer']]){const x=tbtn(i,l,set('t',k),{p:T.t===k});b.append(x)}
  if(T.t==='rect'||T.t==='oval')b.append(tbtn('paint-bucket','Fläche füllen',set('f',!T.f),{p:!!T.f}));
  b.append(el('<span class="sep"></span>'));for(const w of [4,7,14,26]){const x=el(`<button class="d" aria-label="Strichdicke ${w}" aria-pressed="${T.w===w}"><i style="width:${5+w*.8}px;height:${5+w*.8}px"></i></button>`);x.onclick=set('w',w);b.append(x)}
  b.append(el('<span class="sep"></span>'));for(const c of INKC){const x=el(`<button class="c" style="--c:${c}" aria-label="Farbe ${c}" aria-pressed="${T.c===c}"></button>`);x.onclick=set('c',c);b.append(x)}const cp=el(`<input type="color" value="${okCol(T.c)}" title="Eigene Farbe" aria-label="Eigene Farbe" style="width:36px;height:36px">`);cp.onchange=()=>set('c',cp.value)();b.append(cp,el('<span class="sep"></span>'),tbtn('undo-2','Rückgängig',undo),tbtn('brush-cleaning','Alles wegwischen',()=>{const q=inkTarget().a;if(q.length)edit(()=>q.length=0)}));
  if(anno)b.append(tbtn('check','Stift weglegen (Esc)',()=>setAnno(false),{l:'Fertig'}))}

/* ---------- Töne ---------- */
let AC=null;const TONE={gong:['Gong'],schule:['Schulglocke'],klingel:['Klingel'],triangel:['Triangel'],holz:['Holzblock'],drei:['Dreiklang'],aus:['Kein Ton']};
function ac(){AC??=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}
function play(n){if(BEAM||n==='aus'||!TONE[n])return;try{const a=ac(),t0=a.currentTime+.02,m=a.createGain();m.gain.value=PREF.vol*.8;m.connect(a.destination);const o=(f,t,d,g,type='sine')=>{const s=a.createOscillator(),e=a.createGain();s.type=type;s.frequency.value=f;e.gain.setValueAtTime(0,t0+t);e.gain.linearRampToValueAtTime(g,t0+t+.008);e.gain.exponentialRampToValueAtTime(.0008,t0+t+d);s.connect(e).connect(m);s.start(t0+t);s.stop(t0+t+d+.05)};
  if(n==='gong')for(const [f,g,d] of [[110,.5,4.5],[164,.25,3.6],[221,.3,3],[297,.18,2.4],[369,.12,1.8],[523,.06,1]])o(f,0,d,g);
  if(n==='schule')for(let i=0;i<34;i++){const f=i%2?1:.94;o(1180*f,i*.055,.22,.22,'triangle');o(2790*f,i*.055,.14,.1);o(3950*f,i*.055,.08,.05)}
  if(n==='klingel')for(const [t,f] of [[0,880],[.45,698]]){o(f,t,1.6,.4);o(f*2.01,t,1,.14);o(f*3,t,.5,.05)}
  if(n==='triangel')for(const [f,g] of [[2093,.3],[4500,.16],[6270,.08]])o(f,0,2.6,g);
  if(n==='holz')for(const t of [0,.2])for(const [f,g] of [[820,.6],[1330,.25]])o(f,t,.09,g);
  if(n==='drei')[523,659,784,1046].forEach((f,i)=>{o(f,i*.17,1.2,.3);o(f*2,i*.17,.6,.07)});}catch{}}
function tick(){if(BEAM)return;try{const a=ac(),s=a.createOscillator(),g=a.createGain();s.frequency.value=1300;g.gain.setValueAtTime(PREF.vol*.12,a.currentTime);g.gain.exponentialRampToValueAtTime(.0005,a.currentTime+.04);s.connect(g).connect(a.destination);s.start();s.stop(a.currentTime+.05)}catch{}}

/* ---------- Mikrofon: misst nur den Pegel, nimmt nichts auf ---------- */
const MIC={on:false,lvl:0,an:null,buf:null,st:null,dev:''};
async function micOn(){if(MIC.on)return true;if(!navigator.mediaDevices?.getUserMedia){toast('Dieser Browser gibt hier kein Mikrofon frei. Bitte Chrome oder Edge verwenden.');return false}try{MIC.st=await navigator.mediaDevices.getUserMedia({audio:{deviceId:PREF.mic?{ideal:PREF.mic}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false}});const a=ac();MIC.an=a.createAnalyser();MIC.an.fftSize=2048;MIC.src=a.createMediaStreamSource(MIC.st);MIC.src.connect(MIC.an);MIC.buf=new Float32Array(2048);MIC.on=true;MIC.st.getAudioTracks()[0].onended=()=>{MIC.on=false;reMic()};reMic();return true}catch(e){toast(e.name==='NotFoundError'?'Kein Mikrofon gefunden. Bitte eines anschliessen.':'Das Mikrofon ist blockiert. In der Adressleiste auf das Symbol links klicken und das Mikrofon erlauben.');return false}}
function micOff(){MIC.st?.getTracks().forEach(t=>t.stop());MIC.src?.disconnect();MIC.on=false;reMic()}
const reMic=()=>{for(const L of live.values())if(L.type==='sound'||L.type==='ampel')L.sig=null;draw();panel()};
function micRead(){if(!MIC.on)return;MIC.an.getFloatTimeDomainData(MIC.buf);let s=0;for(const v of MIC.buf)s+=v*v;const db=20*Math.log10(Math.sqrt(s/MIC.buf.length)+1e-7);MIC.lvl=clamp((db+72)/60*100,0,100)}
/* geglätteter Pegel 0..100 eines Widgets */
function level(w,dt){const t=tr(w.id),v=clamp(MIC.lvl+(w.s.sens-50)*.8,0,100);t.l??=v;t.l+=(v-t.l)*(1-Math.exp(-dt/Math.max(.05,w.s.smooth)));return LV[w.id]=t.l}

/* ---------- Taktgeber ---------- */
let lastT=0;
function beat(){if(!D||BEAM)return;const n=Date.now(),dt=Math.min(1,(n-lastT)/1000||.1);lastT=n;micRead();vBeat(n);let ch=false;for(const w of allW()){const f=DEF[w.type].bg;if(f&&f(w,n,dt))ch=true}if(ch)changed();if(MIC.on&&beamWin&&!frozen)post({t:'lv',v:LV})}
function clockStart(){try{const u=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),100)'],{type:'text/javascript'})),k=new Worker(u);k.onmessage=beat;k.onerror=()=>setInterval(beat,100)}catch{setInterval(beat,100)}}
function frame(){const n=Date.now();if(D)for(const w of vis()){const d=DEF[w.type],L=live.get(w.id);if(d.tick&&L)d.tick(L.b,w,n,L)}requestAnimationFrame(frame)}
