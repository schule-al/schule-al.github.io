/* =====================================================================
   Bühne: Ansicht, Antippen, Ziehen, Aufnehmen, Abspielen
   ===================================================================== */
const view=$('#view'),vctx=view.getContext('2d'),stageEl=$('#stage');
const V={k:1,cssW:W,cssH:H,dpr:1};
function fitView(){
  const r=stageEl.getBoundingClientRect(),pad=12;
  let w=r.width-pad*2,h=w*9/16;if(h>r.height-pad*2){h=r.height-pad*2;w=h*16/9;}
  w=Math.max(160,Math.floor(w));h=Math.floor(w*9/16);
  V.dpr=Math.min(2,window.devicePixelRatio||1);V.cssW=w;V.cssH=h;
  view.style.width=w+'px';view.style.height=h+'px';view.style.left=Math.round((r.width-w)/2)+'px';view.style.top=Math.round((r.height-h)/2)+'px';
  view.width=Math.round(w*V.dpr);view.height=Math.round(h*V.dpr);V.k=view.width/W;
  fitTimeline();
}
function toWorld(p,t){const q=M.ap(M.inv(camMat(t)),p.x,p.y);return{x:q[0],y:q[1]};}
function toStage(e){const r=view.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};}
function draw(){renderScene(vctx,S.t,V.k,!S.playing||S.REC);drawTimeline();updTime();}

/* ---------- Abspielen ---------- */
const PB={t0:0,c0:0,ac:false};
function clock(){return PB.ac&&AC?AC.currentTime:performance.now()/1000;}
function play(fromRec,silent){
  if(S.playing)return;
  if(!fromRec&&S.t>=P.dur-0.02)S.t=0;
  ensureAC();PB.ac=!!(AC&&AC.state==='running');S.playing=true;PB.t0=S.t;PB.c0=clock();if(!silent)startSounds(S.t);
  setPlayBtn();emit('play');
}
function stop(){if(!S.playing)return;S.playing=false;stopSounds();setPlayBtn();if(S.REC)finishRec();draw();}
function setPlayBtn(){const b=$('#bPlay');b.innerHTML=icon(S.playing?'pause':'play',20)+`<span>${S.playing?'Anhalten':'Abspielen'}</span>`;}
function seek(t){S.t=clamp(t,0,P.dur);if(S.playing){stopSounds();PB.t0=S.t;PB.c0=clock();startSounds(S.t);}refreshProps(true);}
function loop(){
  if(S.playing){
    S.t=PB.t0+(clock()-PB.c0);
    if(S.REC){recSample();if(S.t>P.dur-0.05&&P.dur<120){P.dur=Math.min(120,Math.ceil(S.t)+1);$('#durIn').value=P.dur;}}
    if(S.t>=P.dur){S.t=P.dur;stop();}
  }
  draw();requestAnimationFrame(loop);
}
function updTime(){$('#timeLbl').textContent=fmtT(S.t)+' / '+fmtT(P.dur)+' s';}

/* ---------- Ziehen und Aufnehmen ---------- */
let DRG=null;
function partWorldJoint(a,part,t){const st=actorState(a,t),mats=actorMats(a,st);return{j:M.ap(mats[part],0,0),st};}
function hitJoint(p){
  if(!S.sel)return null;const a=actorById(S.sel);if(!a)return null;
  const st=actorState(a,S.t),mats=actorMats(a,st),showJ=featOn('joints')&&a.kind!=='prop';
  let best=null,bd=22/camState(S.t).z;
  for(const j of jointList(a,mats)){if(!j.root&&!showJ)continue;const d=Math.hypot(j.x-p.x,j.y-p.y);if(d<bd){bd=d;best={a,part:j.id};}}
  return best;
}
view.addEventListener('pointerdown',e=>{
  if(HP.on||e.button>0)return;
  const ps=toStage(e);
  if(S.playing&&!S.REC)stop();
  if(S.cam){camDown(e,ps);return;}
  const p=toWorld(ps,S.t);
  let hit=hitJoint(p)||pickAt(ps.x,ps.y,S.t);
  if(!hit){S.sel=null;S.part=null;S.clip=null;refreshProps();return;}
  const a=hit.a,rig=rigOf(a);
  if(S.sel!==a.id){S.sel=a.id;S.clip=null;emit('select');}
  const root=rig.root,canRot=featOn('joints')&&a.kind!=='prop'&&hit.part!==root;
  S.part=canRot?hit.part:null;
  view.setPointerCapture(e.pointerId);
  if(canRot){const{j,st}=partWorldJoint(a,hit.part,S.t);const ch='r:'+hit.part;
    DRG={a,mode:'rot',ch,part:hit.part,v0:val(a,ch,S.t),last:Math.atan2(p.y-j[1],p.x-j[0]),acc:0,f:st.fl?-1:1};
    emit('selPart');}
  else DRG={a,mode:'move',x0:val(a,'x',S.t),y0:val(a,'y',S.t),px:p.x,py:p.y};
  if(S.rec){const chans=DRG.mode==='move'?['x','y']:[DRG.ch];S.REC={a,cur:{},data:{},t0:S.t,chans,mode:DRG.mode};
    chans.forEach(c=>{S.REC.cur[c]=val(a,c,S.t);S.REC.data[c]=[[S.t,S.REC.cur[c]]];});play(true);$('#recTxt').textContent='Aufnahme läuft – ziehen!';}
  refreshProps();
});
view.addEventListener('pointermove',e=>{
  if(!DRG)return;if(DRG.mode==='cam'){camMove(toStage(e));if(!S.playing)draw();return;}const p=toWorld(toStage(e),S.t),a=DRG.a;
  if(DRG.mode==='move'){const x=clamp(DRG.x0+p.x-DRG.px,-200,W+200),y=clamp(DRG.y0+p.y-DRG.py,-200,H+300);
    if(S.REC){S.REC.cur.x=x;S.REC.cur.y=y;}else{setVal(a,'x',S.t,x);setVal(a,'y',S.t,y);}}
  else{const{j}=partWorldJoint(a,DRG.part,S.t);const an=Math.atan2(p.y-j[1],p.x-j[0]);let d=an-DRG.last;
    if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;DRG.acc+=d;DRG.last=an;const v=DRG.v0+DRG.acc*DRG.f;
    if(S.REC)S.REC.cur[DRG.ch]=v;else setVal(a,DRG.ch,S.t,v);}
  if(!S.playing)draw();
});
function endDrag(){
  if(!DRG)return;const d=DRG;DRG=null;
  if(S.REC){stop();return;}
  commit();
  if(d.mode==='cam'){emit('camKey');refreshProps();return;}
  if(d.mode==='move')emit('moved');else emit('rotPart',{part:d.part});
}
view.addEventListener('pointerup',endDrag);view.addEventListener('pointercancel',endDrag);

/* ---------- Kamera ---------- */
function setCam(on){S.cam=on;if(on){S.sel=null;S.part=null;S.clip=null;emit('camOn');}$('#bCam').classList.toggle('on',on);
  showHint(on?'Kamera: Rahmen verschieben, an den Ecken ziehen zum Zoomen. Was im gelben Rahmen ist, sieht man im Film.':(S.rec?'Ziehe jetzt eine Figur oder einen Körperteil. Solange du ziehst, läuft die Zeit.':''));refreshProps();draw();}
function camClampSet(ch,v,t){const c=P.cam,z=ch==='z'?v:clamp(val(c,'z',t),1,4);
  if(ch==='z')v=clamp(v,1,4);if(ch==='x')v=clamp(v,W/2/z,W-W/2/z);if(ch==='y')v=clamp(v,H/2/z,H-H/2/z);return v;}
function camSet(ch,v){v=camClampSet(ch,v,S.t);if(S.REC&&S.REC.chans.includes(ch))S.REC.cur[ch]=v;else setVal(P.cam,ch,S.t,v);}
function camDown(e,p){
  const r=camRect(S.t),c=r.c;let mode='pan';
  for(const[x,y]of[[r.x,r.y],[r.x+r.w,r.y],[r.x,r.y+r.h],[r.x+r.w,r.y+r.h]])if(Math.hypot(p.x-x,p.y-y)<40)mode='zoom';
  view.setPointerCapture(e.pointerId);
  DRG={mode:'cam',cm:mode,px:p.x,py:p.y,x0:c.x,y0:c.y,z0:c.z,d0:Math.max(30,Math.hypot(p.x-c.x,p.y-c.y))};
  if(S.rec){const chans=mode==='zoom'?['z']:['x','y'];S.REC={a:P.cam,cur:{},data:{},t0:S.t,chans,mode:'cam'};
    chans.forEach(ch=>{S.REC.cur[ch]=val(P.cam,ch,S.t);S.REC.data[ch]=[[S.t,S.REC.cur[ch]]];});play(true);$('#recTxt').textContent='Kamera-Aufnahme läuft – ziehen!';}
}
function camMove(p){const d=DRG;
  if(d.cm==='pan'){camSet('x',d.x0+p.x-d.px);camSet('y',d.y0+p.y-d.py);}
  else{const dd=Math.max(20,Math.hypot(p.x-d.x0,p.y-d.y0));camSet('z',d.z0*d.d0/dd);if(!S.REC){camSet('x',d.x0);camSet('y',d.y0);}}
  refreshProps(true);}
view.addEventListener('wheel',e=>{if(!S.cam||HP.on)return;e.preventDefault();const z=val(P.cam,'z',S.t);camSet('z',z*Math.exp(-e.deltaY*0.0015));
  const c=camState(S.t);camSet('x',c.x);camSet('y',c.y);clearTimeout(camWheelT);camWheelT=setTimeout(()=>{commit();emit('camKey');refreshProps();},400);if(!S.playing)draw();},{passive:false});
let camWheelT=0;
function camTarget(id,t){const a=actorById(id);if(!a)return{x:W/2,y:H/2};const st=actorState(a,t),m=actorMats(a,st),rig=rigOf(a);
  const pt=rig.byId.kopf?M.ap(m.kopf,0,-40):M.ap(m[rig.root],0,-40);return{x:pt[0],y:pt[1]+30};}
const CAMMOVES=[['ran','Ranzoomen','Fährt in 2 Sekunden weich nah an die Figur heran.'],['raus','Rauszoomen','Fährt in 2 Sekunden zurück auf die ganze Bühne.'],
  ['schwenk','Schwenken','Die Kamera gleitet in 2 Sekunden zur Figur, ohne den Zoom stark zu ändern.'],['schnitt','Schnitt','Springt sofort nah auf die Figur, wie ein Schnitt im Film.'],
  ['folgen','Folgen','Die Kamera bleibt 3 Sekunden lang nah bei der Figur und geht mit, wenn sie sich bewegt.'],
  ['wackeln','Wackeln','Die Kamera wackelt 1 Sekunde, zum Beispiel bei einem Knall oder Erdbeben.'],['ganz','Ganze Bühne','Springt sofort zurück auf die ganze Bühne.']];
function camPreset(kind,target){
  const c=P.cam,t0=snapT(S.t),cur=camState(t0),tg=camTarget(target,t0),len={ran:2,raus:2,schwenk:2,schnitt:0,wackeln:1,ganz:0,folgen:3}[kind];
  if(t0+len>P.dur){P.dur=Math.min(120,Math.ceil(t0+len+0.5));$('#durIn').value=P.dur;}
  const keysOf=ch=>{const k=(c.k[ch]||[]).filter(q=>q[0]<t0-0.5/FPS||q[0]>t0+Math.max(len,1/FPS)+0.5/FPS);c.k[ch]=k;return k;};
  const end={ran:{x:tg.x,y:tg.y,z:2.2},raus:{x:W/2,y:H/2,z:1},schwenk:{x:tg.x,y:tg.y,z:Math.max(cur.z,1.6)},schnitt:{x:tg.x,y:tg.y,z:2.2},ganz:{x:W/2,y:H/2,z:1}}[kind];
  for(const ch of['x','y','z']){const k=keysOf(ch);
    if(kind==='folgen'){const z=Math.max(cur.z,1.8);upsertKey(k,t0,cur[ch]);
      for(let i=6;i<=len*12;i++){const tt=t0+i/12,p=camTarget(target,tt);upsertKey(k,tt,ch==='z'?z:p[ch]);}}
    else if(kind==='wackeln'){const z=Math.max(cur.z,1.12),r=rng(hashStr(String(t0)+ch));upsertKey(k,t0,ch==='z'?cur.z:cur[ch]);
      for(let i=1;i<=24;i++){const tt=t0+i/24,amp=(1-i/24)*14/z;upsertKey(k,tt,ch==='z'?(i<24?z:cur.z):cur[ch]+(i<24?(r()*2-1)*amp:0));}}
    else if(len===0){if(t0>=1/FPS)upsertKey(k,t0-1/FPS,cur[ch]);upsertKey(k,t0,end[ch]);}
    else{upsertKey(k,t0,cur[ch]);upsertKey(k,t0+len,end[ch]);}
    k.sort((a,b)=>a[0]-b[0]);}
}
function recSample(){const R=S.REC;for(const c of R.chans){const arr=R.data[c],last=arr[arr.length-1];if(S.t-last[0]>=1/60)arr.push([S.t,R.cur[c]]);}}
function finishRec(){
  const R=S.REC;if(!R)return;S.REC=null;DRG=null;
  const tEnd=S.t;let any=false;
  for(const c of R.chans){
    const s=R.data[c];s.push([tEnd,R.cur[c]]);
    if(tEnd-R.t0<1/FPS){setVal(R.a,c,R.t0,R.cur[c]);continue;}
    /* glätten */
    const sm=s.map((q,i)=>{let n=0,v=0;for(let j=Math.max(0,i-2);j<=Math.min(s.length-1,i+2);j++){v+=s[j][1];n++;}return[q[0],v/n];});
    sm[0][1]=s[0][1];sm[sm.length-1][1]=s[s.length-1][1];
    const f0=Math.ceil(R.t0*FPS),f1=Math.floor(tEnd*FPS),keys=(R.a.k[c]||[]).filter(k=>k[0]<f0/FPS-0.5/FPS||k[0]>f1/FPS+0.5/FPS);
    for(let f=f0;f<=f1;f++){const t=f/FPS;keys.push([t,sampleKeys(sm,t,false)]);}
    keys.sort((x,y)=>x[0]-y[0]);R.a.k[c]=keys;any=true;
  }
  $('#recTxt').textContent='Aufnahme';
  commit();
  if(any){toast(R.mode==='cam'?'Kamerafahrt aufgenommen. Drücke «Abspielen».':'Bewegung aufgenommen. Drücke «Abspielen».');emit(R.mode==='cam'?'camRec':'rec',{mode:R.mode,a:R.a.id,ch:R.chans[0]});}
  refreshProps();
}
function setRec(on){S.rec=on;$('#bRec').classList.toggle('on',on);$('#recBadge').classList.toggle('hidden',!on);
  showHint(on?'Ziehe jetzt eine Figur oder einen Körperteil. Solange du ziehst, läuft die Zeit.':'');if(on)emit('recOn');}
function showHint(t){const h=$('#stageHint');h.textContent=t;h.classList.toggle('hidden',!t);}

/* ---------- Figuren hinzufügen ---------- */
function groundY(look){if(look.rig==='voll')return 642-150*(look.size||1);return 640-18*(look.size||1);}
function addActor(kind,look,name){
  if(S.playing)stop();if(S.cam)setCam(false);
  const n=P.actors.length,slot=[0,-1,1,-2,2][n%5];
  const a={id:uid(),kind,name,look,b:{x:640+slot*190,y:0,s:1,fl:0,ex:'neutral',r:{}},k:{}};
  if(kind==='prop'){a.b.y=['sonne','wolke','stern'].includes(look.prop)?150:640;if(look.prop==='herz')a.b.y=420;}
  else a.b.y=groundY(look);
  P.actors.push(a);S.sel=a.id;S.part=null;S.clip=null;commit();refreshAll();emit('add',{kind});
  return a;
}

/* ---------- Bibliothek ---------- */
const THUMB={};
function thumb(key,kind,look){
  if(THUMB[key])return THUMB[key];
  const c=document.createElement('canvas');c.width=180;c.height=180;const x=c.getContext('2d');
  const a={id:'th'+key,kind,look,b:{x:0,y:0,s:1,fl:0,ex:'froh',r:{}},k:{}};
  const h=kind==='prop'?260:(rigOf(a).h*(look.size||1));const k=Math.min(1.25,150/h);
  const oy=kind==='prop'?(['sonne','wolke','stern','herz'].includes(look.prop)?90:160):(look.rig==='voll'?160-150*(look.size||1)*k*0.99+10:150);
  const s0=S.tNow;const save=P;P=P||newProject();const sounds=P.sounds;P.sounds=[];
  RS=k;drawActor(x,a,0.5,[k,0,0,k,90,oy]);P.sounds=sounds;P=save;S.tNow=s0;
  return THUMB[key]=c.toDataURL();
}
function bgThumb(id){const k='bg'+id+(id==='einfarbig'?P.bg.color:'');if(THUMB[k])return THUMB[k];const c=document.createElement('canvas');c.width=192;c.height=108;const x=c.getContext('2d');x.scale(192/W,108/H);RS=0.15;BGS[id].draw(x,{color:P.bg.color});return THUMB[k]=c.toDataURL();}
function renderLib(){
  $$('#libTabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===S.tab));
  const box=$('#libBody');let h='';
  if(S.tab==='fig'){h='<div class="libgrid">'+PRESETS.map((p,i)=>`<button class="libitem" data-fig="${i}" data-h="${esc(p.name)}|Tippe, dann kommt ${esc(p.name)} auf die Bühne.${p.l.rig==='voll'?' Diese Figur hat viele Gelenke (Ellbogen, Knie).':''}"><img src="${thumb('f'+i,'fig',makeLook(p.l))}" alt="" width="90" height="90"><span>${esc(p.name)}</span></button>`).join('')+'</div>';}
  else if(S.tab==='prop'){h='<div class="libgrid">'+Object.entries(PROPS).map(([id,p])=>`<button class="libitem" data-prop="${id}" data-h="${esc(p.name)}|Tippe, dann kommt es auf die Bühne. Dinge kannst du verschieben, drehen und aufnehmen wie Figuren."><img src="${thumb('p'+id,'prop',{prop:id})}" alt="" width="90" height="90"><span>${esc(p.name)}</span></button>`).join('')+'</div>';}
  else if(S.tab==='bg'){h='<div class="libgrid">'+Object.entries(BGS).map(([id,b])=>`<button class="libitem${P.bg.id===id?' on':''}" data-bg="${id}" data-h="${esc(b.name)}|Tippe, um diesen Ort als Hintergrund zu wählen."><img src="${bgThumb(id)}" alt="" width="96" height="54"><span>${esc(b.name)}</span></button>`).join('')+'</div>';
    if(P.bg.id==='einfarbig')h+='<div class="lbl">Farbe</div><div class="sws">'+['#cfe6ff','#fff6d6','#dcf5ea','#ffe3e3','#efe7ff','#2b2335','#ffffff','#7cc36a'].map(c=>`<button data-bgc="${c}" class="${P.bg.color===c?'on':''}" style="background:${c}" data-h="Farbe|Hintergrundfarbe wählen."></button>`).join('')+'</div>';}
  else if(S.tab==='mine'){const mine=myFigs();h='<button class="addbtn" id="bBuild" data-h="Figur bauen|Öffnet den Baukasten. Dort setzt du eine eigene Figur zusammen.">'+icon('wand',20)+'Figur bauen</button>';
    h+=mine.length?'<div class="libgrid">'+mine.map((m,i)=>`<button class="libitem" data-mine="${i}" data-h="${esc(m.name)}|Deine eigene Figur. Tippe, dann kommt sie auf die Bühne."><img src="${thumb('m'+i+JSON.stringify(m.l).length+m.name,'fig',makeLook(m.l))}" alt="" width="90" height="90"><span>${esc(m.name)}</span></button>`).join('')+'</div>':'<p class="libnote">Noch keine eigenen Figuren. Baue im Baukasten deine erste!</p>';}
  box.innerHTML=h;
}
$('#libTabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.tab=b.dataset.tab;renderLib();});
$('#libBody').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.fig){const p=PRESETS[+b.dataset.fig];addActor('fig',makeLook(p.l),p.name);}
  else if(b.dataset.prop){addActor('prop',{prop:b.dataset.prop},PROPS[b.dataset.prop].name);}
  else if(b.dataset.bg){P.bg.id=b.dataset.bg;commit();renderLib();emit('bg',{id:b.dataset.bg});}
  else if(b.dataset.bgc){P.bg.color=b.dataset.bgc;commit();renderLib();}
  else if(b.dataset.mine){const m=myFigs()[+b.dataset.mine];addActor('fig',makeLook(m.l),m.name);emit('addMine');}
  else if(b.id==='bBuild')openBuilder();
});

/* ---------- Eigenschaften ---------- */
const EXPRS=[['neutral','Normal'],['froh','Fröhlich'],['traurig','Traurig'],['wuetend','Wütend'],['erstaunt','Erstaunt']];
const MOVES=[['gehen','Gehen'],['winken','Winken'],['springen','Springen'],['nicken','Nicken'],['jubeln','Jubeln'],['umdrehen','Umdrehen']];
let propsKey='';
function refreshProps(soft){
  const a=S.sel&&actorById(S.sel),c=S.clip&&P.sounds.find(x=>x.id===S.clip);
  const key=JSON.stringify([S.cam,S.cam&&camState(S.t),S.camTarget,S.sel,S.part,S.clip,a&&a.name,a&&a.b.s,a&&val(a,'ex',S.t),a&&val(a,'fl',S.t),c&&[c.a,c.t,c.len],P.actors.length,FS.ver]);
  if(soft&&key===propsKey)return;propsKey=key;
  const el=$('#propsBody');let h='';
  if(S.cam){const cs=camState(S.t),tg=P.actors.filter(x=>x.kind!=='prop');
    h+=`<div class="sec"><h3>Kamera</h3><p>Der gelbe Rahmen zeigt, was im Film zu sehen ist. Rahmen ziehen: Kamera bewegen. An einer Ecke ziehen oder Mausrad: Zoom.</p>
      <div class="lbl">Zoom <span>${Math.round(cs.z*100)} %</span></div><input type="range" class="rng" id="camZ" min="100" max="400" step="5" value="${Math.round(cs.z*100)}" data-h="Zoom|100 % zeigt die ganze Bühne. Je grösser die Zahl, desto näher ist die Kamera.">
      <div class="row"><button class="mb" id="camKeyBtn" data-h="Kamera merken|Merkt sich die Kamera an dieser Stelle im Film. Zwischen zwei gemerkten Stellen fährt die Kamera weich.">${icon('pin',18)}Kamera merken</button>
      <button class="mb" id="camDone" data-h="Fertig|Beendet die Kamera und zeigt wieder den Film, wie er aussieht.">${icon('check',18)}Fertig</button></div></div>
      <div class="sec"><h3>Fertige Kamerafahrten</h3><p>Beginnt bei ${fmtT(S.t)} s.</p>
      ${tg.length?`<div class="lbl">Auf wen?</div><select class="sel" id="camTg" data-h="Ziel|Auf diese Figur zoomt oder schwenkt die Kamera.">${tg.map(x=>`<option value="${x.id}"${x.id===S.camTarget?' selected':''}>${esc(x.name)}</option>`).join('')}</select>`:'<p>Stelle zuerst eine Figur auf die Bühne.</p>'}
      <div class="moves" style="margin-top:6px">${CAMMOVES.map(([id,n,d])=>`<button class="mb" data-cm="${id}" data-h="${n}|${d}">${n}</button>`).join('')}</div></div>
      <div class="sec"><h3>Kamerabewegung löschen</h3><div class="row"><button class="mb" id="camDelFrom" data-h="Ab hier löschen|Löscht alle Kamerabewegungen ab der aktuellen Zeit.">Ab hier</button><button class="mb danger" id="camDelAll" data-h="Alles löschen|Löscht alle Kamerabewegungen. Die Kamera zeigt dann die ganze Bühne.">Alles</button></div></div>`;
    el.innerHTML=h;return;}
  if(c){const who=c.a&&actorById(c.a);
    h+=`<div class="sec"><h3>Ton</h3><p>Start bei ${fmtT(c.t)} s, Länge ${fmtT(c.len)} s</p>
      <div class="lbl">Wer spricht?</div><select class="sel" id="clipWho" data-h="Wer spricht?|Wähle die Figur, deren Mund sich zu diesem Ton bewegt. «Erzähler» heisst: kein Mund bewegt sich.">
      <option value="">Erzähler (kein Mund)</option>${P.actors.filter(x=>x.kind!=='prop').map(x=>`<option value="${x.id}"${x.id===c.a?' selected':''}>${esc(x.name)}</option>`).join('')}</select>
      <div class="row"><button class="mb" id="clipPlay" data-h="Anhören|Spielt nur diesen Ton ab.">${icon('ear',18)}Anhören</button>
      <button class="mb danger" id="clipDel" data-h="Ton löschen|Löscht diesen Ton aus dem Film.">${icon('trash',18)}Löschen</button></div>
      ${featOn('tl')?'<p>In der Zeitleiste: Ton in der Mitte ziehen verschiebt ihn. Am linken oder rechten Rand ziehen kürzt ihn.</p>':''}</div>`;
  }else if(a){
    const prop=a.kind==='prop',part=S.part&&rigOf(a).byId[S.part];
    h+=`<div class="sec"><h3>${prop?'Ding':'Figur'}</h3><input class="nm" id="aName" value="${esc(a.name)}" maxlength="24" data-h="Name|So heisst die Figur. Der Name steht auch in der Zeitleiste.">
      <div class="lbl">Grösse <span>${Math.round((a.b.s||1)*100)} %</span></div><input type="range" class="rng" id="aSize" min="30" max="250" step="5" value="${Math.round((a.b.s||1)*100)}" data-h="Grösse|Macht die Figur grösser oder kleiner.">
      <div class="row"><button class="mb" id="aFlip" data-h="Spiegeln|Dreht die Figur um, damit sie in die andere Richtung schaut.">${icon('flip',18)}Spiegeln</button>
      <button class="mb" id="aUp" data-h="Nach vorne|Bringt die Figur vor die anderen.">${icon('up',18)}Vorne</button>
      <button class="mb" id="aDown" data-h="Nach hinten|Schiebt die Figur hinter die anderen.">${icon('down',18)}Hinten</button>
      <button class="mb" id="aCopy" data-h="Kopie|Macht eine Kopie dieser Figur mit allen Bewegungen.">${icon('copy',18)}Kopie</button>
      <button class="mb danger" id="aDel" data-h="Löschen|Entfernt die Figur aus dem Film. Taste: Entf">${icon('trash',18)}Löschen</button></div>
      ${!prop&&featOn('build')?`<button class="mb full" style="margin-top:6px" id="aLook" data-h="Aussehen ändern|Öffnet den Baukasten für diese Figur: Haare, Kleider, Farben und mehr. Die Bewegungen bleiben.">${icon('wand',18)}Aussehen ändern</button>`:''}</div>`;
    if(part)h+=`<div class="sec"><h3>Körperteil</h3><p><b style="color:var(--ink)">${esc(part.label)}</b> ist ausgewählt. Ziehe daran, um es am Gelenk zu drehen.</p>
      <button class="mb full" id="pReset" data-h="Gerade stellen|Stellt diesen Körperteil wieder gerade und löscht seine Bewegungen.">${icon('reset',18)}Gerade stellen</button></div>`;
    else if(!prop&&featOn('joints'))h+=`<div class="sec"><h3>Gelenke</h3><p>Ziehe am blauen Punkt, um die ganze Figur zu verschieben. Ziehe an einem Körperteil, um ihn zu drehen.</p></div>`;
    if(!prop&&featOn('face')){const ex=val(a,'ex',S.t);h+=`<div class="sec" data-feat="face"><h3>Gesicht</h3><div class="exprs">${EXPRS.map(([id,n])=>`<button class="mb${ex===id?' on':''}" data-ex="${id}" data-h="${n}|Ab hier schaut die Figur ${n.toLowerCase()}. Du kannst den Ausdruck im Film mehrmals wechseln.">${n}</button>`).join('')}</div></div>`;}
    if(featOn('moves'))h+=`<div class="sec"><h3>Fertige Bewegungen</h3><p>Beginnt bei ${fmtT(S.t)} s.</p><div class="moves">${MOVES.filter(m=>!prop||['gehen','springen','umdrehen'].includes(m[0])).map(([id,n])=>`<button class="mb" data-mv="${id}" data-h="${n}|Fügt die Bewegung «${n}» ab der aktuellen Zeit ein.">${n}</button>`).join('')}</div></div>`;
    if(!prop&&featOn('voice'))h+=`<div class="sec"><h3>Stimme</h3><button class="mb full" id="aMic" data-h="Stimme aufnehmen|Nimmt auf, was diese Figur sagt. Ihr Mund bewegt sich dann automatisch.">${icon('mic',18)}Für ${esc(a.name)} sprechen</button></div>`;
    if(featOn('tl'))h+=`<div class="sec"><h3>Bewegung löschen</h3><div class="row"><button class="mb" id="aDelFrom" data-h="Ab hier löschen|Löscht alle Bewegungen dieser Figur ab der aktuellen Zeit.">Ab hier</button><button class="mb danger" id="aDelAll" data-h="Alles löschen|Löscht alle Bewegungen dieser Figur. Sie bleibt stehen, wo sie jetzt ist.">Alles</button></div></div>`;
  }else{
    h+=`<div class="sec"><h3>Szene</h3><p>Ort: <b style="color:var(--ink)">${esc((BGS[P.bg.id]||BGS.einfarbig).name)}</b></p><p>${P.actors.length?P.actors.length+(P.actors.length===1?' Figur oder Ding':' Figuren und Dinge')+' auf der Bühne.':'Die Bühne ist noch leer.'}</p></div>
      <div class="sec"><h3>So geht's</h3><p>1. Links eine Figur antippen: Sie kommt auf die Bühne.</p><p>2. Figur auf der Bühne ziehen: Sie bewegt sich.</p><p>3. Im <b style="color:var(--ink)">Lernpfad</b> oben lernst du Aufnehmen, Gelenke, Stimme und mehr.</p></div>`;
  }
  el.innerHTML=h;
}
$('#props').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const a=S.sel&&actorById(S.sel);
  if(b.id==='clipDel'){P.sounds=P.sounds.filter(x=>x.id!==S.clip);S.clip=null;commit();refreshAll();return;}
  if(b.id==='clipPlay'){playClip(P.sounds.find(x=>x.id===S.clip));return;}
  if(b.id==='camDone'){setCam(false);return;}
  if(b.id==='camKeyBtn'){const cs=camState(S.t);for(const ch of['x','y','z']){const k=P.cam.k[ch]||(P.cam.k[ch]=[]);upsertKey(k,S.t,cs[ch]);}commit();emit('camKey');toast('Kamera bei '+fmtT(S.t)+' s gemerkt.');refreshProps();return;}
  if(b.dataset.cm){const tg=$('#camTg');camPreset(b.dataset.cm,tg?tg.value:null);commit();emit('camMove',{kind:b.dataset.cm});toast('Kamerafahrt eingefügt. Drücke «Abspielen».');refreshProps();return;}
  if(b.id==='camDelFrom'){for(const ch in P.cam.k){P.cam.k[ch]=P.cam.k[ch].filter(q=>q[0]<S.t-0.5/FPS);if(!P.cam.k[ch].length)delete P.cam.k[ch];}commit();refreshProps();return;}
  if(b.id==='camDelAll'){P.cam.k={};P.cam.b={x:W/2,y:H/2,z:1};commit();refreshProps();return;}
  if(!a)return;
  if(b.id==='aFlip'){setVal(a,'fl',S.t,val(a,'fl',S.t)?0:1);commit();emit('flip');}
  else if(b.id==='aUp'){const i=P.actors.indexOf(a);P.actors.splice(i,1);P.actors.push(a);commit();}
  else if(b.id==='aDown'){const i=P.actors.indexOf(a);P.actors.splice(i,1);P.actors.unshift(a);commit();}
  else if(b.id==='aCopy'){const c=JSON.parse(JSON.stringify(a));c.id=uid();c.name=a.name+' 2';c.b.x+=60;if(c.k.x)c.k.x.forEach(q=>q[1]+=60);P.actors.push(c);S.sel=c.id;commit();refreshAll();emit('add',{kind:a.kind});}
  else if(b.id==='aDel'){delActor(a);return;}
  else if(b.id==='pReset'){const ch='r:'+S.part;delete a.k[ch];setBase(a,ch,0);commit();}
  else if(b.dataset.ex){const ex=b.dataset.ex;
    if(!a.k.ex||!a.k.ex.length){if(S.t<0.05)a.b.ex=ex;else a.k.ex=[[0,a.b.ex||'neutral'],[snapT(S.t),ex]];}else upsertKey(a.k.ex,S.t,ex);
    commit();emit('expr',{ex,t:snapT(S.t),a:a.id});}
  else if(b.dataset.mv){applyMove(a,b.dataset.mv);commit();emit('move',{kind:b.dataset.mv});toast('Bewegung eingefügt. Drücke «Abspielen».');}
  else if(b.id==='aMic'){openMic(a.id);return;}
  else if(b.id==='aLook'){openBuilder(a);return;}
  else if(b.id==='aDelFrom'){for(const ch in a.k){a.k[ch]=a.k[ch].filter(q=>q[0]<S.t-0.5/FPS);if(!a.k[ch].length){delete a.k[ch];}}commit();emit('delMotion');}
  else if(b.id==='aDelAll'){const st=actorState(a,S.t);a.b.x=st.x;a.b.y=st.y;a.b.fl=st.fl;a.b.ex=st.ex;for(const p of rigOf(a).parts)a.b.r[p.id]=st.rot[p.id];a.k={};commit();emit('delMotion');}
  refreshProps();
});
$('#props').addEventListener('input',e=>{const a=S.sel&&actorById(S.sel);
  if(e.target.id==='camZ'){const c=camState(S.t);camSet('z',+e.target.value/100);camSet('x',c.x);camSet('y',c.y);e.target.previousElementSibling.querySelector('span').textContent=e.target.value+' %';draw();return;}
  if(e.target.id==='aSize'&&a){a.b.s=+e.target.value/100;e.target.previousElementSibling.querySelector('span').textContent=e.target.value+' %';}
  if(e.target.id==='aName'&&a){a.name=e.target.value;}});
$('#props').addEventListener('change',e=>{const a=S.sel&&actorById(S.sel);
  if(e.target.id==='camZ'){commit();emit('camKey');return;}
  if(e.target.id==='camTg'){S.camTarget=e.target.value;return;}
  if(e.target.id==='aSize'&&a){a.b.s=+e.target.value/100;commit();emit('scale');}
  if(e.target.id==='aName'&&a){commit();}
  if(e.target.id==='clipWho'){const c=P.sounds.find(x=>x.id===S.clip);if(c){c.a=e.target.value||null;commit();emit('voiceWho');}}});
function delActor(a){P.actors=P.actors.filter(x=>x!==a);P.sounds.forEach(c=>{if(c.a===a.id)c.a=null;});S.sel=null;S.part=null;commit();refreshAll();}

/* ---------- Fertige Bewegungen ---------- */
function applyMove(a,kind){
  const t0=snapT(S.t),rig=rigOf(a),has=id=>!!rig.byId[id],voll=a.look&&a.look.rig==='voll'&&a.kind!=='prop';
  const st=actorState(a,t0),dir=st.fl?-1:1;
  const len={gehen:2,winken:2,springen:1.2,nicken:1,jubeln:1.6,umdrehen:0}[kind];
  if(t0+len>P.dur){P.dur=Math.min(120,Math.ceil(t0+len+0.5));$('#durIn').value=P.dur;}
  const put=(ch,fn,step=1/12)=>{const keys=(a.k[ch]||(a.k[ch]=[])).filter(k=>k[0]<t0-0.5/FPS||k[0]>t0+len+0.5/FPS);
    const v0=val(a,ch,t0);if(!(a.k[ch]&&a.k[ch].length))keys.push([Math.max(0,t0-0.5/FPS-0.001),v0]);
    for(let u=0;u<=len+1e-6;u+=step){keys.push([snapT(t0+u),fn(u/len,v0,u)]);}keys.sort((x,y)=>x[0]-y[0]);
    const ded=[];for(const k of keys){if(ded.length&&Math.abs(ded[ded.length-1][0]-k[0])<0.5/FPS)ded[ded.length-1]=k;else ded.push(k);}a.k[ch]=ded;};
  const back=(u,v0,amp)=>u>0.85?lerp(amp,v0,(u-0.85)/0.15):amp; /* am Ende zurück */
  if(kind==='umdrehen'){const k=a.k.fl||(a.k.fl=[]);if(!k.length)k.push([0,a.b.fl||0]);upsertKey(k,t0,st.fl?0:1);return;}
  if(kind==='gehen'){const ph=u=>u*len*2*Math.PI*1.25;
    put('x',(u,v0)=>v0+dir*260*u);
    put('y',(u,v0)=>v0-Math.abs(Math.sin(ph(u)))*7*(u<1?1:0));
    if(a.kind==='prop')return;
    if(voll){put('r:oberschenkelL',(u)=>Math.sin(ph(u))*0.45*(1-u**8));put('r:oberschenkelR',(u)=>-Math.sin(ph(u))*0.45*(1-u**8));
      put('r:unterschenkelL',(u)=>Math.max(0,-Math.sin(ph(u)))*-0.6*(1-u**8)*-1);put('r:unterschenkelR',(u)=>Math.max(0,Math.sin(ph(u)))*0.6*(1-u**8));
      put('r:oberarmL',(u)=>-Math.sin(ph(u))*0.35*(1-u**8));put('r:oberarmR',(u)=>Math.sin(ph(u))*0.35*(1-u**8));}
    else{put('r:fussL',(u)=>Math.sin(ph(u))*0.35*(1-u**8));put('r:fussR',(u)=>-Math.sin(ph(u))*0.35*(1-u**8));
      put('r:armL',(u)=>-Math.sin(ph(u))*0.3*(1-u**8));put('r:armR',(u)=>Math.sin(ph(u))*0.3*(1-u**8));put('r:koerper',(u)=>Math.sin(ph(u)*2)*0.03*(1-u**8));}
    return;}
  if(kind==='springen'){
    const yy=u=>{if(u<0.2)return lerp(0,12,u/0.2);if(u<0.55){const q=(u-0.2)/0.35;return lerp(12,-130,1-(1-q)*(1-q));}if(u<0.85){const q=(u-0.55)/0.3;return lerp(-130,8,q*q);}return lerp(8,0,(u-0.85)/0.15);};
    put('y',(u,v0)=>v0+yy(u),1/24);
    if(a.kind==='prop')return;
    const up=u=>u<0.2?0:u<0.5?(u-0.2)/0.3:u<0.85?1:1-(u-0.85)/0.15;
    if(voll){put('r:oberarmL',u=>up(u)*2.6);put('r:oberarmR',u=>-up(u)*2.6);const kn=u=>(u<0.2?u/0.2:u<0.35?1-(u-0.2)/0.15:u>0.85?1-(u-0.85)/0.15:u>0.75?(u-0.75)/0.1:0);
      put('r:oberschenkelL',u=>kn(u)*0.5);put('r:unterschenkelL',u=>-kn(u)*0.9);put('r:oberschenkelR',u=>-kn(u)*0.5);put('r:unterschenkelR',u=>kn(u)*0.9);}
    else{put('r:armL',u=>up(u)*2.5);put('r:armR',u=>-up(u)*2.5);}
    return;}
  if(a.kind==='prop')return;
  if(kind==='winken'){const arm=voll?'oberarmR':'armR',up=voll?-2.5:-2.05;put('r:'+arm,(u,v0)=>u<0.15?lerp(v0,up,u/0.15):u>0.85?lerp(up,v0,(u-0.85)/0.15):up+Math.sin((u-0.15)*len*Math.PI*4)*0.28);
    if(voll)put('r:unterarmR',(u,v0)=>u<0.15||u>0.85?v0:Math.sin((u-0.15)*len*Math.PI*4)*0.4-0.2);
    put('r:kopf',(u,v0)=>u<0.15?lerp(v0,0.08,u/0.15):u>0.85?lerp(0.08,v0,(u-0.85)/0.15):0.08);return;}
  if(kind==='nicken'){put('r:kopf',(u,v0)=>v0+Math.sin(u*Math.PI*3)*0.2*(1-u));return;}
  if(kind==='jubeln'){const up=u=>u<0.15?u/0.15:u>0.85?1-(u-0.85)/0.15:1;
    if(voll){put('r:oberarmL',u=>up(u)*2.7+Math.sin(u*len*Math.PI*4)*0.15*up(u));put('r:oberarmR',u=>-up(u)*2.7-Math.sin(u*len*Math.PI*4)*0.15*up(u));}
    else{put('r:armL',u=>up(u)*2.7+Math.sin(u*len*Math.PI*4)*0.2*up(u));put('r:armR',u=>-up(u)*2.7-Math.sin(u*len*Math.PI*4)*0.2*up(u));}
    put('y',(u,v0)=>v0-Math.abs(Math.sin(u*len*Math.PI*2.5))*28*(u<0.95?1:0));
    if(!a.k.ex)a.k.ex=[[0,a.b.ex||'neutral']];upsertKey(a.k.ex,t0,'froh');return;}
}

/* ---------- Transport ---------- */
$('#bPlay').onclick=()=>S.playing?stop():play();
$('#bStart').onclick=()=>{if(S.playing)stop();seek(0);};
$('#bRec').onclick=()=>setRec(!S.rec);
$('#bCam').onclick=()=>setCam(!S.cam);
$('#bMic').onclick=()=>openMic(S.sel&&actorById(S.sel)&&actorById(S.sel).kind!=='prop'?S.sel:null);
$('#bPose').onclick=()=>{if(S.cam){$('#camKeyBtn')&&$('#camKeyBtn').click();return;}const a=S.sel&&actorById(S.sel);if(!a){toast('Wähle zuerst eine Figur aus.');return;}
  for(const ch of chansOf(a)){if(!a.k[ch]||!a.k[ch].length){const v=val(a,ch,S.t);a.k[ch]=[[snapT(S.t),v]];}else upsertKey(a.k[ch],S.t,val(a,ch,S.t));}
  commit();emit('pose',{t:snapT(S.t),a:a.id});toast('Pose bei '+fmtT(S.t)+' s gemerkt.');};
function jumpKey(d){const a=S.cam?P.cam:S.sel&&actorById(S.sel);if(!a)return;const ts=keyTimes(a);let t=null;
  if(d>0)t=ts.find(x=>x>S.t+0.5/FPS);else t=[...ts].reverse().find(x=>x<S.t-0.5/FPS);if(t!=null)seek(t);}
$('#bPrevKey').onclick=()=>jumpKey(-1);$('#bNextKey').onclick=()=>jumpKey(1);
$('#durIn').addEventListener('change',e=>{P.dur=clamp(Math.round(+e.target.value)||10,2,120);e.target.value=P.dur;S.t=Math.min(S.t,P.dur);commit();emit('dur');});

/* ---------- Zeitleiste ---------- */
const tlCv=$('#tlCv'),tctx=tlCv.getContext('2d'),TL={lw:150,rh:27,top:24,w:800,rows:[]};
function fitTimeline(){const w=$('#tlWrap').clientWidth;TL.w=w;}
function tlRows(){const r=P.actors.map(a=>({a}));if(featOn('cam')||Object.keys(P.cam.k).length)r.unshift({a:P.cam,cam:true});if(featOn('voice')||P.sounds.some(c=>!c.a))r.push({narr:true});return r;}
const tX=t=>TL.lw+t/P.dur*(TL.w-TL.lw-14);
const tT=x=>clamp((x-TL.lw)/(TL.w-TL.lw-14)*P.dur,0,P.dur);
function drawTimeline(){
  TL.rows=tlRows();const h=Math.max(96,TL.top+TL.rows.length*TL.rh+8),dpr=V.dpr||1;const wh=Math.min(150,Math.max(96,h));if(TL.wh!==wh){TL.wh=wh;$('#tlWrap').style.height=wh+'px';}
  if(tlCv.width!==Math.round(TL.w*dpr)||tlCv.height!==Math.round(h*dpr)){tlCv.width=Math.round(TL.w*dpr);tlCv.height=Math.round(h*dpr);tlCv.style.height=h+'px';}
  const c=tctx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,TL.w,h);c.font='500 13px Fredoka,sans-serif';c.textBaseline='middle';
  c.fillStyle='#fffdf8';c.fillRect(0,0,TL.w,TL.top);
  const step=P.dur>60?10:P.dur>30?5:1;
  for(let s=0;s<=P.dur;s+=1){const x=tX(s);c.fillStyle=s%step?'#ddd1bb':'#6b6380';c.fillRect(x,s%step?16:10,1,s%step?8:14);if(s%step===0){c.fillStyle='#6b6380';c.fillText(s+' s',x+3,9);}}
  TL.rows.forEach((r,i)=>{const y=TL.top+i*TL.rh;c.fillStyle=i%2?'#fff':'#fbf7ef';c.fillRect(0,y,TL.w,TL.rh);
    const sel=r.cam?S.cam:r.a&&r.a.id===S.sel;if(sel){c.fillStyle='#e3edff';c.fillRect(0,y,TL.w,TL.rh);}
    c.fillStyle=sel?'#1f4fa6':'#231c33';c.font=(sel?'600':'500')+' 14px Fredoka,sans-serif';
    let name=r.narr?'Erzähler':r.a.name;while(c.measureText(name).width>TL.lw-16&&name.length>3)name=name.slice(0,-2)+'…';c.fillText(name,10,y+TL.rh/2);
    if(r.a){const ts=keyTimes(r.a);let runS=null,prev=null;const flush=()=>{if(runS===null)return;if(prev-runS<0.01){c.fillStyle='#2f6fdf';const x=tX(runS);c.beginPath();c.moveTo(x,y+6);c.lineTo(x+5,y+13);c.lineTo(x,y+20);c.lineTo(x-5,y+13);c.fill();}
        else{c.fillStyle='#9db8ee';c.beginPath();c.roundRect(tX(runS),y+9.5,Math.max(3,tX(prev)-tX(runS)),8,4);c.fill();}};
      for(const t of ts){if(prev!==null&&t-prev<=0.15){prev=t;continue;}flush();runS=t;prev=t;}flush();}
    for(const cl of P.sounds){if(r.narr?cl.a:cl.a!==(r.a&&r.a.id))continue;if(r.a&&r.a.kind==='prop')continue;
      const x0=tX(cl.t),x1=tX(Math.min(P.dur,cl.t+cl.len));if(x1<=x0)continue;const on=cl.id===S.clip;
      c.fillStyle=on?'#f08a92':'#f6c3c7';c.beginPath();c.roundRect(x0,y+3,x1-x0,TL.rh-6,6);c.fill();
      const A=AUDIO[cl.src];if(A&&A.env){c.fillStyle=on?'#8f1c2e':'#c0505a';const e=A.env;for(let x=x0+2;x<x1-2;x+=2){const tt=cl.off+tT(x)-cl.t,i=Math.floor(tt*e.rate);const v=e.rms[i]?Math.min(1,e.rms[i]/e.peak):0;const hh=v*(TL.rh-12)/2;c.fillRect(x,y+TL.rh/2-hh,1.4,hh*2+0.5);}}
      if(on){c.strokeStyle='#231c33';c.lineWidth=2;c.beginPath();c.roundRect(x0,y+3,x1-x0,TL.rh-6,6);c.stroke();}}
  });
  c.fillStyle='#ece3d3';c.fillRect(TL.lw-1,0,1,h);
  const px=tX(S.t);c.fillStyle='#e2373f';c.fillRect(px-1,0,2,h);c.beginPath();c.moveTo(px-7,0);c.lineTo(px+7,0);c.lineTo(px,9);c.fill();
}
let TDR=null;
tlCv.addEventListener('pointerdown',e=>{
  if(HP.on)return;const r=tlCv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;tlCv.setPointerCapture(e.pointerId);
  const ri=Math.floor((y-TL.top)/TL.rh),row=y>TL.top?TL.rows[ri]:null;
  if(row&&x>TL.lw){for(const cl of P.sounds){const mine=row.narr?!cl.a:cl.a===(row.a&&row.a.id);if(!mine)continue;const x0=tX(cl.t),x1=tX(cl.t+cl.len);
      if(x>=x0-4&&x<=x1+4){if(S.playing)stop();S.clip=cl.id;S.sel=null;S.part=null;refreshProps();
        if(featOn('tl')){const mode=x-x0<9?'l':x1-x<9?'r':'m';TDR={mode,cl,x0:x,t0:cl.t,off0:cl.off,len0:cl.len,moved:false};}return;}}}
  if(row&&x<=TL.lw&&row.cam){if(!S.cam)setCam(true);return;}
  if(row&&x<=TL.lw&&row.a){if(S.cam)setCam(false);S.sel=row.a.id;S.clip=null;S.part=null;refreshProps();emit('select');return;}
  TDR={mode:'seek'};if(S.playing)stop();seek(tT(x));
});
tlCv.addEventListener('pointermove',e=>{const r=tlCv.getBoundingClientRect(),x=e.clientX-r.left;
  if(!TDR){if(featOn('tl')&&!HP.on){const y=e.clientY-r.top,row=TL.rows[Math.floor((y-TL.top)/TL.rh)];let cur='';if(row&&y>TL.top)for(const cl of P.sounds){const mine=row.narr?!cl.a:cl.a===(row.a&&row.a.id);if(!mine)continue;const x0=tX(cl.t),x1=tX(cl.t+cl.len);if(x>=x0-4&&x<=x1+4)cur=(x-x0<9||x1-x<9)?'ew-resize':'grab';}tlCv.style.cursor=cur;}return;}
  if(TDR.mode==='seek'){seek(tT(x));return;}
  const dt=(x-TDR.x0)/(TL.w-TL.lw-14)*P.dur,cl=TDR.cl,A=AUDIO[cl.src],full=A&&A.buf?A.buf.duration:cl.off+cl.len;TDR.moved=true;
  if(TDR.mode==='m')cl.t=clamp(TDR.t0+dt,0,Math.max(0,P.dur-0.2));
  else if(TDR.mode==='l'){const no=clamp(TDR.off0+dt,0,TDR.off0+TDR.len0-0.2);cl.off=no;cl.t=Math.max(0,TDR.t0+(no-TDR.off0));cl.len=TDR.len0-(no-TDR.off0);}
  else{cl.len=clamp(TDR.len0+dt,0.2,full-cl.off);}
  refreshProps(true);
});
const tlUp=()=>{if(!TDR)return;const d=TDR;TDR=null;if(d.mode!=='seek'&&d.moved){commit();emit(d.mode==='m'?'clipMove':'clipTrim');}};
tlCv.addEventListener('pointerup',tlUp);tlCv.addEventListener('pointercancel',tlUp);

/* ---------- Alles neu anzeigen ---------- */
function refreshAll(){$('#title').value=P.title;$('#durIn').value=P.dur;renderLib();propsKey='';refreshProps();applyFeats();draw();}
