/* ---------- Korrigieren: Häkchen, Kreuz, Punkte und automatisches Total ----------
   Punkte sind Markierungen {t:'pkt',x,y,s,p,max,c}, das Total {t:'total',…}. totalNeu() läuft bei jeder Änderung (über kopf). */
const KORR=[['haken',{i:'check'},'Richtig'],['kreuz',{i:'x'},'Falsch'],['punkte',{i:'circle-plus'},'Punkte'],['total',{i:'sigma'},'Total'],['stift',{i:'pen-line'},'Rotstift'],['text',{i:'message-square-text'},'Bemerkung']];
const KTIPP={haken:'Tippe dorthin, wo ein Häkchen stehen soll.',kreuz:'Tippe dorthin, wo ein Kreuz stehen soll.',punkte:'Stelle die Punkte ein und tippe neben die Aufgabe. Ein Tipp auf vorhandene Punkte ändert sie.',total:'Tippe dorthin, wo das Total stehen soll. Es rechnet sich selber aus.',stift:'Schreibe und zeichne frei.',text:'Tippe auf die Seite und schreibe eine Bemerkung.'};
let korr='haken';const kp=Object.assign({p:1,max:2,farbe:'#d3202f'},ls.get('korr',{}));
const pZahl=n=>String(Math.round(n*100)/100);
const pktText=m=>m.t==='total'?`Total ${pZahl(m.p)} von ${pZahl(m.max)} Punkten`:`${pZahl(m.p)} / ${pZahl(m.max)}`;
const pktKasten=m=>[m.x,m.y,messen(pktText(m),'AndikaB',m.s)+m.s,m.s*1.7];
function punkteSumme(d=D){let p=0,max=0,n=0;for(const P of d.pages)for(const m of P.marks)if(m.t==='pkt'){p+=m.p;max+=m.max;n++}return{p,max,n}}
function totalNeu(){const s=punkteSumme();for(const P of D.pages)for(const m of P.marks)if(m.t==='total'){m.p=s.p;m.max=s.max}}
function korrTippen(v,x,y,neu){const P=v.P,c=kp.farbe;if(korr==='stift')return neu({t:'ink',c,w:2.5,mul:0,strokes:[[[r1(x),r1(y)]]]});
  if(korr==='text'){const da=[...P.marks].reverse().find(m=>m.t==='text'&&trifft(m,x,y,0));zug={v,art:'klick',tu:()=>da?schreibe(v,da):schreibe(v,{id:uid(),t:'text',x,y:y-12,w:Math.max(80,Math.min(260,P.w-x-12)),s:16,font:'Andika',c,str:''},true)};return}
  if(korr==='haken'||korr==='kreuz')return aendern(()=>P.marks.push({id:uid(),t:'stamp',k:korr,x:x-15,y:y-15,s:30,c}));
  if(korr==='punkte'){const da=[...P.marks].reverse().find(m=>m.t==='pkt'&&trifft(m,x,y,4));return aendern(()=>{if(da)Object.assign(da,{p:kp.p,max:kp.max});else{const m={id:uid(),t:'pkt',s:15,p:kp.p,max:kp.max,c,x,y};const b=pktKasten(m);m.x=r1(klemm(x-b[2]/2,2,P.w-b[2]-2));m.y=r1(klemm(y-b[3]/2,2,P.h-b[3]-2));P.marks.push(m)}})}
  if(korr==='total')aendern(()=>{D.pages.forEach(Q=>Q.marks=Q.marks.filter(m=>m.t!=='total'));const s=punkteSumme(),m={id:uid(),t:'total',s:20,p:s.p,max:s.max,c,x,y},b=pktKasten(m);m.x=r1(klemm(x-b[2]/2,2,P.w-b[2]-2));m.y=r1(klemm(y-b[3]/2,2,P.h-b[3]-2));P.marks.push(m)})}
const kZaehler=(k,t,w)=>`<span class="zaehler"><span>${t}</span><button data-kp="${k}" data-um="-0.5" aria-label="${t}: weniger">${ic('minus')}</button><input data-kz="${k}" inputmode="decimal" value="${pZahl(w)}" aria-label="${t}"><button data-kp="${k}" data-um="0.5" aria-label="${t}: mehr">${ic('plus')}</button></span>`;
function korrLeiste(m){const pkt=m?.t==='pkt';let h=pkt?'':KORR.map(([k,i,n])=>`<button class="wz" data-korr="${k}" aria-pressed="${korr===k}">${ic(i.i)}<span>${n}</span></button>`).join('')+'<i class="sep"></i>';
  if(pkt||korr==='punkte')h+=kZaehler('p','Erreicht',pkt?m.p:kp.p)+kZaehler('max','von',pkt?m.max:kp.max)+'<i class="sep"></i>';
  if(!pkt){h+=['#d3202f','#16804f','#1f4fa6'].map(c=>`<button class="farbe" data-kfarbe="${c}" aria-pressed="${kp.farbe===c}" aria-label="Korrekturfarbe ${c==='#d3202f'?'Rot':c==='#16804f'?'Grün':'Blau'}" style="background-color:${c}"></button>`).join('')}
  const s=punkteSumme();return h+`<span class="tipp">${s.n?`<b>Total: ${pZahl(s.p)} von ${pZahl(s.max)}</b> `:''}${pkt?'':KTIPP[korr]}</span>`}
function korrSetz(k,w){const m=markJetzt(),z=m?.t==='pkt'?m:kp;w=klemm(Math.round(w*4)/4||0,0,999);if(k==='max')w=Math.max(.25,w);const f=()=>{z[k]=w;if(z.p>z.max)k==='p'?z.max=z.p:z.p=z.max};if(z===m)aendern(f);else{f();ls.set('korr',kp);leiste()}}
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b)return;const d=b.dataset;if(d.korr){editEnde();korr=d.korr;return leiste()}if(d.kfarbe){kp.farbe=d.kfarbe;ls.set('korr',kp);return leiste()}
  if(d.kp){const m=markJetzt(),z=m?.t==='pkt'?m:kp;korrSetz(d.kp,z[d.kp]+ +d.um);$(`[data-kp="${d.kp}"][data-um="${d.um}"]`)?.focus()}});
document.addEventListener('change',e=>{const k=e.target.dataset?.kz;if(k){const n=parseFloat(e.target.value.replace(',','.'));n>=0?korrSetz(k,n):leiste()}});
