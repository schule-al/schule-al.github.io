/* ---------- Menü am Ort: «Mehr», Rechtsklick auf Seiten, Arbeiten auf der Startseite ----------
   punkte: [{i,t,attr,tu,rot,aus}] – attr trägt data-do/data-wz (auch für den Hilfe-Modus), tu läuft statt des allgemeinen Klicks. */
let menueVon=null;
function menueZu(fokus){const m=$('#menue');if(!m)return;m.remove();const v=menueVon;menueVon=null;v?.setAttribute?.('aria-expanded','false');if(fokus)v?.focus?.()}
function menue(ort,punkte,titel='Menü'){const war=menueVon;menueZu();if(war&&war===ort)return;const el=document.createElement('div');el.id='menue';el.setAttribute('role','menu');el.setAttribute('aria-label',titel);
  el.innerHTML=(titel?`<small>${esc(titel)}</small>`:'')+punkte.map((p,n)=>`<button type="button" role="menuitem" data-n="${n}" ${p.attr||''} class="${p.rot?'rot':''}" ${p.aus?'disabled':''}>${ic(p.i.i)}<span>${p.t}</span></button>`).join('');
  document.body.append(el);const r=ort.getBoundingClientRect?.(),x=r?r.left:ort.x,y=r?r.bottom+6:ort.y,w=el.offsetWidth,h=el.offsetHeight;el.style.left=klemm(x,8,Math.max(8,innerWidth-w-8))+'px';el.style.top=(y+h>innerHeight-8?Math.max(8,(r?r.top-6:y)-h):y)+'px';
  menueVon=r?ort:null;menueVon?.setAttribute('aria-expanded','true');
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const p=punkte[+b.dataset.n];if(p.tu){e.stopPropagation();menueZu();p.tu()}else setTimeout(menueZu)});
  if(!HP.on)el.querySelector('button:not(:disabled)')?.focus({preventScroll:true})}
document.addEventListener('pointerdown',e=>{if($('#menue')&&!e.target.closest?.('#menue')&&!(menueVon&&menueVon.contains(e.target)))menueZu()},true);
addEventListener('keydown',e=>{const m=$('#menue');if(!m||HP.on)return;if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();e.stopImmediatePropagation();return menueZu(true)}const l=[...m.querySelectorAll('button:not(:disabled)')],n=l.indexOf(document.activeElement),d={ArrowDown:1,ArrowUp:-1}[e.key];if(d){e.preventDefault();e.stopImmediatePropagation();l[(n+d+l.length)%l.length].focus()}},true);
addEventListener('resize',()=>menueZu());document.addEventListener('scroll',e=>{if(!e.target.closest?.('#menue'))menueZu()},true);

/* ---------- Rechtsklick oder langes Drücken auf eine Seite ---------- */
function seitenMenue(i,ort){const P=D.pages[i];if(!P)return;const viele=modus==='seiten'&&gewaehlt.has(P.id)&&gewaehlt.size>1,ids=viele?new Set(gewaehlt):new Set([P.id]);
  if(modus==='seiten'&&!viele){gewaehlt=new Set(ids);$$('.kachel').forEach(k=>{const an=ids.has(k.dataset.pid);k.classList.toggle('an',an);k.setAttribute('aria-pressed',an)});leiste()}
  const tu=k=>async()=>{gewaehlt=new Set(ids);aktuell=Math.min(i,D.pages.length-1);await T[k]();if(modus!=='seiten')gewaehlt.clear()},n=(k,i,t,o={})=>({attr:`data-do="${k}"`,i,t,tu:tu(k),...o});
  menue(ort,[n('links',{i:'rotate-ccw'},'Nach links drehen'),n('rechts',{i:'rotate-cw'},'Nach rechts drehen'),n('doppelt',{i:'copy'},'Verdoppeln'),n('zuschneiden',{i:'crop'},'Zuschneiden'),n('neueseite',{i:'file-plus'},'Neue Seite dahinter'),n('nurdiese',{i:'download'},viele?'Nur diese sichern':'Nur diese Seite sichern'),n('seiteweg',{i:'trash-2'},'Löschen',{rot:1,aus:ids.size>=D.pages.length})],viele?`${ids.size} Seiten`:`Seite ${i+1}`)}
document.addEventListener('contextmenu',e=>{const t=e.target,bu=t.closest?.('.buch');if(bu){e.preventDefault();return buchMenue(bu.querySelector('[data-buch]').dataset.buch,{x:e.clientX,y:e.clientY})}if(!D||$('dialog[open]')||bm)return;
  const el=t.closest?.('.kachel,#rail button'),finger=e.pointerType==='touch',r=el?.getBoundingClientRect(),ort=e.clientX||e.clientY?{x:e.clientX,y:e.clientY}:r&&{x:r.left+20,y:r.top+20};
  if(el){e.preventDefault();if(finger&&D.pages.length>1)return;if(zieh)ziehEnde(false);return seitenMenue(ziehTeile().indexOf(el),ort)}
  if(finger||!t.closest?.('.blatt')||t.closest('.ff,#edit')||!['lesen','malen'].includes(modus))return;const v=vonEl(t);if(!v)return;e.preventDefault();
  if(modus==='malen'){const[x,y]=punkt(e,v),m=[...v.P.marks].reverse().find(m=>trifft(m,x,y));if(m){wz='waehlen';auswahl={P:v.P.id,m:m.id};neuMalen();return leiste()}}
  seitenMenue(v.i,ort)});

/* ---------- Kleine Leiste direkt am ausgewählten Objekt ---------- */
let omFarben=false,omFuer=null;
const markFarben=m=>m.t==='marker'||m.mul&&m.t==='ink'||m.pad?[MARKER,m.pad?m.bg:m.c,'mfarbe']:m.t==='cover'?[['#000000','#ffffff'],m.c,'dfarbe']:['img','mass'].includes(m.t)?null:[FARBEN,m.c,'farbe'];
function objektLeiste(){const m=modus==='malen'&&!$('#edit')?markJetzt():null;let e=$('#omenu');if(!m){e?.remove();omFarben=false;omFuer=null;return}if(omFuer!==m.id){omFuer=m.id;omFarben=false}
  if(!e){e=document.createElement('div');e.id='omenu';e.setAttribute('role','toolbar');e.setAttribute('aria-label','Ausgewähltes ändern');document.body.append(e)}
  const f=markFarben(m),k=(a,i,t,o='')=>`<button data-do="${a}" aria-label="${t}" title="${t}" ${o}>${ic(i.i)}</button>`;
  e.innerHTML=`<div>${f?`<button data-do="mfarben" aria-label="Farbe" title="Farbe" aria-expanded="${omFarben}"><i style="background:${f[1]}"></i></button>`:''}${m.t==='text'?k('mtext',{i:'pencil'},'Text bearbeiten'):''}${k('mklein',{i:'minus'},'Kleiner')}${k('mgross',{i:'plus'},'Grösser')}${m.t==='total'?'':k('mkopie',{i:'copy'},'Verdoppeln')}${k('mweg',{i:'trash-2'},'Löschen')}</div>${omFarben&&f?`<div>${farben(...f)}</div>`:''}`;objektOrt()}
function objektOrt(){const e=$('#omenu');if(!e)return;const w=$('#wahl');if(!w||zug?.weg){e.style.visibility='hidden';return}const r=w.getBoundingClientRect(),s=stage.getBoundingClientRect(),b=e.offsetWidth,h=e.offsetHeight;if(r.bottom<s.top||r.top>s.bottom||r.right<s.left||r.left>s.right){e.style.visibility='hidden';return}
  let y=r.top-h-14;if(y<s.top+4)y=r.bottom+20;if(y+h>s.bottom-4)y=Math.max(s.top+4,s.bottom-h-8);e.style.left=klemm(r.left+r.width/2-b/2,s.left+4,Math.max(s.left+4,s.right-b-8))+'px';e.style.top=y+'px';e.style.visibility='visible'}
stage.addEventListener('scroll',objektOrt,{passive:true});
function markGroesse(f){const m=markJetzt();if(!m)return;const o=structuredClone(m),a=kasten(m);aendern(()=>{skaliere(m,o,f,f,f);const b=kasten(m);schieb(m,(a[2]-b[2])/2,(a[3]-b[3])/2)})}

/* ---------- Anzeige: gespeichert auf dem Gerät, gesichert als Datei ----------
   D.datei: undefined = noch nie, 'alt' = seither geändert, 'neu' = aktuell. */
let lokal='ok';
const standTeile=()=>lokal==='fehler'?['fehler',{i:'triangle-alert'},'Nicht gespeichert','bitte sichern']:lokal==='offen'?['offen',{i:'loader'},'Speichert …','']:['ok',{i:'check'},'Gespeichert',D?.datei==='neu'?'auch als Datei':D?.datei==='alt'?'Datei ist älter':'noch keine Datei'];
const standHtml=()=>{const[a,i,t,b]=standTeile();return`<button id="stand" data-do="standinfo" data-s="${a}" data-d="${D?.datei||'nie'}" aria-label="${t}${b?', '+b:''}" title="${t}${b?', '+b:''}">${ic(i.i)}<span><b>${t}</b><small>${b}</small></span></button>`};
function standNeu(s){if(s)lokal=s;const e=$('#stand');if(e&&D)e.outerHTML=standHtml()}
function geaendert(){if(!D)return;if(D.datei==='neu')D.datei='alt';standNeu(speicherOK?'offen':'fehler')}
function alsDatei(){if(!D)return;D.datei='neu';standNeu();sichernLokal()}
async function standInfo(){const d=D.datei,einf=opt.einfach;const r=await fenster('Ist meine Arbeit gespeichert?',`<p><b>${lokal==='fehler'?'Auf diesem Gerät: nein.':'Auf diesem Gerät: ja.'}</b> ${lokal==='fehler'?'Dieser Browser lässt das automatische Speichern nicht zu. Sichere deine Arbeit als Datei, bevor du schliesst.':'Die App speichert jede Änderung von selbst in diesem Browser. Du findest die Arbeit auf der Startseite wieder.'}</p><p><b>${d==='neu'?'Als Datei: ja, alles drin.':d==='alt'?'Als Datei: ja, aber du hast seither etwas geändert.':'Als Datei: noch nicht.'}</b> ${d==='neu'?'Die Datei liegt bei deinen Downloads.':'Zum Abgeben oder für ein anderes Gerät brauchst du eine Datei.'}</p>`,{ja:einf?'Fertig machen':'Als Datei sichern',nein:'Schliessen'});if(r)einf?fertig():sichern()}

/* ---------- «Fertig» in der einfachen Ansicht ---------- */
async function fertig(){editEnde();const r=await fenster('Fertig?',`<label class="z">Wie heisst deine Arbeit?<input name="n" value="${esc(D.name)}" maxlength="60" autocomplete="off"></label><label class="z">Wie heisst du?<input name="kind" value="${esc(ls.get('kind',''))}" maxlength="40" autocomplete="off" placeholder="Vorname"></label><p class="klein">Daraus wird ein PDF. Dein Name steht im Dateinamen.</p>`,{ja:'Fertig',nein:'Noch nicht'});if(!r)return;
  const n=r.n.trim()||'Mein PDF',k=r.kind.trim();ls.set('kind',k);D.name=n;const name=(n+(k?' '+k:'')).replace(/[\\/:*?"<>|\x00-\x1f]/g,'-')+'.pdf';let gut=false;await warte('Ich mache dein PDF …',async sag=>{ablegen(await bauePDF(D.pages,{sag}),name,'application/pdf');gut=true});if(!gut)return;alsDatei();kopf();
  await fenster('Gut gemacht!',`<p>Dein PDF heisst <b>${esc(name)}</b>.</p><p>Es liegt bei deinen Downloads. Von dort kannst du es abgeben.</p>`,{ja:'Alles klar',nein:''})}

/* ---------- Einfache Ansicht per Link (…?einfach) oder Dateiname («… einfach.html») ---------- */
const linkEinfach=/[?&]einfach\b/.test(location.search)||/einfach/i.test((()=>{try{return decodeURIComponent(location.pathname.split('/').pop())}catch{return''}})());
let einfachGemerkt=opt.einfach,einfachAusLink=linkEinfach;if(linkEinfach)opt.einfach=true;
function linkKopieren(d){const a=d.querySelector('[name=link]');a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}d.querySelector('[data-link]').lastChild.textContent=ok?'Kopiert':'Bitte selbst kopieren'}

/* ---------- Startseite: suchen, ordnen, umbenennen, Papierkorb ---------- */
const KORBTAGE=7;let arbeiten=[],suchText='';
async function arbeitenHolen(){let l=[];try{l=await tx(['docs'],'readonly',t=>t.objectStore('docs').getAll());for(const d of l.filter(d=>d.weg&&Date.now()-d.weg>KORBTAGE*864e5)){await dokLoeschen(d.id);l=l.filter(x=>x!==d)}}catch(e){console.warn(e)}arbeiten=l;return l}
const imKorb=()=>arbeiten.filter(d=>d.weg),imRegal=()=>arbeiten.filter(d=>!d.weg);
function regal(){const o=ls.get('ordnung','zeit'),s=suchText.trim().toLowerCase(),l=imRegal().filter(d=>!s||d.name.toLowerCase().includes(s)).sort((a,b)=>o==='name'?a.name.localeCompare(b.name,'de',{numeric:true}):b.zeit-a.zeit),e=$('#regal');if(!e)return;
  e.innerHTML=l.map(d=>`<div class="buch"><button data-auf="${esc(d.id)}"><img alt="" src="${esc(d.bild)}"><b>${esc(d.name)}</b><small>${anz(d.pages.length,'Seite','Seiten')}, ${new Date(d.zeit).toLocaleDateString('de-CH')}</small></button><button class="weg" data-buch="${esc(d.id)}" aria-haspopup="menu" aria-label="${esc(d.name)}: umbenennen oder löschen">${ic('ellipsis-vertical')}</button></div>`).join('')||`<p class="klein">Keine Arbeit heisst so.</p>`}
const docAendern=(id,f)=>tx(['docs'],'readwrite',t=>{const s=t.objectStore('docs'),r=s.get(id);r.onsuccess=()=>{if(r.result){f(r.result);s.put(r.result)}}});
function buchMenue(id,ort){const d=arbeiten.find(x=>x.id===id);if(!d)return;menue(ort,[{i:{i:'folder-open'},t:'Öffnen',attr:'data-bm="auf"',tu:()=>warte('Ich hole deine Arbeit …',()=>dokLaden(id))},{i:{i:'pencil'},t:'Umbenennen',attr:'data-bm="name"',tu:async()=>{const r=await fenster('Umbenennen',`<label class="z">Neuer Name<input name="neu" value="${esc(d.name)}" maxlength="80" autocomplete="off"></label>`,{ja:'Umbenennen',nach:x=>x.querySelector('[name=neu]').select()}),n=r?.neu.trim();if(n){await docAendern(id,x=>x.name=n);startseite()}}},
  {i:{i:'trash-2'},t:'In den Papierkorb',attr:'data-bm="weg"',rot:1,tu:async()=>{await docAendern(id,x=>x.weg=Date.now());await startseite();toast(`«${d.name}» liegt im Papierkorb.`,{t:'Zurückholen',tu:async()=>{await docAendern(id,x=>delete x.weg);startseite()}})}}],d.name)}
async function papierkorb(){const zeilen=()=>imKorb().sort((a,b)=>b.weg-a.weg).map(d=>{const t=Math.max(1,Math.ceil(KORBTAGE-(Date.now()-d.weg)/864e5));return`<div class="korbz" data-id="${esc(d.id)}"><img alt="" src="${esc(d.bild)}"><span><b>${esc(d.name)}</b><small>noch ${anz(t,'Tag','Tage')}</small></span><button type="button" class="k" data-korb="her">${ic('undo-2')}Zurückholen</button><button type="button" class="k" data-korb="weg" aria-label="${esc(d.name)} endgültig löschen">${ic('trash-2')}</button></div>`}).join('')||'<p>Der Papierkorb ist leer.</p>';
  await fenster('Papierkorb',`<p class="klein">Gelöschte Arbeiten bleiben ${KORBTAGE} Tage hier. Danach entfernt sie die App beim nächsten Öffnen.</p><div data-liste>${zeilen()}</div>`,{ja:'Schliessen',nein:'',nach:d=>d.addEventListener('click',async e=>{const b=e.target.closest('[data-korb]');if(!b)return;const id=b.closest('[data-id]').dataset.id;if(b.dataset.korb==='weg'&&!b.dataset.sicher){b.dataset.sicher=1;b.classList.add('rot');b.textContent='Wirklich löschen';return}b.dataset.korb==='her'?await docAendern(id,x=>delete x.weg):await dokLoeschen(id);await arbeitenHolen();d.querySelector('[data-liste]').innerHTML=zeilen()})});startseite()}
document.addEventListener('input',e=>{if(e.target.id==='suche'){suchText=e.target.value;regal()}});
document.addEventListener('change',e=>{if(e.target.id==='ordnung'){ls.set('ordnung',e.target.value);regal()}});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-buch]');if(b){e.stopPropagation();buchMenue(b.dataset.buch,b)}});

/* ---------- Startseite: direkt mit einer Aufgabe beginnen ---------- */
const AUFGABEN=[['aufklasse',{i:'users'},'Klassensatz','Ein Blatt für jedes Kind, mit Namen'],['aufkorr',{i:'clipboard-check'},'Korrigieren','Häkchen, Punkte, Total'],['aufscan',{i:'wand-sparkles'},'Scan verbessern','Schiefe Fotos gerade und hell'],['aufteil',{i:'split'},'PDF aufteilen','Aus einem Stapel einzelne Dateien']];
async function aufgabe(accept,multi,dann){const fs=await waehleDateien(accept,multi);if(!fs.length)return;await neuAusDateien(fs);if(D)dann()}
const korrekturStart=()=>{wz='korr';modeWechsel('malen')};
