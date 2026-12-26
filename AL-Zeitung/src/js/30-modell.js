/* Datenmodell, Speichern, Rückgängig.
   Z = Zeitung: {id,serie,titel,motto,ausgabe,datum,schluss,preis,schule,stil,format,akz,schrift:{kopf,titel,text},textGr,rubriken,gruppe,namen,
                 beitraege:[…],seiten:[{id,rubrik,bloecke:[{id,k,a,x,y,w,h,…}]}],komm:[…],jahr:[…],logo,upd}
   Bilder liegen getrennt in BILDER {id:{src,w,h}}, damit Rückgängig klein bleibt. */
let Z=null,BILDER={},ansicht={schritt:'planen',seite:0,beitrag:null,block:null,zoom:1,reiterS:'beispiel',reiterP:'kontrolle'};
const FORMATE={
 falt:{n:'A3-Bogen zum Falten',t:'Je zwei A4-Seiten auf einem Bogen, gefaltet wie eine richtige Zeitung',w:794,h:1123,cols:12,rows:36,viel:4,seiten:[4,8,12,16],base:13.4,wort:640},
 a3:{n:'Grosse A3-Seiten',t:'Jede Zeitungsseite ist ein ganzes A3-Blatt im Hochformat',w:1123,h:1587,cols:12,rows:40,viel:1,seiten:[1,2,3,4,6,8],base:14.6,wort:1300},
 wand:{n:'A3-Wandzeitung',t:'Eine einzige Seite im Querformat zum Aufhängen',w:1587,h:1123,cols:16,rows:28,viel:1,seiten:[1],base:14.6,wort:1200}};
const STILE={
 klassisch:{n:'Klassisch',t:'Wie eine alte Tageszeitung',kopf:'UnifrakturMaguntia',titel:'Playfair Display',text:'PT Serif',akz:'#1d1a24'},
 boulevard:{n:'Boulevard',t:'Laut, rot und mit dicken Titeln',kopf:'Anton',titel:'Oswald',text:'Libre Franklin',akz:'#c8201f'},
 modern:{n:'Modern',t:'Ruhig, klar, viel Weiss',kopf:'Libre Franklin',titel:'Source Serif 4',text:'Source Serif 4',akz:'#1f4fa6'},
 nostalgie:{n:'Anno dazumal',t:'Als Zeitungen noch von Hand gesetzt wurden',kopf:'Old Standard TT',titel:'Old Standard TT',text:'Old Standard TT',akz:'#5b3a1c'},
 magazin:{n:'Magazin',t:'Farbig und rund, auch für Jüngere',kopf:'Fredoka',titel:'Fredoka',text:'Libre Franklin',akz:'#7c4ddb'}};
const SCHRIFTEN={kopf:['UnifrakturMaguntia','Playfair Display','Anton','Abril Fatface','Libre Franklin','Old Standard TT','Special Elite','Oswald','Fredoka'],titel:['Playfair Display','Source Serif 4','Oswald','Anton','Abril Fatface','Old Standard TT','Libre Franklin','Special Elite','Fredoka'],text:['PT Serif','Source Serif 4','Old Standard TT','Libre Franklin','Special Elite']};
const FETT={'UnifrakturMaguntia':400,'Playfair Display':800,'Anton':400,'Abril Fatface':400,'Libre Franklin':900,'Old Standard TT':700,'Special Elite':400,'Oswald':700,'Fredoka':600,'Source Serif 4':800,'PT Serif':700};
const AKZENTE=['#1d1a24','#1f4fa6','#c8201f','#16795a','#7c4ddb','#b8620a','#0f7f94','#a8326f'];

function neueSeite(o={}){return{id:uid(),rubrik:null,bloecke:[],wer:'',...o};}
function neuerBeitrag(typ,o={}){const t=TYP[typ];const a={id:uid(),typ,titel:'',lead:'',teile:{},wer:'',rubrik:null,status:'idee',seite:null,laenge:t.raetsel||t.bildGross||typ==='witze'||typ==='kurz'?'kurz':'mittel',notiz:'',bis:'',bild:null,zitat:'',haupt:false,upd:Date.now(),...o};
 if(t.daten==='umfrage'&&!a.umfrage)a.umfrage={frage:'',antworten:[{t:'',n:0},{t:'',n:0},{t:'',n:0}]};
 if(t.daten==='tipp'&&!a.tipp)a.tipp={was:'',von:'',info:'',alter:'',sterne:4};
 if(t.raetsel&&!a.raetsel)a.raetsel=raetselNeu(typ);if(RZ[typ]&&!t.raetsel)for(const[k,v]of Object.entries(RZ[typ].neu()))if(a[k]==null)a[k]=v;return a;}
function neueZeitung(o={}){const f=FORMATE[o.format||'falt'],z={id:uid(),serie:uid(),v:1,titel:'',motto:'',ausgabe:1,datum:'',schluss:'',preis:'',schule:'',stil:'klassisch',format:'falt',akz:null,schrift:{},textGr:1,trennen:true,
  rubriken:['Schule','Sport','Meinung','Rätsel und Spass'].map((n,i)=>({id:uid(),n,c:RUBRIK_FARBEN[i]})),gruppe:false,code:'',gast:null,namen:[],rollen:{},lpCode:'',beitraege:[],seiten:[],komm:[],jahr:MONATE.map(m=>({m,an:false,thema:''})),logo:null,erstellt:Date.now(),upd:Date.now(),...o};
 while(z.seiten.length<f.seiten[0])z.seiten.push(neueSeite());return z;}
/* Eingelesene Daten (Datei oder andere Geräte) prüfen: nur bekannte Felder, richtige Typen, sichere Kennungen */
const istId=s=>typeof s==='string'&&/^[a-z0-9]{4,24}$/i.test(s);
const txt=(s,n=20000)=>typeof s==='string'?s.slice(0,n):'';
const zahl=(v,a,b,d)=>{v=+v;return isFinite(v)?clamp(v,a,b):d;};
const farbe=s=>/^#[0-9a-f]{6}$/i.test(s||'')?s:null;
function sauberBeitrag(a){if(!a||!istId(a.id)||!TYP[a.typ])return null;const t=TYP[a.typ],r=neuerBeitrag(a.typ,{raetsel:null});r.id=a.id;
 for(const k of['titel','lead','wer','notiz','zitat'])r[k]=txt(a[k],k==='lead'||k==='notiz'?2000:300);r.bis=/^\d{4}-\d\d-\d\d$/.test(a.bis)?a.bis:'';
 for(const p of t.teile)r.teile[p.id]=txt(a.teile&&a.teile[p.id]);if(typeof a.frei==='string')r.frei=txt(a.frei,40000);
 r.rubrik=istId(a.rubrik)?a.rubrik:null;r.seite=istId(a.seite)?a.seite:null;r.status=STATUS[a.status]?a.status:'idee';r.laenge=LAENGEN[a.laenge]?a.laenge:'mittel';r.haupt=!!a.haupt;r.bildUpd=zahl(a.bildUpd,0,Date.now()+6e5,0);r.upd=zahl(a.upd,0,Date.now()+6e5,0);
 if(a.bild&&istId(a.bild.id))r.bild={id:a.bild.id,zoom:zahl(a.bild.zoom,.2,8,1),cx:zahl(a.bild.cx,0,1,.5),cy:zahl(a.bild.cy,0,1,.5),filter:['bw','sepia','raster'].includes(a.bild.filter)?a.bild.filter:'',legende:txt(a.bild.legende,400),foto:txt(a.bild.foto,80)};
 if(t.daten==='umfrage'){const u=a.umfrage||{};r.umfrage={frage:txt(u.frage,300),antworten:(Array.isArray(u.antworten)?u.antworten:[]).slice(0,12).map(x=>({t:txt(x&&x.t,80),n:zahl(x&&x.n,0,99999,0)}))};}
 if(t.daten==='tipp'){const u=a.tipp||{};r.tipp={was:txt(u.was,120),von:txt(u.von,120),info:txt(u.info,160),alter:txt(u.alter,60),sterne:Math.round(zahl(u.sterne,1,5,4))};}
 if(t.raetsel)r.raetsel=raetselSauber(a.typ,a.raetsel);if(t.felder)r.zeilen=(Array.isArray(a.zeilen)?a.zeilen:[]).slice(0,t.max).map(z=>t.felder.map((f,i)=>f.art==='wetter'?(WETTERB[z&&z[i]]?z[i]:'sonne'):txt(z&&z[i],160)));if(a.typ==='qr')r.qr=txt(a.qr,600);return r;}
const BLOCK_ARTEN=['kopf','beitrag','text','zitat','bild','inhalt','impressum','loesung'];
function sauberSeite(s){if(!s||!istId(s.id))return null;return{id:s.id,rubrik:istId(s.rubrik)?s.rubrik:null,wer:txt(s.wer,200),bloecke:(Array.isArray(s.bloecke)?s.bloecke:[]).slice(0,40).map(b=>{if(!b||!istId(b.id)||!BLOCK_ARTEN.includes(b.k))return null;
  const r={id:b.id,k:b.k,a:istId(b.a)?b.a:null,x:Math.round(zahl(b.x,0,15,0)),y:Math.round(zahl(b.y,0,39,0)),w:Math.round(zahl(b.w,1,16,4)),h:Math.round(zahl(b.h,1,40,8))};
  if(b.sp)r.sp=Math.round(zahl(b.sp,1,8,1));if(['oben','links','rechts','spalte','ohne'].includes(b.bp))r.bp=b.bp;if(b.ts)r.ts=zahl(b.ts,.5,2,1);if(b.fs)r.fs=zahl(b.fs,.7,1.4,1);if(['kasten','farbe','dunkel','doppel','ohne'].includes(b.ra))r.ra=b.ra;if(b.text)r.text=txt(b.text,6000);if(b.titel)r.titel=txt(b.titel,200);if(b.von)r.von=txt(b.von,120);if(b.mitte)r.mitte=true;
  if(b.bild&&istId(b.bild.id))r.bild={id:b.bild.id,zoom:zahl(b.bild.zoom,.2,8,1),cx:zahl(b.bild.cx,0,1,.5),cy:zahl(b.bild.cy,0,1,.5),filter:['bw','sepia','raster'].includes(b.bild.filter)?b.bild.filter:'',legende:txt(b.bild.legende,300)};return r;}).filter(Boolean)};}
function sauberKomm(k){return k&&istId(k.id)&&istId(k.a)?{id:k.id,a:k.a,von:txt(k.von,60),art:['lob','tipp','korrektur','ok'].includes(k.art)?k.art:'tipp',text:txt(k.text,1500),aus:txt(k.aus,2000),neu:txt(k.neu,2000),erl:!!k.erl,upd:zahl(k.upd,0,Date.now()+6e5,0)}:null;}
function sauberMeta(m){const r={};for(const[k,n]of[['titel',80],['motto',140],['preis',30],['schule',100]])r[k]=txt(m[k],n);r.ausgabe=Math.round(zahl(m.ausgabe,1,999,1));for(const k of['datum','schluss'])r[k]=/^\d{4}-\d\d-\d\d$/.test(m[k])?m[k]:'';
 r.stil=STILE[m.stil]?m.stil:'klassisch';r.format=FORMATE[m.format]?m.format:'falt';r.akz=farbe(m.akz);r.textGr=zahl(m.textGr,.8,1.3,1);r.trennen=m.trennen!==false;r.schrift={};for(const k of['kopf','titel','text'])if(m.schrift&&SCHRIFTEN[k].includes(m.schrift[k]))r.schrift[k]=m.schrift[k];
 r.rubriken=(Array.isArray(m.rubriken)?m.rubriken:[]).filter(x=>x&&istId(x.id)).slice(0,20).map(x=>({id:x.id,n:txt(x.n,40),c:farbe(x.c)||'#1f4fa6'}));r.namen=(Array.isArray(m.namen)?m.namen:[]).map(n=>txt(n,40)).filter(Boolean).slice(0,60);r.logo=istId(m.logo)?m.logo:null;r.gruppe=!!m.gruppe;r.rollen={};if(m.rollen&&typeof m.rollen==='object')for(const k of Object.keys(m.rollen).slice(0,60))if(ROLLEN[m.rollen[k]])r.rollen[txt(k,40)]=m.rollen[k];return r;}
function sauberBild(b){return b&&typeof b.src==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.src)&&b.src.length<9e6?{src:b.src,w:zahl(b.w,1,9000,100),h:zahl(b.h,1,9000,100)}:null;}
function sauberZeitung(d){if(!d||!istId(d.id)||!Array.isArray(d.beitraege))throw new Error('Das ist keine Zeitungs-Datei.');const z=neueZeitung();Object.assign(z,sauberMeta(d));z.id=d.id;z.serie=istId(d.serie)?d.serie:uid();z.code=/^[A-Z0-9]{5}$/.test(d.code)?d.code:'';z.lpCode=/^[A-Z0-9]{5}$/.test(d.lpCode)?d.lpCode:'';
 z.gast=d.gast&&/^[A-Z0-9]{5}$/.test(d.gast.code)?{code:d.gast.code,name:txt(d.gast.name,40)}:null;
 z.beitraege=d.beitraege.map(sauberBeitrag).filter(Boolean);z.seiten=(d.seiten||[]).map(sauberSeite).filter(Boolean);if(!z.seiten.length)z.seiten=neueZeitung({format:z.format}).seiten;z.komm=(d.komm||[]).map(sauberKomm).filter(Boolean);
 z.jahr=MONATE.map((m,i)=>{const j=d.jahr&&d.jahr[i]||{};return{m,an:!!j.an,thema:txt(j.thema,120)};});z.upd=zahl(d.upd,0,Date.now()+6e5,Date.now());z.erstellt=zahl(d.erstellt,0,Date.now(),Date.now());return z;}

/* ---------- Abfragen ---------- */
const F=()=>FORMATE[Z.format];
const beitrag=id=>Z.beitraege.find(a=>a.id===id);
const rubrik=id=>Z.rubriken.find(r=>r.id===id);
const seite=()=>Z.seiten[ansicht.seite]||Z.seiten[0];
const seiteNr=id=>Z.seiten.findIndex(s=>s.id===id)+1;
const blockVon=id=>{for(const s of Z.seiten){const b=s.bloecke.find(b=>b.id===id);if(b)return{s,b};}return null;};
const schriftVon=k=>Z.schrift[k]||STILE[Z.stil][k];
const akzent=()=>Z.akz||STILE[Z.stil].akz;
const namenListe=s=>String(s||'').split(/\s*(?:,|;|\/|&|\bund\b)\s*/i).map(x=>x.trim()).filter(x=>x&&!/^\d+\.?\s?[a-z]?$/i.test(x));
const gleichName=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();
const hatText=a=>!!(a.frei?.trim()||Object.values(a.teile).some(t=>t&&t.trim()));
function fertigGenug(a){const t=TYP[a.typ];if(RZ[a.typ]&&RZ[a.typ].voll)return RZ[a.typ].voll(a);if(t.raetsel)return !!(a.raetsel&&a.raetsel.fertig);if(a.typ==='comic')return !!a.bild;if(a.typ==='foto')return !!a.bild||hatText(a);return hatText(a);}
function textWoerter(a){return a.frei!=null?woerter(a.frei):woerter(a.lead)+Object.values(a.teile).reduce((s,t)=>s+woerter(t),0);}
const anzeigeTitel=a=>a.titel||TYP[a.typ].n;

/* ---------- Speicher ---------- */
let dbP=null;
function db(){return dbP||(dbP=new Promise((ok,nein)=>{const r=indexedDB.open('al-zeitung',3);r.onupgradeneeded=()=>{const d=r.result,da=n=>d.objectStoreNames.contains(n);if(!da('z'))d.createObjectStore('z',{keyPath:'id'});if(!da('v'))d.createObjectStore('v',{keyPath:'id'}).createIndex('zid','zid');if(!da('lp'))d.createObjectStore('lp',{keyPath:'id'});if(!da('h'))d.createObjectStore('h',{keyPath:'id'});};r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result);};r.onerror=()=>{dbP=null;nein(r.error);};}));}
async function dbS(st,art,f){const d=await db();return new Promise((ok,nein)=>{const t=d.transaction(st,art),q=f(t.objectStore(st));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>nein(t.error);t.onabort=()=>nein(t.error);});}
const dbTu=(art,f)=>dbS('z',art,f);
const dbAlle=()=>dbTu('readonly',s=>s.getAll()),dbLies=id=>dbTu('readonly',s=>s.get(id)),dbWeg=id=>dbTu('readwrite',s=>s.delete(id));
let sT=null;
function stand(t){const e=$('#stand');if(e)e.textContent=t;}
function geaendert(){if(!Z||Z.lp)return;schritteBald();lpMelden();Z.upd=Date.now();stand('Änderungen …');clearTimeout(sT);sT=setTimeout(sichern,900);}
function bilderBenutzt(){const s=new Set();if(Z.logo)s.add(Z.logo);for(const a of Z.beitraege){if(a.bild)s.add(a.bild.id);if(a.typ==='fehlerbild'&&a.raetsel.b1){s.add(a.raetsel.b1);s.add(a.raetsel.b2);}}for(const p of Z.seiten)for(const b of p.bloecke)if(b.bild)s.add(b.bild.id);return s;}
async function sichern(){if(!Z)return;if(Z.lp)return true;clearTimeout(sT);const z=Z;try{await dbTu('readwrite',s=>s.put({id:z.id,z:klon(z),bilder:{...BILDER},upd:z.upd}));if(z===Z){stand((DATEI.zeit>=z.upd?'In Datei gespeichert ':'Im Browser gesichert ')+uhr(Date.now()));festhalten('automatisch');}return true;}catch(e){stand('Nicht gesichert');toast('Der Browser konnte nicht sichern. Bitte speichert die Zeitung als Datei.');return false;}}
async function ausDatei(file){const d=JSON.parse(await file.text());if(d.app!=='al-zeitung')throw new Error('Das ist keine Zeitungs-Datei.');const b={};for(const k in d.bilder||{})if(istId(k)){const x=sauberBild(d.bilder[k]);if(x)b[k]=x;}return{z:sauberZeitung(d.z),bilder:b};}

/* ---------- Bilder ---------- */
const bildURLs={};
function bildURL(id,filter=''){const b=BILDER[id];if(!b)return '';const k=id+filter;if(bildURLs[k])return bildURLs[k];if(!filter||filter==='bw'||filter==='sepia'){const[m,d]=b.src.split(','),bin=atob(d),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  const url=URL.createObjectURL(new Blob([u],{type:m.slice(5,m.indexOf(';'))}));bildURLs[id]=bildURLs[id+'bw']=bildURLs[id+'sepia']=url;return url;}
 rasterBild(id).then(u=>{bildURLs[k]=u;satzLeeren();neuZeichnen();});return bildURL(id);}
/* Zeitungsraster: Bild in schwarze Punkte verwandeln */
async function rasterBild(id){const im=await ladeBild(BILDER[id].src),W=Math.min(1600,Math.max(900,im.width)),H=Math.round(W*im.height/im.width),n=Math.round(W/170),k=document.createElement('canvas');k.width=Math.ceil(W/n)+2;k.height=Math.ceil(H/n)+2;const kx=k.getContext('2d');kx.fillStyle='#fff';kx.fillRect(0,0,k.width,k.height);kx.drawImage(im,0,0,W/n,H/n);const p=kx.getImageData(0,0,k.width,k.height).data;
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#17151d';for(let j=0;j<k.height;j++)for(let i=0;i<k.width;i++){const q=(j*k.width+i)*4,l=(p[q]*.3+p[q+1]*.59+p[q+2]*.11)/255,r=Math.sqrt(1-clamp(l*1.08-.04,0,1))*n*.74;if(r>.4){x.beginPath();x.arc((i+(j%2?.5:0))*n+n/2,j*n+n/2,r,0,7);x.fill();}}
 return new Promise(ok=>c.toBlob(b=>ok(URL.createObjectURL(b)),'image/png'));}
async function bildEinlesen(file){if(!/^image\/(png|jpe?g|webp|gif|bmp)/.test(file.type))throw new Error('Bitte ein Bild wählen (JPG oder PNG).');const u=URL.createObjectURL(file);try{const im=await ladeBild(u);return bildAufnehmen(im,file.type==='image/png');}finally{URL.revokeObjectURL(u);}}
function bildAufnehmen(im,png,max=1800){const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,s=Math.min(1,max/Math.max(iw,ih)),c=document.createElement('canvas');c.width=Math.round(iw*s);c.height=Math.round(ih*s);const x=c.getContext('2d');if(!png){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);}x.drawImage(im,0,0,c.width,c.height);
 let src=c.toDataURL(png?'image/png':'image/jpeg',.86);if(png&&src.length>2.5e6){const d=document.createElement('canvas');d.width=c.width;d.height=c.height;const y=d.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,d.width,d.height);y.drawImage(c,0,0);src=d.toDataURL('image/jpeg',.88);}
 const id=uid();BILDER[id]={src,w:c.width,h:c.height};return id;}

/* ---------- Rückgängig ---------- */
const fremd=new Set(),hist={undo:[],redo:[],letzte:0,feld:''};
/* merke() vor einer Änderung aufrufen; feld fasst Tippen im gleichen Feld zusammen */
function merke(feld=''){if(!Z)return;const t=Date.now();if(feld&&hist.feld===feld&&t-hist.letzte<4000){hist.letzte=t;return;}hist.feld=feld;hist.letzte=t;hist.undo.push(JSON.stringify(Z));if(hist.undo.length>60)hist.undo.shift();hist.redo=[];histKnoepfe();}
function histKnoepfe(){const u=$('#bUndo'),r=$('#bRedo');if(u){u.disabled=!hist.undo.length;r.disabled=!hist.redo.length;}}
function histGeh(von,nach){if(!von.length)return;nach.push(JSON.stringify(Z));const alt=Z,neu=JSON.parse(von.pop()),j=Date.now();
 for(const a of neu.beitraege){const x=alt.beitraege.find(b=>b.id===a.id);if(!x||JSON.stringify({...x,upd:0})!==JSON.stringify({...a,upd:0}))a.upd=j;}
 /* Was von anderen Geräten kam, nie zurückdrehen */
 for(const x of alt.beitraege)if(fremd.has(x.id)){const i=neu.beitraege.findIndex(b=>b.id===x.id);if(i<0)neu.beitraege.push(x);else neu.beitraege[i]={...x,seite:neu.beitraege[i].seite,haupt:neu.beitraege[i].haupt};}neu.seiten=neu.seiten.map(s=>fremd.has(s.id)&&alt.seiten.find(q=>q.id===s.id)||s);
 neu.komm=alt.komm;neu.code=alt.code;neu.namen=alt.namen;Z=neu;hist.feld='';histKnoepfe();if(!beitrag(ansicht.beitrag))ansicht.beitrag=null;ansicht.seite=clamp(ansicht.seite,0,Z.seiten.length-1);geaendert();netzMelden();allesNeu();}
const undo=()=>histGeh(hist.undo,hist.redo),redo=()=>histGeh(hist.redo,hist.undo);
/* Nach jeder Änderung: a = geänderter Beitrag */
function getan(a){if(a)a.upd=Math.max(Date.now(),(a.upd||0)+1);geaendert();if(a&&Z.gast&&!Z.lp&&!meins(a)&&darfBild(a))NETZ.conns[0]?.sende?.({t:'bildfuer',a:a.id,bild:a.bild,bu:a.bildUpd||0});netzMelden();}
