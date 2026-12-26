/* ---------- PDF-Ablage im Browser (IndexedDB) ---------- */
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('alraster',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdf');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function idb(art,fn){const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction('pdf',art),q=fn(t.objectStore('pdf'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}}
const pdfHolen=id=>idb('readonly',s=>s.get(id)),pdfLegen=(id,b)=>idb('readwrite',s=>s.put(b,id)),pdfWeg=id=>idb('readwrite',s=>s.delete(id)),pdfIds=()=>idb('readonly',s=>s.getAllKeys());
const b64=async b=>{const u=new Uint8Array(await new Blob([b]).arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const vonB64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const istPdf=u=>String.fromCharCode(...u.subarray(0,1024)).includes('%PDF-');
function laden(blob,n){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),8000)}
const dname=d=>[ART[d.art],d.titel||'Ohne Titel',d.stufe].filter(Boolean).join(' ').replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim().slice(0,120);

/* ---------- ZIP ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[i]=c>>>0}return u=>{let c=~0;for(const b of u)c=t[(c^b)&255]^(c>>>8);return ~c>>>0}})();
function zip(fs){const E=new TextEncoder(),out=[],cd=[];let off=0;
  for(const [n,s] of fs){const nm=E.encode(n),d=E.encode(s),h=new DataView(new ArrayBuffer(30)),c=new DataView(new ArrayBuffer(46)),crc=CRC(d);
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    out.push(h.buffer,nm,d);cd.push(c.buffer,nm);off+=30+nm.length+d.length}
  const cl=cd.reduce((a,b)=>a+b.byteLength,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,fs.length,true);e.setUint16(10,fs.length,true);e.setUint32(12,cl,true);e.setUint32(16,off,true);
  return new Blob([...out,...cd,e.buffer],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
async function unzip(buf,name){const v=new DataView(buf),u=new Uint8Array(buf);let e=buf.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zip');
  let p=v.getUint32(e+16,true);for(let i=v.getUint16(e+10,true);i>0;i--){if(v.getUint32(p,true)!==0x02014b50)throw Error('zip');
    const m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),lo=v.getUint32(p+42,true);
    if(new TextDecoder().decode(u.subarray(p+46,p+46+nl))===name){const st=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true),d=u.subarray(st,st+cs);
      if(!m)return new TextDecoder().decode(d);
      const rd=new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),teile=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;n+=value.length;if(n>4e7)throw Error('zu gross');teile.push(value)}return new Blob(teile).text()}
    p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true)}
  throw Error('kein Word')}

/* ---------- Word schreiben ---------- */
function word(d){
  const x=s=>esc(String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')),run=(t,o={})=>`<w:r><w:rPr><w:rFonts w:ascii="${o.f||'Calibri'}" w:hAnsi="${o.f||'Calibri'}" w:cs="${o.f||'Calibri'}" w:eastAsia="${o.f||'Calibri'}"/>${o.b?'<w:b/>':''}<w:color w:val="${o.c||'1A1F36'}"/><w:sz w:val="${o.s||21}"/></w:rPr>${x(t).split('\n').map((l,i)=>(i?'<w:br/>':'')+`<w:t xml:space="preserve">${l}</w:t>`).join('')}</w:r>`;
  const par=(r,o='')=>`<w:p><w:pPr>${o}</w:pPr>${r}</w:p>`,S='Segoe UI Symbol',Z={rot:['✗','B93A33'],gelb:['~','9A7400'],gruen:['✓','2E7D50']},tri=FARBE.map(([f])=>run(Z[f][0]+(f==='gruen'?'':'   '),{f:S,c:Z[f][1],s:24})).join('');
  const r=d.art==='raster',o=d.opt,sp=[['k',r?26:60]];if(o.aufg)sp.push(['a',9]);if(r)FARBE.forEach(f=>sp.push([f[0],18]));if(o.selbst)sp.push(['s',d.quer?12:17]);if(o.lehr)sp.push(['l',d.quer?12:17]);
  const W=d.quer?15360:10430,sum=sp.reduce((a,b)=>a+b[1],0),w=sp.map(s=>Math.round(W*s[1]/sum)),bg={rot:'F8E1DF',gelb:'FFF0BF',gruen:'DDF0E4'};
  const tc=(c,w,o={})=>`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.span?`<w:gridSpan w:val="${o.span}"/>`:''}${o.bg?`<w:shd w:val="clear" w:color="auto" w:fill="${o.bg}"/>`:''}${o.m?'<w:vAlign w:val="center"/>':''}</w:tcPr>${par(c,'<w:spacing w:before="50" w:after="50"/>'+(o.m?'<w:jc w:val="center"/>':''))}</w:tc>`;
  const tr=(c,h)=>`<w:tr><w:trPr><w:cantSplit/>${h?'<w:tblHeader/>':''}</w:trPr>${c}</w:tr>`,H={k:r?'Kompetenz':'Lernziel',a:'Aufgabe',s:'Ich schätze mich ein',l:'Lehrperson'};
  const tab=Object.keys(TYP).map(t=>{const z=d.zeilen.filter(q=>q.typ===t&&!leer(q));if(!z.length)return'';const bs=t==='basis';
    return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(b=>`<w:${b} w:val="single" w:sz="4" w:space="0" w:color="AEB4C6"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${w.map(q=>`<w:gridCol w:w="${q}"/>`).join('')}</w:tblGrid>`
     +tr(tc(run(TYP[t],{b:1,c:bs?'FFFFFF':'1F3FA8',s:23}),W,{span:sp.length,bg:bs?'1F3FA8':''}),1)
     +tr(sp.map(([k],i)=>FNAME[k]?tc(run(Z[k][0]+' ',{f:S,c:Z[k][1],s:20})+run(FNAME[k],{b:1,s:19}),w[i],{bg:bg[k]}):tc(run(H[k],{b:1,s:19}),w[i],{m:k==='s'||k==='l'})).join(''),1)
     +z.map(q=>tr(sp.map(([k],i)=>k==='k'?tc(run(q.text)+(o.lp&&q.lp?run('\n'+q.lp,{c:'4A5170',s:17}):''),w[i]):k==='a'?tc(run(q.aufg),w[i]):k==='s'||k==='l'?tc(tri,w[i],{m:1}):tc(run(q[k],{s:19}),w[i])).join(''))).join('')+'</w:tbl>'+par('','<w:spacing w:after="120"/>')}).join('');
  const meta=[ART[d.art],d.fach,d.stufe,d.thema,d.autor].filter(Boolean).join(' · ');
  const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${par(run(d.titel||'Ohne Titel',{b:1,s:38}),'<w:spacing w:after="40"/>')}${par(run(meta,{c:'4A5170',s:19}),'<w:spacing w:after="200"/>')}${par(run('Name: ____________________________________      Datum: ________________'),'<w:spacing w:after="200"/>')}${r?'':par(FARBE.map(([f,l])=>run(Z[f][0]+' ',{f:S,c:Z[f][1]})+run(l+'      ',{s:19})).join(''),'<w:spacing w:after="120"/>')}${tab}${o.bem?par(run('Bemerkungen:')):''}<w:sectPr><w:pgSz ${d.quer?'w:w="16838" w:h="11906" w:orient="landscape"':'w:w="11906" w:h="16838"'}/><w:pgMar w:top="737" w:right="737" w:bottom="737" w:left="737" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  return zip([['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],['word/document.xml',doc]]);
}

/* ---------- Word und PDF einlesen: Ergebnis ist immer {titel, zeilen:[{typ,c:[]}], kopf:[]} ---------- */
const saeubern=s=>s.replace(/\u00ad/g,'').replace(/[ \t\u00a0]+/g,' ').replace(/ *\n */g,'\n').trim(), ohnePunkt=s=>s.replace(/^\s*(?:[-–—•*▪◦·●○□☐]|\d{1,2}[.)])\s+/,'').trim();
const istTyp=s=>s.length>60?'':/erweiter|zusatz|weiterführend/i.test(s)?'erweitert':/basis|grund(?:kompetenz|anspr|anforder|lage)|mindest/i.test(s)?'basis':'';
const rolle=s=>{s=s.toLowerCase();return s.length>70?'':/nicht erreicht|noch nicht|(^|\W)rot(\W|$)/.test(s)?'rot':/teilweise|(^|\W)gelb(\W|$)/.test(s)?'gelb':/erreicht|(^|\W)grün(\W|$)/.test(s)?'gruen':/kompetenz|lernziel|kriteri|^ziele?$/.test(s)?'text':/^aufgaben?$|^nr\.?$/.test(s)?'aufg':/lehrplan|^code$/.test(s)?'lp':/schätze|lehrperson|selbst/.test(s)?'-':''};
function ordnen(tabs,titel){
  let typ='basis',kopf=null;const zeilen=[];
  for(const t of tabs){const vt=istTyp(t.vor||'');if(vt)typ=vt;
    for(const c0 of t.rows){const c=c0.map(saeubern),voll=c.filter(Boolean);if(!voll.length)continue;
      if(new Set(voll).size===1&&istTyp(voll[0])){typ=istTyp(voll[0]);continue}
      const ro=c.map(rolle);if(ro.filter(Boolean).length>=2&&!/^ich /i.test(c[0])){if(!kopf){kopf=ro;if(t.pdf)zeilen.length=0}continue}
      zeilen.push({typ,c})}}
  const n=Math.max(1,...zeilen.map(z=>z.c.length));
  if(!kopf){kopf=Array(n).fill('');kopf[0]='text';if(n===4)['rot','gelb','gruen'].forEach((f,i)=>kopf[i+1]=f)}
  while(kopf.length<n)kopf.push('');kopf=kopf.slice(0,n).map(k=>k||'-');if(!kopf.includes('text'))kopf[0]='text';
  kopf=kopf.map((k,i)=>k!=='-'&&kopf.indexOf(k)<i?'-':k);
  zeilen.forEach(z=>{while(z.c.length<n)z.c.push('');z.c=z.c.map((s,i)=>kopf[i]==='text'?ohnePunkt(s):s);z.an=!!z.c[kopf.indexOf('text')]});
  return {titel:saeubern(titel||'').replace(/\n/g,' ').slice(0,200),kopf,zeilen:zeilen.slice(0,300)};
}
async function wordLesen(buf){
  const x=new DOMParser().parseFromString(await unzip(buf,'word/document.xml'),'application/xml'),W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',is=(e,n)=>e.namespaceURI===W&&e.localName===n;
  const kids=(e,n)=>{const o=[];for(const c of e.children){if(n.includes(c.localName)&&c.namespaceURI===W)o.push(c);else if(['sdt','sdtContent','ins','customXml'].includes(c.localName))o.push(...kids(c,n))}return o};
  const pt=p=>{let s='';const w=e=>{for(const c of e.children){if(is(c,'t'))s+=c.textContent;else if(is(c,'tab'))s+=' ';else if(is(c,'br'))s+='\n';else if(!is(c,'del')&&!is(c,'pPr')&&!is(c,'rPr')&&c.localName!=='Fallback')w(c)}};w(p);return s};
  const ct=e=>kids(e,['p','tbl']).map(c=>is(c,'p')?pt(c):kids(c,['tr']).map(r=>kids(r,['tc']).map(ct).join(' ')).join('\n')).filter(s=>s.trim()).join('\n');
  const body=x.getElementsByTagNameNS(W,'body')[0];if(!body)throw Error('kein Word');
  const tabs=[],abs=[];let vor='',titel='';
  for(const e of kids(body,['p','tbl'])){if(is(e,'p')){const s=saeubern(pt(e));if(!s)continue;if(!titel&&s.length<120)titel=s;abs.push({s,l:!!e.getElementsByTagNameNS(W,'numPr').length});vor=s}
    else{const rows=kids(e,['tr']).map(r=>kids(r,['tc']).flatMap(c=>{const g=Number(c.getElementsByTagNameNS(W,'gridSpan')[0]?.getAttributeNS(W,'val'))||1;return[ct(c),...Array(Math.min(20,g)-1).fill('')]}));tabs.push({vor,rows});vor=''}}
  if(tabs.some(t=>t.rows.length>1))return ordnen(tabs,titel);
  return ausListe(abs,titel);
}
function ausListe(abs,titel){const hat=a=>a.l||/^\s*(?:[-–—•*▪◦·●○□☐]|\d{1,2}[.)])\s+/.test(a.s)||/^ich /i.test(a.s),strikt=abs.some(hat);
  return ordnen([{rows:abs.filter(a=>istTyp(a.s)&&!/^ich /i.test(a.s)||(strikt?hat(a):a.s.split(' ').length>3)).map(a=>[a.s])}],titel)}
async function pdfLesen(u8){
  const pdf=await PDFLESEN({data:u8,isEvalSupported:false,disableFontFace:true,useWorkerFetch:false,useSystemFonts:false,verbosity:0}).promise,rows=[];let titel='',gr=0,liste=[],spalten=null;
  for(let n=1;n<=Math.min(pdf.numPages,30);n++){
    const pg=await pdf.getPage(n),it=(await pg.getTextContent()).items.filter(i=>i.str?.trim()).map(i=>{const v=pg.getViewport({scale:1}).convertToViewportPoint(i.transform[4],i.transform[5]);return{x:v[0],y:v[1],w:i.width,h:Math.hypot(i.transform[2],i.transform[3])||10,s:i.str}});
    if(n===1&&it.length){gr=Math.max(...it.map(i=>i.h));titel=it.filter(i=>i.h>gr-.5).map(i=>i.s).join(' ')}
    it.sort((a,b)=>Math.abs(a.y-b.y)>2?a.y-b.y:a.x-b.x);
    const seg=[];for(const i of it){const l=seg.at(-1);if(l&&Math.abs(l.y-i.y)<=2&&i.x-(l.x+l.w)<i.h*.9){l.s+=(i.x-(l.x+l.w)>i.h*.12&&!/\s$/.test(l.s)?' ':'')+i.s;l.w=i.x+i.w-l.x}else seg.push({...i})}
    // Spalten: häufige linke Kanten, auf der ersten Seite mit Kopfzeile bevorzugt aus dieser
    const kz=[];for(const s of seg){const r=rolle(s.s.trim());if(r)kz.push({...s,r})}
    const kopfY=kz.find(a=>new Set(kz.filter(b=>Math.abs(b.y-a.y)<9).map(b=>b.r)).size>=3)?.y;
    if(kopfY!=null)spalten=seg.filter(s=>Math.abs(s.y-kopfY)<9).map(s=>s.x).sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>14);
    if(!spalten){const cl=[];seg.forEach(s=>{const c=cl.find(c=>Math.abs(c.x-s.x)<5);c?c.n++:cl.push({x:s.x,n:1})});const g=cl.filter(c=>c.n>=3).map(c=>c.x).sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>40);if(g.length>=3)spalten=g}
    if(!spalten){let l=null;for(const s of seg){const neu=!l||s.y-l.y>s.h*1.75||/^\s*(?:[-–—•*▪◦·●○□☐]|\d{1,2}[.)])\s+/.test(s.s)||/^ich /i.test(s.s.trim());if(neu)liste.push(l={s:s.s,y:s.y});else{l.s=kleben(l.s,s.s);l.y=s.y}}continue}
    let r=null,y=-99;for(const s of seg){let c=0;spalten.forEach((x,i)=>{if(s.x>=x-22)c=i});
      if(!r||s.y-y>s.h*1.62||(c===0&&s.y-y>4&&/^\s*(ich |\d{1,2}[.)] |[-•–] )/i.test(s.s))){r=Array(spalten.length).fill('');rows.push(r)}
      r[c]=r[c]?kleben(r[c],s.s):s.s.trim();y=Math.max(y,s.y);if(s.y<y-40)y=s.y}
  }
  await pdf.destroy?.();if(!rows.length&&!liste.length)throw Error('scan');
  return rows.length?ordnen([{rows,pdf:1}],titel):ausListe(liste,titel);
}
const kleben=(a,b)=>{b=b.trim();return /\p{Ll}-$/u.test(a)&&/^\p{Ll}/u.test(b)?a.slice(0,-1)+b:a+' '+b};
