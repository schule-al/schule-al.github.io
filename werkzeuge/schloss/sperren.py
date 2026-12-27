#!/usr/bin/env python3
"""Schloss für die Apps für Lehrpersonen (Liste: gesperrt.txt).

  python3 werkzeuge/schloss/sperren.py                 alle Apps der Liste sperren (braucht das Passwort NICHT)
  python3 werkzeuge/schloss/sperren.py --passwort-neu  neues Passwort setzen (Eingabe über AL_PASSWORT oder Tastatur)

Nach einem neuen Passwort müssen alle Apps frisch aus der Quelle gebaut und neu gesperrt werden.
schloss.json enthält nur den öffentlichen Schlüssel und den mit dem Passwort verschlüsselten geheimen Schlüssel."""
import base64,getpass,gzip,html,json,os,re,sys,unicodedata
from pathlib import Path
from cryptography.hazmat.primitives import hashes,serialization as ser
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
O=Path(__file__).resolve().parent;R=Path(os.environ.get('AL_WURZEL') or O.parents[1]);J=Path(os.environ.get('AL_SCHLOSS') or O/'schloss.json')
b=lambda x:base64.b64encode(x).decode();roh=lambda k:k.public_bytes(ser.Encoding.X962,ser.PublicFormat.UncompressedPoint)
MARKE='<script type="application/json" id="d">'
def neu():
    # Gross- und Kleinschreibung, Leerzeichen und Bindestriche sind egal (gleich wie in vorlage.html)
    p=re.sub(r'[\s_-]+','',unicodedata.normalize('NFC',os.environ.get('AL_PASSWORT') or getpass.getpass('Neues Passwort: ')).lower())
    if len(p)<10:sys.exit('Zu kurz: mindestens 10 Zeichen, am besten mehrere Wörter.')
    salz,iv,n=os.urandom(16),os.urandom(12),600000
    k=PBKDF2HMAC(hashes.SHA256(),32,salz,n).derive(p.encode());g=ec.generate_private_key(ec.SECP256R1())
    ge=AESGCM(k).encrypt(iv,g.private_bytes(ser.Encoding.DER,ser.PrivateFormat.PKCS8,ser.NoEncryption()),None)
    J.write_text(json.dumps({'salz':b(salz),'runden':n,'iv':b(iv),'geheim':b(ge),'oeffentlich':b(roh(g.public_key()))},indent=1)+'\n')
    print('Neues Schloss gespeichert.')
def sperren():
    if not J.exists():return print('Noch kein Passwort gesetzt (schloss.json fehlt): Die Apps bleiben offen.')
    s=json.loads(J.read_text());pub=ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(),base64.b64decode(s['oeffentlich']));kopf={k:s[k] for k in('salz','runden','iv','geheim')};alt=0
    for z in (O/'gesperrt.txt').read_text().split():
        f=R/z;t=f.read_text('utf-8')
        if MARKE in t:
            d=json.loads(t.split(MARKE)[1].split('</script>')[0]);ok=d['s']['salz']==s['salz'];alt+=not ok
            print(z,'ist schon gesperrt' if ok else 'ist noch mit dem ALTEN Passwort gesperrt: zuerst neu bauen');continue
        e=ec.generate_private_key(ec.SECP256R1());ep=roh(e.public_key());iv=os.urandom(12)
        k=HKDF(hashes.SHA256(),32,ep,b'al-schloss-1').derive(e.exchange(ec.ECDH(),pub))
        d={'s':kopf,'pub':b(ep),'iv':b(iv),'app':b(AESGCM(k).encrypt(iv,gzip.compress(t.encode(),9),None))}
        m=re.search(r'<title>(.*?)</title>',t,re.S);ti=html.escape(html.unescape(m[1].strip())) if m else f.stem
        f.write_text((O/'vorlage.html').read_text('utf-8').replace('__TITEL__',ti).replace('__DATEN__',json.dumps(d)),'utf-8');print(z,'gesperrt,',f.stat().st_size//1024,'KB')
    if alt:sys.exit(1)
if '--passwort-neu' in sys.argv:neu()
else:sperren()
