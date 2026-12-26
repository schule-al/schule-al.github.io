/* Satz: macht aus Beiträgen und Blöcken fertige Zeitungsseiten und passt Text, Titel und Bilder in ihre Felder ein. */
let trenner=null;const trennCache=new Map();
function trenn(s){if(!Z.trennen||!window.HYPH_DE)return s;if(!trenner)trenner=createHyphenator(HYPH_DE,{hyphenChar:'\u00AD',minWordLength:7});let r=trennCache.get(s);if(r==null){r=trenner(s);if(trennCache.size>3000)trennCache.clear();trennCache.set(s,r);}return r;}
const inl=s=>esc(trenn(s)).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|\s)\*([^*\s][^*]*)\*(?=\W|$)/g,'$1<i>$2</i>');
/* Text als Liste von Absätzen {t:Art,s:Text} */
function absaetze(a){const t=TYP[a.typ],out=[],zeilen=(s,art,typ)=>{let n=0;for(let z of String(s||'').split(/\n+/)){z=z.trim();if(!z)continue;if(/^#+\s*/.test(z)&&z.length<90)out.push({t:'h',s:z.replace(/^#+\s*/,'')});else if(art==='liste')out.push({t:'li',s:z.replace(/^[-•*]\s+/,'')});else if(art==='schritte')out.push({t:'st',n:++n,s:z.replace(/^\d+[.)]\s*/,'')});else if(typ==='interview'&&/\?["»)]?$/.test(z)&&z.length<220)out.push({t:'fr',s:z});else out.push({t:art==='meldung'?'nt':art==='tippk'?'tippk':'p',s:z});}};
 if(a.typ==='kreuzwort'){const f=a.raetsel.fertig;if(f)for(const[d,n]of[[0,'Waagrecht'],[1,'Senkrecht']]){const l=f.w.filter(w=>w.d===d);if(l.length){out.push({t:'h',s:n});l.forEach(w=>out.push({t:'kl',n:w.nr,s:w.f||'…'}));}}return out;}
 if(a.typ==='wortsuche'){const f=a.raetsel.fertig;if(f)out.push({t:'kl',s:f.p.map(p=>p.w).sort().join(' · ')});return out;}
 if(RZ[a.typ]&&RZ[a.typ].abs)return RZ[a.typ].abs(a);
 if(a.frei!=null){zeilen(a.frei,'',a.typ);return out;}
 t.teile.forEach((p,i)=>{const s=a.teile[p.id];if(!s||!s.trim())return;if(t.stern&&out.length)out.push({t:'stern',s:'* * *'});if(p.fmt==='liste'||p.fmt==='schritte')out.push({t:'h',s:p.n});zeilen(p.id==='tipp'&&a.typ==='rezept'?'**Tipp:** '+s.replace(/\n+/g,' '):s,p.id==='tipp'&&a.typ==='rezept'?'tippk':p.fmt,a.typ);});return out;}
function absHTML(l,von=0,bis=1e9,opt={}){let n=0,h='',erst=true;for(const p of l){const w=woerter(p.s),a=n,e=n+w;n=e;if(e<=von||a>=bis)continue;let s=p.s;const teil=a<von;if(a<von||e>bis)s=p.s.split(/\s+/).slice(Math.max(0,von-a),bis-a).join(' ');
  if(p.t==='h')h+=`<h4>${inl(s)}</h4>`;else if(p.t==='stern')h+=`<p class="stern">${esc(s)}</p>`;else if(p.t==='nt'&&!teil){const m=/^\*\*/.test(s)?null:s.match(/^(.{2,60}?[.:!?])\s+([\s\S]*)$/);h+=`<p class="nt">${m?`<b>${inl(m[1])}</b> ${inl(m[2])}`:inl(s)}</p>`;}
  else if(p.t==='st'||p.t==='kl')h+=`<p class="${p.t}">${p.n&&!teil?`<b class="n">${p.n}${p.t==='st'?'.':''}</b> `:''}${inl(s)}</p>`;else h+=`<p class="${p.t==='p'?(erst&&opt.ini&&s.length>120&&/^[A-ZÄÖÜ]/.test(s)?'ini':''):p.t}">${inl(s)}</p>`;erst=false;
  if(opt.zitat&&!opt._z&&n>opt.halb){opt._z=true;h+=`<blockquote class="zit">${esc(opt.zitat)}</blockquote>`;}}return h;}
const wortSumme=l=>l.reduce((s,p)=>s+woerter(p.s),0);

/* ---------- Masse ---------- */
const GUT=16;
function geo(i,f=F()){const M=f.w===794?40:50,T=M+(i>0?26:0)-7,x0=M-GUT/2,cw=(f.w-2*M+GUT)/f.cols,rh=(f.h-T-M+7)/f.rows;return{M,T,x0,cw,rh,W:f.w,H:f.h,cols:f.cols,rows:f.rows};}
const posStyle=(b,g)=>`left:${(g.x0+b.x*g.cw).toFixed(2)}px;top:${(g.T+b.y*g.rh).toFixed(2)}px;width:${(b.w*g.cw).toFixed(2)}px;height:${(b.h*g.rh).toFixed(2)}px`;

/* ---------- HTML der Blöcke ---------- */
function bildHTML(bild,cls='',kontain){const b=BILDER[bild.id];return `<div class="rahm ${bild.filter&&bild.filter!=='raster'?bild.filter:''} ${cls}" data-bild="${esc(bild.id)}" data-pos="${bild.zoom},${bild.cx},${bild.cy},${kontain?1:0}">${b?`<img src="${bildURL(bild.id,bild.filter)}" alt="">`:'<div class="fehlt">Bild wird geladen</div>'}</div>`;}
const legende=b=>{const s=[b.legende?esc(b.legende):'',b.foto?`Bild: ${esc(b.foto)}`:''].filter(Boolean).join(' · ');return s?`<figcaption>${s}</figcaption>`:'';};
const stern=(an)=>`<svg viewBox="0 0 24 24" fill="${an?'currentColor':'none'}" stroke="currentColor" stroke-width="1.6"><path d="M12 2.500l2.900 6.200 6.700.8-5 4.600 1.300 6.700-5.900-3.300-5.900 3.300 1.300-6.700-5-4.600 6.700-.8z"/></svg>`;
function kette(id){const r=[];Z.seiten.forEach((s,i)=>s.bloecke.filter(b=>b.k==='beitrag'&&b.a===id).sort((a,b)=>a.y-b.y||a.x-b.x).forEach(b=>r.push({b,i})));return r;}
function beitragHTML(a,b,i,o={}){const t=TYP[a.typ],ke=kette(a.id),k=Math.max(0,ke.findIndex(x=>x.b.id===b.id)),von=o.von??(k?schnitte(a,ke)[k-1]:0),letzter=k>=ke.length-1,bis=o.bis??(letzter?1e9:schnitte(a,ke)[k]);const ru=rubrik(a.rubrik),g=geo(i);
 if(!fertigGenug(a)&&!a.bild)return{html:`<div class="in"><div class="platz"><span>Hier kommt</span><b>${esc(anzeigeTitel(a))}</b><span>${esc(t.n)}${a.wer?' von '+esc(a.wer):''}</span></div></div>`,leer:true};
 const zusatz={interview:'Interview',reportage:'Reportage',meinung:'Meinung',leserbrief:'Leserbrief',portraet:'Porträt',buchtipp:'Tipp',rezept:'Rezept',umfrage:'Umfrage'}[a.typ],kick=[ru&&ru.id!==Z.seiten[i].rubrik?ru.n:'',zusatz&&(!ru||ru.n!==zusatz)?zusatz:''].filter(Boolean).join(' · ');
 let h='';if(k){h+=`<div class="forts">Fortsetzung von Seite ${ke[k-1].i+1}</div><h2 data-fest="${k}">${esc(anzeigeTitel(a))}</h2>`;}
 else{if(kick)h+=`<div class="kick">${esc(kick)}</div>`;if(a.titel)h+=`<h2>${esc(a.titel)}</h2>`;if(a.lead&&!t.ohneLead&&a.frei==null)h+=`<p class="lead">${inl(a.lead)}</p>`;else if(a.lead&&a.frei!=null)h+=`<p class="lead">${inl(a.lead)}</p>`;
  if(a.wer&&!t.raetsel)h+=`<div class="byl">${a.typ==='foto'||a.typ==='witze'||a.typ==='kurz'||/^(foto|bild|text|redaktion|witz|umfrage|kochgruppe)/i.test(a.wer)?esc(a.wer):'Von '+esc(a.wer)}</div>`;
  if(a.typ==='umfrage'&&a.umfrage.antworten.some(x=>x.n>0)){const m=Math.max(...a.umfrage.antworten.map(x=>x.n)),ge=a.umfrage.antworten.reduce((s,x)=>s+x.n,0);h+=`<div class="umf">${a.umfrage.frage?`<div class="uf">${esc(a.umfrage.frage)}</div>`:''}${a.umfrage.antworten.filter(x=>x.t).map(x=>`<div class="uz"><span>${esc(x.t)}</span><i style="width:${(x.n/m*100).toFixed(1)}%"></i><b>${x.n}</b></div>`).join('')}<div>${ge} Antworten</div></div>`;}
  if(a.typ==='buchtipp'&&a.tipp.was)h+=`<div class="tpb"><b>${esc(a.tipp.was)}</b>${[a.tipp.von,a.tipp.info,a.tipp.alter].filter(Boolean).map(esc).join(' · ')}<div class="sterne">${[1,2,3,4,5].map(n=>stern(n<=a.tipp.sterne)).join('')}</div></div>`;}
 const ab=absaetze(a),sum=wortSumme(ab),wpx=b.w*g.cw,hpx=b.h*g.rh;let bp=b.bp||(wpx/hpx>1.75?'links':'oben'),fig='',svg=k?null:raetselSVG(a);
 if(a.typ==='fehlerbild'&&a.raetsel.b1){const v=BILDER[a.raetsel.b1],q=v?v.w/v.h:1.4;bp='oben';svg=null;fig=paarHTML(a,Math.abs(Math.log(wpx/hpx/(q*2)))<Math.abs(Math.log(wpx/hpx/(q/2))));}
 else if(svg){if(!b.bp&&['sudoku','labyrinth','rechnen','wetter'].includes(a.typ))bp='oben';if(bp==='spalte'||bp==='ohne')bp='oben';fig=`<div class="fig" data-sv="${svg.w/svg.h}"><div class="rahm frei">${svg.svg}</div>${a.typ==='labyrinth'?`<div class="startziel"><span>${a.raetsel.start?esc(a.raetsel.start)+' oben links':''}</span><span>${a.raetsel.ziel?esc(a.raetsel.ziel)+' unten rechts':''}</span></div>`:''}${a.typ==='kreuzwort'&&a.raetsel.fertig.l.length?`<div class="loesw">Lösungswort: ${a.raetsel.fertig.l.map((_,n)=>`<i>${n+1}</i>`).join('')}</div>`:''}</div>`;}
 else if(!k&&a.bild&&bp!=='ohne'){if(a.typ==='comic')bp='oben';fig=`<div class="fig">${bildHTML(a.bild,a.typ==='comic'?'frei':'',a.typ==='comic')}${legende(a.bild)}</div>`;}
 else if(!k&&a.typ==='comic')fig=`<div class="fig"><div class="rahm"><div class="fehlt">Comic-Bild fehlt noch</div></div></div>`;
 if(!k&&t.raetsel){const an={sudoku:`Jede Zeile, jede Spalte und jeder Kasten enthält die Zahlen 1 bis ${a.raetsel.gr} genau einmal.`,wortsuche:`Finde diese ${a.raetsel.fertig&&a.raetsel.fertig.p?a.raetsel.fertig.p.length:''} Wörter${a.raetsel.diag?' (auch schräg':' (waagrecht oder senkrecht'}${a.raetsel.rueck?' und rückwärts)':')'}.`}[a.typ];if(an||RZ[a.typ]?.anl)h+=`<div class="anl">${an||esc(RZ[a.typ].anl(a))}</div>`;}
 const sz=(a.schr||1)*(b.fs||1)*(t.raetsel?.95:1),colw=(FORMATE[Z.format].w===794?178:196)*Z.textGr*sz,inner=wpx-GUT-(b.ra&&b.ra!=='ohne'?24:0),txtw=inner*(fig&&(bp==='links'||bp==='rechts')?.58:1);let sp=b.sp||clamp(Math.floor((txtw+16)/(colw+16)),1,7);if(a.typ==='wortsuche'||a.typ==='qr')sp=1;if(sum<50&&!b.sp)sp=Math.min(sp,2);if(a.typ==='foto')sp=1;
 const opt={ini:!k&&!o.bis&&Z.stil!=='modern'&&Z.stil!=='magazin'&&!['interview','rezept','kurz','witze','leserbrief','foto','frei'].includes(a.typ)&&sum>90,zitat:k?'':a.zitat,halb:Math.min(sum,bis)*.45};
 const text=ab.length?`<div class="txt" style="column-count:${sp}">${fig&&bp==='spalte'?fig:''}${absHTML(ab,von,bis,opt)}${letzter?'':`<p class="weiter">Fortsetzung auf Seite ${ke[k+1].i+1}</p>`}</div>`:'';
 h+=`<div class="koerper ${fig&&bp!=='spalte'?bp:''}">${bp!=='spalte'?fig:''}${text}</div>`;
 return{html:`<div class="in" style="--f:${b.fs||1}">${h}</div>`,ru,sum,von,bp,sp,letzter};}
function blockHTML(b,i,g,extra){const s=Z.seiten[i],a=b.k==='beitrag'&&b.a?beitrag(b.a):null;let inh='',rk='',meta={};
 if(b.k==='beitrag'){if(a){meta=beitragHTML(a,b,i,extra);inh=meta.html;if(meta.ru)rk=meta.ru.c;}else inh='<div class="in"><div class="platz"><b>Freies Feld</b><span>Beitrag wählen</span></div></div>';}
 else if(b.k==='kopf')inh=`<div class="in"><div class="kz"><span>${esc(Z.motto)}</span><span>${esc(Z.schule)}</span></div><div class="kt">${Z.logo&&BILDER[Z.logo]?`<img src="${bildURL(Z.logo)}" alt="">`:''}<span>${esc(Z.titel||'Unsere Zeitung')}</span></div><div class="kz unten"><span>${esc(datumLang(Z.datum)||'')}</span><span>Ausgabe ${Z.ausgabe}</span><span>${esc(Z.preis||'')}</span></div></div>`;
 else if(b.k==='text')inh=`<div class="in" style="--f:${b.fs||1}">${b.titel?`<div class="bt">${esc(b.titel)}</div>`:''}<div class="tk">${b.text?inl(b.text):'Text rechts eingeben'}</div></div>`;
 else if(b.k==='zitat')inh=`<div class="in"><div class="gz"><q>${esc(b.text||'«Ein starker Satz aus einem Artikel»')}</q>${b.von?`<span>${esc(b.von)}</span>`:''}</div></div>`;
 else if(b.k==='bild')inh=`<div class="in"><div class="fig voll">${b.bild?bildHTML(b.bild)+legende(b.bild):'<div class="rahm"><div class="fehlt">Bild rechts einfügen</div></div>'}</div></div>`;
 else if(b.k==='inhalt'){const l=Z.beitraege.map(x=>({x,k:kette(x.id)[0]})).filter(o=>o.k&&o.k.i!==i).sort((p,q)=>p.k.i-q.k.i);inh=`<div class="in"><div class="bt">${esc(b.titel||'In dieser Ausgabe')}</div><div class="inh">${l.map(o=>{const r=rubrik(o.x.rubrik);return `<div${r?` style="--rk:${r.c}"`:''}><b>${o.k.i+1}</b><span>${esc(anzeigeTitel(o.x))}</span></div>`;}).join('')||'Hier erscheinen die Titel der anderen Seiten.'}</div></div>`;}
 else if(b.k==='impressum'){const n=[];for(const x of Z.beitraege)for(const m of namenListe(x.wer))if(!/^(foto|bild|text)\b|redaktion|sammlung|gruppe|team/i.test(m)&&!n.some(q=>gleichName(q,m)))n.push(m);inh=`<div class="in"><div class="bt">Impressum</div><div class="imp"><b>${esc(Z.titel||'Unsere Zeitung')}</b>, Ausgabe ${Z.ausgabe}${Z.datum?', '+esc(datumLang(Z.datum)):''}<br>${Z.schule?esc(Z.schule)+'<br>':''}${n.length?'Redaktion: '+esc(n.join(', ')):''}${b.text?'<br>'+esc(b.text):''}</div></div>`;}
 else if(b.k==='loesung'){const l=Z.beitraege.filter(x=>TYP[x.typ].raetsel&&fertigGenug(x)&&kette(x.id).length),da=l.some(x=>kette(x.id).some(k=>k.i===i));inh=`<div class="in"><div class="bt">Lösungen</div><div class="loes${da?' kopfueber':''}">${l.map(x=>`<div><span>${esc(anzeigeTitel(x))}${kette(x.id)[0].i!==i?`, Seite ${kette(x.id)[0].i+1}`:''}${x.typ==='kreuzwort'&&x.raetsel.fertig.l.length?`: <b>${esc(RW(x.raetsel.loes))}</b>`:''}${RZ[x.typ]?.loes?': <b>'+esc(RZ[x.typ].loes(x))+'</b>':''}</span><div>${raetselSVG(x,true)?.svg||''}</div></div>`).join('')||'<span>Sobald ein Rätsel in der Zeitung ist, steht hier die Lösung.</span>'}</div></div>`;}
 const lin=Z.stil!=='magazin'&&!b.ra;
 return{html:`<div class="blk ${b.k} ra-${b.ra||'x'}${b.mitte?' mitte':''}${lin&&b.y>0&&b.k!=='kopf'?' lt':''}${lin&&b.x>0?' ll':''}" data-b="${b.id}" style="${posStyle(b,g)}${rk?`;--rk:${rk}`:''}">${inh}</div>`,meta};}

/* ---------- Einpassen ---------- */
const messRaum=()=>$('#mess');
const zsStyle=()=>`--fk:'${schriftVon('kopf')}';--ft:'${schriftVon('titel')}';--fx:'${schriftVon('text')}';--gk:${FETT[schriftVon('kopf')]};--gt:${FETT[schriftVon('titel')]};--akz:${akzent()};--b:${(F().base*Z.textGr*(schriftVon('text')==='Libre Franklin'?.94:schriftVon('text')==='Special Elite'?.95:1)).toFixed(2)}px`;
const zsKlasse=()=>`zs st-${Z.stil}${Z.trennen?' block':''}`;
const uebervoll=(inn,txt)=>{if(txt&&(txt.scrollWidth>txt.clientWidth+1||txt.scrollHeight>txt.clientHeight+1||txt.clientHeight<20))return true;const k=inn.querySelector('.koerper');return !!k&&(k.clientHeight<24||inn.scrollHeight>inn.clientHeight+1);};
function titelPassend(el,b,g){const h=el.querySelector('h2');if(!h)return;const w=b.w*g.cw,hh=b.h*g.rh,fest=h.dataset.fest,haupt=b.a&&beitrag(b.a)?.haupt||b.w*g.cw>g.W*.8&&TYP[beitrag(b.a)?.typ]?.g==='text',boul=/Anton|Oswald/.test(schriftVon('titel'))?1.12:1;let s=(fest?19:clamp(Math.min(w*.088+9,hh*.2+8),17,(F().w===794?52:74)*(haupt?1:.66)))*boul*(b.ts||1);const maxZ=w>420?2.2:3.3;
 for(let n=0;n<26;n++){h.style.fontSize=s.toFixed(1)+'px';if((h.scrollWidth<=h.clientWidth+1&&(b.ts>1||h.offsetHeight<=s*1.09*maxZ))||s<13)break;s*=.94;}}
function bildSetzen(el){el.querySelectorAll('.rahm[data-pos]').forEach(r=>{const im=r.querySelector('img'),b=BILDER[r.dataset.bild];if(!im||!b)return;const[z,cx,cy,k]=r.dataset.pos.split(',').map(Number),W=r.clientWidth,H=r.clientHeight,s=k?Math.min(W/b.w,H/b.h):Math.max(W/b.w,H/b.h)*Math.max(1,z),w=b.w*s,h=b.h*s;im.style.cssText=`width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;left:${(k?(W-w)/2:clamp(W/2-cx*w,W-w,0)).toFixed(1)}px;top:${(k?(H-h)/2:clamp(H/2-cy*h,H-h,0)).toFixed(1)}px`;});}
function passe(el,a,b,g,meta){const info={over:0,frei:0,druck:1};titelPassend(el,b,g);if(!a||meta.leer)return info;
 const inn=el.querySelector('.in'),txt=el.querySelector('.txt'),fig=el.querySelector('.fig'),K=el.querySelector('.koerper'),t=TYP[a.typ],f0=b.fs||1,sv=fig&&+fig.dataset.sv||0,bi=a.bild&&BILDER[a.bild.id],asp=sv||(bi?bi.w/bi.h:1.5);
 if(!K)return info;const setF=f=>inn.style.setProperty('--f',(f*f0).toFixed(3));
 if(fig&&!txt){fig.classList.add('voll');fig.querySelector('.rahm>svg')?.setAttribute('preserveAspectRatio','xMidYMin meet');bildSetzen(el);const r=fig.querySelector('.rahm');info.asp=r.clientWidth/Math.max(1,r.clientHeight);if(K.clientHeight<40)info.druck=1.4,info.over=10;else if(sv||a.typ==='comic'){const b2=Math.min(r.clientWidth/asp,r.clientHeight),n=b2*b2*asp/(r.clientWidth*r.clientHeight);if(n<.8)info.druck=r.clientWidth/r.clientHeight>asp?clamp(1.2-n*.2+(1-n)*.5,1.04,1.5):clamp(n+.2,.62,.97);}return info;}
 if(!txt)return info;
 const W=K.clientWidth,gross=t.bildGross||sv;let st=null;
 if(fig){const bp=meta.bp,H=K.clientHeight;if(bp==='oben'){const mx=a.typ==='qr'?150:a.typ==='wetter'?190:1e9;const lo=Math.min(gross?H*.38:H*.16,W/asp,mx),hi=Math.min(mx,Math.max(lo,Math.min(H*(gross?.9:.66),W/asp*(sv?1:1.12))));st=x=>fig.style.height=(lo+(hi-lo)*x).toFixed(1)+'px';}
  else if(bp==='spalte'){const cw=(txt.clientWidth-16*(meta.sp-1))/meta.sp;st=x=>fig.querySelector('.rahm').style.cssText=`flex:none;height:${(cw*(.45+.8*x)).toFixed(1)}px`;}
  else{const hi=clamp(H*asp*1.1/W,.3,gross?.62:.56);st=x=>fig.style.width=((.24+(hi-.24)*x)*100).toFixed(1)+'%';}}
 let x=1,f=1;const voll=()=>uebervoll(inn,txt);
 if(st){st(1);if(voll()){st(0);if(voll())x=0;else{let lo=0,hi=1;for(let n=0;n<7;n++){const m=(lo+hi)/2;st(m);if(voll())hi=m;else lo=m;}x=lo;st(x);}}}
 const eng=(!st||x===0)&&voll();
 if(eng){const mi=F().w===794?.89:.86;f=.98;for(;f>mi-.001;f-=.02){setF(f);if(!voll())break;}if(voll()){f=mi;setF(f);}}
 else if(x>=1||!st){let gut=1;for(f=1.02;f<=(sv?1.06:1.17);f+=.025){setF(f);if(voll())break;gut=f;}f=gut;setF(f);}
 if(voll()){const alt=txt.style.cssText,cw=(txt.clientWidth-16*(meta.sp-1))/meta.sp,h=Math.max(10,txt.clientHeight);txt.style.cssText=`flex:none;height:auto;width:${cw}px;column-count:1`;const n=txt.scrollHeight*1.03/(h*meta.sp);txt.style.cssText=alt;const w=Math.max(20,meta.sum-meta.von);info.over=Math.max(1,Math.ceil(w*(1-1/Math.max(1.02,n))));info.druck=clamp(Math.sqrt(n)*1.03,1.05,1.7);}
 else{let u=0;const top=txt.getBoundingClientRect().top;for(const c of txt.children)for(const r of c.getClientRects())u=Math.max(u,r.bottom-top);const fr=1-u/txt.clientHeight;if(fr>.14&&txt.clientHeight*fr>30){info.frei=Math.round(fr*txt.clientHeight*txt.clientWidth/(F().base*Z.textGr*f0)**2/3.4);info.druck=clamp(1-fr*.55,.6,.97);}else if(st&&!sv&&meta.bp==='oben'){const q=W/Math.max(1,fig.querySelector('.rahm').clientHeight);if(q>2.7)info.druck=1+Math.min(.22,(q-2.7)*.08);}else if(st&&!sv&&x<.35)info.druck=1.08;}
 bildSetzen(el);const r=el.querySelector('.rahm');if(r)info.asp=r.clientWidth/Math.max(1,r.clientHeight);return info;}
/* Wo wird ein Beitrag getrennt, der auf mehreren Feldern weiterläuft? Liste der Wortnummern */
const schnittCache=new Map();
function schnitte(a,ke){const key=JSON.stringify([a,ke.map(k=>[k.b,k.i]),metaKey()]);let r=schnittCache.get(key);if(r)return r;r=[];schnittCache.set(key,r);const sum=wortSumme(absaetze(a));let von=0;
 for(let k=0;k<ke.length-1;k++){const{b,i}=ke[k],g=geo(i),geht=n=>{const o=blockHTML(b,i,g,{von,bis:n}),h=document.createElement('div');h.className=zsKlasse();h.style.cssText=`width:${g.W}px;height:${g.H}px;${zsStyle()}`;h.innerHTML=o.html;messRaum().append(h);titelPassend(h.firstChild,b,g);const fig=h.querySelector('.fig'),K=h.querySelector('.koerper');if(fig&&o.meta.bp==='oben')fig.style.height=Math.min(K.clientHeight*.42,K.clientWidth/1.5)+'px';else if(fig&&o.meta.bp!=='spalte')fig.style.width='42%';const v=uebervoll(h.querySelector('.in'),h.querySelector('.txt'));h.remove();return !v;};
  let lo=von,hi=sum;while(hi-lo>1){const m=(lo+hi)>>1;if(geht(m))lo=m;else hi=m;}if(hi===sum&&geht(sum))lo=sum;von=lo;r.push(von);}
 if(schnittCache.size>60)schnittCache.delete(schnittCache.keys().next().value);return r;}

/* ---------- Ganze Seite (mit Zwischenspeicher) ---------- */
const satzCache=new Map();let INFO={};
const satzLeeren=()=>{satzCache.clear();schnittCache.clear();};
const metaKey=()=>JSON.stringify([Z.titel,Z.motto,Z.ausgabe,Z.datum,Z.preis,Z.schule,Z.stil,Z.format,Z.akz,Z.schrift,Z.textGr,Z.trennen,Z.rubriken,Z.logo]);
function seitenKey(i){const s=Z.seiten[i],ids=[...new Set(s.bloecke.map(b=>b.a).filter(Boolean))];return JSON.stringify([i,s.rubrik,s.bloecke,ids.map(x=>{const a=beitrag(x);return a?{...a,upd:0,notiz:'',bis:'',status:''}:null;}),ids.map(x=>kette(x).length>1?kette(x):0),s.bloecke.some(b=>/inhalt|impressum/.test(b.k))?Z.beitraege.map(a=>[a.titel,a.typ,a.wer,a.rubrik,kette(a.id)[0]?.i]):0,s.bloecke.some(b=>b.k==='loesung')?Z.beitraege.map(a=>a.raetsel?[a.titel,a.raetsel.fertig,kette(a.id)[0]?.i]:0):0])+metaKey();}
function seiteHTML(i){const key=seitenKey(i);let c=satzCache.get(key);if(!c){const s=Z.seiten[i],g=geo(i),info={},h=document.createElement('div');h.className=zsKlasse();h.style.cssText=`width:${g.W}px;height:${g.H}px;${zsStyle()}`;const ru=rubrik(s.rubrik);
  h.innerHTML=(i>0?`<div class="lauf" style="left:${g.M}px;right:${g.M}px;top:${g.M-16}px${ru?`;--rk:${ru.c}`:''}"><span class="nr">${i+1}</span>${ru?`<b>${esc(ru.n)}</b>`:''}<i>${esc(Z.titel||'Unsere Zeitung')}${Z.datum?', '+esc(datumLang(Z.datum)):''}</i></div>`:'');messRaum().append(h);
  for(const b of s.bloecke){const o=blockHTML(b,i,g);h.insertAdjacentHTML('beforeend',o.html);const el=h.lastElementChild;
   if(b.k==='beitrag')info[b.id]=passe(el,b.a?beitrag(b.a):null,b,g,o.meta);
   else if(b.k==='kopf'){const t=el.querySelector('.kt>span'),k=t.parentNode,im=k.querySelector('img');t.style.fontSize='100px';const cs=getComputedStyle(k),wv=k.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-(im?im.offsetWidth+16:0),fk=schriftVon('kopf');t.style.fontSize=(100*Math.min(wv/t.offsetWidth*.985,k.clientHeight/(fk==='UnifrakturMaguntia'?98:/Anton|Oswald/.test(fk)?122:112))).toFixed(1)+'px';}
   else if(b.k==='zitat'){const q=el.querySelector('q'),z=el.querySelector('.gz');let f=44;for(;f>13;f-=1.5){q.style.fontSize=f+'px';if(z.scrollHeight<=z.clientHeight+1&&q.scrollWidth<=q.clientWidth+1)break;}}
   else{bildSetzen(el);const q=el.querySelector('.tk,.imp,.inh');if(q&&(q.scrollHeight>q.clientHeight+2||q.parentNode.scrollHeight>q.parentNode.clientHeight+2))info[b.id]={over:-1,frei:0,druck:1};}}
  c={html:h.outerHTML,info};h.remove();if(satzCache.size>70)satzCache.delete(satzCache.keys().next().value);satzCache.set(key,c);}
 Object.assign(INFO,c.info);return c.html;}
async function schriftenBereit(){const n=new Set(['Libre Franklin','Source Serif 4','Fredoka',...['kopf','titel','text'].map(schriftVon)]);await Promise.all([...n].flatMap(f=>[400,700,800,900].map(w=>document.fonts.load(`${w} 16px "${f}"`)).concat(document.fonts.load(`italic 400 16px "${f}"`)))).catch(()=>{});}

/* ---------- Automatisch anordnen ---------- */
function bedarf(a){const t=TYP[a.typ];if(RZ[a.typ])return RZ[a.typ].bedarf(a)*(a.haupt?1.2:1);if(t.raetsel)return a.typ==='kreuzwort'?170+14*(a.raetsel.fertig?a.raetsel.fertig.w.length:10):a.typ==='wortsuche'?210:a.typ==='sudoku'?{4:110,6:140,9:190}[a.raetsel.gr]:160;if(a.typ==='comic')return a.bild&&BILDER[a.bild.id]&&BILDER[a.bild.id].w/BILDER[a.bild.id].h>2?170:260;if(a.typ==='foto')return 180;
 const w=hatText(a)?wortSumme(absaetze(a))+(a.frei!=null?0:woerter(a.lead)):LAENGEN[a.laenge].w;return(w+45+(a.bild?90:0)+(a.typ==='umfrage'?60:0)+(a.typ==='buchtipp'?35:0)+(a.zitat?20:0))*(a.haupt?1.2:1);}
const kopfHoehe=()=>({falt:6,a3:5,wand:4}[Z.format]);
function baeume(n,o=0){if(n===1)return[o];const r=[];for(let k=1;k<n;k++)for(const l of baeume(k,o))for(const m of baeume(n-k,o+k)){r.push(['h',l,m],['v',l,m]);}return r;}
const baumCache={};
const minB=()=>F().w===794?4:3,MINH=6;
const brauch=(b,d)=>typeof b==='number'?(d==='w'?minB():MINH):(b[0]==='v')===(d==='w')?brauch(b[1],d)+brauch(b[2],d):Math.max(brauch(b[1],d),brauch(b[2],d));
const teil=(ges,q,m1,m2)=>m1+m2>ges?clamp(Math.round(ges*q),1,Math.max(1,ges-1)):clamp(Math.round(ges*q),m1,ges-m2);
function legen(b,g,R,out){if(typeof b==='number'){out[b]=R;return;}const sum=t=>typeof t==='number'?g[t]:sum(t[1])+sum(t[2]),q=sum(b[1])/(sum(b[1])+sum(b[2]));if(b[0]==='h'){const h=teil(R.h,q,brauch(b[1],'h'),brauch(b[2],'h'));legen(b[1],g,{...R,h},out);legen(b[2],g,{...R,y:R.y+h,h:R.h-h},out);}else{const w=teil(R.w,q,brauch(b[1],'w'),brauch(b[2],'w'));legen(b[1],g,{...R,w},out);legen(b[2],g,{...R,x:R.x+w,w:R.w-w},out);}}
function guete(rs,as,ge){let k=0;const mw=minB();rs.forEach((r,i)=>{const a=as[i],t=TYP[a.typ],v=(r.w*ge.cw)/(r.h*ge.rh);if(r.w<mw)k+=14*(mw-r.w);if(r.h<6)k+=5*(6-r.h);let lo=.62,hi=2.1;if(a.typ==='comic'){const b=a.bild&&BILDER[a.bild.id];const z=b?b.w/b.h*.92:1.4;lo=z*.8;hi=z*1.15;}else if(a.typ==='kreuzwort'||a.typ==='quiz'||a.typ==='logical'){lo=.5;hi=1.9;}else if(a.typ==='wetter'){lo=1.2;hi=3.2;}else if(a.typ==='fehlerbild'){lo=.55;hi=2.4;}else if(t.g==='klein'){lo=.45;hi=2.6;}else if(t.raetsel){lo=.68;hi=1.05;}else if(a.typ==='foto'){lo=1;hi=1.6;}
  if(v<lo)k+=(Math.log(lo/v)*3)**2;if(v>hi)k+=(Math.log(v/hi)*3)**2*(a.typ==='comic'?2:1);if(i===0&&!t.raetsel)k-=r.w/ge.cols*1.2;if(!t.raetsel&&r.w===ge.cols&&i>0)k+=.5;});return k;}
/* Ordnet Beiträge auf einer Seite an. variante: 0 = beste, 1 = zweitbeste … */
function legeSeite(i,ids,variante=0){const s=Z.seiten[i],ge=geo(i);let as=ids.map(beitrag).filter(Boolean),R={x:0,y:0,w:ge.cols,h:ge.rows};const alt=new Map(s.bloecke.filter(b=>b.k==='beitrag'&&b.a).map(b=>[b.a,b])),fest=[];
 const behalte=k=>s.bloecke.find(b=>b.k===k);
 if(i===0){const h=behalte('kopf')?.h||kopfHoehe();fest.push({...(behalte('kopf')||{id:uid(),k:'kopf'}),x:0,y:0,w:ge.cols,h});R.y=h;R.h-=h;}
 const hatR=Z.beitraege.some(a=>TYP[a.typ].raetsel),raets=new Set(Z.seiten.map((p,n)=>n).filter(n=>n===i?as.some(a=>TYP[a.typ].raetsel):Z.beitraege.some(a=>a.seite===Z.seiten[n].id&&TYP[a.typ].raetsel)));
 let ls=Z.seiten.length-1;for(let n=Z.seiten.length-1;n>0;n--)if(!raets.has(n)){ls=n;break;}
 const letzte=i===Z.seiten.length-1,unten=[];if(hatR&&i===ls)unten.push(['loesung',letzte?.68:1]);if(letzte)unten.push(['impressum',unten.length?.32:1]);
 if(unten.length&&(as.length||letzte)){const h=unten[0][0]==='loesung'?Math.round(ge.rows*.155):Math.max(3,Math.round(ge.rows*.085));R.h-=h;let x=0;unten.forEach(([k,q],n)=>{const w=n===unten.length-1?ge.cols-x:Math.round(ge.cols*q);fest.push({...(behalte(k)||{id:uid(),k}),x,y:ge.rows-h,w,h});x+=w;});}
 const inhalt=behalte('inhalt');
 as=as.sort((a,b)=>(b.haupt-a.haupt)||(!!TYP[a.typ].raetsel-!!TYP[b.typ].raetsel)||bedarf(b)-bedarf(a));
 if(!as.length){s.bloecke=[...fest,...(R.h>4?[{id:uid(),k:'beitrag',a:null,...R}]:[])];return;}
 if(inhalt){const w=Math.max(3,Math.round(ge.cols/4)),h=Math.min(R.h,Math.max(8,Math.round(R.h*.32)));fest.push({...inhalt,x:0,y:R.y+R.h-h,w,h});if(as.length>1){/* Inhaltsverzeichnis neben einem kurzen Beitrag unten */const u=as.pop();fest.push(neuB(u,{x:w,y:R.y+R.h-h,w:R.w-w,h}));R.h-=h;}else{R.h-=h;}}
 const ids2={},neuId=a=>ids2[a.id]||(ids2[a.id]=alt.get(a.id)?.id||uid());function neuB(a,r){const o=alt.get(a.id);return{...(o?{...o}:{id:neuId(a),k:'beitrag',a:a.id}),...r,...(o&&(o.sp)?{sp:undefined}:{})};}
 const bl=[];let rest=as,RR=R;/* sehr viele Beiträge: zuerst in Streifen teilen */
 const gr=[];while(rest.length>6){gr.push(rest.slice(0,4));rest=rest.slice(4);}gr.push(rest);const gs=gr.map(l=>l.reduce((x,a)=>x+bedarf(a),0)),su=gs.reduce((a,b)=>a+b,0);let y=RR.y;
 gr.forEach((l,n)=>{const h=n===gr.length-1?RR.y+RR.h-y:Math.round(RR.h*gs[n]/su),r={x:0,y,w:RR.w,h};y+=h;const N=l.length,B=baumCache[N]||(baumCache[N]=baeume(N)),kand=[];
  /* zwei Reihenfolgen probieren: Texte zuerst, oder nach Grösse */
  const l2=[l[0],...l.slice(1).sort((a,b)=>bedarf(b)-bedarf(a))];for(const L of l.length>2&&l2.some((a,k)=>a!==l[k])?[l,l2]:[l]){const gw=L.map(bedarf);for(const b of B){const o=[];legen(b,gw,r,o);kand.push({b,l:L,gew:gw,o,k:guete(o,L,ge)});}}
  kand.sort((p,q)=>p.k-q.k);const sig=new Set(),gut=[];for(const c of kand){const q=c.o.map((z,k)=>[c.l[k].id,Math.round(z.x/2),Math.round(z.y/3),Math.round(z.w/2),Math.round(z.h/3)].join()).sort().join('|');if(sig.has(q))continue;sig.add(q);gut.push(c);if(gut.length>=14||c.k>kand[0].k+14)break;}bl.push({gut,r});});
 /* Vorschlag n: so lange die Grössen anpassen, bis alles gut gefüllt ist */
 const probe=n=>{const q0=bl.map(q=>{const c=q.gut[n%q.gut.length];return{l:c.l,b:c.b,gew:[...c.gew],r:q.r,guete:c.k};});let best=null;for(let lauf=0;lauf<6;lauf++){const neu=[];for(const q of q0){const o=[];legen(q.b,q.gew,q.r,o);q.l.forEach((a,k)=>neu.push(neuB(a,o[k])));}
  s.bloecke=[...fest,...neu];seiteHTML(i);let sch=0;for(const q of q0){const o=[];legen(q.b,q.gew,q.r,o);sch+=guete(o,q.l,ge)*.14;}for(const q of q0)q.l.forEach((a,k)=>{const f=INFO[neuId(a)]||{druck:1};sch+=f.over?4+(f.druck-1)*20:Math.abs(1-f.druck)*9;q.gew[k]*=clamp(f.druck**1.1,.65,1.5);});if(!best||sch<best.sch-.01)best={sch,bl:klon(s.bloecke)};}return best;};
 const V=Math.max(...bl.map(q=>q.gut.length));let best;if(variante%V){best=probe(variante%V);}else{const erg=[];for(let n=0;n<Math.min(5,V);n++)erg.push({n,...probe(n)});erg.sort((a,b)=>a.sch-b.sch);best=erg[0];}
 s.bloecke=best.bl;}
/* Verteilt alle Beiträge ohne Seite; gibt zurück, ob der Platz reicht */
function verteilen(){const f=F(),kap=Z.seiten.map((s,i)=>f.wort*(i===0?(f.rows-kopfHoehe())/f.rows:i===Z.seiten.length-1?.88:1)),last=Z.seiten.map(s=>Z.beitraege.filter(a=>a.seite===s.id).reduce((x,a)=>x+bedarf(a),0));let off=Z.beitraege.filter(a=>!Z.seiten.some(s=>s.id===a.seite));
 const gib=(a,i)=>{a.seite=Z.seiten[i].id;a.upd=(a.upd||0)+1;last[i]+=bedarf(a);off=off.filter(x=>x!==a);};
 if(off.length&&!Z.beitraege.some(a=>a.haupt)&&!last[0]){const h=off.filter(a=>TYP[a.typ].g==='text').sort((a,b)=>(!!b.bild-!!a.bild)||bedarf(b)-bedarf(a))[0];if(h)h.haupt=true;}
 const ha=off.filter(a=>a.haupt);ha.forEach((a,n)=>gib(a,n<Z.seiten.length?n:0));
 const n=Z.seiten.length;for(const a of off.filter(a=>TYP[a.typ].g==='text').sort((a,b)=>bedarf(a)-bedarf(b)))if(n>1&&['kurz','umfrage','meinung','leserbrief','bericht','sport'].includes(a.typ)&&last[0]+bedarf(a)<=kap[0]*1.02&&Z.beitraege.filter(b=>b.seite===Z.seiten[0].id).length<3)gib(a,0);
 const spiel=off.filter(a=>['bild','spiel'].includes(TYP[a.typ].g)).sort((a,b)=>bedarf(b)-bedarf(a));for(const a of spiel){let i=n-1;while(i>1&&last[i]+bedarf(a)>kap[i])i--;if(last[i]+bedarf(a)>kap[i])i=last.map((l,k)=>[l/kap[k],k]).sort((p,q)=>p[0]-q[0])[0][1];gib(a,i);}
 for(const a of[...off].sort((a,b)=>Z.rubriken.findIndex(r=>r.id===a.rubrik)-Z.rubriken.findIndex(r=>r.id===b.rubrik)||bedarf(b)-bedarf(a))){let bi=0,bw=1e9;for(let i=0;i<n;i++){const v=(last[i]+bedarf(a))/kap[i],gl=Z.beitraege.some(b=>b.seite===Z.seiten[i].id&&b.rubrik&&b.rubrik===a.rubrik)?-.25:0,w=(v>1.03?v*3:v)+gl;if(w<bw){bw=w;bi=i;}}gib(a,bi);}
 const S=last.reduce((a,b)=>a+b,0),Ka=kap.reduce((a,b)=>a+b,0);return{voll:S/Ka,last:last.map((l,i)=>l/kap[i])};}
function allesSetzen(){Z.seiten.forEach((s,i)=>{const l=Z.beitraege.filter(a=>a.seite===s.id);const ru=[...new Set(l.map(a=>a.rubrik))];if(i>0&&!s.rubrikFest)s.rubrik=ru.length===1&&ru[0]?ru[0]:null;});Z.seiten.forEach((s,i)=>legeSeite(i,Z.beitraege.filter(a=>a.seite===s.id).map(a=>a.id),0));}
/* Freies Rechteck auf einer Seite suchen */
function freierPlatz(i,w,h){const g=geo(i),bs=Z.seiten[i].bloecke,frei=(x,y,w,h)=>x+w<=g.cols&&y+h<=g.rows&&!bs.some(b=>b.x<x+w&&b.x+b.w>x&&b.y<y+h&&b.y+b.h>y);for(let y=0;y<=g.rows-h;y++)for(let x=0;x<=g.cols-w;x++)if(frei(x,y,w,h)){let W=w,H=h;while(frei(x,y,W+1,H))W++;while(frei(x,y,W,H+1))H++;return{x,y,w:W,h:H};}return null;}
const schneiden=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
/* Seitenvorlagen als Anteile [x,y,w,h] der freien Fläche */
const VORLAGEN=[{n:'Eine grosse Fläche',r:[[0,0,1,1]]},{n:'Aufmacher und zwei unten',r:[[0,0,1,.58],[0,.58,.5,.42],[.5,.58,.5,.42]]},{n:'Aufmacher mit Randspalte',r:[[0,0,.667,1],[.667,0,.333,.5],[.667,.5,.333,.5]]},{n:'Gross, daneben, darunter',r:[[0,0,.667,.62],[.667,0,.333,.62],[0,.62,1,.38]]},{n:'Zwei Hälften',r:[[0,0,1,.5],[0,.5,1,.5]]},{n:'Zwei Spalten',r:[[0,0,.5,1],[.5,0,.5,1]]},{n:'Vier Felder',r:[[0,0,.5,.5],[.5,0,.5,.5],[0,.5,.5,.5],[.5,.5,.5,.5]]},{n:'Drei Streifen',r:[[0,0,1,.36],[0,.36,1,.32],[0,.68,1,.32]]},{n:'Bunter Mix',r:[[0,0,.667,.45],[.667,0,.333,.7],[0,.45,.333,.55],[.333,.45,.334,.55],[.667,.7,.333,.3]]},{n:'Kleine Meldungen',r:[[0,0,1,.4],[0,.4,.333,.3],[.333,.4,.334,.3],[.667,.4,.333,.3],[0,.7,.333,.3],[.333,.7,.334,.3],[.667,.7,.333,.3]]}];
function vorlageAnwenden(i,n){const s=Z.seiten[i],g=geo(i),alt=s.bloecke.filter(b=>b.k!=='kopf'&&!/loesung|impressum/.test(b.k)&&!(b.k==='beitrag'&&!b.a)).sort((a,b)=>b.w*b.h-a.w*a.h),kopf=s.bloecke.find(b=>b.k==='kopf')||(i===0?{id:uid(),k:'kopf',x:0,y:0,w:g.cols,h:kopfHoehe()}:null),fuss=s.bloecke.filter(b=>/loesung|impressum/.test(b.k)&&b.y+b.h>=g.rows-1),y0=kopf?kopf.y+kopf.h:0,y1=fuss.length?Math.min(...fuss.map(b=>b.y)):g.rows,H=y1-y0,neu=[];
 VORLAGEN[n].r.map(([x,y,w,h])=>{const X=Math.round(x*g.cols),Y=y0+Math.round(y*H);return{x:X,y:Y,w:Math.round((x+w)*g.cols)-X,h:y0+Math.round((y+h)*H)-Y};}).forEach((r,k)=>{const a=alt[k];neu.push(a?{...a,...r,sp:undefined}:{id:uid(),k:'beitrag',a:null,...r});});
 const weg=alt.slice(neu.length);weg.forEach(b=>{if(b.a){const a=beitrag(b.a);if(a&&kette(a.id).length<2){a.seite=null;a.upd=(a.upd||0)+1;}}});s.bloecke=[...(kopf?[kopf]:[]),...neu,...fuss];return weg.length;}
