import {build,transform} from 'esbuild';import fs from 'fs';import zlib from 'zlib';import {execSync} from 'child_process';
// Marke, Version und «Was ist neu?»
const marke=JSON.parse(fs.readFileSync('../brands/al.json','utf8')),neu=fs.readFileSync('../CHANGELOG.md','utf8').split(/^## /m).slice(1).map(b=>{const[v,...l]=b.trim().split('\n');return{v:v.trim().replace(/ – [\d.]+$/,''),items:l.filter(x=>x.startsWith('- ')).map(x=>x.slice(2))}});
// Mit «--basisschrift» kommt die Schriftdatei aus schrift/ fest in die App. Diese Fassung darf nicht auf GitHub.
const mitBasis=process.argv.includes('--basisschrift');
const N='../node_modules/',R=p=>fs.readFileSync(p),gz=b=>zlib.gzipSync(b,{level:9}).toString('base64');
// Netzwerk-Aufrufe werden schon beim Bauen durch eine Sperre ersetzt
const define=Object.fromEntries(['fetch','XMLHttpRequest','WebSocket','EventSource','window.fetch','self.fetch','globalThis.fetch','global.fetch'].map(k=>[k,'keinNetz']));
define['navigator.sendBeacon']='keinNetz';
const sperre='var keinNetz=function(){throw new Error("Kein Netz: Diese App arbeitet nur lokal.")};';
const raus=s=>s.replaceAll('https://cdn.jsdelivr.net/npm/','kein-netz/').replace(/\/\/# sourceMappingURL=\S*/g,'');
const lib=raus((await build({entryPoints:['lib.js'],bundle:true,minify:true,format:'iife',write:false,define,target:'es2022',nodePaths:[N],logLevel:'error',legalComments:'none',platform:'browser',external:['canvas','fs','http','https','url','path2d']})).outputFiles[0].text);
const w=async(p,format,fix=t=>t)=>sperre+raus((await transform(fix(R(p).toString()),{define,minify:true,target:'es2022'})).code);
execSync(`python3 fonts.py`,{stdio:'inherit'});
const std={};for(const f of fs.readdirSync(N+'pdfjs-dist/standard_fonts'))if(/pfb|ttf/.test(f))std[f]=R(N+'pdfjs-dist/standard_fonts/'+f).toString('base64');
const fonts={};for(const f of fs.readdirSync('f'))fonts[f.replace('.ttf','')]=R('f/'+f).toString('base64');
if(mitBasis)fonts.Basis=fs.readFileSync('../schrift/DCH-Basisschrift.ttf').toString('base64');
const app=['app','foto','seitenschnitt','korrektur','klasse','scan','beamer','komfort','befehle','hilfe','tour','start'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n');
const icons={};for(const m of new Set([...app.matchAll(/ic\('([a-z0-9-]+)'/g),...app.matchAll(/i:'([a-z0-9-]+)'/g)].map(m=>m[1]))){const s=R(N+`lucide-static/icons/${m}.svg`).toString();icons[m]=s.slice(s.indexOf('>',s.indexOf('<svg'))+1,s.lastIndexOf('</svg>')).replace(/\s+/g,' ').trim()}
const L=(n,p)=>`\n===== ${n} =====\n`+R(p).toString();
let lic=['pdfjs-dist','@cantoo/pdf-lib','@pdf-lib/fontkit','tesseract.js','lucide-static','@fontsource/andika','@fontsource/fredoka','@fontsource/playwrite-de-grund'].map(n=>{const f=fs.readdirSync(N+n).find(x=>/^licen[sc]e/i.test(x));if(!f)console.log('keine Lizenzdatei',n);return f?L(n,N+n+'/'+f):`\n===== ${n} =====\nMIT-Lizenz`}).join('')+L('Foxit-Schriften',N+'pdfjs-dist/standard_fonts/LICENSE_FOXIT')+L('Liberation-Schriften',N+'pdfjs-dist/standard_fonts/LICENSE_LIBERATION')+'\n===== tesseract.js-core und Sprachdaten Deutsch =====\nApache License 2.0, Text siehe tesseract.js\n';
const P={pdfworker:gz(sperre+raus((await build({entryPoints:[N+'pdfjs-dist/legacy/build/pdf.worker.min.mjs'],bundle:true,minify:true,format:'iife',write:false,define:{...define,'import.meta.url':'""'},target:'es2022',platform:'browser',external:['module','fs','url'],logLevel:'error'})).outputFiles[0].text)),std:gz(JSON.stringify(std)),fonts:gz(JSON.stringify(fonts)),tessworker:gz(await w(N+'tesseract.js/dist/worker.min.js','',t=>{const a='"string"==typeof t?t:t.data';if(t.split(a).length!==2)throw Error('Tesseract-Stelle');return t.replace(a,'"string"==typeof t?t:t.code')})),tesscore:gz(sperre+'var keinNetzP=function(){return Promise.reject(Error("Kein Netz"))};'+(await transform(R(N+'tesseract.js-core/tesseract-core-simd-lstm.wasm.js').toString(),{define:{fetch:'keinNetzP',XMLHttpRequest:'keinNetz'},minify:true})).code),deu:R(N+'@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz').toString('base64'),lizenzen:gz(lic)};
const esc=s=>s.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
const csp="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src blob: data:; font-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'";
const html=`<!DOCTYPE html>
<html lang="de-CH"><head><meta charset="utf-8">
<!-- Diese Zeile verbietet dem Browser jede Verbindung ins Internet: -->
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${marke.name}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(marke.logo)}">
<style>${fs.readFileSync('style.css','utf8')}</style></head><body>
${fs.readFileSync('page.html','utf8')}
${Object.entries(P).map(([k,v])=>`<script type="text/plain" id="d-${k}">${v}</script>`).join('\n')}
<script>${sperre}${esc(lib)}</script>
<script>
const ICONS=${JSON.stringify(icons)},MARKE=${JSON.stringify(marke).replaceAll('</','<\\/')},APP=${JSON.stringify({version:neu[0].v,neu:neu.slice(0,6)}).replaceAll('</','<\\/')};
${esc(app)}
</script></body></html>`;
fs.mkdirSync(mitBasis?'../privat':'../dist',{recursive:true});fs.writeFileSync(mitBasis?`../privat/${marke.name} mit Basisschrift.html`:'../dist/'+marke.file,html);console.log((html.length/1e6).toFixed(1)+' MB');
