/* Verben fuer Zeitform-Pruefung und Synonyme.
   unregel: "Infinitiv er-Form(jetzt) er-Form(frueher) Partizip"
   regel:   Infinitive regelmaessiger Verben (Formen werden berechnet)
   sonder:  Formen, die von der Regel abweichen (ich, du, ihr, wir/sie) */
(function () {
  var W = window.W = window.W || {}; W.daten = W.daten || {};
  W.daten.verben = {
    unregel: [
      'sein ist war gewesen', 'haben hat hatte gehabt', 'werden wird wurde geworden',
      'können kann konnte gekonnt', 'müssen muss musste gemusst', 'wollen will wollte gewollt', 'dürfen darf durfte gedurft',
      'sollen soll sollte gesollt', 'mögen mag mochte gemocht', 'wissen weiss wusste gewusst',
      'gehen geht ging gegangen', 'kommen kommt kam gekommen', 'sehen sieht sah gesehen', 'geben gibt gab gegeben',
      'nehmen nimmt nahm genommen', 'essen isst ass gegessen', 'trinken trinkt trank getrunken', 'finden findet fand gefunden',
      'laufen läuft lief gelaufen', 'rennen rennt rannte gerannt', 'denken denkt dachte gedacht', 'bringen bringt brachte gebracht',
      'fallen fällt fiel gefallen', 'halten hält hielt gehalten', 'lassen lässt liess gelassen', 'schlafen schläft schlief geschlafen',
      'fahren fährt fuhr gefahren', 'tragen trägt trug getragen', 'schlagen schlägt schlug geschlagen', 'waschen wäscht wusch gewaschen',
      'wachsen wächst wuchs gewachsen', 'graben gräbt grub gegraben', 'laden lädt lud geladen', 'fangen fängt fing gefangen',
      'rufen ruft rief gerufen', 'schreien schreit schrie geschrien', 'schreiben schreibt schrieb geschrieben', 'bleiben bleibt blieb geblieben',
      'steigen steigt stieg gestiegen', 'scheinen scheint schien geschienen', 'schweigen schweigt schwieg geschwiegen', 'treiben treibt trieb getrieben',
      'reiten reitet ritt geritten', 'schneiden schneidet schnitt geschnitten', 'streiten streitet stritt gestritten', 'leiden leidet litt gelitten',
      'greifen greift griff gegriffen', 'pfeifen pfeift pfiff gepfiffen', 'schleichen schleicht schlich geschlichen', 'gleiten gleitet glitt geglitten',
      'beissen beisst biss gebissen', 'reissen reisst riss gerissen', 'schmeissen schmeisst schmiss geschmissen', 'weisen weist wies gewiesen',
      'beweisen beweist bewies bewiesen', 'verzeihen verzeiht verzieh verziehen', 'leihen leiht lieh geliehen', 'meiden meidet mied gemieden',
      'fliegen fliegt flog geflogen', 'fliehen flieht floh geflohen', 'fliessen fliesst floss geflossen', 'schiessen schiesst schoss geschossen',
      'schliessen schliesst schloss geschlossen', 'giessen giesst goss gegossen', 'riechen riecht roch gerochen', 'kriechen kriecht kroch gekrochen',
      'ziehen zieht zog gezogen', 'biegen biegt bog gebogen', 'lügen lügt log gelogen', 'betrügen betrügt betrog betrogen', 'wiegen wiegt wog gewogen',
      'frieren friert fror gefroren', 'verlieren verliert verlor verloren', 'schieben schiebt schob geschoben', 'bieten bietet bot geboten',
      'verbieten verbietet verbot verboten', 'springen springt sprang gesprungen', 'singen singt sang gesungen', 'klingen klingt klang geklungen',
      'sinken sinkt sank gesunken', 'stinken stinkt stank gestunken', 'zwingen zwingt zwang gezwungen', 'schwimmen schwimmt schwamm geschwommen',
      'beginnen beginnt begann begonnen', 'gewinnen gewinnt gewann gewonnen', 'binden bindet band gebunden', 'verschwinden verschwindet verschwand verschwunden',
      'empfinden empfindet empfand empfunden', 'erfinden erfindet erfand erfunden', 'helfen hilft half geholfen', 'werfen wirft warf geworfen',
      'sterben stirbt starb gestorben', 'verderben verdirbt verdarb verdorben', 'treffen trifft traf getroffen', 'sprechen spricht sprach gesprochen',
      'brechen bricht brach gebrochen', 'stechen sticht stach gestochen', 'erschrecken erschrickt erschrak erschrocken', 'nehmen nimmt nahm genommen',
      'befehlen befiehlt befahl befohlen', 'empfehlen empfiehlt empfahl empfohlen', 'stehlen stiehlt stahl gestohlen', 'lesen liest las gelesen',
      'vergessen vergisst vergass vergessen', 'messen misst mass gemessen', 'fressen frisst frass gefressen', 'treten tritt trat getreten',
      'bitten bittet bat gebeten', 'liegen liegt lag gelegen', 'sitzen sitzt sass gesessen', 'stehen steht stand gestanden',
      'verstehen versteht verstand verstanden', 'tun tut tat getan', 'heissen heisst hiess geheissen', 'stossen stösst stiess gestossen',
      'hängen hängt hing gehangen', 'bekommen bekommt bekam bekommen', 'erscheinen erscheint erschien erschienen', 'entscheiden entscheidet entschied entschieden',
      'gelingen gelingt gelang gelungen', 'geschehen geschieht geschah geschehen', 'schwingen schwingt schwang geschwungen', 'genesen genest genas genesen',
      'backen backt backte gebacken', 'erblicken erblickt erblickte erblickt', 'kennen kennt kannte gekannt', 'nennen nennt nannte genannt',
      'brennen brennt brannte gebrannt', 'senden sendet sandte gesandt', 'wenden wendet wandte gewandt', 'erhalten erhält erhielt erhalten',
      'empfangen empfängt empfing empfangen', 'verlassen verlässt verliess verlassen', 'gefallen gefällt gefiel gefallen', 'erraten errät erriet erraten',
      'raten rät riet geraten', 'braten brät briet gebraten', 'blasen bläst blies geblasen', 'versprechen verspricht versprach versprochen', 'schreiten schreitet schritt geschritten', 'unternehmen unternimmt unternahm unternommen', 'erschaffen erschafft erschuf erschaffen', 'erkennen erkennt erkannte erkannt', 'verschlingen verschlingt verschlang verschlungen', 'gleichen gleicht glich geglichen', 'schwören schwört schwor geschworen', 'stürzen stürzt stürzte gestürzt'
    ],
    regel: 'sagen machen spielen lachen weinen fragen antworten flüstern schauen gucken hören holen kaufen kochen ' +
      'wohnen leben lernen arbeiten suchen zeigen glauben brauchen stellen legen setzen hoffen warten öffnen ' +
      'tanzen malen zeichnen bauen basteln kleben putzen räumen wecken decken drehen fühlen merken spüren ' +
      'erzählen erklären besuchen bezahlen versuchen verstecken entdecken erleben erreichen beobachten betrachten bemerken ' +
      'jubeln kichern grinsen schmunzeln murmeln brüllen kreischen schluchzen jammern seufzen stöhnen schimpfen meckern ' +
      'hüpfen eilen flitzen sausen hasten stürmen rasen schlendern trotten bummeln spazieren stapfen humpeln stolpern taumeln ' +
      'schlurfen torkeln tänzeln huschen marschieren stolzieren wandern reisen klettern krabbeln rutschen paddeln rudern segeln ' +
      'fürchten zittern bellen miauen knurren brummen piepsen zwitschern krächzen heulen wimmern quietschen klopfen klingeln ' +
      'packen schnappen fassen pflücken sammeln klauen verteilen schenken reichen spenden liefern ' +
      'starren spähen blinzeln mustern bestaunen gähnen nicken schütteln winken atmen keuchen husten niesen schnarchen träumen ' +
      'regnen schneien donnern blitzen leuchten funkeln glitzern strahlen dämmern stürmen wehen tropfen rauschen ' +
      'landen starten parkieren telefonieren fotografieren passieren reparieren trainieren probieren kontrollieren informieren ' +
      'retten befreien heiraten verzaubern verwandeln wünschen danken feiern belohnen bestrafen erlösen verfolgen jagen ' +
      'verletzen prallen krachen löschen alarmieren melden untersuchen benachrichtigen verunfallen ' +
      'stoppen bremsen lenken überqueren führen folgen kehren drücken kicken ' +
      'knabbern naschen kauen mampfen schlürfen nippen schlucken futtern schlemmen schmatzen ' +
      'grübeln überlegen vermuten ahnen rätseln zweifeln staunen wundern freuen ärgern langweilen ' +
      'erledigen erstellen herstellen anfertigen erschaffen erzeugen verursachen veranstalten unternehmen ' +
      'zerbrechen kriegen erben ernten sammeln stammen',
    sonder: {
      sein: { p1: 'bin', p2: 'bist', p5: 'seid', p6: 'sind' },
      haben: { p1: 'habe', p2: 'hast', p5: 'habt' },
      werden: { p1: 'werde', p2: 'wirst', p5: 'werdet' },
      können: { p1: 'kann', p2: 'kannst', p5: 'könnt' }, müssen: { p1: 'muss', p2: 'musst', p5: 'müsst' },
      wollen: { p1: 'will', p2: 'willst', p5: 'wollt' }, dürfen: { p1: 'darf', p2: 'darfst', p5: 'dürft' },
      sollen: { p1: 'soll', p2: 'sollst', p5: 'sollt' }, mögen: { p1: 'mag', p2: 'magst', p5: 'mögt' },
      wissen: { p1: 'weiss', p2: 'weisst', p5: 'wisst' }, tun: { p1: 'tue', p5: 'tut', p6: 'tun' },
      laufen: { p5: 'lauft' }, fahren: { p5: 'fahrt' }, schlafen: { p5: 'schlaft' }, fallen: { p5: 'fallt' }, halten: { p5: 'haltet' },
      tragen: { p5: 'tragt' }, lassen: { p5: 'lasst' }, essen: { p2: 'isst', p5: 'esst' }, lesen: { p2: 'liest', p5: 'lest' },
      vergessen: { p2: 'vergisst', p5: 'vergesst' }, fressen: { p2: 'frisst', p5: 'fresst' }, messen: { p2: 'misst', p5: 'messt' },
      helfen: { p5: 'helft' }, sprechen: { p5: 'sprecht' }, nehmen: { p2: 'nimmst', p5: 'nehmt' }, geben: { p2: 'gibst', p5: 'gebt' },
      sehen: { p2: 'siehst', p5: 'seht' }, treten: { p2: 'trittst', p5: 'tretet' }, werfen: { p5: 'werft' }, treffen: { p5: 'trefft' }
    }
  };
})();
