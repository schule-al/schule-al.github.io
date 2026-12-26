const {execSync}=require('child_process');
const {WebSocketServer}=require(execSync('npm root -g').toString().trim()+'/ws');
const PORT=+process.argv[2],DROP=+(process.argv[3]||0);
const wss=new WebSocketServer({port:PORT,handleProtocols:()=>'mqtt'});const subs=new Map();
function rl(n){const o=[];do{let d=n%128;n=Math.floor(n/128);if(n>0)d|=128;o.push(d)}while(n>0);return o}
const pkt=(t,b)=>Buffer.concat([Buffer.from([t,...rl(b.length)]),b]);
wss.on('connection',ws=>{let buf=Buffer.alloc(0);ws.tp=new Set();
 ws.on('message',d=>{buf=Buffer.concat([buf,d]);while(buf.length>=2){let m=1,len=0,i=1,x;do{if(i>=buf.length)return;x=buf[i++];len+=(x&127)*m;m*=128}while(x&128);if(buf.length<i+len)return;const h=buf[0],b=buf.subarray(i,i+len);buf=buf.subarray(i+len);const t=h>>4;
  if(t===1)ws.send(pkt(0x20,Buffer.from([0,0])));
  else if(t===8){let k=2;const c=[];while(k<b.length){const l=b.readUInt16BE(k),tp=b.subarray(k+2,k+2+l).toString();k+=3+l;ws.tp.add(tp);if(!subs.has(tp))subs.set(tp,new Set());subs.get(tp).add(ws);c.push(0)}ws.send(pkt(0x90,Buffer.concat([b.subarray(0,2),Buffer.from(c)])))}
  else if(t===3){const tp=b.subarray(2,2+b.readUInt16BE(0)).toString();(subs.get(tp)||[]).forEach(c=>{if(c.readyState===1&&Math.random()>=DROP)c.send(pkt(0x30,b))})}
  else if(t===12)ws.send(Buffer.from([0xD0,0]))}});
 ws.on('close',()=>ws.tp.forEach(t=>subs.get(t).delete(ws)))});
