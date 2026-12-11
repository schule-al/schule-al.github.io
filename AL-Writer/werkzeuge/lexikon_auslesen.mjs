// Liest das Wortformen-Lexikon von LanguageTool (german.dict, morfologik-FSA) aus und schreibt Form TAB Grundform TAB Merkmale.
// Braucht den FSA-Leser aus dem npm-Paket @valueerror/ltjs-core. Aufruf: node lexikon_auslesen.mjs german.dict german.tsv
import fs from 'fs';
import { readFSA, ByteSequenceIterator } from './node_modules/@valueerror/ltjs-core/src/lib/fsa/FSA.js';
const buf = new Uint8Array(fs.readFileSync(process.argv[2]));
const fsa = readFSA(buf);
const it = new ByteSequenceIterator(fsa);
const dec = new TextDecoder();
const out = fs.createWriteStream(process.argv[3]);
let n=0, chunk=[];
while (it.hasNext()) {
  const len = it.next(); const b = it.buffer.subarray(0,len);
  const i1 = b.indexOf(95); const i2 = b.indexOf(95, i1+1);
  const form = b.subarray(0,i1), enc = b.subarray(i1+1,i2), tag = dec.decode(b.subarray(i2+1));
  let cut = (enc[0]-65)&255; if (cut===255) cut=form.length;
  const lemma = dec.decode(form.subarray(0, form.length-cut)) + dec.decode(enc.subarray(1));
  chunk.push(dec.decode(form)+'\t'+lemma+'\t'+tag); n++;
  if (chunk.length>50000){ out.write(chunk.join('\n')+'\n'); chunk=[]; }
}
out.write(chunk.join('\n')+'\n'); out.end(); console.log('entries', n);
