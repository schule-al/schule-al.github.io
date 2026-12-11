/* Wortschatz fuer Adjektivfinder und Synonymfinder (Schweizer Schreibung: ss statt ß).
   Nomen: "Einzahl/Mehrzahl:Geschlecht" (m, f, n). Ohne Mehrzahl: "Wort:g". Nur Mehrzahl: "Wort:pl". */
(function () {
  var W = window.W = window.W || {}; W.daten = W.daten || {};

  W.daten.nomen = {
    tier: 'Hund/Hunde:m Katze/Katzen:f Pferd/Pferde:n Vogel/Vögel:m Maus/Mäuse:f Fuchs/Füchse:m Wolf/Wölfe:m Bär/Bären:m Hase/Hasen:m ' +
      'Kaninchen/Kaninchen:n Kuh/Kühe:f Schwein/Schweine:n Schaf/Schafe:n Ziege/Ziegen:f Esel/Esel:m Huhn/Hühner:n Hahn/Hähne:m Ente/Enten:f ' +
      'Gans/Gänse:f Eule/Eulen:f Rabe/Raben:m Krähe/Krähen:f Adler/Adler:m Fisch/Fische:m Hai/Haie:m Wal/Wale:m Delfin/Delfine:m Frosch/Frösche:m ' +
      'Kröte/Kröten:f Schlange/Schlangen:f Spinne/Spinnen:f Käfer/Käfer:m Biene/Bienen:f Schmetterling/Schmetterlinge:m Ameise/Ameisen:f ' +
      'Schnecke/Schnecken:f Löwe/Löwen:m Tiger/Tiger:m Elefant/Elefanten:m Affe/Affen:m Giraffe/Giraffen:f Krokodil/Krokodile:n Hamster/Hamster:m ' +
      'Igel/Igel:m Eichhörnchen/Eichhörnchen:n Reh/Rehe:n Hirsch/Hirsche:m Wurm/Würmer:m Triops/Triops:m Papagei/Papageien:m Pinguin/Pinguine:m ' +
      'Tier/Tiere:n Dinosaurier/Dinosaurier:m Welpe/Welpen:m Kätzchen/Kätzchen:n Pony/Ponys:n Ratte/Ratten:f Fledermaus/Fledermäuse:f ' +
      'Dachs/Dachse:m Luchs/Luchse:m Murmeltier/Murmeltiere:n Steinbock/Steinböcke:m Kater/Kater:m Fohlen/Fohlen:n Küken/Küken:n Taube/Tauben:f',
    mensch: 'Mann/Männer:m Frau/Frauen:f Kind/Kinder:n Junge/Jungen:m Mädchen/Mädchen:n Mutter/Mütter:f Vater/Väter:m Oma/Omas:f Opa/Opas:m ' +
      'Grossmutter/Grossmütter:f Grossvater/Grossväter:m Bruder/Brüder:m Schwester/Schwestern:f Freund/Freunde:m Freundin/Freundinnen:f ' +
      'Lehrer/Lehrer:m Lehrerin/Lehrerinnen:f Nachbar/Nachbarn:m Nachbarin/Nachbarinnen:f Baby/Babys:n Mensch/Menschen:m Leute:pl ' +
      'Polizist/Polizisten:m Polizistin/Polizistinnen:f Arzt/Ärzte:m Ärztin/Ärztinnen:f Fahrer/Fahrer:m Fahrerin/Fahrerinnen:f Schüler/Schüler:m ' +
      'Schülerin/Schülerinnen:f Klasse/Klassen:f Familie/Familien:f Gast/Gäste:m Dieb/Diebe:m Diebin/Diebinnen:f Räuber/Räuber:m Detektiv/Detektive:m ' +
      'Detektivin/Detektivinnen:f Pirat/Piraten:m Piratin/Piratinnen:f Fischer/Fischer:m Bauer/Bauern:m Bäuerin/Bäuerinnen:f Verkäufer/Verkäufer:m ' +
      'Verkäuferin/Verkäuferinnen:f Kapitän/Kapitäne:m Forscher/Forscher:m Forscherin/Forscherinnen:f Wanderer/Wanderer:m Hauswart/Hauswarte:m',
    maerchen: 'König/Könige:m Königin/Königinnen:f Prinz/Prinzen:m Prinzessin/Prinzessinnen:f Hexe/Hexen:f Zauberer/Zauberer:m Zauberin/Zauberinnen:f ' +
      'Fee/Feen:f Riese/Riesen:m Riesin/Riesinnen:f Zwerg/Zwerge:m Drache/Drachen:m Ritter/Ritter:m Kobold/Kobolde:m Gespenst/Gespenster:n ' +
      'Geist/Geister:m Monster/Monster:n Einhorn/Einhörner:n Troll/Trolle:m Elfe/Elfen:f Stiefmutter/Stiefmütter:f Müller/Müller:m Schneider/Schneider:m ' +
      'Jäger/Jäger:m Roboter/Roboter:m Alien/Aliens:m Vampir/Vampire:m Meerjungfrau/Meerjungfrauen:f Wichtel/Wichtel:m Zauberlehrling/Zauberlehrlinge:m',
    ort: 'Haus/Häuser:n Schloss/Schlösser:n Burg/Burgen:f Turm/Türme:m Hütte/Hütten:f Schule/Schulen:f Schulhaus/Schulhäuser:n Zimmer/Zimmer:n ' +
      'Klassenzimmer/Klassenzimmer:n Küche/Küchen:f Keller/Keller:m Dachboden/Dachböden:m Garten/Gärten:m Strasse/Strassen:f Weg/Wege:m Platz/Plätze:m ' +
      'Pausenplatz/Pausenplätze:m Spielplatz/Spielplätze:m Stadt/Städte:f Dorf/Dörfer:n Bahnhof/Bahnhöfe:m Kirche/Kirchen:f Brücke/Brücken:f ' +
      'Tunnel/Tunnel:m Höhle/Höhlen:f Gang/Gänge:m Tür/Türen:f Fenster/Fenster:n Treppe/Treppen:f Mauer/Mauern:f Zaun/Zäune:m Laden/Läden:m ' +
      'Turnhalle/Turnhallen:f Hallenbad/Hallenbäder:n Wohnung/Wohnungen:f Raum/Räume:m Saal/Säle:m Gefängnis/Gefängnisse:n Labor/Labore:n ' +
      'Museum/Museen:n Hotel/Hotels:n Spital/Spitäler:n Bibliothek/Bibliotheken:f Ruine/Ruinen:f Palast/Paläste:m Kammer/Kammern:f Verlies/Verliese:n ' +
      'Gasse/Gassen:f Hof/Höfe:m Stall/Ställe:m Zelt/Zelte:n Lager/Lager:n Kreuzung/Kreuzungen:f Parkplatz/Parkplätze:m Gebäude/Gebäude:n',
    natur: 'Wald/Wälder:m Wiese/Wiesen:f Berg/Berge:m Hügel/Hügel:m Feld/Felder:n Tal/Täler:n Felsen/Felsen:m Stein/Steine:m Baum/Bäume:m ' +
      'Busch/Büsche:m Blume/Blumen:f Rose/Rosen:f Gras/Gräser:n Blatt/Blätter:n Ast/Äste:m Wurzel/Wurzeln:f Pilz/Pilze:m Insel/Inseln:f Wüste/Wüsten:f ' +
      'Dschungel/Dschungel:m Gletscher/Gletscher:m Vulkan/Vulkane:m Landschaft/Landschaften:f Pfad/Pfade:m Gipfel/Gipfel:m Schlucht/Schluchten:f ' +
      'Sumpf/Sümpfe:m Moor/Moore:n Tanne/Tannen:f Eiche/Eichen:f Hecke/Hecken:f',
    wasser: 'See/Seen:m Fluss/Flüsse:m Bach/Bäche:m Meer/Meere:n Welle/Wellen:f Wasser:n Teich/Teiche:m Ozean/Ozeane:m Brunnen/Brunnen:m ' +
      'Pfütze/Pfützen:f Wasserfall/Wasserfälle:m Strand/Strände:m Ufer/Ufer:n Quelle/Quellen:f Bucht/Buchten:f',
    himmel: 'Himmel:m Sonne:f Mond:m Stern/Sterne:m Wolke/Wolken:f Regen:m Wind/Winde:m Sturm/Stürme:m Gewitter/Gewitter:n Blitz/Blitze:m Donner:m ' +
      'Nebel:m Schnee:m Eis:n Hagel:m Regenbogen:m Wetter:n Nacht/Nächte:f Tag/Tage:m Morgen:m Abend/Abende:m Winter:m Sommer:m Frühling:m Herbst:m ' +
      'Dunkelheit:f Licht/Lichter:n Feuer/Feuer:n Flamme/Flammen:f Schatten/Schatten:m Kälte:f Hitze:f Luft:f Mitternacht:f Dämmerung:f',
    essen: 'Brot/Brote:n Kuchen/Kuchen:m Torte/Torten:f Apfel/Äpfel:m Birne/Birnen:f Banane/Bananen:f Erdbeere/Erdbeeren:f Suppe/Suppen:f Pizza/Pizzas:f ' +
      'Spaghetti:pl Glace/Glaces:f Schokolade:f Käse:m Milch:f Tee:m Saft/Säfte:m Essen:n Frühstück:n Znüni:n Zvieri:n Mittagessen:n Nachtessen:n ' +
      'Guetzli/Guetzli:n Gipfeli/Gipfeli:n Wurst/Würste:f Rüebli/Rüebli:n Kartoffel/Kartoffeln:f Pommes:pl Salat/Salate:m Sandwich/Sandwiches:n ' +
      'Getränk/Getränke:n Bonbon/Bonbons:n Mahlzeit/Mahlzeiten:f Kürbis/Kürbisse:m Lebkuchen/Lebkuchen:m Brötchen/Brötchen:n Braten/Braten:m Zopf/Zöpfe:m',
    fahrzeug: 'Velo/Velos:n Fahrrad/Fahrräder:n Auto/Autos:n Bus/Busse:m Zug/Züge:m Tram/Trams:n Schiff/Schiffe:n Boot/Boote:n Flugzeug/Flugzeuge:n ' +
      'Lastwagen/Lastwagen:m Traktor/Traktoren:m Kutsche/Kutschen:f Wagen/Wagen:m Motorrad/Motorräder:n Trottinett/Trottinetts:n Helikopter/Helikopter:m ' +
      'Rakete/Raketen:f Raumschiff/Raumschiffe:n Feuerwehrauto/Feuerwehrautos:n Krankenwagen/Krankenwagen:m',
    ding: 'Kiste/Kisten:f Truhe/Truhen:f Schachtel/Schachteln:f Tasche/Taschen:f Rucksack/Rucksäcke:m Koffer/Koffer:m Buch/Bücher:n Brief/Briefe:m ' +
      'Karte/Karten:f Schatzkarte/Schatzkarten:f Schlüssel/Schlüssel:m Schatz/Schätze:m Ring/Ringe:m Krone/Kronen:f Schwert/Schwerter:n Stab/Stäbe:m ' +
      'Zauberstab/Zauberstäbe:m Spiegel/Spiegel:m Lampe/Lampen:f Kerze/Kerzen:f Taschenlampe/Taschenlampen:f Uhr/Uhren:f Ball/Bälle:m Puppe/Puppen:f ' +
      'Spielzeug/Spielzeuge:n Handy/Handys:n Computer/Computer:m Laptop/Laptops:m Bild/Bilder:n Foto/Fotos:n Bett/Betten:n Tisch/Tische:m Stuhl/Stühle:m ' +
      'Sofa/Sofas:n Schrank/Schränke:m Teppich/Teppiche:m Decke/Decken:f Kissen/Kissen:n Geschenk/Geschenke:n Paket/Pakete:n Flasche/Flaschen:f ' +
      'Glas/Gläser:n Tasse/Tassen:f Seil/Seile:n Leiter/Leitern:f Werkzeug/Werkzeuge:n Hammer/Hämmer:m Messer/Messer:n Stift/Stifte:m Heft/Hefte:n ' +
      'Zettel/Zettel:m Papier/Papiere:n Münze/Münzen:f Geld:n Maschine/Maschinen:f Kamera/Kameras:f Medaille/Medaillen:f Pokal/Pokale:m Fahne/Fahnen:f',
    kleidung: 'Jacke/Jacken:f Mantel/Mäntel:m Hose/Hosen:f Kleid/Kleider:n Hut/Hüte:m Mütze/Mützen:f Schuh/Schuhe:m Stiefel/Stiefel:m Pulli/Pullis:m ' +
      'Pullover/Pullover:m Schal/Schals:m Handschuh/Handschuhe:m Umhang/Umhänge:m Rock/Röcke:m Hemd/Hemden:n Kapuze/Kapuzen:f Brille/Brillen:f Finken:pl',
    koerper: 'Auge/Augen:n Haar/Haare:n Gesicht/Gesichter:n Nase/Nasen:f Mund/Münder:m Ohr/Ohren:n Hand/Hände:f Finger/Finger:m Fuss/Füsse:m ' +
      'Bein/Beine:n Arm/Arme:m Kopf/Köpfe:m Bauch/Bäuche:m Herz/Herzen:n Lächeln:n Blick/Blicke:m Zahn/Zähne:m Schwanz/Schwänze:m Fell/Felle:n ' +
      'Flügel/Flügel:m Pfote/Pfoten:f Krallen:pl Bart/Bärte:m Haut:f',
    geraeusch: 'Geräusch/Geräusche:n Knall/Knalle:m Schrei/Schreie:m Lärm:m Musik:f Lied/Lieder:n Ton/Töne:m Stimme/Stimmen:f Klopfen:n Rascheln:n ' +
      'Lachen:n Stille:f Ruf/Rufe:m Gebrüll:n Pfiff/Pfiffe:m Melodie/Melodien:f Gelächter:n Quietschen:n',
    sache: 'Idee/Ideen:f Plan/Pläne:m Abenteuer/Abenteuer:n Geheimnis/Geheimnisse:n Überraschung/Überraschungen:f Angst/Ängste:f Freude:f Wut:f ' +
      'Problem/Probleme:n Frage/Fragen:f Antwort/Antworten:f Aufgabe/Aufgaben:f Spiel/Spiele:n Reise/Reisen:f Ausflug/Ausflüge:m Fest/Feste:n ' +
      'Geburtstag/Geburtstage:m Party/Partys:f Rätsel/Rätsel:n Gefühl/Gefühle:n Traum/Träume:m Wunsch/Wünsche:m Fehler/Fehler:m Unfall/Unfälle:m ' +
      'Streit:m Lösung/Lösungen:f Geschichte/Geschichten:f Moment/Momente:m Augenblick/Augenblicke:m Nachricht/Nachrichten:f Zauber:m Fluch/Flüche:m ' +
      'Gefahr/Gefahren:f Glück:n Pech:n Spur/Spuren:f Hinweis/Hinweise:m Rennen/Rennen:n Match/Matchs:m Wettkampf/Wettkämpfe:m Turnier/Turniere:n'
  };

  /* Adjektive je Gruppe: [Frage, Adjektive] */
  W.daten.adjektive = {
    tier: [['Wie sieht es aus?', 'struppig zottelig flauschig gefleckt getigert gestreift schlank kräftig mager dick winzig riesig schwarz weiss braun grau'],
      ['Wie verhält es sich?', 'verspielt treu wachsam scheu frech ängstlich zutraulich wild hungrig müde neugierig mutig faul flink gefährlich'],
      ['Was macht es gerade?', 'knurrend fauchend piepsend brummend schnurrend zitternd schlafend hüpfend']],
    mensch: [['Wie sieht die Person aus?', 'gross klein schlank kräftig alt jung blass braungebrannt sommersprossig lockig blond zerzaust elegant ordentlich'],
      ['Wie ist die Person?', 'freundlich hilfsbereit mutig ängstlich schüchtern frech fröhlich mürrisch geduldig streng neugierig klug fleissig ehrlich'],
      ['Wie fühlt sie sich gerade?', 'aufgeregt nervös erschöpft wütend traurig glücklich verwirrt erleichtert stolz besorgt']],
    maerchen: [['Wie sieht die Figur aus?', 'uralt bucklig prächtig schimmernd durchsichtig schuppig riesig winzig hässlich wunderschön furchterregend zerlumpt'],
      ['Wie ist die Figur?', 'böse gütig weise listig gierig grausam mächtig gerecht eitel hinterhältig tapfer edel neidisch geheimnisvoll'],
      ['Wie wirkt sie?', 'unheimlich zauberhaft gefährlich sagenhaft verzaubert verflucht']],
    ort: [['Wie sieht es aus?', 'alt uralt modern verfallen prächtig winzig riesig hoch schmal eng breit dunkel hell gemütlich schäbig sauber'],
      ['Welche Stimmung hat es?', 'unheimlich geheimnisvoll verlassen still belebt laut einsam düster freundlich'],
      ['Wie fühlt es sich an?', 'kalt feucht stickig muffig staubig warm zugig']],
    natur: [['Wie sieht es aus?', 'grün dicht dunkel saftig blühend kahl knorrig moosig steil felsig sanft verschneit endlos weit'],
      ['Welche Stimmung hat es?', 'still friedlich wild unheimlich verzaubert geheimnisvoll verlassen'],
      ['Was spürst du?', 'duftend raschelnd feucht kühl sonnig schattig']],
    wasser: [['Wie sieht es aus?', 'klar trüb glitzernd tief seicht spiegelglatt türkis dunkel schäumend'],
      ['Wie bewegt es sich?', 'reissend rauschend plätschernd ruhig wild tosend sanft'],
      ['Wie fühlt es sich an?', 'eiskalt kühl lauwarm salzig erfrischend']],
    himmel: [['Wie sieht es aus?', 'strahlend wolkenlos grau finster düster bleich golden glühend funkelnd schimmernd neblig dunkel hell'],
      ['Wie stark ist es?', 'heftig eisig stürmisch sanft mild drückend tobend'],
      ['Welche Stimmung hat es?', 'friedlich unheimlich bedrohlich still klar wunderschön']],
    essen: [['Wie schmeckt es?', 'süss sauer salzig bitter scharf würzig fad lecker köstlich'],
      ['Wie ist es?', 'knusprig saftig cremig klebrig matschig dampfend heiss eiskalt frisch reif verschimmelt'],
      ['Sonst noch?', 'riesig winzig hausgemacht duftend']],
    fahrzeug: [['Wie sieht es aus?', 'rostig glänzend neu alt verbeult knallrot klapprig modern riesig winzig'],
      ['Wie bewegt es sich?', 'schnell langsam rasend ratternd quietschend brummend leise laut'],
      ['In welchem Zustand?', 'kaputt startklar überfüllt leer']],
    ding: [['Wie sieht es aus?', 'alt neu rostig glänzend verstaubt zerknittert vergilbt bunt golden silbern hölzern riesig winzig schwer leicht'],
      ['In welchem Zustand?', 'kaputt zerbrochen verschlossen offen geheim verloren wertvoll kostbar nützlich'],
      ['Wie wirkt es?', 'geheimnisvoll seltsam merkwürdig magisch wunderschön']],
    kleidung: [['Wie sieht es aus?', 'bunt gestreift kariert zerrissen schmutzig sauber elegant dick dünn weit eng nass flauschig glänzend'],
      ['Wie fühlt es sich an?', 'warm kuschelig kratzig weich nass steif']],
    koerper: [['Wie sieht es aus?', 'blau braun grün strahlend müde blass faltig glatt lockig struppig spitz breit krumm lang kurz'],
      ['Was zeigt es?', 'freundlich traurig fröhlich wütend erstaunt ernst verschmitzt']],
    geraeusch: [['Wie klingt es?', 'laut leise schrill dumpf hell tief krächzend heiser ohrenbetäubend'],
      ['Wie wirkt es?', 'unheimlich fröhlich beruhigend seltsam erschreckend fremd vertraut']],
    sache: [['Wie ist es?', 'spannend aufregend gefährlich lustig langweilig wichtig schwierig knifflig einfach'],
      ['Wie fühlt es sich an?', 'unerwartet seltsam merkwürdig unheimlich wunderbar schrecklich peinlich'],
      ['Wie stark ist es?', 'riesig gewaltig heimlich plötzlich']],
    allgemein: [['Wie sieht es aus?', 'gross klein alt neu bunt dunkel hell rund eckig glänzend'],
      ['Wie wirkt es?', 'seltsam geheimnisvoll gefährlich wunderschön unheimlich lustig'],
      ['Wie fühlt es sich an?', 'weich hart kalt warm nass schwer leicht']]
  };

  /* Blasse Adjektive und treffendere Woerter */
  W.daten.blass = {
    'schön': [['Wenn es gut aussieht', 'herrlich prächtig hübsch malerisch zauberhaft traumhaft'], ['Wenn es sich gut anfühlt', 'angenehm wunderbar gemütlich']],
    'gut': [['Wenn es gelungen ist', 'prima ausgezeichnet hervorragend gelungen'], ['Wenn es um Essen geht', 'lecker köstlich'], ['Wenn es um Menschen geht', 'freundlich hilfsbereit tüchtig'], ['Wenn es nützt', 'nützlich hilfreich praktisch']],
    'toll': [['Stärker sagen', 'grossartig fantastisch beeindruckend erstaunlich'], ['Wenn es Spass macht', 'aufregend spannend lustig']],
    'super': [['Stärker sagen', 'grossartig fantastisch beeindruckend erstaunlich'], ['Wenn es Spass macht', 'aufregend spannend lustig']],
    'cool': [['Stärker sagen', 'grossartig fantastisch beeindruckend erstaunlich'], ['Wenn es Spass macht', 'aufregend spannend lustig']],
    'mega': [['Stärker sagen', 'grossartig fantastisch beeindruckend erstaunlich']],
    'gross': [['Wie gross genau?', 'riesig gewaltig mächtig enorm stattlich'], ['In welche Richtung?', 'hoch breit lang weit tief']],
    'klein': [['Wie klein genau?', 'winzig mickrig zierlich'], ['In welche Richtung?', 'schmal niedrig kurz eng']],
    'schlecht': [['Wie schlecht?', 'übel schrecklich furchtbar mies'], ['Wenn es verdorben ist', 'verdorben faul ungeniessbar']],
    'nett': [['Genauer', 'freundlich hilfsbereit herzlich höflich liebenswürdig']],
    'lieb': [['Genauer', 'freundlich zärtlich herzlich gutmütig brav']],
    'komisch': [['Wenn es seltsam ist', 'seltsam merkwürdig sonderbar eigenartig'], ['Wenn es lustig ist', 'witzig ulkig lustig']],
    'böse': [['Genauer', 'gemein fies hinterhältig grausam'], ['Wenn jemand wütend ist', 'wütend zornig verärgert']],
    'normal': [['Genauer', 'gewöhnlich alltäglich einfach üblich']]
  };

  /* Synonyme fuer haeufige Verben. Unbekannte Verben gelten als regelmaessig. */
  W.daten.synonyme = {
    sagen: { tipp: 'Wie wird es gesagt? Laut, leise, fröhlich oder wütend?', gruppen: [
      ['laut', 'rufen schreien brüllen kreischen jubeln'], ['leise', 'flüstern murmeln wispern nuscheln'],
      ['fragen oder antworten', 'fragen antworten erwidern entgegnen'], ['mit Gefühl', 'lachen kichern schluchzen jammern seufzen stöhnen schimpfen meckern'],
      ['erklären', 'erklären erzählen berichten meinen behaupten versprechen befehlen bitten warnen']] },
    gehen: { tipp: 'Wie bewegt sich die Figur? Schnell, langsam, müde oder fröhlich?', gruppen: [
      ['schnell', 'rennen eilen flitzen sausen hasten stürmen rasen'], ['langsam', 'schlendern trotten bummeln spazieren schleichen'],
      ['mühsam', 'stapfen humpeln stolpern taumeln schlurfen torkeln'], ['leicht', 'hüpfen tänzeln huschen springen'],
      ['entschlossen', 'marschieren schreiten stolzieren'], ['weit', 'wandern reisen ziehen']] },
    laufen: { tipp: 'Wie bewegt sich die Figur? Schnell, langsam, müde oder fröhlich?', verweis: 'gehen' },
    machen: { tipp: 'Was genau wird gemacht? Ein Kuchen wird gebacken, ein Bild gemalt, eine Aufgabe erledigt.', gruppen: [
      ['herstellen', 'bauen basteln backen kochen malen zeichnen'], ['erledigen', 'erledigen tun arbeiten'],
      ['sonst', 'unternehmen veranstalten verursachen erschaffen']] },
    sehen: { tipp: 'Wie wird geschaut? Kurz, lange, heimlich oder überrascht?', gruppen: [
      ['bemerken', 'bemerken entdecken erblicken erkennen'], ['lange schauen', 'beobachten betrachten bestaunen mustern'],
      ['heimlich oder genau', 'spähen starren blinzeln gucken']] },
    schauen: { tipp: 'Wie wird geschaut? Kurz, lange, heimlich oder überrascht?', verweis: 'sehen' },
    kommen: { tipp: 'Wie kommt die Figur? Schnell, leise, überraschend?', gruppen: [
      ['schnell', 'eilen stürmen rennen sausen'], ['leise', 'schleichen huschen'], ['überraschend', 'erscheinen']] },
    geben: { tipp: 'Wie wird es gegeben? Geschenkt, ausgeliehen, gereicht?', gruppen: [
      ['geben', 'schenken reichen überreichen verteilen spenden leihen liefern']] },
    nehmen: { tipp: 'Wie wird es genommen? Schnell, vorsichtig, heimlich?', gruppen: [
      ['schnell', 'schnappen packen greifen'], ['vorsichtig', 'fassen holen pflücken sammeln'], ['heimlich', 'stehlen klauen']] },
    essen: { tipp: 'Wie wird gegessen? Gierig, langsam, genüsslich?', gruppen: [
      ['gierig', 'verschlingen futtern mampfen schlemmen'], ['wenig', 'naschen knabbern probieren'], ['laut', 'kauen schmatzen']] },
    trinken: { tipp: 'Wie wird getrunken? Gierig oder vorsichtig?', gruppen: [['trinken', 'schlürfen nippen schlucken']] },
    denken: { tipp: 'Wie denkt die Figur? Unsicher, lange, mit einer Ahnung?', gruppen: [
      ['nachdenken', 'überlegen grübeln rätseln'], ['vermuten', 'glauben vermuten ahnen meinen']] },
    weinen: { tipp: 'Wie weint die Figur? Leise oder laut?', gruppen: [['weinen', 'schluchzen heulen wimmern jammern']] },
    lachen: { tipp: 'Wie lacht die Figur? Leise, laut, frech?', gruppen: [['lachen', 'kichern grinsen schmunzeln jubeln']] },
    fallen: { tipp: 'Wie fällt es? Schwer, laut, langsam?', gruppen: [['fallen', 'stürzen purzeln stolpern kippen krachen']] },
    bekommen: { tipp: 'Wie kommt die Figur dazu?', gruppen: [['bekommen', 'erhalten gewinnen erben empfangen']] },
    kriegen: { tipp: 'Wie kommt die Figur dazu?', verweis: 'bekommen' },
    tun: { tipp: 'Was genau wird getan? Schreib das passende Verb.', verweis: 'machen' }
  };
  W.daten.synonymeAndere = {
    dann: { tipp: 'Viele Sätze mit «dann» klingen gleich. Wie hängen die Ereignisse zusammen?', gruppen: [
      ['danach', 'danach anschliessend später darauf'], ['kurz danach', 'kurz darauf wenig später sogleich'], ['überraschend', 'plötzlich auf einmal'], ['zum Schluss', 'schliesslich endlich zuletzt']] },
    'plötzlich': { tipp: 'Wird «plötzlich» oft gebraucht, verliert es seine Wirkung.', gruppen: [['plötzlich', 'auf einmal unerwartet schlagartig urplötzlich im selben Moment']] },
    sehr: { tipp: 'Statt «sehr» passt oft ein stärkeres Adjektiv: «sehr gross» wird zu «riesig».', gruppen: [['sehr', 'äusserst besonders ziemlich ungeheuer unglaublich wahnsinnig']] },
    Ding: { tipp: 'Was ist das «Ding» genau? Nenne es beim Namen.', gruppen: [] },
    Sache: { tipp: 'Was ist die «Sache» genau? Nenne sie beim Namen.', gruppen: [] },
    Zeug: { tipp: 'Was ist das «Zeug» genau? Nenne es beim Namen.', gruppen: [] }
  };

  /* Vornamen (fuer Personen-Erkennung im Bericht) */
  W.daten.vornamenText = 'Mia Lio Noah Emma Luca Lena Leon Sofia Liam Elena Ben Lina Nino Alina Leandro Laura Elias Lara Gian Nora Jan Anna Tim Lea Finn Mila ' +
    'Levin Lia Matteo Ella Luis Malea David Sara Julian Lisa Samuel Livia Aaron Zoe Max Jana Nils Chiara Yannick Elin Ivan Amira Ali Ayla Can Elif Arda ' +
    'Leonie Luana Ronja Selina Jonas Nico Robin Fabio Dario Enea Ilay Yara Aurora Giulia Alessio Leano Lian Malia Maya Melina Nevio Liv Lou Juna Luan Elio ' +
    'Gioia Ilai Yuna Emilia Valentina Alessia Mattia Gabriel Raphael Lorin Levi Malik Omar Yusuf Mohammed Mehmet Aylin Zeynep Lejla Amar Luka Marko Petar ' +
    'Mateo Leonardo Paul Peter Hans Fritz Heidi Vreni Ueli Sepp Anja Sandra Thomas Daniel Martin Michael Stefan Andrea Nicole Sabine Simon Therese Nic ' +
    'Sophie Marie Hannah Clara Julia Jonathan Moritz Felix Oskar Emil Anton Frida Ida Greta Mara Tobias Lukas Benjamin Adrian Severin Linus Jael Dalia Nael';
})();
