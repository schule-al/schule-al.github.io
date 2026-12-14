// Verschlüsselt die Schreibkarten (Texte, Bedingungen und Bilder) mit dem Passwort der Lehrperson.
// Eingabe (nur lokal, nicht auf GitHub): app/schreibkarten/karten.js, app/schreibkarten/bilder.js, Passwort aus
// der Umgebungsvariable SK_PASSWORT oder aus app/schreibkarten/passwort.txt.
// Ausgabe (darf auf GitHub): app/schreibkarten/karten-geschuetzt.js
// Verfahren: PBKDF2-SHA256 (250 000 Runden, zufälliges Salz) -> AES-256-GCM. Das Passwort steht nirgends in der Ausgabe.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const HIER = path.dirname(new URL(import.meta.url).pathname);
const ORDNER = path.join(HIER, '..', 'app', 'schreibkarten');
const pw = process.env.SK_PASSWORT || (fs.existsSync(path.join(ORDNER, 'passwort.txt')) ? fs.readFileSync(path.join(ORDNER, 'passwort.txt'), 'utf8').trim() : '');
if (!pw) { console.error('Kein Passwort (SK_PASSWORT oder app/schreibkarten/passwort.txt)'); process.exit(1); }

const fenster = { W: { daten: { lehrpersonen: {} } } };
const ctx = vm.createContext({ window: fenster });
vm.runInContext(fs.readFileSync(path.join(ORDNER, 'karten.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(ORDNER, 'bilder.js'), 'utf8'), ctx);
const inhalt = JSON.stringify({ karten: fenster.W.daten.schreibkarten, bilder: fenster.SCHREIBKARTEN_BILDER });

const c = globalThis.crypto.subtle, b64 = (u) => Buffer.from(u).toString('base64');
const salz = crypto.getRandomValues(new Uint8Array(16)), RUNDEN = 250000;
const basis = await c.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const schluessel = await c.deriveKey({ name: 'PBKDF2', salt: salz, iterations: RUNDEN, hash: 'SHA-256' }, basis, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const iv = crypto.getRandomValues(new Uint8Array(12)), iv2 = crypto.getRandomValues(new Uint8Array(12));
const daten = await c.encrypt({ name: 'AES-GCM', iv }, schluessel, new TextEncoder().encode(inhalt));
const pruef = await c.encrypt({ name: 'AES-GCM', iv: iv2 }, schluessel, new TextEncoder().encode('AL-Writer Schreibkarten'));
const aus = { v: 1, salz: b64(salz), runden: RUNDEN, iv: b64(iv), daten: b64(new Uint8Array(daten)), pruefIv: b64(iv2), pruef: b64(new Uint8Array(pruef)) };
fs.writeFileSync(path.join(ORDNER, 'karten-geschuetzt.js'),
  '/* Schreibkarten «45 Schreibideen» (© IQES online), verschlüsselt. Erst mit dem Passwort der Lehrperson lesbar. */\nwindow.SCHREIBKARTEN_GESCHUETZT = ' + JSON.stringify(aus) + ';\n');
console.log('karten-geschuetzt.js', Math.round(aus.daten.length / 1024), 'KB,', fenster.W.daten.schreibkarten.length, 'Karten');
