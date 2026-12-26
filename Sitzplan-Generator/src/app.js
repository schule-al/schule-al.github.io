const $=i=>document.getElementById(i),svg=$('svg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,d=0)=>Number.isFinite(+v)?+v:d,rnd=n=>Math.floor(Math.random()*n);
const uid=()=>Math.random().toString(36).slice(2,9);
const COL=['#ffd24d','#ff9f7a','#93d897','#7cc7f2','#c6abf6','#f7a3c8','#7edccb','#d5dcdd'];
const LIGHT={floor:'#ffffff',grid:'#e6e8ef',wall:'#1a1f36',tab:'#f0dfbd',tabl:'#a98a52',fur:'#e6e8ee',furl:'#757c96',board:'#2e6b4f',glass:'#3f8fd0',ink:'#1a1f36',soft:'#4a5170',rug:'#dde5f7',plant:'#5fae6a',sel:'#1f3fa8',dim:'#b93a33',edge:1.5};
const DARK={floor:'#1a1e2a',grid:'#262c3c',wall:'#cfd4e6',tab:'#5d4c30',tabl:'#c7a263',fur:'#343b4f',furl:'#959cb5',board:'#3b8a66',glass:'#6fb4ea',ink:'#e7e9f1',soft:'#b3b8cb',rug:'#26314f',plant:'#5fae6a',sel:'#93a8ff',dim:'#ff9a92',edge:1.5};
const HL={...LIGHT,grid:'#ffffff',wall:'#000',tab:'#fff',tabl:'#000',fur:'#fff',furl:'#000',ink:'#000',soft:'#000',rug:'#fff',sel:'#0030b8',dim:'#a0140c',edge:3},HD={...DARK,floor:'#000',grid:'#000',wall:'#fff',tab:'#000',tabl:'#fff',fur:'#000',furl:'#fff',ink:'#fff',soft:'#fff',rug:'#000',sel:'#ffe14d',dim:'#ff8a80',edge:3};
const pal=()=>{const h=document.documentElement.dataset;return h.mode=='dark'?h.contrast=='high'?HD:DARK:h.contrast=='high'?HL:LIGHT};
/* Katalog: Masse in cm; s = Plätze auf dem Tisch; on = 'mid' in der Wand, 'in' vor der Wand */
const C={
seat:{n:'Platz',w:62,h:52},
t2:{c:'t',n:'Zweiertisch',w:130,h:65,s:[[-32.5,0],[32.5,0]]},
t1:{c:'t',n:'Einzeltisch',w:70,h:60,s:[[0,0]]},
t4:{c:'t',n:'Vierertisch',w:130,h:130,s:[[-32.5,-32.5],[32.5,-32.5],[-32.5,32.5],[32.5,32.5]]},
tr:{c:'t',n:'Runder Tisch',w:160,h:160,s:[[-32,-28],[32,-28],[-32,28],[32,28]]},
tz:{c:'t',n:'Trapeztisch',w:150,h:70,s:[[-32,9],[32,9]]},
desk:{c:'t',n:'Lehrerpult',w:160,h:75,l:'Lehrerpult'},
board:{c:'w',n:'Wandtafel',w:300,h:10,on:'in',l:'Wandtafel'},
screen:{c:'w',n:'Bildschirm',w:180,h:10,on:'in',l:'Bildschirm'},
pin:{c:'w',n:'Pinnwand',w:200,h:6,on:'in',l:'Pinnwand'},
door:{c:'w',n:'Tür',w:95,h:16,on:'mid'},
win:{c:'w',n:'Fenster',w:160,h:16,on:'mid'},
wall:{c:'w',n:'Wandstück',w:150,h:14},
col:{c:'w',n:'Säule',w:40,h:40},
shelf:{c:'m',n:'Regal',w:120,h:40,l:'Regal'},
cup:{c:'m',n:'Schrank',w:100,h:55,l:'Schrank'},
sofa:{c:'m',n:'Sofa',w:180,h:85},
rug:{c:'m',n:'Teppich',w:250,h:200},
chair:{c:'m',n:'Stuhl',w:42,h:42},
sink:{c:'m',n:'Lavabo',w:65,h:50},
pc:{c:'m',n:'Computer',w:120,h:60},
plant:{c:'m',n:'Pflanze',w:50,h:50},
bin:{c:'m',n:'Abfall',w:35,h:35},
free:{c:'m',n:'Eigenes Möbel',w:100,h:60,l:'Möbel'}};
const isT=i=>!!C[i.type].s;

/* ---------- Zustand ---------- */
let S=null,W={v:2,cur:{},classes:[],rooms:[],at:{}},fly=null,gl=null,ghosts=null,tab='pl',sel=new Set,arm=null,pen=COL[0],shape=false,flip=false,V={x:0,y:0,z:1},undo=[],redo=[],last='',pick=null,ghost=null,mq=null,drop=null,glow=null,cover=null,showing=false,clip=null,stampT=null;
const KEY='sitzplan-v2';
const mk=(type,x,y,o={})=>({id:uid(),type,x,y,w:C[type].w,h:C[type].h,r:0,...(C[type].l?{label:C[type].l}:{}),...o});
const seat=(x,y,r=0,c=pen)=>mk('seat',x,y,{r,color:c,kid:null,lock:false,off:false});
const rot=(x,y,a)=>{a*=Math.PI/180;const c=Math.cos(a),s=Math.sin(a);return[x*c-y*s,x*s+y*c]};
const box=()=>{const X=S.room.map(p=>p[0]),Y=S.room.map(p=>p[1]);const x=Math.min(...X),y=Math.min(...Y);return{x,y,w:Math.max(...X)-x,h:Math.max(...Y)-y}};
const seats=()=>S.items.filter(i=>i.type=='seat'),byId=i=>S.items.find(x=>x.id==i),kid=i=>S.kids.find(k=>k.id==i);
const inside=(i,x,y,m=0)=>{const[a,b]=rot(x-i.x,y-i.y,-i.r);return Math.abs(a)<=i.w/2+m&&Math.abs(b)<=i.h/2+m};
const slots=t=>(C[t.type].s||[]).map(([a,b])=>{const[x,y]=rot(a*t.w/C[t.type].w,b*t.h/C[t.type].h,t.r);return[t.x+x,t.y+y]});
const fillTable=(t,items,c)=>{for(const[x,y]of slots(t))if(!items.some(i=>i.type=='seat'&&Math.hypot(i.x-x,i.y-y)<28))items.push(seat(x,y,t.r,c))};

function sample(){
  const N='Alina Berger w,Ben Aebischer m,Chiara Conti w,Dario Frei m,Elif Demir w,Finn Graf m,Giulia Hofer w,Henrik Iseli m,Ines Jost w,Jonas Keller m,Kaya Lang w,Leon Meier m,Mila Nussbaum w,Nevio Ott m,Olivia Peter w,Pascal Roth m,Rahel Suter w,Samir Tahiri m,Tessa Urech w,Timo Vogel m,Valeria Weber w,Yannick Zbinden m,Zoe Bucher w,Luan Krasniqi m,Lena Moser w';
  S={v:1,sample:true,room:[[0,0],[1000,0],[1000,800],[0,800]],items:[],kids:N.split(',').map(s=>{const[f,l,g]=s.split(' ');return{id:uid(),first:f,last:l,g,wish:[],out:false}}),rules:[],plans:[],opt:{g:true,h:true,f:true,e:false,size:2,jobs:false},title:''};
  S.items=[mk('board',500,12),mk('door',930,800,{r:180}),...[200,400,600].map(y=>mk('win',0,y,{r:-90})),mk('desk',170,115),mk('shelf',965,250,{r:90}),mk('sink',940,60),mk('plant',45,745)];
  layout('rows',25);
  S.kids[2].wish=['front'];S.kids[7].wish=['window'];S.jobs=[];S.jobLog=[];S.note='';
  S.rules=[{a:S.kids[1].id,b:S.kids[3].id,k:'apart'},{a:S.kids[12].id,b:S.kids[14].id,k:'near'}];
  distribute(false);
}

/* ---------- Tische aufstellen ---------- */
function layout(kind,n){
  const b=box(),A={x:b.x+110,y:b.y+185,w:b.w-220,h:b.h-255},T=[];let ok=true;
  const grid=(count,w,h,gx,gy,min,put)=>{ // Raster, zentriert
    const cols=Math.max(1,Math.min(count,Math.floor((A.w+gx)/(w+gx)))),rows=Math.ceil(count/cols),py=rows>1?Math.max(h+min,Math.min(h+gy,(A.h-h)/(rows-1))):0;
    if((rows-1)*py+h>A.h+45)ok=false;
    const px=cols>1?Math.min(w+gx+50,(A.w-w)/(cols-1)):0,x0=A.x+A.w/2-(cols-1)*px/2;
    for(let i=0;i<count;i++)put(x0+(i%cols)*px,A.y+h/2+Math.floor(i/cols)*py,i)};
  const two=(x,y,r,left)=>T.push(mk(left==1?'t1':'t2',x,y,{r}));
  if(kind=='rows')grid(Math.ceil(n/2),130,65,80,85,42,(x,y,i)=>two(x,y,0,n-i*2));
  if(kind=='single')grid(n,70,60,65,75,42,(x,y)=>T.push(mk('t1',x,y)));
  if(kind=='group')grid(Math.ceil(n/4),130,130,95,95,50,(x,y,i)=>{const l=n-i*4;two(x,y-32.5,0,l);if(l>2)two(x,y+32.5,0,l-2)});
  if(kind=='u'){
    let l=n;const B=Math.floor((A.w-150)/130),Z=Math.floor((A.h-75)/130),sd=Math.min(Z,Math.max(0,Math.ceil((Math.ceil(n/2)-B)/2))),bot=A.y+A.h-32;
    const bn=Math.min(B,Math.max(1,Math.ceil(n/2)-2*sd)),cx=A.x+A.w/2,hw=bn*65+45;
    for(let i=0;i<sd;i++){if(l>0){two(cx-hw-10,bot-120-i*130,90,l);l-=2}if(l>0){two(cx+hw+10,bot-120-i*130,-90,l);l-=2}}
    for(let i=0;i<bn&&l>0;i++){two(cx-(bn-1)*65+i*130,bot,0,l);l-=2}
    for(let y=bot-170;l>0;y-=135){const m=Math.min(Math.ceil(l/2),Math.max(1,bn-1));if(y<A.y)ok=false;for(let i=0;i<m&&l>0;i++){two(cx-(m-1)*65+i*130,y,0,l);l-=2}if(y<A.y-400)break}
  }
  const ring=[];if(kind=='circle'){const R0=n*66/6.2832,R=Math.min(Math.max(R0,110),Math.min(A.w+90,A.h+70)/2),cx=A.x+A.w/2,cy=A.y+A.h/2+10;if(R<R0*.96)ok=false;for(let i=0;i<n;i++){const a=i/n*360;const[x,y]=rot(0,-R,a);ring.push(seat(cx+x,cy+y,Math.round(a)))}}
  const oS=reading(seats()),old=oS.filter(s=>s.kid).map(s=>s.kid);
  S.items=S.items.filter(i=>i.type!='seat'&&!isT(i)).concat(T);
  const st=ring;T.forEach(t=>fillTable(t,st));S.items.push(...st);
  st.forEach((s,i)=>{if(oS[i]){s.id=oS[i].id;s.color=oS[i].color}s.kid=old[i]||null});
  return ok;
}

/* ---------- Wände ---------- */
function inPoly(x,y){let c=false;const R=S.room;for(let i=0,j=R.length-1;i<R.length;j=i++)if((R[i][1]>y)!=(R[j][1]>y)&&x<(R[j][0]-R[i][0])*(y-R[i][1])/(R[j][1]-R[i][1])+R[i][0])c=!c;return c}
function near(x,y){let best=null;S.room.forEach((p,i)=>{const q=S.room[(i+1)%S.room.length],dx=q[0]-p[0],dy=q[1]-p[1],L=dx*dx+dy*dy||1,f=Math.max(0,Math.min(1,((x-p[0])*dx+(y-p[1])*dy)/L)),d=Math.hypot(x-p[0]-f*dx,y-p[1]-f*dy);if(!best||d<best.d)best={i,f,d}});return best}
function onWall(it,i,f){const p=S.room[i],q=S.room[(i+1)%S.room.length],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,ux=(q[0]-p[0])/L,uy=(q[1]-p[1])/L;let d=f*L;d=L>it.w?Math.max(it.w/2+7,Math.min(L-it.w/2-7,Math.round(d/5)*5)):L/2;let x=p[0]+ux*d,y=p[1]+uy*d,nx=-uy,ny=ux;if(!inPoly(x+nx*3,y+ny*3)){nx=-nx;ny=-ny}
  const o=C[it.type].on=='in'?7+it.h/2:0;it.x=x+nx*o;it.y=y+ny*o;it.r=Math.round(Math.atan2(ny,nx)*180/Math.PI-90)}
const anchors=()=>S.items.filter(i=>C[i.type].on).map(it=>({it,...near(it.x,it.y)})).filter(a=>a.d<30);
const reAnchor=a=>a.forEach(o=>onWall(o.it,o.i,o.f));

/* ---------- Zeichnen ---------- */
const mctx=document.createElement('canvas').getContext('2d'),FF='"Atkinson Hyperlegible Next","Segoe UI",Roboto,Arial,sans-serif';
const tw=(t,s,b)=>{mctx.font=(b?'700 ':'')+'100px '+FF;return mctx.measureText(t).width*s/100};
function nameOf(k,full){if(!k)return'';if(full)return(k.first+' '+k.last).trim();const v=x=>(x.first||x.last)+(x.first&&x.last&&S.kids.some(o=>o!=x&&o.first==x.first)?' '+x.last[0]+'.':''),n=v(k),same=S.kids.filter(o=>v(o)==n);return n+(same.length>1?' '+(same.indexOf(k)+1):'')}
const listName=k=>S.opt.last&&k?.last?nameOf(k,1):nameOf(k);
/* Text immer aufrecht: t = Drehung modulo 90 */
function upright(it,fl){let t=((it.r%90)+90)%90;if(t>45)t-=90;const q=Math.abs(Math.round((it.r-t)/90))%2;return{a:t-it.r+(fl?180:0),w:q?it.h:it.w,h:q?it.w:it.h}}
function text(it,lines,fl,fill,max,bold){const u=upright(it,fl);lines=lines.filter(Boolean);if(!lines.length)return'';const wd=Math.max(...lines.map(l=>tw(l,1,bold)));const s=Math.min(max,(u.w-5)/wd,(u.h-4)/(lines.length*1.1));if(s<4)return'';
  return`<g transform="rotate(${u.a})" fill="${fill}" font-family='${FF}' font-size="${s.toFixed(1)}" text-anchor="middle"${bold?' font-weight="700"':''}>${lines.map((l,i)=>`<text y="${((i-(lines.length-1)/2)*s*1.1+s*.35).toFixed(1)}">${esc(l)}</text>`).join('')}</g>`}
/* Name möglichst gross: lange Namen werden leicht schmaler gesetzt */
const SZ=[[12,1],[17,.92],[24,.78],[30,.64]];
function nameText(it,k,two,fl,job,viv){const u=upright(it,fl),[mx,sq]=SZ[viv?Math.min(3,(S.opt.size??2)+1):S.opt.size]||SZ[2],w=u.w-6;let H=u.h-6,y0=-u.h/2+3,L;
  if(two)L=[[k.first,1,1],[k.last,.72,0]];else{const n=nameOf(k);L=n.length>9&&/[ -]/.test(n)?n.match(/^(.*?[ -])(.+)$/).slice(1).map(t=>[t.trim(),1,1]):[[n,1,1]]}
  let g='';if(job){const c=Math.max(.7,Math.min(1,w/tw(job,11))),s=Math.min(11,Math.max(7.5,w/c/tw(job,1)));let t=job;while(tw(t,s)*c>w&&t.length>3)t=t.slice(0,-2)+'…';H-=s*1.2;g+=`<text transform="translate(0 ${(u.h/2-5).toFixed(1)}) scale(${c.toFixed(3)} 1)" font-size="${s.toFixed(1)}">${esc(t)}</text>`}
  const f=L.map(([t,q,b])=>{const n=w/tw(t,1,b),c=Math.max(sq,Math.min(1,n/(mx*q)));return{t,b,c,s:Math.min(mx*q,n/c)}}),sum=f.reduce((a,x)=>a+x.s*1.05,0),z=Math.min(1,H/sum);let y=y0+(H-sum*z)/2;
  for(const x of f){const s=x.s*z;y+=s*1.05;g+=`<text transform="translate(0 ${(y-s*.24).toFixed(1)}) scale(${x.c.toFixed(3)} 1)" font-size="${s.toFixed(1)}"${x.b?' font-weight="700"':''}>${esc(x.t)}</text>`}
  return`<g transform="rotate(${u.a})" fill="${viv?'#000':'#12292f'}"${viv?' stroke="#000" stroke-width=".7"':''} font-family='${FF}' text-anchor="middle">${g}</g>`}
function draw(it,P,o={}){
  const w=num(it.w,50),h=num(it.h,50),x=-w/2,y=-h/2,R=(X,Y,W,H,f,s,rx=3,sw=2)=>`<rect x="${X}" y="${Y}" width="${Math.max(0,W)}" height="${Math.max(0,H)}" rx="${rx}" fill="${f}" stroke="${s}" stroke-width="${sw}"/>`;let g='';
  switch(it.type){
  case'seat':{const k=kid(it.kid),c0=COL.includes(it.color)?it.color:COL[0],c=o.vivid?VIV[COL.indexOf(c0)]:c0,hid=o.cover&&k&&!o.cover.has(it.id);
    g=R(x,y,w,h,it.off?'none':c,o.glow==it.id?'#d1261c':it.off?P.furl:'#12292f',7,o.glow==it.id?7:o.vivid?3:P.edge).replace('/>',it.off?' stroke-dasharray="6 5"/>':'/>');
    const jb=k&&!hid&&S.opt.jobs&&!o.hide?.has(it.id)?jobsOf(k.id):[];
    if(o.hide?.has(it.id)||o.bare);else if(hid)g+=text(it,['?'],o.flip,'#12292f',30,1);
    else if(k)g+=nameText(it,k,(o.full??S.opt.last)&&k.last&&k.first,o.flip,jb.join(', '),o.vivid);
    else if(it.off)g+=text(it,['bleibt frei'],o.flip,P.soft,11);
    if(it.lock&&!o.print){const[a,b]=[w/2-6,y+6];g+=`<circle cx="${a}" cy="${b}" r="7" fill="#12292f"/><path d="M${a-3} ${b-.5}h6v4h-6zM${a-2} ${b-.5}v-1.5a2 2 0 0 1 4 0v1.5" fill="#fff" stroke="#fff" stroke-width=".8" fill-rule="evenodd"/>`}
    break}
  case'tr':g=`<ellipse rx="${w/2}" ry="${h/2}" fill="${P.tab}" stroke="${P.tabl}" stroke-width="2"/>`;break;
  case'tz':g=`<path d="M${-w*.32} ${y}H${w*.32}L${w/2} ${h/2}H${x}Z" fill="${P.tab}" stroke="${P.tabl}" stroke-width="2" stroke-linejoin="round"/>`;break;
  case't1':case't2':case't4':case'desk':g=R(x,y,w,h,P.tab,P.tabl);break;
  case'pc':g=R(x,y,w,h,P.tab,P.tabl)+R(-w*.22,y+6,w*.44,8,P.furl,P.furl,2)+R(-w*.18,0,w*.36,h*.24,P.fur,P.furl,2);break;
  case'board':g=R(x,y,w,h,P.board,P.board,1);break;
  case'screen':g=R(x,y,w,h,P.furl,P.wall,1);break;
  case'pin':g=R(x,y,w,h,P.tabl,P.tabl,1);break;
  case'wall':case'col':g=R(x,y,w,h,P.wall,P.wall,0);break;
  case'door':{const a=it.out?-1:1,m=it.mir?-1:1;g=R(x,-8,w,16,P.floor,P.floor,0,0)+`<g transform="scale(${m} ${a})" fill="none" stroke="${P.wall}"><path d="M${x} 0V${w}" stroke-width="5"/><path d="M${x} ${w}A${w} ${w} 0 0 0 ${w/2} 0" stroke-width="1.5" stroke-dasharray="6 5"/></g><path d="M${x} -8V8M${w/2} -8V8" stroke="${P.wall}" stroke-width="3"/>`;break}
  case'win':g=R(x,-7,w,14,P.floor,P.glass,0,2.5)+`<path d="M${x} 0H${w/2}M0 -7V7" stroke="${P.glass}" stroke-width="2.5"/>`;break;
  case'rug':g=R(x,y,w,h,P.rug,P.glass,14)+R(x+10,y+10,w-20,h-20,'none',P.glass,8,1);break;
  case'sofa':g=R(x,y,w,h,P.fur,P.furl,12)+R(x+14,y+22,w/2-14,h-28,P.floor,P.furl,6)+R(0,y+22,w/2-14,h-28,P.floor,P.furl,6);break;
  case'chair':g=R(x,y+6,w,h-6,P.fur,P.furl,7)+R(x+2,y,w-4,7,P.furl,P.furl,3);break;
  case'sink':g=R(x,y,w,h,P.fur,P.furl,4)+R(x+8,y+12,w-16,h-18,P.floor,P.glass,10)+`<path d="M0 ${y+3}V${y+20}" stroke="${P.furl}" stroke-width="5" stroke-linecap="round"/>`;break;
  case'plant':g=[0,60,120,180,240,300].map(a=>`<ellipse cy="${-h*.28}" rx="${w*.15}" ry="${h*.24}" transform="rotate(${a})" fill="${P.plant}" stroke="${P.floor}"/>`).join('')+`<circle r="${w*.13}" fill="${P.tabl}"/>`;break;
  case'bin':g=`<ellipse rx="${w/2}" ry="${h/2}" fill="${P.fur}" stroke="${P.furl}" stroke-width="2"/><ellipse rx="${w*.32}" ry="${h*.32}" fill="none" stroke="${P.furl}" stroke-width="2"/>`;break;
  case'shelf':g=R(x,y,w,h,P.fur,P.furl)+`<path d="M${-w/6} ${y}v${h}M${w/6} ${y}v${h}" stroke="${P.furl}"/>`;break;
  case'cup':g=R(x,y,w,h,P.fur,P.furl)+`<path d="M${x} ${y}L${w/2} ${h/2}M${w/2} ${y}L${x} ${h/2}" stroke="${P.furl}" opacity=".45"/>`;break;
  default:g=R(x,y,w,h,P.fur,P.furl);
  }
  if(it.label&&!o.mini&&!o.bare){if(C[it.type].on){const u=upright(it,o.flip),d=h/2+13;g+=`<g transform="translate(0 ${d}) rotate(${u.a})"><text text-anchor="middle" y="5" font-size="14" font-family='${FF}' fill="${P.soft}">${esc(it.label)}</text></g>`}else g+=text(it,[it.label],o.flip,P.ink,16)}
  return`<g transform="translate(${num(it.x)} ${num(it.y)}) rotate(${num(it.r)})"${o.found&&it.type=='seat'&&!o.found.has(it.id)?' opacity=".28"':''}>${g}</g>`;
}
const layer=i=>i.type=='rug'?0:i.type=='seat'?3:C[i.type].on?2:1;
const ordered=()=>S.items.map((i,n)=>[i,n]).sort((a,b)=>layer(a[0])-layer(b[0])||a[1]-b[1]).map(a=>a[0]);
function world(P,o){const b=box(),pts=S.room.map(p=>p.map(v=>num(v)).join()).join(' ');let g='';
  if(!o.print){for(let x=Math.ceil(b.x/50)*50;x<b.x+b.w;x+=50)g+=`M${x} ${b.y}v${b.h}`;for(let y=Math.ceil(b.y/50)*50;y<b.y+b.h;y+=50)g+=`M${b.x} ${y}h${b.w}`}
  return`${o.print?'':`<clipPath id="cp"><polygon points="${pts}"/></clipPath>`}<polygon points="${pts}" fill="${P.floor}"/>${g?`<path d="${g}" stroke="${P.grid}" clip-path="url(#cp)"/>`:''}<polygon points="${pts}" fill="none" stroke="${P.wall}" stroke-width="14" stroke-linejoin="miter"/>`+ordered().filter(i=>!o.lean||i.type=='seat'||C[i.type].on||C[i.type].c=='t'||i.type=='wall'||i.type=='col').map(i=>draw(i,P,o)).join('')}
const flipT=()=>{const b=box();return flip?`rotate(180 ${b.x+b.w/2} ${b.y+b.h/2})`:''};
let handles=[];
const ringOf=(s,P,d)=>`<rect transform="translate(${s.x} ${s.y}) rotate(${s.r})" x="${-s.w/2-3}" y="${-s.h/2-3}" width="${s.w+6}" height="${s.h+6}" rx="9" fill="none" stroke="${P.dim}" stroke-width="4"${d?' stroke-dasharray="9 7"':''}/>`;
function render(){if(!S)return;
  const vivid=showing&&view.vivid,P=vivid?HL:pal(),k=1/V.z,hz=coarse?1.75:1;let o='';handles=[];
  const picks=[...sel].map(byId).filter(Boolean);
  if(tab=='zi'&&!showing){
    for(const i of picks)o+=`<rect transform="translate(${i.x} ${i.y}) rotate(${i.r})" x="${-i.w/2-3}" y="${-i.h/2-3}" width="${i.w+6}" height="${i.h+6}" fill="none" stroke="${P.sel}" stroke-width="${2.5*k}"/>`;
    if(picks.length==1&&!shape&&!picks[0].fix){const i=picks[0],p=rot(0,-i.h/2-(coarse?42:30)*k,i.r),t=rot(0,-i.h/2-3,i.r),q=rot(i.w/2+(coarse?14:5)*k,i.h/2+(coarse?14:5)*k,i.r);
      handles=[{t:'rot',x:i.x+p[0],y:i.y+p[1]},{t:'size',x:i.x+q[0],y:i.y+q[1]}];
      o+=`<path d="M${i.x+t[0]} ${i.y+t[1]}L${handles[0].x} ${handles[0].y}" stroke="${P.sel}" stroke-width="${2*k}"/><circle cx="${handles[0].x}" cy="${handles[0].y}" r="${8*k*hz}" fill="#fff" stroke="${P.sel}" stroke-width="${3*k}"/><rect x="${handles[1].x-7*k*hz}" y="${handles[1].y-7*k*hz}" width="${14*k*hz}" height="${14*k*hz}" fill="#fff" stroke="${P.sel}" stroke-width="${3*k}"/>`}
    if(shape)S.room.forEach((p,i)=>{const q=S.room[(i+1)%S.room.length],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,L=Math.hypot(q[0]-p[0],q[1]-p[1]);
      handles.push({t:'corner',i,x:p[0],y:p[1]},{t:'mid',i,x:mx,y:my});
      o+=`<circle cx="${mx}" cy="${my}" r="${8*k*hz}" fill="#fff" stroke="${P.sel}" stroke-width="${2*k}"/><g transform="translate(${mx} ${my}) rotate(${flip?180:0})"><text y="${-14*k}" text-anchor="middle" font-size="${15*k}" font-weight="700" fill="${P.ink}" stroke="${P.floor}" stroke-width="${4*k}" paint-order="stroke">${(L/100).toFixed(2)} m</text></g><rect x="${p[0]-9*k*hz}" y="${p[1]-9*k*hz}" width="${18*k*hz}" height="${18*k*hz}" fill="${P.sel}" stroke="#fff" stroke-width="${2*k}"/>`});
  }
  if(drop){const d=byId(drop);if(d)o+=`<rect transform="translate(${d.x} ${d.y}) rotate(${d.r})" x="${-d.w/2-5}" y="${-d.h/2-5}" width="${d.w+10}" height="${d.h+10}" rx="9" fill="none" stroke="${P.sel}" stroke-width="5"/>`}
  if(mq)o+=`<rect x="${Math.min(mq.x,mq.a)}" y="${Math.min(mq.y,mq.b)}" width="${Math.abs(mq.a-mq.x)}" height="${Math.abs(mq.b-mq.y)}" fill="${P.sel}22" stroke="${P.sel}" stroke-width="${1.5*k}"/>`;
  if(ghosts){const n=ghosts.reduce((a,t)=>a+(C[t.type].s?.length||0),0),g=ghosts.at(-1);o+=`<g opacity=".75">${ghosts.map(g=>draw(g,P,{flip})).join('')}</g>`;if(g)o+=`<g transform="translate(${g.x} ${g.y}) rotate(${flip?180:0})"><text y="${5*k}" text-anchor="middle" font-size="${17*k}" font-weight="700" fill="${P.ink}" stroke="${P.floor}" stroke-width="${4*k}" paint-order="stroke">${ghosts.length} ${ghosts.length==1?'Tisch':'Tische'}, ${n} Plätze</text></g>`}
  if(ghost)o+=`<g opacity=".75">${draw(ghost,P,{flip})}</g>`;
  const bad=!showing&&!fly&&!D&&!ghost&&(tab=='pl'||tab=='kl')?issues().map(i=>i.b?`<path d="M${i.a.x} ${i.a.y}L${i.b.x} ${i.b.y}" stroke="${P.dim}" stroke-width="6" stroke-linecap="round" opacity=".85"${i.k=='near'?' stroke-dasharray="14 12"':''}/>${[i.a,i.b].map(s=>ringOf(s,P)).join('')}`:ringOf(i.a,P,1)).join(''):'';
  svg.innerHTML=`<g transform="translate(${V.x} ${V.y}) scale(${V.z}) ${flipT()}">${world(P,{flip,cover:showing?cover:null,lean:showing&&view.lean,vivid,found:showing||tab!='pl'?null:found,glow,hide:fly?new Set(fly.t.filter(t=>!t.done).map(t=>t.seat.id)):null})}${found&&!showing&&tab=='pl'?seats().filter(s=>found.has(s.id)).map(s=>`<rect class="fnd" transform="translate(${s.x} ${s.y}) rotate(${s.r})" x="${-s.w/2-6}" y="${-s.h/2-6}" width="${s.w+12}" height="${s.h+12}" rx="12" fill="none" stroke="${P.sel}" stroke-width="7"/>`).join(''):bad}${pins(P)}${guides(k,P)}${o}${fly?flyLayer(P):''}</g>`;
  bar();
}
function fit(){const r=svg.getBoundingClientRect(),b=box();if(!r.width)return;const pad=showing?30:46,up=showing?32:0;V.z=Math.min((r.width-pad)/(b.w+14),(r.height-pad-up*2-(r.width>820?70:40))/(b.h+14));V.x=r.width/2-(b.x+b.w/2)*V.z;V.y=r.height/2-(b.y+b.h/2)*V.z+(r.width>820?0:14)-up;render()}
const toW=(cx,cy)=>{const r=svg.getBoundingClientRect(),b=box();let x=(cx-r.left-V.x)/V.z,y=(cy-r.top-V.y)/V.z;if(flip){x=2*b.x+b.w-x;y=2*b.y+b.h-y}return{x,y}};
const toS=(x,y)=>{const b=box();if(flip){x=2*b.x+b.w-x;y=2*b.y+b.h-y}return{x:x*V.z+V.x,y:y*V.z+V.y}};
function zoom(f,cx,cy){const r=svg.getBoundingClientRect();cx??=r.width/2;cy??=r.height/2;const z=Math.max(.15,Math.min(5,V.z*f));f=z/V.z;V.x=cx-(cx-V.x)*f;V.y=cy-(cy-V.y)*f;V.z=z;closeMenu();render()}

/* ---------- Speichern, Rückgängig ---------- */
function commit(){const j=JSON.stringify(S);if(j!=last){undo.push(last);if(undo.length>120)undo.shift();redo=[];last=j;store()}ui();render()}
function step(a,b){if(!a.length)return;b.push(last);last=a.pop();S=JSON.parse(last);sel=new Set([...sel].filter(byId));closeMenu();store();ui();render()}
$('undo').onclick=()=>step(undo,redo);$('redo').onclick=()=>step(redo,undo);
let tt;function toast(m){$('toast').textContent=m;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,4200)}
function hint(m){$('hint').hidden=!m;$('hint').textContent=m||''}

/* ---------- Verteilen ---------- */
const NB=100,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pairs=items=>{const s=items.filter(i=>i.type=='seat'&&i.kid),o=[];s.forEach((a,i)=>s.slice(i+1).forEach(b=>dist(a,b)<=NB&&o.push([a.kid,b.kid])));return o};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function frontD(s,items=S.items){const b=items.filter(i=>i.type=='board'),T=b.length?b:items.filter(i=>i.type=='screen');return T.length?Math.min(...T.map(t=>{const[x,y]=rot(s.x-t.x,s.y-t.y,-t.r);return Math.abs(y)+.15*Math.abs(x)})):s.y}
const reading=l=>[...l].sort((a,b)=>Math.abs(a.y-b.y)>30?a.y-b.y:a.x-b.x);
function distribute(abc){
  const all=seats().filter(s=>!s.off),keep=s=>s.kid&&(s.lock||S.opt.e);
  seats().forEach(s=>{if(s.off)s.kid=null;if(s.kid&&(!kid(s.kid)||kid(s.kid).out))s.kid=null});
  const fix=all.filter(keep),used=new Set(fix.map(s=>s.kid)),freeS=all.filter(s=>!keep(s));
  let K=S.kids.filter(k=>!k.out&&!used.has(k.id));
  if(!all.length){toast('Zuerst im Zimmer Plätze einzeichnen.');return false}
  freeS.forEach(s=>s.kid=null);
  if(abc){K.sort((a,b)=>(a.first||a.last).localeCompare(b.first||b.last,'de'));reading(freeS).forEach((s,i)=>s.kid=K[i]?.id||null);return true}
  shuffle(K).sort((a,b)=>has(b,'front')-has(a,'front'));
  const out=K.length-freeS.length;K=K.slice(0,freeS.length);
  const seatL=[...freeS,...fix],n=seatL.length,m=freeS.length,P=[...K,...Array(m-K.length).fill(null),...fix.map(s=>kid(s.kid))];
  // Leere Plätze möglichst hinten: Kinder starten vorne
  const ix=new Map(S.kids.map((k,i)=>[k.id,i])),N=S.kids.length;
  const W=Array.from({length:N},()=>new Float64Array(N)),R=Array.from({length:N},()=>new Uint8Array(N));
  if(S.opt.g)S.kids.forEach((a,i)=>S.kids.forEach((b,j)=>{if(a.g&&a.g==b.g)W[i][j]+=3}));
  if(S.opt.h)S.plans.forEach(p=>pairs(p.items).forEach(([a,b])=>{const i=ix.get(a),j=ix.get(b);if(i>=0&&j>=0){W[i][j]+=9;W[j][i]+=9}}));
  for(const r of S.rules){const i=ix.get(r.a),j=ix.get(r.b);if(i>=0&&j>=0)R[i][j]=R[j][i]=r.k=='near'?2:1}
  const D=seatL.map(a=>seatL.map(b=>dist(a,b))),A=P.map(p=>p?ix.get(p.id):-1),NM=f=>{const v=seatL.map(f);if(v.some(x=>x==null))return v.map(()=>0);const a=Math.min(...v),b=Math.max(...v);return v.map(x=>(x-a)/(b-a||1))},fd=NM(s=>frontD(s)),wd=NM(s=>toType(s,'win',S.items)),dd=NM(s=>toType(s,'door',S.items)),iso=seatL.map(s=>lone(s,seatL)),hist=S.opt.f&&S.plans.length?history():null,hv=hist?[...hist.values()].filter(h=>h.n):[],mc=hv.reduce((a,h)=>a+h.close/h.n,0)/(hv.length||1),ma=hv.reduce((a,h)=>a+h.alone,0)/(hv.length||1);
  S.kids.forEach((k,i)=>{if(has(k,'alone'))for(let j=0;j<N;j++)if(j!=i){W[i][j]+=45;W[j][i]+=45}});
  const B=S.kids.map(k=>{const h=hist?.get(k.id);return seatL.map((s,i)=>fd[i]*(has(k,'front')?70:1.5)+(has(k,'back')?70*(1-fd[i]):0)+(has(k,'window')?60*wd[i]:0)+(has(k,'door')?60*dd[i]:0)+(h?.n?((h.close/h.n-mc)*30*(1-fd[i])*(has(k,'front')?0:1)+(iso[i]&&!has(k,'alone')?(h.alone-ma)*14:0)):0))});
  const one=(s,skip)=>{const a=A[s];if(a<0)return 0;let c=B[a][s];for(let t=0;t<n;t++){const b=A[t];if(t==s||t==skip||b<0)continue;const d=D[s][t],r=R[a][b];if(d<=NB)c+=W[a][b];if(r==1)c+=d<=NB?150:d<190?20:0;else if(r==2&&d>NB)c+=90+d/20}return c};
  let T=25;for(let i=0;i<30000&&m>1;i++,T*=.9997){const a=rnd(m),b=rnd(m);if(a==b||A[a]<0&&A[b]<0)continue;const c0=one(a)+one(b,a);[A[a],A[b]]=[A[b],A[a]];const d=one(a)+one(b,a)-c0;if(d>0&&Math.random()>=Math.exp(-d/T))[A[a],A[b]]=[A[b],A[a]]}
  for(let s=0;s<m;s++)seatL[s].kid=A[s]<0?null:S.kids[A[s]].id;
  if(out>0)toast(`${out} ${out==1?'Kind hat':'Kinder haben'} keinen Platz. Es fehlen Plätze im Zimmer.`);
  return true;
}
const broken=()=>issues().map(i=>i.t);
function issues(){const at=new Map(seats().filter(s=>s.kid).map(s=>[s.kid,s])),o=[];for(const r of S.rules){const a=at.get(r.a),b=at.get(r.b);if(!a||!b)continue;const d=dist(a,b)<=NB,x=nameOf(kid(r.a)),y=nameOf(kid(r.b));if(r.k=='apart'&&d)o.push({t:`${x} und ${y} sitzen nebeneinander.`,a,b,k:'apart'});if(r.k=='near'&&!d)o.push({t:`${x} und ${y} sitzen nicht nebeneinander.`,a,b,k:'near'})}
  const st=seats().filter(s=>!s.off),oc=st.filter(s=>s.kid),R={front:ranks(st,s=>frontD(s)),window:ranks(st,s=>toType(s,'win',S.items)),door:ranks(st,s=>toType(s,'door',S.items))};
  st.forEach((s,i)=>{const k=kid(s.kid);for(const w of k?.wish||[]){const bad=w=='alone'?!lone(s,oc):w=='back'?R.front[i]<.55:R[w]&&R[w][i]>.42;if(bad)o.push({t:`${nameOf(k)} sitzt nicht ${WISH[w]}.`,a:s})}});return o}
function put(kidId,seatId){const t=byId(seatId),f=seats().find(s=>s.kid==kidId);if(!t||f==t)return;if(f)f.kid=t.kid;t.kid=kidId;t.off=false}
function clusters(){const s=reading(seats()),g=new Map;let n=0;for(const a of s){if(g.has(a))continue;const q=[a];g.set(a,n);while(q.length){const c=q.pop();for(const b of s)if(!g.has(b)&&dist(b,c)<=NB){g.set(b,n);q.push(b)}}n++}return g}

$('mix').onclick=()=>{pick=null;closeMenu();mixed(()=>distribute(false))};
$('abc').onclick=()=>{mixed(()=>distribute(true))};
$('empty').onclick=()=>{seats().forEach(s=>{if(!s.lock)s.kid=null});commit()};
$('shift').onclick=()=>{const l=reading(seats().filter(s=>!s.off&&!s.lock)),k=l.map(s=>s.kid);l.forEach((s,i)=>s.kid=k[(i-1+k.length)%k.length]??null);commit()};
$('coltable').onclick=()=>{clusters().forEach((n,s)=>s.color=COL[n%7]);commit()};
$('colone').onclick=()=>{seats().forEach(s=>s.color=pen);commit()};
for(const[i,k]of[['og','g'],['oh','h'],['oe','e'],['of','f'],['ol','last'],['ol2','last']])$(i).onchange=e=>{S.opt[k]=e.target.checked;commit()};
$('psave').onclick=()=>{const d=new Date;S.plans.unshift({id:uid(),name:$('pname').value.trim()||'Plan vom '+d.toLocaleDateString('de-CH'),date:d.toLocaleDateString('de-CH'),room:structuredClone(S.room),items:structuredClone(S.items)});$('pname').value='';commit();toast('Plan gespeichert.')};
$('plans').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=S.plans.find(p=>p.id==b.dataset.p);if(b.classList.contains('x')){S.plans=S.plans.filter(q=>q!=p);toast('Plan gelöscht. Mit «Rückgängig» kommt er zurück.')}else{S.room=structuredClone(p.room);S.items=structuredClone(p.items);S.items.forEach(i=>{if(i.kid&&!kid(i.kid))i.kid=null});sel.clear()}commit();if(!b.classList.contains('x'))fit()};

/* ---------- Oberfläche ---------- */
const dots=(cur)=>COL.map((c,i)=>`<button type="button" data-col="${c}" aria-label="Farbe ${i+1}" style="background:${c};${c==cur?'outline:3px solid var(--ink);outline-offset:1px':''}"></button>`).join('');
function ui(){if(!S)return;uiLock();
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==tab));
  heads();for(const t of['kl','zi','pl','am'])$(t).hidden=t!=tab;
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
  if(tab=='kl')uiClass();if(tab=='zi')uiRoom();if(tab=='pl')uiPlan();if(tab=='am')uiJobs();
}
function uiClass(){
  $('kcount').textContent=`Klasse: ${S.kids.length} ${S.kids.length==1?'Kind':'Kinder'}`;$('sample').hidden=!S.sample;$('ol').checked=!!S.opt.last;uiKids();
  const op=S.kids.map(k=>`<option value="${esc(k.id)}">${esc(nameOf(k))}</option>`).join('');for(const i of['ra','rb']){const v=$(i).value;$(i).innerHTML=op;if(kid(v))$(i).value=v}
  if($('ra').value==$('rb').value&&S.kids[1])$('rb').value=S.kids[$('ra').value==S.kids[1].id?0:1].id;
  $('rcount').textContent=S.rules.length||'';$('rules').innerHTML=S.rules.map((r,i)=>`<div class="rule"><span>${esc(nameOf(kid(r.a)))} und ${esc(nameOf(kid(r.b)))} ${r.k=='near'?'nebeneinander':'nicht nebeneinander'}</span><button class="x" data-r="${i}" aria-label="Regel entfernen">×</button></div>`).join('')||'<p class="soft">Noch keine Regeln. Der Zufallsgenerator hält sie beim Verteilen ein, soweit es geht.</p>';
}
const rule=k=>()=>{const a=$('ra').value,b=$('rb').value;if(!a||a==b)return toast('Zwei verschiedene Kinder wählen.');addRule(a,b,k);commit()};
$('rapart').onclick=rule('apart');$('rnear').onclick=rule('near');
$('rules').onclick=e=>{const b=e.target.closest('button');if(b){S.rules.splice(+b.dataset.r,1);commit()}};

function uiRoom(){
  const b=box();if(document.activeElement!=$('rw'))$('rw').value=(b.w/100).toFixed(1);if(document.activeElement!=$('rh'))$('rh').value=(b.h/100).toFixed(1);
  $('pen').innerHTML=dots(pen);$('shape').setAttribute('aria-pressed',shape);
  if(document.activeElement!=$('layn'))$('layn').value=S.kids.filter(k=>!k.out).length||24;
  $('ots').checked=view.ts;const fl=fixSet();$('fixall').setAttribute('aria-pressed',fl.length>0&&fl.every(isFix));$('fixall').textContent=fl.length>0&&fl.every(isFix)?'Einrichtung ist festgemacht':'Einrichtung festmachen';uiCat();props();
}
function props(){
  const p=[...sel].map(byId).filter(Boolean),d=$('props');d.hidden=!p.length;if(!p.length||d.contains(document.activeElement)&&document.activeElement.tagName=='INPUT')return;
  if(p.length>1){d.innerHTML=`<h2 style="margin:0">${p.length} Objekte gewählt</h2><div class="row"><button class="g" data-al="x">Untereinander ausrichten</button><button class="g" data-al="y">In eine Reihe</button><button class="g" data-al="d">Gleiche Abstände</button></div>${p.some(i=>i.type=='seat')?`<div class="dots">${dots()}</div>`:''}`;return}
  const i=p[0],f=(k,l,v)=>`<label class="f">${l}<input type="number" id="p-${k}" data-p="${k}" value="${Math.round(v)}"></label>`;
  d.innerHTML=`<h2 style="margin:0">${C[i.type].n}</h2>${i.type=='seat'?`<div class="dots">${dots(i.color)}</div>`:`<label class="f">Beschriftung<input id="p-label" data-p="label" value="${esc(i.label||'')}"></label>`}<div class="row">${f('w','Breite cm',i.w)}${C[i.type].on=='mid'?'':f('h','Tiefe cm',i.h)}${f('r','Winkel',((i.r%360)+360)%360)}</div>${i.type=='door'?'<div class="row"><button class="g" data-do="mir">Anschlag wechseln</button><button class="g" data-do="out">Innen / aussen</button></div>':''}${i.fix?'<p class="soft">Festgemacht. Zum Ändern beim Möbel «Lösen» wählen.</p>':''}`;if(i.fix)d.querySelectorAll('input,button').forEach(x=>x.disabled=true);
}
$('props').onchange=e=>{const i=byId([...sel][0]),k=e.target.dataset.p;if(!k||!i)return;const v=e.target.value;
  if(k=='label')i.label=v;else if(k=='r'){const g=group([i.id]);turn(g,num(v)-i.r,i.x,i.y)}else i[k]=Math.max(5,Math.min(2000,num(v,50)));e.target.blur();commit()};
$('props').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=[...sel].map(byId);
  if(b.dataset.col)p.forEach(i=>{if(i.type=='seat')i.color=b.dataset.col});if(b.dataset.do)p[0][b.dataset.do]=!p[0][b.dataset.do];
  const m=b.dataset.al;if(m&&loose(p).length){const q=loose(p).filter(i=>!(i.type=='seat'&&p.some(t=>isT(t)&&inside(t,i.x,i.y))));const mv=(i,x,y)=>{const dx=x-i.x,dy=y-i.y;group([i.id]).forEach(o=>{o.x+=dx;o.y+=dy})};
    if(m=='d'){const X=Math.max(...q.map(i=>i.x))-Math.min(...q.map(i=>i.x))>Math.max(...q.map(i=>i.y))-Math.min(...q.map(i=>i.y))?'x':'y';q.sort((a,b)=>a[X]-b[X]);const a=q[0][X],z=q.at(-1)[X];q.forEach((i,n)=>{const v=a+(z-a)*n/(q.length-1||1);X=='x'?mv(i,v,i.y):mv(i,i.x,v)})}
    else{const v=q.reduce((s,i)=>s+i[m],0)/q.length;q.forEach(i=>m=='x'?mv(i,v,i.y):mv(i,i.x,v))}}
  commit()};
$('pen').onclick=e=>{const c=e.target.dataset.col;if(c){pen=c;uiRoom();if(arm=='seat')setArm('seat')}};
$('fillseats').onclick=()=>{const n=S.items.length;S.items.filter(isT).forEach(t=>fillTable(t,S.items));const a=S.items.length-n;commit();toast(a?`${a} Plätze eingezeichnet.`:'Alle Tische haben schon Plätze.')};
$('dolay').onclick=()=>{const n=Math.max(1,Math.min(60,num($('layn').value,24)));sel.clear();const ok=layout($('lay').value,n);commit();fit();if(!ok)toast('Für so viele Plätze ist das Zimmer eng. Tische von Hand nachrücken oder andere Anordnung wählen.')};
$('clear').onclick=()=>{const n=S.items.some(isFix);S.items=S.items.filter(isFix);sel.clear();commit();toast((n?'Zimmer geleert, Festgemachtes bleibt.':'Zimmer geleert.')+' Mit «Rückgängig» kommt alles zurück.')};
$('shape').onclick=()=>{shape=!shape;sel.clear();setArm(null);hint(shape?'Eckpunkte ziehen. Runden Punkt in der Wand ziehen: neue Ecke. Doppelklick auf eine Ecke entfernt sie.':'');ui();render()};
function setDim(a,val){const b=box(),o=a?b.y:b.x,s=a?b.h:b.w,v=Math.max(200,Math.min(3000,num(val,8)*100)),an=anchors();S.room.forEach(p=>p[a]=Math.round(o+(p[a]-o)*v/s));reAnchor(an)}
for(const[i,a]of[['rw',0],['rh',1]])$(i).onchange=e=>{setDim(a,e.target.value);e.target.blur();commit();fit()};
document.querySelectorAll('.cat[data-c]').forEach(d=>{d.innerHTML=Object.entries(C).filter(([,c])=>c.c==d.dataset.c).map(([k,c])=>`<button data-arm="${k}"><svg></svg>${c.n}</button>`).join('')});
function thumbs(){const P=pal();document.querySelectorAll('.cat button').forEach(b=>{const i=mk(b.dataset.arm,0,0),d=i.type=='door';const W=Math.max(i.w+8,i.h*1.5+8,60),H=d?W:Math.max(i.h+8,W/1.5);b.firstChild.setAttribute('viewBox',`${-W/2} ${d?-12:-H/2} ${W} ${H}`);b.firstChild.innerHTML=draw({...i,...(C[i.type].on=='in'?{h:22}:{})},P,{mini:1})})}
function setArm(t){arm=t;ghost=ghosts=null;document.querySelectorAll('[data-arm]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.arm==t));if(t){shape=false;$('shape').setAttribute('aria-pressed',false);sel.clear()}hint(t=='seat'?'Auf jeden Platz tippen. Nochmals auf «Platz einzeichnen» drücken, wenn Sie fertig sind.':t&&C[t].s?`Antippen stellt einen Tisch auf. Ziehen stellt eine ganze Reihe auf.`:t?`Im Plan antippen, wo ${C[t].n} hin soll.`:'');render()}
/* Aus dem Katalog: antippen oder direkt in den Plan ziehen */
let cd=null;
function bindArm(b){b.onclick=()=>{if(cd?.used){cd=null;return}setArm(arm==b.dataset.arm?null:b.dataset.arm);if(arm&&innerWidth<=820)toast('Jetzt oben im Plan antippen.')};b.onpointerdown=e=>{if(e.pointerType=='mouse')cd={t:b.dataset.arm,x:e.clientX,y:e.clientY}}}
document.querySelectorAll('[data-arm]').forEach(bindArm);
addEventListener('pointermove',e=>{if(!cd||cd.used&&!cd.drag)return;if(!cd.drag&&Math.hypot(e.clientX-cd.x,e.clientY-cd.y)>8){cd.drag=cd.used=true}if(cd.drag){ghostAt(cd.t,toW(e.clientX,e.clientY));render()}});
addEventListener('pointerup',e=>{if(cd?.drag){const r=svg.getBoundingClientRect();if(e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom)place(cd.t,toW(e.clientX,e.clientY));ghost=null;cd.drag=false;render();setTimeout(()=>cd=null)}else cd=null});
function snapNew(it){if(it.type=='seat'){let b=null;for(const t of S.items.filter(isT))if(inside(t,it.x,it.y))for(const[x,y]of slots(t)){const d=Math.hypot(x-it.x,y-it.y);if(!S.items.some(i=>i.type=='seat'&&i!=it&&Math.hypot(i.x-x,i.y-y)<28)&&(!b||d<b.d))b={x,y,d,r:t.r}}if(b&&b.d<60){it.x=b.x;it.y=b.y;it.r=b.r}return}wallSnap(it)||snap(it)}
function wallSnap(it){if(!C[it.type].on)return false;const n=near(it.x,it.y);if(n.d>70)return false;onWall(it,n.i,n.f);return true}
function snap(it){const q=Math.round(it.r/90)%2,w=q?it.h:it.w,h=q?it.w:it.h;it.x=Math.round((it.x-w/2)/5)*5+w/2;it.y=Math.round((it.y-h/2)/5)*5+h/2}
function ghostAt(t,p){ghost=t=='seat'?seat(p.x,p.y):mk(t,p.x,p.y);snapNew(ghost)}
function place(t,p){const it=t=='seat'?seat(p.x,p.y):mk(t,p.x,p.y);snapNew(it);S.items.push(it);used(t);if(C[t].s&&view.ts)fillTable(it,S.items);if(t!='seat'){setArm(null);sel=new Set([it.id])}commit();return it}

function uiPlan(){uiMix();
  $('og').checked=S.opt.g;$('oh').checked=S.opt.h;$('oe').checked=S.opt.e;$('of').checked=S.opt.f;document.querySelectorAll('#nsize button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.n==S.opt.size));$('ol2').checked=!!S.opt.last;$('ogl').hidden=!S.kids.some(k=>k.g);
  const at=new Set(seats().map(s=>s.kid)),U=S.kids.filter(k=>!at.has(k.id)&&!k.out),free=seats().filter(s=>!s.kid&&!s.off).length,w=broken();
  $('ucount').textContent=U.length?`Noch ohne Platz: ${U.length}`:'Alle Kinder haben einen Platz';
  $('chips').innerHTML=U.map(k=>`<button data-k="${esc(k.id)}" aria-pressed="${pick==k.id}">${esc(listName(k))}</button>`).join('')||`<p class="soft">Platz antippen, um den Namen zu wählen. Auf einen anderen Platz ziehen, um zu tauschen.</p>`;
  const rn=S.rules.length+S.kids.reduce((a,k)=>a+(k.wish?.length||0),0);$('warn').className=w.length||U.length>free?'bad':rn&&!U.length?'':'no';
  $('warn').textContent=U.length>free?`Es fehlen ${U.length-free} Plätze. Im Zimmer weitere einzeichnen.`:w.length?w.join(' '):rn?(U.length?`${rn} ${rn==1?'Regel oder Wunsch':'Regeln und Wünsche'} aktiv.`:'Alle Regeln und Wünsche sind erfüllt.')+(free?` ${free} ${free==1?'Platz':'Plätze'} frei.`:''):`Keine Regeln gesetzt.${free?` ${free} ${free==1?'Platz':'Plätze'} frei.`:''}`;
  $('pcount').textContent=S.plans.length||'';$('plans').innerHTML=S.plans.map(p=>`<div class="plan"><button data-p="${esc(p.id)}" title="Plan öffnen">${planPic(p)}<b>${esc(p.name)}</b><span class="soft">${esc(p.date)}</span></button><button class="x" data-p="${esc(p.id)}" aria-label="Plan ${esc(p.name)} löschen" title="Löschen">×</button></div>`).join('')||'<p class="soft">Speichern Sie fertige Pläne hier. Sie merken sich auch die Anordnung der Tische.</p>';
  const H=S.plans.length?history():null;$('fair').hidden=!H;if(H)$('fair').innerHTML=`<summary>Wer sass wie oft vorne?</summary><table><tr><th>Kind</th><th>vorne</th><th>allein</th><th>Pläne</th></tr>${S.kids.map(k=>[k,H.get(k.id)]).sort((a,b)=>b[1].front-a[1].front).map(([k,h])=>`<tr><td>${esc(listName(k))}</td><td>${h.front}</td><td>${h.alone}</td><td>${h.n}</td></tr>`).join('')}</table>`;
}
let kd=null;
$('chips').onpointerdown=e=>{const b=e.target.closest('button');if(b){kd={id:b.dataset.k,x:e.clientX,y:e.clientY,b,pid:e.pointerId};}};
addEventListener('pointermove',e=>{if(!kd)return;if(Math.hypot(e.clientX-kd.x,e.clientY-kd.y)>8)kd.m=true;if(kd.m){const p=toW(e.clientX,e.clientY);ghost={...seat(p.x,p.y),kid:kd.id};drop=seatAt(p)?.id;render()}});
addEventListener('pointerup',()=>{if(!kd)return;const k=kd;kd=null;if(k.m){const d=drop;ghost=drop=null;if(d){put(k.id,d);commit()}else render()}else{pick=pick==k.id?null:k.id;hint(pick?`Jetzt den Platz für ${nameOf(kid(pick))} antippen.`:'');ui()}});
$('chips').onclick=e=>{if(e.detail==0){const b=e.target.closest('button');if(b){pick=b.dataset.k;hint(`Jetzt den Platz für ${nameOf(kid(pick))} antippen.`);ui()}}};
addEventListener('pointercancel',()=>{kd=cd=null;ghost=drop=null;render()});
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;if(found)endFind();shape=false;sel.clear();pick=null;setArm(null);closeMenu();ui();render()});

/* ---------- Bearbeiten ---------- */
const group=ids=>{const s=new Set(ids);for(const id of ids){const t=byId(id);if(t&&isT(t))seats().forEach(x=>inside(t,x.x,x.y)&&s.add(x.id))}return[...s].map(byId).filter(Boolean)};
function turn(g,a,cx,cy){g.forEach(i=>{const[x,y]=rot(i.x-cx,i.y-cy,a);i.x=cx+x;i.y=cy+y;i.r=(((i.r+a)%360)+360)%360})}
const centre=g=>[(Math.min(...g.map(i=>i.x))+Math.max(...g.map(i=>i.x)))/2,(Math.min(...g.map(i=>i.y))+Math.max(...g.map(i=>i.y)))/2];
const act={
 mir(){const i=byId([...sel][0]);i.mir=!i.mir;commit()},
 fix(){const l=[...sel].map(byId),on=!l.every(isFix);l.forEach(i=>i.fix=on);commit();toast(on?'Festgemacht. Zum Verschieben antippen und «Lösen» wählen.':'Gelöst.')},
 rot(){const g=loose(group([...sel]));if(!g.length)return;const o=sel.size==1?byId([...sel][0]):null,[x,y]=o?[o.x,o.y]:centre(g);turn(g,90,x,y);commit()},
 dup(){paste(group([...sel]))},
 seats(){[...sel].map(byId).filter(isT).forEach(t=>fillTable(t,S.items));commit()},
 del(){const d=new Set(loose(group([...sel])).map(i=>i.id));if(!d.size)return toast('Festgemacht. Zuerst «Lösen» wählen.');S.items=S.items.filter(i=>!d.has(i.id));sel.clear();commit()}};
function paste(g){const n=structuredClone(g).map(i=>({...i,id:uid(),fix:undefined,x:i.x+30,y:i.y+30,...(i.type=='seat'?{kid:null,lock:false}:{})}));S.items.push(...n);sel=new Set(n.map(i=>i.id));commit()}
let barKey='';
function bar(){const b=$('bar');let k='',h='',nearB=false;
  if(showing){k=['show',!!cover,!!fly,view.lean,view.vivid,view.tempo,view.snd,bset].join();h=fly?'<button data-s="skip">Überspringen</button><button data-s="end">Beenden</button>':bset?`<button data-s="lean" aria-pressed="${!!view.lean}">Ohne Möbel</button><button data-s="vivid" aria-pressed="${!!view.vivid}">Kräftige Farben</button><button data-s="tempo">Tempo: ${TEMPO[view.tempo??1][0]}</button><button data-s="snd" aria-pressed="${view.snd!==false}">Ton</button><button class="main" data-s="set">Zurück</button>`:`<button class="main" data-s="draw">Auslosung starten</button><button data-s="cover">${cover?'Alle zeigen':'Namen verdecken'}</button>${cover?'<button data-s="next">Nächsten Namen aufdecken</button>':''}<button data-s="kid">Zufallskind</button><button data-s="set">Einstellungen</button><button data-s="end">Beenden</button>`}
  else if(tab=='zi'&&sel.size&&!ptr.size&&!arm&&!shape){const l=[...sel].map(byId).filter(Boolean),t=l.some(isT),c=l.filter(i=>i.type=='seat'),d=l.length==1&&l[0].type=='door';nearB=l.length>0;const fx=l.length>0&&l.every(isFix);k='sel'+t+d+fx+(c.length?c[0].color:'');h=fx?'<button data-b="fix">Lösen</button><button data-b="dup">Kopieren</button>':`<button data-b="rot">Drehen</button><button data-b="dup">Kopieren</button>${c.length<l.length?'<button data-b="fix">Festmachen</button>':''}${t?'<button data-b="seats">Plätze drauf</button>':''}${d?'<button data-b="mir">Anschlag</button>':''}<button data-b="del">Löschen</button>${c.length==l.length&&l.length?`<span class="dots">${dots(c[0].color)}</span>`:''}`;if(!l.length)h=''}
  b.hidden=!h;if(k!=barKey){barKey=k;b.innerHTML=h}b.classList.toggle('near',nearB);if(!nearB||!h){b.style.left=b.style.top='';return}
  const A=[...sel].map(byId).filter(Boolean).map(aabb),p=toS(Math.min(...A.map(a=>a.l)),Math.min(...A.map(a=>a.t))),q=toS(Math.max(...A.map(a=>a.r)),Math.max(...A.map(a=>a.b))),W0=$('stage').clientWidth,H0=$('stage').clientHeight,w=b.offsetWidth,hh=b.offsetHeight,lo=Math.min(p.y,q.y),hi=Math.max(p.y,q.y),g=coarse?36:20;
  let y=hi+g;if(y+hh>H0-8)y=lo-hh-(coarse?72:50);b.style.left=Math.max(8,Math.min(W0-w-8,(p.x+q.x)/2-w/2))+'px';b.style.top=Math.max(8,Math.min(H0-hh-8,y))+'px'}
$('bar').onclick=e=>{const d=e.target.dataset;if(d.col){[...sel].map(byId).forEach(i=>{if(i?.type=='seat')i.color=d.col});commit()}if(d.b)act[d.b]();if(d.s)show[d.s]()};

/* ---------- Platz-Menü ---------- */
let menuSeat=null;
function closeMenu(){menuSeat=null;$('menu').hidden=true}
function openMenu(s){menuSeat=s.id;const m=$('menu'),k=kid(s.kid);
  m.innerHTML=`<div class="row"><b style="flex:1">${k?esc(listName(k)):'Freier Platz'}</b><button data-m="close" aria-label="Schliessen" style="flex:none;border:0">×</button></div><input id="msearch" placeholder="Name suchen" aria-label="Name suchen"><div class="l"></div><div class="row"><button data-m="lock" aria-pressed="${s.lock}">Fixieren</button><button data-m="off" aria-pressed="${s.off}">Frei lassen</button>${k?'<button data-m="clear">Leeren</button>':''}</div><div class="dots">${dots(s.color)}</div>`;
  const list=()=>{const q=$('msearch').value.toLowerCase(),at=new Set(seats().map(x=>x.kid));m.querySelector('.l').innerHTML=S.kids.filter(x=>!x.out&&x.id!=s.kid&&nameOf(x,1).toLowerCase().includes(q)).sort((a,b)=>at.has(a.id)-at.has(b.id)||nameOf(a).localeCompare(nameOf(b),'de')).map(x=>`<button data-k="${esc(x.id)}"><span>${esc(listName(x))}</span>${at.has(x.id)?'<span class="soft">tauschen</span>':''}</button>`).join('')||'<p class="soft">Kein Name gefunden.</p>'};
  list();$('msearch').oninput=list;$('msearch').onkeydown=e=>{if(e.key=='Enter')m.querySelector('.l button')?.click()};
  m.hidden=false;const p=toS(s.x,s.y),W=$('stage').clientWidth,H=$('stage').clientHeight,r=Math.max(s.w,s.h)/2*V.z+10;let x=p.x+r;if(x+278>W)x=p.x-r-270;m.style.left=Math.max(8,Math.min(W-278,x))+'px';m.style.top=Math.max(8,Math.min(H-m.offsetHeight-8,p.y-90))+'px';
  if(matchMedia('(pointer:fine)').matches)$('msearch').focus()}
$('menu').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=byId(menuSeat),a=b.dataset.m;if(!s||a=='close')return closeMenu();
  if(b.dataset.k)put(b.dataset.k,s.id);if(b.dataset.col)s.color=b.dataset.col;if(a=='lock')s.lock=!s.lock;if(a=='off'){s.off=!s.off;if(s.off){s.kid=null;s.lock=false}}if(a=='clear'){s.kid=null;s.lock=false}closeMenu();commit()};

/* ---------- Zeiger ---------- */
const ptr=new Map;let D=null,pinch=null,lastTap={t:0};
const seatAt=p=>seats().reverse().find(s=>inside(s,p.x,p.y,6));
const hit=p=>ordered().reverse().find(i=>inside(i,p.x,p.y,Math.max(0,9/V.z-Math.min(i.w,i.h)/2)));
svg.onpointerdown=e=>{
  document.activeElement?.blur?.();const wasMenu=menuSeat;closeMenu();svg.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptr.size==2){clearTimeout(lpT);const[a,b]=[...ptr.values()];if(D?.before){S=JSON.parse(last)}D=null;gl=ghost=ghosts=mq=drop=null;pinch={d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2};return}
  const p=toW(e.clientX,e.clientY),touch=e.pointerType=='touch';D={sx:e.clientX,sy:e.clientY,p,vx:V.x,vy:V.y,moved:false,k:'pan',wasMenu};
  if(e.button==1||e.button==2||space)return;
  if(showing)return;
  if(tab!='zi'){const s=seatAt(p);if(s){D.k='seat';D.s=s;if(touch||e.pointerType=='pen')holdLock(s)}return}
  if(arm){D.k='arm';ghostAt(arm,p);render();return}
  const hr=(coarse?30:13)/V.z,h=handles.filter(h=>Math.hypot(h.x-p.x,h.y-p.y)<hr).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  if(h){D.before=true;
    if(h.t=='corner'||h.t=='mid'){D.an=anchors();
      if(h.t=='corner'&&lastTap.i===h.i&&Date.now()-lastTap.t<400&&S.room.length>3){S.room.splice(h.i,1);S.items.forEach(wallSnap);D=null;lastTap={t:0};commit();return}
      lastTap={i:h.i,t:Date.now()};D.k='corner';D.i=h.i;D.mid=h.t=='mid';return}
    D.k=h.t;D.it=byId([...sel][0]);D.g=group([D.it.id]);D.o=structuredClone(D.it);return}
  if(shape)return;
  const i=hit(p);
  if(i?.fix&&!(e.shiftKey||e.ctrlKey||e.metaKey)){if(!touch){D.k='mq';D.keep=new Set}D.empty=true;D.tap=i;return}
  if(i){if(e.shiftKey||e.ctrlKey||e.metaKey){sel.has(i.id)?sel.delete(i.id):sel.add(i.id)}else if(!sel.has(i.id))sel=new Set([i.id]);
    D.k='move';D.before=true;D.it=i;D.g=loose(group([...sel])).map(o=>({o,x:o.x,y:o.y,r:o.r}));ui();render();return}
  if(!touch){D.k='mq';D.keep=e.shiftKey?new Set(sel):new Set}D.empty=true;
};
svg.onpointermove=e=>{
  if(arm&&!ptr.size){ghostAt(arm,toW(e.clientX,e.clientY));render();return}
  if(!ptr.has(e.pointerId))return;ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&ptr.size>=2){const[a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y),x=(a.x+b.x)/2,y=(a.y+b.y)/2,r=svg.getBoundingClientRect();V.x+=x-pinch.x;V.y+=y-pinch.y;const f=d/pinch.d;pinch={d,x,y};zoom(f,x-r.left,y-r.top);return}
  if(!D)return;const p=toW(e.clientX,e.clientY),dx=p.x-D.p.x,dy=p.y-D.p.y;
  if(!D.moved){if(Math.hypot(e.clientX-D.sx,e.clientY-D.sy)<(e.pointerType=='touch'?9:4))return;D.moved=true;clearTimeout(lpT)}
  if(D.k=='pan'){V.x=D.vx+e.clientX-D.sx;V.y=D.vy+e.clientY-D.sy}
  if(D.k=='arm'){if(C[arm].s){ghost=null;ghosts=rowOf(arm,D.p,p)}else ghostAt(arm,p)}
  if(D.k=='seat'&&D.s.kid){ghost={...D.s,x:p.x,y:p.y};const t=seatAt(p);drop=t&&t!=D.s?t.id:null}
  if(D.k=='mq'){mq={x:D.p.x,y:D.p.y,a:p.x,b:p.y};const l=Math.min(mq.x,mq.a),r=Math.max(mq.x,mq.a),t=Math.min(mq.y,mq.b),b=Math.max(mq.y,mq.b);sel=new Set(D.keep);S.items.forEach(i=>i.x>=l&&i.x<=r&&i.y>=t&&i.y<=b&&!i.fix&&sel.add(i.id))}
  if(D.k=='move'){const m=D.g.find(g=>g.o==D.it);D.it.x=m.x+dx;D.it.y=m.y+dy;D.it.r=m.r;
    if(sel.size==1&&C[D.it.type].on&&wallSnap(D.it));else if(D.it.type=='seat'&&sel.size==1){snapNew(D.it);}else if(!e.altKey)guide(D.it,D.mv??=new Set(D.g.map(g=>g.o.id)));else gl=null;
    const ax=D.it.x-m.x,ay=D.it.y-m.y;D.g.forEach(g=>{if(g!=m){g.o.x=g.x+ax;g.o.y=g.y+ay}})}
  if(D.k=='rot'){let a=Math.atan2(p.y-D.it.y,p.x-D.it.x)*180/Math.PI+90;a=Math.round(a/(e.altKey?1:15))*(e.altKey?1:15);turn(D.g,a-D.it.r,D.it.x,D.it.y)}
  if(D.k=='size'){const o=D.o,[a,b]=rot(p.x-o.x,p.y-o.y,-o.r);let w=Math.max(10,Math.round((a+o.w/2)/5)*5),h=C[o.type].on=='mid'?o.h:Math.max(5,Math.round((b+o.h/2)/5)*5);const[x,y]=rot((w-o.w)/2,(h-o.h)/2,o.r);Object.assign(D.it,{w,h,x:o.x+x,y:o.y+y})}
  if(D.k=='corner'){const an=D.an;let x=Math.round(p.x/10)*10,y=Math.round(p.y/10)*10;if(D.mid){D.i++;S.room.splice(D.i,0,[x,y]);D.mid=false;D.an.forEach(o=>{if(o.i>=D.i)o.i++;else if(o.i==D.i-1){if(o.f<.5)o.f*=2;else{o.i++;o.f=o.f*2-1}}})}
    const R=S.room,n=R.length;for(const q of[R[(D.i+n-1)%n],R[(D.i+1)%n]]){if(Math.abs(q[0]-x)<16)x=q[0];if(Math.abs(q[1]-y)<16)y=q[1]}R[D.i]=[x,y];reAnchor(D.an)}
  render();
};
const up=e=>{clearTimeout(lpT);gl=null;ptr.delete(e.pointerId);if(pinch){if(!ptr.size)pinch=null;return}const d=D;D=null;if(!d){render();return}
  const p=toW(e.clientX,e.clientY);
  if(d.k=='arm'){const a=arm,g=ghosts;ghost=ghosts=null;if(e.type=='pointerup'){if(g&&d.moved){g.length?placeRow(g):render();return}if(a=='seat'){const s=!d.moved&&seatAt(p);if(s){s.color=pen;commit()}else place(a,p)}else place(a,p)}return}
  if(d.k=='seat'){const t=drop;ghost=drop=null;if(d.moved&&t){const o=byId(t);if(!o.off){[d.s.kid,o.kid]=[o.kid,d.s.kid];[d.s.lock,o.lock]=[false,false]}commit()}else if(!d.moved){if(pick){put(pick,d.s.id);pick=null;hint('');commit()}else{render();if(d.wasMenu!=d.s.id)openMenu(d.s)}}else render();return}
  if(d.k=='corner'){S.items.forEach(i=>{if(C[i.type].on&&near(i.x,i.y).d<30)wallSnap(i)});commit();return}
  mq=null;if(d.empty&&!d.moved)sel=d.tap?new Set([d.tap.id]):new Set;
  if(d.before)commit();else{ui();render()}};
svg.onpointerup=up;svg.onpointercancel=e=>{gl=null;if(D?.before)S=JSON.parse(last);D=null;ghost=ghosts=drop=mq=null;ptr.delete(e.pointerId);if(!ptr.size)pinch=null;render()};
svg.onpointerleave=()=>{if(arm&&!ptr.size){ghost=null;render()}};
svg.addEventListener('wheel',e=>{e.preventDefault();const r=svg.getBoundingClientRect();zoom(Math.exp(-e.deltaY*(e.deltaMode?.04:.0015)),e.clientX-r.left,e.clientY-r.top)},{passive:false});
$('zin').onclick=()=>zoom(1.25);$('zout').onclick=()=>zoom(.8);$('fit').onclick=()=>{closeMenu();fit()};$('flip').onclick=()=>{flip=!flip;closeMenu();fit();toast(flip?'Sicht gedreht: die Vorderseite ist unten.':'Normale Sicht.')};
let space=false;addEventListener('keyup',e=>{if(e.key==' ')space=false});
addEventListener('keydown',e=>{if(!S)return;
  if(e.key=='Escape'){if(jobsOn){endJobs();return}if(ti>=0){tour(-1);return}if(helpOn)setHelp(false);if(showing&&!document.querySelector('dialog[open]'))show.end();setArm(null);pick=null;closeMenu();sel.clear();ui();render();return}
  const k=e.key.toLowerCase(),c=e.ctrlKey||e.metaKey;
  if(c&&k=='f'&&!showing&&!jobsOn&&!home&&!document.querySelector('dialog[open]')){e.preventDefault();if(!view.side)setSide(true);if(tab!='pl')document.querySelector('[data-t=pl]').click();$('find').focus();$('find').select();return}
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
  if(c&&k=='z'){e.preventDefault();e.shiftKey?step(redo,undo):step(undo,redo);return}if(c&&k=='y'){e.preventDefault();step(redo,undo);return}
  if(k==' '&&e.target.tagName!='BUTTON'){space=true;e.preventDefault()}
  if(!c&&!e.altKey&&!showing&&!jobsOn&&!home&&hotkey(e,k))return;
  if(tab!='zi'||showing)return;
  if(c&&k=='a'){e.preventDefault();sel=new Set(S.items.map(i=>i.id));ui();render()}
  if(c&&k=='v'&&clip){e.preventDefault();paste(clip)}
  if(!sel.size)return;
  if(c&&k=='c'){clip=structuredClone(group([...sel]))}if(c&&k=='d'){e.preventDefault();act.dup()}
  if(k=='delete'||k=='backspace'){e.preventDefault();act.del()}if(k=='r'&&!c)act.rot();
  const m={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];if(m){e.preventDefault();const s=(e.shiftKey?25:5)*(flip?-1:1);loose(group([...sel])).forEach(i=>{i.x+=m[0]*s;i.y+=m[1]*s});commit()}
});

/* ---------- Beamer ---------- */
let pool=[],run=0;
const show={
 lean(){view.lean=!view.lean;saveView(true);render()},
 set(){bset=!bset;render()},
 vivid(){view.vivid=!view.vivid;saveView(true);document.body.classList.toggle('vivid',view.vivid);render()},
 tempo(){view.tempo=((view.tempo??1)+1)%3;saveView(true);render()},
 snd(){view.snd=view.snd===false;saveView(true);openAudio();ping();render()},
 draw(){openAudio();cover=null;glow=null;hint('');if(!mixed(()=>distribute(false)))return;const l=shuffle(seats().filter(s=>s.kid&&!s.lock&&!s.off));if(!l.length)return toast('Noch keine Kinder oder Plätze.');if(matchMedia('(prefers-reduced-motion:reduce)').matches){render();return}const[,tf,pre]=TEMPO[view.tempo??1],gap=Math.max(260,Math.min(700,14000/l.length))*tf;fly={t:l.map((seat,i)=>({i,seat,land:pre+i*gap,a:Math.random()*6.3,v:(.0008+Math.random()*.0011)*(i%2?1:-1),rx:.12+Math.random()*.33,ry:.1+Math.random()*.3,done:false}))};render();flyRun()},
 skip(){fly.t.forEach(t=>t.done=true);flyEnd();hint('')},
 end(){showing=false;fly=null;cover=null;glow=null;run++;document.body.classList.remove('show','idle','vivid');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});hint('');ui();requestAnimationFrame(fit)},
 cover(){cover=cover?null:new Set;glow=null;hint('');render()},
 next(){const l=shuffle(seats().filter(s=>s.kid&&!cover.has(s.id)));if(!l.length){hint('Alle Namen sind aufgedeckt.');return}cover.add(l[0].id);glow=l[0].id;hint(nameOf(kid(l[0].kid)));render()},
 kid(){const all=seats().filter(s=>s.kid);if(!all.length)return toast('Noch niemand hat einen Platz.');pool=pool.filter(i=>byId(i)?.kid);if(!pool.length)pool=shuffle(all.map(s=>s.id));const win=pool.pop(),me=++run;let n=matchMedia('(prefers-reduced-motion:reduce)').matches?0:14;hint('');
  const go=()=>{if(me!=run)return;if(n-->0){glow=all[rnd(all.length)].id;render();setTimeout(go,60+(14-n)*14)}else{glow=win;if(cover)cover.add(win);hint(nameOf(kid(byId(win).kid)));render()}};go()}};
$('show').onclick=()=>{setHelp(false);setArm(null);shape=false;sel.clear();pick=null;closeMenu();showing=true;bset=false;document.body.classList.toggle('vivid',!!view.vivid);document.body.classList.add('show');wake();document.documentElement.requestFullscreen?.().catch(()=>{});requestAnimationFrame(fit)};

/* ---------- Import ---------- */
let rows=[];
function parseText(t){t=t.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');const l=t.split('\n').find(x=>x.trim())||'',sep=[';','\t',','].map(c=>[c,l.split(c).length]).sort((a,b)=>b[1]-a[1])[0],s=sep[1]>1?sep[0]:'\n',o=[];let r=[],c='',q=false;
  for(let i=0;i<=t.length;i++){const x=t[i];if(q){if(x=='"'&&t[i+1]=='"'){c+='"';i++}else if(x=='"'||x===undefined)q=false;else c+=x;if(x!==undefined)continue}
    if(x=='"'&&!c)q=true;else if(x===undefined||x=='\n'){r.push(c.trim());if(r.some(Boolean))o.push(r);r=[];c=''}else if(x==s){r.push(c.trim());c=''}else c+=x}
  return s=='\n'?o.map(r=>[r[0].replace(/^\s*(\d+[.)]?|[-•*])\s+/,'')]):o}
async function parseXlsx(buf){const dv=new DataView(buf),u8=new Uint8Array(buf);let e=buf.byteLength-22;while(e>=0&&dv.getUint32(e,true)!=0x06054b50)e--;if(e<0)throw 0;const F={},n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const td=new TextDecoder;
  for(let i=0;i<n;i++){const nl=dv.getUint16(p+28,true);F[td.decode(u8.subarray(p+46,p+46+nl))]={m:dv.getUint16(p+10,true),s:dv.getUint32(p+20,true),o:dv.getUint32(p+42,true)};p+=46+nl+dv.getUint16(p+30,true)+dv.getUint16(p+32,true)}
  const get=async f=>{const x=F[f];if(!x)return null;const st=x.o+30+dv.getUint16(x.o+26,true)+dv.getUint16(x.o+28,true),d=u8.slice(st,st+x.s);const t=x.m?await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():td.decode(d);return new DOMParser().parseFromString(t,'application/xml')};
  const ns='*',T=(d,t)=>[...d.getElementsByTagNameNS(ns,t)],ss=await get('xl/sharedStrings.xml'),str=ss?T(ss,'si').map(s=>T(s,'t').filter(t=>t.parentNode.localName!='rPh').map(t=>t.textContent).join('')):[];
  const sh=Object.keys(F).filter(f=>/^xl\/worksheets\/[^/]+\.xml$/.test(f)).sort((a,b)=>a.localeCompare(b,'de',{numeric:true}));
  for(const f of sh){const d=await get(f),o=T(d,'row').map(r=>{const a=[];T(r,'c').forEach((c,i)=>{const L=(c.getAttribute('r')||'').replace(/\d/g,'');const x=L?[...L].reduce((s,ch)=>s*26+ch.charCodeAt(0)-64,0)-1:i,v=T(c,'v')[0]?.textContent??T(c,'t').map(t=>t.textContent).join('');a[x]=(c.getAttribute('t')=='s'?str[+v]:v)||''});return Array.from(a,v=>(v||'').trim())}).filter(r=>r.some(Boolean));if(o.length)return o}
  return[]}
const H=[['first',/^(vor|ruf)name|^first ?name|^prénom/i],['last',/^(nach|familien)name|^name$|^last ?name|^nom$/i],['g',/^geschl|^sex$|^gender|^m\/w|^w\/m/i],['full',/^(schüler([*:_]?in(nen)?)?( und schüler)?|kind(er)?|lernende[r]?|sus|name,? vorname|vorname,? name)$/i]];
const kindOf=s=>s=='Name Vorname'||/^name,? vorname|^nachname,? vorname/i.test(s)?'fullr':/^vorname,? (nach)?name/i.test(s)?'full':H.find(h=>h[1].test(s))?.[0]||'';
let map=[];
function preview(){
  const n=Math.max(0,...rows.map(r=>r.length)),hd=$('ihead').checked,ok=rows.length>0;$('ipre').hidden=!ok;$('irep').disabled=$('iadd').disabled=!ok;if(!ok)return;
  const body=hd?rows.slice(1):rows,O=[['','Ignorieren'],['first','Vorname'],['last','Nachname'],['full','Vorname Nachname'],['fullr','Nachname Vorname'],['g','Geschlecht']];
  const cols=[...Array(n).keys()].slice(0,14);
  $('prev').innerHTML=`<table><tr>${cols.map(c=>`<th><select data-c="${c}" aria-label="Spalte ${c+1}">${O.map(o=>`<option value="${o[0]}"${map[c]==o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></th>`).join('')}</tr>${body.slice(0,40).map(r=>`<tr>${cols.map(c=>`<td>${esc(r[c])}</td>`).join('')}</tr>`).join('')}</table>`;
  const bl=build(),k=bl.length;$('ill').hidden=!bl.some(x=>x.last);$('il').checked=bl.some(x=>x.last);$('irep').textContent=`Klasse ersetzen (${k})`;$('irep').disabled=$('iadd').disabled=!k}
function guess(){
  // Titelzeilen über der Kopfzeile überspringen
  const h=rows.slice(0,8).findIndex(r=>r.some(c=>['first','last','full','fullr'].includes(kindOf(c))));if(h>0)rows=rows.slice(h);const hd=h>=0;$('ihead').checked=hd;const n=Math.max(0,...rows.map(r=>r.length));map=Array(n).fill('');
  if(hd){rows[0].forEach((c,i)=>{const k=kindOf(c);if(k&&!map.includes(k))map[i]=k});if(!map.includes('first')&&map.includes('last')){const i=map.indexOf('last');if(rows.slice(1).filter(r=>/\s/.test(r[i]||'')).length>rows.length/2)map[i]='full'}}
  else{const g=c=>rows.length>1&&rows.every(r=>!r[c]||gen(r[c])),tx=[...Array(n).keys()].filter(c=>rows.some(r=>/\p{L}{2}/u.test(r[c]||''))&&!g(c));[...Array(n).keys()].forEach(c=>{if(g(c)&&rows.some(r=>r[c]))map[c]='g'});
    if(tx.length==1)map[tx[0]]=rows.some(r=>/\S\s+\S/.test(r[tx[0]]||''))?'full':'first';else if(tx.length>1){const cm=/^[^,;\t\n]+, /.test($('itext').value);map[tx[0]]=cm?'last':'first';map[tx[1]]=cm?'first':'last'}}
  preview()}
const gen=s=>/^(w|f|weiblich|mädchen|m[äa]dchen|♀)$/i.test(s)?'w':/^(m|k|j|männlich|knabe|junge|♂)$/i.test(s)?'m':'';
function build(){return($('ihead').checked?rows.slice(1):rows).map(r=>{const k={id:uid(),first:'',last:'',g:'',wish:[],out:false};map.forEach((m,c)=>{const v=(r[c]||'').trim();if(!v)return;if(m=='first')k.first=v;if(m=='last')k.last=v;if(m=='g')k.g=gen(v);if(m=='full'||m=='fullr'){const cm=v.match(/^(.+?),\s*(.+)$/);if(cm){k.last=cm[1];k.first=cm[2]}else{const w=v.split(/\s+/);if(m=='fullr'&&w.length>1){k.first=w.pop();k.last=w.join(' ')}else{k.first=w.shift();k.last=w.join(' ')}}}});return k}).filter(k=>k.first||k.last)}
$('imp').onclick=()=>{$('ill').hidden=true;$('il').checked=false;$('itext').value='';$('ifile').value='';rows=[];preview();$('dimp').showModal()};
$('itext').oninput=()=>{rows=parseText($('itext').value);guess()};
$('ifile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const b=await f.arrayBuffer(),u=new Uint8Array(b);if(u[0]==0x50&&u[1]==0x4b)rows=await parseXlsx(b);else if(u[0]==0xd0&&u[1]==0xcf)throw 1;else{let t;if(u[0]==0xff&&u[1]==0xfe)t=new TextDecoder('utf-16le').decode(b);else try{t=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{t=new TextDecoder('windows-1252').decode(b)}$('itext').value=t.replace(/^\uFEFF/,'').trim();rows=parseText(t)}guess();if(!rows.length)throw 0}catch(x){rows=[];preview();$('dimp').close();toast(x===1?'Altes Excel-Format (.xls). Bitte in Excel als .xlsx speichern oder die Namen kopieren und einfügen.':'Diese Datei konnte nicht gelesen werden. Bitte die Namen kopieren und einfügen.')}};
$('ihead').onchange=preview;$('prev').onchange=e=>{const c=e.target.dataset.c;if(c!=null){map=map.map((m,i)=>i!=c&&m==e.target.value?'':m);map[c]=e.target.value;preview()}};
const okNames=()=>ensure(build().flatMap(k=>[k.first,k.last]));
$('irep').onclick=async()=>{if(!await okNames())return;if(S.sample){const c=curC();if(c.name=='Beispielklasse')c.name='Meine Klasse'}S.kids=build();S.jobLog=[];S.opt.last=$('il').checked;S.rules=[];S.plans=S.sample?[]:S.plans;S.sample=false;seats().forEach(s=>{s.kid=null;s.lock=false});done()};
$('iadd').onclick=async()=>{if(!await okNames())return;S.kids.push(...build());if($('il').checked)S.opt.last=true;S.sample=false;done()};
function done(){$('dimp').close();S.jobs.forEach(j=>j.who=j.who.filter(w=>kid(w)));commit();if($('dwiz').open){wiz(1);return}const f=seats().filter(s=>!s.off).length,n=S.kids.length;toast(`${n} Kinder in der Klasse.${n>f?` Im Zimmer hat es erst ${f} Plätze.`:''}`)}

/* ---------- Klassen und Zimmer ---------- */
const JOBS=[['Wandtafel putzen',2],['Boden wischen',2],['Blätter austeilen',2],['Pflanzen giessen',1],['Fenster und Licht',1],['Computer versorgen',1]];
const CF=['sample','kids','rules','opt','title','plans','jobs','jobLog','note'];
const newClass=(name,o={})=>({id:uid(),name,sample:false,kids:[],rules:[],opt:{g:true,h:true,f:true,e:false,size:2,jobs:false},title:'',plans:[],jobs:JOBS.map(([n,c])=>({id:uid(),name:n,n:c,who:[]})),jobLog:[],note:'',...o});
const curC=()=>W.classes.find(c=>c.id==W.cur.c),curR=()=>W.rooms.find(r=>r.id==W.cur.r);
/* S ist die offene Klasse im offenen Zimmer; fold legt sie in W zurück */
function fold(){const c=curC(),r=curR();if(!c||!r)return;for(const f of CF)c[f]=S[f];r.room=S.room;r.items=S.items.map(i=>i.type=='seat'?{...i,kid:null,lock:false}:i);W.at[c.id+'|'+r.id]=Object.fromEntries(seats().filter(s=>s.kid).map(s=>[s.id,[s.kid,s.lock?1:0]]))}
function openW(c,r){if(home)setHome(false);multi=null;W.cur={c,r};W.last={...W.last,[c]:r};const C0=structuredClone(curC()),R0=structuredClone(curR()),at=W.at[c+'|'+r]||{};S={v:1,room:R0.room,items:R0.items};for(const f of CF)S[f]=C0[f];
  const ids=new Set(S.kids.map(k=>k.id));seats().forEach(s=>{const a=at[s.id];if(a&&ids.has(a[0])){s.kid=a[0];s.lock=!!a[1]}});
  undo=[];redo=[];mixes=[];mi=-1;$('find').value='';$('findt').textContent='';found=null;last=JSON.stringify(S);sel.clear();pick=null;pool=[];if(fly)fly=null;closeMenu();store();ui();fit()}
function heads(){const o=(l,cur,n)=>l.map(x=>`<option value="${esc(x.id)}"${x.id==cur?' selected':''}>${esc(x.name)}</option>`).join('')+`<option value="+">${n}</option><option value="*">Verwalten …</option>`;$('selc').innerHTML=o(W.classes,W.cur.c,'+ Neue Klasse');$('selr').innerHTML=o(W.rooms,W.cur.r,'+ Neues Zimmer')}
const free=(l,b)=>{let i=l.length+1;while(l.some(x=>x.name==b+' '+i))i++;return b+' '+i};
function addClass(){const c=newClass(free(W.classes,'Klasse'));W.classes.push(c);openW(c.id,W.cur.r);tab='kl';ui();if(!view.side)setSide(true)}
function addRoom(){const r={id:uid(),name:free(W.rooms,'Zimmer'),room:[[0,0],[900,0],[900,750],[0,750]],items:[mk('board',450,12),mk('door',830,750,{r:180})]};W.rooms.push(r);openW(W.cur.c,r.id);tab='zi';ui();if(!$('dman').open)openTpl()}
$('selc').onchange=e=>{const v=e.target.value;if(v=='+'){addClass();toast('Neue Klasse angelegt. Jetzt die Liste importieren.')}else if(v=='*'){heads();manage()}else openW(v,W.cur.r)};
$('selr').onchange=e=>{const v=e.target.value;if(v=='+'){addRoom();toast('Neues Zimmer angelegt.')}else if(v=='*'){heads();manage()}else openW(W.cur.c,v)};
function manage(){if(!$('dman').open)$('dman').showModal();const f=(l,k)=>l.map(x=>`<div class="man" data-k="${k}" data-id="${esc(x.id)}"><input id="m-${esc(x.id)}" value="${esc(x.name)}" aria-label="Name"><button type="button" data-a="open"${x.id==W.cur[k]?' aria-pressed="true"':''}>${x.id==W.cur[k]?'Offen':'Öffnen'}</button><button type="button" class="x" data-a="del" aria-label="${esc(x.name)} löschen"${l.length<2?' disabled':''}>×</button></div>`).join('');$('mc').innerHTML=f(W.classes,'c');$('mr').innerHTML=f(W.rooms,'r')}
$('dman').onchange=e=>{const d=e.target.closest('.man');if(!d)return;const x=(d.dataset.k=='c'?W.classes:W.rooms).find(x=>x.id==d.dataset.id);x.name=e.target.value.trim()||x.name;store();ui()};
let sure=null;
$('dman').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const d=b.parentNode,k=d.dataset.k,id=d.dataset.id,L=k=='c'?'classes':'rooms';
  if(b.dataset.a=='open')k=='c'?openW(id,W.cur.r):openW(W.cur.c,id);
  else{if(sure!=id){sure=id;b.style.cssText='color:var(--red);border-color:var(--red);font-size:13px;font-weight:700';b.textContent='Weg?';return}
    sure=null;W[L]=W[L].filter(x=>x.id!=id);for(const a in W.at)if(a.split('|').includes(id))delete W.at[a];if(W.cur[k]==id){const n=W[L][0].id;W.cur[k]=n;k=='c'?openW(n,W.cur.r):openW(W.cur.c,n)}store();ui()}manage()};
$('mcadd').onclick=()=>{addClass();manage();$('mc').lastElementChild.querySelector('input').select()};$('mradd').onclick=()=>{addRoom();manage();$('mr').lastElementChild.querySelector('input').select()};
$('mman').onclick=()=>{$('dmore').close();manage()};

/* ---------- Wünsche pro Kind ---------- */
const WISH={front:'vorne',back:'hinten',window:'am Fenster',door:'nahe der Tür',alone:'allein am Tisch'};
const has=(k,w)=>k.wish?.includes(w);
const toType=(s,t,items)=>{const l=items.filter(i=>i.type==t);return l.length?Math.min(...l.map(i=>dist(s,i))):null};
/* Rang eines Platzes 0..1 (0 = am nächsten) */
function ranks(st,f){const v=st.map(f);if(v.some(x=>x==null))return null;const n=st.length;return v.map(x=>v.filter(y=>y<x-1).length/Math.max(1,n-1))}
const lone=(s,st)=>!st.some(o=>o!=s&&dist(o,s)<=NB);
/* Wer sass in den gespeicherten Plänen wie oft vorne oder allein */
function history(){const H=new Map(S.kids.map(k=>[k.id,{n:0,front:0,alone:0,close:0}]));
  for(const p of S.plans){const st=p.items.filter(i=>i.type=='seat'&&!i.off),fr=ranks(st,s=>frontD(s,p.items)),oc=st.filter(s=>s.kid);st.forEach((s,i)=>{const h=s.kid&&H.get(s.kid);if(!h)return;h.n++;if(fr[i]<.33)h.front++;if(lone(s,oc))h.alone++;h.close+=1-fr[i]})}return H}

/* ---------- Drei Vorschläge ---------- */
let props3=[];
const snapKids=()=>seats().map(s=>[s.id,s.kid]),setKids=a=>{const m=new Map(a);seats().forEach(s=>{if(m.has(s.id))s.kid=m.get(s.id)})};
function propose(){const old=snapKids(),P=pal();props3=[];if(!seats().length){toast('Zuerst im Zimmer Plätze einzeichnen.');return false}
  const seen=new Set(S.plans.flatMap(p=>pairs(p.items).map(a=>[...a].sort().join()))),b=box();let h='';
  for(let i=0;i<3;i++){setKids(old);distribute(false);props3.push(snapKids());const w=broken(),re=pairs(S.items).filter(a=>seen.has([...a].sort().join())).length;
    h+=`<button type="button" data-i="${i}"><svg viewBox="${b.x-12} ${b.y-12} ${b.w+24} ${b.h+24}"><g ${flipT()&&`transform="${flipT()}"`}>${world(P,{flip,print:1})}</g></svg><b>Vorschlag ${i+1}</b><span class="${w.length?'bad':''}">${w.length?w.map(esc).join(' '):'Alle Regeln und Wünsche erfüllt.'}</span>${S.plans.length?`<span class="soft">${re?`${re} ${re==1?'Paar sass':'Paare sassen'} schon nebeneinander.`:'Lauter neue Nachbarn.'}</span>`:''}</button>`}
  setKids(old);$('props3').innerHTML=h;return true}
$('three').onclick=()=>{closeMenu();if(propose())$('d3').showModal()};$('again3').onclick=propose;
$('props3').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('d3').close();mixed(()=>{setKids(props3[b.dataset.i]);return true});toast('Vorschlag übernommen.')};

/* ---------- Ämtli ---------- */
function dealJobs(){const total=new Map,per=new Map,add=(j,k)=>{total.set(k,(total.get(k)||0)+1);per.set(j+k,(per.get(j+k)||0)+1)};
  for(const l of S.jobLog)for(const[j,w]of Object.entries(l.who))w.forEach(k=>add(j,k));
  const K=S.kids.filter(k=>!k.out),used=new Set;S.jobs.forEach(j=>j.who=[]);
  const slots=shuffle(S.jobs.flatMap(j=>Array(j.n).fill(j)));
  for(const j of slots){let l=K.filter(k=>!used.has(k.id));if(!l.length){used.clear();l=K.filter(k=>!j.who.includes(k.id))}if(!l.length)break;const s=k=>(total.get(k.id)||0)*10+(per.get(j.id+k.id)||0)*4;const m=Math.min(...l.map(s)),k=l.filter(k=>s(k)==m)[0]&&shuffle(l.filter(k=>s(k)==m))[0];j.who.push(k.id);used.add(k.id)}}
const today=()=>new Date().toLocaleDateString('de-CH');
$('jmix').onclick=()=>{if(!S.kids.length)return toast('Zuerst eine Klasse importieren.');dealJobs();commit()};
$('jnext').onclick=()=>{if(!S.kids.length)return toast('Zuerst eine Klasse importieren.');if(S.jobs.some(j=>j.who.length)){S.jobLog.push({date:today(),who:Object.fromEntries(S.jobs.map(j=>[j.id,j.who]))});S.jobLog=S.jobLog.slice(-60)}dealJobs();commit()};
$('jadd').onclick=()=>{S.jobs.push({id:uid(),name:'',n:1,who:[]});commit();$('jobs').lastElementChild.querySelector('input').focus()};
function uiJobs(){const n=S.jobs.reduce((s,j)=>s+j.n,0);$('oj').checked=!!S.opt.jobs;$('jinfo').textContent=S.jobLog.length?`${S.jobLog.length} ${S.jobLog.length==1?'Runde':'Runden'} gemerkt. Wer am wenigsten dran war, kommt zuerst.`:'«Nächste Runde» merkt sich, wer schon dran war. «Neu würfeln» wiederholt nur die aktuelle Runde.';
  const op=v=>`<option value="">offen</option>`+S.kids.map(k=>`<option value="${esc(k.id)}"${k.id==v?' selected':''}>${esc(listName(k))}</option>`).join('');
  $('jobs').innerHTML=S.jobs.map(j=>`<div class="job" data-j="${esc(j.id)}"><div class="h"><input value="${esc(j.name)}" placeholder="Name des Ämtlis" aria-label="Name des Ämtlis"><button data-d="-1" aria-label="Weniger Kinder">−</button><span>${j.n}</span><button data-d="1" aria-label="Mehr Kinder">+</button><button data-d="x" style="border:0;font-size:20px;font-weight:400" aria-label="Ämtli löschen">×</button></div><div class="w">${Array.from({length:j.n},(_,i)=>`<select data-i="${i}" aria-label="Kind">${op(j.who[i])}</select>`).join('')}</div></div>`).join('')}
$('jobs').onclick=e=>{const b=e.target.closest('button');if(!b)return;const id=b.closest('.job').dataset.j,j=S.jobs.find(j=>j.id==id),d=b.dataset.d;if(d=='x')S.jobs=S.jobs.filter(x=>x!=j);else{j.n=Math.max(1,Math.min(6,j.n+ +d));j.who=j.who.slice(0,j.n)}commit()};
$('jobs').onchange=e=>{const j=S.jobs.find(j=>j.id==e.target.closest('.job').dataset.j);if(e.target.dataset.i!=null){const w=Array.from({length:j.n},(_,i)=>j.who[i]||'');w[e.target.dataset.i]=e.target.value;j.who=w}else j.name=e.target.value.trim();commit()};
$('oj').onchange=e=>{S.opt.jobs=e.target.checked;commit()};
const jobsOf=k=>S.jobs.filter(j=>j.name&&j.who.includes(k)).map(j=>j.name);
$('nsize').onclick=e=>{const n=e.target.dataset.n;if(n!=null){S.opt.size=+n;commit()}};

/* ---------- Hilfslinien ---------- */
const aabb=i=>{const a=i.r*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),w=(i.w*c+i.h*s)/2,h=(i.w*s+i.h*c)/2;return{l:i.x-w,r:i.x+w,t:i.y-h,b:i.y+h,x:i.x,y:i.y}};
function guide(it,moving){const O=S.items.filter(i=>!moving.has(i.id)&&i.type!='seat'&&i.type!='rug'&&!C[i.type].on).map(aabb),T=7;let a=aabb(it),bx=null,by=null;
  for(const o of O){if(Math.hypot(o.x-a.x,o.y-a.y)>600)continue;for(const[m,n]of[['x','x'],['l','l'],['r','r'],['l','r'],['r','l']]){const d=o[n]-a[m];if(Math.abs(d)<=T&&(bx==null||Math.abs(d)<Math.abs(bx)-.01))bx=d}for(const[m,n]of[['y','y'],['t','t'],['b','b'],['t','b'],['b','t']]){const d=o[n]-a[m];if(Math.abs(d)<=T&&(by==null||Math.abs(d)<Math.abs(by)-.01))by=d}}
  const x0=it.x,y0=it.y;snap(it);if(bx!=null)it.x=x0+bx;if(by!=null)it.y=y0+by;a=aabb(it);
  const L=[];const line=(v,p,q,fix)=>{const c=O.filter(o=>q.some(k=>Math.abs(o[k]-a[p])<.5)).sort((m,n)=>Math.hypot(m.x-a.x,m.y-a.y)-Math.hypot(n.x-a.x,n.y-a.y))[0];if(c)L.push(v?[a[p],Math.min(a.t,c.t)-8,a[p],Math.max(a.b,c.b)+8]:[Math.min(a.l,c.l)-8,a[p],Math.max(a.r,c.r)+8,a[p]])};
  line(1,'x',['x']);line(1,'l',['l','r']);line(1,'r',['l','r']);line(0,'y',['y']);line(0,'t',['t','b']);line(0,'b',['t','b']);
  const B=box(),G=[],ov=(o,v)=>v?o.l<a.r-3&&o.r>a.l+3:o.t<a.b-3&&o.b>a.t+3,near=(l,f)=>l.length?Math[f](...l):null;
  const lx=near(O.filter(o=>ov(o,0)&&o.r<=a.l+1).map(o=>o.r),'max')??B.x+7,rx=near(O.filter(o=>ov(o,0)&&o.l>=a.r-1).map(o=>o.l),'min')??B.x+B.w-7,ty=near(O.filter(o=>ov(o,1)&&o.b<=a.t+1).map(o=>o.b),'max')??B.y+7,dy=near(O.filter(o=>ov(o,1)&&o.t>=a.b-1).map(o=>o.t),'min')??B.y+B.h-7;
  for(const g of[[lx,a.y,a.l,a.y],[a.r,a.y,rx,a.y],[a.x,ty,a.x,a.t],[a.x,a.b,a.x,dy]]){const d=Math.abs(g[2]-g[0]+g[3]-g[1]);if(d>=3&&d<400)G.push([...g,Math.round(d)])}
  gl={L,G}}
const guides=(k,P)=>gl?gl.L.map(l=>`<path d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}" stroke="${P.sel}" stroke-width="${1.5*k}" stroke-dasharray="${5*k} ${4*k}"/>`).join('')+gl.G.map(g=>{const v=g[0]==g[2],e=4*k;return`<path d="M${g[0]} ${g[1]}L${g[2]} ${g[3]}M${g[0]-(v?e:0)} ${g[1]-(v?0:e)}l${v?2*e:0} ${v?0:2*e}M${g[2]-(v?e:0)} ${g[3]-(v?0:e)}l${v?2*e:0} ${v?0:2*e}" stroke="${P.dim}" stroke-width="${1.5*k}"/><g transform="translate(${(g[0]+g[2])/2} ${(g[1]+g[3])/2}) rotate(${flip?180:0})"><text y="${4.5*k}" text-anchor="middle" font-size="${13*k}" font-weight="700" fill="${P.dim}" stroke="${P.floor}" stroke-width="${4*k}" paint-order="stroke">${g[4]} cm</text></g>`}).join(''):'';

/* ---------- Auslosung am Beamer ---------- */
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function flyLayer(P){const vivid=view.vivid;return`<g id="fly">${fly.t.map(t=>`<g data-i="${t.i}"${t.done?' display="none"':''}>${draw({...t.seat,x:0,y:0,lock:false},P,{flip,vivid})}</g>`).join('')}</g>`}
function flyPos(now){const b=box(),cx=b.x+b.w/2,cy=b.y+b.h/2,g=$('fly');if(!g)return;for(const t of fly.t){if(t.done)continue;const e=g.children[t.i],a=t.a+now*t.v,m=Math.min(1,now/600);let x=cx+Math.cos(a)*b.w*t.rx*m,y=cy+Math.sin(a*1.3)*b.h*t.ry*m;const s=(now-(t.land-900))/900;if(s>0){const q=ease(Math.min(1,s));x+=(t.seat.x-x)*q;y+=(t.seat.y-y)*q}e.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)})`)}}
function flyRun(){const me=fly;let t0=null;const f=now=>{if(fly!=me)return;t0??=now;const t=now-t0;let hitT=null;for(const k of me.t)if(!k.done&&t>=k.land){k.done=true;hitT=k;ping()}if(hitT){glow=hitT.seat.id;hint(nameOf(kid(hitT.seat.kid)));render()}flyPos(t);if(me.t.every(k=>k.done)){flyEnd();return}requestAnimationFrame(f)};requestAnimationFrame(f)}
function flyEnd(){fly=null;ping(1);setTimeout(()=>{if(!fly&&showing){glow=null;hint('');render()}},1600);render()}

/* ---------- Ansicht ---------- */
const VK='sitzplan-ansicht';let view={mode:'auto',con:false,lock:15,ts:true,every:14,open:{},side:true,ph:.48,tempo:1};try{view={...view,...JSON.parse(localStorage.getItem(VK)||'{}')}}catch{}
function applyView(){const h=document.documentElement,t=h.dataset.theme,d=view.mode=='auto'?(t?t=='dark':matchMedia('(prefers-color-scheme:dark)').matches):view.mode=='dark';h.dataset.mode=d?'dark':'light';h.dataset.contrast=view.con?'high':'normal';if(S){thumbs();render()}}
$('vmode').onchange=e=>{view.mode=e.target.value;saveView()};$('vcon').onchange=e=>{view.con=e.target.checked;saveView()};
function saveView(q){try{localStorage.setItem(VK,JSON.stringify(view))}catch{}if(!q)applyView()}
new MutationObserver(applyView).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',applyView);
$('more').onclick=()=>{$('vmode').value=view.mode;$('vcon').checked=view.con;$('vlock').value=view.lock;$('vbak').value=view.every;$('bakt').textContent=view.bak?`Letzte Sicherungskopie: ${dstr(view.bak)}.`:'Noch keine Sicherungskopie gespeichert.';$('fask').hidden=true;$('dmore').showModal()};

/* ---------- Hilfe ---------- */
const HELP={lockb:'Sperrt die Sitzpläne. Zum Weiterarbeiten braucht es wieder das Passwort.',selc:'Zwischen Ihren Klassen wechseln oder eine neue anlegen.',selr:'Zwischen Zimmern wechseln. Jede Klasse hat in jedem Zimmer ihren eigenen Plan.',undo:'Macht den letzten Schritt rückgängig.',redo:'Holt den rückgängig gemachten Schritt zurück.',more:'Datei speichern und öffnen, Hell oder Dunkel, Start-Assistent.',show:'Zeigt nur den Plan, gross für den Beamer. Dort gibt es die Auslosung und das Zufallskind.',export:'Sitzplan, Stellvertretungsplan und Tischkärtchen als PDF, oder der Plan als Bild.',
imp:'Liest Textdatei, Excel oder CSV. Sie sehen vorher, was übernommen wird.',addkid:'Fügt das Kind mit dem eingetippten Namen an.',newkid:'Name eintippen und Enter drücken. Danach gleich den nächsten.',msel:'Mehrere Kinder markieren und zusammen ändern, zum Beispiel alle auf «vorne» setzen.',find:'Name eintippen: Der Platz leuchtet auf.',mixnav:'Zurück zu früheren Verteilungen, ohne sie zu speichern. Sie gehen beim Schliessen der App verloren.',side:'Blendet die Leiste links aus, damit der Plan mehr Platz hat.',copyroom:'Macht eine Kopie dieses Zimmers samt Sitzplan. Das Original bleibt.',fixall:'Wände, Türen, Fenster und Möbel lassen sich nicht mehr aus Versehen verschieben.',msuch:'Findet Möbel nach Namen.',jbeam:'Zeigt nur die Ämtli, gross für den Beamer.',jprint:'Ein A4-Blatt zum Aufhängen.',homeb:'Alle Klassen auf einen Blick.',tpl:'Mit einem fertig eingerichteten Zimmer beginnen und es anpassen.',ots:'Neue Tische bekommen gleich ihre farbigen Plätze.',saved:'Zeigt, ob alles in diesem Browser gespeichert ist. Eine Sicherungskopie speichern Sie unter «Mehr».',plans:'Antippen öffnet den Plan.',warn:'Was nicht aufgeht, ist im Plan rot markiert.',rapart:'Die zwei gewählten Kinder werden beim Verteilen getrennt.',rnear:'Die zwei gewählten Kinder sitzen beim Verteilen zusammen.',kids:'Ein Kind antippen, um Name, Wunschplatz, Regeln oder «fehlt» zu ändern.',
fillseats:'Zeichnet auf jeden Tisch die passenden farbigen Plätze.',pen:'Farbe für neue Plätze. Antippen eines Platzes mit dem Werkzeug färbt ihn um.',dolay:'Stellt Tische und Plätze in der gewählten Anordnung auf und behält die Reihenfolge der Kinder.',shape:'Verschieben Sie die Zimmerecken. An den runden Punkten entstehen neue Ecken.',clear:'Entfernt alles aus dem Zimmer. Mit «Rückgängig» kommt es zurück.',
mix:'Verteilt alle Kinder neu. Regeln, Wünsche und fixierte Plätze werden beachtet.',three:'Zeigt drei verschiedene Pläne nebeneinander. Sie wählen den besten.',ogl:'Setzt nach Möglichkeit Mädchen neben Knaben.',oh:'Vermeidet Paare, die in gespeicherten Plänen schon nebeneinander sassen.',of:'Wer in gespeicherten Plänen oft vorne oder allein sass, ist diesmal eher nicht dran.',oe:'Wer schon sitzt, bleibt sitzen.',abc:'Setzt die Kinder nach Vornamen, von vorne links nach hinten rechts.',shift:'Jedes Kind rückt einen Platz weiter.',empty:'Nimmt alle Namen von den Plätzen, ausser den fixierten.',chips:'Name antippen und dann den Platz, oder direkt in den Plan ziehen.',psave:'Speichert den Plan samt Tischen. Gespeicherte Pläne sind die Grundlage für neue Nachbarn und faires Abwechseln.',nsize:'Wie gross die Namen auf dem Plan, am Beamer und im Druck sind.',coltable:'Jede Tischgruppe bekommt eine eigene Farbe.',colone:'Alle Plätze bekommen die gleiche Farbe.',
jnext:'Merkt sich die aktuelle Runde und verteilt neu. Wer am wenigsten dran war, kommt zuerst.',jmix:'Verteilt die aktuelle Runde neu, ohne sie zu zählen.',oj:'Schreibt das Ämtli unter den Namen auf den Platz.',jadd:'Legt ein weiteres Ämtli an.',flip:'Dreht den Plan um 180 Grad: Sicht der Kinder oder der Lehrperson.',fit:'Zeigt das ganze Zimmer.',zin:'Vergrössert den Plan. Geht auch mit dem Mausrad oder zwei Fingern.',zout:'Verkleinert den Plan.',svg:'Im Reiter «Sitzplan»: Platz antippen und Namen wählen, oder auf einen anderen Platz ziehen. Im Reiter «Zimmer»: Möbel verschieben, drehen und in der Grösse ändern.',seat:'Danach auf jeden Platz im Plan tippen.'};
let helpOn=false,ht=null;
const helpEl=t=>{for(let e=t;e&&e!=document.body;e=e.parentElement){const k=e.dataset?.arm=='seat'?'seat':e.dataset?.arm?null:e.id;if(e.dataset?.arm&&e.dataset.arm!='seat')return[e,`${C[e.dataset.arm].n}: antippen und dann im Plan platzieren, oder direkt hineinziehen.`];if(k&&HELP[k])return[e.type=='checkbox'?e.parentElement:e,HELP[k]];if(e.tagName=='LABEL'){const i=e.querySelector('input');if(i&&HELP[i.id])return[e,HELP[i.id]]}}return null};
function helpAt(t){ht?.classList.remove('helpt');ht=null;const h=t&&helpEl(t),b=$('bubble');if(!h){b.hidden=true;return}ht=h[0];if(ht!=svg)ht.classList.add('helpt');b.textContent=h[1];b.hidden=false;const r=ht.getBoundingClientRect(),w=b.offsetWidth,H=b.offsetHeight;const big=ht==svg;b.style.left=Math.max(8,Math.min(innerWidth-w-8,big?r.left+r.width/2-w/2:r.left))+'px';b.style.top=(big?r.top+70:r.bottom+10+H<innerHeight?r.bottom+10:Math.max(8,r.top-H-10))+'px'}
function setHelp(v){helpOn=v;$('help').setAttribute('aria-pressed',v);document.body.classList.toggle('helpon',v);helpAt(null);if(v)toast('Hilfe ist an: Zeigen oder tippen Sie auf etwas. Mit ? wieder ausschalten.')}
$('help').onclick=()=>setHelp(!helpOn);
addEventListener('pointerover',e=>helpOn&&e.pointerType=='mouse'&&helpAt(e.target.closest('#help')?null:e.target),true);
for(const n of['pointerdown','click'])addEventListener(n,e=>{if(!helpOn||e.target.closest?.('#help,nav'))return;e.preventDefault();e.stopPropagation();helpAt(e.target)},true);

/* ---------- Start-Assistent ---------- */
let ws=0;
const LAY=[['rows','Zweierreihen'],['group','Vierergruppen'],['u','Hufeisen'],['single','Einzeltische']];
const layIcon=k=>{const R=(x,y,w=16,h=8)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="var(--pass)"/>`;return`<svg viewBox="0 0 80 60"><rect x="24" y="2" width="32" height="3" fill="var(--green)"/>${{rows:[0,1,2].map(r=>[8,32,56].map(x=>R(x,14+r*15)).join('')).join(''),group:[[12,14],[50,14],[12,38],[50,38]].map(([x,y])=>R(x,y,18,7)+R(x,y+8,18,7)).join(''),u:R(10,14,8,34)+R(62,14,8,34)+R(20,50,40,8),single:[0,1,2].map(r=>[8,26,44,62].map(x=>R(x,14+r*15,10)).join('')).join('')}[k]}</svg>`};
function wiz(n){ws=n;document.querySelectorAll('#wst i').forEach((e,i)=>e.className=i<=n?'on':'');const b=box(),k=S.kids.filter(k=>!k.out).length;
  $('wbody').innerHTML=[`<h2>Wer ist in der Klasse?</h2><p>Importieren Sie eine Textdatei oder Excel-Liste, oder fügen Sie die Namen ein. Ein Name pro Zeile genügt.</p><div class="row"><button type="button" class="main g" data-w="imp">Liste importieren</button><button type="button" class="g" data-w="1">${S.sample?'Mit Beispielklasse ausprobieren':`Weiter mit ${k} Kindern`}</button></div>`,
  `<h2>Wie sieht das Zimmer aus?</h2><div class="row"><label class="f">Breite (m)<input id="wrw" type="number" step="0.1" min="2" max="30" value="${(b.w/100).toFixed(1)}"></label><label class="f">Tiefe (m)<input id="wrh" type="number" step="0.1" min="2" max="30" value="${(b.h/100).toFixed(1)}"></label><label class="f">Plätze<input id="wn" type="number" min="1" max="60" value="${k||24}"></label></div><p class="soft">Die Wandtafel ist oben im Plan. Wählen Sie, wie die Tische stehen:</p><div class="pick">${LAY.map(([v,t])=>`<button type="button" data-l="${v}">${layIcon(v)}${t}</button>`).join('')}</div><div class="row"><button type="button" class="g" data-w="0">Zurück</button><button type="button" class="g" data-w="2">Tische so lassen</button></div>`,
  `<h2>Wie sollen die Kinder sitzen?</h2><div class="two"><button type="button" class="main" data-w="mix">Zufällig<small style="color:inherit">Beachtet Regeln und Wünsche</small></button><button type="button" data-w="three">Drei Vorschläge<small>Vergleichen und auswählen</small></button><button type="button" data-w="abc">Alphabetisch<small>Von vorne links nach hinten</small></button><button type="button" data-w="none">Selber setzen<small>Namen auf die Plätze ziehen</small></button></div><button type="button" data-w="1">Zurück</button>`][n]
  +(n==0?'<button>Überspringen</button>':'');if(!$('dwiz').open)$('dwiz').showModal()}
$('dwiz').onclick=e=>{const b=e.target.closest('button');if(!b)return;const w=b.dataset.w,l=b.dataset.l;
  if(l||w=='2'&&ws==1){setDim(0,$('wrw').value);setDim(1,$('wrh').value);if(l){const n=Math.max(1,Math.min(60,num($('wn').value,24)));if(!layout(l,n))toast('Für so viele Plätze ist das Zimmer eng. Tische von Hand nachrücken.')}commit();fit();wiz(2);return}
  if(w=='imp')$('imp').click();else if(/^[012]$/.test(w))wiz(+w);
  else if(w){$('dwiz').close();tab='pl';ui();if(w=='none'){seats().forEach(s=>{if(!s.lock)s.kid=null});commit()}else $(w).click()}};
$('mwiz').onclick=()=>{$('dmore').close();wiz(0)};
/* ---------- Ausgabe ---------- */
let dl=null;const inC=!!window.claude?.use;if(inC)window.claude.use('downloads').then(d=>dl=d).catch(()=>{});
async function save(name,blob){if(dl){try{await dl.save({filename:name,data:blob});return true}catch(e){toast(e?.code=='declined'?'Nicht gespeichert.':'Das Speichern hat nicht geklappt.')}return false}
  if(inC){toast('Speichern ist in dieser Ansicht nicht möglich.');return false}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);return true}
const clean=s=>s.replace(/[^\p{L}\p{N} ._-]+/gu,' ').replace(/\s+/g,' ').trim();
const titleOf=()=>S.title||'Sitzplan '+(curC()?.name||'');
const T=(x,y,s,t,o='')=>`<text x="${x}" y="${y}" font-size="${s}" ${o}>${esc(t)}</text>`;
/* SVG zu Bild; die Schrift muss im SVG stecken, sonst fehlt sie */
async function raster(inner,W0,H0,type,sc=1){const s=`<svg xmlns="http://www.w3.org/2000/svg" width="${W0*sc}" height="${H0*sc}" viewBox="0 0 ${W0} ${H0}"><style>${$('fonts').textContent}</style><rect width="100%" height="100%" fill="#fff"/><g font-family='${FF}' fill="#1a1f36">${inner}</g></svg>`,im=new Image,u=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}));
  im.src=u;await im.decode();const c=document.createElement('canvas');c.width=W0*sc;c.height=H0*sc;const x=c.getContext('2d');x.drawImage(im,0,0);await new Promise(r=>setTimeout(r,60));x.drawImage(im,0,0);URL.revokeObjectURL(u);return{W:W0,H:H0,pw:c.width,ph:c.height,blob:await new Promise(r=>c.toBlob(r,type,.92))}}
function planSVG(title,fl,full,W0,H0){const b=box(),m=110,top=250,z=Math.min((W0-2*m)/(b.w+30),(H0-top-m)/(b.h+30)),ox=W0/2-(b.x+b.w/2)*z,oy=top+(H0-top-m)/2-(b.y+b.h/2)*z,keep=flip;flip=fl;const f=flipT();flip=keep;
  const ts=Math.min(84,1900/Math.max(1,tw(title,1,1)));
  return T(m,160,ts.toFixed(1),title,'font-weight="700"')+T(W0-m,160,44,today(),'text-anchor="end"')+`<g transform="translate(${ox} ${oy}) scale(${z}) ${f}">${world(LIGHT,{flip:fl,print:1,full})}</g>`}
const size=()=>{const b=box();return b.w>=b.h?[2970,2100]:[2100,2970]};
/* Mehrseitiges PDF aus Bildern; Masse in Zehntelmillimetern */
async function pdf(pages){const te=new TextEncoder,P=[],off=[];let n=0;const w=x=>{const b=typeof x=='string'?te.encode(x):x;P.push(b);n+=b.length},ob=(i,s)=>{off[i]=n;w(`${i} 0 obj\n${s}\nendobj\n`)},N=pages.length;
  w('%PDF-1.4\n');ob(1,'<</Type/Catalog/Pages 2 0 R>>');ob(2,`<</Type/Pages/Kids[${pages.map((_,i)=>`${3+i*3} 0 R`).join(' ')}]/Count ${N}>>`);
  for(let i=0;i<N;i++){const p=pages[i],a=3+i*3,pw=(p.W*72/254).toFixed(2),ph=(p.H*72/254).toFixed(2),ct=`q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`,j=new Uint8Array(await p.blob.arrayBuffer());
    ob(a,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Resources<</XObject<</I ${a+2} 0 R>>>>/Contents ${a+1} 0 R>>`);ob(a+1,`<</Length ${ct.length}>>\nstream\n${ct}\nendstream`);
    off[a+2]=n;w(`${a+2} 0 obj\n<</Type/XObject/Subtype/Image/Width ${p.pw}/Height ${p.ph}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`);w(j);w('\nendstream\nendobj\n')}
  const x=n,M=3+N*3;w(`xref\n0 ${M}\n0000000000 65535 f \n`+Array.from({length:M-1},(_,i)=>String(off[i+1]).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${M}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(P,{type:'application/pdf'})}
const wrap=(t,s,w)=>t.split('\n').flatMap(p=>{const o=[];let l='';for(const x of p.split(/\s+/)){if(l&&tw(l+' '+x,s)>w){o.push(l);l=x}else l=l?l+' '+x:x}return[...o,l]});
function listSVG(full){const W0=2100,m=130,K=S.kids.filter(k=>!k.out).sort((a,b)=>(full?nameOf(a,1):nameOf(a)).localeCompare(full?nameOf(b,1):nameOf(b),'de'));let y=170,g=T(m,y,72,'Klassenliste '+(curC()?.name||''),'font-weight="700"')+T(W0-m,y,44,today(),'text-anchor="end"');y+=50;
  if(S.note.trim()){let fs=44,L;do{L=wrap(S.note.trim(),fs,W0-2*m-80);fs-=3}while(L.length*fs*1.35>760&&fs>26);fs+=3;const h=L.length*fs*1.35+110;g+=`<rect x="${m}" y="${y}" width="${W0-2*m}" height="${h}" rx="14" fill="#e8ecfa"/>`+T(m+40,y+62,38,'Hinweise','font-weight="700"');L.forEach((l,i)=>g+=T(m+40,y+62+fs*1.35*(i+1),fs,l));y+=h+40}
  const jb=S.jobs.some(j=>j.who.some(Boolean)),rh=Math.min(88,(2860-y-70)/Math.max(1,K.length)),fs=Math.min(42,rh*.55),X=[m,m+80,m+(jb?720:900),m+1290];y+=50;
  g+=[['',0],['Name',1],...(jb?[['Ämtli',2]]:[]),['Notizen',3]].map(([t,i])=>T(X[i],y,36,t,'font-weight="700"')).join('')+`<path d="M${m} ${y+16}H${W0-m}" stroke="#1a1f36" stroke-width="4"/>`;y+=16;
  K.forEach((k,i)=>{const yy=y+rh*(i+1);let j=jb?jobsOf(k.id).join(', '):'',s=fs;if(j)s=Math.min(fs,540/tw(j,1));let n=full?nameOf(k,1):nameOf(k);g+=`<rect x="${m+6}" y="${yy-rh*.72}" width="${rh*.48}" height="${rh*.48}" fill="none" stroke="#4a5170" stroke-width="3"/>`+T(X[1],yy-rh*.32,Math.min(fs,600/tw(n,1)).toFixed(1),n)+(j?T(X[2],yy-rh*.32,s.toFixed(1),j):'')+`<path d="M${m} ${yy}H${W0-m}" stroke="#c9cddb" stroke-width="2"/>`});return g}
function cardPages(per,full){const K=S.kids.filter(k=>!k.out),at=new Map(seats().filter(s=>s.kid).map(s=>[s.kid,s])),ord=reading(seats()).map(s=>s.kid).filter(Boolean);K.sort((a,b)=>(at.has(b.id)-at.has(a.id))||ord.indexOf(a.id)-ord.indexOf(b.id));
  const cw=per==4?1050:2100,ch=1485,pg=[];for(let i=0;i<K.length;i+=per){let g='';K.slice(i,i+per).forEach((k,n)=>{const x=per==4?(n%2)*cw:0,y=(per==4?n>>1:n)*ch,c=COL.includes(at.get(k.id)?.color)?at.get(k.id).color:COL[0];
      const l2=full&&k.last&&k.first?k.last:'',l1=l2?k.first:full?nameOf(k,1):nameOf(k),mw=cw-220,s=Math.min(per==4?240:430,mw/tw(l1,1,1)),s2=l2?Math.min(s*.5,mw/tw(l2,1)):0;
      const face=`<rect x="${-cw/2+50}" y="${ch/4-110}" width="${cw-100}" height="60" rx="30" fill="${c}"/>`+T(0,(l2?-s*.08:s*.3).toFixed(1),s.toFixed(1),l1,'text-anchor="middle" font-weight="700"')+(l2?T(0,(s2*1.15).toFixed(1),s2.toFixed(1),l2,'text-anchor="middle"'):'');
      g+=`<g transform="translate(${x+cw/2} ${y+ch*.75})">${face}</g><g transform="translate(${x+cw/2} ${y+ch*.25}) rotate(180)">${face}</g><path d="M${x} ${y+ch/2}H${x+cw}" stroke="#9aa0b5" stroke-width="3" stroke-dasharray="24 18"/>`});
    g+=`<path d="M0 ${ch}H2100${per==4?'M1050 0V2970':''}" stroke="#9aa0b5" stroke-width="3" fill="none"/>`;pg.push(g)}return pg}
let ek='plan';
/* Sicht vom Lehrerpult: die Tafel liegt unten */
const deskFlip=()=>{const b=box(),t=S.items.find(i=>i.type=='board')||S.items.find(i=>i.type=='screen');return t?t.y<b.y+b.h/2:true};
function pagesOf(k,f){const Z=size();if(k=='plan')return[[planSVG(titleOf(),flip,f,...Z),...Z]];if(!S.kids.length)return[];return k=='jobs'?jobRows().length?[[jobsSVG(f),2100,2970]]:[]:k=='sub'?[[planSVG(titleOf()+', Sicht vom Lehrerpult',deskFlip(),f,...Z),...Z],[listSVG(f),2100,2970]]:cardPages(+$('ecard').value,f).map(g=>[g,2100,2970])}
const eFull=()=>$('enames').value=='fl';
function preview2(){document.querySelectorAll('#ekind button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.e==ek));document.querySelectorAll('#dexp [data-for]').forEach(d=>d.hidden=!d.dataset.for.split(' ').includes(ek));
  const p=pagesOf(ek,eFull());$('epdf').disabled=!p.length;$('einfo').textContent=p.length?`${p.length} ${p.length==1?'Seite':'Seiten'} A4`:'';$('epre').innerHTML=p.map(([g,w,h],i)=>`<svg viewBox="0 0 ${w} ${h}" class="${w>h?'q':''}" role="img" aria-label="Vorschau Seite ${i+1}"><rect width="100%" height="100%" fill="#fff"/><g font-family='${FF}' fill="#1a1f36">${g}</g></svg>`).join('')||`<p class="soft">${ek=='jobs'&&S.kids.length?'Zuerst im Reiter «Ämtli» ein Ämtli anlegen.':'Zuerst eine Klasse importieren.'}</p>`}
$('export').onclick=()=>{setArm(null);sel.clear();closeMenu();$('etitle').value=titleOf();$('enote').value=S.note;$('enames').value=S.opt.last?'fl':'f';preview2();$('dexp').showModal();$('epre').scrollTop=0};
$('ekind').onclick=e=>{const k=e.target.dataset.e;if(k){ek=k;preview2();$('epre').scrollTop=0}};
const takeOut=()=>{const t=$('etitle').value.trim();S.title=t=='Sitzplan '+(curC()?.name||'')?'':t;S.note=$('enote').value};
$('etitle').oninput=$('enote').oninput=()=>{takeOut();preview2()};$('etitle').onchange=$('enote').onchange=()=>commit();$('enames').onchange=$('ecard').onchange=preview2;
const out=f=>async()=>{takeOut();commit();const p=pagesOf(ek,eFull());$('dexp').close();toast('Wird erstellt …');try{await document.fonts.ready;await f(p)&&toast('Fertig.')}catch(e){console.error(e);toast('Der Plan konnte nicht ausgegeben werden.')}};
$('epdf').onclick=out(async p=>{const o=[];for(const[g,w,h]of p)o.push(await raster(g,w,h,'image/jpeg',ek=='cards'?.9:1));return save(clean(ek=='plan'?titleOf():({sub:'Stellvertretung ',cards:'Tischkärtchen ',jobs:'Ämtli '}[ek])+curC().name)+'.pdf',await pdf(o))});
$('epng').onclick=out(async p=>save(clean(titleOf())+'.png',(await raster(...p[0],'image/png')).blob));

/* ---------- Datei ---------- */
$('fsave').onclick=()=>{$('dmore').close();backup()};
$('fopen').onclick=()=>$('ffile').click();
const cItems=l=>(Array.isArray(l)?l:[]).filter(i=>C[i?.type]).map(i=>({...i,id:String(i.id),x:num(i.x),y:num(i.y),w:i.type=='seat'&&i.w==58&&i.h==44?62:num(i.w,50),h:i.type=='seat'&&i.w==58&&i.h==44?52:num(i.h,50),r:num(i.r)})),cRoom=r=>Array.isArray(r)&&r.length>2?r.map(p=>[num(p[0]),num(p[1])]):null;
function cClass(d){if(!Array.isArray(d?.kids))return null;const kids=d.kids.map(k=>({id:String(k.id),first:String(k.first??''),last:String(k.last??''),g:k.g=='w'||k.g=='m'?k.g:'',wish:Array.isArray(k.wish)?k.wish.filter(w=>WISH[w]):k.front?['front']:[],out:!!k.out})),ok=i=>kids.some(k=>k.id==i),b=newClass(String(d.name||'Klasse'));
  return{...b,id:String(d.id||b.id),sample:!!d.sample,title:String(d.title??'')=='Sitzplan'?'':String(d.title??''),kids,note:String(d.note??''),rules:(d.rules||[]).filter(r=>ok(r.a)&&ok(r.b)),opt:{...b.opt,...d.opt},
    plans:(d.plans||[]).filter(p=>cRoom(p?.room)).map(p=>({id:String(p.id),name:String(p.name),date:String(p.date),room:cRoom(p.room),items:cItems(p.items)})),
    jobs:Array.isArray(d.jobs)?d.jobs.map(j=>({id:String(j.id),name:String(j.name??''),n:Math.max(1,Math.min(6,num(j.n,1))),who:(j.who||[]).map(String)})):b.jobs,jobLog:(d.jobLog||[]).filter(l=>l?.who&&typeof l.who=='object')}}
function validW(d){if(!d)return null;if(Array.isArray(d.items)&&cRoom(d.room)){ // Stand der ersten Fassung
    const c=cClass({...d,id:uid(),name:d.sample?'Beispielklasse':'Meine Klasse'}),r={id:uid(),name:'Klassenzimmer',room:cRoom(d.room),items:cItems(d.items)};if(!c)return null;const at={[c.id+'|'+r.id]:Object.fromEntries(r.items.filter(i=>i.kid).map(i=>[i.id,[i.kid,i.lock?1:0]]))};r.items.forEach(i=>{if(i.type=='seat'){i.kid=null;i.lock=false}});return{v:2,cur:{c:c.id,r:r.id},classes:[c],rooms:[r],at}}
  if(!Array.isArray(d.classes)||!Array.isArray(d.rooms))return null;const classes=d.classes.map(cClass).filter(Boolean),rooms=d.rooms.filter(r=>cRoom(r?.room)).map(r=>({id:String(r.id),name:String(r.name||'Zimmer'),room:cRoom(r.room),items:cItems(r.items)}));if(!classes.length||!rooms.length)return null;
  const at={};for(const[k,v]of Object.entries(d.at||{}))if(v&&typeof v=='object')at[k]=Object.fromEntries(Object.entries(v).filter(([,a])=>Array.isArray(a)));
  return{v:2,cur:{c:classes.some(c=>c.id==d.cur?.c)?d.cur.c:classes[0].id,r:rooms.some(r=>r.id==d.cur?.r)?d.cur.r:rooms[0].id},classes,rooms,at,last:d.last&&typeof d.last=='object'?{...d.last}:{}}}
let inW=null,inK=null,inNf=false;
$('ffile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;inW=inK=null;inNf=false;let d=null;try{d=JSON.parse(await f.text())}catch{}
  if(isEnv(d)){if(keys&&keys.kid==d.kid)try{inW=await openEnv(d,keys.key);inK=keys}catch{}if(!inW){const r=await unlockUI(d,false);if(!r)return;inW=r.w;inK=r.keys;inNf=r.viaNf}}else try{inW=validW(d)}catch{}
  if(!inW){$('dmore').close();return toast('Das ist keine Sitzplan-Datei.')}$('fmsg').textContent=`In der Datei: ${inW.classes.map(c=>c.name).join(', ')}. Zu Ihren Klassen dazunehmen oder alles hier ersetzen?`;$('fask').hidden=false;$('fask').scrollIntoView({block:'nearest'})};
const inNames=()=>inW.classes.flatMap(c=>c.sample?[]:c.kids.flatMap(k=>[k.first,k.last]));
$('frep').onclick=async()=>{const n=inK&&inK!=keys;if(!inK&&real(inW)&&!await ensure(inNames()))return;if(inK)keys=inK;W=inW;$('dmore').close();openW(W.cur.c,W.cur.r);toast(n?'Datei geöffnet. Ab jetzt gilt das Passwort dieser Datei.':'Datei geöffnet.');if(n&&inNf)askPw('reset')};
$('fadd').onclick=async()=>{if(!keys&&real(inW)){if(inK)keys=inK;else if(!await ensure(inNames()))return}fold();const m=new Map,re=(l,mine)=>l.forEach(x=>{const n=uid();m.set(x.id,n);x.id=n;if(mine.some(y=>y.name==x.name))x.name+=' (2)'});re(inW.classes,W.classes);re(inW.rooms,W.rooms);for(const[k,v]of Object.entries(inW.at)){const[a,b]=k.split('|');if(m.has(a)&&m.has(b))W.at[m.get(a)+'|'+m.get(b)]=v}W.classes.push(...inW.classes);W.rooms.push(...inW.rooms);$('dmore').close();openW(m.get(inW.cur.c),m.get(inW.cur.r));toast('Klassen und Zimmer dazugenommen.')};

/* ---------- Kleine Bilder von Plänen ---------- */
const withS=(o,f)=>{const k=S;S={...k,...o};try{return f()}finally{S=k}};
const pic=(o,w={})=>withS(o,()=>{const b=box(),k=flip;flip=false;const h=`<svg viewBox="${b.x-12} ${b.y-12} ${b.w+24} ${b.h+24}" aria-hidden="true">${world(pal(),{print:1,...w})}</svg>`;flip=k;return h});
const picC=new Map,planPic=p=>{const h=document.documentElement.dataset,k=p.id+h.mode+h.contrast;if(!picC.has(k)){if(picC.size>200)picC.clear();picC.set(k,pic({room:p.room,items:p.items},{bare:1}))}return picC.get(k)};

/* ---------- Kinder: Liste, Auswahl, Fenster pro Kind ---------- */
let multi=null,wk=null;
const badge=(t,c='')=>`<span class="bd ${c}">${esc(t)}</span>`;
function uiKids(){if(multi)multi=new Set([...multi].filter(kid));$('msel').setAttribute('aria-pressed',!!multi);$('msel').textContent=multi?'Auswahl beenden':'Mehrere auswählen';$('msel').hidden=!S.kids.length;
  $('kids').innerHTML=S.kids.map(k=>{const r=S.rules.filter(r=>r.a==k.id||r.b==k.id).length;return`<button data-k="${esc(k.id)}"${multi?` role="checkbox" aria-checked="${multi.has(k.id)}"`:''} class="${k.out?'aw':''}">${multi?'<i class="ck"></i>':''}<span class="nm">${esc(listName(k))||'Ohne Namen'}</span><span class="bs">${k.out?badge('fehlt','rd'):''}${(k.wish||[]).map(w=>badge(WISH[w])).join('')}${r?badge(r==1?'1 Regel':r+' Regeln'):''}${k.g?badge(k.g,'gd'):''}</span>${multi?'':'<i class="ch"></i>'}</button>`}).join('');
  $('mbar').hidden=!multi;if(multi){const l=[...multi].map(kid),n=l.length,on=f=>n>0&&l.every(f),B=(a,t,f)=>`<button data-m="${a}"${n?'':' disabled'}${f?` aria-pressed="${on(f)}"`:''}>${t}</button>`;
    $('mbar').innerHTML=`<div class="row"><b style="flex:1">${n} ${n==1?'Kind':'Kinder'} gewählt</b><button data-m="all">${n==S.kids.length?'Keine':'Alle'}</button></div><div class="chips">${Object.entries(WISH).map(([w,t])=>B(w,t,k=>has(k,w))).join('')}${B('out','fehlt',k=>k.out)}${B('w','Mädchen (w)',k=>k.g=='w')}${B('m','Knaben (m)',k=>k.g=='m')}</div><div class="row"><button class="g" data-m="apart"${n>1?'':' disabled'}>Alle trennen</button><button class="g" data-m="del"${n?'':' disabled'}>Entfernen</button></div>`}}
const setWish=(k,w,on)=>{k.wish=(k.wish||[]).filter(x=>x!=w&&!(on&&(w=='front'&&x=='back'||w=='back'&&x=='front')));if(on)k.wish.push(w)};
const setOut=(k,on)=>{k.out=on;if(on)seats().forEach(s=>{if(s.kid==k.id){s.kid=null;s.lock=false}})};
function dropKid(id){S.kids=S.kids.filter(k=>k.id!=id);S.rules=S.rules.filter(r=>r.a!=id&&r.b!=id);S.jobs.forEach(j=>j.who=j.who.map(w=>w==id?'':w));seats().forEach(s=>{if(s.kid==id){s.kid=null;s.lock=false}})}
const addRule=(a,b,k)=>{S.rules=S.rules.filter(r=>!(r.a==a&&r.b==b||r.a==b&&r.b==a));S.rules.push({a,b,k})};
$('kids').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const id=b.dataset.k;if(multi){multi.has(id)?multi.delete(id):multi.add(id);uiKids();$('kids').querySelector(`[data-k="${CSS.escape(id)}"]`)?.focus({preventScroll:true})}else openKid(id)};
$('msel').onclick=()=>{multi=multi?null:new Set;uiKids()};
$('mbar').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const a=b.dataset.m,l=[...multi].map(kid);if(a=='all'){multi=new Set(l.length==S.kids.length?[]:S.kids.map(k=>k.id));uiKids();return}
  if(WISH[a]){const on=!l.every(k=>has(k,a));l.forEach(k=>setWish(k,a,on))}if(a=='out'){const on=!l.every(k=>k.out);l.forEach(k=>setOut(k,on))}if(a=='w'||a=='m'){const on=!l.every(k=>k.g==a);l.forEach(k=>k.g=on?a:'')}
  if(a=='apart'){l.forEach((x,i)=>l.slice(i+1).forEach(y=>addRule(x.id,y.id,'apart')));toast(`${l.length} Kinder werden voneinander getrennt.`)}if(a=='del'){l.forEach(k=>dropKid(k.id));toast(`${l.length} ${l.length==1?'Kind':'Kinder'} entfernt. Mit «Rückgängig» kommen sie zurück.`)}commit()};
async function addKid(){const v=$('newkid').value.trim().replace(/\s+/g,' ');if(!v){$('newkid').focus();return}const w=v.split(' ');if(!keys&&!plainOk&&!await ensure(w))return;S.sample=false;S.kids.push({id:uid(),first:w.shift(),last:w.join(' '),g:'',wish:[],out:false});$('newkid').value='';commit();$('newkid').focus();$('kids').lastElementChild.scrollIntoView({block:'nearest'})}
$('addkid').onclick=addKid;$('newkid').onkeydown=e=>{if(e.key=='Enter'){e.preventDefault();addKid()}};
function openKid(id){wk=id;drawKid();if(!$('dkid').open)$('dkid').showModal();$('kbody').scrollTop=0}
function drawKid(){const k=kid(wk);if(!k){$('dkid').close();return}$('kname').textContent=nameOf(k,1)||'Kind';const o=S.kids.filter(x=>x!=k);
  $('kbody').innerHTML=`<div class="row"><label class="f">Vorname<input id="kf" data-f="first" value="${esc(k.first)}" autocomplete="off"></label><label class="f">Nachname<input id="kl2" data-f="last" value="${esc(k.last)}" autocomplete="off"></label></div>
  <div><h3>Geschlecht</h3><div class="seg" id="kg">${[['w','Mädchen (w)'],['m','Knabe (m)'],['','Keine Angabe']].map(([v,t])=>`<button type="button" data-g="${v}" aria-pressed="${k.g==v}">${t}</button>`).join('')}</div></div>
  <div><h3>Wunschplatz</h3><div class="chips">${Object.entries(WISH).map(([w,t])=>`<button type="button" data-w="${w}" aria-pressed="${!!has(k,w)}">${t}</button>`).join('')}</div></div>
  <label class="opt"><input type="checkbox" id="kout"${k.out?' checked':''}><span>Fehlt (wird beim Verteilen ausgelassen)</span></label>
  <div><h3>Wer sitzt daneben?</h3>${S.rules.map((r,i)=>r.a==k.id||r.b==k.id?`<div class="rule"><span>${r.k=='near'?'neben':'nicht neben'} ${esc(nameOf(kid(r.a==k.id?r.b:r.a)))}</span><button type="button" class="x" data-r="${i}" aria-label="Regel entfernen">×</button></div>`:'').join('')}${o.length?`<div class="row" style="margin-top:6px"><select id="ko" class="g" aria-label="Anderes Kind">${o.map(x=>`<option value="${esc(x.id)}">${esc(nameOf(x))}</option>`).join('')}</select><button type="button" data-n="apart">Nicht neben</button><button type="button" data-n="near">Neben</button></div>`:''}</div>`}
$('kbody').onchange=async e=>{const k=kid(wk),f=e.target.dataset.f;if(!k)return;if(e.target.id=='kout'){setOut(k,e.target.checked);commit()}if(!f)return;const v=e.target.value.trim(),id=wk;if(!keys&&!plainOk&&v){if(!await ensure([v])){drawKid();return}S.sample=false}if(kid(id)){kid(id)[f]=v;commit();if(wk==id)$('kname').textContent=nameOf(kid(id),1)||'Kind'}};
$('kbody').onclick=e=>{const b=e.target.closest('button'),k=kid(wk);if(!b||!k)return;const d=b.dataset;if(d.g!=null)k.g=d.g;if(d.w)setWish(k,d.w,!has(k,d.w));if(d.r!=null)S.rules.splice(+d.r,1);if(d.n)addRule(k.id,$('ko').value,d.n);commit();drawKid()};
$('knext').onclick=()=>{const i=S.kids.findIndex(k=>k.id==wk);openKid(S.kids[(i+1)%S.kids.length].id)};
$('kdel').onclick=()=>{const n=nameOf(kid(wk));dropKid(wk);$('dkid').close();commit();toast(`${n} entfernt. Mit «Rückgängig» kommt das Kind zurück.`)};

/* ---------- Startseite ---------- */
let home=false;
function setHome(v){home=v;document.body.classList.toggle('home',v);$('home').hidden=!v;if(v){closeMenu();setArm(null);sel.clear();drawHome()}else requestAnimationFrame(fit)}
const roomsOf=c=>{const l=W.rooms.filter(r=>Object.keys(W.at[c.id+'|'+r.id]||{}).length),f=W.last?.[c.id];return l.sort((a,b)=>(b.id==f)-(a.id==f))};
function drawHome(){fold();$('hcards').innerHTML=W.classes.map(c=>{const l=roomsOf(c),r=l[0]||W.rooms.find(r=>r.id==W.last?.[c.id])||W.rooms[0],at=W.at[c.id+'|'+r.id]||{},ok=new Set(c.kids.map(k=>k.id)),items=r.items.map(i=>at[i.id]&&ok.has(at[i.id][0])?{...i,kid:at[i.id][0]}:i),n=c.kids.length;
    return`<div class="card"><button class="cm" data-c="${esc(c.id)}" data-r="${esc(r.id)}">${pic({room:r.room,items,kids:c.kids,opt:c.opt,jobs:c.jobs})}<b>${esc(c.name)}</b><span class="soft">${n?`${n} ${n==1?'Kind':'Kinder'}, ${esc(r.name)}`:'Noch keine Kinder'}</span></button>${l.length>1?`<div class="chips">${l.slice(1).map(x=>`<button data-c="${esc(c.id)}" data-r="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>`:''}</div>`}).join('')+'<div class="card"><button class="cm new" data-new="1"><span class="plus">+</span><b>Neue Klasse</b></button></div>'}
$('hcards').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.new){addClass();$('newkid').focus();return}openW(b.dataset.c,b.dataset.r);tab='pl';ui()};
$('homeb').onclick=()=>setHome(!home);$('hman').onclick=()=>manage();$('dman').addEventListener('close',()=>{if(home)drawHome()});

/* ---------- Fertige Zimmer ---------- */
const std=(w,h,o={})=>[mk('board',w/2,12),mk('door',w-70,h,{r:180}),...[.25,.5,.75].map(f=>mk('win',0,h*f,{r:-90})),mk('desk',170,115),mk('shelf',w-35,h*.32,{r:90}),mk('sink',w-60,60),mk('plant',45,h-55)].filter(i=>!o.no?.includes(i.type));
const TPL=[['Klassenzimmer','Zweierreihen, 10 × 8 m',1000,800,'rows',0,()=>std(1000,800)],['Gruppentische','Vierergruppen, 10 × 8.5 m',1000,850,'group',0,()=>std(1000,850)],['Hufeisen','Alle sehen sich, 10 × 8.5 m',1000,850,'u',0,()=>std(1000,850)],['Stuhlkreis','Kindergarten oder Klassenrat, 9 × 8 m',900,800,'circle',0,()=>[...std(900,800,{no:['desk']}),mk('rug',450,455,{w:220,h:220})]],['Prüfung','Einzeltische mit Abstand, 11 × 9 m',1100,900,'single',0,()=>std(1100,900)],['Gruppenraum','Klein, 8 Plätze, 6.5 × 5.5 m',650,550,'rows',8,()=>[mk('board',325,12,{w:200}),mk('door',580,550,{r:180}),mk('win',0,275,{r:-90}),mk('shelf',615,130,{r:90})]]];
const tplS=(t,old=[])=>withS({room:[[0,0],[t[2],0],[t[2],t[3]],[0,t[3]]],items:[...t[6](),...old]},()=>{layout(t[4],t[5]||S.kids.filter(k=>!k.out).length||24);return{room:S.room,items:S.items}});
function openTpl(){const h=TPL.map((t,i)=>{const x=tplS(t);return`<button type="button" data-i="${i}">${pic(x,{bare:1})}<b>${t[0]}</b><span class="soft">${t[1]}</span></button>`}).join('');$('tpls').innerHTML=h;$('dtpl').showModal()}
$('tpl').onclick=openTpl;$('tpls').onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=tplS(TPL[b.dataset.i],seats());S.room=x.room;S.items=x.items;sel.clear();$('dtpl').close();commit();fit();toast('Vorlage übernommen. Alles lässt sich verschieben und anpassen.')};

/* ---------- Tischreihe aufziehen ---------- */
function rowOf(t,a,b){const dx=b.x-a.x,dy=b.y-a.y,h=Math.abs(dx)>=Math.abs(dy),d=h?dx:dy,w=C[t].w,f=mk(t,a.x,a.y,{r:h?0:90});snap(f);return Array.from({length:Math.min(12,1+Math.round(Math.abs(d)/w))},(_,i)=>({...f,id:uid(),x:f.x+(h?Math.sign(d)*w*i:0),y:f.y+(h?0:Math.sign(d)*w*i)})).filter(i=>inPoly(i.x,i.y))}
function placeRow(l){if(!l.length)return;used(l[0].type,l.length);S.items.push(...l);if(view.ts)l.forEach(t=>fillTable(t,S.items));sel=new Set(l.map(i=>i.id));setArm(null);sel=new Set(l.map(i=>i.id));commit()}
$('ots').onchange=e=>{view.ts=e.target.checked;saveView()};

/* ---------- Stift und Finger ---------- */
let coarse=false;
addEventListener('pointerdown',e=>{const c=e.pointerType=='touch'||e.pointerType=='pen';if(c!=coarse){coarse=c;document.body.classList.toggle('coarse',c)}},true);

/* ---------- Ruhige Beamer-Ansicht ---------- */
let idleT=0;
function wake(){const on=showing||jobsOn;if(!on&&!document.body.classList.contains('idle'))return;document.body.classList.remove('idle');clearTimeout(idleT);if(on)idleT=setTimeout(()=>(showing||jobsOn)&&document.body.classList.add('idle'),3000)}
for(const n of['pointermove','pointerdown','keydown'])addEventListener(n,wake,true);

/* ---------- Gespeichert, Sicherungskopie ---------- */
function setSaved(t,bad){const e=$('saved');if(e.textContent!=t)e.textContent=t;e.classList.toggle('bad',!!bad)}
const DAY=864e5,dstr=t=>new Date(t).toLocaleDateString('de-CH');
function touched(){if(!real(W))return;let c=false;if(!view.since){view.since=Date.now();c=true}if(!view.dirty){view.dirty=true;c=true}if(c)saveView(true)}
async function backup(){fold();const j=JSON.stringify(W),ok=await save('Sitzpläne '+today()+'.json',new Blob([keys?await sealW(j,keys):j],{type:'application/json'}));if(ok){view.bak=Date.now();view.dirty=false;view.snz=0;saveView(true);$('rem').hidden=true;toast('Sicherungskopie gespeichert.')}}
function remind(){const from=view.bak||view.since,due=view.every&&from&&view.dirty&&S&&real(W)&&Date.now()-from>view.every*DAY&&Date.now()>(view.snz||0);$('rem').hidden=!due;if(due){const d=Math.floor((Date.now()-from)/DAY);$('remt').textContent=view.bak?`Ihre letzte Sicherungskopie ist ${d} Tage alt.`:'Sie haben noch keine Sicherungskopie. Ohne sie sind die Pläne weg, wenn der Browser geleert wird.'}}
$('remy').onclick=backup;$('remn').onclick=()=>{view.snz=Date.now()+3*DAY;saveView(true);$('rem').hidden=true};
$('vbak').onchange=e=>{view.every=+e.target.value;saveView(true);remind()};

/* ---------- Aufklappbare Bereiche merken sich ihren Zustand ---------- */
document.querySelectorAll('details.sec').forEach(d=>{const k=d.dataset.o;if(view.open&&k in view.open)d.open=view.open[k];d.addEventListener('toggle',()=>{view.open={...view.open,[k]:d.open};saveView(true)})});

/* ---------- Verteilungen durchblättern ---------- */
let mixes=[],mi=-1;
const J=JSON.stringify,snapM=()=>seats().map(s=>[s.id,s.kid,!!s.lock]);
function mixed(run){const a=snapM();if(!run())return false;if(a.some(x=>x[1])&&!mixes.some(m=>J(m)==J(a)))mixes.push(a);mixes.push(snapM());mixes=mixes.slice(-30);mi=mixes.length-1;commit();return true}
function uiMix(){const j=J(snapM()),k=mixes.findIndex(m=>J(m)==j);if(k>=0)mi=k;$('mixnav').hidden=mixes.length<2;$('mixt').textContent=k>=0?`Verteilung ${mi+1} von ${mixes.length}`:`Von Hand geändert (${mixes.length} Verteilungen)`;$('mixb').disabled=k==0;$('mixf').disabled=k==mixes.length-1}
function mixGo(d){const a=snapM();if(!mixes.some(m=>J(m)==J(a))){mixes.splice(++mi,0,a)}mi=Math.max(0,Math.min(mixes.length-1,mi+d));const m=new Map(mixes[mi].map(x=>[x[0],x]));seats().forEach(s=>{const x=m.get(s.id),k=x&&kid(x[1]);s.kid=k&&!k.out?k.id:null;s.lock=!!(s.kid&&x[2])});closeMenu();commit()}
$('mixb').onclick=()=>mixGo(-1);$('mixf').onclick=()=>mixGo(1);

/* ---------- Kind im Plan finden ---------- */
let found=null;
function find(){const q=$('find').value.trim().toLowerCase();found=null;$('findt').textContent='';if(q){const l=S.kids.filter(k=>(k.first+' '+k.last).toLowerCase().split(/[\s-]+/).some(w=>w.startsWith(q))||nameOf(k,1).toLowerCase().startsWith(q)),at=new Map(seats().filter(s=>s.kid).map(s=>[s.kid,s.id])),no=l.filter(k=>!at.has(k.id));found=new Set(l.map(k=>at.get(k.id)).filter(Boolean));$('findt').textContent=!l.length?'Kein Kind mit diesem Namen.':no.length?`Ohne Platz: ${no.map(k=>nameOf(k)).join(', ')}.`:''}render()}
$('find').oninput=find;$('find').onkeydown=e=>{if(e.key=='Escape'){e.stopPropagation();endFind();e.target.blur()}};
function endFind(){$('find').value='';$('findt').textContent='';found=null;render()}

/* ---------- Schnell fixieren ---------- */
let lpT=0,lpAt=0;
function quickLock(s){lpAt=Date.now();closeMenu();if(!s.kid){toast('Nur besetzte Plätze lassen sich fixieren.');return}s.lock=!s.lock;commit();toast(s.lock?`${nameOf(kid(s.kid))} ist fixiert und bleibt beim Verteilen sitzen.`:`${nameOf(kid(s.kid))} ist nicht mehr fixiert.`)}
const holdLock=s=>{clearTimeout(lpT);lpT=setTimeout(()=>{if(D?.k=='seat'&&!D.moved&&D.s==s){D=null;quickLock(s)}},550)};
svg.oncontextmenu=e=>{e.preventDefault();if(!S||showing||tab=='zi'||Date.now()-lpAt<1200)return;const s=seatAt(toW(e.clientX,e.clientY));if(s){clearTimeout(lpT);D=null;quickLock(s)}};

/* ---------- Seitenleiste ---------- */
function setSide(on){view.side=on;saveView(true);document.body.classList.toggle('noside',!on);$('side').textContent=on?'Leiste ausblenden':'Leiste zeigen'}
$('side').onclick=()=>setSide(!view.side);

/* ---------- Möbel festmachen, Zimmer kopieren ---------- */
const isFix=i=>!!i.fix,loose=g=>g.filter(i=>!i.fix);
const fixSet=()=>S.items.filter(i=>i.type!='seat'&&!isT(i));
$('fixall').onclick=()=>{const l=fixSet();if(!l.length)return toast('Es gibt noch nichts zum Festmachen.');const on=!l.every(isFix);l.forEach(i=>i.fix=on);commit();toast(on?'Wände, Türen, Fenster und Möbel sind festgemacht. Tische bleiben beweglich.':'Alles lässt sich wieder verschieben.')};
function pins(P){return tab=='zi'&&!showing?S.items.filter(isFix).map(i=>{const a=aabb(i),on=C[i.type].on;return`<g transform="translate(${on?i.x:a.r-4} ${on?i.y:a.t+4})"><circle r="8" fill="${P.ink}" opacity=".85"/><path d="M-3.5 -.5h7v4.5h-7zM-2.2 -.5v-1.8a2.2 2.2 0 0 1 4.4 0v1.8" fill="${P.floor}" stroke="${P.floor}" fill-rule="evenodd"/></g>`}).join(''):''}
$('copyroom').onclick=()=>{fold();const r=curR(),n=structuredClone(r);n.id=uid();let b=r.name.replace(/ \(Kopie( \d+)?\)$/,'')+' (Kopie',k=1;while(W.rooms.some(x=>x.name==b+(k>1?' '+k:'')+')'))k++;n.name=b+(k>1?' '+k:'')+')';W.rooms.push(n);for(const c of W.classes){const a=W.at[c.id+'|'+r.id];if(a)W.at[c.id+'|'+n.id]=structuredClone(a)}openW(W.cur.c,n.id);tab='zi';ui();toast(`«${n.name}» ist offen. Das Original bleibt, wie es war.`)};

/* ---------- Möbel suchen, häufig gebraucht ---------- */
const WORDS={board:'tafel',screen:'beamer leinwand monitor projektor',pin:'korkwand anschlag',sink:'waschbecken brünneli spülbecken wasser',bin:'kübel abfalleimer papierkorb',cup:'kasten schaft',shelf:'gestell bücher bibliothek',free:'anderes sonstiges eigenes kiste',chair:'hocker sitz',sofa:'couch leseecke',rug:'kreis leseecke',pc:'laptop drucker',desk:'pult lehrperson',t1:'pult bank',t2:'pult bank',t4:'gruppentisch',tr:'kreis rund',col:'pfeiler',wall:'mauer trennwand',plant:'blume baum'};
const catBtns=(el,l)=>{const k=l.join();if(el.dataset.k!=k){el.dataset.k=k;el.innerHTML=l.map(t=>`<button data-arm="${t}"><svg></svg>${C[t].n}</button>`).join('');el.querySelectorAll('button').forEach(bindArm);thumbs()}el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.arm==arm))};
function uiCat(){const q=$('msuch').value.trim().toLowerCase(),fav=Object.entries(view.use||{}).filter(([t,n])=>C[t]&&t!='seat'&&n>0).sort((a,b)=>b[1]-a[1]).slice(0,6).map(a=>a[0]);
  document.querySelectorAll('#zi .sec').forEach(d=>d.hidden=!!q);$('fres').hidden=!q;$('favs').hidden=!!q||fav.length<2;if(!q)catBtns($('fcat'),fav);
  if(q){const l=Object.keys(C).filter(t=>t!='seat'&&(C[t].n+' '+(WORDS[t]||'')).toLowerCase().includes(q));catBtns($('fres'),l);if(!l.length)$('fres').innerHTML='<p class="soft">Nichts gefunden. Nehmen Sie «Eigenes Möbel» und beschriften Sie es.</p>'}}
$('msuch').oninput=uiCat;
const used=(t,n=1)=>{if(t=='seat')return;view.use={...view.use,[t]:(view.use?.[t]||0)+n};saveView(true)};

/* ---------- Ämtli am Beamer und auf Papier ---------- */
let jobsOn=false;
const jobRows=f=>S.jobs.filter(j=>j.name).map(j=>[j.name,j.who.map(kid).filter(Boolean).map(k=>f?nameOf(k,1):nameOf(k))]);
function showJobs(){const l=jobRows(S.opt.last);if(!l.length)return toast('Zuerst ein Ämtli anlegen.');jobsOn=true;setHelp(false);$('jgrid').innerHTML=l.map(([n,w])=>`<div><h3>${esc(n)}</h3>${w.map(x=>`<p>${esc(x)}</p>`).join('')||'<p class="soft">offen</p>'}</div>`).join('');$('jshow').hidden=false;document.documentElement.requestFullscreen?.().catch(()=>{});fitJobs();wake()}
function fitJobs(){if(!jobsOn)return;const g=$('jgrid'),n=g.children.length,H0=$('jshow').clientHeight-g.offsetTop-20;let best=0,bc=1;for(let c=1;c<=Math.min(n,innerWidth>900?4:2);c++){g.style.gridTemplateColumns=`repeat(${c},minmax(0,1fr))`;let lo=12,hi=110;while(hi-lo>1){const m=(lo+hi)/2;g.style.fontSize=m+'px';const ok=g.scrollHeight<=H0&&[...g.querySelectorAll('h3,p')].every(e=>e.scrollWidth<=e.clientWidth+1);ok?lo=m:hi=m}if(lo>best){best=lo;bc=c}}g.style.gridTemplateColumns=`repeat(${bc},minmax(0,1fr))`;g.style.fontSize=best+'px'}
function endJobs(){if(!jobsOn)return;jobsOn=false;$('jshow').hidden=true;$('jgrid').innerHTML='';document.body.classList.remove('idle');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
$('jbeam').onclick=showJobs;$('jend').onclick=endJobs;addEventListener('resize',fitJobs);
$('jprint').onclick=()=>{ek='jobs';$('export').onclick()};
function jobsSVG(f){const W0=2100,H0=2970,m=130,l=jobRows(f);let g=T(m,220,120,'Ämtli','font-weight="700"')+T(W0-m,200,46,`${curC()?.name||''}, ${today()}`,'text-anchor="end"');const y0=300,rh=Math.min(330,(H0-y0-120)/Math.max(1,l.length)),cw=(W0-2*m)/2-30;
  l.forEach(([n,w],i)=>{const y=y0+i*rh,c=COL[i%7],t=w.length?w:['offen'],two=t.length>3,rows=two?Math.ceil(t.length/2):t.length,s0=Math.min(76,(rh-50)/(rows*1.2)),nw=two?cw/2-20:cw;
    g+=`<rect x="${m}" y="${y+8}" width="${W0-2*m}" height="${rh-16}" rx="22" fill="#f3f4f7"/><rect x="${m}" y="${y+8}" width="26" height="${rh-16}" rx="13" fill="${c}"/>`;const js=Math.min(78,(rh-40)*.6,(cw-70)/tw(n,1,1));g+=T(m+70,y+rh/2+js*.35,js.toFixed(1),n,'font-weight="700"');
    t.forEach((x,k)=>{const s=Math.min(s0,nw/tw(x,1)),r=two?k%rows:k,q=two?Math.floor(k/rows):0;g+=T(m+cw+60+q*(nw+20),y+rh/2+(r-(rows-1)/2)*s0*1.2+s*.35,s.toFixed(1),x,w.length?'':'fill="#8a90a5"')})});return g}

/* ---------- Beamer: kräftige Farben, Tempo, Ton ---------- */
const VIV=['#ffc400','#ff7a45','#45d158','#45b0ff','#b28cff','#ff6fb1','#1fd6ba','#ccd4d6'];
const TEMPO=[['langsam',1.8,3800],['normal',1,2600],['schnell',.45,1500]];
let bset=false,au=null;
function ping(end){if(view.snd===false||!au)return;try{const t=au.currentTime,play=(f,d,l,v)=>{const o=au.createOscillator(),g=au.createGain();o.type='triangle';o.frequency.setValueAtTime(f,t+d);g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(v,t+d+.012);g.gain.exponentialRampToValueAtTime(.0008,t+d+l);o.connect(g).connect(au.destination);o.start(t+d);o.stop(t+d+l+.05)};if(end)[523,659,784,1047].forEach((f,i)=>play(f,.18+i*.11,.55,.16));else play([523,587,659,784,880][rnd(5)],0,.28,.2)}catch{}}
const openAudio=()=>{if(view.snd===false)return;try{au??=new AudioContext;au.resume()}catch{}};

/* ---------- Kurze Führung ---------- */
const TOUR=[['kl','#imp','Klassenliste','Hier lesen Sie Ihre Klasse ein: Textdatei, Excel oder einfach einfügen.'],['kl','#kids','Kinder','Ein Kind antippen: Wunschplatz, Regeln oder «fehlt».'],['zi','#tpl','Zimmer','Beginnen Sie mit einem fertigen Zimmer und schieben Sie die Möbel zurecht.'],['pl','#mix','Verteilen','Ein Klick verteilt die Klasse. Mit den Pfeilen darunter blättern Sie später zurück.'],['pl','#stage','Plan','Platz antippen, um ein Kind zu wählen. Ziehen tauscht zwei Kinder. Rechtsklick oder lange drücken fixiert.'],['pl','#psave','Speichern','Gespeicherte Pläne helfen, später neue Nachbarn zu finden.'],['pl','#show','Beamer','Zeigt den Plan gross, mit Auslosung und Zufallskind.'],['pl','#export','Drucken','Sitzplan, Stellvertretung, Tischkärtchen und Ämtli, mit Vorschau.'],['pl','#help','Hilfe','Einschalten und auf etwas zeigen: Jeder Knopf wird erklärt.']];
let ti=-1;
function tour(i){if(home)setHome(false);const n=TOUR.length;if(i<0||i>=n){ti=-1;$('tour').hidden=$('spot').hidden=true;view.tour=true;saveView(true);return}ti=i;const[t,q,h,x]=TOUR[i];if(!view.side)setSide(true);if(tab!=t){tab=t;sel.clear();setArm(null);ui();render()}
  let el=document.querySelector(q);for(let d=el.closest('details');d;d=d.parentElement.closest('details'))d.open=true;if(!el.getClientRects().length)el=$('more');el.scrollIntoView({block:'nearest'});
  $('tour').innerHTML=`<b>${h}</b><p>${x}</p><div class="row"><span class="soft" style="flex:1">${i+1} von ${n}</span>${i?'<button data-t="-1">Zurück</button>':''}<button data-t="x">Beenden</button><button class="main" data-t="1">${i==n-1?'Fertig':'Weiter'}</button></div>`;$('tour').hidden=$('spot').hidden=false;requestAnimationFrame(()=>placeTour(el))}
function placeTour(el){const r=el.getBoundingClientRect(),b=$('tour'),s=$('spot'),t=Math.max(0,r.top),bt=Math.min(innerHeight,r.bottom),w=b.offsetWidth,h=b.offsetHeight;Object.assign(s.style,{left:r.left-6+'px',top:t-6+'px',width:r.width+12+'px',height:bt-t+12+'px'});let x=r.left,y=bt+16;if(y+h>innerHeight-8)y=t-h-16;if(y<8){y=Math.max(8,innerHeight/2-h/2);x=r.right+16;if(x+w>innerWidth-8){x=r.left+r.width/2-w/2;y=Math.max(8,bt-h-24)}}b.style.left=Math.max(8,Math.min(innerWidth-w-8,x))+'px';b.style.top=y+'px'}
$('tour').onclick=e=>{const t=e.target.dataset.t;if(t)tour(t=='x'?-1:ti+ +t)};
$('mtour').onclick=()=>{$('dmore').close();tour(0)};$('ty').onclick=()=>{$('tourask').hidden=true;tour(0)};$('tn').onclick=()=>{$('tourask').hidden=true;view.tour=true;saveView(true)};
let firstRun=false;$('dwiz').addEventListener('close',()=>{if(firstRun&&!view.tour&&S){firstRun=false;$('tourask').hidden=false}});

/* ---------- Tastenkürzel ---------- */
const KEYS=[['Überall',[['1 bis 4','Klasse, Zimmer, Sitzplan, Ämtli'],['Ctrl + Z','Rückgängig'],['Ctrl + Y','Wiederholen'],['Ctrl + F','Kind im Plan finden'],['L','Seitenleiste aus- und einblenden'],['B','Beamer'],['P','Drucken'],['+ und −','Vergrössern, verkleinern'],['0','Ganzes Zimmer zeigen'],['?','Diese Übersicht']]],['Sitzplan',[['Rechtsklick','Kind fixieren oder lösen'],['V','Zufällig verteilen'],['Pfeil links, rechts','Durch die Verteilungen blättern']]],['Zimmer',[['R','Drehen'],['Pfeiltasten','Um 5 cm schieben, mit Umschalttaste um 25 cm'],['Ctrl + D','Kopieren an Ort'],['Ctrl + C, Ctrl + V','Kopieren und einfügen'],['Delete','Löschen'],['Ctrl + A','Alles wählen'],['Umschalttaste + Klick','Mehrere wählen'],['Leertaste + Ziehen','Plan verschieben']]],['Beamer',[['Esc','Beenden']]]];
function showKeys(){$('klist').innerHTML=KEYS.map(([h,l])=>`<div><h3>${h}</h3><dl>${l.map(([k,t])=>`<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl></div>`).join('');$('dkeys').showModal()}
$('mkeys').onclick=()=>{$('dmore').close();showKeys()};
function hotkey(e,k){if(/^[1-4]$/.test(k)){document.querySelectorAll('#tabs button')[k-1].click();return true}const f={l:()=>setSide(!view.side),b:()=>$('show').click(),p:()=>$('export').click(),'+':()=>zoom(1.25),'-':()=>zoom(.8),'0':fit,'?':showKeys}[k]||(tab=='pl'&&{v:()=>$('mix').click(),arrowleft:()=>mixes.length>1&&!$('mixb').disabled&&mixGo(-1),arrowright:()=>mixes.length>1&&!$('mixf').disabled&&mixGo(1)}[k]);if(!f)return false;e.preventDefault();f();return true}

/* ---------- Handy: Bereich unter dem Plan ziehen ---------- */
const setPh=f=>{view.ph=Math.max(0,Math.min(.86,f));document.documentElement.style.setProperty('--ph',(view.ph*100).toFixed(1)+'%')};
{let g=null;const G=$('grip'),H=()=>document.querySelector('main').getBoundingClientRect();
G.onpointerdown=e=>{G.setPointerCapture(e.pointerId);g={y:e.clientY,f:view.ph,m:false}};
G.onpointermove=e=>{if(!g)return;if(Math.abs(e.clientY-g.y)>5)g.m=true;if(g.m){const r=H();setPh((r.bottom-e.clientY)/r.height)}};
G.onpointerup=()=>{if(!g)return;const r=H(),lo=76/r.height;if(!g.m)setPh(view.ph<=lo+.05?.48:lo);else if(view.ph<lo+.08)setPh(lo);g=null;saveView(true)};G.onpointercancel=()=>g=null;
G.onkeydown=e=>{const d={ArrowUp:.1,ArrowDown:-.1}[e.key];if(d){e.preventDefault();e.stopPropagation();setPh(Math.max(76/H().height,view.ph+d));saveView(true)}}}
for(const[a,b]of[['h1b','homeb'],['h2b','show'],['h3b','export'],['h4b','redo'],['h5b','lockb']])$(a).onclick=()=>{$('dmore').close();$(b).click()};

/* ---------- Passwortschutz ----------
   Aufbau wie bei KPAL: Alles ist mit einem zufälligen Schlüssel verschlüsselt (AES-GCM 256). Dieser liegt
   zweimal eingepackt daneben: mit dem Passwort (pw) und mit dem Notfallschlüssel (nf), je über PBKDF2-SHA256. */
const PW_MIN = 12, PW_BITS_OK = 40, PW_BITS_STARK = 60;
const PW_HAEUFIG = ['passwort', 'password', 'kennwort', 'hallo', 'schule', 'schulhaus', 'klasse', 'lehrer', 'lehrerin', 'lehrperson',
  'kpal', 'kits', 'sitzplan', 'pass', 'zuerich', 'zurich', 'zürich', 'schweiz', 'altstetten', 'altstetterstrasse', 'sommer', 'winter', 'herbst',
  'fruehling', 'frühling', 'sonne', 'katze', 'hund', 'fussball', 'admin', 'test', 'geheim', 'qwertz', 'qwerty', 'asdf', 'willkommen',
  'januar', 'februar', 'maerz', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
const PW_FOLGEN = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertzuiopü', 'asdfghjklöä', 'yxcvbnm', 'qwertyuiop', 'zxcvbnm'];
function passwortStaerke(pw, kontext) {
  pw = String(pw || '');
  const r = { ok: false, stufe: 0, bits: 0, grund: '' };
  if (!pw) { r.grund = 'leer'; return r; }
  let rest = pw.toLowerCase(), woerter = 0;
  const gefunden = [];
  const liste = (kontext || []).map(function (w) { return String(w || '').toLowerCase().trim(); })
    .reduce(function (a, w) { return a.concat([w], w.split(/[\s\/,.\-_]+/)); }, [])
    .filter(function (w) { return w.length >= 2; })
    .concat(PW_HAEUFIG)
    .sort(function (a, b) { return b.length - a.length; });
  liste.forEach(function (w) {
    if (rest.indexOf(w) < 0) return;
    rest = rest.split(w).join('\u0001');
    woerter++;
    if ((kontext || []).some(function (k) { return String(k || '').toLowerCase().indexOf(w) >= 0; })) gefunden.push(w);
  });
  /* Wiederholungen (aaaa, 1212) und Folgen (abcd, 4321, qwertz) */
  rest = rest.replace(/(.+?)\1+/g, '$1');
  PW_FOLGEN.forEach(function (f) {
    const rf = f.split('').reverse().join('');
    for (let n = f.length; n >= 3; n--) {
      for (let i = 0; i + n <= f.length; i++) {
        [f.slice(i, i + n), rf.slice(i, i + n)].forEach(function (t) { if (rest.indexOf(t) >= 0) rest = rest.split(t).join(t[0]); });
      }
    }
  });
  rest = rest.replace(/\u0001/g, '');
  let set = 0;
  if (/[a-z]/.test(pw)) set += 26;
  if (/[A-Z]/.test(pw)) set += 26;
  if (/[0-9]/.test(pw)) set += 10;
  if (/[^A-Za-z0-9]/.test(pw)) set += 33;
  r.bits = Math.round(Array.from(rest).length * Math.log2(Math.max(set, 10)) + woerter * 5);
  if (Array.from(pw).length < PW_MIN) { r.grund = 'kurz'; r.stufe = r.bits >= PW_BITS_OK ? 1 : 0; return r; }
  if (r.bits < PW_BITS_OK) { r.grund = gefunden.length ? 'kontext' : 'einfach'; r.stufe = 1; return r; }
  r.ok = true;
  r.stufe = r.bits >= PW_BITS_STARK ? 3 : 2;
  return r;
}
const ITER=600000,sub=()=>{const s=globalThis.crypto?.subtle;if(!s)throw Error('Dieser Browser kann nicht verschlüsseln. Bitte Edge oder Chrome verwenden.');return s},enc8=t=>new TextEncoder().encode(t),rb=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const aes=(iv,a)=>({name:'AES-GCM',iv,additionalData:enc8('sitzplan-'+a)}),impKey=d=>sub().importKey('raw',d,'AES-GCM',false,['encrypt','decrypt']);
async function kek(secret,salt,iterations){return sub().deriveKey({name:'PBKDF2',salt,iterations,hash:'SHA-256'},await sub().importKey('raw',enc8(secret),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function pack(dek,secret,a){const salt=rb(16),iv=rb(12),ct=new Uint8Array(await sub().encrypt(aes(iv,a),await kek(secret,salt,ITER),dek));return{iter:ITER,salt:b64(salt),iv:b64(iv),ct:b64(ct)}}
async function unpack(w,secret,a){return new Uint8Array(await sub().decrypt(aes(ub64(w.iv),a),await kek(secret,ub64(w.salt),Math.max(1,Math.min(5e6,num(w.iter,ITER)))),ub64(w.ct)))}
const NFZ='0123456789ABCDEFGHJKMNPQRSTVWXYZ',newCode=()=>[...rb(24)].map(b=>NFZ[b&31]).join('').match(/.{4}/g).join('-');
const normCode=c=>{const s=String(c||'').toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1').replace(/U/g,'V');return s.length==24?s:''};
const isEnv=d=>!!(d&&d.app=='sitzplan'&&d.ct&&d.pw?.ct);
/* Ohne Passwort lesbar sind nur Merkhilfe und Schlüsselnummer, keine Namen von Klassen oder Kindern */
async function sealW(json,k){const iv=rb(12);return JSON.stringify({app:'sitzplan',v:3,kid:k.kid,hint:k.hint,pw:k.pw,nf:k.nf,iv:b64(iv),ct:b64(new Uint8Array(await sub().encrypt(aes(iv,'daten:'+k.kid),k.key,enc8(json))))})}
async function openEnv(d,key){return validW(JSON.parse(new TextDecoder().decode(await sub().decrypt(aes(ub64(d.iv),'daten:'+d.kid),key,ub64(d.ct)))))}
async function unlockEnv(d,secret,art){let dek;try{dek=await unpack(d[art],secret,art+':'+d.kid)}catch(e){if(!globalThis.crypto?.subtle)sub();throw Error(art=='nf'?'Dieser Notfallschlüssel passt nicht.':'Das Passwort stimmt nicht.')}
  const key=await impKey(dek);let w=null;try{w=await openEnv(d,key)}catch{}if(!w)throw Error('Die gespeicherten Daten sind beschädigt.');return{w,keys:{kid:d.kid,dek,key,pw:d.pw,nf:d.nf,hint:String(d.hint||'').slice(0,80)},viaNf:art=='nf'}}

let keys=null,plainOk=false,frozen=false,saving=Promise.resolve(),seq=0,saveOk=true;
const real=w=>w.classes.some(c=>!c.sample&&c.kids.some(k=>k.first||k.last));
const failed=()=>{if(saveOk)toast('Achtung: Der Browser konnte nicht speichern. Bitte unter «Mehr» als Datei speichern.');saveOk=false;setSaved('Nicht gespeichert',1)};
function store(){$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;if(frozen||!S)return;fold();touched();const j=JSON.stringify(W);
  if(!keys){if(real(W)&&!plainOk)return setSaved('Nicht gespeichert',1);try{localStorage.setItem(KEY,j);saveOk=true;setSaved(real(W)?'Gespeichert, ohne Passwort':'Gespeichert')}catch{failed()}return}
  setSaved('Wird gespeichert …');const me=++seq,k=keys;saving=saving.then(async()=>{if(me!=seq||frozen)return;const t=await sealW(j,k);if(me!=seq||frozen)return;localStorage.setItem(KEY,t);localStorage.removeItem('sitzplan-v1');saveOk=true;setSaved('Gespeichert')}).catch(failed)}
/* Zweites Fenster: nur das zuletzt benutzte speichert weiter */
addEventListener('storage',e=>{if(e.key!=KEY||!S||frozen)return;frozen=true;closeAll();$('ubody').innerHTML='<h2>In einem anderen Fenster offen</h2><p>Der Sitzplan-Generator wurde in einem zweiten Fenster geöffnet. Damit nichts verloren geht, speichert nur eines davon.</p><button type="button" class="main" data-u="reload">Hier weiterarbeiten</button>';$('dun').className='full';$('dun').showModal()});
const closeAll=()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close());

const eye=i=>`<label class="opt"><input type="checkbox" data-eye="${i}"><span>Passwort anzeigen</span></label>`;
document.addEventListener('change',e=>{const i=e.target.dataset?.eye;if(i)i.split(',').forEach(x=>$(x).type=e.target.checked?'text':'password')});

/* Entsperren: beim Start (voll) oder für eine geöffnete Datei */
let un=null;
function unlockUI(env,full,msg){return new Promise(res=>{un={env,full,art:'pw',res};$('dun').className=full?'full':'';drawUn(msg);if(!$('dun').open)$('dun').showModal();$('uin')?.focus()})}
function drawUn(msg){const{env,full,art}=un,nf=art=='nf';$('ubody').innerHTML=`<h2>${full?'Sitzpläne gesperrt':'Geschützte Datei öffnen'}</h2>${msg?`<p>${esc(msg)}</p>`:''}${!nf&&env.hint?`<p><b>Merkhilfe:</b> ${esc(env.hint)}</p>`:''}<label class="f">${nf?'Notfallschlüssel vom Notfallblatt':'Passwort'}<input id="uin" type="${nf?'text':'password'}" autocomplete="off" spellcheck="false"${nf?' placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"':''}></label>${nf?'':eye('uin')}<p class="err" id="uerr" role="alert" hidden></p><div class="row"><button class="main g" id="ugo">Öffnen</button>${full?'':'<button type="button" class="g" data-u="cancel">Abbrechen</button>'}</div>${env.nf?`<button type="button" class="lk" data-u="swap">${nf?'Zurück zum Passwort':'Passwort vergessen? Mit dem Notfallschlüssel öffnen'}</button>`:''}${full?'<button type="button" class="lk" data-u="reset">Ohne diese Daten neu beginnen</button>':''}`}
$('dun').addEventListener('cancel',e=>{if($('dun').className=='full')e.preventDefault()});
$('dun').addEventListener('close',()=>{if($('dun').open)return;const u=un;un=null;u?.res(null)});
$('uform').onsubmit=async e=>{e.preventDefault();const u=un,b=$('ugo');if(!u||b.disabled)return;const v=$('uin').value,err=m=>{$('uerr').textContent=m;$('uerr').hidden=false;b.disabled=false;b.textContent='Öffnen';$('uin').select()};
  const s=u.art=='nf'?normCode(v):v;if(!s)return err(u.art=='nf'?'Der Notfallschlüssel hat 24 Zeichen.':'Bitte das Passwort eingeben.');b.disabled=true;b.textContent='Wird geöffnet …';
  try{const r=await unlockEnv(u.env,s,u.art);if(un!=u)return;un=null;$('uin').value='';$('dun').close();$('ubody').innerHTML='';u.res(r)}catch(x){if(un==u)err(x.message)}};
$('ubody').onclick=e=>{const b=e.target.closest('[data-u]'),a=b?.dataset.u;if(a=='cancel')$('dun').close();if(a=='reload')location.reload();if(a=='swap'){un.art=un.art=='nf'?'pw':'nf';drawUn();$('uin').focus()}
  if(a=='reset'){if(b.dataset.s){try{localStorage.removeItem(KEY);localStorage.removeItem('sitzplan-v1')}catch{}un=null;$('dun').close();start({})}else{b.dataset.s=1;b.style.color='var(--red)';b.textContent='Wirklich? Alle Klassen auf diesem Gerät werden gelöscht. Nochmals drücken zum Löschen.'}}};

/* Passwort setzen oder ändern */
let pn=null;
const PWT={leer:'Mindestens 12 Zeichen. Gut sind vier Wörter, die nichts miteinander zu tun haben, mit Zeichen dazwischen.',kontext:'Zu leicht zu erraten: Es enthält einen Namen aus der Klasse oder den Klassennamen.',einfach:'Zu leicht zu erraten: häufige Wörter, Wiederholungen oder Folgen wie 123.'};
const words=()=>[...W.classes.flatMap(c=>[c.name,...c.kids.flatMap(k=>[k.first,k.last])]),...(pn?.names||[])].filter(Boolean);
const pwMsg=(r,n)=>r.grund=='kurz'?`Noch zu kurz: mindestens 12 Zeichen (jetzt ${n}).`:r.ok?r.stufe>2?'Stark.':'Mittel. Noch besser mit einem weiteren Wort.':PWT[r.grund]||PWT.einfach;
function askPw(mode,names){return new Promise(res=>{pn={mode,names,res};const neu=mode=='new';$('pbody').innerHTML=`<h2>${neu?'Namen der Kinder schützen':'Neues Passwort setzen'}</h2><p>${neu?'Bevor echte Namen gespeichert werden, braucht es ein Passwort. Es schützt alle Klassen in diesem Browser und in den Dateien, die Sie speichern.':mode=='reset'?'Sie haben mit dem Notfallschlüssel geöffnet. Setzen Sie jetzt ein neues Passwort. Der Notfallschlüssel gilt weiterhin.':'Der Notfallschlüssel gilt weiterhin. Früher gespeicherte Dateien öffnen sich mit dem alten Passwort.'}</p><label class="f">Passwort<input id="p1" type="password" autocomplete="new-password"></label><p class="soft" id="pinfo" aria-live="polite">${PWT.leer}</p><label class="f">Passwort wiederholen<input id="p2" type="password" autocomplete="new-password"></label>${eye('p1,p2')}<label class="f">Merkhilfe (freiwillig, ohne Passwort lesbar)<input id="ph" maxlength="80" autocomplete="off" placeholder="z. B. Name meines ersten Velos" value="${esc(keys?.hint||'')}"></label>${neu?'<label class="opt"><input type="checkbox" id="pok"><span>Ich habe verstanden: Ohne Passwort und ohne Notfallschlüssel lassen sich die Daten nicht mehr öffnen, auch von der Schule nicht.</span></label>':''}<p class="err" id="perr" role="alert" hidden></p><div class="row"><button class="main g" id="pgo">Passwort setzen</button><button type="button" class="g" id="pno">Abbrechen</button></div>`;$('dpw').showModal();$('p1').focus()})}
$('pform').oninput=e=>{if(e.target.id=='p1')$('pinfo').textContent=pwMsg(passwortStaerke(e.target.value,words()),[...e.target.value].length)};
$('pbody').onclick=e=>{if(e.target.id=='pno')$('dpw').close()};
$('dpw').addEventListener('close',()=>{if($('dpw').open)return;const p=pn;pn=null;$('pbody').innerHTML='';p?.res(false)});
$('pform').onsubmit=async e=>{e.preventDefault();const p=pn,b=$('pgo');if(!p||b.disabled)return;const v=$('p1').value,h=$('ph').value.replace(/\s+/g,' ').trim(),r=passwortStaerke(v,words()),err=m=>{$('perr').textContent=m;$('perr').hidden=false;b.disabled=false;b.textContent='Passwort setzen'},hl=h.toLowerCase().split(/[^\p{L}\p{N}]+/u);
  if(!r.ok)return err(pwMsg(r,[...v].length));if(v!=$('p2').value)return err('Die zwei Passwörter sind nicht gleich.');if(h.toLowerCase().includes(v.toLowerCase()))return err('Die Merkhilfe darf das Passwort nicht enthalten.');
  if([...W.classes.flatMap(c=>c.sample?[]:c.kids.flatMap(k=>[k.first,k.last])),...(p.names||[])].some(n=>n?.length>1&&hl.includes(n.toLowerCase())))return err('In der Merkhilfe steht ein Name aus der Klasse. Sie ist ohne Passwort lesbar.');
  if($('pok')&&!$('pok').checked)return err('Bitte den Hinweis bestätigen.');b.disabled=true;b.textContent='Wird geschützt …';
  try{let code='',k;if(p.mode=='new'){const dek=rb(32),kid=b64(rb(12));code=newCode();k={kid,dek,key:await impKey(dek),hint:h,pw:await pack(dek,v,'pw:'+kid),nf:await pack(dek,normCode(code),'nf:'+kid)}}else k={...keys,hint:h,pw:await pack(keys.dek,v,'pw:'+keys.kid)};
    if(pn!=p)return;keys=k;pn=null;$('dpw').close();store();ui();if(code)await showCode(code);else toast('Neues Passwort gesetzt.');p.res(true)}catch(x){if(pn==p)err(x.message);else throw x}};
/* true, wenn (jetzt) geschützt */
const ensure=async names=>keys?true:askPw('new',names);

/* Notfallblatt: der Schlüssel erscheint nur einmal */
let nc=null;
function showCode(code){return new Promise(res=>{nc={code,res};$('ncode').textContent=code;$('nok').checked=false;$('nerr').hidden=true;$('dnf').showModal()})}
$('dnf').addEventListener('cancel',e=>e.preventDefault());
$('npdf').onclick=async()=>{const W0=2100,m=190,c=nc.code,p=(y,t,s=46)=>wrap(t,s,W0-2*m).map((l,i)=>T(m,y+i*s*1.45,s,l)).join('');
  const g=T(m,300,110,'Notfallschlüssel','font-weight="700"')+T(m,385,46,'Sitzplan-Generator, '+today())+`<rect x="${m}" y="480" width="${W0-2*m}" height="330" rx="24" fill="#e8ecfa"/>`+T(W0/2,680,92,c,'text-anchor="middle" font-weight="700"')+p(940,'Mit diesem Schlüssel öffnen Sie Ihre Sitzpläne, wenn Sie das Passwort vergessen haben. Er gilt für alle Klassen in diesem Browser und für die Dateien, die Sie damit speichern.')
    +T(m,1290,58,'So geht es','font-weight="700"')+p(1380,'1. Den Sitzplan-Generator öffnen, am gleichen Gerät oder mit der gespeicherten Datei.')+p(1530,'2. «Passwort vergessen?» anklicken und den Schlüssel eingeben. Gross- und Kleinschreibung und die Striche sind egal.')+p(1680,'3. Ein neues Passwort setzen.')
    +T(m,1880,58,'Aufbewahren','font-weight="700"')+p(1970,'Bewahren Sie dieses Blatt getrennt vom Computer auf, zum Beispiel in einem abgeschlossenen Schrank. Wer das Blatt und Ihr Gerät oder Ihre Datei hat, kann die Namen lesen. Erstellen Sie in der App einen neuen Notfallschlüssel, gilt dieser für neu gespeicherte Daten nicht mehr.');
  $('npdf').disabled=true;try{await document.fonts.ready;await save('Notfallschlüssel Sitzplan-Generator.pdf',await pdf([await raster(g,W0,2970,'image/jpeg')]))}catch(e){console.error(e);$('nerr').textContent='Das Blatt konnte nicht erstellt werden. Bitte den Schlüssel von Hand abschreiben.';$('nerr').hidden=false}$('npdf').disabled=false};
$('ndone').onclick=()=>{if(!$('nok').checked){$('nerr').textContent='Bitte zuerst das Notfallblatt speichern oder den Schlüssel aufschreiben und das Häkchen setzen.';$('nerr').hidden=false;return}const n=nc;nc=null;$('ncode').textContent='';$('dnf').close();n.res()};

/* Sperren */
async function lockNow(auto){if(!keys||!S||frozen)return;store();await saving;if(!saveOk)return toast('Sperren ist nicht möglich, weil der Browser nicht speichern kann.');
  let env=null;try{env=JSON.parse(localStorage.getItem(KEY))}catch{}if(!isEnv(env))return toast('Sperren ist nicht möglich, weil der Browser nicht speichern kann.');
  if(showing)show.end();closeAll();closeMenu();setHelp(false);fly=null;run++;S=null;keys=null;W={v:2,cur:{},classes:[],rooms:[],at:{}};undo=[];redo=[];last='';clip=null;props3=[];pool=[];inW=null;inK=null;sel.clear();pick=null;hint('');rows=[];$('toast').hidden=true;$('toast').textContent='';
  svg.innerHTML='';for(const i of['kids','rules','ra','rb','chips','plans','fair','jobs','props','props3','mc','mr','selc','selr','kbody','prev','warn','fmsg','hcards','mbar','epre','tpls','jgrid'])$(i).innerHTML='';picC.clear();endJobs();if(ti>=0)tour(-1);mixes=[];mi=-1;found=null;$('findt').textContent='';$('tourask').hidden=true;multi=null;wk=null;if(home)setHome(false);$('rem').hidden=true;setSaved('');for(const i of['itext','etitle','enote','pname','newkid','find'])$(i).value='';$('kname').textContent='';
  await resume(env,auto?`Nach ${view.lock} Minuten ohne Eingabe automatisch gesperrt.`:'')}
async function resume(env,msg){const r=await unlockUI(env,true,msg);if(!r)return;keys=r.keys;begin(r.w);if(r.viaNf)askPw('reset')}
$('lockb').onclick=$('mlock').onclick=()=>lockNow();
let lastAct=Date.now();for(const n of['pointerdown','keydown','wheel','touchstart'])addEventListener(n,()=>lastAct=Date.now(),{capture:true,passive:true});
const autoLock=()=>{if(!keys||!S||showing||jobsOn||$('dnf').open||Date.now()-lastAct<view.lock*6e4)return;lastAct=Date.now();lockNow(true)};
setInterval(autoLock,15000);document.addEventListener('visibilitychange',()=>document.hidden||autoLock());
$('vlock').onchange=e=>{view.lock=+e.target.value;saveView()};
$('mpw').onclick=()=>keys?askPw('change'):ensure();$('protb').onclick=()=>ensure();
$('mnf').onclick=async()=>{const c=newCode(),b=$('mnf');b.disabled=true;try{const nf=await pack(keys.dek,normCode(c),'nf:'+keys.kid);keys={...keys,nf};store();await showCode(c)}finally{b.disabled=false}};
function uiLock(){$('lockb').hidden=!keys;$('prot').hidden=!!keys||!real(W);$('mpw').textContent=keys?'Passwort ändern':'Passwort setzen';for(const i of['mnf','mlock','vlockl'])$(i).hidden=!keys;$('mst').textContent=keys?'Mit Passwort geschützt, in diesem Browser und in gespeicherten Dateien.':'Noch ohne Passwort.'}

/* ---------- Start ---------- */
const ro=new ResizeObserver(()=>{closeMenu();S&&fit()});
function begin(w){W=w;openW(W.cur.c,W.cur.r);thumbs();if(W.classes.length>1)setHome(true);remind();ro.observe(svg);document.fonts.ready.then(render)}
function start(d){let x=null,first=false,raw=[];if(['kl','zi','pl','am'].includes(d?.tab))tab=d.tab;applyView();setSide(view.side!==false);setPh(view.ph??.48);
  try{raw=[KEY,'sitzplan-v1'].map(k=>localStorage.getItem(k))}catch{}
  raw=raw.map(t=>{try{return JSON.parse(t)}catch{return null}});if(isEnv(raw[0])){resume(raw[0]);return}
  for(const g of[d?.W,...raw]){try{x=validW(g)}catch{}if(x)break}
  if(!x){first=true;sample();const c=newClass('Beispielklasse',{sample:true,kids:S.kids,rules:S.rules}),r={id:uid(),name:'Klassenzimmer',room:S.room,items:[]};for(const f of CF)S[f]??=c[f];S.jobs=c.jobs;W={v:2,cur:{c:c.id,r:r.id},classes:[c],rooms:[r],at:{}};dealJobs();fold();x=W}
  /* Daten aus der Version ohne Schutz: weiter speichern und um ein Passwort bitten */
  plainOk=real(x);begin(x);if(first&&!d?.W){firstRun=true;wiz(0)}else if(plainOk)ensure()}
const hot=window.claude?.hot;hot?.snapshot?.(()=>{if(!S||keys)return{tab};fold();return{W,tab}});hot?.ready?hot.ready(start):start(hot?.data??{});
