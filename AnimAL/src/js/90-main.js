/* =====================================================================
   Start, Knöpfe in der Kopfzeile, Tasten
   ===================================================================== */
$$('button').forEach(b=>{b.innerHTML=b.innerHTML.replace(/IC:(\w+)/g,(m,n)=>icon(n,20));});
$('#bNew').onclick=()=>{
  showModal(`<h2>Neuer Film?</h2><p>Der aktuelle Film wird geschlossen. Hast du ihn gespeichert?</p><div class="btnrow"><button class="btn" id="nNo">Abbrechen</button><button class="btn" id="nSave">Zuerst speichern</button><button class="btn pri" id="nYes">Neuer Film</button></div>`);
  $('#nNo').onclick=hideModal;$('#nSave').onclick=()=>{saveFile();};
  $('#nYes').onclick=()=>{hideModal();if(S.playing)stop();P=newProject();for(const k in AUDIO)delete AUDIO[k];S.sel=null;S.part=null;S.clip=null;S.t=0;HIST.u=[];HIST.r=[];HIST.last=snap();updUndo();refreshAll();autosave();};
};
$('#bOpen').onclick=()=>$('#fileIn').click();
$('#fileIn').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{if(S.playing)stop();await loadData(JSON.parse(await f.text()));toast('«'+P.title+'» geöffnet.');autosave();}catch(err){toast('Diese Datei kann AnimAL nicht öffnen.');}};
$('#bSave').onclick=saveFile;
$('#bUndo').onclick=undo;$('#bRedo').onclick=redo;
$('#exportBtn').onclick=openExport;
$('#title').addEventListener('input',e=>{P.title=e.target.value;});
$('#title').addEventListener('change',()=>commit());
$('#modal').addEventListener('pointerdown',e=>{if(e.target.id==='modal'&&!EX.busy&&MIC.state==='idle'&&!$('#modal').classList.contains('side')&&!$('#bPrev')){if(MIC.stream)closeMic();else hideModal();}});

document.addEventListener('keydown',e=>{
  if(HP.on)return;if(e.target.matches('input,select,textarea'))return;
  if(!$('#modal').classList.contains('hidden')){if(e.key==='Escape'&&!EX.busy){if(MIC.stream)closeMic();else hideModal();}return;}
  const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(mod&&k==='z'){e.preventDefault();e.shiftKey?redo():undo();return;}
  if(mod&&k==='y'){e.preventDefault();redo();return;}
  if(mod&&k==='s'){e.preventDefault();saveFile();return;}
  if(k===' '){e.preventDefault();S.playing?stop():play();return;}
  if(k==='home'){if(S.playing)stop();seek(0);return;}
  if(k==='arrowright'||k==='arrowleft'){e.preventDefault();if(S.playing)stop();seek(snapT(S.t)+(k==='arrowright'?1:-1)*(e.shiftKey?1:1/FPS));return;}
  if((k==='delete'||k==='backspace')){if(S.clip){P.sounds=P.sounds.filter(x=>x.id!==S.clip);S.clip=null;commit();refreshAll();}else if(S.sel){const a=actorById(S.sel);if(a)delActor(a);}return;}
  if(k==='escape'){if(S.cam)setCam(false);S.sel=null;S.part=null;S.clip=null;if(S.rec)setRec(false);refreshProps();}
});
window.addEventListener('resize',()=>{fitView();draw();});
new ResizeObserver(()=>{fitView();}).observe(stageEl);
window.addEventListener('beforeunload',()=>{autosave();});

/* Schnittstelle für Tests */
window.AnimAL={get P(){return P;},S,FS,STAGES,AUDIO,emit,featOn,exportFilm,addAudio,actorById,val,pickAt,addActor,applyMove,makeLook,PRESETS,refreshAll,commit,seek,saveFS,applyFeats,
  stageToScreen(x,y){const r=view.getBoundingClientRect();return[r.left+x/W*r.width,r.top+y/H*r.height];},
  camState,camMat,setCam,
  jointsOf(id){const a=actorById(id),st=actorState(a,S.t);return jointList(a,actorMats(a,st));},mouthAt,snap};

(async function init(){
  P=newProject();loadFS();
  await DB.open();
  const saved=await DB.get('cur');
  if(saved&&saved.proj){try{await loadData(saved);}catch(e){P=newProject();}}
  HIST.last=snap();updUndo();fitView();refreshAll();renderCoach();setPlayBtn();
  requestAnimationFrame(loop);
  let seen=false;try{seen=localStorage.getItem('animal.seen');localStorage.setItem('animal.seen','1');}catch(e){}
  if(!seen&&!FS.done.length&&!FS.cur&&!FS.free)setTimeout(()=>startTutorial(0),400);
})();
