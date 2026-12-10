/* =====================================================================
   Ton: Standardmikrofon des Computers, Abspielen, Mund-Daten
   ===================================================================== */
let AC=null;const PLAYING=[];
function ensureAC(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;}}if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});return AC;}
function b64FromBuf(ab){const u=new Uint8Array(ab);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);}
function bufFromB64(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;}
/* Mund-Daten: 50 Messungen pro Sekunde (Lautstärke und Nulldurchgänge) */
function makeEnv(buf){
  const sr=buf.sampleRate,rate=50,win=Math.floor(sr/rate),n=Math.ceil(buf.length/win),ch=[];for(let c=0;c<buf.numberOfChannels;c++)ch.push(buf.getChannelData(c));
  const rms=new Array(n).fill(0),zcr=new Array(n).fill(0);
  for(let i=0;i<n;i++){let s=0,z=0,prev=0;const a=i*win,b=Math.min(buf.length,a+win);
    for(let j=a;j<b;j++){let v=0;for(const d of ch)v+=d[j];v/=ch.length;s+=v*v;if((v>=0)!==(prev>=0))z++;prev=v;}
    rms[i]=Math.sqrt(s/Math.max(1,b-a));zcr[i]=z/Math.max(1,b-a);}
  const sorted=[...rms].sort((x,y)=>x-y),mx=sorted[sorted.length-1]||0,peak=Math.max(0.02,mx*0.5,sorted[Math.floor(sorted.length*0.95)]||0);
  const loud=zcr.filter((z,i)=>rms[i]>peak*0.3).sort((x,y)=>x-y),zmid=loud.length?loud[Math.floor(loud.length/2)]:0.05;
  return{rate,rms:rms.map(v=>+v.toFixed(5)),zcr:zcr.map(v=>+v.toFixed(4)),peak,zmid};
}
async function addAudio(id,b64,mime){
  const ctx=ensureAC()||new OfflineAudioContext(1,1,48000);
  const buf=await ctx.decodeAudioData(bufFromB64(b64));
  AUDIO[id]={b64,mime,buf,env:makeEnv(buf)};return AUDIO[id];
}
function startSounds(t){
  if(!AC)return;stopSounds();
  for(const c of P.sounds){const A=AUDIO[c.src];if(!A||!A.buf||c.t+c.len<=t)continue;
    const late=Math.max(0,t-c.t),src=AC.createBufferSource();src.buffer=A.buf;src.connect(AC.destination);
    try{src.start(AC.currentTime+Math.max(0,c.t-t),c.off+late,Math.max(0.01,c.len-late));PLAYING.push(src);}catch(e){}}
}
function stopSounds(){while(PLAYING.length){const s=PLAYING.pop();try{s.stop();}catch(e){}}}
function playClip(c){if(!c)return;ensureAC();const A=AUDIO[c.src];if(!A||!AC)return;stopSounds();const s=AC.createBufferSource();s.buffer=A.buf;s.connect(AC.destination);s.start(0,c.off,c.len);PLAYING.push(s);}

/* ---------- Dialog: Stimme aufnehmen ---------- */
const MIC={stream:null,rec:null,chunks:[],an:null,raf:0,t0:0,state:'idle',who:null,timer:0};
function openMic(who){
  if(S.playing)stop();MIC.who=who;
  const figs=P.actors.filter(a=>a.kind!=='prop');
  showModal(`<h2>Stimme aufnehmen</h2>
    <p>Das Standardmikrofon des Computers nimmt auf. Ein eingestecktes Headset funktioniert auch.</p>
    <div class="lbl">Wer spricht?</div>
    <select class="sel" id="micWho" data-h="Wer spricht?|Der Mund dieser Figur bewegt sich zur Aufnahme. «Erzähler» heisst: kein Mund bewegt sich.">
      <option value="">Erzähler (kein Mund)</option>${figs.map(a=>`<option value="${a.id}"${a.id===who?' selected':''}>${esc(a.name)}</option>`).join('')}</select>
    <label class="chk" data-h="Film läuft mit|Während du sprichst, läuft der Film auf der Bühne. So passt deine Stimme genau zur Bewegung."><input type="checkbox" id="micFilm" checked> Film läuft beim Sprechen mit (ab ${fmtT(S.t)} s)</label>
    <div class="lbl">Lautstärke <span id="micState">Mikrofon wird gestartet …</span></div>
    <div class="meter"><i id="micLvl"></i></div>
    <button class="bigrec" id="micGo" disabled data-h="Aufnahme|Drücken: Nach 3, 2, 1 startet die Aufnahme. Nochmals drücken: Aufnahme fertig."><span class="rd"></span></button>
    <div class="reccap" id="micCap">&nbsp;</div>
    <div class="btnrow"><button class="btn" id="micClose">Schliessen</button></div>`,true);
  $('#micClose').onclick=closeMic;$('#micGo').onclick=micToggle;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){$('#micState').textContent='Dieser Browser kann nicht aufnehmen.';return;}
  navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}).then(st=>{
    MIC.stream=st;ensureAC();emit('micOpen');
    if(AC){const s=AC.createMediaStreamSource(st);MIC.an=AC.createAnalyser();MIC.an.fftSize=1024;s.connect(MIC.an);}
    $('#micState').textContent='bereit';$('#micGo').disabled=false;meterLoop();
  }).catch(err=>{$('#micState').textContent='Kein Mikrofon gefunden oder nicht erlaubt.';$('#micCap').textContent='Tipp: Oben in der Adresszeile das Mikrofon erlauben und nochmals öffnen.';});
}
function meterLoop(){if(!MIC.an||!MIC.stream)return;const d=new Uint8Array(MIC.an.fftSize);MIC.an.getByteTimeDomainData(d);let m=0;for(const v of d)m=Math.max(m,Math.abs(v-128));
  const el=$('#micLvl');if(el)el.style.width=Math.min(100,m/128*160)+'%';MIC.raf=requestAnimationFrame(meterLoop);}
function micToggle(){
  if(MIC.state==='rec'){MIC.rec.stop();return;}
  if(MIC.state!=='idle')return;
  MIC.state='count';const go=$('#micGo'),cap=$('#micCap');let n=3;go.textContent='3';cap.textContent='Gleich geht es los …';
  const tick=()=>{n--;if(n>0){go.textContent=n;MIC.timer=setTimeout(tick,700);return;}startMicRec();};MIC.timer=setTimeout(tick,700);
}
function startMicRec(){
  const go=$('#micGo'),cap=$('#micCap');
  const types=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg'];const mt=types.find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t))||'';
  try{MIC.rec=new MediaRecorder(MIC.stream,mt?{mimeType:mt}:undefined);}catch(e){cap.textContent='Aufnehmen geht in diesem Browser nicht.';MIC.state='idle';return;}
  MIC.chunks=[];MIC.rec.ondataavailable=e=>{if(e.data&&e.data.size)MIC.chunks.push(e.data);};
  MIC.rec.onstop=micDone;MIC.state='rec';MIC.t0=S.t;MIC.who=$('#micWho').value||null;
  go.classList.add('stop');go.innerHTML='<span></span>';cap.textContent='Aufnahme läuft. Sprich jetzt!';
  MIC.rec.start();if($('#micFilm').checked)play(true,true);
}
async function micDone(){
  MIC.state='idle';if(S.playing)stop();
  const go=$('#micGo'),cap=$('#micCap');if(go){go.classList.remove('stop');go.innerHTML='<span class="rd"></span>';}
  const blob=new Blob(MIC.chunks,{type:MIC.rec.mimeType||'audio/webm'});
  try{const ab=await blob.arrayBuffer(),id=uid(),A=await addAudio(id,b64FromBuf(ab),blob.type);
    const len=A.buf.duration,c={id:uid(),src:id,a:MIC.who,t:snapT(MIC.t0),off:0,len};
    if(c.t+len>P.dur){P.dur=Math.min(120,Math.ceil(c.t+len+0.5));$('#durIn').value=P.dur;}
    P.sounds.push(c);S.clip=c.id;S.sel=null;commit();closeMic();refreshAll();
    toast(c.a?'Fertig! Der Mund von '+actorById(c.a).name+' bewegt sich jetzt mit.':'Fertig! Der Ton ist in der Zeitleiste.',3000);
    emit('voice',{a:c.a});
  }catch(e){if(cap)cap.textContent='Die Aufnahme hat nicht geklappt. Versuche es nochmals.';}
}
function closeMic(){clearTimeout(MIC.timer);if(MIC.state==='rec'){MIC.rec.onstop=null;try{MIC.rec.stop();}catch(e){}MIC.state='idle';}
  cancelAnimationFrame(MIC.raf);if(MIC.stream){MIC.stream.getTracks().forEach(t=>t.stop());MIC.stream=null;}MIC.an=null;MIC.state='idle';hideModal();}
