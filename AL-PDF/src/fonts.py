import os
from fontTools.ttLib import TTFont
os.makedirs('f',exist_ok=True)
B='../node_modules/@fontsource/'
for n,p in {'Andika':'andika/files/andika-latin-400-normal','AndikaB':'andika/files/andika-latin-700-normal','Fredoka':'fredoka/files/fredoka-latin-600-normal','UI400':'fredoka/files/fredoka-latin-400-normal','UI500':'fredoka/files/fredoka-latin-500-normal','UI600':'fredoka/files/fredoka-latin-600-normal','Ersatz':'playwrite-de-grund/files/playwrite-de-grund-latin-400-normal'}.items():
    if os.path.exists(f'f/{n}.ttf'): continue
    f=TTFont(B+p+'.woff2'); f.flavor=None
    if n=='Ersatz' and 'GSUB' in f: del f['GSUB']
    f.save(f'f/{n}.ttf')
