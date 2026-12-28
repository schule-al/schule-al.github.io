#!/usr/bin/env python3
"""Schloss für die Apps für Lehrpersonen (Liste: gesperrt.txt).

  python3 werkzeuge/schloss/sperren.py                 Apps der Liste sperren und Zugänge auffrischen (braucht weder Passwort noch Codes)
  python3 werkzeuge/schloss/sperren.py --passwort-neu  Passwort ändern (AL_PASSWORT_ALT und AL_PASSWORT oder Eingabe), danach sperren
  python3 werkzeuge/schloss/sperren.py --code-weg ABCD-EFGH-JKMN …   Seriencodes ungültig machen (einen oder mehrere), danach sperren

So hängt es zusammen: Jede App ist für einen öffentlichen Schlüssel verschlüsselt. Den geheimen Gegenschlüssel öffnet ein
Hauptschlüssel, und dieser liegt mehrfach verpackt in schloss.json: einmal für das Passwort des Schulhauses und einmal pro
Seriencode. Gültige Codes stehen nur in der Datei «Seriencodes.html», die Nic hat, nie im Repository."""
import base64,getpass,gzip,hashlib,html,json,os,re,sys,unicodedata
from pathlib import Path
from cryptography.hazmat.primitives import hashes,serialization as ser
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
O=Path(__file__).resolve().parent;R=Path(os.environ.get('AL_WURZEL') or O.parents[1]);J=Path(os.environ.get('AL_SCHLOSS') or O/'schloss.json')
b=lambda x:base64.b64encode(x).decode();u=base64.b64decode;roh=lambda k:k.public_bytes(ser.Encoding.X962,ser.PublicFormat.UncompressedPoint)
MARKE='<script type="application/json" id="d">'
ABC='0123456789ABCDEFGHJKMNPQRSTVWXYZ' # ohne I, L, O, U
KOPF=('salz','runden','iv','geheim','pw','pwiv','codes','crunden')
def ableiten(text,salz,n):return PBKDF2HMAC(hashes.SHA256(),32,salz,n).derive(text.encode())
# Gross- und Kleinschreibung, Leerzeichen und Bindestriche sind egal (gleich wie in vorlage.html)
def norm(p):return re.sub(r'[\s_-]+','',unicodedata.normalize('NFC',p).lower())
def cnorm(c):return re.sub(r'[\s_-]+','',c.upper()).replace('O','0').replace('I','1').replace('L','1')
def cnr(c):return ABC.index(c[0])*1024+ABC.index(c[1])*32+ABC.index(c[2])
# Ein Zugang pro Code: 16 Byte, der Kern des Hauptschlüssels, überdeckt mit dem Wert, der aus dem Code entsteht
def cpack(s,c,kern):return bytes(x^y for x,y in zip(kern,ableiten(c,u(s['salz'])+cnr(c).to_bytes(2,'big'),s['crunden'])))
def haupt(kern):return hashlib.sha256(b'al-haupt'+kern).digest()
def lade():return json.loads(J.read_text())
def sichere(s):J.write_text(json.dumps(s,indent=1)+'\n')
def passwort():
    s=lade();alt=norm(os.environ.get('AL_PASSWORT_ALT') or getpass.getpass('Bisheriges Passwort: '));neu=norm(os.environ.get('AL_PASSWORT') or getpass.getpass('Neues Passwort: '))
    if len(neu)<10:sys.exit('Zu kurz: mindestens 10 Zeichen, am besten mehrere Wörter.')
    try:kern=AESGCM(ableiten(alt,u(s['salz']),s['runden'])).decrypt(u(s['pwiv']),u(s['pw']),None)
    except Exception:sys.exit('Das bisherige Passwort stimmt nicht.')
    iv=os.urandom(12);s['pwiv']=b(iv);s['pw']=b(AESGCM(ableiten(neu,u(s['salz']),s['runden'])).encrypt(iv,kern,None));sichere(s);print('Neues Passwort gespeichert.')
def code_weg(c):
    c=cnorm(c);s=lade();a=bytearray(u(s['codes']))
    if len(c)!=12 or cnr(c)*16>=len(a):sys.exit('Das ist kein Seriencode.')
    n=cnr(c);a[n*16:n*16+16]=os.urandom(16);s['codes']=b(bytes(a));sichere(s);print('Seriencode ungültig gemacht.')
def sperren():
    s=lade();pub=ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(),u(s['oeffentlich']));kopf={k:s[k] for k in KOPF};V=(O/'vorlage.html').read_text('utf-8')
    for z in (O/'gesperrt.txt').read_text().split():
        f=R/z;t=f.read_text('utf-8')
        m=re.search(r'<title>(.*?)</title>',t,re.S);ti=html.escape(html.unescape(m[1].strip())) if m else f.stem
        if MARKE in t:
            d=json.loads(t.split(MARKE)[1].split('</script>')[0])
            if d['s']['salz']!=s['salz']:sys.exit(z+' gehört zu einem anderen Schloss: zuerst neu bauen.')
            d['s']=kopf;wie='Zugänge aufgefrischt'
        else:
            e=ec.generate_private_key(ec.SECP256R1());ep=roh(e.public_key());iv=os.urandom(12);wie='gesperrt'
            k=HKDF(hashes.SHA256(),32,ep,b'al-schloss-1').derive(e.exchange(ec.ECDH(),pub))
            d={'s':kopf,'pub':b(ep),'iv':b(iv),'app':b(AESGCM(k).encrypt(iv,gzip.compress(t.encode(),9),None))}
        n=V.replace('__TITEL__',ti).replace('__DATEN__',json.dumps(d))
        if n==t:print(z,'ist schon gesperrt');continue
        f.write_text(n,'utf-8');print(z,wie+',',f.stat().st_size//1024,'KB')
if __name__=='__main__':
    if '--passwort-neu' in sys.argv:passwort()
    if '--code-weg' in sys.argv:
        for c in sys.argv[sys.argv.index('--code-weg')+1:]:code_weg(c)
    sperren()
