/* =====================================================================
   Baukasten: eigene Figuren zusammensetzen
   ===================================================================== */
const MY_KEY='animal.meine';
function myFigs(){try{return JSON.parse(localStorage.getItem(MY_KEY))||[];}catch(e){return[];}}
function saveMyFigs(l){try{localStorage.setItem(MY_KEY,JSON.stringify(l.slice(-40)));}catch(e){}}
const SKINS=['#f6d3b3','#f1c9a5','#d9a47a','#c98f65','#8d5a3b','#6e4329','#4a2d1d'];
const FURS=['#f29d12','#c8a27a','#8a5a3b','#7bc043','#a98be6','#aab6c6','#f6f1e6','#5d5d6b'];
const COLS=['#e2373f','#e2477a','#f29d12','#ffd23f','#16935f','#17a596','#2f6fdf','#3a4d8f','#7c4ddb','#2b2335','#6b6380','#f6f1e6'];
const HAIRC=['#1d1410','#3b2a1a','#6b3e1f','#b3541e','#e0b84a','#d6d6d6','#e2477a','#2f6fdf'];
const BOPT={
  rig:[['einfach','Klein und rund'],['voll','Gross mit vielen Gelenken']],
  spec:[['mensch','Mensch'],['katze','Katze'],['hund','Hund'],['baer','Bär'],['monster','Monster'],['roboter','Roboter'],['aussen','Ausserirdisch']],
  head:[['rund','Rund'],['oval','Oval'],['eckig','Eckig']],
  hair:[['keine','Keine'],['kurz','Kurz'],['lang','Lang'],['locken','Locken'],['zoepfe','Zöpfe'],['igel','Stachelig'],['dutt','Dutt'],['glatze','Glatze']],
  hat:[['keine','Keine'],['muetze','Bommelmütze'],['cap','Cap'],['hut','Hut'],['krone','Krone'],['stirnband','Stirnband']],
  bottom:[['hose','Hose'],['rock','Rock'],['keine','Nichts']],
  size:[[1,'Erwachsen'],[0.78,'Kind']]
};
let BL=null,BEDIT=null;
function openBuilder(editActor){
  BEDIT=editActor||null;BL=makeLook(editActor?editActor.look:PRESETS[1].l);
  const name=editActor?editActor.name:'';
  showModal(`<h2>${editActor?'Aussehen ändern':'Baukasten'}</h2><div class="build"><div><canvas id="bPrev" width="520" height="640"></canvas>
    <div class="lbl">Name</div><input class="nm" id="bName" maxlength="20" value="${esc(name)}" placeholder="Name der Figur" data-h="Name|So heisst deine Figur."></div>
    <div class="bopts" id="bOpts"></div></div>
    <div class="btnrow"><button class="btn" id="bCancel">Abbrechen</button><button class="btn pri" id="bOk">${editActor?'Übernehmen':'Speichern und auf die Bühne'}</button></div>`);
  $('#dlg').classList.add('wide');emit('buildOpen');renderBuild();
  $('#bCancel').onclick=()=>{$('#dlg').classList.remove('wide');hideModal();};
  $('#bOk').onclick=()=>{const nm=$('#bName').value.trim();if(!nm){$('#bName').focus();$('#bName').style.borderColor='var(--red)';toast('Gib deiner Figur zuerst einen Namen.');return;}
    $('#dlg').classList.remove('wide');hideModal();
    if(BEDIT){BEDIT.look=JSON.parse(JSON.stringify(BL));BEDIT.name=nm;commit();refreshAll();emit('build');return;}
    const l=myFigs();l.push({name:nm,l:BL});saveMyFigs(l);emit('build');S.tab='mine';addActor('fig',makeLook(BL),nm);emit('addMine');};
}
function renderBuild(){
  const chips=(k,list)=>`<div class="chips">${list.map(([v,n])=>`<button data-k="${k}" data-v="${v}" class="${String(BL[k])===String(v)?'on':''}">${n}</button>`).join('')}</div>`;
  const sw=(k,list)=>`<div class="sws">${list.map(c=>`<button data-k="${k}" data-c="${c}" style="background:${c}" class="${BL[k]===c?'on':''}" aria-label="Farbe"></button>`).join('')}</div>`;
  const tog=(k,n)=>`<button data-x="${k}" class="${BL.extra[k]?'on':''}">${n}</button>`;
  const animal=BL.spec!=='mensch';
  let h=`<h4>Körper</h4>${chips('rig',BOPT.rig)}${BL.rig==='voll'?chips('size',BOPT.size):''}
    <h4>Art</h4>${chips('spec',BOPT.spec)}
    <h4>${animal?'Fell oder Haut':'Haut'}</h4>${sw('skin',animal?FURS:SKINS)}
    <h4>Kopfform</h4>${chips('head',BOPT.head)}
    <h4>Haare</h4>${chips('hair',BOPT.hair)}${BL.hair!=='keine'?sw('hairC',HAIRC):''}
    <h4>Auf dem Kopf</h4>${chips('hat',BOPT.hat)}${BL.hat!=='keine'&&BL.hat!=='krone'?sw('hatC',COLS):''}
    <h4>Oberteil</h4>${sw('topC',animal?[...FURS.slice(0,4),...COLS.slice(0,8)]:COLS)}${BL.rig==='voll'?`<div class="chips" style="margin-top:5px"><button data-k="sleeve" data-v="kurz" class="${BL.sleeve!=='lang'?'on':''}">Kurze Ärmel</button><button data-k="sleeve" data-v="lang" class="${BL.sleeve==='lang'?'on':''}">Lange Ärmel</button></div>`:''}
    <h4>Unten</h4>${chips('bottom',BOPT.bottom)}${BL.bottom!=='keine'?sw('botC',COLS):''}
    <h4>Schuhe</h4>${sw('shoeC',['#2b2335','#8a5a3b','#e2373f','#2f6fdf','#f6f1e6','#16935f'])}
    <h4>Extras</h4><div class="chips">${tog('brille','Brille')}${tog('bart','Bart')}${tog('sommersprossen','Sommersprossen')}</div>`;
  $('#bOpts').innerHTML=h;
  $$('#bOpts button').forEach(b=>b.onclick=()=>{
    if(b.dataset.x){BL.extra[b.dataset.x]=!BL.extra[b.dataset.x];}
    else if(b.dataset.c){BL[b.dataset.k]=b.dataset.c;if(b.dataset.k==='skin'&&BL.spec!=='mensch'){BL.topC=b.dataset.c;BL.shoeC=shade(b.dataset.c,-0.2);}}
    else{const k=b.dataset.k;let v=b.dataset.v;if(k==='size')v=+v;BL[k]=v;
      if(k==='spec'){if(v==='mensch'){BL.skin=SKINS[1];BL.hair='kurz';BL.bottom='hose';BL.topC='#e2373f';BL.shoeC='#2b2335';}
        else{const f={katze:'#f29d12',hund:'#c8a27a',baer:'#8a5a3b',monster:'#7bc043',roboter:'#aab6c6',aussen:'#a98be6'}[v];BL.skin=f;BL.topC=v==='roboter'?'#8e9bae':v==='aussen'?'#5fc4b8':f;BL.hair='keine';BL.bottom=['roboter','aussen'].includes(v)?'hose':'keine';BL.shoeC=shade(f,-0.2);}}
      if(k==='rig'&&v==='einfach')BL.size=1;}
    renderBuild();});
  drawBuildPrev();
}
function drawBuildPrev(){
  const c=$('#bPrev');if(!c)return;const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);
  const a={id:'bau',kind:'fig',look:BL,b:{x:0,y:0,s:1,fl:0,ex:'froh',r:{}},k:{}};
  const h=rigOf(a).h*(BL.size||1),k=Math.min(2.1,540/h),oy=BL.rig==='voll'?600-150*(BL.size||1)*k:560;
  const sounds=P.sounds;P.sounds=[];RS=k;drawActor(x,a,0.5,[k,0,0,k,260,oy]);P.sounds=sounds;
}
