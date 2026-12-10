# Baut dist/AnimAL.html aus src/ (eine einzige Datei, läuft ohne Internet). Aufruf: python3 build.py
import os,glob
R=os.path.dirname(os.path.abspath(__file__))
html=open(os.path.join(R,'src','app.html'),encoding='utf-8').read()
vendor='\n'.join('/* '+os.path.basename(f)+' – MIT-Lizenz, siehe src/vendor */\n'+open(f,encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(R,'src','vendor','*.min.js'))))
app='\n'.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(R,'src','js','*.js'))))
html=html.replace('/*VENDOR*/',vendor.replace('</script','<\\/script')).replace('/*APP*/',app)
os.makedirs(os.path.join(R,'dist'),exist_ok=True)
open(os.path.join(R,'dist','AnimAL.html'),'w',encoding='utf-8').write(html)
print('dist/AnimAL.html',len(html.encode())//1024,'KB')
