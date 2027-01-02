"""Baut dist/AL-Mindmap.html aus src/. Vorher einmal: npm install"""
import re, base64, json, glob, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
R = lambda p: open(p, encoding='utf-8').read()
B = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
js = '\n'.join(R(f) for f in sorted(glob.glob('src/[0-9]*.js')))
html = R('src/index.html')
SYM = 'star heart lightbulb flag circle-check circle-x circle-help triangle-alert thumbs-up thumbs-down smile frown users user house school book-open pencil camera music mic palette map map-pin globe clock calendar search target trophy gift rocket bike car train-front plane ship tree-pine leaf flower-2 sun moon cloud-rain snowflake flame droplet mountain paw-print fish bird bug apple utensils ruler weight scissors wrench cpu battery-charging coins shopping-cart mail phone lock key eye brain hand volume-2 play zap recycle anchor external-link notebook-text'.split()
def icon(n):
    s = R(f'node_modules/lucide-static/icons/{n}.svg')
    return re.sub(r'\s+', ' ', re.sub(r'(?s)^.*?<svg.*?>|</svg>', '', s)).strip()
namen = set(re.findall(r"ic\('([a-z0-9-]+)'", js)) | set(re.findall(r'\[\[([a-z0-9-]+)\]\]', html))
namen |= set(re.findall(r"^\s+\w+: \['([a-z0-9-]+)', '", js, re.M))
namen |= set('network list-tree git-fork milestone fish minus move-horizontal move-right move-up-right corner-down-right spline text-align-start text-align-center text-align-end x chevrons-down-up chevrons-up-down rotate-ccw check paintbrush clipboard-paste mouse-pointer-click sticky-note type maximize pencil pen-line copy palette trash-2 align-start-vertical align-center-vertical align-end-vertical align-start-horizontal align-center-horizontal align-end-horizontal align-horizontal-space-around align-vertical-space-around vote eye-off history palette bookmark-plus message-square users layout-grid file-text'.split())
IC = {n: icon(n) for n in sorted(namen)}; IC.update({'s-' + n: icon(n) for n in SYM})
fr = 'node_modules/@fontsource/fredoka/files/fredoka-latin-%d-normal.woff2'
ui = ''.join(f"@font-face{{font-family:Fredoka;font-weight:{w};src:url(data:font/woff2;base64,{B(fr % w)}) format('woff2')}}" for w in (500, 600))
basis = f"@font-face{{font-family:Basis;src:url(data:font/woff2;base64,{B('node_modules/@fontsource/playwrite-de-grund/files/playwrite-de-grund-latin-400-normal.woff2')}) format('woff2')}}"
html = re.sub(r'\[\[([a-z0-9-]+)\]\]', lambda m: f'<svg class="ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{IC[m[1]]}</svg>', html)
html = html.replace('<style>/*FONTS*/</style>', f'<style>{ui}</style><style id="fBasis">{basis}</style>').replace('/*CSS*/', R('src/stil.css'))
kopf = f"const ICONS={json.dumps(IC)};\nconst SCHRIFT_UI=document.querySelector('style').textContent,SCHRIFT_BASIS=document.getElementById('fBasis').textContent;\n"
html = html.replace('/*JS*/', kopf + js.replace('</script', '<\\/script'))
os.makedirs('dist', exist_ok=True); open('dist/AL-Mindmap.html', 'w', encoding='utf-8').write(html)
print('dist/AL-Mindmap.html', len(html) // 1024, 'KB')
