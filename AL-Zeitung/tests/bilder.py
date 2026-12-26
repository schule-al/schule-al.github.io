# Macht die Bilder für docs/bilder und ein Beispiel-PDF (A3-Faltbogen) nach docs/Beispielzeitung-A3.pdf
import os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));B=R+'/docs/bilder/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=b.new_page(viewport={'width':1600,'height':900});g.add_init_script("localStorage.getItem('alzeitung.tour')||(localStorage.setItem('alzeitung.tour','true'),localStorage.setItem('alzeitung.modus','\"profi\"'))");g.goto('file://'+R+'/dist/AL-Zeitung.html');g.wait_for_timeout(500);g.click('[data-act=beispiel]');g.wait_for_selector('.ov',timeout=60000);g.wait_for_timeout(5500)
    f=lambda n:(g.wait_for_timeout(300),g.screenshot(path=B+n+'.jpg',quality=85,type='jpeg'))
    f('gestalten');g.click('.step >> nth=0');g.evaluate("$('#mitte').scrollTop=0");f('planen');g.click('.step >> nth=1');f('inhalte');g.evaluate("ACT.schreibe(Z.beitraege.find(a=>a.typ==='interview').id)");f('schreiben');g.evaluate("ACT.schreibe(Z.beitraege.find(a=>a.typ==='kreuzwort').id)");g.evaluate("$('#mitte').scrollTop=99999");f('raetsel');g.click('.step >> nth=4');g.click('[data-act="reiterP:druck"]');f('drucken')
    g.evaluate("ansicht.druck='falt';druckBauen()");g.wait_for_timeout(600);g.pdf(path=R+'/docs/Beispielzeitung-A3.pdf',prefer_css_page_size=True,print_background=True);b.close()
