const KEY='alraster.docs.v1',KS='alraster.sicherung';
let docs=[],cur=null,view='blatt',modus=innerWidth>=1000?'blatt':'form',filt={q:'',art:'',fach:'',stufe:''},kind=1,fokus=null;
const lesen=s=>{try{return JSON.parse(s||'[]').flatMap(d=>{try{return[clean(d,true)]}catch{return[]}})}catch{return[]}};
try{docs=lesen(localStorage.getItem(KEY))}catch{}
const da=()=>docs.filter(x=>!x.weg),PAPIER=30*864e5;docs=docs.filter(x=>!x.weg||Date.now()-x.weg<PAPIER);
const merk=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('alraster.'+k));localStorage.setItem('alraster.'+k,JSON.stringify(v))}catch{return null}};
let zu=new Set(merk('zu')||[]),ordnung=merk('ordnung')==='zeit'?'zeit':'ordner',leiste=merk('leiste')!==false,probe=null;
const status=t=>$('#status').textContent=t;
function store(){try{localStorage.setItem(KEY,JSON.stringify(docs));status(cur?'Gespeichert in diesem Browser':'');return true}catch{status('Nicht gespeichert: Bitte mit «Datei» sichern');return false}}
// Zweites Fenster offen: Änderungen übernehmen, das eigene offene Blatt behalten
addEventListener('storage',e=>{if(e.key!==KEY)return;const n=lesen(e.newValue);docs=cur&&cur!==probe?[cur,...n.filter(d=>d.id!==cur.id)]:n;if(!cur)home()});
let st;const spaeter=()=>{if(cur===probe)return;status('Speichert …');clearTimeout(st);st=setTimeout(store,350)};
addEventListener('pagehide',()=>{if(cur&&cur!==probe)store()});

/* ---------- Rückgängig ---------- */
let zur=[],vorw=[],stand='',letzt=['',0];
const nurInhalt=()=>JSON.stringify({...cur,geaendert:0});
function touch(k=''){const n=nurInhalt();if(n===stand)return;const t=Date.now();if(!k||k!==letzt[0]||t-letzt[1]>1200){zur.push(stand);if(zur.length>150)zur.shift()}letzt=[k,t];stand=n;vorw=[];cur.geaendert=t;spaeter();knopf()}
function schritt(von,nach){if(!cur||!von.length)return;nach.push(stand);stand=von.pop();letzt=['',0];Object.assign(cur,JSON.parse(stand),{geaendert:Date.now()});spaeter();ansicht();knopf()}
function knopf(){if($('#undo')){$('#undo').disabled=!zur.length;$('#redo').disabled=!vorw.length}}
addEventListener('keydown',e=>{if(!cur||!(e.ctrlKey||e.metaKey)||e.altKey||$('dialog[open]'))return;const k=e.key.toLowerCase();if(k==='z'&&!e.shiftKey){e.preventDefault();schritt(zur,vorw)}else if(k==='y'||k==='z'){e.preventDefault();schritt(vorw,zur)}else if(k==='p'){e.preventDefault();druck()}});

let tt;function toast(m,label,fn){$('.toast')?.remove();const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=m;if(fn){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{d.remove();fn()};d.append(b)}document.body.append(d);clearTimeout(tt);tt=setTimeout(()=>d.remove(),fn?9000:4500)}
function dlg(h,breit){const g=$('#dlg');g.className=breit?'breit':'';g.innerHTML=h;if(!g.open)g.showModal();g.scrollTop=0;$$('[data-zu]',g).forEach(b=>b.onclick=()=>g.close());return g}
$('#dlg').onclick=e=>{if(e.target.id==='dlg')e.target.close()};
const opts=(a,v,l)=>`<option value="">${l}</option>`+a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+2+'px'};
const IC={up:'M12 19V5M6 11l6-6 6 6',down:'M12 5v14M6 13l6 6 6-6',dup:'M9 9h11v11H9zM5 15H4V4h11v1',del:'M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',undo:'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',redo:'M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3',grip:'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',swap:'M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const ic=(k,t,dis)=>`<button class="ic" data-r="${k}" title="${t}" aria-label="${t}" ${dis?'disabled':''}>${svg(k)}</button>`;
const GRIP=`<button class="grip" title="Ziehen, oder mit den Pfeiltasten verschieben" aria-label="Zeile verschieben">${svg('grip')}</button>`;

/* ---------- Übersicht ---------- */
function home(){
  if(cur){if(cur!==probe)store();cur=null;probe=null}status('');$('#tools').innerHTML='';document.onkeydown=null;
  const D=da(),l=Number(localStorage.getItem(KS))||0,tage=l?Math.floor((Date.now()-l)/864e5):-1,neu=D.filter(d=>d.geaendert>l).length,mahn=neu&&(l?tage>=7:D.length>=3),pk=docs.length-D.length;
  $('#app').innerHTML=`<h1>Kompetenzraster und Lernziele</h1><p class="muted">Erstellen, anpassen, drucken und für Rückmeldungen nutzen. Keine Kindernamen eintragen: Kinder haben hier nur Nummern.</p>
  <div class="new"><button class="btn p" data-new="raster">Neues Kompetenzraster</button><button class="btn p" data-new="ziele">Neue Lernziele</button><button class="btn" id="vorl">Aus Vorlage</button><button class="btn" id="imp">Datei öffnen (AL-Raster, Word, PDF)</button></div>
  ${mahn?`<div class="hin"><span>${l?`Die letzte Sicherung ist ${tage} Tage her.`:'Sie haben noch keine Sicherung.'} Wird der Browser geleert, sind Ihre Blätter weg.</span><button class="btn s p" data-sich>Jetzt alles sichern</button></div>`:''}
  ${D.length?`<div class="kh"><h2>Meine Blätter</h2><span class="sp"></span><div class="um kl2" role="group" aria-label="Anordnung"><button class="btn s" data-ord="ordner" aria-pressed="${ordnung==='ordner'}">Nach Fach</button><button class="btn s" data-ord="zeit" aria-pressed="${ordnung==='zeit'}">Zuletzt bearbeitet</button></div></div><div class="filt"><input id="q" type="search" placeholder="Suchen" aria-label="Suchen" value="${esc(filt.q)}"><select data-f="art" aria-label="Art"><option value="">Alle Arten</option>${Object.entries(ART).map(([k,v])=>`<option value="${k}" ${filt.art===k?'selected':''}>${v}</option>`).join('')}</select><select data-f="fach" aria-label="Fach">${opts(FAECHER,filt.fach,'Alle Fächer')}</select><select data-f="stufe" aria-label="Stufe">${opts(STUFEN,filt.stufe,'Alle Stufen')}</select></div><div id="liste"></div>
   <p class="muted">Die Blätter liegen nur in diesem Browser. ${l?'Letzte Sicherung: '+new Date(l).toLocaleDateString('de-CH')+'. ':''}<button class="lk" data-sich>Alles sichern</button></p>`
  :`<div class="empty"><p>Hier erscheinen Ihre Blätter. Beginnen Sie mit einer Vorlage oder öffnen Sie ein bestehendes Raster aus Word oder PDF.</p><button class="btn" id="vorl2">Vorlagen ansehen</button></div>`}
  ${pk?`<p><button class="lk" id="pkorb">Papierkorb (${pk})</button></p>`:''}`;
  $$('[data-new]').forEach(b=>b.onclick=()=>edit(neuDoc(b.dataset.new)));
  $('#vorl').onclick=vorlagen;if($('#vorl2'))$('#vorl2').onclick=vorlagen;$('#imp').onclick=()=>$('#file').click();$$('[data-sich]').forEach(b=>b.onclick=allesSichern);if($('#pkorb'))$('#pkorb').onclick=papierkorb;
  if($('#q'))$('#q').oninput=e=>{filt.q=e.target.value;liste()};
  $$('[data-ord]').forEach(b=>b.onclick=()=>{ordnung=b.dataset.ord;merk('ordnung',ordnung);$$('[data-ord]').forEach(x=>x.setAttribute('aria-pressed',x===b));liste()});
  $$('[data-f]').forEach(s=>s.onchange=()=>{filt[s.dataset.f]=s.value;liste()});
  if(D.length)liste();scrollTo(0,0);
}
const vorNach=(l,f)=>l.reduce((m,d)=>{const k=f(d);(m.get(k)||m.set(k,[]).get(k)).push(d);return m},new Map());
let auge;
function neuDoc(art){const d=clean({art,quer:art==='raster',autor:da()[0]?.autor,opt:{selbst:art==='ziele',lehr:true},zeilen:[zeile('basis'),zeile('erweitert')]});docs.unshift(d);return d}
function karte(d){return `<li data-id="${d.id}"><button class="bild" tabindex="-1" aria-hidden="true"></button><div class="kt"><button class="open"><b>${esc(d.titel||'Ohne Titel')}</b><span>${[ART[d.art],d.fach,d.stufe,d.thema].filter(Boolean).map(esc).join(' · ')}</span><span>${[d.pruef.pdf?'mit Prüfung':'',d.klasse.n?d.klasse.n+' Kinder':'','geändert '+new Date(d.geaendert).toLocaleDateString('de-CH')].filter(Boolean).join(' · ')}</span></button><div class="acts"><button class="btn s" data-a="pin" aria-pressed="${d.pin}">${d.pin?'Lösen':'Anheften'}</button><button class="btn s" data-a="dup">Kopieren</button><button class="btn s" data-a="file">Datei</button><button class="btn s d" data-a="del">Löschen</button></div></div></li>`}
function liste(){
  const q=filt.q.toLowerCase().trim(),sucht=q||filt.art||filt.fach||filt.stufe;
  const l=da().filter(d=>(!filt.art||d.art===filt.art)&&(!filt.fach||d.fach===filt.fach)&&(!filt.stufe||d.stufe===filt.stufe)&&(!q||[d.titel,d.thema,d.fach,d.autor,...d.zeilen.map(z=>z.text+' '+z.lp)].join(' ').toLowerCase().includes(q))).sort((a,b)=>b.geaendert-a.geaendert);
  const ul=x=>`<ul class="karten">${x.map(karte).join('')}</ul>`,ord=(k,n,x,inh)=>`<details class="ordner" data-zu="${esc(k)}" ${sucht||!zu.has(k)?'open':''}><summary><b>${esc(n)}</b><span>${x.length} ${x.length===1?'Blatt':'Blätter'}</span></summary>${inh}</details>`;
  const pin=l.filter(d=>d.pin),rest=l.filter(d=>!d.pin);let h=pin.length?ord('*pin','Angeheftet',pin,ul(pin)):'';
  if(ordnung==='zeit')h+=rest.length?(pin.length?ord('*rest','Weitere Blätter',rest,ul(rest)):ul(rest)):'';
  else{const m=vorNach(rest,d=>d.fach);for(const f of [...FAECHER,''])if(m.has(f)){const x=m.get(f),s=vorNach(x,d=>d.stufe);h+=ord(f||'*ohne',f||'Ohne Fach',x,[...STUFEN,''].filter(t=>s.has(t)).map(t=>(s.size>1?`<h3>${t||'Ohne Stufe'}</h3>`:'')+ul(s.get(t))).join(''))}}
  $('#liste').innerHTML=h||'<div class="empty">Nichts gefunden. Ändern Sie die Suche oder die Filter.</div>';
  $$('.ordner').forEach(o=>o.ontoggle=()=>{if(sucht)return;o.open?zu.delete(o.dataset.zu):zu.add(o.dataset.zu);merk('zu',[...zu])});
  // Vorschaubilder erst zeichnen, wenn sie sichtbar werden
  auge?.disconnect();auge=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;auge.unobserve(e.target);const d=docs.find(x=>x.id===e.target.closest('li').dataset.id);if(!d)return;e.target.innerHTML=seiten(d)[0];const b=e.target.firstElementChild;b.inert=true;b.style.transform=`scale(${e.target.clientWidth/b.offsetWidth})`}),{rootMargin:'300px'});
  $$('#liste li').forEach(li=>{const d=docs.find(x=>x.id===li.dataset.id);auge.observe($('.bild',li));
    $('.open',li).onclick=$('.bild',li).onclick=()=>edit(d);
    $('[data-a=pin]',li).onclick=()=>{d.pin=!d.pin;store();liste();$(`#liste [data-id="${d.id}"] [data-a=pin]`)?.focus()};
    $('[data-a=dup]',li).onclick=()=>{const c=clean({...d,klasse:null});c.titel=(d.titel||'Ohne Titel')+' (Kopie)';c.geaendert=Date.now();docs.unshift(c);store();liste();toast(d.klasse.n?'Kopie erstellt, ohne die Rückmeldungen':'Kopie erstellt')};
    $('[data-a=file]',li).onclick=()=>datei(d);
    $('[data-a=del]',li).onclick=()=>{d.weg=Date.now();store();home();toast('In den Papierkorb gelegt','Rückgängig',()=>{d.weg=0;store();if(!cur)home()})}});
}
function papierkorb(){
  const l=docs.filter(d=>d.weg).sort((a,b)=>b.weg-a.weg);if(!l.length){$('#dlg').close();return home()}
  const g=dlg(`<h2>Papierkorb</h2><p class="muted">Gelöschte Blätter bleiben 30 Tage hier, danach verschwinden sie von selbst.</p><ul class="list">${l.map(d=>`<li data-id="${d.id}"><div class="open"><b>${esc(d.titel||'Ohne Titel')}</b><span>${[d.fach,d.stufe,'noch '+Math.max(1,Math.ceil((d.weg+PAPIER-Date.now())/864e5))+' Tage'].filter(Boolean).map(esc).join(' · ')}</span></div><div class="acts"><button class="btn s" data-zr>Zurückholen</button><button class="btn s d" data-end>Endgültig löschen</button></div></li>`).join('')}</ul><div class="acts" style="margin-top:14px"><button class="btn" data-zu>Schliessen</button></div>`);
  $$('li',g).forEach(li=>{const d=docs.find(x=>x.id===li.dataset.id);$('[data-zr]',li).onclick=()=>{d.weg=0;store();home();papierkorb();toast('Zurückgeholt')};
    $('[data-end]',li).onclick=e=>{const b=e.target;if(!b.dataset.ja){b.dataset.ja=1;b.textContent='Wirklich löschen?';return}docs.splice(docs.indexOf(d),1);store();home();papierkorb()}});
}
function vorlagen(){
  const g=dlg(`<h2>Aus Vorlage beginnen</h2><p class="muted">Vorschläge zum Anpassen, nicht aus dem Lehrplan übernommen.</p><select id="vf" aria-label="Fach">${opts([...new Set(VORLAGEN.map(v=>v[0]))],'','Alle Fächer')}</select><div class="vl" id="vl"></div><button class="btn" data-zu>Schliessen</button>`,1);
  const z=()=>{const f=$('#vf').value;$('#vl').innerHTML=VORLAGEN.map((v,i)=>f&&v[0]!==f?'':`<button data-v="${i}"><b>${esc(v[1])}</b><span>${esc(v[0])}</span><small>${v[2].filter(q=>q[0]==='basis').length} Basis, ${v[2].filter(q=>q[0]==='erweitert').length} erweitert</small></button>`).join('');
    $$('[data-v]',g).forEach(b=>b.onclick=()=>{const v=VORLAGEN[b.dataset.v];g.close();const d=neuDoc('raster');d.titel=v[1];d.fach=v[0];d.zeilen=v[2].map(([typ,text,rot,gelb,gruen])=>({...zeile(typ,text),rot,gelb,gruen}));edit(d)})};
  $('#vf').onchange=z;z();
}

/* ---------- Dateien ---------- */
async function alsObjekt(d,klasse,pdf){const o={...d};if(!klasse)delete o.klasse;delete o.pdfDaten;if(d.pruef.pdf&&pdf){try{const b=await pdfHolen(d.pruef.pdf);if(b)o.pdfDaten=await b64(b)}catch{}}if(!o.pdfDaten)o.pruef={n:d.pruef.n,pdf:'',name:''};return o}
function datei(d){
  const k=d.klasse.n>0,p=!!d.pruef.pdf;
  const g=dlg(`<h2>Datei speichern</h2><div class="wahl"><button data-w="al"><b>AL-Raster-Datei</b><span>Zum Sichern oder Weitergeben im Team. Lässt sich hier wieder öffnen.</span></button><button data-w="word"><b>Word-Dokument</b><span>Zum Weiterbearbeiten in Word. Das leere Raster, ohne Rückmeldungen.</span></button></div>
   ${p||k?`<p class="muted" style="margin-bottom:4px">In der AL-Raster-Datei mitgeben:</p><div class="checks">${p?'<label><input type="checkbox" id="mp" checked>Prüfung als PDF</label>':''}${k?'<label><input type="checkbox" id="mk">Rückmeldungen der Kinder</label>':''}</div>`:''}<button class="btn" data-zu style="margin-top:14px">Abbrechen</button>`);
  $('[data-w=al]',g).onclick=async()=>{const mk=!!$('#mk')?.checked,mp=!!$('#mp')?.checked;g.close();laden(new Blob([JSON.stringify({app:'AL-Raster',version:2,...await alsObjekt(d,mk,mp)})],{type:'application/json'}),dname(d)+'.alraster')};
  $('[data-w=word]',g).onclick=()=>{g.close();laden(word(d),dname(d)+'.docx')};
}
async function allesSichern(){const a=[];for(const d of da())a.push(await alsObjekt(d,true,true));const h=new Date();laden(new Blob([JSON.stringify({app:'AL-Raster',version:2,sicherung:a,bausteine:bausteine()})],{type:'application/json'}),`AL-Raster Sicherung ${h.getFullYear()}-${String(h.getMonth()+1).padStart(2,'0')}-${String(h.getDate()).padStart(2,'0')}.alraster`);try{localStorage.setItem(KS,Date.now())}catch{}if(!cur)home();toast('Sicherung erstellt. Legen Sie die Datei zum Beispiel in Ihr OneDrive.')}
async function aufnehmen(o,behalten){const d=clean(o,behalten);d.pruef.pdf='';if(typeof o.pdfDaten==='string'){try{const u=vonB64(o.pdfDaten);if(istPdf(u)){const id=uid();await pdfLegen(id,new Blob([u],{type:'application/pdf'}));d.pruef.pdf=id}}catch{}}if(!d.pruef.pdf)d.pruef.name='';return d}
$('#file').onchange=async e=>{const fs=[...e.target.files];e.target.value='';let letzter,n=0;const fehl=[];
  for(const f of fs){try{
    if(f.size>6e7)throw Error('gross');const u=new Uint8Array(await f.arrayBuffer());
    if(istPdf(u)||(u[0]===80&&u[1]===75)){if(fs.length>1){fehl.push(f.name+': Word und PDF bitte einzeln öffnen');continue}status('Liest …');const r=istPdf(u)?await pdfLesen(u):await wordLesen(u.buffer);status('');if(!r.zeilen.length)throw Error('leer');return einlesen(r,f.name)}
    if(/\.docx?$/i.test(f.name))throw Error('doc');
    const o=JSON.parse(new TextDecoder().decode(u));
    if(Array.isArray(o.sicherung)){let neu=0,akt=0;for(const s of o.sicherung){const alt=docs.findIndex(d=>d.id===s?.id);if(alt>=0&&!docs[alt].weg&&docs[alt].geaendert>=(Number(s.geaendert)||0))continue;try{const d=await aufnehmen(s,true);d.weg=0;if(alt>=0){docs[alt]=d;akt++}else{docs.push(d);neu++}}catch{}}if(Array.isArray(o.bausteine))merk('bausteine',[...new Set([...bausteine(),...o.bausteine.filter(x=>typeof x==='string').map(x=>x.slice(0,500))])].slice(0,60));store();home();toast(neu||akt?`Sicherung geöffnet: ${neu} neu, ${akt} aktualisiert`:'Sicherung geöffnet: Alles war schon aktuell');return}
    letzter=await aufnehmen(o);docs.unshift(letzter);n++}
   catch(x){fehl.push({scan:'Das PDF enthält nur Bilder (Scan), keinen Text zum Übernehmen.',leer:'In der Datei habe ich keine Kompetenzen gefunden.',gross:'Die Datei ist zu gross.',doc:'Alte Word-Dateien (.doc) bitte in Word als .docx speichern.'}[x.message]||`«${f.name}» liess sich nicht lesen.`)}}
  status('');if(n)store();if(n===1&&!fehl.length)edit(letzter);else home();if(fehl.length)toast(fehl.join(' '))};
const ROLLEN={text:'Kompetenz',rot:'Rot: noch nicht erreicht',gelb:'Gelb: teilweise erreicht',gruen:'Grün: erreicht',aufg:'Aufgabe',lp:'Lehrplan-Code','-':'Weglassen'};
function einlesen(r,name){
  const g=dlg(`<h2>Raster übernehmen</h2><p class="muted">Aus «${esc(name)}». Prüfen Sie, was in welcher Spalte steht, und wählen Sie ab, was nicht dazugehört.</p><label>Titel<input id="et" value="${esc(r.titel)}"></label><div class="et"><table><thead><tr><th></th><th>Bereich</th>${r.kopf.map((k,i)=>`<th><select data-sp="${i}" aria-label="Spalte ${i+1}">${Object.entries(ROLLEN).map(([a,b])=>`<option value="${a}" ${a===k?'selected':''}>${b}</option>`).join('')}</select></th>`).join('')}</tr></thead><tbody>${r.zeilen.map((z,i)=>`<tr><td><input type="checkbox" data-an="${i}" ${z.an?'checked':''} aria-label="Zeile ${i+1} übernehmen"></td><td><select data-ty="${i}" aria-label="Bereich"><option value="basis">Basis</option><option value="erweitert" ${z.typ==='erweitert'?'selected':''}>Erweitert</option></select></td>${z.c.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="acts"><button class="btn p" id="eok">Übernehmen</button><button class="btn" data-zu>Abbrechen</button></div>`,1);
  $('#eok').onclick=()=>{const sp=$$('[data-sp]',g).map(s=>s.value);if(!sp.includes('text'))return toast('Wählen Sie eine Spalte mit der Kompetenz.');
    const z=[];r.zeilen.forEach((q,i)=>{if(!$(`[data-an="${i}"]`,g).checked)return;const n=zeile($(`[data-ty="${i}"]`,g).value);sp.forEach((k,j)=>{if(k!=='-'&&q.c[j])n[k]=n[k]?n[k]+'\n'+q.c[j]:q.c[j]});if(!leer(n))z.push(n)});
    if(!z.length)return toast('Keine Zeile gewählt.');const farb=z.some(q=>q.rot||q.gelb||q.gruen);g.close();
    const d=clean({art:farb?'raster':'ziele',quer:farb,titel:$('#et').value,autor:da()[0]?.autor,opt:{lehr:true,selbst:!farb,aufg:sp.includes('aufg'),lp:sp.includes('lp')},zeilen:z});docs.unshift(d);edit(d);toast(z.length+(z.length===1?' Zeile':' Zeilen')+' übernommen')};
}

/* ---------- Rahmen des Editors ---------- */
const REITER={blatt:'Blatt',pruef:'Prüfung',rueck:'Rückmeldungen',klasse:'Klassenübersicht'};
function edit(d){
  cur=d;view='blatt';kind=1;fokus=null;zAkt=0;kAkt=0;zur=[];vorw=[];stand=nurInhalt();letzt=['',0];
  $('#tools').innerHTML=`<button class="ic" id="undo" title="Rückgängig (Ctrl+Z)" aria-label="Rückgängig">${svg('undo')}</button><button class="ic" id="redo" title="Wiederholen (Ctrl+Y)" aria-label="Wiederholen">${svg('redo')}</button><button class="btn s" id="alle">Alle Blätter</button><button class="btn s" id="sich">Datei</button><button class="btn s p" id="pdf">Drucken / PDF</button>`;
  $('#alle').onclick=home;$('#sich').onclick=()=>datei(cur);$('#pdf').onclick=()=>druck();$('#undo').onclick=()=>schritt(zur,vorw);$('#redo').onclick=()=>schritt(vorw,zur);
  if(cur!==probe)store();knopf();ansicht();scrollTo(0,0);
}
function ansicht(){
  clearTimeout(ut);document.onkeydown=null;tippZu();
  $('#app').innerHTML=`<nav class="reiter" aria-label="Ansicht">${Object.entries(REITER).map(([k,v])=>`<button data-v="${k}" ${k===view?'aria-current="page"':''}>${v}</button>`).join('')}</nav><div id="inh"></div>`;
  $$('[data-v]').forEach(b=>b.onclick=()=>{view=b.dataset.v;ansicht()});
  ({blatt:vBlatt,pruef:vPruef,rueck:vRueck,klasse:vKlasse})[view]();
}

/* ---------- Blatt bearbeiten ---------- */
let spOffen=false,angOffen=true;
function vBlatt(){const d=cur;
  $('#inh').innerHTML=`<div class="ed ${leiste?'':'schmal-l'}" data-m="${modus}"><button class="btn s" id="auf" ${leiste?'hidden':''}>Angaben und Hilfe zeigen</button><div class="seite" ${leiste?'':'hidden'}><button class="lk" id="zuk">Leiste zuklappen</button><div class="um"><button class="btn s" data-m="blatt" aria-pressed="${modus==='blatt'}">Im Blatt schreiben</button><button class="btn s" data-m="form" aria-pressed="${modus==='form'}">Formular</button></div>
   <details class="box ang" ${angOffen?'open':''}><summary>Angaben zum Blatt</summary><div class="g"><label class="w">Titel<input data-k="titel" value="${esc(d.titel)}" placeholder="z. B. Brüche verstehen"></label>
   <label class="w">Fach<select data-k="fach">${opts(FAECHER,d.fach,'Fach wählen')}</select></label><label>Stufe<select data-k="stufe">${opts(STUFEN,d.stufe,'Stufe wählen')}</select></label><label>Kürzel<input data-k="autor" value="${esc(d.autor)}"></label>
   <label class="w">Thema<input data-k="thema" value="${esc(d.thema)}"></label>
   <label>Art<select id="art">${[['raster','Raster'],['ziele','Lernziele']].map(([k,v])=>`<option value="${k}" ${d.art===k?'selected':''}>${v}</option>`).join('')}</select></label><label>Papier<select id="quer"><option value="">A4 hoch</option><option value="1" ${d.quer?'selected':''}>A4 quer</option></select></label></div>
   <details class="sp-w" ${spOffen?'open':''}><summary>Spalten und Zusätze</summary><div class="checks">${Object.entries(OPT).map(([k,v])=>`<label><input type="checkbox" data-o="${k}" ${d.opt[k]?'checked':''}>${v}</label>`).join('')}</div></details></details><div id="hilfe"></div></div>
   <div class="form" id="rows"></div><div class="prev" id="prev"></div></div>`;
  $('.sp-w').ontoggle=e=>{e.stopPropagation();spOffen=e.target.open};$('.ang').ontoggle=e=>{if(e.target.classList.contains('ang'))angOffen=e.target.open};
  const kl=v=>{leiste=v;merk('leiste',v);vBlatt();$(v?'#zuk':'#auf').focus()};$('#zuk').onclick=()=>kl(false);$('#auf').onclick=()=>kl(true);
  $$('.um [data-m]').forEach(b=>b.onclick=()=>{modus=b.dataset.m;vBlatt()});
  $$('[data-k]').forEach(i=>i.oninput=()=>{cur[i.dataset.k]=i.value;touch('k'+i.dataset.k);bald()});
  $$('[data-o]').forEach(i=>i.onchange=()=>{cur.opt[i.dataset.o]=i.checked;touch();rows();blatt()});
  $('#art').onchange=e=>{cur.art=e.target.value;touch();rows();blatt()};$('#quer').onchange=e=>{cur.quer=!!e.target.value;touch();blatt()};
  rows();blatt();hilfe();
}
function zeileTun(a,r){
  const z=cur.zeilen,i=z.indexOf(r);
  if(a==='up'||a==='down'){const s=a==='up'?-1:1,g=z.filter(x=>x.typ===r.typ),o=g[g.indexOf(r)+s];if(o){const j=z.indexOf(o);z[i]=o;z[j]=r}else{const neu=s<0?'basis':'erweitert';if(neu===r.typ)return;z.splice(i,1);r.typ=neu;s<0?z.push(r):z.unshift(r)}}
  if(a==='dup')z.splice(i+1,0,{...r,id:uid()});
  if(a==='typ'){z.splice(i,1);r.typ=r.typ==='basis'?'erweitert':'basis';z.push(r)}
  if(a==='std'){let n=0;FARBE.forEach(([f])=>{if(!r[f].trim()){r[f]=STD[f];n++}});if(!n)return toast('Alle drei Felder sind schon ausgefüllt.')}
  if(a==='del'){z.splice(i,1);if(fokus===r.id)fokus=null;toast('Zeile gelöscht','Rückgängig',()=>schritt(zur,vorw))}
  touch();rows();blatt();hilfe();
}
function rows(focus){
  const d=cur;if(!$('#rows')||modus!=='form')return;
  $('#rows').innerHTML=Object.keys(TYP).map(t=>{const z=d.zeilen.filter(x=>x.typ===t);return `<div class="sec" data-grp="${t}"><h2>${TYP[t]}</h2><span>${t==='basis'?'sollen alle erreichen':'gehen darüber hinaus'}</span></div>`+z.map(r=>`<div class="row" data-id="${r.id}">
   <label>${d.art==='ziele'?'Lernziel':'Kompetenz'}<textarea rows="1" data-z="text" placeholder="Ich kann …">${esc(r.text)}</textarea></label>
   ${d.art==='raster'?`<div class="st">${FARBE.map(([f,l])=>`<label><span><i>${sym(f)}</i>${l}</span><textarea rows="2" data-z="${f}">${esc(r[f])}</textarea></label>`).join('')}</div>`:''}
   <div class="rh">${GRIP}${d.opt.aufg?`<label>Aufgabe<input data-z="aufg" value="${esc(r.aufg)}"></label>`:''}${d.opt.lp?`<label>Lehrplan-Code<input data-z="lp" value="${esc(r.lp)}"></label>`:''}<button class="btn s" data-r="typ">${t==='basis'?'Zu erweitert':'Zu Basis'}</button>${d.art==='raster'?'<button class="btn s" data-r="std">Standardtexte</button>':''}<span class="sp"></span>${ic('dup','Zeile kopieren')}${ic('del','Zeile löschen')}</div></div>`).join('')+`<div class="add">${addKnoepfe(t)}</div>`}).join('');
  $$('#rows textarea').forEach(grow);
  $$('#rows .row').forEach(el=>{const r=d.zeilen.find(x=>x.id===el.dataset.id);
    $$('[data-z]',el).forEach(i=>{i.oninput=()=>{r[i.dataset.z]=i.value;if(i.tagName==='TEXTAREA')grow(i);touch(r.id+i.dataset.z);bald();hilfeBald()};i.onfocus=()=>{if(fokus!==r.id){fokus=r.id;hilfe()}}});
    $$('[data-r]',el).forEach(b=>b.onclick=()=>zeileTun(b.dataset.r,r))});
  addBinden($('#rows'));if(focus)$(`#rows [data-id="${focus}"] textarea`)?.focus();
}
const addKnoepfe=t=>`<button class="btn s" data-add="${t}">${cur.art==='ziele'?'Lernziel':'Kompetenz'} hinzufügen</button><button class="btn s" data-many="${t}">Liste einfügen</button><button class="btn s" data-pick="${t}">Aus meinen Blättern</button>`;
function addBinden(w){
  $$('[data-add]',w).forEach(b=>b.onclick=()=>{const r=zeile(b.dataset.add);cur.zeilen.push(r);fokus=r.id;touch();rows(r.id);blatt();hilfe();if(modus==='blatt')$(`#prev [data-id="${r.id}"] [data-e=text]`)?.focus()});
  $$('[data-many]',w).forEach(b=>b.onclick=()=>viele(b.dataset.many));$$('[data-pick]',w).forEach(b=>b.onclick=()=>waehlen(b.dataset.pick));
}
function einfuegen(typ,neu){cur.zeilen=cur.zeilen.filter(z=>z.typ!==typ||!leer(z));cur.zeilen.push(...neu);touch();rows();blatt();toast(neu.length+(neu.length===1?' Zeile':' Zeilen')+' eingefügt')}
function viele(typ){
  const g=dlg(`<h2>Liste einfügen: ${TYP[typ]}</h2><p class="muted">Eine Zeile pro Kompetenz, zum Beispiel aus Word kopiert. Aufzählungszeichen und Nummern am Anfang werden entfernt.</p><textarea class="gross" aria-label="Liste"></textarea><div class="acts" style="margin-top:14px"><button class="btn p" id="ok">Einfügen</button><button class="btn" data-zu>Abbrechen</button></div>`);
  $('#ok').onclick=()=>{const l=$('textarea',g).value.split(/\r?\n/).map(ohnePunkt).filter(Boolean).slice(0,100);g.close();if(l.length)einfuegen(typ,l.map(t=>zeile(typ,t)))};
}
function waehlen(typ){ // aus allen eigenen Blättern
  const alle=da().filter(d=>d!==cur).flatMap(d=>d.zeilen.filter(z=>z.text.trim()).map(z=>({z,d})));
  if(!alle.length)return toast('In Ihren anderen Blättern gibt es noch keine Kompetenzen.');
  const g=dlg(`<h2>Kompetenzen wählen: ${TYP[typ]}</h2><input type="search" id="wq" placeholder="Suchen nach Text, Titel oder Fach" aria-label="Suchen"><div class="wl" id="wl"></div><div class="acts"><button class="btn p" id="wok">Einfügen</button><button class="btn" data-zu>Abbrechen</button></div>`,1),an=new Set();
  const z=()=>{const q=$('#wq').value.toLowerCase(),l=alle.map((a,i)=>[a,i]).filter(([a])=>[a.z.text,a.d.titel,a.d.fach].join(' ').toLowerCase().includes(q)).slice(0,200);$('#wl').innerHTML=l.map(([a,i])=>`<label><input type="checkbox" value="${i}" ${an.has(i)?'checked':''}><span>${esc(a.z.text)}<small>${[a.d.titel||'Ohne Titel',a.d.fach,a.d.stufe].filter(Boolean).map(esc).join(' · ')}</small></span></label>`).join('')||'<p class="muted">Nichts gefunden.</p>';$$('#wl input').forEach(c=>c.onchange=()=>c.checked?an.add(+c.value):an.delete(+c.value))};
  $('#wq').oninput=z;z();$('#wok').onclick=()=>{g.close();if(an.size)einfuegen(typ,[...an].map(i=>({...alle[i].z,id:uid(),typ,aufg:''})))};
}
let ht;const hilfeBald=()=>{clearTimeout(ht);ht=setTimeout(hilfe,300)};
function hilfe(){
  const h=$('#hilfe');if(!h)return;const r=cur.zeilen.find(z=>z.id===fokus);
  if(!r){h.innerHTML=`<div class="box hb"><h3>Formulierungshilfe</h3><p class="muted">Klicken Sie in eine Kompetenz. Dann erscheinen hier Hinweise und passende Verben.</p></div>`;return}
  const l=hinweise(r,cur.art);
  h.innerHTML=`<div class="box hb"><h3>Formulierungshilfe</h3>${l.length?`<ul>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:`<p class="muted">${r.text.trim()?'Klar formuliert, kein Hinweis.':'Beginnen Sie mit «Ich kann …».'}</p>`}<p class="muted kl">Beobachtbare Verben. Ein Klick ersetzt das Verb am Schluss.</p>${Object.entries(VERBEN).map(([k,v])=>`<div class="vb"><b>${k}</b>${v.map(x=>`<button data-verb="${x}">${x}</button>`).join('')}</div>`).join('')}${cur.art==='raster'&&FARBE.some(([f])=>!r[f].trim())?'<button class="btn s" id="stdt" style="margin-top:10px">Leere Farben mit Standardtext füllen</button>':''}</div>`;
  $$('[data-verb]',h).forEach(b=>b.onclick=()=>{r.text=mitVerb(r.text,b.dataset.verb);touch();rows();blatt();hilfe()});
  if($('#stdt'))$('#stdt').onclick=()=>zeileTun('std',r);
}

/* ---------- Seiten berechnen: Vorschau und Druck sind dieselben Seiten ---------- */
function teile(d,o={}){
  const r=d.art==='raster',op=d.opt,E=o.edit,K=o.kind,ra=r&&!o.kompakt,ew=K?d.klasse.e[K]||{w:{},bem:''}:null;
  const sp=[['k',ra?26:60]];if(op.aufg)sp.push(['a',9]);if(ra)FARBE.forEach(f=>sp.push([f[0],18]));if(op.selbst)sp.push(['s',d.quer?12:17]);if(op.lehr||K)sp.push(['l',d.quer?12:17]);
  const sum=sp.reduce((a,b)=>a+b[1],0),col=`<colgroup>${sp.map(s=>`<col style="width:${(s[1]/sum*100).toFixed(2)}%">`).join('')}</colgroup>`;
  const tri=w=>`<div class="tri">${FARBE.map(([f])=>w?(w===f?symVoll(f):sym(f,'aus')):sym(f)).join('')}</div>`;
  const kopf={k:`<th>${r?'Kompetenz':'Lernziel'}</th>`,a:'<th>Aufgabe</th>',s:'<th class="c">Ich schätze mich ein</th>',l:'<th class="c">Lehrperson</th>'};
  FARBE.forEach(([f,l,c])=>kopf[f]=`<th class="${c}"><div class="th">${sym(f)}<span>${l}</span></div></th>`);
  const fe=(k,v,ph='')=>E?`<div class="e" contenteditable="${PT}" data-e="${k}" data-ph="${ph}" role="textbox" aria-label="${ph||'Text'}">${esc(v)}</div>`:`<div class="e">${esc(v)}</div>`;
  const g=Object.keys(TYP).map(t=>{const z=d.zeilen.filter(x=>x.typ===t&&(E||!leer(x)));if(!z.length&&!E)return null;
    return{t,col,thead:`<thead><tr class="grp ${t==='erweitert'?'e':''}" data-grp="${t}"><th colspan="${sp.length}">${TYP[t]}</th></tr><tr>${sp.map(s=>kopf[s[0]]).join('')}</tr></thead>`,
     rows:z.map(x=>`<tr ${E?`data-id="${x.id}"`:''}>${sp.map(([k],i)=>{const w=ew?.w[x.id];return k==='k'?`<td>${E?GRIP:''}${fe('text',x.text,'Ich kann …')}${op.lp&&(E||x.lp)?`<small>${fe('lp',x.lp,'Lehrplan-Code')}</small>`:''}</td>`:k==='a'?`<td>${fe('aufg',x.aufg)}</td>`:k==='s'?`<td class="c">${tri()}</td>`:k==='l'?`<td class="c">${tri(w)}${E&&i===sp.length-1?'':''}</td>`:`<td class="stt ${w===k?'w-'+k:''}">${fe(k,x[k])}</td>`}).join('')}${E?`<td class="rt" aria-hidden="false"><div>${ic('swap','Zwischen Basis und erweitert wechseln').replace('"swap"','"typ"')}${ic('dup','Zeile kopieren')}${ic('del','Zeile löschen')}</div></td>`:''}</tr>`)}}).filter(Boolean);
  const meta=[ART[d.art],d.fach,d.stufe,d.thema,d.autor].filter(Boolean).map(esc).join(' · ');
  return{g,kopf:`<div class="kopf"><h1>${E?fe('titel',d.titel,'Titel'):esc(d.titel)}</h1><p class="meta">${meta}</p><div class="nl"><span>Name:</span>${K?`<span>Nummer: ${K}</span>`:''}<span>Datum:</span></div>${ra?'':`<div class="leg">${FARBE.map(f=>`<div>${sym(f[0])}${f[1]}</div>`).join('')}</div>`}</div>`,
   fuss:K?(ew.bem.trim()||op.bem?`<div class="bem"><b>Rückmeldung</b><div class="e">${esc(ew.bem.trim())}</div></div>`:''):op.bem?'<div class="bem">Bemerkungen</div>':''};
}
const PT=(()=>{const e=document.createElement('div');try{e.contentEditable='plaintext-only';return e.contentEditable==='plaintext-only'?'plaintext-only':'true'}catch{return'true'}})();
function seiten(d,o={}){
  const t=teile(d,o),q=d.quer?'quer':'',M=$('#mess'),mm=96/25.4,max=((d.quer?210:297)-26)*mm-1;
  M.innerHTML=`<div class="blatt ${q} mess ${o.edit?'edit':''}">${t.kopf}${t.g.map(g=>`<table>${g.col}${g.thead}<tbody>${g.rows.join('')}</tbody></table>`).join('')}${t.fuss}</div>`;
  const h=e=>e.getBoundingClientRect().height,hk=h($('.kopf',M)),tb=$$('table',M),luecke=7*mm,hb=t.fuss?h($('.bem',M)):0;
  const S=[];let s=t.kopf,y=hk;const neu=()=>{S.push(s);s='';y=0};
  t.g.forEach((g,i)=>{const T=tb[i],ht=h(T.tHead),hr=[...T.tBodies[0].rows].map(h);let offen=false;
    const auf=()=>{s+=`<table data-t="${g.t}">${g.col}${g.thead}<tbody>`;y+=ht;offen=true},zu=()=>{s+='</tbody></table>';offen=false};
    if(y+ht+(hr[0]||0)>max&&y>0)neu();auf();
    g.rows.forEach((r,j)=>{if(y+hr[j]>max&&y>ht+1){zu();neu();auf()}s+=r;y+=hr[j]});
    zu();s+=o.edit?`<div class="plus">${addKnoepfe(g.t)}</div>`:'<div class="plus"></div>';y+=luecke});
  if(t.fuss){if(y+hb>max&&y>0)neu();s+=t.fuss}
  S.push(s);M.innerHTML='';
  return S.map((x,i)=>`<section class="blatt ${q} ${o.edit?'edit':''}" lang="de-CH">${x}${S.length>1?`<div class="sz">${esc(d.titel)} · Seite ${i+1} von ${S.length}</div>`:''}</section>`);
}
let ut;const bald=()=>{clearTimeout(ut);ut=setTimeout(()=>{if(!kompo)blatt()},500)};let kompo=false;
function marke(){const a=document.activeElement?.closest?.('#prev [data-e]');if(!a)return null;const s=getSelection();let o=0;if(s.rangeCount&&a.contains(s.focusNode)){const r=document.createRange();r.selectNodeContents(a);r.setEnd(s.focusNode,s.focusOffset);o=r.toString().length}return{id:a.closest('[data-id]')?.dataset.id,e:a.dataset.e,o}}
function setzen(m){if(!m)return;const a=$(m.id?`#prev [data-id="${m.id}"] [data-e="${m.e}"]`:`#prev [data-e="${m.e}"]`);if(!a)return;a.focus({preventScroll:true});const r=document.createRange(),w=document.createTreeWalker(a,4);let n,o=m.o;r.selectNodeContents(a);r.collapse(false);while(n=w.nextNode()){if(o<=n.length){r.setStart(n,o);r.collapse(true);break}o-=n.length}const s=getSelection();s.removeAllRanges();s.addRange(r)}
function blatt(){
  const p=$('#prev');if(!p||!cur)return;const m=marke(),E=modus==='blatt',S=seiten(cur,{edit:E});
  p.innerHTML=S.map((s,i)=>`<div class="rahmen">${s}</div>${i<S.length-1?`<div class="um-l">Seitenumbruch</div>`:''}`).join('')+`<p class="muted sn">${S.length===1?'Passt auf eine Seite':S.length+' Seiten'}</p>`;
  fit();if(!E)return;addBinden(p);setzen(m);wellen();
}
function fit(){$$('.rahmen').forEach(r=>{const b=r.firstElementChild,s=Math.min(b.classList.contains('quer')?1.6:1.4,(r.clientWidth||1)/b.offsetWidth);b.style.transform=`scale(${s})`;r.style.height=b.offsetHeight*s+'px'})}
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if($('#bv')&&!$('#bv').innerHTML)bv();fit();$$('#rows textarea').forEach(grow)},60)});
const inBlatt=e=>e.target.closest?.('#prev [data-e]');
document.addEventListener('compositionstart',()=>kompo=true);document.addEventListener('compositionend',e=>{kompo=false;if(inBlatt(e))bald()});
document.addEventListener('input',e=>{const a=inBlatt(e);if(!a)return;let v=a.innerText.replace(/\r/g,'').replace(/\n$/,'');if(!v.trim()){v='';if(a.childNodes.length&&!kompo)a.textContent=''}
  const id=a.closest('[data-id]')?.dataset.id,k=a.dataset.e;if(id){const r=cur.zeilen.find(z=>z.id===id);if(!r)return;r[k]=v;hilfeBald()}else{cur.titel=v.replace(/\n/g,' ');const i=$('.seite [data-k=titel]');if(i)i.value=cur.titel}
  touch((id||'')+k);wellen();tippZu();bald()});
document.addEventListener('focusin',e=>{const a=inBlatt(e),id=a?.closest('[data-id]')?.dataset.id;if(id&&id!==fokus){fokus=id;hilfe()}});
document.addEventListener('keydown',e=>{const a=inBlatt(e);if(a&&e.key==='Enter'&&(a.dataset.e==='titel'||a.dataset.e==='aufg'||a.dataset.e==='lp')){e.preventDefault();a.blur()}
  const g=e.target.closest?.('.grip');if(g&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();const id=g.closest('[data-id]').dataset.id;zeileTun(e.key==='ArrowUp'?'up':'down',cur.zeilen.find(z=>z.id===id));$(`${modus==='form'?'#rows':'#prev'} [data-id="${id}"] .grip`)?.focus()}});
document.addEventListener('paste',e=>{const a=inBlatt(e);if(!a)return;e.preventDefault();document.execCommand('insertText',false,(e.clipboardData.getData('text/plain')||'').replace(/\r/g,'').trim())});
document.addEventListener('click',e=>{const b=e.target.closest?.('#prev [data-r]');if(b)zeileTun(b.dataset.r,cur.zeilen.find(z=>z.id===b.closest('[data-id]').dataset.id))});

/* ---------- Unterstrichene Wörter: verändern den Text nicht, darum auch beim Tippen ruhig ---------- */
const GEHT=!!(window.CSS&&CSS.highlights&&window.Highlight);let funde=[];
function wellen(){
  funde=[];if(!GEHT)return;
  if(modus==='blatt')for(const e of $$('#prev [data-e=text],#prev [data-e=gruen]')){const w=document.createTreeWalker(e,4);let n;while(n=w.nextNode())for(const [re,art] of e.dataset.e==='text'?[[VAGE,'verb'],[WERT,'wert']]:[[WERT,'wert']])for(const m of n.data.matchAll(new RegExp(re.source,'giu'))){const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);funde.push({r,art,wort:m[0],e})}}
  CSS.highlights.set('vage',new Highlight(...funde.map(f=>f.r)));
}
const tippZu=()=>$('#tipp')?.remove();
document.addEventListener('click',e=>{
  if(e.target.closest?.('#tipp'))return;tippZu();if(!cur||!e.target.closest?.('#prev [data-e]'))return;
  const f=funde.find(f=>[...f.r.getClientRects()].some(b=>e.clientX>=b.left-2&&e.clientX<=b.right+2&&e.clientY>=b.top-2&&e.clientY<=b.bottom+4));if(!f)return;
  const r=cur.zeilen.find(z=>z.id===f.e.closest('[data-id]').dataset.id),k=f.e.dataset.e,b=f.r.getBoundingClientRect(),t=document.createElement('div'),vor=document.createRange();vor.selectNodeContents(f.e);vor.setEnd(f.r.startContainer,f.r.startOffset);const ab=vor.toString().length;
  t.id='tipp';t.setAttribute('role','dialog');t.setAttribute('aria-label','Hinweis zur Formulierung');
  t.innerHTML=f.art==='verb'?`<p><b>«${esc(f.wort)}» sieht man nicht.</b> Was tut das Kind, wenn es das kann?</p>${Object.entries(VERBEN).map(([n,v])=>`<div class="vb"><b>${n}</b>${v.map(x=>`<button data-er="${x}">${x}</button>`).join('')}</div>`).join('')}`:`<p><b>Woran erkennt man «${esc(f.wort)}»?</b> Schreiben Sie besser, was man sieht oder hört.</p>`;
  document.body.append(t);const x=Math.max(8,Math.min(b.left,innerWidth-t.offsetWidth-8)),y=b.bottom+8+t.offsetHeight>innerHeight?Math.max(8,b.top-t.offsetHeight-8):b.bottom+8;t.style.left=x+scrollX+'px';t.style.top=y+scrollY+'px';
  $$('[data-er]',t).forEach(q=>q.onclick=()=>{if(r[k].slice(ab,ab+f.wort.length)===f.wort){r[k]=r[k].slice(0,ab)+q.dataset.er+r[k].slice(ab+f.wort.length);touch();blatt();hilfe()}tippZu()});
});
addEventListener('keydown',e=>{if(e.key==='Escape')tippZu()});

/* ---------- Einführung: vier Schritte an einem Beispiel, das nicht gespeichert wird ---------- */
let zurueck=null;
function einfuehrung(){
  zurueck=cur&&cur!==probe?cur:null;const S=[
   ['Beginnen','Starten Sie leer, mit einer Vorlage oder mit einem Raster aus Word oder PDF.',()=>{if(cur)home();return '.new'}],
   ['Schreiben','Klicken Sie ins Blatt und schreiben Sie direkt hinein. Am Griff links ziehen Sie eine Zeile an einen anderen Ort. Unterstrichene Wörter sind unklar, ein Klick zeigt bessere.',()=>{bsp();return modus==='form'?'#rows .row':'#prev table'}],
   ['Drucken','Das Blatt sieht gedruckt genau so aus wie hier. Für ein PDF wählen Sie im Druckfenster «Als PDF speichern».',()=>{bsp();return '#pdf'}],
   ['Rückmelden','Klicken Sie für jedes Kind die Farben an und drucken Sie alle Blätter auf einmal. Kinder haben nur Nummern, den Namen schreiben Sie von Hand aufs Blatt.',()=>{bsp();view='rueck';ansicht();return '.kr'}]];
  const bsp=()=>{if(!probe){const v=VORLAGEN[0];probe=clean({titel:'Beispiel: '+v[1],fach:v[0],quer:true,opt:{lehr:true},klasse:{n:20},zeilen:v[2].map(([typ,text,rot,gelb,gruen])=>({typ,text,rot,gelb,gruen}))});edit(probe)}else if(view!=='blatt'){view='blatt';ansicht()}};
  const H=document.createElement('div'),P=document.createElement('div');H.className='fuehr-l';P.className='fuehr';P.setAttribute('role','dialog');P.setAttribute('aria-modal','true');P.setAttribute('aria-label','Einführung');document.body.append(H,P);let i=0,ziel='';
  const ort=()=>{const e=$(ziel);if(!e)return;const b=e.getBoundingClientRect(),h=Math.min(b.height,innerHeight*.55);H.style.cssText=`left:${b.left-6}px;top:${b.top-6}px;width:${b.width+12}px;height:${h+12}px`;const u=b.top+h+18,y=u+P.offsetHeight<innerHeight?u:b.top-P.offsetHeight-18>0?b.top-P.offsetHeight-18:innerHeight-P.offsetHeight-14;P.style.top=y+'px';P.style.left=Math.max(12,Math.min(b.left,innerWidth-P.offsetWidth-12))+'px'};
  const ende=()=>{H.remove();P.remove();removeEventListener('resize',ort);removeEventListener('scroll',ort);removeEventListener('keydown',tast,true);$$('main,.top').forEach(x=>x.inert=false);merk('gesehen',true);const z=zurueck;home();if(z)edit(z)};
  const tast=e=>{if(e.key==='Escape'){e.preventDefault();ende()}else if(e.ctrlKey||e.metaKey||/^[0-9]$|^Arrow/.test(e.key)){e.preventDefault();e.stopPropagation()}};
  const zeig=()=>{ziel=S[i][2]();document.onkeydown=null;P.innerHTML=`<small>Schritt ${i+1} von ${S.length}</small><h2>${S[i][0]}</h2><p>${S[i][1]}</p><div class="acts"><button class="btn s" data-x>${i===S.length-1?'Schliessen':'Beenden'}</button><span class="sp"></span>${i?'<button class="btn s" data-v2>Zurück</button>':''}${i<S.length-1?'<button class="btn s p" data-w2>Weiter</button>':''}</div>`;
    $('[data-x]',P).onclick=ende;if($('[data-v2]',P))$('[data-v2]',P).onclick=()=>{i--;zeig()};if($('[data-w2]',P))$('[data-w2]',P).onclick=()=>{i++;zeig()};
    $(ziel)?.scrollIntoView({block:'nearest'});if(innerWidth<1000)$(ziel)?.scrollIntoView({block:'start'});$$('main,.top').forEach(x=>x.inert=true);ort();requestAnimationFrame(ort);(i<S.length-1?$('[data-w2]',P):$('[data-x]',P)).focus()};
  addEventListener('resize',ort);addEventListener('scroll',ort,{passive:true});addEventListener('keydown',tast,true);zeig();
}

/* ---------- Zeilen ziehen (Maus, Stift, Finger) ---------- */
document.addEventListener('pointerdown',e=>{
  const g=e.target.closest?.('.grip');if(!g||e.button)return;e.preventDefault();g.focus();
  const el=g.closest('[data-id]'),w=el.closest('#prev,#rows'),id=el.dataset.id,y0=e.clientY;let ziel=null,an=false,py=y0,raf=0;
  const L=document.createElement('div');L.className='linie';g.setPointerCapture(e.pointerId);
  const plaetze=()=>{const o=[];let vor=null;for(const x of $$('[data-id],[data-grp]',w)){const b=x.getBoundingClientRect();if(x.dataset.grp){if(vor&&vor.t===x.dataset.grp)continue;vor={t:x.dataset.grp,b};const k=x.closest('thead')?.getBoundingClientRect()||b;o.push({t:vor.t,nach:null,y:k.bottom,b})}else{const l=o.at(-1);if(l&&l.nach===null&&!l.v){l.v=x.dataset.id;l.y=b.top}else o.at(-1).v=x.dataset.id;o.push({t:vor.t,nach:x.dataset.id,y:b.bottom,b})}}return o};
  const zeig=()=>{let best=null;for(const p of plaetze())if(!best||Math.abs(p.y-py)<Math.abs(best.y-py))best=p;ziel=best;if(best)L.style.cssText=`left:${best.b.left}px;width:${best.b.width}px;top:${best.y-2}px`};
  const lauf=()=>{const d=py<110?-12:py>innerHeight-60?12:0;if(d)scrollBy(0,d);zeig();raf=requestAnimationFrame(lauf)};
  const mv=v=>{py=v.clientY;if(!an&&Math.abs(py-y0)>4){an=true;document.body.append(L);el.classList.add('zieht');lauf()}};
  const ende=ok=>{cancelAnimationFrame(raf);L.remove();el.classList.remove('zieht');g.removeEventListener('pointermove',mv);g.removeEventListener('pointerup',up);g.removeEventListener('pointercancel',ab);
    if(!ok||!an||!ziel||ziel.nach===id||(ziel.v===id))return;const z=cur.zeilen,r=z.find(x=>x.id===id);z.splice(z.indexOf(r),1);r.typ=ziel.t;
    if(ziel.nach)z.splice(z.findIndex(x=>x.id===ziel.nach)+1,0,r);else{const j=z.findIndex(x=>x.typ===ziel.t);j<0?z.push(r):z.splice(j,0,r)}touch();rows();blatt()};
  const up=()=>ende(true),ab=()=>ende(false);
  g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',ab);
});

/* ---------- Prüfung ---------- */
let pdfUrl='';
async function vPruef(){
  const d=cur,z=d.zeilen.filter(x=>x.text.trim());
  $('#inh').innerHTML=`<div class="zwei"><div><div class="box"><h2>Prüfung</h2>${d.pruef.pdf?`<p>${esc(d.pruef.name)}</p><div class="acts"><a class="btn s" id="pauf" target="_blank" rel="noopener">In neuem Tab öffnen</a><button class="btn s" id="pwahl">Ersetzen</button><button class="btn s d" id="pweg">Entfernen</button></div>`:`<p class="muted">Hängen Sie die Prüfung als PDF an. Sie bleibt in diesem Browser. Nur leere Prüfungen, keine ausgefüllten.</p><button class="btn p" id="pwahl">PDF anhängen</button>`}</div>
  <div class="box"><h2>Aufgaben den Kompetenzen zuordnen</h2>${z.length?`<label class="kurz">Anzahl Aufgaben<input type="number" id="pn" min="0" max="30" value="${d.pruef.n||''}"></label><div id="pt"></div>`:'<p class="muted">Schreiben Sie zuerst Kompetenzen ins Blatt.</p>'}</div></div><div class="box pdf" id="pv" ${d.pruef.pdf?'':'hidden'}></div></div>`;
  $('#pwahl').onclick=()=>$('#pfile').click();
  if($('#pweg'))$('#pweg').onclick=()=>{d.pruef.pdf='';d.pruef.name='';touch();vPruef();toast('Prüfung entfernt','Rückgängig',()=>schritt(zur,vorw))};
  if($('#pn')){$('#pn').onchange=e=>{d.pruef.n=Math.max(0,Math.min(30,Math.floor(+e.target.value)||0));e.target.value=d.pruef.n||'';touch();matrix()};matrix()}
  if(d.pruef.pdf){let b;try{b=await pdfHolen(d.pruef.pdf)}catch{}if(cur!==d||view!=='pruef'||!$('#pv'))return;URL.revokeObjectURL(pdfUrl);if(b){pdfUrl=URL.createObjectURL(b);$('#pauf').href=pdfUrl;$('#pv').innerHTML=`<iframe src="${pdfUrl}" title="Prüfung"></iframe>`}else{$('#pauf').hidden=true;$('#pv').innerHTML='<p class="muted">Das PDF ist in diesem Browser nicht mehr vorhanden. Hängen Sie es neu an.</p>'}}
}
function matrix(){
  const d=cur,z=d.zeilen.filter(x=>x.text.trim()),n=Math.max(d.pruef.n,...z.flatMap(aufgaben),0);if(!n){$('#pt').innerHTML='<p class="muted">Geben Sie an, wie viele Aufgaben die Prüfung hat. Dann klicken Sie an, was wozu gehört.</p>';return}
  const nr=[...Array(n)].map((_,i)=>i+1),ohneK=nr.filter(i=>!z.some(x=>aufgaben(x).includes(i))),ohneA=z.filter(x=>!aufgaben(x).length).length;
  $('#pt').innerHTML=`<div class="mx"><table><thead><tr><th>Kompetenz</th>${nr.map(i=>`<th>${i}</th>`).join('')}</tr></thead>${Object.keys(TYP).map(t=>{const q=z.filter(x=>x.typ===t);return q.length?`<tbody><tr class="mt"><th colspan="${n+1}">${TYP[t]}</th></tr>${q.map(x=>{const a=aufgaben(x);return `<tr data-id="${x.id}"><td>${esc(x.text)}</td>${nr.map(i=>`<td><input type="checkbox" data-n="${i}" ${a.includes(i)?'checked':''} aria-label="Aufgabe ${i}: ${esc(x.text)}"></td>`).join('')}</tr>`}).join('')}</tbody>`:''}).join('')}</table></div>
   <p class="muted">${ohneK.length?`Noch ohne Kompetenz: Aufgabe ${ohneK.join(', ')}. `:'Jede Aufgabe gehört zu einer Kompetenz. '}${ohneA?`${ohneA} ${ohneA===1?'Kompetenz wird':'Kompetenzen werden'} in dieser Prüfung nicht geprüft.`:'Alle Kompetenzen werden geprüft.'}</p>`;
  $$('#pt [data-n]').forEach(c=>c.onchange=()=>{const x=d.zeilen.find(q=>q.id===c.closest('[data-id]').dataset.id),s=new Set(aufgaben(x)),i=+c.dataset.n;c.checked?s.add(i):s.delete(i);x.aufg=[...s].sort((a,b)=>a-b).join(', ');if(!d.pruef.n)d.pruef.n=n;d.opt.aufg=true;touch();const id=x.id;matrix();$(`#pt [data-id="${id}"] [data-n="${i}"]`)?.focus()});
}
$('#pfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!cur)return;const d=cur;try{const u=new Uint8Array(await f.arrayBuffer());if(!istPdf(u))return toast('Das ist kein PDF.');const id=uid();await pdfLegen(id,new Blob([u],{type:'application/pdf'}));d.pruef.pdf=id;d.pruef.name=f.name.slice(0,200);if(cur===d){touch();if(view==='pruef')vPruef()}}catch{toast('Das PDF liess sich nicht speichern. Vielleicht ist der Speicher des Browsers voll.')}};

/* ---------- Rückmeldungen ---------- */
const gueltig=()=>cur.zeilen.filter(x=>x.text.trim()),ein=k=>cur.klasse.e[k]||(cur.klasse.e[k]={w:{},bem:''}),zahl=k=>gueltig().filter(x=>cur.klasse.e[k]?.w[x.id]).length;
const nZahl=()=>`<label class="kurz">Anzahl Kinder<input type="number" id="kn" min="0" max="${MAXK}" value="${cur.klasse.n||''}"></label>`;
function nBind(f){$('#kn').onchange=e=>{const n=Math.max(0,Math.min(MAXK,Math.floor(+e.target.value)||0)),weg=Object.entries(cur.klasse.e).filter(([k,v])=>+k>n&&(v.bem.trim()||Object.keys(v.w).length));if(weg.length){weg.length&&toast(`Rückmeldungen ab Nummer ${n+1} entfernt`,'Rückgängig',()=>schritt(zur,vorw))}for(const k of Object.keys(cur.klasse.e))if(+k>n)delete cur.klasse.e[k];cur.klasse.n=n;touch();f()}}
const bausteine=()=>{const l=merk('bausteine');return Array.isArray(l)?l.filter(x=>typeof x==='string'&&x.trim()):[]};
let nach='kind',zAkt=0,kAkt=0,bt; // nach: 'kind' = Kind für Kind, 'komp' = Kompetenz für Kompetenz
const ampel=w=>`<div class="ampel" role="group" aria-label="Beurteilung">${FARBE.map(([f,l],i)=>`<button data-w="${f}" aria-pressed="${w===f}" title="${l} (Taste ${i+1})" aria-label="${l}">${sym(f)}</button>`).join('')}</div>`;
function vRueck(){
  const d=cur,z=gueltig();
  if(!z.length||!d.klasse.n){$('#inh').innerHTML=`<div class="box schmal"><h2>Rückmeldungen</h2>${z.length?`<p>Wie viele Kinder hat die Klasse? Jedes Kind bekommt eine Nummer. Die Liste, welches Kind welche Nummer hat, führen Sie ausserhalb der App.</p>${nZahl()}`:'<p class="muted">Schreiben Sie zuerst Kompetenzen ins Blatt.</p>'}</div>`;if($('#kn')){nBind(vRueck);$('#kn').focus()}return}
  const N=d.klasse.n,K=nach==='komp',nr=[...Array(N)].map((_,i)=>i+1);kind=Math.min(kind,N);zAkt=Math.min(zAkt,z.length-1);kAkt=Math.min(kAkt,N-1);
  const e=d.klasse.e[kind]||{w:{},bem:''},x0=z[zAkt],kz=x=>nr.filter(k=>d.klasse.e[k]?.w[x.id]).length;
  const wahl=K?`<div class="kl-l" role="group" aria-label="Kompetenzen">${z.map((x,i)=>`<button data-ko="${i}" ${i===zAkt?'aria-current="true"':''}><span>${esc(x.text)}</span><small>${kz(x)} von ${N}${x.aufg?' · Aufgabe '+esc(x.aufg):''}</small></button>`).join('')}</div>`
   :`<div class="kg" role="group" aria-label="Kinder">${nr.map(k=>{const c=zahl(k);return `<button data-kind="${k}" class="${c===z.length?'voll':c?'teil':''}" ${k===kind?'aria-current="true"':''} aria-label="Kind ${k}, ${c} von ${z.length} beurteilt">${k}</button>`}).join('')}</div>`;
  const tasten=`<p class="muted tast">Tasten: <kbd>1</kbd> Rot, <kbd>2</kbd> Gelb, <kbd>3</kbd> Grün, <kbd>0</kbd> leer, <kbd>↑</kbd> <kbd>↓</kbd> wechseln, <kbd>←</kbd> <kbd>→</kbd> ${K?'andere Kompetenz':'anderes Kind'}</p>`;
  $('#inh').innerHTML=`<div class="rz ${K?'komp':''}"><div class="box"><div class="um" role="group" aria-label="Reihenfolge"><button class="btn s" data-nach="kind" aria-pressed="${!K}">Kind für Kind</button><button class="btn s" data-nach="komp" aria-pressed="${K}">Nach Kompetenz</button></div>${wahl}${nZahl()}<div class="acts" style="margin-top:12px">${K?'':'<button class="btn s" id="d1">Dieses Blatt drucken</button>'}<button class="btn s" id="da">Alle ausgefüllten drucken</button></div><p class="muted kl">Keine Namen in die Rückmeldung schreiben. Die Einträge liegen unverschlüsselt in diesem Browser.</p></div>
  <div class="box">${K?`<div class="kh"><h2>${esc(x0.text)}</h2></div><p class="muted" id="kz">${kz(x0)} von ${N} Kindern beurteilt${x0.aufg?', Aufgabe '+esc(x0.aufg):''}</p>${tasten}${d.art==='raster'?`<ul class="def">${FARBE.filter(([f])=>x0[f].trim()).map(([f])=>`<li>${sym(f)}<span>${esc(x0[f])}</span></li>`).join('')}</ul>`:''}<div class="kk">${nr.map(k=>`<div class="kr" data-kd="${k}" data-id="${x0.id}"><b>Kind ${k}</b>${ampel(d.klasse.e[k]?.w[x0.id])}</div>`).join('')}</div><div class="acts" style="margin-top:14px"><button class="btn" id="kv" ${zAkt<1?'disabled':''}>Vorherige Kompetenz</button><button class="btn p" id="kw" ${zAkt>=z.length-1?'disabled':''}>Nächste Kompetenz</button><button class="btn" id="rg">Rest auf Grün</button></div>`
  :`<div class="kh"><h2>Kind ${kind}</h2><span class="muted" id="kz">${zahl(kind)} von ${z.length} beurteilt</span><span class="sp"></span><button class="btn s" id="rg">Rest auf Grün</button></div>${tasten}
  ${Object.keys(TYP).map(t=>{const q=z.filter(x=>x.typ===t);return q.length?`<h3>${TYP[t]}</h3>${q.map(x=>`<div class="kr" data-kd="${kind}" data-id="${x.id}"><div><b>${esc(x.text)}</b>${x.aufg?`<span class="muted"> Aufgabe ${esc(x.aufg)}</span>`:''}<p class="muted" data-tx>${esc(x[e.w[x.id]]||'')}</p></div>${ampel(e.w[x.id])}</div>`).join('')}`:''}).join('')}
  <label style="margin-top:16px">Rückmeldung an das Kind<textarea id="bem" rows="3">${esc(e.bem)}</textarea></label><div id="bst"></div>
  <div class="acts" style="margin-top:14px"><button class="btn" id="kv" ${kind<2?'disabled':''}>Vorheriges Kind</button><button class="btn p" id="kw" ${kind>=N?'disabled':''}>Nächstes Kind</button></div>`}</div>${K?'':'<div class="bv"><p class="muted">So wird das Blatt gedruckt</p><div id="bv"></div></div>'}</div>`;
  nBind(vRueck);
  $$('[data-nach]').forEach(b=>b.onclick=()=>{nach=b.dataset.nach;zAkt=kAkt=0;vRueck()});
  $$('[data-kind]').forEach(b=>b.onclick=()=>{kind=+b.dataset.kind;zAkt=0;vRueck()});$$('[data-ko]').forEach(b=>b.onclick=()=>{zAkt=+b.dataset.ko;kAkt=0;vRueck()});
  const R=$$('.kr'),reihe=z.length&&!K?R.map(r=>r.dataset.id):null;
  const akt=(i,roll)=>{i=Math.max(0,Math.min(R.length-1,i));K?kAkt=i:zAkt=i;R.forEach((r,j)=>r.classList.toggle('akt',j===i));if(roll)R[i].scrollIntoView({block:'nearest'})};
  const setz=(r,f)=>{const k=+r.dataset.kd,id=r.dataset.id,w=ein(k).w;f?w[id]=f:delete w[id];touch();$$('[data-w]',r).forEach(x=>x.setAttribute('aria-pressed',x.dataset.w===w[id]));
    if(K){const c=kz(x0);$('#kz').textContent=`${c} von ${N} Kindern beurteilt${x0.aufg?', Aufgabe '+x0.aufg:''}`;$('[data-ko][aria-current] small').textContent=`${c} von ${N}${x0.aufg?' · Aufgabe '+x0.aufg:''}`}
    else{$('[data-tx]',r).textContent=d.zeilen.find(x=>x.id===id)[w[id]]||'';const c=zahl(kind);$('#kz').textContent=`${c} von ${z.length} beurteilt`;$(`[data-kind="${kind}"]`).className=c===z.length?'voll':c?'teil':'';bvBald()}};
  R.forEach((r,i)=>$$('[data-w]',r).forEach(b=>b.onclick=()=>{akt(i);setz(r,b.getAttribute('aria-pressed')==='true'?'':b.dataset.w)}));akt(K?kAkt:zAkt);
  const weiter=s=>{if(K){const n=zAkt+s;if(n<0||n>=z.length)return;zAkt=n;kAkt=0}else{const n=kind+s;if(n<1||n>N)return;kind=n;zAkt=0}vRueck();$('.kh').scrollIntoView({block:'center'})};
  $('#kv').onclick=()=>weiter(-1);$('#kw').onclick=()=>weiter(1);
  document.onkeydown=v=>{if(v.ctrlKey||v.metaKey||v.altKey||$('dialog[open]')||v.target.closest?.('input,textarea,select'))return;const i=K?kAkt:zAkt,f={1:'rot',2:'gelb',3:'gruen',0:'',Backspace:''}[v.key];
    if(f!==undefined){v.preventDefault();document.activeElement?.blur?.();setz(R[i],f);if(f){if(i<R.length-1)akt(i+1,1);else toast(K?(zAkt<z.length-1?'Alle Kinder durch. Mit der Pfeiltaste nach rechts zur nächsten Kompetenz.':'Alle Kinder durch.'):(kind<N?'Alles beurteilt. Mit der Pfeiltaste nach rechts zum nächsten Kind.':'Das war das letzte Kind.'))}}
    else if(v.key==='ArrowDown'||v.key==='ArrowUp'){v.preventDefault();akt(i+(v.key==='ArrowDown'?1:-1),1)}else if(v.key==='ArrowRight'||v.key==='ArrowLeft'){v.preventDefault();weiter(v.key==='ArrowRight'?1:-1)}};
  $('#rg').onclick=()=>{if(K)nr.forEach(k=>{const w=ein(k).w;w[x0.id]||(w[x0.id]='gruen')});else{const w=ein(kind).w;z.forEach(x=>w[x.id]||(w[x.id]='gruen'))}touch();vRueck()};
  $('#da').onclick=()=>{const l=fertige();l.length?druck(l):toast('Noch kein Kind hat eine Rückmeldung.')};
  if(K)return;
  grow($('#bem'));$('#d1').onclick=()=>druck([kind]);$('#bem').oninput=v=>{ein(kind).bem=v.target.value;grow(v.target);touch('bem'+kind);bvBald();stand2()};
  const stand2=()=>{const s=$('#bn');if(s)s.disabled=!$('#bem').value.trim()||bausteine().includes($('#bem').value.trim())};
  const bsZeig=()=>{const l=bausteine();$('#bst').innerHTML=`<div class="bs">${l.map((t,i)=>`<button data-bs="${i}" title="${esc(t)}">${esc(t.length>60?t.slice(0,58)+' …':t)}</button>`).join('')}</div><div class="acts"><button class="btn s" id="bn">Text als Baustein speichern</button>${l.length?'<button class="btn s" id="bb">Bausteine bearbeiten</button>':''}</div>`;stand2();
    $$('[data-bs]').forEach(b=>b.onclick=()=>{const t=$('#bem'),v=t.value.replace(/\s+$/,'');t.value=(v?v+' ':'')+l[b.dataset.bs];ein(kind).bem=t.value;grow(t);touch();bvBald();stand2()});
    $('#bn').onclick=()=>{merk('bausteine',[...bausteine(),$('#bem').value.trim().slice(0,500)].slice(-60));bsZeig();toast('Baustein gespeichert')};
    if($('#bb'))$('#bb').onclick=()=>{const g=dlg(`<h2>Textbausteine</h2><p class="muted">Ein Baustein pro Zeile. Keine Namen verwenden.</p><textarea class="gross" aria-label="Textbausteine">${esc(bausteine().map(t=>t.replace(/\s*\n\s*/g,' ')).join('\n'))}</textarea><div class="acts" style="margin-top:14px"><button class="btn p" id="bok">Speichern</button><button class="btn" data-zu>Abbrechen</button></div>`);$('#bok').onclick=()=>{merk('bausteine',[...new Set($('textarea',g).value.split('\n').map(t=>t.trim().slice(0,500)).filter(Boolean))].slice(0,60));g.close();bsZeig()}}};
  bsZeig();bv();
}
const bvBald=()=>{clearTimeout(bt);bt=setTimeout(bv,200)};
function bv(){const p=$('#bv');if(!p||!cur||!p.offsetParent)return;p.innerHTML=seiten(cur,{kind}).map(s=>`<div class="rahmen">${s}</div>`).join('');fit()}
const fertige=()=>[...Array(cur.klasse.n)].map((_,i)=>i+1).filter(k=>zahl(k)||cur.klasse.e[k]?.bem.trim());

/* ---------- Klassenübersicht ---------- */
function uebersicht(druckt){
  const d=cur,z=gueltig(),nr=[...Array(d.klasse.n)].map((_,i)=>i+1),W=(k,x)=>d.klasse.e[k]?.w[x.id];
  return `<table class="ku"><thead><tr><th>Kompetenz</th>${nr.map(k=>`<th class="kn">${k}</th>`).join('')}<th class="bal">Verteilung</th></tr></thead>${Object.keys(TYP).map(t=>{const q=z.filter(x=>x.typ===t);return q.length?`<tbody><tr class="mt"><th colspan="${nr.length+2}">${TYP[t]}</th></tr>${q.map(x=>{const c={rot:0,gelb:0,gruen:0};nr.forEach(k=>{const w=W(k,x);if(w)c[w]++});const s=c.rot+c.gelb+c.gruen;return `<tr data-id="${x.id}"><td>${esc(x.text)}</td>${nr.map(k=>{const w=W(k,x);return druckt?`<td class="f-${w||'0'}">${w?sym(w):''}</td>`:`<td class="f-${w||'0'}"><button data-k2="${k}" title="Kind ${k}: ${w?FNAME[w]:'offen'}" aria-label="Kind ${k}: ${w?FNAME[w]:'offen'}">${w?sym(w):''}</button></td>`}).join('')}<td class="bal">${s?`<div class="bl">${FARBE.map(([f])=>c[f]?`<i class="b-${f}" style="flex:${c[f]}">${c[f]}</i>`:'').join('')}</div>`:''}</td></tr>`}).join('')}</tbody>`:''}).join('')}</table>`;
}
function vKlasse(){
  const d=cur,z=gueltig();if(!z.length||!d.klasse.n||!fertige().length){$('#inh').innerHTML=`<div class="box schmal"><h2>Klassenübersicht</h2><p class="muted">Sobald Sie Rückmeldungen ausfüllen, sehen Sie hier alle Kinder und Kompetenzen in Farben.</p><button class="btn p" id="zr">Zu den Rückmeldungen</button></div>`;$('#zr').onclick=()=>{view='rueck';ansicht()};return}
  const nr=[...Array(d.klasse.n)].map((_,i)=>i+1),ue=z.map(x=>({x,l:nr.filter(k=>['rot','gelb'].includes(d.klasse.e[k]?.w[x.id])),r:nr.filter(k=>d.klasse.e[k]?.w[x.id]==='rot')})).filter(a=>a.l.length).sort((a,b)=>b.l.length+b.r.length-a.l.length-a.r.length);
  const y=$('.kx')?.scrollLeft||0;
  $('#inh').innerHTML=`<div class="box"><div class="kh"><h2>Klassenübersicht</h2><span class="muted">Ein Klick auf ein Feld wechselt die Farbe.</span><span class="sp"></span><button class="btn s" id="ukd">Übersicht drucken</button></div><div class="kx">${uebersicht()}</div></div>
  <div class="box"><h2>Wo es noch Übung braucht</h2>${ue.length?`<ul class="ue">${ue.map(a=>`<li><b>${esc(a.x.text)}</b><span>${a.r.length?`<i>${sym('rot')}</i> Kind ${a.r.join(', ')} `:''}${a.l.length>a.r.length?`<i>${sym('gelb')}</i> Kind ${a.l.filter(k=>!a.r.includes(k)).join(', ')}`:''}</span></li>`).join('')}</ul>`:'<p class="muted">Bei allen beurteilten Kompetenzen steht alles auf Grün.</p>'}</div>`;
  $('.kx').scrollLeft=y;$('#ukd').onclick=()=>druck('klasse');
  $$('[data-k2]').forEach(b=>b.onclick=()=>{const id=b.closest('[data-id]').dataset.id,k=+b.dataset.k2,w=ein(k).w,f=[undefined,'rot','gelb','gruen'],n=f[(f.indexOf(w[id])+1)%4];n?w[id]=n:delete w[id];touch();vKlasse();$(`.ku [data-id="${id}"] [data-k2="${k}"]`)?.focus()});
}

/* ---------- Drucken ---------- */
let gewollt=null;
function vor(was){
  let q=cur.quer,h;
  if(was==='klasse'){q=true;h=`<section class="blatt quer frei"><div class="kopf"><h1>Klassenübersicht: ${esc(cur.titel||'Ohne Titel')}</h1><p class="meta">${[cur.fach,cur.stufe,new Date().toLocaleDateString('de-CH')].filter(Boolean).map(esc).join(' · ')}</p></div>${uebersicht(true)}</section>`}
  else h=(Array.isArray(was)?was.flatMap(k=>seiten(cur,{kind:k})):seiten(cur)).join('');
  $('#druck').innerHTML=h;let s=$('#seite');if(!s){s=document.createElement('style');s.id='seite';document.head.append(s)}
  s.textContent=`@page{size:A4 ${q?'landscape':'portrait'};margin:${was==='klasse'?'12mm':0}}`;document.title=(was==='klasse'?'Klassenübersicht ':Array.isArray(was)?'Rückmeldungen ':'')+dname(cur);
}
addEventListener('beforeprint',()=>{if(cur)vor(gewollt??(view==='klasse'&&fertige().length?'klasse':null))});addEventListener('afterprint',()=>{gewollt=null;document.title='AL-Raster – Kompetenzraster und Lernziele'});
function druck(was){gewollt=was??(view==='rueck'&&cur.klasse.n&&(zahl(kind)||cur.klasse.e[kind]?.bem.trim())?[kind]:view==='klasse'&&fertige().length?'klasse':null);vor(gewollt);toast('Für ein PDF im Druckfenster «Als PDF speichern» wählen.');setTimeout(()=>window.print(),60)}

/* ---------- Start ---------- */
$('#home').onclick=home;
function mode(m){document.documentElement.dataset.mode=m;$('#mode').textContent=m==='dark'?'Hell':'Dunkel';try{localStorage.setItem('alraster.mode',m)}catch{}}
let m0='light';try{m0=localStorage.getItem('alraster.mode')||m0}catch{}mode(m0==='dark'?'dark':'light');
$('#mode').onclick=()=>mode(document.documentElement.dataset.mode==='dark'?'light':'dark');
$('#hilf').onclick=einfuehrung;home();document.fonts?.ready.then(()=>{if(cur&&view==='blatt')blatt();else if(!cur&&da().length)liste();if(!cur&&!docs.length&&!merk('gesehen'))einfuehrung()});
// PDFs, die zu keinem Blatt mehr gehören, beim Start aufräumen (nur wenn kein zweites Fenster stört)
(async()=>{try{const alt=await pdfIds();if(!alt.length)return;const da=new Set(lesen(localStorage.getItem(KEY)).map(d=>d.pruef.pdf)),grenze=Date.now()-6048e5;for(const id of alt)if(!da.has(id)&&parseInt(id.slice(0,8),36)<grenze)await pdfWeg(id)}catch{}})();
