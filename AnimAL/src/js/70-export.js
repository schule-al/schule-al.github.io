/* =====================================================================
   Film speichern: MP4 oder WebM
   Weg 1 (Chrome/Edge): Bild für Bild mit WebCodecs, ruckelfrei und schneller als Echtzeit
   Weg 2 (Ersatz): Aufnahme in Echtzeit mit MediaRecorder
   ===================================================================== */
const EX={fmt:'mp4',busy:false,cancel:false};
function openExport(){
  if(S.playing)stop();if(S.rec)setRec(false);
  const opt=(f,t,d)=>`<div class="opt${EX.fmt===f?' on':''}" data-fmt="${f}" data-h="${t}|${d}"><div><b>${t}</b><span>${d}</span></div></div>`;
  showModal(`<h2>Film speichern</h2>
    <p>AnimAL rechnet deinen Film Bild für Bild aus: ${fmtT(P.dur)} Sekunden, 1280 × 720 Pixel, ${FPS} Bilder pro Sekunde${P.sounds.length?', mit Ton':''}.</p>
    ${opt('mp4','MP4','Läuft fast überall: Windows, Mac, Handy, PowerPoint und Teams.')}
    ${opt('webm','WebM','Läuft im Browser (Chrome, Edge, Firefox). Gut zum Abgeben auf Lernplattformen.')}
    <div class="bar hidden" id="exBar"><i></i></div><p id="exCap" class="reccap">&nbsp;</p>
    <div class="btnrow"><button class="btn" id="exClose">Schliessen</button><button class="btn pri" id="exGo">${icon('film',18)} Film speichern</button></div>`);
  $$('#dlg .opt').forEach(o=>o.onclick=()=>{if(EX.busy)return;EX.fmt=o.dataset.fmt;$$('#dlg .opt').forEach(x=>x.classList.toggle('on',x===o));});
  $('#exClose').onclick=()=>{if(EX.busy){EX.cancel=true;return;}hideModal();};
  $('#exGo').onclick=async()=>{
    if(EX.busy)return;EX.busy=true;EX.cancel=false;$('#exGo').disabled=true;$('#exClose').textContent='Abbrechen';$('#exBar').classList.remove('hidden');
    const bar=$('#exBar i'),cap=$('#exCap');
    try{const blob=await exportFilm(EX.fmt,(p,txt)=>{bar.style.width=Math.round(p*100)+'%';if(txt)cap.textContent=txt;});
      if(blob){download(blob,safeName()+'_'+fileStamp()+'.'+EX.fmt);bar.style.width='100%';cap.textContent='Fertig! Der Film ist im Ordner «Downloads» ('+(blob.size/1048576).toFixed(1)+' MB).';emit('export',{fmt:EX.fmt});}
      else cap.textContent='Abgebrochen.';
    }catch(e){console.error(e);cap.textContent='Das hat nicht geklappt: '+(e.message||e)+'. Versuche das andere Format.';}
    EX.busy=false;const g=$('#exGo');if(g)g.disabled=false;const c=$('#exClose');if(c)c.textContent='Schliessen';
  };
}
async function mixAudio(){
  const clips=P.sounds.filter(c=>AUDIO[c.src]&&AUDIO[c.src].buf&&c.t<P.dur);if(!clips.length)return null;
  const sr=48000,oc=new OfflineAudioContext(2,Math.ceil(P.dur*sr),sr);
  for(const c of clips){const s=oc.createBufferSource();s.buffer=AUDIO[c.src].buf;s.connect(oc.destination);s.start(c.t,c.off,Math.max(0.01,Math.min(c.len,P.dur-c.t)));}
  return await oc.startRendering();
}
async function exportFilm(fmt,prog){
  prog(0,'Ton wird gemischt …');
  const audio=await mixAudio();
  if(window.VideoEncoder&&window.VideoFrame){const r=await exportWC(fmt,audio,prog).catch(e=>{console.warn('WebCodecs',e);return'fallback';});if(r!=='fallback')return r;}
  return exportMR(fmt,audio,prog);
}
async function pickCodec(list,test){for(const c of list){try{const r=await test(c);if(r&&r.supported)return c;}catch(e){}}return null;}
async function exportWC(fmt,audio,prog){
  const mp4=fmt==='mp4',fps=FPS,n=Math.max(1,Math.round(P.dur*fps));
  const vc=await pickCodec(mp4?['avc1.640028','avc1.4d0028','avc1.42001f']:['vp09.00.10.08','vp8'],c=>VideoEncoder.isConfigSupported({codec:c,width:W,height:H,bitrate:5e6,framerate:fps}));
  if(!vc)return'fallback';
  let ac=null;
  if(audio){if(!window.AudioEncoder)return'fallback';ac=await pickCodec(mp4?['mp4a.40.2','opus']:['opus'],c=>AudioEncoder.isConfigSupported({codec:c,sampleRate:48000,numberOfChannels:2,bitrate:128000}));if(!ac)return'fallback';}
  let err=null;
  const muxer=mp4?new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width:W,height:H,frameRate:fps},audio:ac?{codec:ac==='opus'?'opus':'aac',numberOfChannels:2,sampleRate:48000}:undefined,fastStart:'in-memory',firstTimestampBehavior:'offset'})
                 :new WebMMuxer.Muxer({target:new WebMMuxer.ArrayBufferTarget(),video:{codec:vc==='vp8'?'V_VP8':'V_VP9',width:W,height:H,frameRate:fps},audio:ac?{codec:'A_OPUS',numberOfChannels:2,sampleRate:48000}:undefined,firstTimestampBehavior:'offset'});
  const ve=new VideoEncoder({output:(c,m)=>muxer.addVideoChunk(c,m),error:e=>err=e});
  ve.configure({codec:vc,width:W,height:H,bitrate:5e6,framerate:fps,...(mp4?{avc:{format:'avc'}}:{})});
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
  for(let i=0;i<n;i++){
    if(EX.cancel){ve.close();return null;}if(err)throw err;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);renderScene(ctx,i/fps,1,false);
    const f=new VideoFrame(cv,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});ve.encode(f,{keyFrame:i%(fps*2)===0});f.close();
    while(ve.encodeQueueSize>4){await new Promise(r=>setTimeout(r,2));}
    if(i%6===0){prog(0.05+0.85*i/n,'Bild '+(i+1)+' von '+n+' …');await new Promise(r=>setTimeout(r,0));}
  }
  await ve.flush();ve.close();if(err)throw err;
  if(audio&&ac){prog(0.92,'Ton wird eingepackt …');
    const ae=new AudioEncoder({output:(c,m)=>muxer.addAudioChunk(c,m),error:e=>err=e});
    ae.configure({codec:ac,sampleRate:48000,numberOfChannels:2,bitrate:128000});
    const L=audio.getChannelData(0),R=audio.numberOfChannels>1?audio.getChannelData(1):L,step=4800;
    for(let s=0;s<audio.length;s+=step){const nf=Math.min(step,audio.length-s),d=new Float32Array(nf*2);d.set(L.subarray(s,s+nf),0);d.set(R.subarray(s,s+nf),nf);
      const ad=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:nf,numberOfChannels:2,timestamp:Math.round(s/48000*1e6),data:d});ae.encode(ad);ad.close();}
    await ae.flush();ae.close();if(err)throw err;}
  muxer.finalize();prog(1,'Fertig.');
  return new Blob([muxer.target.buffer],{type:mp4?'video/mp4':'video/webm'});
}
/* Ersatzweg: Echtzeit-Aufnahme */
async function exportMR(fmt,audio,prog){
  const types=fmt==='mp4'?['video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1,opus','video/mp4']:['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
  const mt=types.find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));
  if(!mt)throw new Error(fmt.toUpperCase()+' kann dieser Browser nicht speichern');
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');renderScene(ctx,0,1,false);
  const vs=cv.captureStream(FPS),tracks=[...vs.getVideoTracks()];let src=null;
  ensureAC();if(audio&&AC){const dst=AC.createMediaStreamDestination();src=AC.createBufferSource();src.buffer=audio;src.connect(dst);tracks.push(...dst.stream.getAudioTracks());}
  const rec=new MediaRecorder(new MediaStream(tracks),{mimeType:mt,videoBitsPerSecond:5e6});const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const done=new Promise(r=>rec.onstop=r);rec.start(250);const c0=performance.now();if(src)src.start();
  await new Promise(res=>{const tick=()=>{const t=(performance.now()-c0)/1000;if(EX.cancel||t>=P.dur){res();return;}renderScene(ctx,t,1,false);prog(t/P.dur,'Aufnahme in Echtzeit: '+fmtT(t)+' s …');requestAnimationFrame(tick);};tick();});
  rec.stop();if(src)try{src.stop();}catch(e){}await done;if(EX.cancel)return null;
  return new Blob(chunks,{type:mt.split(';')[0]});
}
