/* =====================================================================
   Lernpfad: Stufen mit Tutorial und Aufgabe, Lehrperson, Hilfe-Modus
   ===================================================================== */
const STAGES=[
 {id:'buehne',name:'Die Bühne',short:'Orte, Figuren und Dinge auf die Bühne stellen',feats:[],
  tut:['Willkommen bei <b>AnimAL</b>! Links in der Bibliothek findest du <b>Figuren</b>, <b>Dinge</b> und <b>Orte</b>. Tippe eine Figur an: Sie kommt auf die Bühne.',
       'Ziehe eine Figur auf der Bühne, um sie hinzustellen. Rechts machst du sie <b>grösser oder kleiner</b> oder <b>spiegelst</b> sie, damit sie in die andere Richtung schaut.'],
  quest:[{t:'Wähle unter «Orte» einen Hintergrund',ev:'bg'},{t:'Stelle 2 Figuren auf die Bühne',ev:'add',n:2},{t:'Spiegle eine Figur',ev:'flip'},{t:'Mache eine Figur grösser oder kleiner',ev:'scale'}]},
 {id:'aufnehmen',name:'Ziehen und aufnehmen',short:'Figuren bewegen: Solange du ziehst, läuft die Zeit',feats:['rec'],
  tut:['Jetzt kommt Bewegung in deinen Film. Unten gibt es neu den roten Knopf <b>Aufnehmen</b>.',
       'Schalte <b>Aufnehmen</b> ein und ziehe eine Figur über die Bühne. Solange du ziehst, läuft die Zeit, und AnimAL merkt sich jede Bewegung.',
       'Lass los, wenn du fertig bist. Mit <b>Zum Anfang</b> und <b>Abspielen</b> schaust du deinen Film an.'],
  quest:[{t:'Schalte «Aufnehmen» ein',ev:'recOn'},{t:'Ziehe eine Figur über die Bühne',ev:'rec',test:d=>d.mode==='move'},{t:'Schau deinen Film an',ev:'play'},{t:'Nimm auch eine zweite Figur auf',ev:'rec',uniq:'a',n:2,test:d=>d.mode==='move'}]},
 {id:'gelenke',name:'Gelenke',short:'Arme, Beine und Kopf einzeln drehen',feats:['joints'],
  tut:['Jede Figur hat <b>Gelenke</b>: Hals, Schultern und Füsse. Grosse Figuren haben auch Ellbogen, Hände und Knie.',
       'Tippe eine Figur an. Die <b>gelben Punkte</b> sind Gelenke. Ziehe an einem Arm: Er dreht sich am Gelenk. Am <b>blauen Punkt</b> verschiebst du die ganze Figur.',
       'Mit <b>Aufnehmen</b> kannst du auch einen Arm bewegen. Nimm zuerst den Weg auf, dann zurück zum Anfang und den Arm dazu: Schicht für Schicht.'],
  quest:[{t:'Drehe einen Arm',ev:'rotPart',test:d=>/arm/i.test(d.part)},{t:'Drehe den Kopf',ev:'rotPart',test:d=>d.part==='kopf'},{t:'Nimm eine Arm-Bewegung auf, zum Beispiel Winken',ev:'rec',test:d=>d.mode==='rot'},{t:'Schau den Film an',ev:'play'}]},
 {id:'stimme',name:'Stimme und Mund',short:'Mit dem Mikrofon sprechen, der Mund bewegt sich mit',feats:['voice'],
  tut:['Jetzt sprechen deine Figuren! Der Knopf <b>Stimme</b> nimmt mit dem Mikrofon des Computers auf.',
       'Wähle, <b>wer spricht</b>. Der Mund dieser Figur bewegt sich dann ganz automatisch zu deiner Stimme.',
       'Tipp: Lass den Film beim Sprechen mitlaufen. So passt die Stimme genau zur Bewegung. Ein Ton ohne Figur ist der <b>Erzähler</b>.'],
  quest:[{t:'Öffne «Stimme»',ev:'micOpen'},{t:'Nimm einen Satz für eine Figur auf',ev:'voice',test:d=>!!d.a},{t:'Schau und hör den Film an',ev:'play'}]},
 {id:'gesicht',name:'Gesicht und Dialog',short:'Fröhlich, traurig, wütend: Figuren zeigen Gefühle',feats:['face'],
  tut:['Figuren können fröhlich, traurig, wütend oder erstaunt schauen. Rechts unter <b>Gesicht</b> wählst du den Ausdruck. Blinzeln tun sie von selbst.',
       'Der Ausdruck gilt <b>ab der Stelle im Film</b>, wo du gerade bist. So kann eine Figur zuerst fröhlich und später traurig sein.'],
  quest:[{t:'Wähle einen Ausdruck für eine Figur',ev:'expr'},{t:'Wechsle den Ausdruck später im Film nochmals',ev:'expr',test:d=>d.t>0.4},{t:'Lass zwei Figuren miteinander sprechen',ev:'voice',uniq:'a',n:2,test:d=>!!d.a}]},
 {id:'zeitleiste',name:'Zeitleiste',short:'Töne verschieben und kürzen, Filmlänge, Bewegungen löschen',feats:['tl'],
  tut:['In der <b>Zeitleiste</b> unten hat jede Figur eine Zeile. Blaue Striche sind Bewegungen, rote Blöcke sind Töne.',
       'Ziehe einen Ton in der Mitte, um ihn zu <b>verschieben</b>. Ziehe am Rand, um ihn zu <b>kürzen</b>. Oben rechts stellst du die <b>Filmlänge</b> ein.',
       'Rechts unter <b>Bewegung löschen</b> entfernst du Bewegungen ab der aktuellen Stelle. Praktisch, wenn etwas nicht gut geworden ist.'],
  quest:[{t:'Verschiebe einen Ton',ev:'clipMove'},{t:'Kürze einen Ton',ev:'clipTrim'},{t:'Ändere die Filmlänge',ev:'dur'},{t:'Lösche eine Bewegung ab einer Stelle',ev:'delMotion'}]},
 {id:'bewegungen',name:'Fertige Bewegungen',short:'Gehen, Winken, Springen, Jubeln auf Knopfdruck',feats:['moves'],
  tut:['Manche Bewegungen braucht man oft: Gehen, Winken, Springen. Die gibt es jetzt <b>fertig</b>.',
       'Wähle eine Figur, gehe in der Zeitleiste an die richtige Stelle und tippe rechts auf eine Bewegung. Danach kannst du sie mit Aufnehmen oder an den Gelenken noch verändern.'],
  quest:[{t:'Lass eine Figur gehen',ev:'move',test:d=>d.kind==='gehen'},{t:'Lass eine Figur winken',ev:'move',test:d=>d.kind==='winken'},{t:'Probiere noch 2 andere Bewegungen',ev:'move',uniq:'kind',n:4}]},
 {id:'posen',name:'Posen',short:'Wie die Profis: Posen setzen, AnimAL rechnet dazwischen',feats:['poses'],
  tut:['Profis animieren mit <b>Posen</b>: Du stellst die Figur an einer Stelle hin und drückst den Knopf <b>Pose</b>.',
       'Dann gehst du in der Zeitleiste weiter, stellst eine neue Pose und merkst sie wieder. AnimAL rechnet die Bewegung dazwischen <b>weich</b> aus.',
       'Mit den Pfeilen neben «Pose» springst du von Pose zu Pose und kannst sie verbessern.'],
  quest:[{t:'Merke eine erste Pose',ev:'pose'},{t:'Merke 3 Posen an verschiedenen Stellen',ev:'pose',uniq:'t',n:3},{t:'Schau die Bewegung an',ev:'play'}]},
 {id:'baukasten',name:'Figuren bauen',short:'Eigene Figuren zusammensetzen',feats:['build'],
  tut:['Im <b>Baukasten</b> setzt du eigene Figuren zusammen: Haut oder Fell, Haare, Mütze, Kleider, Brille und mehr.',
       'In der Bibliothek unter <b>Meine</b> findest du den Baukasten und alle Figuren, die du gebaut hast. Bei Figuren auf der Bühne kannst du rechts das <b>Aussehen ändern</b>.'],
  quest:[{t:'Öffne den Baukasten (Bibliothek, «Meine»)',ev:'buildOpen'},{t:'Baue eine Figur und gib ihr einen Namen',ev:'build'},{t:'Stelle deine Figur auf die Bühne',ev:'addMine'}]},
 {id:'kamera',name:'Kamera',short:'Ranzoomen, schwenken, wackeln: wie im echten Film',feats:['cam'],
  tut:['Jetzt führst du auch die <b>Kamera</b>! Mit dem Knopf <b>Kamera</b> siehst du die ganze Bühne und einen <b>gelben Rahmen</b>. Nur was im Rahmen ist, sieht man im Film.',
       'Ziehe den Rahmen, um die Kamera zu bewegen. Ziehe an einer <b>Ecke</b> oder drehe am Mausrad, um zu zoomen. <b>Kamera merken</b> funktioniert wie bei den Posen: Zwischen zwei gemerkten Stellen fährt die Kamera weich.',
       'Rechts gibt es <b>fertige Kamerafahrten</b>: Ranzoomen, Rauszoomen, Schwenken, Schnitt, Folgen und Wackeln. Mit <b>Aufnehmen</b> kannst du die Kamera auch live führen, solange du ziehst.'],
  quest:[{t:'Öffne die Kamera',ev:'camOn'},{t:'Zoome heran oder verschiebe die Kamera',ev:'camKey'},{t:'Füge eine fertige Kamerafahrt ein',ev:'camMove'},{t:'Schau den Film an',ev:'play'}]}
];
const LS_KEY='animal.lernpfad';
let FS={done:[],cur:null,free:false,ver:0};
function loadFS(){try{const o=JSON.parse(localStorage.getItem(LS_KEY));if(o&&Array.isArray(o.done))FS=Object.assign(FS,o);}catch(e){}}
function saveFS(){FS.ver++;try{localStorage.setItem(LS_KEY,JSON.stringify(FS));}catch(e){}}
function featOn(f){if(FS.free)return true;for(const s of STAGES)if(s.feats.includes(f)&&(FS.done.includes(s.id)||(FS.cur&&FS.cur.id===s.id)))return true;return false;}
function applyFeats(){$$('[data-feat]').forEach(el=>el.classList.toggle('hidden',!featOn(el.dataset.feat)));
  $('#learnCnt').textContent=(FS.free?STAGES.length:FS.done.length)+'/'+STAGES.length;if(!featOn('rec')&&S.rec)setRec(false);}
function stageOpen(i){return FS.free||i===0||FS.done.includes(STAGES[i-1].id)||FS.done.includes(STAGES[i].id);}

/* Ereignisse aus der App: zählen für die Aufgabe */
function emit(ev,d={}){
  const c=FS.cur;if(!c)return;const st=STAGES.find(s=>s.id===c.id);if(!st)return;let changed=false;
  const full=j=>c.p[j]>=(st.quest[j].n||1);
  /* gleiche Ereignisse und «Abspielen» zählen erst, wenn die Schritte davor geschafft sind */
  const blocked=(i,e)=>st.quest.slice(0,i).some((p,j)=>!full(j)&&(p.ev===e||e==='play'));
  c.u=c.u||{};
  st.quest.forEach((q,i)=>{if(q.uniq&&q.ev===ev&&(!q.test||q.test(d))){const s=c.u[i]=c.u[i]||[];const v=String(d[q.uniq]);if(!s.includes(v))s.push(v);}});
  for(let i=0;i<st.quest.length;i++){const q=st.quest[i];if(q.ev!==ev||full(i)||q.uniq)continue;if(q.test&&!q.test(d))continue;if(blocked(i,ev))continue;
    c.p[i]++;changed=true;break;}
  st.quest.forEach((q,i)=>{if(q.uniq&&!full(i)&&!blocked(i,q.ev)){const n=(c.u[i]||[]).length;if(n!==c.p[i]){c.p[i]=n;changed=true;}}});
  if(!changed)return;
  if(st.quest.every((q,i)=>c.p[i]>=(q.n||1))){FS.done.includes(st.id)||FS.done.push(st.id);FS.cur={id:st.id,p:c.p,fin:true};saveFS();applyFeats();renderCoach(true);return;}
  saveFS();renderCoach();
}

/* ---------- Lernpfad-Menü ---------- */
function renderLearnMenu(){
  const m=$('#learnMenu');let h='<h2>Lernpfad</h2><p class="sub">Zehn Stufen. Jede hat ein kurzes Tutorial und eine Aufgabe. Danach kannst du das Neue im Film benutzen.</p>';
  STAGES.forEach((s,i)=>{const done=FS.free||FS.done.includes(s.id),open=stageOpen(i),cur=FS.cur&&FS.cur.id===s.id&&!FS.cur.fin;
    h+=`<div class="stg${done?' done':''}${open?'':' locked'}"><div class="num">${done?icon('check',22):i+1}</div><div><b>${esc(s.name)}</b><p>${esc(s.short)}</p></div>
      <div>${done?`<button class="learn" data-tut="${i}" style="background:#fff;border:1px solid var(--line2)">Nochmals</button>`:open?`<button class="learn" data-tut="${i}">${cur?'Weiter':'Lernen'}</button>`:`<span class="ok" style="color:var(--soft)">${icon('lock',16)}gesperrt</span>`}</div></div>`;});
  h+=`<div class="lm-foot"><button id="lmTeach" data-h="Lehrperson|Für Lehrpersonen (mit PIN): alle Stufen freischalten oder den Lernpfad zurücksetzen.">${icon('user',16)} Lehrperson</button></div>`;
  m.innerHTML=h;
}
function toggleLearn(on){const m=$('#learnMenu');on=on===undefined?m.classList.contains('hidden'):on;if(on)renderLearnMenu();m.classList.toggle('hidden',!on);$('#learnBtn').setAttribute('aria-expanded',on);}
$('#learnBtn').addEventListener('click',e=>{e.stopPropagation();toggleLearn();});
document.addEventListener('pointerdown',e=>{const m=$('#learnMenu');if(!m.classList.contains('hidden')&&!e.target.closest('#learnMenu,#learnBtn,#modal'))toggleLearn(false);});
$('#learnMenu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tut!==undefined){toggleLearn(false);startTutorial(+b.dataset.tut);}
  if(b.id==='lmTeach'){toggleLearn(false);openTeacher();}});

function startTutorial(i){
  const s=STAGES[i];let k=0;
  const show=()=>{showModal(`<div class="tutstep"><div class="k">Stufe ${i+1} von ${STAGES.length}</div><h2>${esc(s.name)}</h2><p>${s.tut[k]}</p></div>
    <div class="dots">${s.tut.map((_,j)=>`<i class="${j===k?'on':''}"></i>`).join('')}</div>
    <div class="btnrow">${k?'<button class="btn" id="tBack">Zurück</button>':'<button class="btn" id="tClose">Später</button>'}<button class="btn pri" id="tNext">${k<s.tut.length-1?'Weiter':'Los geht\'s!'}</button></div>`);
    const c=$('#tClose');if(c)c.onclick=hideModal;const b=$('#tBack');if(b)b.onclick=()=>{k--;show();};
    $('#tNext').onclick=()=>{if(k<s.tut.length-1){k++;show();return;}hideModal();
      if(!(FS.cur&&FS.cur.id===s.id&&!FS.cur.fin))FS.cur={id:s.id,p:s.quest.map(()=>0)};saveFS();applyFeats();refreshProps();renderCoach();pulseFeats(s);};};
  show();
}
function pulseFeats(s){s.feats.forEach(f=>$$(`[data-feat="${f}"]`).forEach(el=>{if(el.offsetParent){el.classList.remove('pulse');void el.offsetWidth;el.classList.add('pulse');}}));
  if(s.id==='baukasten'){S.tab='mine';renderLib();}}
let coachMin=false;
function renderCoach(justDone){
  const c=$('#coach'),cur=FS.cur;if(!cur){c.classList.add('hidden');return;}
  const s=STAGES.find(x=>x.id===cur.id);if(!s){c.classList.add('hidden');return;}c.classList.remove('hidden');
  if(cur.fin){const i=STAGES.indexOf(s),nx=STAGES[i+1];coachMin=false;c.className='done';
    c.innerHTML=`<span class="k">Geschafft!</span><span class="qt">Stufe ${i+1}: ${esc(s.name)}</span><p style="margin:6px 0 10px">Super! Das kannst du jetzt in jedem Film benutzen.</p>
      <div class="cbtn">${nx?`<button class="btn pri" id="cNext">Weiter: ${esc(nx.name)}</button>`:''}<button class="btn" id="cOk">Schliessen</button></div>`;
    const n=$('#cNext');if(n)n.onclick=()=>{FS.cur=null;saveFS();renderCoach();startTutorial(i+1);};$('#cOk').onclick=()=>{FS.cur=null;saveFS();renderCoach();};
    if(justDone)toast('Stufe «'+s.name+'» gelernt!');return;}
  if(coachMin){c.className='min';c.innerHTML=`<button class="cpill" id="cMax">${icon('path',18)} Aufgabe: ${cur.p.filter((v,i)=>v>=(s.quest[i].n||1)).length}/${s.quest.length}</button>`;$('#cMax').onclick=()=>{coachMin=false;renderCoach();};return;}
  c.className='';
  c.innerHTML=`<span class="k">Aufgabe · Stufe ${STAGES.indexOf(s)+1}</span><span class="qt">${esc(s.name)}</span><ul class="qs">${s.quest.map((q,i)=>{const n=q.n||1,ok=cur.p[i]>=n;return`<li class="${ok?'ok':''}"><span class="qb">${ok?icon('check',14):''}</span><span>${esc(q.t)}${n>1&&!ok?` (${cur.p[i]}/${n})`:''}</span></li>`;}).join('')}</ul>
    <div class="cbtn"><button class="btn" id="cMin">Kleiner</button><button class="btn" id="cTut">Tutorial nochmals</button></div>`;
  $('#cMin').onclick=()=>{coachMin=true;renderCoach();};$('#cTut').onclick=()=>startTutorial(STAGES.indexOf(s));
}

/* ---------- Lehrperson ---------- */
function openTeacher(){
  showModal(`<h2>Lehrperson</h2><p>Bitte PIN eingeben.</p><div class="row"><input class="pin" id="pinIn" type="password" inputmode="numeric" maxlength="8" autocomplete="off"><button class="btn blue" id="pinGo">OK</button></div><p id="pinMsg" style="color:var(--red)"></p><div class="btnrow"><button class="btn" id="pinX">Schliessen</button></div>`);
  $('#pinX').onclick=hideModal;const go=()=>{if($('#pinIn').value!==String(7342)){$('#pinMsg').textContent='Falscher PIN.';return;}teacherPanel();};
  $('#pinGo').onclick=go;$('#pinIn').onkeydown=e=>{if(e.key==='Enter')go();};setTimeout(()=>$('#pinIn').focus(),50);
}
function teacherPanel(){
  showModal(`<h2>Lehrperson</h2>
    <label class="chk"><input type="checkbox" id="tFree"${FS.free?' checked':''}> Freier Modus: alle Werkzeuge sofort, ohne Lernpfad</label>
    <div class="lbl">Einzelne Stufen als gelernt markieren</div>
    ${STAGES.map((s,i)=>`<label class="chk"><input type="checkbox" data-st="${s.id}"${FS.done.includes(s.id)?' checked':''}> ${i+1}. ${esc(s.name)}</label>`).join('')}
    <div class="btnrow"><button class="btn" id="tReset">Lernpfad zurücksetzen</button><button class="btn pri" id="tDone">Fertig</button></div>`);
  $('#tFree').onchange=e=>{FS.free=e.target.checked;saveFS();applyFeats();refreshProps();};
  $$('#dlg [data-st]').forEach(cb=>cb.onchange=()=>{const id=cb.dataset.st;FS.done=FS.done.filter(x=>x!==id);if(cb.checked)FS.done.push(id);saveFS();applyFeats();refreshProps();});
  $('#tReset').onclick=()=>{FS={done:[],cur:null,free:false,ver:FS.ver+1};saveFS();applyFeats();renderCoach();refreshProps();teacherPanel();};
  $('#tDone').onclick=()=>{hideModal();refreshAll();};
}

/* ---------- Dialog-Fenster ---------- */
function showModal(html,side){const m=$('#modal');$('#dlg').innerHTML=html;m.classList.remove('hidden');m.classList.toggle('side',!!side);}
function hideModal(){$('#modal').classList.add('hidden');$('#dlg').innerHTML='';}

/* ---------- Hilfe-Modus (wie in den anderen AL-Apps) ---------- */
const HP={on:false,last:null,raf:0};
function stageHelp(){
  const a=S.sel&&actorById(S.sel);
  if(S.cam)return'Kamera: Der gelbe Rahmen zeigt, was im Film zu sehen ist. Rahmen ziehen bewegt die Kamera, an einer Ecke ziehen oder das Mausrad zoomt.';
  if(S.rec)return'Aufnahme-Modus ist an: Ziehe eine Figur oder einen Körperteil. Solange du ziehst, läuft die Zeit, und AnimAL speichert die Bewegung.';
  if(a&&featOn('joints')&&a.kind!=='prop')return'Ausgewählt: '+a.name+'. Blauer Punkt: ganze Figur verschieben. Gelbe Punkte: Gelenke. Ziehe an einem Körperteil, um ihn zu drehen.';
  if(a)return'Ausgewählt: '+a.name+'. Ziehe die Figur, um sie zu verschieben.';
  return'Die Bühne zeigt deinen Film an der aktuellen Stelle. Tippe eine Figur an, um sie auszuwählen.';
}
function helpFind(el){for(let n=el;n&&n!==document.body;n=n.parentElement){if(n.closest('#helpTip,#helpBox'))return null;
    if(n.id==='view'||n.id==='stage')return{n:view,t:'Bühne',d:stageHelp()};
    if(n.dataset&&n.dataset.h){const[t,...d]=n.dataset.h.split('|');return{n,t,d:d.join('|')};}
    if(n.id==='helpBtn')return{n,t:'Hilfe',d:'Schaltet den Hilfe-Modus ein und aus. Die Taste Esc beendet ihn.'};}
  return null;}
function helpShow(f,x,y){const tip=$('#helpTip'),box=$('#helpBox');if(!f){tip.classList.add('hidden');box.classList.add('hidden');HP.last=null;return;}
  const nav=f.n.id==='helpBtn'||f.n.id==='learnBtn';
  if(HP.last!==f.n){tip.innerHTML=`<b>${esc(f.t)}</b><span>${esc(f.d)}</span>${nav&&f.n.id!=='helpBtn'?'<em>Funktioniert auch im Hilfe-Modus</em>':''}`;HP.last=f.n;}
  tip.classList.remove('hidden');const r=f.n.getBoundingClientRect();box.classList.remove('hidden');box.classList.toggle('nav',nav);
  box.style.left=(r.left-4)+'px';box.style.top=(r.top-4)+'px';box.style.width=(r.width+8)+'px';box.style.height=(r.height+8)+'px';
  const tw=tip.offsetWidth,th=tip.offsetHeight;let tx=x+18,ty=y+18;if(tx+tw>innerWidth-8)tx=x-tw-14;if(ty+th>innerHeight-8)ty=y-th-14;tip.style.left=Math.max(8,tx)+'px';tip.style.top=Math.max(8,ty)+'px';}
function setHelp(on){HP.on=on;document.body.classList.toggle('helpmode',on);const b=$('#helpBtn');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);
  b.querySelector('.hl').textContent=on?'Hilfe aus':'Hilfe';$('#helpBar').classList.toggle('hidden',!on);if(on){if(S.playing)stop();if(document.activeElement&&document.activeElement.matches('input,select'))document.activeElement.blur();}else helpShow(null);}
$('#helpBtn').addEventListener('click',e=>{e.stopPropagation();setHelp(!HP.on);});
document.addEventListener('pointermove',e=>{if(!HP.on)return;cancelAnimationFrame(HP.raf);HP.raf=requestAnimationFrame(()=>{const el=document.elementFromPoint(e.clientX,e.clientY);helpShow(el?helpFind(el):null,e.clientX,e.clientY);});},{passive:true});
const helpBlock=e=>{if(!HP.on||!e.isTrusted)return;const t=e.target.nodeType===1?e.target:e.target.parentElement;if(t&&(t.closest('#helpBtn')||t.closest('#learnBtn')))return;
  e.preventDefault();e.stopImmediatePropagation();if((e.type==='click'||e.type==='pointerdown')&&t){const f=helpFind(t);const r=(f?f.n:t).getBoundingClientRect();helpShow(f,e.clientX||r.left+20,e.clientY||r.top+r.height/2);}};
['click','dblclick','mousedown','pointerdown','dragstart','contextmenu','input','change','submit','drop','paste'].forEach(ev=>document.addEventListener(ev,helpBlock,true));
document.addEventListener('keydown',e=>{if(!HP.on)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();setHelp(false);}},true);
