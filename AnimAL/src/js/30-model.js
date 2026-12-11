/* =====================================================================
   Projekt, Spuren (Bewegungen) und Speichern
   Kanäle pro Figur: x, y, fl (gespiegelt), ex (Ausdruck), r:<Teil> (Drehung)
   ===================================================================== */
let P=null;                 /* das Projekt */
const AUDIO={};             /* id -> {b64,mime,buf,env} – nicht im Rückgängig-Verlauf */
const S={t:0,playing:false,sel:null,part:null,clip:null,rec:false,REC:null,tab:'fig'};
const STEP_CH={ex:1,fl:1};

function newCam(){return{id:'cam',kind:'cam',name:'Kamera',b:{x:W/2,y:H/2,z:1},k:{}};}
function newProject(){return{v:1,title:'Mein Film',dur:10,bg:{id:'schulzimmer',color:'#cfe6ff'},actors:[],sounds:[],mine:[],cam:newCam()};}
/* Kamera: x,y = Mitte des Bildausschnitts, z = Zoom (1 = ganze Bühne, bis 4) */
function camState(t){const c=P.cam||newCam(),z=clamp(val(c,'z',t),1,4),hw=W/2/z,hh=H/2/z;
  return{z,x:clamp(val(c,'x',t),hw,W-hw),y:clamp(val(c,'y',t),hh,H-hh)};}
function camMat(t){const c=camState(t);return M.mul(M.tr(W/2,H/2),M.mul(M.sc(c.z,c.z),M.tr(-c.x,-c.y)));}
function rigOf(a){return a.kind==='prop'?RIGS.ding:RIGS[a.look.rig]||RIGS.einfach;}
function actorById(id){return P.actors.find(a=>a.id===id);}
function chansOf(a){return['x','y',...rigOf(a).parts.map(p=>'r:'+p.id)];}
function baseVal(a,ch){if(ch==='z')return a.b.z||1;if(ch==='x')return a.b.x;if(ch==='y')return a.b.y;if(ch==='fl')return a.b.fl||0;if(ch==='ex')return a.b.ex||'neutral';if(ch.startsWith('r:'))return a.b.r[ch.slice(2)]||0;return 0;}
function setBase(a,ch,v){if(ch==='z')a.b.z=v;else if(ch==='x')a.b.x=v;else if(ch==='y')a.b.y=v;else if(ch==='fl')a.b.fl=v;else if(ch==='ex')a.b.ex=v;else if(ch.startsWith('r:'))a.b.r[ch.slice(2)]=v;}
const ease=u=>u*u*(3-2*u);
function sampleKeys(keys,t,step){
  if(t<=keys[0][0])return keys[0][1];const n=keys.length;if(t>=keys[n-1][0])return keys[n-1][1];
  let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(keys[m][0]<=t)lo=m;else hi=m;}
  const[a,va]=keys[lo],[b,vb]=keys[hi];if(step)return va;
  const u=(t-a)/(b-a);return lerp(va,vb,(b-a)>0.15?ease(u):u);
}
function val(a,ch,t){
  const R=S.REC;if(R&&R.a===a&&R.cur[ch]!==undefined)return R.cur[ch];
  const k=a.k[ch];if(!k||!k.length)return baseVal(a,ch);return sampleKeys(k,t,STEP_CH[ch]);
}
const snapT=t=>Math.round(t*FPS)/FPS;
function upsertKey(keys,t,v){t=snapT(t);for(let i=0;i<keys.length;i++){if(Math.abs(keys[i][0]-t)<0.5/FPS){keys[i][1]=v;return;}if(keys[i][0]>t){keys.splice(i,0,[t,v]);return;}}keys.push([t,v]);}
/* Wert setzen: ohne Spur gilt er für den ganzen Film, sonst wird eine Pose (Schlüsselbild) gesetzt */
function setVal(a,ch,t,v){const k=a.k[ch];if(!k||!k.length)setBase(a,ch,v);else upsertKey(k,t,v);}
function hasKeys(a){return Object.values(a.k).some(k=>k&&k.length);}
function keyTimes(a){const s=new Set();for(const[ch,k]of Object.entries(a.k))if(k)k.forEach(q=>s.add(Math.round(q[0]*FPS)));return[...s].sort((x,y)=>x-y).map(f=>f/FPS);}

/* Zustand einer Figur zur Zeit t */
function actorState(a,t){
  const st={x:val(a,'x',t),y:val(a,'y',t),fl:val(a,'fl',t),ex:val(a,'ex',t),rot:{}};
  for(const p of rigOf(a).parts)st.rot[p.id]=val(a,'r:'+p.id,t);
  if(a.kind!=='prop'){const m=mouthAt(a,t);st.mouth=m.shape;st.level=m.level;st.blink=blinkAt(a,t);}
  return st;
}
function actorMats(a,st){
  const rig=rigOf(a),s=(a.b.s||1)*(a.kind==='prop'?1:(a.look.size||1)),f=st.fl?-1:1,mats={};
  const base=M.mul(M.tr(st.x,st.y),M.sc(f*s,s));
  for(const p of rig.parts){
    let r=(p.rest||0)+st.rot[p.id];
    if(p.id==='kopf'&&st.level)r+=Math.sin(S.tNow*9+(hashStr(a.id)%7))*0.05*Math.min(1,st.level*1.4);
    mats[p.id]=p.parent?M.mul(mats[p.parent],M.mul(M.tr(p.jx,p.jy),M.rot(r))):M.mul(base,M.rot(r));
  }
  return mats;
}
function blinkAt(a,t){const h=hashStr(a.id),per=3.1+(h%150)/100,ph=(h%997)/997*per;return((t+ph)%per)<0.13;}

/* ---------- Rückgängig ---------- */
const HIST={u:[],r:[],last:null};
function snap(){return JSON.stringify(P);}
function commit(){const s=snap();if(s===HIST.last)return;if(HIST.last!==null){HIST.u.push(HIST.last);if(HIST.u.length>60)HIST.u.shift();}HIST.last=s;HIST.r.length=0;markDirty();updUndo();}
function restore(s){P=JSON.parse(s);HIST.last=s;if(S.sel&&!actorById(S.sel))S.sel=null;if(S.clip&&!P.sounds.find(c=>c.id===S.clip))S.clip=null;S.part=null;markDirty();updUndo();refreshAll();}
function undo(){if(!HIST.u.length||S.playing)return;HIST.r.push(HIST.last);restore(HIST.u.pop());}
function redo(){if(!HIST.r.length||S.playing)return;HIST.u.push(HIST.last);restore(HIST.r.pop());}
function updUndo(){const u=$('#bUndo'),r=$('#bRedo');if(u)u.disabled=!HIST.u.length;if(r)r.disabled=!HIST.r.length;}

/* ---------- Automatisch im Browser sichern (IndexedDB) ---------- */
const DB={db:null,
  open(){return new Promise(res=>{try{const q=indexedDB.open('AnimAL',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>{DB.db=q.result;res();};q.onerror=()=>res();}catch(e){res();}});},
  put(k,v){return new Promise(res=>{if(!DB.db)return res();try{const tx=DB.db.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>res();tx.onerror=()=>res();}catch(e){res();}});},
  get(k){return new Promise(res=>{if(!DB.db)return res(null);try{const q=DB.db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null);}catch(e){res(null);}});}
};
let dirtyT=0;
function markDirty(){clearTimeout(dirtyT);const s=$('#saveState');if(s)s.textContent='…';dirtyT=setTimeout(autosave,1200);}
function audioPack(){const o={};for(const c of P.sounds)if(AUDIO[c.src])o[c.src]={b64:AUDIO[c.src].b64,mime:AUDIO[c.src].mime};return o;}
async function autosave(){await DB.put('cur',{proj:snap(),audio:audioPack(),at:Date.now()});const s=$('#saveState');if(s){const d=new Date();s.textContent='Gesichert '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');}}
function fileStamp(){const d=new Date(),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}`;}
function safeName(){return(P.title||'Film').replace(/[^\p{L}\p{N} _-]/gu,'').trim().replace(/\s+/g,'_')||'Film';}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);}
function saveFile(){const data={app:'AnimAL',v:1,proj:P,audio:audioPack()};download(new Blob([JSON.stringify(data)],{type:'application/json'}),safeName()+'_'+fileStamp()+'.animal');emit('saved');toast('Gespeichert. Tipp: Datei in OneDrive ablegen.');}
async function loadData(data){
  if(!data||!data.proj)throw new Error('keine AnimAL-Datei');
  const proj=typeof data.proj==='string'?JSON.parse(data.proj):data.proj;
  for(const k in AUDIO)delete AUDIO[k];
  for(const[id,o]of Object.entries(data.audio||{})){try{await addAudio(id,o.b64,o.mime);}catch(e){console.warn('Ton defekt',id);}}
  P=proj;P.mine=P.mine||[];P.cam=P.cam||newCam();S.sel=null;S.part=null;S.clip=null;S.t=0;HIST.u=[];HIST.r=[];HIST.last=snap();updUndo();refreshAll();
}
