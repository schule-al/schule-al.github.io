import io,base64,json
from PIL import Image
from wesen import W
FIX={'A23':['Merkli','Merkmaus','Merkomeister'],'C7':['Kaleido','Kaleidor','Kaleidoqualle'],'C8':['Kompassi','Kompassor','Kompassgräber'],
'C9':['Schwungi','Schwungor','Schwungnixe'],'C13':['Stimmli','Stimmor','Stimmungsriese'],'C14':['Fühli','Fühlor','Fühlerkönig'],
'C16':['Funki','Funkor','Funkenlurch'],'C19':['Federli','Federor','Federwolke'],'D1':['Kroni','Kronor','Kronpinguin'],
'D7':['Ameisli','Ameisor','Ameisenkönigin'],'D9':['Kuriri','Kurior','Kurierhamster'],'D10':['Glutli','Glutor','Glutdachs'],
'D12':['Briefli','Briefor','Postgreif'],'D14':['Fabeli','Fabelor','Fabelweiser'],'B14':['Schnippi','Schnippor','Schnippokäfer'],
'B15':['Brückli','Brückor','Brückenriese'],'C4':['Klecksi','Farbor','Farbfuchs'],'A21':['Blätti','Blattor','Herbsthirsch'],
'A8':['Zwilli','Zwillux','Zwilladon'],'A11':['Äulchen','Äulor','Äulonox'],'D2':['Dreili','Dreior','Dreikopf'],
'A18':['Murmeli','Murmor','Alpenwächter'],'B9':['Klötzli','Klotzor','Klotzgolem'],'C6':['Waagli','Waagor','Waagekoloss'],
'C2':['Flitzi','Flitzer','Flitzgepard'],'D3':['Stufi','Stufor','Treppengolem'],'D5':['Fragi','Fragor','Fragensphinx'],
'D6':['Schleifi','Schleifor','Schleifenschwan'],'D15':['Kugli','Kuglor','Panzergürtler'],'B1':['Pünktli','Punktor','Punktulus']}
def b64(p):
    im=Image.open(p).convert('RGBA'); bb=im.getbbox(); im=im.crop(bb)
    q=im.quantize(colors=96, method=Image.FASTOCTREE)
    b=io.BytesIO(); q.save(b,'PNG',optimize=True); return base64.b64encode(b.getvalue()).decode()
daten={}; bilder={}
for nr,x in enumerate(W,1):
    daten[x[0]]={'nr':nr,'n':FIX.get(x[0],x[1]),'r':x[2]}
    bilder[x[0]]=[b64(f'bilder/{x[0]}_{s}.png') for s in (1,2,3)]
open('../src/kompetenzen/wesen-daten.js','w').write('/* AL-Writer – Sammelwesen: Namen, Rollen (Stufe 1-3). Bilder in wesen-bilder.js */\nwindow.W.katalog.wesen = '+json.dumps(daten,ensure_ascii=False)+';\n')
open('../src/kompetenzen/wesen-bilder.js','w').write('/* AL-Writer – Pixelbilder der Sammelwesen (mit PixelLab erstellt), je 3 Entwicklungsstufen */\nwindow.W.katalog.wesenBild = '+json.dumps(bilder)+';\n')
import os; print(os.path.getsize('../src/kompetenzen/wesen-bilder.js')//1024,'KB')
