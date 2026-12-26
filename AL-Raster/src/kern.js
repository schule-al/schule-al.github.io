'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const STUFEN=['Kindergarten','1. Klasse','2. Klasse','3. Klasse','4. Klasse','5. Klasse','6. Klasse'];
const FAECHER=['Deutsch','Mathematik','Natur, Mensch, Gesellschaft','Englisch','Französisch','Bildnerisches Gestalten','Textiles und Technisches Gestalten','Musik','Bewegung und Sport','Medien und Informatik','Religionen, Kulturen, Ethik','Überfachliche Kompetenzen','Anderes'];
const ART={raster:'Kompetenzraster',ziele:'Lernziele'};
const TYP={basis:'Basiskompetenzen',erweitert:'Erweiterte Kompetenzen'};
const FARBE=[['rot','noch nicht erreicht','r'],['gelb','teilweise erreicht','y'],['gruen','erreicht','g']];
const FNAME={rot:'noch nicht erreicht',gelb:'teilweise erreicht',gruen:'erreicht'};
const STD={rot:'Das gelingt mir noch nicht.',gelb:'Das gelingt mir teilweise oder mit Hilfe.',gruen:'Das gelingt mir sicher und selbständig.'};
const OPT={selbst:'Spalte «Ich schätze mich ein»',lehr:'Spalte «Lehrperson»',aufg:'Spalte «Aufgabe»',lp:'Lehrplan-Code zeigen',bem:'Feld für Bemerkungen'};
const MAXK=40;

/* Auch fremde Dateien: nur bekannte Felder, nur Text, nur sichere Kennungen */
const okId=v=>typeof v==='string'&&/^[a-z0-9]{6,40}$/.test(v);
function clean(d,behalten){
  if(!d||typeof d!=='object'||!Array.isArray(d.zeilen))throw Error('kein Raster');
  const t=(v,n=2000)=>typeof v==='string'?v.slice(0,n):'',o=d.opt||{},ids=new Set();
  const z=d.zeilen.slice(0,300).filter(z=>z&&typeof z==='object').map(z=>{let id=okId(z.id)&&!ids.has(z.id)?z.id:uid();ids.add(id);
    return {id,typ:z.typ==='erweitert'?'erweitert':'basis',text:t(z.text),lp:t(z.lp,60),aufg:t(z.aufg,60),rot:t(z.rot),gelb:t(z.gelb),gruen:t(z.gruen)}});
  const k={n:0,e:{}},dk=d.klasse;
  if(dk&&typeof dk==='object'){k.n=Math.max(0,Math.min(MAXK,Math.floor(Number(dk.n))||0));
    for(let i=1;i<=k.n;i++){const e=dk.e?.[i];if(!e||typeof e!=='object')continue;const w={};for(const id of ids)if(Object.hasOwn(FNAME,e.w?.[id]))w[id]=e.w[id];k.e[i]={w,bem:t(e.bem)}}}
  const p=d.pruef;
  return {id:behalten&&okId(d.id)?d.id:uid(),art:d.art==='ziele'?'ziele':'raster',titel:t(d.titel,200),fach:FAECHER.includes(d.fach)?d.fach:'',stufe:STUFEN.includes(d.stufe)?d.stufe:'',thema:t(d.thema,200),autor:t(d.autor,80),quer:!!d.quer,
    opt:Object.fromEntries(Object.keys(OPT).map(k=>[k,!!o[k]])),geaendert:Number(d.geaendert)||Date.now(),pin:!!(behalten&&d.pin),weg:behalten?Number(d.weg)||0:0,zeilen:z,klasse:k,
    pruef:{n:Math.max(0,Math.min(30,Math.floor(Number(p?.n))||0)),pdf:okId(p?.pdf)?p.pdf:'',name:t(p?.name,200)}};
}
const zeile=(typ,text='')=>({id:uid(),typ,text,lp:'',aufg:'',rot:'',gelb:'',gruen:''});
const leer=z=>!['text','rot','gelb','gruen','lp','aufg'].some(k=>z[k].trim());
const aufgaben=z=>[...new Set((z.aufg.match(/\d+/g)||[]).map(Number))].filter(n=>n>0&&n<=30).sort((a,b)=>a-b);

/* Zeichen wie in KPAL: Kreuz, Welle, Haken. So bleibt es auch schwarzweiss lesbar. */
const sym=(f,x='')=>{const c={rot:['#B93A33','#fff','M8 8l8 8M16 8l-8 8'],gelb:['#C99700','#FFE9A3','M6.500 13c2-3.500 3.700-3.500 5.500-1s3.500 2.500 5.500-1'],gruen:['#2E7D50','#fff','M7 12.500l3.500 3.500L17 8.500']}[f];
 return `<svg class="sy ${x}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.500" fill="${c[1]}" stroke="${c[0]}" stroke-width="2"/><path d="${c[2]}" fill="none" stroke="${f==='gelb'?'#7A5A00':c[0]}" stroke-width="2.200" stroke-linecap="round"/></svg>`};
const symVoll=f=>{const c={rot:['#B93A33','M8 8l8 8M16 8l-8 8','#fff'],gelb:['#F2C230','M6.500 13c2-3.500 3.700-3.500 5.500-1s3.500 2.500 5.500-1','#3A2C00'],gruen:['#2E7D50','M7 12.500l3.500 3.500L17 8.500','#fff']}[f];
 return `<svg class="sy" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11.500" fill="${c[0]}"/><path d="${c[1]}" fill="none" stroke="${c[2]}" stroke-width="2.600" stroke-linecap="round"/></svg>`};

/* ---------- Formulierungshilfe (ohne KI) ---------- */
const VERBEN={Wissen:['nennen','beschreiben','aufzählen','zuordnen','erkennen'],Verstehen:['erklären','vergleichen','zusammenfassen','ordnen','unterscheiden'],Anwenden:['berechnen','anwenden','zeichnen','messen','vorführen'],Weiterdenken:['begründen','überprüfen','beurteilen','planen','entwickeln']};
const VAGE=/(?<!\p{L})(verstehen|wissen|kennen|lernen|begreifen|beherrschen)(?!\p{L})/iu;
const WERT=/(?<!\p{L})(gut|schön|toll|ordentlich|sinnvoll|angemessen)(?!\p{L})/iu;
function hinweise(r,art){
  const h=[],t=r.text.trim();if(!t)return h;
  if(!/^ich(?!\p{L})/iu.test(t))h.push('Beginnen Sie mit «Ich …», dann ist es in Kindersprache.');
  let m=t.match(VAGE);if(m)h.push(`«${m[1]}» sieht man nicht. Was tut das Kind, wenn es das kann? Wählen Sie unten ein Verb.`);
  if((t.match(/ und /g)||[]).length>1||(t.match(/ich kann/gi)||[]).length>1)h.push('Das sind wohl mehrere Ziele. Teilen Sie sie auf zwei Zeilen auf, dann lassen sie sich einzeln beurteilen.');
  if(t.split(/\s+/).length>20)h.push('Der Satz ist lang. Kürzer ist er für Kinder leichter zu lesen.');
  m=(t+' '+r.gruen).match(WERT);if(m)h.push(`Woran erkennt man «${m[1]}»? Schreiben Sie besser, was man sieht oder hört.`);
  if(art==='raster'){const f=FARBE.filter(([k])=>r[k].trim());
    if(f.length&&f.length<3)h.push('Bei dieser Zeile fehlt noch der Text für: '+FARBE.filter(([k])=>!r[k].trim()).map(x=>x[1]).join(', ')+'.');
    if(r.gelb.trim()&&(r.gelb.trim()===r.gruen.trim()||r.gelb.trim()===r.rot.trim()))h.push('Zwei Farben haben denselben Text.')}
  if(/ß/.test(t+r.rot+r.gelb+r.gruen))h.push('In der Schweiz schreibt man ss statt ß.');
  return h;
}
function mitVerb(t,v){t=t.trim();const cap=s=>s.replace(/\s+/g,' ');
  if(!t)return `Ich kann … ${v}.`;if(VAGE.test(t))return cap(t.replace(VAGE,v));
  const m=t.match(/^(.*\s)(\p{Ll}+(?:en|ern|eln))([.!]?)$/su);return m?cap(m[1]+v+(m[3]||'.')):cap(t.replace(/[.!]$/,'')+' '+v+'.');
}

/* ---------- Vorlagen: selbst geschrieben, zum Anpassen ---------- */
const B='basis',E='erweitert';
const VORLAGEN=[
['Deutsch','Einen Vortrag halten',[
 [B,'Ich kann laut und deutlich sprechen.','Man versteht mich nur in den vordersten Reihen.','Man versteht mich meistens im ganzen Zimmer.','Man versteht mich immer im ganzen Zimmer.'],
 [B,'Ich kann meinen Vortrag in Einleitung, Hauptteil und Schluss gliedern.','Die Reihenfolge ist noch durcheinander.','Zwei der drei Teile sind erkennbar.','Alle drei Teile sind klar erkennbar.'],
 [B,'Ich kann mit Stichwörtern frei erzählen.','Ich lese den ganzen Text ab.','Ich lese einzelne Teile ab.','Ich erzähle frei und schaue nur kurz auf die Stichwörter.'],
 [E,'Ich kann Fragen aus der Klasse beantworten.','Ich kann noch keine Fragen beantworten.','Ich beantworte einfache Fragen.','Ich beantworte Fragen und gebe Beispiele, die nicht im Vortrag vorkamen.'],
 [E,'Ich kann Bilder oder Gegenstände passend einsetzen.','Ich zeige nichts oder erkläre es nicht.','Ich zeige etwas und erkläre es teilweise.','Was ich zeige, hilft, den Inhalt zu verstehen.']]],
['Deutsch','Eine Geschichte schreiben',[
 [B,'Ich kann eine Geschichte mit Anfang, Mitte und Schluss schreiben.','Ein Teil fehlt noch.','Alle Teile sind da, einer ist sehr kurz.','Alle Teile sind da und hängen zusammen.'],
 [B,'Ich kann Satzanfänge abwechseln.','Fast alle Sätze beginnen gleich.','Einige Sätze beginnen verschieden.','Die meisten Sätze beginnen verschieden.'],
 [B,'Ich kann Sätze mit Grossbuchstaben und Satzzeichen begrenzen.','Oft fehlen Grossbuchstabe oder Punkt.','Bei den meisten Sätzen stimmt beides.','Bei fast allen Sätzen stimmt beides.'],
 [E,'Ich kann direkte Rede einbauen.','Meine Figuren sprechen noch nicht.','Sie sprechen, die Satzzeichen stimmen teilweise.','Sie sprechen und die Satzzeichen stimmen.'],
 [E,'Ich kann Gefühle zeigen, ohne sie nur zu nennen.','Ich nenne Gefühle nicht.','Ich nenne Gefühle mit einem Wort.','Man merkt sie daran, was die Figur tut oder denkt.']]],
['Deutsch','Einen Text lesen',[
 [B,'Ich kann wichtige Informationen im Text finden.','Ich finde sie nur mit Hilfe.','Ich finde einen Teil davon.','Ich finde sie selbst und zeige die Stelle.'],
 [B,'Ich kann den Text in eigenen Worten zusammenfassen.','Ich schreibe Sätze aus dem Text ab.','Ich nehme zum Teil eigene Worte.','Ich fasse das Wichtigste in eigenen Worten zusammen.'],
 [E,'Ich kann Dinge herauslesen, die nicht direkt im Text stehen.','Ich beachte nur, was dasteht.','Ich vermute etwas, kann es aber nicht begründen.','Ich vermute etwas und begründe es mit dem Text.']]],
['Mathematik','Schriftlich rechnen',[
 [B,'Ich kann Zahlen stellengerecht untereinander schreiben.','Die Stellen stimmen oft nicht.','Die Stellen stimmen meistens.','Die Stellen stimmen immer.'],
 [B,'Ich kann ein schriftliches Verfahren richtig ausführen.','Ich brauche dabei noch Hilfe.','Ich rechne ohne Übertrag sicher, mit Übertrag noch nicht.','Ich rechne auch mit Übertrag sicher.'],
 [B,'Ich kann mein Ergebnis mit einer Überschlagsrechnung überprüfen.','Ich überprüfe noch nicht.','Ich überprüfe, wenn mich jemand daran erinnert.','Ich überprüfe von mir aus.'],
 [E,'Ich kann Fehler in einer Rechnung finden und erklären.','Ich finde den Fehler nicht.','Ich finde den Fehler.','Ich finde den Fehler und erkläre, wie er entstanden ist.']]],
['Mathematik','Sachaufgaben lösen',[
 [B,'Ich kann einer Aufgabe die wichtigen Angaben entnehmen.','Ich weiss nicht, welche Angaben ich brauche.','Ich finde einen Teil der Angaben.','Ich finde alle Angaben, die ich brauche.'],
 [B,'Ich kann eine passende Rechnung aufschreiben.','Meine Rechnung passt noch nicht zur Aufgabe.','Ich finde die Rechnung mit einem Tipp.','Ich finde die Rechnung selbst.'],
 [B,'Ich kann mit einem Antwortsatz und der richtigen Einheit antworten.','Es steht nur eine Zahl da.','Der Satz oder die Einheit fehlt.','Satz und Einheit stimmen.'],
 [E,'Ich kann meinen Lösungsweg erklären.','Ich kann ihn noch nicht erklären.','Ich zähle meine Schritte auf.','Ich begründe, warum mein Weg funktioniert.'],
 [E,'Ich kann einen zweiten Lösungsweg finden.','Ich finde keinen zweiten Weg.','Ich beginne einen zweiten Weg.','Ich löse die Aufgabe auf zwei Arten und vergleiche sie.']]],
['Natur, Mensch, Gesellschaft','Forschen und experimentieren',[
 [B,'Ich kann vor dem Versuch eine Vermutung aufschreiben.','Ich habe keine Vermutung.','Ich habe eine Vermutung ohne Begründung.','Ich habe eine Vermutung und begründe sie.'],
 [B,'Ich kann einen Versuch nach Anleitung durchführen.','Ich brauche Hilfe bei den meisten Schritten.','Ich brauche Hilfe bei einzelnen Schritten.','Ich führe alle Schritte selbst aus.'],
 [B,'Ich kann meine Beobachtungen festhalten.','Es fehlt noch viel.','Ich schreibe oder zeichne das Wichtigste auf.','Ich schreibe und zeichne genau und beschrifte alles.'],
 [E,'Ich kann mein Ergebnis mit der Vermutung vergleichen.','Ich vergleiche noch nicht.','Ich sage, ob die Vermutung stimmt.','Ich erkläre, warum sie stimmt oder nicht stimmt.'],
 [E,'Ich kann einen eigenen Versuch planen.','Ich habe noch keine Idee.','Ich habe eine Idee, der Plan ist unvollständig.','Mein Plan ist so klar, dass andere ihn ausführen können.']]],
['Englisch','Miteinander sprechen',[
 [B,'Ich kann mich auf Englisch vorstellen.','Ich sage einzelne Wörter.','Ich sage einfache Sätze mit Hilfe.','Ich sage einfache Sätze ohne Hilfe.'],
 [B,'Ich kann einfache Fragen stellen und beantworten.','Ich antworte mit Gesten oder auf Deutsch.','Ich antworte mit einzelnen Wörtern.','Ich frage und antworte in kurzen Sätzen.'],
 [E,'Ich kann ein Gespräch am Laufen halten.','Das Gespräch stockt schnell.','Ich stelle ab und zu eine Rückfrage.','Ich stelle passende Rückfragen und reagiere auf Antworten.']]],
['Bildnerisches Gestalten','Ein Bild gestalten',[
 [B,'Ich kann das Blatt ganz nutzen.','Grosse Teile sind zufällig leer.','Das meiste ist gestaltet.','Das ganze Blatt ist bewusst gestaltet.'],
 [B,'Ich kann die geübte Technik anwenden.','Ich wende sie noch nicht an.','Ich wende sie an einigen Stellen an.','Ich wende sie im ganzen Bild an.'],
 [E,'Ich kann eine eigene Idee umsetzen.','Mein Bild gleicht dem Beispiel stark.','Ich habe das Beispiel in einzelnen Teilen verändert.','Meine eigene Idee ist deutlich erkennbar und ich kann sie erklären.']]],
['Textiles und Technisches Gestalten','Ein Werkstück herstellen',[
 [B,'Ich kann Werkzeuge sicher benutzen.','Ich brauche dabei Begleitung.','Ich halte die meisten Regeln ein.','Ich halte alle Regeln ein.'],
 [B,'Ich kann nach einem Plan arbeiten.','Ich brauche für die Schritte Hilfe.','Ich folge dem Plan mit einzelnen Rückfragen.','Ich folge dem Plan selbständig.'],
 [B,'Ich kann genau messen und zuschneiden.','Die Teile passen noch nicht zusammen.','Die Teile passen nach dem Nacharbeiten.','Die Teile passen auf Anhieb.'],
 [E,'Ich kann mein Werkstück verbessern.','Ich sehe noch nicht, was besser ginge.','Ich nenne, was besser ginge.','Ich verbessere es und erkläre, was sich geändert hat.']]],
['Bewegung und Sport','Im Team spielen',[
 [B,'Ich kann die Spielregeln einhalten.','Ich muss oft daran erinnert werden.','Ich halte die meisten Regeln ein.','Ich halte die Regeln ein, auch wenn niemand zuschaut.'],
 [B,'Ich kann einen Ball gezielt zuspielen.','Mein Zuspiel kommt selten an.','Es kommt im Stehen meistens an.','Es kommt auch im Laufen meistens an.'],
 [E,'Ich kann mich im Spiel so bewegen, dass man mir zuspielen kann.','Ich bleibe meistens stehen.','Ich bewege mich, bin aber oft verdeckt.','Ich suche freie Plätze und bin anspielbar.']]],
['Medien und Informatik','Eine Präsentation am Computer gestalten',[
 [B,'Ich kann meine Datei speichern und wiederfinden.','Ich brauche dabei Hilfe.','Es gelingt mir meistens.','Es gelingt mir immer und der Dateiname passt.'],
 [B,'Ich kann Folien mit Text und Bild gestalten.','Ich brauche Hilfe beim Einfügen.','Es ist alles da, aber schlecht lesbar.','Alles ist auch von hinten im Zimmer lesbar.'],
 [B,'Ich kann angeben, woher meine Bilder stammen.','Ich gebe keine Quellen an.','Ich gebe einen Teil der Quellen an.','Ich gebe alle Quellen an.'],
 [E,'Ich kann auf das Wichtige kürzen.','Auf den Folien stehen ganze Texte.','Es stehen teils Stichwörter da.','Es stehen nur Stichwörter da und ich erzähle den Rest.']]],
['Überfachliche Kompetenzen','In der Gruppe arbeiten',[
 [B,'Ich kann anderen zuhören, ohne zu unterbrechen.','Ich unterbreche oft.','Ich unterbreche ab und zu.','Ich lasse andere ausreden.'],
 [B,'Ich kann meinen Teil der Arbeit erledigen.','Mein Teil ist nicht fertig.','Mein Teil ist mit Erinnerung fertig.','Mein Teil ist von mir aus rechtzeitig fertig.'],
 [E,'Ich kann bei Uneinigkeit eine Lösung vorschlagen.','Ich ziehe mich zurück oder beharre auf meiner Idee.','Ich lasse mich auf den Vorschlag anderer ein.','Ich mache selbst einen Vorschlag, der für alle passt.']]],
['Überfachliche Kompetenzen','Selbständig arbeiten',[
 [B,'Ich kann mein Material bereitlegen.','Es fehlt oft etwas.','Es fehlt selten etwas.','Ich habe immer alles bereit.'],
 [B,'Ich kann eine Arbeitsphase lang an meiner Aufgabe bleiben.','Ich lasse mich schnell ablenken.','Ich finde nach einer Ablenkung zurück.','Ich bleibe die ganze Zeit dran.'],
 [E,'Ich kann meine Arbeit selbst planen und einteilen.','Ich brauche einen fertigen Plan.','Ich plane mit Hilfe.','Ich plane selbst und passe den Plan an, wenn es nötig ist.']]]
];
