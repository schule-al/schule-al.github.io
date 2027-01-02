/* AL-Mindmap – Vorlagen */
const NF = ['#ffe680', '#ffc9d6', '#bfe3ff', '#c9f0c4', '#ffd3a3', '#ddd0ff'];   // Haftnotizen
function mind(layout, baum) {
  const l = [{ id: 'meta', t: 'm', typ: 'mind', layout }]; let n = 0, haupt = 0;
  const geh = ([text, ...rest], p, o) => {
    const id = p ? 'n' + ++n : 'root', f = { id, t: 'n', text, o }; let sym = rest.find(r => typeof r === 'string'), kids = rest.find(Array.isArray) || [];
    if (p) f.p = p; if (sym) f.ic = sym; if (p === 'root') { f.col = PAL[haupt % 10]; f.side = haupt < Math.ceil(baum[baum.length - 1].length / 2) ? 'r' : 'l'; haupt++; }
    l.push(f); kids.forEach((k, i) => geh(typeof k === 'string' ? [k] : k, id, i + 1));
  };
  geh(baum, null, 0); return l;
}
let vz = 0;
const F = (id, k, x, y, w, h, text = '', m = {}) => ({ id, t: 's', k, x, y, w, h, text, z: ++vz, ...m });
const V = (id, a, b, m = {}) => ({ id, t: 'c', a: { id: a }, b: { id: b }, st: 'winkel', z: ++vz, ...m });
const T = (id, x, y, w, h, text, fs = 18, m = {}) => F(id, 'text', x, y, w, h, text, { fs, ...m });
const G = (id, ic, x, y, s, col) => ({ id, t: 'g', ic, x, y, w: s, h: s, col, z: ++vz });
const board = (typ, l, m = {}) => [{ id: 'meta', t: 'm', typ, bg: typ === 'info' ? 'leer' : 'punkte', ...m }, ...l];
const spalten = (n, b, h, titel, farben) => titel.flatMap((t, i) => [F('sp' + i, 'rund', i * (b + 24), 0, b, h, '', { fill: mix(farben[i], '#ffffff', .88), stroke: mix(farben[i], '#ffffff', .4) }), F('st' + i, 'rund', i * (b + 24) + 14, 14, b - 28, 48, t, { fill: farben[i], stroke: 'none', fs: 18 })]);
const decke = (F0, W, H) => board('white', [...F0.map(([x, y, w, h], i) => F('p' + i, 'rechteck', x, y, w, h, '', { fill: ['#e3edff', '#fbe1eb', '#dcf5ea', '#fff6c9', '#efe7ff'][i], stroke: PAL[[0, 7, 2, 4, 8][i]] })),
  ...F0.map(([x, y, w, h], i) => T('n' + i, x + 20, y ? y + h - 50 : 14, 200, 36, 'Kind ' + (i + 1), 20)), F('mi', 'rund', W / 2 - 190, H / 2 - 105, 380, 210, 'Das finden wir gemeinsam', { fill: '#ffffff', stroke: '#231c33', fs: 20 })]);

const VORLAGEN = {
  mind: [
    { name: 'Klassisch', info: 'Thema in der Mitte, Äste nach links und rechts', f: () => mind('klassisch', ['Mein Thema', ['Ast 1', 'Ast 2', 'Ast 3', 'Ast 4']]) },
    { name: 'Baum', info: 'Von oben nach unten, zum Ordnen und Gliedern', f: () => mind('baum', ['Oberbegriff', [['Gruppe 1', ['Beispiel', 'Beispiel']], ['Gruppe 2', ['Beispiel', 'Beispiel']], ['Gruppe 3', ['Beispiel', 'Beispiel']]]]) },
    { name: 'Zeitstrahl', info: 'Was war zuerst, was kam danach?', f: () => mind('zeit', ['Start', [['Zuerst', ['Was passiert?']], ['Dann', ['Was passiert?']], ['Danach', ['Was passiert?']], ['Zum Schluss', ['Was passiert?']]]]) },
    { name: 'Fischgrät', info: 'Ursachen für ein Problem suchen', f: () => mind('fisch', ['Problem', [['Menschen', ['Ursache']], ['Material', ['Ursache']], ['Ort', ['Ursache']], ['Zeit', ['Ursache']]]]) },
    { name: 'Vortrag planen', info: 'Mit Einleitung, Hauptteil und Schluss', f: () => mind('klassisch', ['Mein Vortrag', [['Einleitung', 'flag', ['Begrüssung', 'Warum dieses Thema?', 'Spannender Einstieg']], ['Hauptteil', 'book-open', ['Punkt 1', 'Punkt 2', 'Punkt 3']], ['Schluss', 'circle-check', ['Das Wichtigste', 'Fragen', 'Danke']], ['Material', 'camera', ['Bilder', 'Gegenstände', 'Quellen']]]]) },
    { name: 'Buch vorstellen', info: 'Figuren, Handlung, eigene Meinung', f: () => mind('klassisch', ['Buchtitel', [['Figuren', 'users', ['Hauptfigur', 'Nebenfiguren']], ['Handlung', 'map', ['Anfang', 'Höhepunkt', 'Ende']], ['Ort und Zeit', 'clock', ['Wo?', 'Wann?']], ['Meine Meinung', 'star', ['Gefällt mir', 'Gefällt mir nicht']]]]) },
    { name: 'W-Fragen', info: 'Einen Text oder ein Ereignis erschliessen', f: () => mind('klassisch', ['Ereignis', [['Wer?', 'users'], ['Was?', 'search'], ['Wann?', 'clock'], ['Wo?', 'map-pin'], ['Wie?', 'wrench'], ['Warum?', 'lightbulb']]]) },
    { name: 'Geschichte planen', info: 'Von der Idee zum Ende', f: () => mind('zeit', ['Titel', [['Anfang', 'flag', ['Wer?', 'Wo und wann?']], ['Problem', 'triangle-alert', ['Was geschieht?']], ['Höhepunkt', 'mountain', ['Wie wird es spannend?']], ['Lösung', 'key', ['Wie geht es aus?']]]]) },
    { name: 'Stammbaum', info: 'Eine Familie, echt oder erfunden', f: () => mind('baum', ['Grosseltern', [['Kind 1', ['Enkelkind', 'Enkelkind']], ['Kind 2', ['Enkelkind']], ['Kind 3', ['Enkelkind', 'Enkelkind']]]]) },
    { name: 'Sachthema erforschen', info: 'Vom Vorwissen zu den Erkenntnissen', f: () => mind('klassisch', ['Unser Thema', [['Das weiss ich schon', 'brain', ['Vorwissen', 'Vermutung']], ['Meine Fragen', 'circle-help', ['Frage 1', 'Frage 2', 'Frage 3']], ['Quellen', 'book-open', ['Buch', 'Internetseite', 'Person fragen']], ['Das habe ich herausgefunden', 'search', ['Antwort 1', 'Antwort 2', 'Antwort 3']], ['Neue Wörter', 'star', ['Begriff und Erklärung']], ['Das zeige ich', 'camera', ['Bilder', 'Plakat oder Vortrag']]]]) },
    { name: 'Tier erforschen', info: 'Aussehen, Lebensraum, Nahrung und mehr', f: () => mind('klassisch', ['Name des Tieres', [['Aussehen', 'paw-print', ['Grösse und Gewicht', 'Fell, Federn oder Haut', 'Besondere Merkmale']], ['Lebensraum', 'map', ['Wo lebt es?', 'Bau oder Nest']], ['Nahrung', 'utensils', ['Was frisst es?', 'Wie kommt es daran?']], ['Feinde und Schutz', 'triangle-alert', ['Natürliche Feinde', 'So schützt es sich', 'Ist es bedroht?']], ['Fortpflanzung', 'heart', ['Paarung', 'Jungtiere']], ['Erstaunliches', 'lightbulb', ['Wusstest du, dass ...?']]]]) },
    { name: 'Wortfeld', info: 'Wörter mit ähnlicher Bedeutung, Beispiel «gehen»', f: () => mind('klassisch', ['gehen', [['schnell', 'zap', ['rennen', 'eilen', 'sausen']], ['langsam', 'clock', ['schlendern', 'bummeln', 'trödeln']], ['leise', 'moon', ['schleichen', 'huschen']], ['mühsam', 'mountain', ['humpeln', 'stapfen', 'sich schleppen']]]]) },
    { name: 'Wortfamilie', info: 'Wörter mit gleichem Stamm, Beispiel «fahren»', f: () => mind('klassisch', ['fahren', [['Nomen', ['die Fahrt', 'der Fahrer', 'das Fahrrad', 'das Gefährt']], ['Verben', ['abfahren', 'erfahren', 'überfahren']], ['Adjektive', ['fahrbar', 'erfahren']], ['Zusammengesetzte Wörter', ['die Fahrkarte', 'der Fahrplan']]]]) },
    { name: 'Lernplan', info: 'Für eine Prüfung: Was kann ich, was übe ich wann?', f: () => mind('klassisch', ['Meine Prüfung', [['Das kann ich schon', 'circle-check', ['Lernziel']], ['Das muss ich noch üben', 'target', ['Lernziel', 'Lernziel']], ['So übe ich', 'pencil', ['Aufgaben lösen', 'Jemandem erklären', 'Mich abfragen lassen']], ['Dann übe ich', 'calendar', ['Montag:', 'Mittwoch:', 'Freitag:']], ['Das muss ich fragen', 'circle-help', ['Frage']]]]) }
  ],
  dia: [
    { name: 'Leer', info: 'Beginne mit einer leeren Fläche', f: () => board('dia', []) },
    { name: 'Flussdiagramm', info: 'Ein Ablauf mit Entscheidung', f: () => board('dia', [
      F('f1', 'oval', 200, 0, 200, 64, 'Start', { fill: '#16935f', stroke: 'none' }), F('f2', 'rund', 200, 124, 200, 74, 'Erster Schritt', { fill: '#e3edff', stroke: '#2f6fdf' }),
      F('f3', 'raute', 180, 258, 240, 150, 'Hat es geklappt?', { fill: '#fff6c9', stroke: '#f2b705' }), F('f4', 'rund', 500, 296, 190, 74, 'Nochmals versuchen', { fill: '#ffe3e3', stroke: '#e2373f' }), F('f5', 'oval', 200, 478, 200, 64, 'Ende', { fill: '#231c33', stroke: 'none' }),
      V('c1', 'f1', 'f2'), V('c2', 'f2', 'f3'), V('c3', 'f3', 'f5', { text: 'Ja' }), V('c4', 'f3', 'f4', { text: 'Nein' }), V('c5', 'f4', 'f2', { sa: 'n', sb: 'e' })]) },
    { name: 'Venn mit 2 Kreisen', info: 'Gemeinsamkeiten und Unterschiede', f: () => board('dia', [
      F('k1', 'kreis', 0, 60, 460, 460, '', { fill: '#2f6fdf', stroke: '#2f6fdf', op: .22 }), F('k2', 'kreis', 300, 60, 460, 460, '', { fill: '#f29d12', stroke: '#f29d12', op: .25 }),
      T('t1', 60, 0, 280, 40, 'Thema A', 24, { al: 'middle' }), T('t2', 420, 0, 280, 40, 'Thema B', 24, { al: 'middle' }), T('t3', 50, 270, 230, 32, 'nur A', 18, { al: 'middle' }), T('t4', 480, 270, 230, 32, 'nur B', 18, { al: 'middle' }), T('t5', 310, 270, 140, 32, 'beide', 18, { al: 'middle' })]) },
    { name: 'Venn mit 3 Kreisen', info: 'Drei Dinge vergleichen', f: () => board('dia', [
      F('k1', 'kreis', 150, 50, 400, 400, '', { fill: '#2f6fdf', stroke: '#2f6fdf', op: .22 }), F('k2', 'kreis', 0, 300, 400, 400, '', { fill: '#16935f', stroke: '#16935f', op: .22 }), F('k3', 'kreis', 300, 300, 400, 400, '', { fill: '#e2477a', stroke: '#e2477a', op: .22 }),
      T('t1', 225, 0, 250, 40, 'Thema A', 24, { al: 'middle' }), T('t2', 40, 712, 250, 40, 'Thema B', 24, { al: 'middle' }), T('t3', 410, 712, 250, 40, 'Thema C', 24, { al: 'middle' }), T('t4', 290, 424, 120, 32, 'alle', 18, { al: 'middle' })]) },
    { name: 'Kreislauf', info: 'Etwas, das immer wieder von vorne beginnt', f: () => board('dia', [
      ...[[260, 0], [520, 200], [260, 400], [0, 200]].map(([x, y], i) => F('k' + i, 'kreis', x, y, 180, 120, (i + 1) + '. Schritt', { fill: [PAL[0], PAL[2], PAL[5], PAL[7]][i], stroke: 'none' })),
      V('c0', 'k0', 'k1', { st: 'bogen', sa: 'e', sb: 'n', lw: 4 }), V('c1', 'k1', 'k2', { st: 'bogen', sa: 's', sb: 'e', lw: 4 }), V('c2', 'k2', 'k3', { st: 'bogen', sa: 'w', sb: 's', lw: 4 }), V('c3', 'k3', 'k0', { st: 'bogen', sa: 'n', sb: 'w', lw: 4 })]) },
    { name: 'Ursache und Folge', info: 'Was führt wozu?', f: () => board('dia', [
      ...[0, 1, 2].map(i => F('u' + i, 'rund', 0, i * 110, 220, 80, 'Ursache ' + (i + 1), { fill: '#ffe7c2', stroke: '#f29d12' })), F('m', 'kreis', 330, 70, 220, 160, 'Ereignis', { fill: '#1f4fa6', stroke: 'none', fs: 22 }), ...[0, 1, 2].map(i => F('w' + i, 'rund', 660, i * 110, 220, 80, 'Folge ' + (i + 1), { fill: '#dcf5ea', stroke: '#16935f' })),
      ...[0, 1, 2].flatMap(i => [V('a' + i, 'u' + i, 'm', { st: 'bogen' }), V('b' + i, 'm', 'w' + i, { st: 'bogen' })])]) },
    { name: 'Pro und Kontra', info: 'Argumente abwägen', f: () => board('dia', [F('fr', 'rund', 60, 0, 640, 80, 'Soll man ...?', { fill: '#1f4fa6', stroke: 'none', fs: 26 }), ...[['p', 0, 'Dafür', PAL[2], '#dcf5ea'], ['k', 400, 'Dagegen', PAL[6], '#ffe3e3']].flatMap(([k, x, t, c, h]) => [F(k + 't', 'rund', x, 120, 360, 56, t, { fill: c, stroke: 'none', fs: 22 }), ...[0, 1, 2].map(i => F(k + i, 'rund', x, 196 + i * 92, 360, 76, 'Argument ' + (i + 1), { fill: h, stroke: c }))]), F('m', 'rund', 60, 500, 640, 80, 'Meine Meinung', { fill: '#fff6c9', stroke: '#f2b705', fs: 20 })]) },
    { name: 'Vergleichstabelle', info: 'Drei Dinge nach Merkmalen vergleichen', f: () => board('dia', [
      F('e', 'rechteck', 0, 0, 200, 70, 'Merkmal', { fill: '#231c33', stroke: '#231c33' }), ...['Ding A', 'Ding B', 'Ding C'].map((t, i) => F('k' + i, 'rechteck', 200 + i * 240, 0, 240, 70, t, { fill: PAL[[0, 2, 5][i]], stroke: '#231c33', fs: 22 })),
      ...[0, 1, 2, 3, 4].flatMap(r => [F('m' + r, 'rechteck', 0, 70 + r * 90, 200, 90, 'Merkmal ' + (r + 1), { fill: '#ebe9f0' }), ...[0, 1, 2].map(i => F('z' + r + i, 'rechteck', 200 + i * 240, 70 + r * 90, 240, 90, '', { fill: ['#e3edff', '#dcf5ea', '#ffe7c2'][i] }))]),
      F('f', 'rund', 0, 550, 920, 80, 'Das fällt uns auf:', { fill: '#fff6c9', stroke: '#f2b705' })]) },
    { name: 'Nahrungskette', info: 'Wer wird von wem gefressen?', f: () => board('dia', [
      F('s', 'kreis', 20, 0, 130, 130, 'Sonne', { fill: '#ffd23f', stroke: '#f29d12' }),
      ...[['Gras', 'Pflanze', 2], ['Heuschrecke', 'Pflanzenfresser', 3], ['Frosch', 'Fleischfresser', 5], ['Ringelnatter', 'Fleischfresser', 7], ['Mäusebussard', 'Endglied', 6]].flatMap(([t, a, c], i) => [F('k' + i, 'rund', i * 250, 200, 180, 90, t, { fill: PAL[c], stroke: 'none', fs: 20 }), T('a' + i, i * 250 - 10, 302, 200, 30, a, 16, { al: 'middle', tc: '#6b6380' })]),
      V('c', 's', 'k0', { st: 'gerade', dash: 1, col: '#f29d12' }), ...[0, 1, 2, 3].map(i => V('c' + i, 'k' + i, 'k' + (i + 1), { st: 'gerade', lw: 4 })),
      T('l', 250, 40, 760, 36, 'Der Pfeil bedeutet: «wird gefressen von»', 20, { tc: '#6b6380' })]) },
    { name: 'Nahrungsnetz', info: 'Mehrere Nahrungsketten hängen zusammen', f: () => board('dia', [
      ...[['g', 'Gräser', 130, 460, 2], ['e', 'Eicheln', 610, 460, 2], ['h', 'Heuschrecke', 0, 250, 3], ['m', 'Maus', 370, 250, 3], ['i', 'Eichhörnchen', 740, 250, 3], ['f', 'Frosch', 0, 40, 5], ['b', 'Mäusebussard', 247, 40, 6], ['u', 'Fuchs', 493, 40, 6], ['r', 'Baummarder', 740, 40, 6]].map(([k, t, x, y, c]) => F(k, 'rund', x, y, 180, 76, t, { fill: PAL[c], stroke: 'none' })),
      ...['gh', 'gm', 'em', 'ei', 'hf', 'mb', 'mu', 'ir'].map(p => V('c' + p, p[0], p[1], { st: 'gerade' })), V('cfb', 'f', 'b', { st: 'gerade' }),
      T('l', 130, 570, 660, 34, 'Der Pfeil bedeutet: «wird gefressen von»', 20, { al: 'middle', tc: '#6b6380' })]) },
    { name: 'Spannungsbogen', info: 'Wie spannend ist welche Stelle?', f: () => board('dia', [
      { id: 'ay', t: 'c', a: { x: 0, y: 520 }, b: { x: 0, y: 0 }, st: 'gerade', lw: 4, z: ++vz }, { id: 'ax', t: 'c', a: { x: 0, y: 520 }, b: { x: 1080, y: 520 }, st: 'gerade', lw: 4, z: ++vz }, T('ty', 16, -12, 160, 32, 'Spannung', 20), T('tx', 930, 532, 150, 32, 'Verlauf', 20, { al: 'end' }),
      { id: 'p', t: 'p', col: '#e2373f', lw: 7, z: ++vz, pts: Array.from({ length: 51 }, (_, i) => { const u = i / 50, h = u < .7 ? 40 + 380 * Math.pow(u / .7, 1.7) : 420 - 320 * (1 - Math.cos((u - .7) / .3 * Math.PI)) / 2; return [Math.round(30 + u * 1000), Math.round(500 - h)]; }).flat() },
      ...[['Einleitung', 20, 330, 0], ['Etwas passiert', 210, 230, 1], ['Es wird schwieriger', 400, 110, 5], ['Höhepunkt', 640, -40, 6], ['Schluss', 940, 170, 2]].map(([t, x, y, c], i) => F('k' + i, 'rund', x, y, 170, 84, t, { fill: mix(PAL[c], '#ffffff', .86), stroke: PAL[c] }))]) }
  ],
  white: [
    { name: 'Leer', info: 'Zeichnen, schreiben, Zettel kleben', f: () => board('white', []) },
    { name: 'Ideen sammeln', info: 'Eine Frage und viele Haftnotizen', f: () => board('white', [F('fr', 'rund', 140, 0, 520, 80, 'Unsere Frage', { fill: '#1f4fa6', stroke: 'none', fs: 26 }), ...Array.from({ length: 8 }, (_, i) => F('z' + i, 'notiz', (i % 4) * 206, 130 + Math.floor(i / 4) * 186, 180, 160, '', { fill: NF[i % 6], stroke: 'none' }))]) },
    { name: 'Platzdeckchen', info: 'Zuerst denkt jedes Kind für sich, dann gemeinsam', f: () => board('white', [
      F('p0', 'rechteck', 0, 0, 480, 320, '', { fill: '#e3edff', stroke: '#2f6fdf' }), F('p1', 'rechteck', 480, 0, 480, 320, '', { fill: '#fbe1eb', stroke: '#e2477a' }), F('p2', 'rechteck', 0, 320, 480, 320, '', { fill: '#dcf5ea', stroke: '#16935f' }), F('p3', 'rechteck', 480, 320, 480, 320, '', { fill: '#fff6c9', stroke: '#f2b705' }),
      ...[[20, 14, 'Kind 1'], [500, 14, 'Kind 2'], [20, 586, 'Kind 3'], [500, 586, 'Kind 4']].map(([x, y, t], i) => T('n' + i, x, y, 200, 36, t, 20)), F('mi', 'rund', 300, 210, 360, 220, 'Das finden wir gemeinsam', { fill: '#ffffff', stroke: '#231c33', fs: 20 })]) },
    { name: 'Aufgaben planen', info: 'Zu tun, in Arbeit, fertig', f: () => board('white', [...spalten(3, 280, 520, ['Zu tun', 'In Arbeit', 'Fertig'], [PAL[6], PAL[5], PAL[2]]), ...[0, 1].map(i => F('z' + i, 'notiz', 20, 82 + i * 116, 240, 96, 'Aufgabe ' + (i + 1), { fill: NF[0], stroke: 'none' }))]) },
    { name: 'Vorwissen', info: 'Weiss ich, will ich wissen, habe ich gelernt', f: () => board('white', spalten(3, 290, 480, ['Das weiss ich', 'Das will ich wissen', 'Das habe ich gelernt'], [PAL[0], PAL[8], PAL[1]])) },
    { name: 'Rückblick', info: 'Gut, schwierig, nächstes Mal', f: () => board('white', spalten(3, 280, 480, ['Das lief gut', 'Das war schwierig', 'Nächstes Mal'], [PAL[2], PAL[6], PAL[0]])) },
    { name: 'Experiment', info: 'Vermuten, beobachten, erklären', f: () => board('white', [F('fr', 'rund', 0, 0, 920, 76, 'Unsere Forscherfrage', { fill: '#0e7c70', stroke: 'none', fs: 26 }), ...[['Das vermuten wir', PAL[8]], ['Das brauchen wir', PAL[5]], ['So gehen wir vor', PAL[0]], ['Das beobachten wir', PAL[2]], ['So erklären wir es', PAL[7]], ['Skizze', PAL[10]]].flatMap(([t, c], i) => { const x = i % 3 * 310, y = 100 + Math.floor(i / 3) * 290; return [F('b' + i, 'rund', x, y, 300, 276, '', { fill: mix(c, '#ffffff', .9), stroke: mix(c, '#ffffff', .4) }), F('t' + i, 'rund', x + 12, y + 12, 276, 46, t, { fill: c, stroke: 'none', fs: 18 })]; })]) },
    { name: 'Klassenrat', info: 'Lob, Anliegen, Lösungen, Abmachungen', f: () => board('white', [
      ...[['Leitung:', 0], ['Protokoll:', 1], ['Zeit:', 2]].map(([t, i]) => F('r' + i, 'rund', i * 397, -84, 374, 60, t, { fill: '#ffffff', stroke: '#6b6380', al: 'start' })), ...spalten(4, 274, 480, ['Das war gut', 'Anliegen', 'Mögliche Lösungen', 'Das machen wir ab'], [PAL[2], PAL[6], PAL[5], PAL[0]]),
      ...[0, 1, 2, 3].map(i => F('z' + i, 'notiz', i * 298 + 57, 86, 160, 130, '', { fill: NF[[3, 1, 4, 2][i]], stroke: 'none' }))]) },
    { name: 'Projekt planen', info: 'Ziel, Rollen, Material, Schritte und Termine', f: () => board('white', [
      F('z', 'rund', 0, 0, 1000, 84, 'Unser Ziel:', { fill: '#1f4fa6', stroke: 'none', fs: 26 }),
      ...[['Wer macht was?', 0, 108, 488, 250, 8], ['Das brauchen wir', 512, 108, 488, 250, 5], ['Schritte und Termine', 0, 382, 1000, 250, 1]].flatMap(([t, x, y, w, h, c], i) => [F('b' + i, 'rund', x, y, w, h, '', { fill: mix(PAL[c], '#ffffff', .9), stroke: mix(PAL[c], '#ffffff', .4) }), F('t' + i, 'rund', x + 12, y + 12, 260, 46, t, { fill: PAL[c], stroke: 'none' })]),
      ...[0, 1, 2].map(i => F('w' + i, 'rund', 16, 176 + i * 58, 456, 48, 'Name: Aufgabe', { fill: '#ffffff', stroke: '#d3c4f1', al: 'start', fs: 16 })), ...[0, 1, 2].map(i => F('m' + i, 'rund', 528, 176 + i * 58, 456, 48, 'Material: Wer bringt es mit?', { fill: '#ffffff', stroke: '#ffd3a3', al: 'start', fs: 16 })),
      ...[0, 1, 2, 3].flatMap(i => [F('s' + i, 'notiz', 24 + i * 250, 460, 190, 104, (i + 1) + '. Schritt', { fill: NF[i], stroke: 'none' }), T('d' + i, 24 + i * 250, 580, 190, 28, 'bis am ...', 16, { al: 'middle', tc: '#6b6380' })]), ...[0, 1, 2].map(i => V('c' + i, 's' + i, 's' + (i + 1), { st: 'gerade' }))]) },
    { name: 'Platzdeckchen für 3', info: 'Zuerst denkt jedes Kind für sich, dann gemeinsam', f: () => decke([[0, 0, 480, 320], [480, 0, 480, 320], [0, 320, 960, 320]], 960, 640) },
    { name: 'Platzdeckchen für 5', info: 'Zuerst denkt jedes Kind für sich, dann gemeinsam', f: () => decke([[0, 0, 400, 350], [400, 0, 400, 350], [800, 0, 400, 350], [0, 350, 600, 350], [600, 350, 600, 350]], 1200, 700) }
  ],
  info: [
    { name: 'Leer', info: 'Leeres Blatt, A4 hoch', f: () => board('info', [], { page: 'hoch', col: '#ffffff' }) },
    { name: 'Steckbrief', info: 'Ein Tier, eine Person oder ein Ort', f: () => board('info', [
      F('h', 'rechteck', 0, 0, 794, 170, '', { fill: '#16935f', stroke: 'none' }), T('t', 50, 34, 694, 64, 'Name des Tieres', 40, { tc: '#ffffff' }), T('u', 50, 104, 694, 36, 'Steckbrief', 20, { tc: '#dcf5ea' }),
      F('b', 'rund', 50, 210, 330, 290, 'Hier ein Bild einfügen', { fill: '#dcf5ea', stroke: '#16935f' }),
      ...[['ruler', 'Grösse'], ['weight', 'Gewicht'], ['house', 'Lebensraum'], ['utensils', 'Nahrung']].flatMap(([i, t], n) => [G('g' + n, i, 416, 216 + n * 74, 44, '#16935f'), T('a' + n, 476, 206 + n * 74, 268, 30, t, 18), T('b' + n, 476, 236 + n * 74, 268, 28, 'Angabe', 15, { tc: '#6b6380' })]),
      F('w', 'rund', 50, 540, 694, 200, '', { fill: '#fff6c9', stroke: 'none' }), G('wi', 'lightbulb', 74, 566, 52, '#f29d12'), T('wt', 146, 562, 560, 36, 'Wusstest du das?', 22), T('wx', 146, 608, 560, 54, 'Schreibe hier etwas Erstaunliches.', 18),
      { id: 'c', t: 'h', kind: 'balken', x: 50, y: 780, w: 694, h: 290, text: 'Vergleich', data: [{ l: 'Tier A', w: 4, c: PAL[2] }, { l: 'Tier B', w: 7, c: PAL[1] }, { l: 'Tier C', w: 2, c: PAL[3] }, { l: 'Tier D', w: 5, c: PAL[4] }], z: 900 }], { page: 'hoch', col: '#ffffff' }) },
    { name: 'Zahlen und Fakten', info: 'Grosse Zahlen und Diagramme', f: () => board('info', [
      T('t', 50, 40, 694, 66, 'Mein Thema in Zahlen', 40, { al: 'middle', tc: '#1f4fa6' }), T('u', 50, 112, 694, 32, 'Eine kurze Erklärung', 18, { al: 'middle', tc: '#6b6380' }),
      ...[['users', '25', 'Kinder', PAL[0]], ['clock', '20', 'Minuten', PAL[7]], ['trophy', '3', 'Gewinner', PAL[5]]].flatMap(([i, z, w, c], n) => [F('k' + n, 'rund', 50 + n * 240, 180, 214, 250, '', { fill: mix(c, '#ffffff', .86), stroke: 'none' }), G('g' + n, i, 127 + n * 240, 200, 60, c), T('z' + n, 60 + n * 240, 268, 194, 90, z, 56, { al: 'middle', tc: c }), T('w' + n, 60 + n * 240, 368, 194, 34, w, 20, { al: 'middle' })]),
      { id: 'c1', t: 'h', kind: 'balken', x: 50, y: 470, w: 694, h: 280, text: 'Umfrage', data: [{ l: 'Rot', w: 6, c: PAL[6] }, { l: 'Blau', w: 9, c: PAL[0] }, { l: 'Grün', w: 5, c: PAL[2] }, { l: 'Gelb', w: 3, c: PAL[4] }], z: 900 },
      { id: 'c2', t: 'h', kind: 'kreis', x: 50, y: 790, w: 460, h: 240, text: 'Anteile', data: [{ l: 'Ja', w: 15, c: PAL[2] }, { l: 'Nein', w: 7, c: PAL[6] }, { l: 'Weiss nicht', w: 3, c: PAL[10] }], z: 901 }, T('q', 540, 850, 204, 110, 'Was fällt dir auf?', 18)], { page: 'hoch', col: '#ffffff' }) },
    { name: 'Schritt für Schritt', info: 'Eine Anleitung oder ein Ablauf', f: () => board('info', [
      F('h', 'rechteck', 0, 0, 794, 150, 'So geht es', { fill: '#7c4ddb', stroke: 'none', fs: 44 }),
      ...[0, 1, 2, 3, 4].flatMap(i => [F('k' + i, 'kreis', 60, 200 + i * 172, 100, 100, String(i + 1), { fill: PAL[[8, 7, 5, 2, 0][i]], stroke: 'none', fs: 40 }), T('t' + i, 200, 200 + i * 172, 540, 40, 'Schritt ' + (i + 1), 24), T('x' + i, 200, 246 + i * 172, 540, 54, 'Beschreibe, was man hier macht.', 17, { tc: '#6b6380' })]),
      ...[0, 1, 2, 3].map(i => V('c' + i, 'k' + i, 'k' + (i + 1), { st: 'gerade', lw: 4, col: '#ddd1bb' }))], { page: 'hoch', col: '#ffffff' }) },
    { name: 'Vergleich', info: 'Zwei Dinge nebeneinander', f: () => board('info', [
      F('l', 'rechteck', 0, 0, 562, 794, '', { fill: '#e3edff', stroke: 'none' }), F('r', 'rechteck', 562, 0, 561, 794, '', { fill: '#ffe7c2', stroke: 'none' }), F('v', 'kreis', 501, 50, 120, 120, 'oder', { fill: '#231c33', stroke: 'none', fs: 24 }),
      T('tl', 40, 60, 420, 70, 'Erstes', 42, { tc: '#1f4fa6', al: 'middle' }), T('tr', 660, 60, 420, 70, 'Zweites', 42, { tc: '#a85f00', al: 'middle' }),
      ...[0, 1, 2, 3].flatMap(i => [G('gl' + i, 'circle-check', 60, 220 + i * 126, 50, PAL[0]), T('l' + i, 134, 224 + i * 126, 380, 40, 'Merkmal', 22), G('gr' + i, 'circle-check', 622, 220 + i * 126, 50, PAL[5]), T('r' + i, 696, 224 + i * 126, 380, 40, 'Merkmal', 22)])], { page: 'quer', col: '#ffffff' }) },
    { name: 'Umfrage auswerten', info: 'Frage, Diagramme und die wichtigsten Ergebnisse', f: () => board('info', [
      F('h', 'rechteck', 0, 0, 794, 160, '', { fill: '#1f4fa6', stroke: 'none' }), G('hg', 'users', 46, 44, 72, '#ffffff'), T('t', 146, 32, 600, 60, 'Unsere Umfrage', 38, { tc: '#ffffff' }), T('f', 146, 100, 600, 34, 'Welche Frage haben wir gestellt?', 20, { tc: '#e3edff' }),
      ...[['users', 'So viele haben mitgemacht:'], ['calendar', 'Dann haben wir gefragt:']].flatMap(([i, t], n) => [F('r' + n, 'rund', 46 + n * 360, 186, 342, 76, '', { fill: '#e3edff', stroke: 'none' }), G('rg' + n, i, 60 + n * 360, 202, 42, '#1f4fa6'), T('rt' + n, 114 + n * 360, 210, 266, 28, t, 16)]),
      { id: 'c1', t: 'h', kind: 'balken', x: 46, y: 286, w: 702, h: 300, text: 'So wurde geantwortet', data: ['Antwort A', 'Antwort B', 'Antwort C', 'Antwort D'].map((l, i) => ({ l, w: [9, 6, 5, 3][i], c: PAL[[0, 2, 5, 7][i]] })), z: 900 },
      { id: 'c2', t: 'h', kind: 'kreis', x: 46, y: 612, w: 702, h: 190, text: 'Anteile', data: ['Antwort A', 'Antwort B', 'Antwort C', 'Antwort D'].map((l, i) => ({ l, w: [9, 6, 5, 3][i], c: PAL[[0, 2, 5, 7][i]] })), z: 901 },
      F('e', 'rund', 46, 826, 702, 246, '', { fill: '#fff6c9', stroke: 'none' }), T('et', 72, 840, 640, 40, 'Das haben wir herausgefunden', 24), ...[0, 1, 2].flatMap(i => [F('n' + i, 'kreis', 72, 892 + i * 57, 44, 44, String(i + 1), { fill: '#f29d12', stroke: 'none', fs: 18 }), T('x' + i, 132, 898 + i * 57, 590, 30, ['Die meisten ...', 'Am wenigsten ...', 'Überrascht hat uns, dass ...'][i], 18)])], { page: 'hoch', col: '#ffffff' }) }
  ]
};
/* Gruppen für die Auswahl: Name der Vorlage -> Zweck */
const ZWECK = {
  'Grundformen': ['Leer', 'Klassisch', 'Baum', 'Zeitstrahl', 'Fischgrät', 'Flussdiagramm', 'Kreislauf'],
  'Ideen und Meinungen': ['Ideen sammeln', 'Platzdeckchen', 'Platzdeckchen für 3', 'Platzdeckchen für 5', 'Pro und Kontra', 'Klassenrat', 'Rückblick'],
  'Vergleichen': ['Venn mit 2 Kreisen', 'Venn mit 3 Kreisen', 'Vergleichstabelle', 'Vergleich'],
  'Sprache': ['Buch vorstellen', 'W-Fragen', 'Geschichte planen', 'Wortfeld', 'Wortfamilie', 'Spannungsbogen'],
  'Forschen und Natur': ['Sachthema erforschen', 'Tier erforschen', 'Stammbaum', 'Ursache und Folge', 'Nahrungskette', 'Nahrungsnetz', 'Vorwissen', 'Experiment', 'Steckbrief', 'Zahlen und Fakten', 'Umfrage auswerten'],
  'Planen': ['Vortrag planen', 'Lernplan', 'Aufgaben planen', 'Projekt planen', 'Schritt für Schritt']
};
const zweckVon = n => Object.keys(ZWECK).find(k => ZWECK[k].includes(n)) || 'Grundformen';
const BEREICHE = {
  mind: { name: 'Mindmap', info: 'Gedanken ordnen, von der Mitte aus', col: '#1f4fa6', neu: 'Meine Mindmap' },
  dia: { name: 'Diagramm', info: 'Abläufe, Vergleiche und Kreisläufe', col: '#16935f', neu: 'Mein Diagramm' },
  white: { name: 'Whiteboard', info: 'Zusammen zeichnen und Zettel kleben', col: '#c2410c', neu: 'Unser Whiteboard' },
  info: { name: 'Infografik', info: 'Ein Plakat mit Zahlen und Bildern gestalten', col: '#6a3fc4', neu: 'Meine Infografik' }
};
function ausVorlage(l, titel) {
  const D = new Map(), v = [1, SID];
  for (const o of l) D.set(o.id, { ...o, v }); D.set('title', { id: 'title', t: 'm', text: titel, v }); return D;
}
