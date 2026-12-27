/* ---------- Verbindung: wie im AL-Planer verschlüsselt über öffentliche MQTT-Server ----------
   Aus dem Raumcode entstehen Schlüssel und Adresse. Nachrichten können verloren gehen,
   darum wiederholt jede Seite, bis der Stand der Tafel sie bestätigt. */
const NETZ=(()=>{
const BR=window.__BROKERS||[{url:'wss://broker.emqx.io:8084/mqtt'},{url:'wss://mqtt.eclipseprojects.io:443/mqtt'},{url:'wss://public.cloud.shiftr.io:443',user:'public',pass:'public'},{url:'wss://test.mosquitto.org:8081/mqtt'}];
const E=new TextEncoder,Dd=new TextDecoder,rs=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>(b%36).toString(36)).join('');
const st=s=>{const b=E.encode(s);return[b.length>>8,b.length&255,...b]};
function pk(h,...parts){let n=parts.reduce((a,p)=>a+p.length,0),r=n;const L=[];do{let d=r%128;r=Math.floor(r/128);if(r)d|=128;L.push(d)}while(r);const o=new Uint8Array(1+L.length+n);o[0]=h;o.set(L,1);let k=1+L.length;for(const p of parts){o.set(p,k);k+=p.length}return o}
class Mq{constructor(b,topic,on,ch){Object.assign(this,{b,topic,on,ch,ok:false,wait:1500,dead:false});this.go()}
  go(){if(this.dead)return;let ws;this.buf=new Uint8Array(0);try{ws=this.ws=new WebSocket(this.b.url,'mqtt')}catch{return this.again()}ws.binaryType='arraybuffer';this.last=Date.now();const to=setTimeout(()=>{if(!this.ok)ws.close()},9000);
    ws.onopen=()=>{const u=this.b.user;ws.send(pk(0x10,st('MQTT'),[4,2|(u?0xC0:0),0,60],st('alt'+rs(10)),u?st(u):[],u?st(this.b.pass):[]))};
    ws.onmessage=e=>{if(this.ws!==ws)return;this.last=Date.now();this.feed(new Uint8Array(e.data))};
    ws.onclose=()=>{clearTimeout(to);if(this.ws!==ws)return;this.ok=false;this.ch();this.again()}}
  again(){if(this.dead)return;clearTimeout(this.rt);this.rt=setTimeout(()=>this.go(),this.wait+Math.random()*800);this.wait=Math.min(this.wait*1.7,15000)}
  feed(d){const j=new Uint8Array(this.buf.length+d.length);j.set(this.buf);j.set(d,this.buf.length);let buf=j;for(;;){if(buf.length<2)break;let m=1,len=0,i=1,x,more=false;do{if(i>=buf.length){more=true;break}x=buf[i++];len+=(x&127)*m;m*=128}while(x&128);if(more||buf.length<i+len)break;const h=buf[0],b=buf.subarray(i,i+len);buf=buf.subarray(i+len);const t=h>>4;
      if(t===2){if(b[1]!==0){this.ws.close();return}this.ws.send(pk(0x82,[0,1],st(this.topic),[0]))}else if(t===9){this.ok=true;this.wait=1500;this.ch()}else if(t===3){let k=2+(b[0]<<8|b[1]);if(h&6)k+=2;this.on(b.slice(k))}}this.buf=buf.slice()}
  pub(t,d){if(this.ok&&this.ws.readyState===1)this.ws.send(pk(0x30,st(t),d))}
  ping(){if(!this.ok)return;if(Date.now()-this.last>70000)return this.ws.close();if(this.ws.readyState===1)this.ws.send(new Uint8Array([0xC0,0]))}
  end(){this.dead=true;clearTimeout(this.rt);try{this.ws.close()}catch{}}}
const N={conns:[],gen:0,seen:new Set,code:'',
  /* ich: 'h' Tafel oder 'k' Kind; jede Seite hört auf ihr eigenes Fach */
  async open(code,ich,on,ch){this.close();const g=this.gen;this.code=code;const raw=await crypto.subtle.importKey('raw',E.encode(code),'PBKDF2',false,['deriveBits']),bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:E.encode('al-tafel-abstimmen-v1'),iterations:250000},raw,384)),key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']);if(g!==this.gen)return;
    this.key=key;this.base='altafel1/'+[...bits.slice(32)].map(b=>b.toString(16).padStart(2,'0')).join('')+'/';this.zu=ich==='h'?'k':'h';
    const got=async d=>{if(d.length<29||d.length>30000)return;const iv=d.slice(0,12),h=iv.join();if(this.seen.has(h))return;this.seen.add(h);if(this.seen.size>1500)this.seen=new Set([...this.seen].slice(-700));let m;try{m=JSON.parse(Dd.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},key,d.slice(12))))}catch{return}if(g===this.gen&&m&&typeof m==='object')on(m)};
    this.conns=BR.map(b=>new Mq(b,this.base+ich,got,()=>{if(g===this.gen)ch()}))},
  async send(o){if(!this.key)return;const g=this.gen,iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},this.key,E.encode(JSON.stringify(o))));if(g!==this.gen)return;const u=new Uint8Array(12+ct.length);u.set(iv);u.set(ct,12);for(const c of this.conns)c.pub(this.base+this.zu,u)},
  up(){return this.conns.some(c=>c.ok)},close(){this.gen++;for(const c of this.conns)c.end();this.conns=[];this.key=null;this.code=''}};
setInterval(()=>N.conns.forEach(c=>c.ping()),25000);return N})();
/* ohne 0/O, 1/I/L und Vokale: gut lesbar, keine Wörter */
const ZEI='23456789BCDFGHJKMNPQRSTVWXZ',neuCode=n=>[...crypto.getRandomValues(new Uint32Array(n))].map(x=>ZEI[x%ZEI.length]).join(''),putzCode=s=>String(s||'').toUpperCase().replace(/[^0-9A-Z]/g,'');
const kurz=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(const c of String(s)){const x=c.charCodeAt(0);a=Math.imul(a^x,2654435761);b=Math.imul(b^x,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(b>>>0).toString(36)+(a>>>0).toString(36)};
