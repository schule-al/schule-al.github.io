/* =====================================================================
   Figuren, Dinge und Orte – alles flach wie ausgeschnittenes Papier
   ===================================================================== */
const OUT='#2b2335';
let PICK=null;      /* beim Antippen: alles in einer Erkennungsfarbe malen */
let RS=1;           /* Massstab Bühne -> Bildschirm (für Schatten) */
const G={
  fill(ctx,p,c,lw=3){ctx.fillStyle=PICK||c;ctx.fill(p);if(lw){ctx.lineWidth=PICK?lw+10:lw;ctx.strokeStyle=PICK||OUT;ctx.stroke(p);}},
  line(ctx,p,c=OUT,lw=3){if(PICK)return;ctx.lineWidth=lw;ctx.strokeStyle=c;ctx.lineCap='round';ctx.stroke(p);},
  dot(ctx,x,y,r,c){if(PICK)return;ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();},
  ell(x,y,rx,ry,r=0){const p=new Path2D();p.ellipse(x,y,Math.abs(rx),Math.abs(ry),r,0,Math.PI*2);return p;},
  rr(x,y,w,h,r){const p=new Path2D();p.roundRect(x,y,w,h,r);return p;},
  cap(len,w){const p=new Path2D();p.roundRect(-w/2,-w/2,w,len+w,w/2);return p;},
  poly(pts){const p=new Path2D();pts.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));p.closePath();return p;},
  shadow(ctx,on){if(PICK||!on){ctx.shadowColor='transparent';return;}ctx.shadowColor='rgba(35,28,51,.22)';ctx.shadowOffsetX=2.5*RS;ctx.shadowOffsetY=3*RS;ctx.shadowBlur=1.5*RS;}
};

/* ---------- Gesicht ---------- */
function drawBrows(ctx,ex,ey,k,sep,expr){
  if(expr==='neutral'||PICK)return;
  const p=new Path2D();
  for(const s of[-1,1]){const x=ex+s*sep,y=ey;
    if(expr==='wuetend'){p.moveTo(x-s*10*k,y-24*k);p.lineTo(x+s*8*k,y-15*k);}            /* innen tief */
    else if(expr==='traurig'){p.moveTo(x-s*10*k,y-16*k);p.lineTo(x+s*8*k,y-24*k);}        /* innen hoch */
    else if(expr==='froh'){p.moveTo(x-9*k,y-20*k);p.quadraticCurveTo(x,y-27*k,x+9*k,y-20*k);}
    else if(expr==='erstaunt'){p.moveTo(x-9*k,y-27*k);p.quadraticCurveTo(x,y-34*k,x+9*k,y-27*k);}
  }
  G.line(ctx,p,OUT,3.2*Math.max(k,.7));
}
function drawMouth(ctx,mx,my,k,shape,expr){
  if(PICK)return;
  const dark='#3a1d26';
  if(shape==='zu'||!shape){
    const p=new Path2D();
    if(expr==='froh'){p.moveTo(mx-13*k,my-3*k);p.quadraticCurveTo(mx,my+11*k,mx+13*k,my-3*k);}
    else if(expr==='traurig'){p.moveTo(mx-11*k,my+5*k);p.quadraticCurveTo(mx,my-6*k,mx+11*k,my+5*k);}
    else if(expr==='wuetend'){p.moveTo(mx-11*k,my+2*k);p.lineTo(mx+11*k,my);}
    else if(expr==='erstaunt'){G.fill(ctx,G.ell(mx,my+2*k,5*k,6.5*k),dark,2);return;}
    else{p.moveTo(mx-9*k,my);p.quadraticCurveTo(mx,my+4*k,mx+9*k,my);}
    G.line(ctx,p,OUT,3*Math.max(k,.7));return;
  }
  if(shape==='mbp'){const p=new Path2D();p.moveTo(mx-10*k,my+1*k);p.lineTo(mx+10*k,my+1*k);G.line(ctx,p,OUT,4.2*Math.max(k,.7));return;}
  if(shape==='klein'){G.fill(ctx,G.ell(mx,my+2*k,8*k,4.5*k),dark,2.4*Math.max(k,.7));return;}
  if(shape==='rund'){G.fill(ctx,G.ell(mx,my+3*k,6.5*k,8*k),dark,2.4*Math.max(k,.7));return;}
  if(shape==='breit'){const p=G.rr(mx-13*k,my-3*k,26*k,11*k,5*k);G.fill(ctx,p,dark,2.4*Math.max(k,.7));
    ctx.save();ctx.clip(p);ctx.fillStyle='#fff';ctx.fillRect(mx-13*k,my-3*k,26*k,3.6*k);ctx.restore();return;}
  if(shape==='offen'){const p=new Path2D();p.ellipse(mx,my+4*k,11*k,12*k,0,0,Math.PI*2);G.fill(ctx,p,dark,2.4*Math.max(k,.7));
    ctx.save();ctx.clip(p);ctx.fillStyle='#e0606f';ctx.beginPath();ctx.ellipse(mx,my+15*k,9*k,6*k,0,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(mx-11*k,my-8*k,22*k,4*k);ctx.restore();}
}
/* fx,fy: Mitte zwischen den Augen; k: Grösse; sep: Abstand Augenmitte */
function drawFace(ctx,L,st,fx,fy,k,sep,erx,ery,mouthDy){
  const ex=st.ex||'neutral',big=ex==='erstaunt'?1.12:1;
  if(!PICK){
    for(const s of[-1,1]){const x=fx+s*sep;
      if(st.blink){const p=new Path2D();p.moveTo(x-erx*0.9,fy+1);p.quadraticCurveTo(x,fy+ery*0.45,x+erx*0.9,fy+1);G.line(ctx,p,OUT,2.6*Math.max(k,.7));}
      else{G.fill(ctx,G.ell(x,fy,erx*big,ery*big),'#fff',2.4*Math.max(k,.7));
        const pr=Math.max(2.2,3.4*k*(ex==='erstaunt'?.8:1));G.dot(ctx,x+erx*0.32,fy+ery*0.12,pr,'#151018');}
    }
    if(L.extra&&L.extra.brille){const p=new Path2D();for(const s of[-1,1]){p.moveTo(fx+s*sep+erx*1.45,fy);p.ellipse(fx+s*sep,fy,erx*1.45,ery*1.2,0,0,Math.PI*2);}
      p.moveTo(fx-sep+erx*1.45,fy);p.lineTo(fx+sep-erx*1.45,fy);G.line(ctx,p,'#2b2335',3*Math.max(k,.7));}
    drawBrows(ctx,fx,fy,k,sep,ex);
  }
}

/* ---------- Haare und Kopfbedeckungen (Kopf-Box: cx,cy,rx,ry) ---------- */
function hairBack(ctx,L,cx,cy,rx,ry){
  const c=L.hairC||'#3b2a1a';
  if(L.hair==='lang')G.fill(ctx,G.rr(cx-rx*1.1,cy-ry*0.92,rx*2.2,ry*2.05,rx*0.62),shade(c,-0.08),3);
  if(L.hair==='zoepfe'){for(const s of[-1,1]){ctx.save();ctx.translate(cx+s*rx*0.98,cy+ry*0.05);ctx.rotate(s*0.18);G.fill(ctx,G.cap(ry*1.05,rx*0.36),c,3);G.fill(ctx,G.ell(0,ry*1.12,rx*0.16,rx*0.12),'#e2373f',2.5);ctx.restore();}}
  if(L.hair==='dutt')G.fill(ctx,G.ell(cx,cy-ry*1.02,rx*0.4,ry*0.36),c,3);
}
function hairFront(ctx,L,cx,cy,rx,ry){
  const c=L.hairC||'#3b2a1a',h=L.hair;
  if(!h||h==='keine')return;
  if(h==='glatze'){for(const s of[-1,1])G.fill(ctx,G.ell(cx+s*rx*0.96,cy-ry*0.05,rx*0.16,ry*0.26),c,2.5);return;}
  if(h==='locken'){for(let a=188;a<=352;a+=23){const r=a*Math.PI/180;G.fill(ctx,G.ell(cx+Math.cos(r)*rx*0.92,cy-ry*0.1+Math.sin(r)*ry*0.92,rx*0.3,ry*0.3),c,2.6);}
    const p=new Path2D();p.ellipse(cx,cy-ry*0.12,rx*0.95,ry*0.9,0,Math.PI,2*Math.PI);p.closePath();ctx.fillStyle=PICK||c;ctx.fill(p);return;}
  const p=new Path2D();
  p.moveTo(cx-rx*1.03,cy-ry*0.02);
  p.ellipse(cx,cy-ry*0.08,rx*1.04,ry*0.99,0,Math.PI,2*Math.PI);
  if(h==='kurz'||h==='igel'){p.lineTo(cx+rx*0.92,cy-ry*0.36);const n=6;for(let i=1;i<=n;i++){const x=cx+rx*0.92-(rx*1.9)*i/n;p.lineTo(x+rx*0.16,cy-ry*(i%2?0.5:0.36));p.lineTo(x,cy-ry*0.36);}}
  else{p.quadraticCurveTo(cx+rx*0.6,cy-ry*0.62,cx-rx*0.1,cy-ry*0.5);p.quadraticCurveTo(cx-rx*0.6,cy-ry*0.4,cx-rx*1.03,cy-ry*0.02);}
  p.closePath();G.fill(ctx,p,c,3);
  if(h==='igel'){for(let i=0;i<7;i++){const a=(200+i*23)*Math.PI/180,x=cx+Math.cos(a)*rx*0.98,y=cy-ry*0.08+Math.sin(a)*ry*0.98;
    G.fill(ctx,G.poly([[x-rx*0.13,y+ry*0.06],[x+Math.cos(a)*rx*0.3,y+Math.sin(a)*ry*0.34],[x+rx*0.13,y+ry*0.06]]),c,2.5);}}
}
function drawHat(ctx,L,cx,cy,rx,ry){
  const t=L.hat,c=L.hatC||'#2f6fdf';if(!t||t==='keine')return;
  if(t==='muetze'){G.fill(ctx,G.ell(cx,cy-ry*1.08,rx*0.22,rx*0.22),L.hatC2||shade(c,0.55),3);
    const p=new Path2D();p.ellipse(cx,cy-ry*0.22,rx*1.05,ry*0.86,0,Math.PI,2*Math.PI);p.closePath();G.fill(ctx,p,c,3);
    G.fill(ctx,G.rr(cx-rx*1.08,cy-ry*0.34,rx*2.16,ry*0.25,ry*0.12),shade(c,-0.18),3);}
  else if(t==='cap'){const p=new Path2D();p.ellipse(cx,cy-ry*0.3,rx*1.0,ry*0.78,0,Math.PI,2*Math.PI);p.closePath();G.fill(ctx,p,c,3);
    G.fill(ctx,G.ell(cx+rx*0.82,cy-ry*0.32,rx*0.62,ry*0.11),shade(c,-0.2),3);G.dot(ctx,cx,cy-ry*1.06,rx*0.07,shade(c,-0.3));}
  else if(t==='hut'){G.fill(ctx,G.rr(cx-rx*0.64,cy-ry*1.42,rx*1.28,ry*1.0,rx*0.14),c,3);G.fill(ctx,G.rr(cx-rx*0.64,cy-ry*0.7,rx*1.28,ry*0.18,2),shade(c,-0.35),0);
    G.fill(ctx,G.ell(cx,cy-ry*0.48,rx*1.4,ry*0.16),c,3);}
  else if(t==='krone'){const b=cy-ry*0.5,tp=cy-ry*1.25,pts=[[cx-rx*0.78,b]];for(let i=0;i<=4;i++){const x=cx-rx*0.78+rx*1.56*i/4;pts.push([x,i%2?tp+ry*0.22:tp]);if(i<4)pts.push([x+rx*0.39,b-ry*0.25]);}pts.push([cx+rx*0.78,b]);
    G.fill(ctx,G.poly(pts),'#f2c230',3);G.dot(ctx,cx,b-ry*0.15,rx*0.08,'#e2373f');}
  else if(t==='stirnband'){ctx.save();const hp=G.ell(cx,cy,rx,ry);ctx.clip(hp);G.fill(ctx,G.rr(cx-rx*1.1,cy-ry*0.62,rx*2.2,ry*0.2,2),c,0);ctx.restore();
    const p=new Path2D();p.moveTo(cx-rx*0.99,cy-ry*0.62);p.lineTo(cx+rx*0.99,cy-ry*0.62);p.moveTo(cx-rx*0.99,cy-ry*0.42);p.lineTo(cx+rx*0.99,cy-ry*0.42);G.line(ctx,p,OUT,2.4);}
}
function headShape(L,cx,cy,rx,ry){
  if(L.head==='eckig'||L.spec==='roboter')return G.rr(cx-rx,cy-ry,rx*2,ry*2,rx*0.38);
  return G.ell(cx,cy,rx,ry);
}
function earsBack(ctx,L,cx,cy,rx,ry){
  const c=L.skin,s=L.spec;
  if(s==='katze')for(const d of[-1,1])G.fill(ctx,G.poly([[cx+d*rx*0.85,cy-ry*0.4],[cx+d*rx*0.75,cy-ry*1.25],[cx+d*rx*0.2,cy-ry*0.85]]),c,3);
  if(s==='baer')for(const d of[-1,1])G.fill(ctx,G.ell(cx+d*rx*0.72,cy-ry*0.78,rx*0.3,rx*0.3),c,3);
  if(s==='monster')for(const d of[-1,1])G.fill(ctx,G.poly([[cx+d*rx*0.55,cy-ry*0.7],[cx+d*rx*0.95,cy-ry*1.35],[cx+d*rx*0.25,cy-ry*0.9]]),'#fff5d6',3);
  if(s==='roboter'){const p=new Path2D();p.moveTo(cx,cy-ry);p.lineTo(cx,cy-ry*1.35);G.line(ctx,p,OUT,4);G.fill(ctx,G.ell(cx,cy-ry*1.38,rx*0.12,rx*0.12),'#e2373f',3);}
  if(s==='aussen'){for(const d of[-1,1]){const p=new Path2D();p.moveTo(cx+d*rx*0.3,cy-ry*0.9);p.lineTo(cx+d*rx*0.55,cy-ry*1.45);G.line(ctx,p,OUT,4);G.fill(ctx,G.ell(cx+d*rx*0.56,cy-ry*1.5,rx*0.11,rx*0.11),'#ffd23f',3);}}
}
function earsFront(ctx,L,cx,cy,rx,ry){
  if(L.spec==='hund')for(const d of[-1,1]){ctx.save();ctx.translate(cx+d*rx*0.92,cy-ry*0.45);ctx.rotate(d*0.25);G.fill(ctx,G.ell(0,ry*0.35,rx*0.26,ry*0.5),shade(L.skin,-0.25),3);ctx.restore();}
  if(L.spec==='katze'&&!PICK){const p=new Path2D();for(const d of[-1,1]){p.moveTo(cx+d*rx*0.25,cy+ry*0.32);p.lineTo(cx+d*rx*0.75,cy+ry*0.22);p.moveTo(cx+d*rx*0.25,cy+ry*0.4);p.lineTo(cx+d*rx*0.75,cy+ry*0.45);}G.line(ctx,p,OUT,2);}
}
/* Kopf allgemein: hb = {cx,cy,rx,ry}, face = {k,sep,erx,ery,dy,mdy} */
function drawHead(ctx,L,st,hb,fc){
  const{cx,cy,rx,ry}=hb;
  hairBack(ctx,L,cx,cy,rx,ry);earsBack(ctx,L,cx,cy,rx,ry);
  G.shadow(ctx,true);G.fill(ctx,headShape(L,cx,cy,rx,ry),L.skin,3);G.shadow(ctx,false);
  if(L.spec==='roboter'&&!PICK)G.fill(ctx,G.rr(cx-rx*0.75,cy-ry*0.45,rx*1.5,ry*0.75,rx*0.18),'#d8e2ee',2.5);
  const fy=cy+fc.dy,mx=cx+fc.k*4,my=fy+fc.mdy;
  if((L.spec==='hund'||L.spec==='baer')&&!PICK){G.fill(ctx,G.ell(cx+fc.k*4,my+fc.k*2,rx*0.38,ry*0.3),shade(L.skin,0.35),2.5);G.fill(ctx,G.ell(cx+fc.k*4,my-ry*0.14,rx*0.12,ry*0.08),'#2b2335',0);}
  if(L.extra&&L.extra.sommersprossen&&!PICK){for(const d of[-1,1])for(let i=0;i<3;i++)G.dot(ctx,cx+d*(rx*0.42+i*rx*0.08),fy+ry*0.28+(i%2)*ry*0.06,Math.max(1.4,rx*0.025),shade(L.skin,-0.3));}
  if(L.extra&&L.extra.bart){const p=new Path2D();p.moveTo(cx-rx*0.62,fy+ry*0.32);p.quadraticCurveTo(cx-rx*0.5,cy+ry*1.05,cx+fc.k*4,cy+ry*1.08);p.quadraticCurveTo(cx+rx*0.5,cy+ry*1.05,cx+rx*0.62,fy+ry*0.32);
    p.quadraticCurveTo(cx+fc.k*4,my+ry*0.32,cx-rx*0.62,fy+ry*0.32);G.fill(ctx,p,L.hairC||'#3b2a1a',2.5);
    if(!PICK)G.fill(ctx,G.ell(mx,my+fc.k*3,fc.k*15,fc.k*10),L.skin,0);}
  drawFace(ctx,L,st,cx+fc.k*2,fy,fc.k,fc.sep,fc.erx,fc.ery);
  drawMouth(ctx,mx,my,fc.k,st.mouth,st.ex||'neutral');
  earsFront(ctx,L,cx,cy,rx,ry);
  hairFront(ctx,L,cx,cy,rx,ry);
  drawHat(ctx,L,cx,cy,rx,ry);
}
function isAnimal(L){return['katze','hund','baer'].includes(L.spec);}

/* ---------- Gerüste (Rigs). Gelenk jedes Teils liegt bei (0,0) ---------- */
const RIGS={
  einfach:{root:'koerper',parts:[
    {id:'koerper',label:'Körper',draw(ctx,L){
      if(isAnimal(L)){const p=new Path2D();p.moveTo(-40,-30);p.bezierCurveTo(-90,-40,-96,-100,-70,-110);G.line(ctx,p,OUT,13);G.line(ctx,p,shade(L.skin,-0.1),8);}
      const p=new Path2D();p.moveTo(-34,-86);p.bezierCurveTo(-46,-70,-50,-30,-48,-14);p.lineTo(48,-14);p.bezierCurveTo(50,-30,46,-70,34,-86);p.quadraticCurveTo(0,-94,-34,-86);p.closePath();
      G.shadow(ctx,true);G.fill(ctx,p,L.topC||L.skin,3);G.shadow(ctx,false);
      if(isAnimal(L)||L.spec==='monster'){if(!PICK)G.fill(ctx,G.ell(0,-44,24,30),shade(L.topC||L.skin,0.35),0);}
      else if(L.spec!=='roboter'){const z=new Path2D();z.moveTo(0,-82);z.lineTo(0,-18);G.line(ctx,z,shade(L.topC,-0.35),2.5);}
      else if(!PICK){G.fill(ctx,G.rr(-22,-66,44,30,6),'#d8e2ee',2.5);G.dot(ctx,-10,-51,4,'#e2373f');G.dot(ctx,4,-51,4,'#16935f');}
      if(L.bottom==='rock')G.fill(ctx,G.poly([[-47,-22],[47,-22],[58,8],[-58,8]]),L.botC,3);
      else if(L.bottom!=='keine')G.fill(ctx,G.rr(-49,-20,98,22,7),L.botC,3);
    }},
    {id:'kopf',label:'Kopf',parent:'koerper',jx:0,jy:-80,draw(ctx,L,st){
      drawHead(ctx,L,st,{cx:0,cy:-46,rx:L.head==='oval'?52:60,ry:L.head==='oval'?58:53},{k:1,sep:13,erx:13,ery:15,dy:-6,mdy:30});}},
    {id:'armL',label:'Arm links',parent:'koerper',jx:-40,jy:-70,rest:0.28,draw(ctx,L){
      G.fill(ctx,G.cap(36,20),L.topC||L.skin,3);G.fill(ctx,G.ell(0,46,12,12),isAnimal(L)?shade(L.skin,-0.1):L.skin,3);G.fill(ctx,G.ell(8,40,5,6),isAnimal(L)?shade(L.skin,-0.1):L.skin,2.4);}},
    {id:'armR',label:'Arm rechts',parent:'koerper',jx:40,jy:-70,rest:-0.28,draw(ctx,L){
      G.fill(ctx,G.cap(36,20),L.topC||L.skin,3);G.fill(ctx,G.ell(0,46,12,12),isAnimal(L)?shade(L.skin,-0.1):L.skin,3);G.fill(ctx,G.ell(-8,40,5,6),isAnimal(L)?shade(L.skin,-0.1):L.skin,2.4);}},
    {id:'fussL',label:'Fuss links',parent:'koerper',jx:-22,jy:-4,draw(ctx,L){G.fill(ctx,G.ell(-6,8,22,10),L.shoeC||shade(L.skin,-0.2),3);}},
    {id:'fussR',label:'Fuss rechts',parent:'koerper',jx:22,jy:-4,draw(ctx,L){G.fill(ctx,G.ell(6,8,22,10),L.shoeC||shade(L.skin,-0.2),3);}}
  ],order:['fussL','fussR','koerper','kopf','armL','armR'],h:200},

  voll:{root:'huefte',parts:[
    {id:'huefte',label:'Hüfte',draw(ctx,L){
      if(L.bottom==='rock'){G.shadow(ctx,true);G.fill(ctx,G.poly([[-30,-12],[30,-12],[46,42],[-46,42]]),L.botC,3);G.shadow(ctx,false);}
      else G.fill(ctx,G.rr(-31,-12,62,36,14),L.botC,3);}},
    {id:'torso',label:'Oberkörper',parent:'huefte',jx:0,jy:-4,draw(ctx,L){
      G.shadow(ctx,true);G.fill(ctx,G.rr(-32,-114,64,120,24),L.topC,3);G.shadow(ctx,false);
      if(!PICK){const p=new Path2D();p.moveTo(-10,-110);p.quadraticCurveTo(0,-98,10,-110);G.line(ctx,p,shade(L.topC,-0.35),2.5);}}},
    {id:'kopf',label:'Kopf',parent:'torso',jx:0,jy:-108,draw(ctx,L,st){
      G.fill(ctx,G.rr(-8,-16,16,24,6),L.skin,3);
      drawHead(ctx,L,st,{cx:0,cy:-48,rx:L.head==='oval'?30:34,ry:L.head==='oval'?42:38},{k:0.6,sep:11,erx:7.5,ery:9,dy:-4,mdy:20});}},
    {id:'oberarmL',label:'Oberarm links',parent:'torso',jx:-28,jy:-98,rest:0.12,draw(ctx,L){G.fill(ctx,G.cap(46,21),L.topC,3);}},
    {id:'unterarmL',label:'Unterarm links',parent:'oberarmL',jx:0,jy:48,draw(ctx,L){G.fill(ctx,G.cap(40,16),L.sleeve==='lang'?L.topC:L.skin,3);}},
    {id:'handL',label:'Hand links',parent:'unterarmL',jx:0,jy:42,draw(ctx,L){G.fill(ctx,G.ell(0,7,10,11),L.skin,3);}},
    {id:'oberarmR',label:'Oberarm rechts',parent:'torso',jx:28,jy:-98,rest:-0.12,draw(ctx,L){G.fill(ctx,G.cap(46,21),L.topC,3);}},
    {id:'unterarmR',label:'Unterarm rechts',parent:'oberarmR',jx:0,jy:48,draw(ctx,L){G.fill(ctx,G.cap(40,16),L.sleeve==='lang'?L.topC:L.skin,3);}},
    {id:'handR',label:'Hand rechts',parent:'unterarmR',jx:0,jy:42,draw(ctx,L){G.fill(ctx,G.ell(0,7,10,11),L.skin,3);}},
    {id:'oberschenkelL',label:'Oberschenkel links',parent:'huefte',jx:-15,jy:16,draw(ctx,L){G.fill(ctx,G.cap(58,24),L.bottom==='rock'?L.skin:L.botC,3);}},
    {id:'unterschenkelL',label:'Unterschenkel links',parent:'oberschenkelL',jx:0,jy:60,draw(ctx,L){G.fill(ctx,G.cap(54,20),L.bottom==='rock'?L.skin:L.botC,3);}},
    {id:'fussL',label:'Fuss links',parent:'unterschenkelL',jx:0,jy:56,draw(ctx,L){G.fill(ctx,G.ell(-8,6,18,9),L.shoeC||'#2b2335',3);}},
    {id:'oberschenkelR',label:'Oberschenkel rechts',parent:'huefte',jx:15,jy:16,draw(ctx,L){G.fill(ctx,G.cap(58,24),L.bottom==='rock'?L.skin:L.botC,3);}},
    {id:'unterschenkelR',label:'Unterschenkel rechts',parent:'oberschenkelR',jx:0,jy:60,draw(ctx,L){G.fill(ctx,G.cap(54,20),L.bottom==='rock'?L.skin:L.botC,3);}},
    {id:'fussR',label:'Fuss rechts',parent:'unterschenkelR',jx:0,jy:56,draw(ctx,L){G.fill(ctx,G.ell(8,6,18,9),L.shoeC||'#2b2335',3);}}
  ],order:['oberschenkelL','unterschenkelL','fussL','oberschenkelR','unterschenkelR','fussR','huefte','torso','kopf','oberarmL','unterarmL','handL','oberarmR','unterarmR','handR'],h:330},

  ding:{root:'ding',parts:[{id:'ding',label:'Ding',draw(ctx,L){PROPS[L.prop].draw(ctx,L);}}],order:['ding'],h:120}
};
for(const r of Object.values(RIGS)){r.byId={};r.parts.forEach(p=>r.byId[p.id]=p);}

/* ---------- Dinge (Ursprung = Bodenpunkt, ausser Himmelsdinge) ---------- */
const PROPS={
  ball:{name:'Ball',draw(ctx){G.shadow(ctx,true);G.fill(ctx,G.ell(0,-26,26,26),'#e2373f',3);G.shadow(ctx,false);const p=new Path2D();p.moveTo(-24,-34);p.quadraticCurveTo(0,-18,24,-34);G.line(ctx,p,'#fff',4);}},
  fussball:{name:'Fussball',draw(ctx){G.shadow(ctx,true);G.fill(ctx,G.ell(0,-24,24,24),'#fff',3);G.shadow(ctx,false);G.fill(ctx,G.poly([[0,-33],[8,-27],[5,-18],[-5,-18],[-8,-27]]),'#2b2335',0);
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5-Math.PI/2;G.dot(ctx,Math.cos(a)*19,-24+Math.sin(a)*19,4.5,'#2b2335');}}},
  baum:{name:'Baum',draw(ctx){G.fill(ctx,G.rr(-14,-120,28,122,6),'#8a5a3b',3);G.shadow(ctx,true);
    [[0,-170,62,52],[-44,-138,40,36],[44,-138,40,36],[0,-122,50,32]].forEach(c=>G.fill(ctx,G.ell(c[0],c[1],c[2],c[3]),'#3fa34d',3));G.shadow(ctx,false);
    if(!PICK)[[-20,-176],[24,-160],[-36,-136],[30,-128]].forEach(c=>G.dot(ctx,c[0],c[1],6,'#e2373f'));}},
  blume:{name:'Blume',draw(ctx){const p=new Path2D();p.moveTo(0,0);p.quadraticCurveTo(6,-30,0,-60);G.line(ctx,p,'#2f8a3c',5);G.fill(ctx,G.ell(10,-30,12,6,-0.6),'#3fa34d',2.5);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;G.fill(ctx,G.ell(Math.cos(a)*12,-62+Math.sin(a)*12,9,9),'#e2477a',2.5);}G.fill(ctx,G.ell(0,-62,8,8),'#ffd23f',2.5);}},
  stuhl:{name:'Stuhl',draw(ctx){G.fill(ctx,G.rr(-34,-120,10,120,3),'#b07a45',3);G.fill(ctx,G.rr(24,-56,10,56,3),'#b07a45',3);G.fill(ctx,G.rr(-34,-120,10,10,3),'#b07a45',0);
    G.fill(ctx,G.rr(-30,-64,66,12,4),'#c98b52',3);G.fill(ctx,G.rr(-26,-56,8,56,3),'#b07a45',3);G.fill(ctx,G.rr(-34,-122,12,62,4),'#c98b52',3);}},
  tisch:{name:'Tisch',draw(ctx){G.fill(ctx,G.rr(-80,-90,12,90,3),'#9b6a3d',3);G.fill(ctx,G.rr(68,-90,12,90,3),'#9b6a3d',3);G.shadow(ctx,true);G.fill(ctx,G.rr(-92,-100,184,16,5),'#c98b52',3);G.shadow(ctx,false);}},
  sonne:{name:'Sonne',draw(ctx){if(!PICK){const p=new Path2D();for(let i=0;i<12;i++){const a=i*Math.PI/6;p.moveTo(Math.cos(a)*54,Math.sin(a)*54);p.lineTo(Math.cos(a)*72,Math.sin(a)*72);}G.line(ctx,p,'#f29d12',7);}
    G.fill(ctx,G.ell(0,0,44,44),'#ffd23f',3);}},
  wolke:{name:'Wolke',draw(ctx){G.shadow(ctx,true);[[-40,6,34,26],[0,-10,42,34],[42,6,32,24],[0,14,56,20]].forEach(c=>G.fill(ctx,G.ell(c[0],c[1],c[2],c[3]),'#fff',3));G.shadow(ctx,false);
    const p=new Path2D();p.ellipse(0,8,70,22,0,0,7);ctx.fillStyle=PICK||'#fff';ctx.fill(p);}},
  auto:{name:'Auto',draw(ctx){G.shadow(ctx,true);G.fill(ctx,G.rr(-100,-62,200,46,14),'#2f6fdf',3);G.shadow(ctx,false);G.fill(ctx,G.poly([[-56,-60],[-36,-100],[40,-100],[64,-60]]),'#2f6fdf',3);
    G.fill(ctx,G.poly([[-46,-62],[-31,-92],[-4,-92],[-4,-62]]),'#cfe6ff',2.5);G.fill(ctx,G.poly([[4,-62],[4,-92],[35,-92],[52,-62]]),'#cfe6ff',2.5);
    for(const x of[-58,58]){G.fill(ctx,G.ell(x,-16,20,20),'#2b2335',3);G.fill(ctx,G.ell(x,-16,8,8),'#aab4c3',0);}G.fill(ctx,G.ell(94,-46,6,5),'#ffd23f',2);}},
  velo:{name:'Velo',draw(ctx){const p=new Path2D();p.moveTo(-50,-26);p.lineTo(-10,-26);p.lineTo(-28,-70);p.lineTo(22,-70);p.lineTo(50,-26);p.moveTo(-10,-26);p.lineTo(22,-70);p.moveTo(-28,-70);p.lineTo(-34,-84);p.moveTo(22,-70);p.lineTo(18,-88);p.lineTo(32,-92);
    if(!PICK){G.line(ctx,p,OUT,9);G.line(ctx,p,'#e2373f',5);}else{ctx.lineWidth=14;ctx.strokeStyle=PICK;ctx.stroke(p);}
    for(const x of[-50,50]){const w=G.ell(x,-26,26,26);if(PICK){ctx.lineWidth=14;ctx.strokeStyle=PICK;ctx.stroke(w);}else{G.line(ctx,w,OUT,6);G.line(ctx,w,'#555',3);}}G.fill(ctx,G.rr(-44,-90,22,8,4),'#2b2335',2);}},
  haus:{name:'Haus',draw(ctx){G.shadow(ctx,true);G.fill(ctx,G.rr(-90,-150,180,150,4),'#f6e7c8',3);G.shadow(ctx,false);G.fill(ctx,G.poly([[-108,-146],[0,-230],[108,-146]]),'#c0392b',3);
    G.fill(ctx,G.rr(-20,-70,40,70,4),'#8a5a3b',3);for(const x of[-62,30])G.fill(ctx,G.rr(x,-120,34,34,3),'#cfe6ff',3);}},
  buch:{name:'Buch',draw(ctx){G.fill(ctx,G.poly([[-36,-6],[0,0],[0,-44],[-36,-50]]),'#fff',3);G.fill(ctx,G.poly([[36,-6],[0,0],[0,-44],[36,-50]]),'#fff',3);
    G.fill(ctx,G.poly([[-40,-2],[0,4],[40,-2],[40,2],[0,8],[-40,2]]),'#7c4ddb',2.5);if(!PICK){const p=new Path2D();for(let i=0;i<4;i++){p.moveTo(-30,-38+i*8);p.lineTo(-6,-34+i*8);p.moveTo(6,-34+i*8);p.lineTo(30,-38+i*8);}G.line(ctx,p,'#b9b2c8',2);}}},
  kuchen:{name:'Kuchen',draw(ctx){G.shadow(ctx,true);G.fill(ctx,G.rr(-60,-56,120,56,10),'#f6c9d6',3);G.shadow(ctx,false);G.fill(ctx,G.rr(-60,-58,120,16,8),'#fff',3);
    for(const x of[-30,0,30]){G.fill(ctx,G.rr(x-4,-86,8,30,3),'#2f6fdf',2);G.fill(ctx,G.ell(x,-92,5,8),'#ffd23f',2);}}},
  stern:{name:'Stern',draw(ctx){const pts=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?18:42;pts.push([Math.cos(a)*r,Math.sin(a)*r]);}G.shadow(ctx,true);G.fill(ctx,G.poly(pts),'#ffd23f',3);G.shadow(ctx,false);}},
  herz:{name:'Herz',draw(ctx){const p=new Path2D();p.moveTo(0,10);p.bezierCurveTo(-60,-24,-34,-70,0,-40);p.bezierCurveTo(34,-70,60,-24,0,10);p.closePath();G.shadow(ctx,true);G.fill(ctx,p,'#e2373f',3);G.shadow(ctx,false);}}
};

/* ---------- Orte (Hintergründe) ---------- */
function paperGrain(ctx,seed){if(PICK)return;const r=rng(seed);ctx.fillStyle='rgba(35,28,51,.035)';for(let i=0;i<500;i++){ctx.fillRect(r()*W,r()*H,2+r()*3,1+r()*2);}}
const BGS={
  einfarbig:{name:'Einfarbig',draw(ctx,o){ctx.fillStyle=o.color||'#cfe6ff';ctx.fillRect(0,0,W,H);paperGrain(ctx,1);}},
  schulzimmer:{name:'Schulzimmer',draw(ctx){ctx.fillStyle='#f3e3c3';ctx.fillRect(0,0,W,H);ctx.fillStyle='#b98a5a';ctx.fillRect(0,540,W,180);ctx.fillStyle='#a57548';for(let x=0;x<W;x+=90)ctx.fillRect(x,540,3,180);
    G.fill(ctx,G.rr(330,90,620,280,10),'#7a4f2a',4);G.fill(ctx,G.rr(350,108,580,244,6),'#2f6b4f',3);
    ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(400,170);ctx.lineTo(470,170);ctx.moveTo(400,210);ctx.lineTo(520,210);ctx.moveTo(400,250);ctx.lineTo(450,250);ctx.stroke();
    ctx.font='600 46px Fredoka,sans-serif';ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillText('2 + 3 = 5',620,240);
    G.fill(ctx,G.rr(60,110,200,240,6),'#fff',4);G.fill(ctx,G.rr(74,124,172,212,4),'#bfe3ff',3);ctx.fillStyle='#fff';ctx.fillRect(158,124,4,212);ctx.fillRect(74,228,172,4);
    G.fill(ctx,G.ell(1110,130,52,52),'#fff',4);ctx.strokeStyle=OUT;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(1110,130);ctx.lineTo(1110,98);ctx.moveTo(1110,130);ctx.lineTo(1134,140);ctx.stroke();
    ctx.fillStyle='#e9d2a8';ctx.fillRect(0,520,W,20);paperGrain(ctx,2);}},
  pausenplatz:{name:'Pausenplatz',draw(ctx){ctx.fillStyle='#9fd3f5';ctx.fillRect(0,0,W,H);
    G.fill(ctx,G.rr(140,120,700,360,4),'#f0c98a',4);G.fill(ctx,G.poly([[120,128],[490,40],[860,128]]),'#b9483a',4);
    for(let r=0;r<2;r++)for(let c=0;c<6;c++)G.fill(ctx,G.rr(180+c*108,170+r*120,70,70,4),'#cfe6ff',3);G.fill(ctx,G.rr(450,400,80,80,4),'#7a4f2a',3);
    ctx.fillStyle='#8b8f99';ctx.fillRect(0,480,W,240);ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(640,640,160,50,0,0,7);ctx.stroke();
    G.fill(ctx,G.rr(1040,300,16,190,4),'#5d6470',3);G.fill(ctx,G.rr(990,270,110,70,6),'#fff',3);G.fill(ctx,G.rr(1012,330,66,8,3),'#e2373f',2);
    G.fill(ctx,G.ell(1180,420,80,90),'#3fa34d',4);G.fill(ctx,G.rr(1170,450,20,40,4),'#8a5a3b',3);paperGrain(ctx,3);}},
  wald:{name:'Wald',draw(ctx){ctx.fillStyle='#bfe6ff';ctx.fillRect(0,0,W,H);G.fill(ctx,G.ell(1080,110,52,52),'#ffd23f',0);
    ctx.fillStyle='#7cc36a';ctx.beginPath();ctx.ellipse(300,560,560,190,0,0,7);ctx.ellipse(1000,580,520,200,0,0,7);ctx.fill();ctx.fillStyle='#5aa64e';ctx.fillRect(0,560,W,160);
    const r=rng(7);for(let i=0;i<9;i++){const x=40+i*150+r()*40,y=380+r()*80,s=0.7+r()*0.5;G.fill(ctx,G.rr(x-10*s,y,20*s,190*s,4),'#7a4f2a',3);
      G.fill(ctx,G.poly([[x,y-150*s],[x-70*s,y+20*s],[x+70*s,y+20*s]]),i%2?'#2f8a3c':'#3fa34d',3);G.fill(ctx,G.poly([[x,y-210*s],[x-55*s,y-70*s],[x+55*s,y-70*s]]),i%2?'#2f8a3c':'#3fa34d',3);}
    paperGrain(ctx,4);}},
  strasse:{name:'Strasse',draw(ctx){ctx.fillStyle='#a9dcff';ctx.fillRect(0,0,W,H);
    const cols=['#f2b705','#e2477a','#17a596','#f29d12','#7c4ddb','#e9d2a8'];for(let i=0;i<6;i++){const x=i*220-20,h=260+(i%3)*50;G.fill(ctx,G.rr(x,520-h,200,h,4),cols[i],4);
      G.fill(ctx,G.poly([[x-10,520-h+4],[x+100,520-h-70],[x+210,520-h+4]]),'#8a3b2f',4);for(let r=0;r<2;r++)for(let c=0;c<2;c++)G.fill(ctx,G.rr(x+30+c*90,520-h+40+r*90,50,56,3),'#cfe6ff',3);}
    ctx.fillStyle='#c9c3b6';ctx.fillRect(0,520,W,40);ctx.fillStyle='#5d6470';ctx.fillRect(0,560,W,160);ctx.fillStyle='#fff';for(let x=20;x<W;x+=140)ctx.fillRect(x,636,80,10);paperGrain(ctx,5);}},
  weltall:{name:'Weltall',draw(ctx){ctx.fillStyle='#141433';ctx.fillRect(0,0,W,H);const r=rng(11);ctx.fillStyle='#fff';for(let i=0;i<160;i++){const s=r()*2.6+0.6;ctx.fillRect(r()*W,r()*H,s,s);}
    G.fill(ctx,G.ell(1040,170,110,110),'#e8834a',4);ctx.strokeStyle='#f6d3b3';ctx.lineWidth=10;ctx.beginPath();ctx.ellipse(1040,170,180,36,-0.3,0,7);ctx.stroke();
    G.fill(ctx,G.ell(640,1040,620,420),'#9aa7b8',4);[[400,700,40],[760,680,28],[600,760,22]].forEach(c=>G.fill(ctx,G.ell(c[0],c[1],c[2],c[2]*0.5),'#7d8a9c',3));paperGrain(ctx,6);}},
  berge:{name:'See und Berge',draw(ctx){ctx.fillStyle='#bfe6ff';ctx.fillRect(0,0,W,H);
    G.fill(ctx,G.poly([[-40,460],[260,120],[520,460]]),'#8a93a6',4);G.fill(ctx,G.poly([[260,120],[200,190],[240,180],[270,200],[310,180],[330,200]]),'#fff',0);
    G.fill(ctx,G.poly([[340,460],[720,80],[1080,460]]),'#7d8799',4);G.fill(ctx,G.poly([[720,80],[650,150],[690,140],[720,165],[760,140],[800,160]]),'#fff',0);
    G.fill(ctx,G.poly([[900,460],[1140,180],[1360,460]]),'#8a93a6',4);ctx.fillStyle='#6ab04c';ctx.fillRect(0,450,W,60);ctx.fillStyle='#4f9fd8';ctx.fillRect(0,500,W,90);
    ctx.fillStyle='rgba(255,255,255,.5)';for(let x=40;x<W;x+=160)ctx.fillRect(x,530+(x%3)*14,70,5);ctx.fillStyle='#7cc36a';ctx.fillRect(0,580,W,140);paperGrain(ctx,8);}},
  buehne:{name:'Theaterbühne',draw(ctx){ctx.fillStyle='#2b2335';ctx.fillRect(0,0,W,H);
    const g=ctx.createRadialGradient(640,420,40,640,420,520);g.addColorStop(0,'rgba(255,240,190,.55)');g.addColorStop(1,'rgba(255,240,190,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#b07a45';ctx.fillRect(0,560,W,160);ctx.fillStyle='#9b6a3d';for(let x=0;x<W;x+=80)ctx.fillRect(x,560,3,160);
    for(const s of[-1,1]){const x0=s<0?0:W;const p=new Path2D();p.moveTo(x0,0);p.lineTo(x0+s*-260,0);p.quadraticCurveTo(x0+s*-150,300,x0+s*-200,560);p.lineTo(x0,560);p.closePath();G.fill(ctx,p,'#b3243a',4);
      ctx.strokeStyle='#8f1c2e';ctx.lineWidth=4;for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(x0+s*-i*60,0);ctx.quadraticCurveTo(x0+s*-i*38,300,x0+s*-i*48,560);ctx.stroke();}}
    G.fill(ctx,G.rr(0,0,W,70,0),'#b3243a',4);paperGrain(ctx,9);}},
  wohnzimmer:{name:'Wohnzimmer',draw(ctx){ctx.fillStyle='#e8f0e4';ctx.fillRect(0,0,W,H);ctx.fillStyle='#d6e3d0';for(let x=0;x<W;x+=60)ctx.fillRect(x,0,24,540);
    ctx.fillStyle='#a57548';ctx.fillRect(0,540,W,180);G.fill(ctx,G.rr(800,100,300,240,6),'#fff',4);G.fill(ctx,G.rr(814,114,272,212,4),'#bfe3ff',3);G.fill(ctx,G.ell(1000,180,30,30),'#ffd23f',0);
    G.fill(ctx,G.rr(160,360,460,170,30),'#2f6fdf',4);G.fill(ctx,G.rr(140,420,500,120,26),'#3c7ce6',4);for(const x of[150,610])G.fill(ctx,G.rr(x-16,400,52,140,22),'#2558b8',4);
    G.fill(ctx,G.rr(700,480,6,60,2),OUT,0);G.fill(ctx,G.poly([[670,380],[736,380],[760,440],[646,440]]),'#ffd23f',4);G.fill(ctx,G.rr(670,536,66,8,3),OUT,0);paperGrain(ctx,10);}}
};

/* ---------- Vorgegebene Figuren ---------- */
const DEF_LOOK={rig:'einfach',spec:'mensch',skin:'#f1c9a5',head:'rund',hair:'kurz',hairC:'#3b2a1a',hat:'keine',hatC:'#2f6fdf',topC:'#e2373f',bottom:'hose',botC:'#3a4d8f',shoeC:'#2b2335',extra:{},size:1};
const PRESETS=[
  {name:'Lina',l:{skin:'#f6d3b3',hair:'lang',hairC:'#6b3e1f',topC:'#e2477a',botC:'#3a4d8f'}},
  {name:'Max',l:{skin:'#f1c9a5',hair:'kurz',hairC:'#3b2a1a',hat:'muetze',hatC:'#2f6fdf',hatC2:'#e2373f',topC:'#d9452b',botC:'#3a4d8f'}},
  {name:'Noah',l:{skin:'#8d5a3b',hair:'locken',hairC:'#1d1410',topC:'#16935f',botC:'#5b4a3a'}},
  {name:'Elif',l:{skin:'#d9a47a',hair:'zoepfe',hairC:'#2a1a10',topC:'#7c4ddb',bottom:'rock',botC:'#f29d12'}},
  {name:'Jonas',l:{skin:'#f6d3b3',hair:'igel',hairC:'#e0b84a',hat:'cap',hatC:'#e2373f',topC:'#ffd23f',botC:'#2b3a55'}},
  {name:'Mia',l:{skin:'#c98f65',hair:'dutt',hairC:'#3b2414',topC:'#17a596',bottom:'rock',botC:'#e2477a'}},
  {name:'Luca',l:{skin:'#f6d3b3',hair:'kurz',hairC:'#b3541e',topC:'#f29d12',botC:'#4a5a2a',extra:{brille:true,sommersprossen:true}}},
  {name:'Amira',l:{skin:'#6e4329',hair:'lang',hairC:'#140d0a',hat:'stirnband',hatC:'#ffd23f',topC:'#2f6fdf',botC:'#2b2335'}},
  {name:'Frau Keller',l:{rig:'voll',skin:'#f1c9a5',hair:'dutt',hairC:'#7a5a3a',topC:'#7c4ddb',bottom:'rock',botC:'#3a4d8f',extra:{brille:true}}},
  {name:'Herr Ochieng',l:{rig:'voll',skin:'#6e4329',hair:'glatze',hairC:'#1d1410',topC:'#16935f',botC:'#3b3b48',extra:{bart:true}}},
  {name:'Grosi',l:{rig:'voll',skin:'#f6d3b3',hair:'locken',hairC:'#d6d6d6',topC:'#e2477a',bottom:'rock',botC:'#6b6380',extra:{brille:true},size:0.92}},
  {name:'Sportlerin',l:{rig:'voll',skin:'#d9a47a',hair:'lang',hairC:'#2a1a10',hat:'stirnband',hatC:'#e2373f',topC:'#ffd23f',botC:'#2f6fdf'}},
  {name:'Sami',l:{rig:'voll',skin:'#c98f65',hair:'igel',hairC:'#1d1410',topC:'#e2373f',botC:'#3a4d8f',size:0.78}},
  {name:'König',l:{rig:'voll',skin:'#f1c9a5',hair:'kurz',hairC:'#6b3e1f',hat:'krone',topC:'#c2185b',botC:'#4a3a7a',sleeve:'lang',extra:{bart:true}}},
  {name:'Katze Mimi',l:{spec:'katze',skin:'#f29d12',topC:'#f29d12',hair:'keine',bottom:'keine',shoeC:'#d9850a'}},
  {name:'Hund Bello',l:{spec:'hund',skin:'#c8a27a',topC:'#c8a27a',hair:'keine',bottom:'keine',shoeC:'#a6825c'}},
  {name:'Bär Bruno',l:{spec:'baer',skin:'#8a5a3b',topC:'#8a5a3b',hair:'keine',bottom:'keine',shoeC:'#6e452c'}},
  {name:'Monster Gugu',l:{spec:'monster',skin:'#7bc043',topC:'#7bc043',hair:'keine',bottom:'keine',shoeC:'#5a9a2c'}},
  {name:'Robo',l:{spec:'roboter',skin:'#aab6c6',topC:'#8e9bae',hair:'keine',bottom:'hose',botC:'#5d6878',shoeC:'#3b4350'}},
  {name:'Zork',l:{spec:'aussen',skin:'#a98be6',topC:'#5fc4b8',hair:'keine',head:'oval',bottom:'hose',botC:'#3b2f6b',shoeC:'#2b2335'}}
];
function makeLook(l){const L=JSON.parse(JSON.stringify(DEF_LOOK));Object.assign(L,JSON.parse(JSON.stringify(l||{})));L.extra=L.extra||{};return L;}
