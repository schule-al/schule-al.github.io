/* Zusatzwoerter fuer den Lektor: Schweizer Woerter und Woerter aus dem Schulalltag.
   Format: "Wort" oder "Wort/Musterwort". Mit Musterwort bekommt das neue Wort
   dieselben Endungen und Zusammensetzungsregeln wie das Musterwort
   (z. B. "Velo/Auto" erlaubt danach auch "Velos" und "Velohelm").
   Eigene Woerter einfach in die Liste schreiben. */
self.LEKTOR_ZUSATZ = [
  // Regelwerk 2024: Verben aus dem Englischen mit deutschen Endungen (sie jobbt, hat gechillt, geliked), neue Varianten
  "chillen/spielen", "liken/spielen", "geliked", "gechillt", "getimt", "gewhatsappt", "gestreamt", "gepostet", "posten/spielen", "streamen/spielen", "whatsappen/spielen", "timen/spielen", "gedownloadet",
  "Portrait/Bild", "Façon", "Fake/Kino", "Fakenews", "Fake-News", "Pöstler/Lehrer",
  "Velo/Auto", "Glace/Torte", "Znüni/Kino", "Zvieri/Kino", "Zmittag/Kino", "Zmorge/Kino", "Znacht/Kino",
  "Trottinett/Fahrrad", "Natel/Handy", "Poulet/Kino", "Rüebli/Kino", "Gipfeli/Kino", "Grüezi", "Merci",
  "Kindergärtler/Lehrer", "Sackgeld/Geld", "parkieren/reparieren", "grillieren/reparieren", "Trämli/Kino",
  "Üetliberg", "Zürisee", "Triops", "Minecraft", "gamen/spielen", "Pokémon", "Räbeliechtli",
  "Badi/Kino", "Migros", "Coop", "Fünfliber/Lehrer", "Tablet/Handy", "Emoji/Kino", "Ufzgi",
  "Abwart/Lehrer", "Thek/Tasche", "Grittibänz", "Samichlaus", "Chläus", "Guetzli/Kino", "Müesli/Kino",
  "Rösti/Torte", "Bürli/Kino", "Zopf/Kopf", "Hosensack/Sack", "Pult/Tisch", "Finken/Schuhe",
  "Etui/Kino", "Jupe/Hose", "Pulli/Kino", "Spital/Hotel", "Perron/Hotel", "Postauto/Auto",
  "Kollegin/Lehrerin", "Gspänli/Kino", "Mami/Kino", "Papi/Kino", "Grosi/Kino", "Nani/Kino", "Neni/Kino",
  "Göttibub", "Gotte/Tante", "Götti/Kino", "Chalet/Hotel", "Lavabo/Kino", "Trottoir/Hotel",
  "Fussgängerstreifen/Streifen", "Occasion", "Jus", "Bancomat/Automat", "Kantonsschule/Schule",
  "Primarschule/Schule", "Sek/Schule", "Hort/Ort", "Klassenlager/Lager", "Skilager/Lager", "Schulreise/Reise",
  "Glacestängel/Stängel", "YouTube", "Lego", "Roblox", "Nintendo", "Playstation",
  "Lenovo", "Laptop/Computer", "Wifi", "WLAN", "Joggeli", "Trottinette"
];
/* haeufige Vornamen (damit nicht jeder Name markiert wird) */
self.LEKTOR_ZUSATZ = self.LEKTOR_ZUSATZ.concat(("Mia Lio Noah Emma Luca Lena Leon Sofia Liam Elena Ben Lina Nino Alina Leandro Laura Elias Lara Gian " +
  "Nora Jan Anna Tim Lea Finn Mila Levin Lia Matteo Ella Luis Malea David Sara Julian Lisa Samuel Livia Aaron Zoe Max Jana Nils " +
  "Chiara Yannick Elin Ivan Amira Ali Ayla Can Elif Arda Leonie Luana Ronja Selina Jonas Nico Robin Fabio Dario Enea Ilay " +
  "Yara Aurora Giulia Alessio Leano Lian Malia Maya Melina Nevio Liv Lou Juna Luan Elio Gioia Ilai Yuna Emilia Valentina Alessia " +
  "Mattia Gabriel Raphael Lorin Levi Malik Omar Yusuf Mohammed Mehmet Aylin Zeynep Lejla Amar Luka Marko Petar Mateo Leonardo " +
  "Bip Bob Lilo Momo Pipo Rocky Bello Rex Luna Mimi Kiki Tiger Felix Garfield Paul Peter Hans Fritz Heidi Vreni Ueli Sepp").split(/\s+/));
