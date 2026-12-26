"""Browser-Test. Braucht playwright, Chrome, LibreOffice und poppler. Aufruf: python3 tests/test.py"""
import json,os,re,shutil,subprocess,tempfile
from playwright.sync_api import sync_playwright
APP=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'dist','AL-Raster.html')
U='file://'+APP
os.chdir(os.environ.get('ALR_TMP') or tempfile.mkdtemp())
def txt(f): return subprocess.run(['pdftotext','-layout',f,'-'],capture_output=True,text=True).stdout
def pages(f): return int(re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo',f],capture_output=True,text=True).stdout).group(1))
# Nicht per add_init_script in localStorage greifen: Chrome zeigt dann nach dem Neuladen manchmal einen leeren Speicher
def start(g):
    g.goto(U);g.click('.fuehr [data-x]')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox']);c=b.new_context(viewport={'width':1920,'height':960},accept_downloads=True);pg=c.new_page()
    err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.on('console',lambda m:m.type=='error' and err.append(m.text))
    pg.add_init_script('window.print=()=>{window.printed=1}')
    J=pg.evaluate
    def pdf(n): pg.wait_for_timeout(150);pg.pdf(path=n,prefer_css_page_size=True,print_background=True)
    start(pg);pg.screenshot(path='a0.png');pg.click('#vorl');pg.wait_for_timeout(150);pg.screenshot(path='a1.png');pg.click('.vl button >> nth=0');pg.wait_for_timeout(300)
    # im Blatt schreiben, Caret bleibt nach Neuberechnung
    e=pg.locator('#prev [data-e=text]').first;e.click();pg.keyboard.press('End');pg.keyboard.type(' Und');pg.wait_for_timeout(750);pg.keyboard.type(' mehr.')
    print('text',J('cur.zeilen[0].text'));assert J('cur.zeilen[0].text').endswith('sprechen. Und mehr.')
    pg.wait_for_timeout(700);pg.screenshot(path='a2.png')
    pg.keyboard.press('Control+z');assert J('cur.zeilen[0].text')=='Ich kann laut und deutlich sprechen.',J('cur.zeilen[0].text')
    pg.keyboard.press('Control+y');assert 'mehr' in J('cur.zeilen[0].text');pg.keyboard.press('Control+z')
    # ziehen: erste Basis -> hinter letzte erweiterte
    ids=J('cur.zeilen.map(z=>z.id)')
    g=pg.locator(f'#prev [data-id="{ids[0]}"] .grip').bounding_box();t=pg.locator(f'#prev [data-id="{ids[4]}"]').bounding_box()
    pg.mouse.move(g['x']+8,g['y']+8);pg.mouse.down();pg.mouse.move(g['x']+8,g['y']+40);pg.mouse.move(t['x']+20,t['y']+t['height']-3,steps=5);pg.wait_for_timeout(60);pg.screenshot(path='a3.png');pg.mouse.up()
    assert J('cur.zeilen.map(z=>z.id)')==ids[1:]+ids[:1] and J('cur.zeilen.at(-1).typ')=='erweitert'
    pg.keyboard.press('Control+z');assert J('cur.zeilen[0].id')==ids[0] and J('cur.zeilen[0].typ')=='basis'
    # ziehen an den Anfang
    g=pg.locator(f'#prev [data-id="{ids[2]}"] .grip').bounding_box();t=pg.locator(f'#prev [data-id="{ids[0]}"]').bounding_box()
    pg.mouse.move(g['x']+8,g['y']+8);pg.mouse.down();pg.mouse.move(g['x'],t['y']+20);pg.mouse.move(g['x'],t['y']+2);pg.wait_for_timeout(60);pg.mouse.up()
    assert J('cur.zeilen[0].id')==ids[2],J('cur.zeilen.map(z=>z.id)');pg.keyboard.press('Control+z')
    # Verb-Hilfe
    pg.locator('#prev [data-e=text]').first.click();pg.click('[data-verb=erklären]');assert J('cur.zeilen[0].text')=='Ich kann laut und deutlich erklären.';pg.keyboard.press('Control+z')
    print(J("[hinweise({text:'Kinder verstehen Brüche',rot:'',gelb:'a',gruen:''},'raster'),mitVerb('Ich kann Brüche verstehen.','erklären'),mitVerb('','messen')]"))
    # Blatt-PDF = Vorschau
    pdf('o1.pdf');assert pages('o1.pdf')==J("$$('#prev .blatt').length"),(pages('o1.pdf'))
    # Word
    pg.click('#sich')
    with pg.expect_download() as d: pg.click('[data-w=word]')
    d.value.save_as('o.docx')
    subprocess.run(['soffice','--headless','--convert-to','pdf','--outdir','w','o.docx'],capture_output=True)
    # lang: Umbrüche
    J("()=>{for(let i=0;i<22;i++)cur.zeilen.push({...zeile(i%2?'basis':'erweitert','Ich kann Nummer '+i+' ausführlich beschreiben.'),rot:'Text rot '+i,gelb:'Ein längerer Text für die gelbe Spalte, der umbricht '+i,gruen:'ok'});touch();blatt()}")
    n=J("$$('#prev .blatt').length");pdf('o2.pdf');T=txt('o2.pdf');print('Seiten',n,pages('o2.pdf'));assert n==pages('o2.pdf')>1 and all(f'Text rot {i}' in T for i in range(22))
    over=J("$$('#prev .blatt').map(b=>b.scrollHeight-b.clientHeight)");print('overflow',over);assert max(over)<=0
    pg.screenshot(path='a4.png',full_page=True);pg.keyboard.press('Control+z')
    # Prüfung
    subprocess.run(['cp','o1.pdf','pruefung.pdf']);pg.click('[data-v=pruef]');pg.set_input_files('#pfile','pruefung.pdf');pg.wait_for_selector('iframe');pg.fill('#pn','4');pg.press('#pn','Tab')
    for i in range(4): pg.click(f'#pt tr[data-id] >> nth={i} >> [data-n="{i+1}"]')
    pg.click('#pt tr[data-id] >> nth=0 >> [data-n="3"]');assert J("cur.zeilen.map(z=>z.aufg)")==['1, 3','2','3','4',''];pg.screenshot(path='a5.png')
    # Rückmeldungen
    pg.click('[data-v=rueck]');pg.fill('#kn','21');pg.press('#kn','Tab');pg.click('.kr >> nth=0 >> [data-w=gelb]');pg.click('.kr >> nth=1 >> [data-w=rot]');pg.click('#rg');pg.fill('#bem','Du hast frei erzählt. Übe noch, in Teile zu gliedern.');pg.screenshot(path='a6.png')
    pg.click('#kw');pg.click('.kr >> nth=0 >> [data-w=rot]');pg.click('#kw');pg.click('#rg')
    pg.click('#da');pdf('o3.pdf');assert pages('o3.pdf')==3*1 or pages('o3.pdf')==6,pages('o3.pdf');print('Kinder-PDF',pages('o3.pdf'));assert 'Nummer: 2' in txt('o3.pdf')
    pg.evaluate("dispatchEvent(new Event('afterprint'))")
    pg.click('[data-v=klasse]');pg.click('[data-k2="4"] >> nth=0');assert J("cur.klasse.e[4].w[cur.zeilen[0].id]")=='rot';pg.screenshot(path='a7.png')
    pg.click('#ukd');pdf('o4.pdf');assert pages('o4.pdf')==1,pages('o4.pdf')
    # Dateien
    pg.click('#sich')
    with pg.expect_download() as d: pg.click('[data-w=al]')
    d.value.save_as('team.alraster');o=json.load(open('team.alraster'));assert 'klasse' not in o and o['pdfDaten'] and o['pruef']['name']
    pg.click('#alle')
    with pg.expect_download() as d: pg.click('[data-sich] >> nth=0')
    d.value.save_as('alles.alraster');assert json.load(open('alles.alraster'))['sicherung'][0]['klasse']['n']==21
    pg.reload();assert pg.locator('#liste li').count()==1,[pg.locator('#liste li').count(),J('docs.length'),J('localStorage.getItem(KEY)?.length'),pg.inner_text('#app')[:300]]
    pg.set_input_files('#file','alles.alraster');pg.wait_for_timeout(200);print(pg.inner_text('.toast'));assert pg.locator('#liste li').count()==1
    pg.set_input_files('#file','team.alraster');pg.wait_for_timeout(300);pg.click('[data-v=pruef]');pg.wait_for_selector('iframe');assert J('cur.klasse.n')==0;pg.click('#alle')
    # leerer Browser: Sicherung zurück
    c2=b.new_context();q=c2.new_page();start(q);q.set_input_files('#file','alles.alraster');q.wait_for_timeout(400);assert q.locator('#liste li').count()==1;q.click('.open');q.click('[data-v=pruef]');q.wait_for_selector('iframe');assert q.evaluate('cur.klasse.e[1].bem').startswith('Du hast')
    # Einlesen Word + PDF
    soll=J("docs.at(-1).zeilen.map(z=>[z.typ,z.text,z.rot,z.gelb,z.gruen])")
    subprocess.run(['soffice','--headless','--convert-to','docx:MS Word 2007 XML','--outdir','w','o.docx'],capture_output=True)
    for f in ['o.docx','w/o.docx','o1.pdf','w/o.pdf']:
        pg.set_input_files('#file',f);pg.wait_for_selector('#eok');pg.wait_for_timeout(100)
        if f=='o1.pdf': pg.screenshot(path='a8.png')
        pg.click('#eok');pg.wait_for_timeout(200);ist=J("cur.zeilen.map(z=>[z.typ,z.text,z.rot,z.gelb,z.gruen])");print(f,J('cur.titel'),ist==soll);assert ist==soll
        if ist!=soll:
            print(len(ist),[ (a,b) for a,b in zip(ist,soll) if a!=b][:3])
        pg.click('#alle')
    # --- Bedienung (Alpha 0.3)
    c3=b.new_context(viewport={'width':1920,'height':960},accept_downloads=True);n=c3.new_page();n.on('pageerror',lambda e:err.append(str(e)));n.on('console',lambda m:m.type=='error' and err.append(m.text));N=n.evaluate
    n.goto(U);n.wait_for_selector('.fuehr')
    for i in range(4):
        n.wait_for_timeout(250);n.screenshot(path=f't{i}.png');bx=n.locator('.fuehr').bounding_box();assert bx['x']>=0 and bx['y']>=0 and bx['y']+bx['height']<=960,(i,bx)
        n.click('[data-w2]' if i<3 else '[data-x]')
    assert n.locator('.fuehr').count()==0 and N('docs.length')==0 and N('localStorage.getItem(KEY)') in (None,'[]');n.reload();n.wait_for_timeout(200);assert n.locator('.fuehr').count()==0
    for i in (0,4,3,5): n.click('#vorl');n.click(f'.vl button >> nth={i}');n.click('#alle')
    N("()=>{docs[0].stufe='6. Klasse';docs[1].stufe='5. Klasse';docs[2].stufe='4. Klasse';store();home()}");n.wait_for_timeout(300)
    assert n.locator('.ordner').count()==3,n.locator('.ordner').count()
    n.locator('.bild').last.scroll_into_view_if_needed();n.wait_for_timeout(300);assert n.locator('.bild .blatt').count()==4,n.locator('.bild .blatt').count()
    n.click('[data-a=pin] >> nth=1');assert n.locator('.ordner').first.inner_text().startswith('Angeheftet');n.locator('.ordner summary').nth(1).click();n.wait_for_timeout(100);n.reload();n.wait_for_timeout(300);assert n.locator('.ordner:not([open])').count()==1;n.screenshot(path='n1.png')
    # Papierkorb
    n.click('[data-a=del] >> nth=0');assert N('da().length')==3 and N('docs.length')==4;n.click('#pkorb');n.click('[data-zr]');n.wait_for_timeout(100);assert N('da().length')==4
    n.click('[data-a=del] >> nth=0');n.click('#pkorb');n.click('[data-end]');assert N('docs.length')==4;n.click('[data-end]');assert N('docs.length')==3
    N("()=>{docs[0].weg=Date.now()-31*864e5;store()}");n.reload();assert N('docs.length')==2
    # Hinweise am Text
    n.click('[data-new=raster]');n.locator('#prev [data-e=text]').first.click();n.keyboard.type('Ich kann Brüche gut verstehen.');n.wait_for_timeout(700)
    assert sorted(N('funde.map(f=>f.wort)'))==['gut','verstehen'],N('funde.map(f=>f.wort)')
    r=N('(()=>{const b=funde.find(f=>f.art==="verb").r.getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]})()');n.mouse.click(*r);n.wait_for_selector('#tipp');n.screenshot(path='n2.png');n.click('#tipp [data-er=erklären]')
    assert N('cur.zeilen[0].text')=='Ich kann Brüche gut erklären.' and n.locator('#tipp').count()==0
    w0=n.locator('.rahmen').first.bounding_box()['width'];n.click('#zuk');n.wait_for_timeout(100);assert n.locator('.rahmen').first.bounding_box()['width']>w0;n.screenshot(path='n3.png');n.click('#auf');assert n.locator('.seite').is_visible()
    # Tasten, Bausteine, Vorschau
    n.click('#alle');n.click('#liste details[open] .open >> nth=0');n.click('[data-v=rueck]');n.fill('#kn','21');n.press('#kn','Tab');n.wait_for_timeout(100);z=N('gueltig().length')
    for t in '3213'[:z]: n.keyboard.press(t)
    ids=N('gueltig().map(x=>x.id)');assert N('cur.klasse.e[1].w')=={ids[i]:{'1':'rot','2':'gelb','3':'gruen'}[t] for i,t in enumerate('3213'[:z])}
    n.fill('#bem','Gut gemacht 123');assert N('Object.keys(cur.klasse.e[1].w).length')==min(4,z)
    n.fill('#bem','Achte auf die Einheit.');n.click('#bn');n.wait_for_timeout(300);assert 'Achte auf die Einheit.' in n.inner_text('#bv') and n.locator('#bv .w-gelb').count()==1;n.screenshot(path='n4.png')
    n.locator('#kz').click();n.keyboard.press('ArrowRight');assert N('kind')==2;n.click('[data-bs="0"]');assert N('cur.klasse.e[2].bem')=='Achte auf die Einheit.'
    n.click('[data-nach=komp]');n.keyboard.press('ArrowDown');n.keyboard.press('1');n.keyboard.press('2');assert N(f'[cur.klasse.e[2].w["{ids[0]}"],cur.klasse.e[3].w["{ids[0]}"]]')==['rot','gelb'];n.keyboard.press('ArrowRight');assert N('zAkt')==1;n.screenshot(path='n5.png')
    n.click('[data-v=blatt]');n.locator('#prev [data-e=text]').first.click();n.keyboard.type('1');assert '1' in N('cur.zeilen[0].text')
    n.click('#hilf');n.wait_for_selector('.fuehr');n.keyboard.press('Escape');assert N('cur&&cur!==probe&&docs.includes(cur)')
    n.click('#alle')
    with n.expect_download() as d: n.click('[data-sich] >> nth=0')
    d.value.save_as('s3.alraster');assert json.load(open('s3.alraster'))['bausteine']==['Achte auf die Einheit.']
    print('errors',err);J("localStorage.clear()")
    # Handy
    m=b.new_context(viewport={'width':390,'height':800},has_touch=True,is_mobile=True).new_page();m.on('pageerror',lambda e:err.append(str(e)));m.goto(U);m.wait_for_selector('.fuehr');m.wait_for_timeout(300);m.screenshot(path='m0.png');m.click('[data-w2]');m.wait_for_timeout(300);m.screenshot(path='m3.png');m.click('[data-x]');m.click('#vorl');m.click('.vl button >> nth=3');m.wait_for_timeout(200)
    for v in ['blatt','pruef','rueck','klasse']:
        m.click(f'[data-v={v}]');m.wait_for_timeout(100);print(v,m.evaluate('document.documentElement.scrollWidth'))
        if v=='rueck': m.fill('#kn','21');m.press('#kn','Tab');m.wait_for_timeout(100);m.screenshot(path='m2.png')
        if v=='blatt': m.screenshot(path='m1.png')
    print('errors',err);assert not err;b.close()
