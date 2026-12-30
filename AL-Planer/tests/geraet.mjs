// Stellt das eigene Gerät nach (später die iOS-App), nur nach docs/schnittstelle.md und ohne Code aus dem Planer.
// node geraet.mjs CODE ws://127.0.0.1:9001 plan.json  -> Antworten als JSON-Zeilen
import {createRequire} from 'module';import {execSync} from 'child_process';import {readFileSync} from 'fs';import {webcrypto as c} from 'crypto';
const WS=createRequire(import.meta.url)(execSync('npm root -g').toString().trim()+'/ws');
const [,,code,url,datei]=process.argv,E=new TextEncoder(),s=c.subtle,hex=b=>Buffer.from(b).toString('hex');
const roh=await s.importKey('raw',E.encode(code),'PBKDF2',false,['deriveBits']);
const bits=new Uint8Array(await s.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:E.encode('al-planer-v1'),iterations:250000},roh,384));
const key=await s.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']),basis='alplaner1/'+hex(bits.slice(32));
const str=t=>{const b=Buffer.from(t);return Buffer.concat([Buffer.from([b.length>>8,b.length&255]),b])};
const paket=(h,...t)=>{const b=Buffer.concat(t);let n=b.length;const l=[];do{let d=n%128;n=n>>7;if(n)d|=128;l.push(d)}while(n);return Buffer.concat([Buffer.from([h,...l]),b])};
const ws=new WS(url,'mqtt'),id='geraet-'+hex(c.getRandomValues(new Uint8Array(6))),plan=JSON.parse(readFileSync(datei,'utf8'));let stand=false,ok=false;
const sende=async o=>{const iv=c.getRandomValues(new Uint8Array(12)),ct=await s.encrypt({name:'AES-GCM',iv},key,E.encode(JSON.stringify({id,name:'iPhone',...o})));ws.send(paket(0x30,str(basis+'/g/a'),iv,Buffer.from(ct)))};
const schritt=()=>{if(!stand)sende({t:'hallo'});else if(!ok)sende({t:'plan',plan})};
ws.on('open',()=>ws.send(paket(0x10,str('MQTT'),Buffer.from([4,2,0,60]),str(id))));
ws.on('message',async d=>{const t=d[0]>>4;if(t===2)ws.send(paket(0x82,Buffer.from([0,1]),str(basis+'/g/l'),Buffer.from([0])));if(t===9){schritt();setInterval(schritt,1500)}
  if(t===3){let i=1;while(d[i++]&128);const l=d.readUInt16BE(i),b=d.subarray(i+2+l);const m=JSON.parse(new TextDecoder().decode(await s.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},key,b.subarray(12))));if(m.t==='stand'&&!stand){stand=true;console.log(JSON.stringify(m));schritt()}if((m.t==='ok'||m.t==='fehler')&&m.id===id){ok=true;console.log(JSON.stringify(m));process.exit(0)}}});
setTimeout(()=>process.exit(1),20000);
