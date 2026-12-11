/* =====================================================================
   Zeichnen der Szene und Antippen (Erkennen, was getroffen wurde)
   ===================================================================== */
/* Mund nach Ton: Lautstärke und «Zischanteil» (Nulldurchgänge) wählen die Mundform, 12 Mal pro Sekunde */
function mouthAt(a,t){
  for(const c of P.sounds){
    if(c.a!==a.id||t<c.t||t>=c.t+c.len)continue;
    const A=AUDIO[c.src];if(!A||!A.env)continue;const e=A.env;
    const lt=Math.floor((c.off+t-c.t)*12)/12,i=Math.min(e.rms.length-1,Math.floor(lt*e.rate));
    const lv=e.rms[i]/e.peak,prev=e.rms[Math.max(0,i-Math.round(e.rate/12))]/e.peak;
    let sh='zu';
    if(lv<0.14||e.rms[i]<0.006)sh=prev>0.4?'mbp':'zu';
    else if(lv<0.32)sh='klein';
    else{const z=e.zcr[i];if(lv>0.75)sh='offen';else if(z>e.zmid*1.25)sh='breit';else if(z<e.zmid*0.85)sh='rund';else sh=lv>0.52?'offen':'klein';}
    return{shape:sh,level:lv};
  }
  return{shape:'zu',level:0};
}

function drawActor(ctx,a,t,base,pickIdx){
  const st=actorState(a,t),mats=actorMats(a,st),rig=rigOf(a);
  for(const id of rig.order){const p=rig.byId[id];const m=M.mul(base,mats[id]);ctx.setTransform(m[0],m[1],m[2],m[3],m[4],m[5]);
    if(pickIdx!==undefined)PICK=`rgb(${(pickIdx+1)*7},${(rig.parts.indexOf(p)+1)*12},200)`;
    ctx.lineJoin='round';ctx.lineCap='round';p.draw(ctx,a.look,st);}
  PICK=null;return{st,mats};
}
/* k: Massstab Bühne -> Pixel; ui: Auswahl und Gelenkpunkte zeigen */
function renderScene(ctx,t,k,ui){
  S.tNow=t;const full=ui&&S.cam,cm=full?M.id():camMat(t),zz=full?1:camState(t).z;RS=k*zz;const base=M.mul([k,0,0,k,0,0],cm);
  ctx.setTransform(base[0],base[1],base[2],base[3],base[4],base[5]);ctx.lineJoin='round';
  (BGS[P.bg.id]||BGS.einfarbig).draw(ctx,P.bg);
  let selInfo=null;
  for(const a of P.actors){const r=drawActor(ctx,a,t,base);if(ui&&a.id===S.sel)selInfo={a,...r};}
  if(ui&&selInfo&&!full)drawSelection(ctx,selInfo,k,cm);
  if(full)drawCamFrame(ctx,t,k);
  ctx.setTransform(1,0,0,1,0,0);ctx.shadowColor='transparent';
}
function jointList(a,mats){const rig=rigOf(a),out=[];for(const p of rig.parts){const m=mats[p.id];const[x,y]=M.ap(m,0,0);out.push({id:p.id,x,y,root:!p.parent});}return out;}
function drawSelection(ctx,{a,mats},k,cm){
  ctx.setTransform(k,0,0,k,0,0);
  const js=jointList(a,mats).map(j=>{const q=M.ap(cm,j.x,j.y);return{...j,x:q[0],y:q[1]};}),showJ=featOn('joints')&&a.kind!=='prop';
  for(const j of js){
    if(!j.root&&!showJ)continue;
    const r=j.root?13:9,on=S.part===j.id;
    ctx.beginPath();ctx.arc(j.x,j.y,r,0,7);ctx.fillStyle=j.root?'#2f6fdf':(on?'#e2373f':'#ffd23f');ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke();
    ctx.lineWidth=1.5;ctx.strokeStyle=OUT;ctx.beginPath();ctx.arc(j.x,j.y,r+2,0,7);ctx.stroke();
    if(j.root){ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(j.x-6,j.y);ctx.lineTo(j.x+6,j.y);ctx.moveTo(j.x,j.y-6);ctx.lineTo(j.x,j.y+6);ctx.stroke();}
  }
}

/* Kamerarahmen: zeigt, welcher Teil der Bühne im Film zu sehen ist */
function camRect(t){const c=camState(t),w=W/c.z,h=H/c.z;return{x:c.x-w/2,y:c.y-h/2,w,h,c};}
function drawCamFrame(ctx,t,k){
  const r=camRect(t);ctx.setTransform(k,0,0,k,0,0);ctx.shadowColor='transparent';
  ctx.fillStyle='rgba(35,28,51,.5)';ctx.beginPath();ctx.rect(0,0,W,H);ctx.rect(r.x,r.y,r.w,r.h);ctx.fill('evenodd');
  ctx.lineWidth=5;ctx.strokeStyle='#ffd23f';ctx.strokeRect(r.x,r.y,r.w,r.h);
  for(const[x,y]of[[r.x,r.y],[r.x+r.w,r.y],[r.x,r.y+r.h],[r.x+r.w,r.y+r.h]]){ctx.fillStyle='#ffd23f';ctx.fillRect(x-13,y-13,26,26);ctx.lineWidth=2.5;ctx.strokeStyle=OUT;ctx.strokeRect(x-13,y-13,26,26);}
  const cx=r.x+r.w/2,cy=r.y+r.h/2;ctx.strokeStyle='#ffd23f';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cx-14,cy);ctx.lineTo(cx+14,cy);ctx.moveTo(cx,cy-14);ctx.lineTo(cx,cy+14);ctx.stroke();
  ctx.font='600 26px Fredoka,sans-serif';const lab='Kamera '+Math.round(r.c.z*100)+' %';const tw=ctx.measureText(lab).width;
  const ly=r.y>44?r.y-12:r.y+r.h+34;ctx.fillStyle='#ffd23f';ctx.fillRect(r.x,ly-26,tw+18,34);ctx.fillStyle=OUT;ctx.fillText(lab,r.x+9,ly);
}
/* Antippen: Szene in Erkennungsfarben auf eine kleine, unsichtbare Fläche malen */
const pickCv=document.createElement('canvas');pickCv.width=W/2;pickCv.height=H/2;
const pickCtx=pickCv.getContext('2d',{willReadFrequently:true});
function pickAt(x,y,t){
  pickCtx.setTransform(1,0,0,1,0,0);pickCtx.clearRect(0,0,W/2,H/2);
  const base=M.mul([0.5,0,0,0.5,0,0],camMat(t));
  P.actors.slice(0,36).forEach((a,i)=>drawActor(pickCtx,a,t,base,i));
  pickCtx.setTransform(1,0,0,1,0,0);
  const d=pickCtx.getImageData(Math.round(x/2),Math.round(y/2),1,1).data;
  if(d[3]<250||Math.abs(d[2]-200)>6)return null; /* Kanten können leicht abweichen, darum runden */
  const a=P.actors[Math.round(d[0]/7)-1];if(!a)return null;const p=rigOf(a).parts[Math.round(d[1]/12)-1];
  return p?{a,part:p.id}:null;
}
