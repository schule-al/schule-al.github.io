# Baut dist/AL-Zeitung.html aus src/ (eine einzige Datei, läuft ohne Internet). Aufruf: python3 build.py
import os,glob,re,base64,json,html as H,urllib.parse
R=os.path.dirname(os.path.abspath(__file__));L=lambda *p:open(os.path.join(R,*p),encoding='utf-8').read()
NAMEN={'fredoka':'Fredoka','playfair-display':'Playfair Display','unifrakturmaguntia':'UnifrakturMaguntia','oswald':'Oswald','anton':'Anton','pt-serif':'PT Serif','old-standard-tt':'Old Standard TT','special-elite':'Special Elite','libre-franklin':'Libre Franklin','abril-fatface':'Abril Fatface','source-serif-4':'Source Serif 4'}
fonts=''
for f in sorted(glob.glob(os.path.join(R,'src','schriften','*.woff2'))):
    n,g,s=re.match(r'(.+)-latin-(\d+)-(\w+)\.woff2',os.path.basename(f)).groups()
    fonts+="@font-face{font-family:'%s';font-weight:%s;font-style:%s;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2')}\n"%(NAMEN[n],g,s,base64.b64encode(open(f,'rb').read()).decode())
logo=L('docs','bilder','logo.svg').strip()
js='\n'.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(R,'src','js','*.js'))))
ic=dict(re.findall(r"(\w+):'(<[^']+)'",L('src','js','10-util.js')))
vendor='\n'.join('/* %s, Lizenz siehe src/vendor */\n%s'%(f,L('src','vendor',f)) for f in ['peerjs.min.js','hyphen.js','hyphen-de.js','qrcode.js']).replace('//# sourceMappingURL=peerjs.min.js.map','').replace('</script','<\\/script')
log=L('CHANGELOG.md');ver=re.search(r'## (Alpha [\d.]+|Beta [\d.]+)',log).group(1)
neu=''.join('<h3>%s</h3>'%H.escape(z[3:]) if z.startswith('## ') else '<p style="margin:4px 0 4px 14px">%s</p>'%re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',H.escape(z[2:])) if z.startswith('- ') else '' for z in log.split('\n'))
import gzip
GZ=lambda t:base64.b64encode(gzip.compress(t.encode('utf-8'),9,mtime=0)).decode()
# Rechtschreibprüfung aus AL-Writer (als Web Worker) und ALComic (zum Lesen von Comics), gepackt
LK=os.path.join(R,'..','AL-Writer','app','lektor');lies=lambda f:open(os.path.join(LK,f),encoding='utf-8').read()
lektor='\n;\n'.join(lies(f) for f in ['hunspell-wasm.js','daten/de_CH_aff.js','daten/de_CH_dic.js','daten/zusatzwoerter.js','daten/lexikon.js','lexikon-kern.js','grammatik-kern.js','lektor-kern.js'])+'\n;\n'+re.sub(r'importScripts\([^)]*\);','',lies('lektor-worker.js'))
cf=''
for f in sorted(glob.glob(os.path.join(R,'src','schriften-comic','*.woff2'))):
    n,g,s=re.match(r'(.+)-latin-(\d+)-(\w+)\.woff2',os.path.basename(f)).groups()
    cf+="@font-face{font-family:'%s';font-weight:%s;src:url(data:font/woff2;base64,%s) format('woff2')}"%(n.replace('-',' ').title(),g,base64.b64encode(open(f,'rb').read()).decode())
comic=re.sub(r'<link[^>]*fonts\.g[^>]*>','',L('src','vendor','alcomic-app.html')).replace('</head>','<style>'+cf+'</style></head>',1)
p=L('src','app.html')
p=re.sub(r'<!--I:(\w+)-->',lambda m:'<svg class="ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>'%ic[m[1]],p)
for a,b in [('<!--GZ-->','<script type="text/plain" id="lektor-gz">'+GZ(lektor)+'</script>\n<script type="text/plain" id="comic-gz">'+GZ(comic)+'</script>'),('/*FAVICON*/',urllib.parse.quote(logo)),('/*SCHRIFTEN*/',fonts),('/*APPCSS*/',L('src','app.css')),('/*ZEITUNGCSS*/',L('src','zeitung.css')),('<!--LOGO-->',logo),('/*VENDOR*/',vendor),("/*VERSION*/{version:'dev',neu:''}",json.dumps({'version':ver,'neu':neu},ensure_ascii=False)),('/*APP*/',js.replace('</script','<\\/script'))]:
    assert p.count(a)==1,a; p=p.replace(a,b)
os.makedirs(os.path.join(R,'dist'),exist_ok=True);open(os.path.join(R,'dist','AL-Zeitung.html'),'w',encoding='utf-8').write(p);print('dist/AL-Zeitung.html',ver,len(p.encode())//1024,'KB')
