/**
 * Kuratierter Fragen- & Impuls-Katalog für „Impuls – Heute“
 * (30 Einträge je Kategorie = 150 Einträge gesamt).
 *
 * Alle 30 „Heute vor … Jahren“-Fakten (01.12.–30.12.) basieren auf
 * verifizierten Einträgen der deutschsprachigen Wikipedia.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  /* =========================================================================
   * 1. GESPRÄCHSEINSTIEGE – UNBEKANNTE (30 allgemeingültige Smalltalk-Fragen)
   * ========================================================================= */
  const UNBEKANNTE_POOL = [
    {
      id: 'unb-01',
      mainQuestion:
        '„Wie sieht bei dir ein richtig guter freier Tag aus, wenn gar nichts ansteht?“',
      followUp: '„Kommst du dazu aktuell oft genug?“',
    },
    {
      id: 'unb-02',
      mainQuestion:
        '„Planst du deine Wochenenden gern voraus oder entscheidest du lieber spontan?“',
      followUp: '„Und steht fürs nächste Wochenende schon irgendwas an?“',
    },
    {
      id: 'unb-03',
      mainQuestion:
        '„Welcher Ausflug oder Urlaub hat dir in letzter Zeit richtig gut gefallen?“',
      followUp: '„War das eher zum Abschalten oder viel unterwegs sein?“',
    },
    {
      id: 'unb-04',
      mainQuestion:
        '„Welche Küche oder welches Gericht geht bei dir eigentlich immer?“',
      followUp:
        '„Kochst du das auch selbst gern oder gehst du dafür lieber essen?“',
    },
    {
      id: 'unb-05',
      mainQuestion:
        '„Welche Serie, welches Buch oder welchen Podcast feierst du gerade?“',
      followUp: '„Eher zum Abschalten oder richtig zum Mitdenken?“',
    },
    {
      id: 'unb-06',
      mainQuestion:
        '„Welche Jahreszeit magst du am liebsten – und warum genau die?“',
      followUp:
        '„Gibt es etwas, das du in der Zeit jedes Jahr unbedingt machst?“',
    },
    {
      id: 'unb-07',
      mainQuestion: '„Was lässt dich komplett die Zeit vergessen?“',
      followUp: '„Wie bist du ursprünglich darauf gekommen?“',
    },
    {
      id: 'unb-08',
      mainQuestion:
        '„Ich suche noch Ideen für meinen nächsten Urlaub – welchen Ort kannst du wirklich empfehlen?“',
      followUp: '„Was hat dir dort am besten gefallen?“',
    },
    {
      id: 'unb-09',
      mainQuestion:
        '„Bist du im Urlaub eher Team Städtetrip, Strand oder Berge?“',
      followUp: '„Und was darf auf einer Reise für dich nie fehlen?“',
    },
    {
      id: 'unb-10',
      mainQuestion:
        '„Hörst du unterwegs eher Musik, Podcasts – oder genießt du auch mal einfach Ruhe?“',
      followUp: '„Hast du gerade eine Empfehlung, die man mal anmachen sollte?“',
    },
    {
      id: 'unb-11',
      mainQuestion:
        '„Machst du zum Ausgleich eher irgendeinen Sport oder etwas Kreatives?“',
      followUp: '„Machst du das schon lange oder erst seit Kurzem?“',
    },
    {
      id: 'unb-12',
      mainQuestion:
        '„Bist du eher jemand, der gern in großen Runden ist, oder lieber zu zweit und zu dritt?“',
      followUp: '„Was macht für dich einen richtig guten Abend aus?“',
    },
    {
      id: 'unb-13',
      mainQuestion:
        '„Gibt es eine Sportart oder ein Hobby, das du irgendwann unbedingt mal ausprobieren willst?“',
      followUp: '„Was reizt dich genau daran?“',
    },
    {
      id: 'unb-14',
      mainQuestion:
        '„Schaust du Filme lieber im Kino oder gemütlich zu Hause auf dem Sofa?“',
      followUp:
        '„Welcher Film hat dich zuletzt im Kino oder daheim wirklich gepackt?“',
    },
    {
      id: 'unb-15',
      mainQuestion:
        '„Bist du eher der Typ für Konzerte und Festivals oder für ruhigere Abende?“',
      followUp:
        '„Was war das beste Live-Erlebnis, bei dem du bisher warst?“',
    },
    {
      id: 'unb-16',
      mainQuestion:
        '„Kochst du gern selbst oder probierst du lieber neue Restaurants aus?“',
      followUp: '„Hast du ein Gericht, das dir fast immer gelingt?“',
    },
    {
      id: 'unb-17',
      mainQuestion:
        '„Liest du eher gedruckte Bücher, Hörbücher – oder kommst du im Alltag selten dazu?“',
      followUp: '„Welches Buch hat dir in letzter Zeit besonders gefallen?“',
    },
    {
      id: 'unb-18',
      mainQuestion:
        '„Bist du gern viel draußen in der Natur oder eher ein Stadtmensch?“',
      followUp: '„Wo gehst du hin, wenn du mal kurz den Kopf freibekommen willst?“',
    },
    {
      id: 'unb-19',
      mainQuestion:
        '„Magst du Spieleabende – und wenn ja, eher locker oder richtig ehrgeizig?“',
      followUp: '„Welches Spiel landet bei dir fast immer auf dem Tisch?“',
    },
    {
      id: 'unb-20',
      mainQuestion:
        '„Bist du eher Team Kaffee, Tee oder brauchst du morgens keins von beidem?“',
      followUp: '„Hast du dafür ein kleines Morgenritual?“',
    },
    {
      id: 'unb-21',
      mainQuestion:
        '„Reist du lieber an Orte, die du noch nie gesehen hast, oder fährst du gern an Lieblingsorte zurück?“',
      followUp: '„Welches Ziel steht bei dir ganz oben auf der Liste?“',
    },
    {
      id: 'unb-22',
      mainQuestion:
        '„Welche Musikrichtung läuft bei dir, wenn du richtig gute Laune hast?“',
      followUp: '„Hat sich dein Musikgeschmack über die Jahre stark verändert?“',
    },
    {
      id: 'unb-23',
      mainQuestion:
        '„Bist du eher jemand, der gern neue Cafés und Läden testet, oder hast du feste Stammplätze?“',
      followUp: '„Welcher Ort hier in der Nähe lohnt sich deiner Meinung nach?“',
    },
    {
      id: 'unb-24',
      mainQuestion:
        '„Bist du handwerklich oder kreativ begabt – oder lässt du da lieber andere ran?“',
      followUp: '„Was war das letzte Projekt, das du selbst umgesetzt hast?“',
    },
    {
      id: 'unb-25',
      mainQuestion:
        '„Wie schaltest du abends am besten vom Tag ab?“',
      followUp: '„Klappt das meistens oder hängt der Tag manchmal noch nach?“',
    },
    {
      id: 'unb-26',
      mainQuestion:
        '„Bist du eher ein Hunde- oder ein Katzenmensch – oder ganz neutral?“',
      followUp: '„Hattest du selbst mal ein Haustier?“',
    },
    {
      id: 'unb-27',
      mainQuestion:
        '„Probierst du im Restaurant gern das Unbekannteste auf der Karte oder bleibst du bei Bewährtem?“',
      followUp: '„Was war das Überraschendste, das du mal bestellt hast?“',
    },
    {
      id: 'unb-28',
      mainQuestion:
        '„Fährst du lieber Zug, Auto oder fliegst du am liebsten in den Urlaub?“',
      followUp: '„Was war die schönste Strecke, die du je gefahren bist?“',
    },
    {
      id: 'unb-29',
      mainQuestion:
        '„Gibt es ein Thema, über das du dich stundenlang unterhalten könntest?“',
      followUp: '„Wodurch hat dich das damals so begeistert?“',
    },
    {
      id: 'unb-30',
      mainQuestion:
        '„Bist du eher jemand, der gern früh im Jahr Urlaub plant, oder buchst du kurzfristig?“',
      followUp: '„Was war dein bester spontaner Trip bisher?“',
    },
  ];

  /* =========================================================================
   * 2. GESPRÄCHSEINSTIEGE – BEKANNTE (30 kurze, positive, konkrete Fragen)
   * ========================================================================= */
  const BEKANNTE_POOL = [
    {
      id: 'bek-01',
      mainQuestion:
        '„Was ist die beste kleine Anschaffung oder Angewohnheit, die deinen Alltag in letzter Zeit spürbar entspannter gemacht hat?“',
      followUp: '„Wieso hast du damit eigentlich nicht schon viel früher angefangen?“',
    },
    {
      id: 'bek-02',
      mainQuestion:
        '„Welchen großen Hype – ob Film, Trend oder Essen – verstehst du bis heute nicht?“',
      followUp: '„Hast du das auch schon mal laut in einer Runde gesagt?“',
    },
    {
      id: 'bek-03',
      mainQuestion:
        '„Auf welche Sache in den nächsten paar Wochen freust du dich gerade am meisten?“',
      followUp: '„Musst du davor noch irgendwas Nerviges hinter dich bringen?“',
    },
    {
      id: 'bek-04',
      mainQuestion:
        '„Wenn du über Nacht eine Fähigkeit mühelos beherrschen könntest – ob praktisch oder sinnlos –, welche wäre es?“',
      followUp:
        '„Würdest du das eher für dich selbst nutzen oder auch mal damit angeben?“',
    },
    {
      id: 'bek-05',
      mainQuestion:
        '„Was war das Zufälligste oder Absurdeste, das du in letzter Zeit unterwegs beobachtet oder erlebt hast?“',
      followUp: '„Hast du in dem Moment überhaupt gewusst, wie du reagieren sollst?“',
    },
    {
      id: 'bek-06',
      mainQuestion: '„Was war bisher das Beste an deiner Woche?“',
      followUp: '„Kam das spontan oder hast du dich schon drauf gefreut?“',
    },
    {
      id: 'bek-07',
      mainQuestion:
        '„Hast du zuletzt ein Café, Restaurant oder einen Spot entdeckt, den viel zu wenige kennen?“',
      followUp: '„Was sollte man dort unbedingt probieren?“',
    },
    {
      id: 'bek-08',
      mainQuestion:
        '„Wenn du ab morgen jeden Tag zwei Stunden geschenkt bekämst: Wofür würdest du sie wirklich nutzen?“',
      followUp: '„Eher für was Produktives oder ganz bewusst zum Nichtstun?“',
    },
    {
      id: 'bek-09',
      mainQuestion:
        '„Was war in letzter Zeit ein komplett ungeplanter Moment, der am Ende richtig gut wurde?“',
      followUp: '„Passiert dir sowas öfter, wenn du spontan bleibst?“',
    },
    {
      id: 'bek-10',
      mainQuestion:
        '„Gibt es irgendwas Neues, das du bald unbedingt mal ausprobieren willst?“',
      followUp: '„Was fehlt noch, damit du es einfach machst?“',
    },
    {
      id: 'bek-11',
      mainQuestion:
        '„Welchen Film oder welches Spiel würdest du gern nochmal zum allerersten Mal erleben?“',
      followUp: '„Weißt du noch, wie du damals darauf gestoßen bist?“',
    },
    {
      id: 'bek-12',
      mainQuestion:
        '„Welche kleine Sache im Alltag macht dich sofort besser gelaunt?“',
      followUp: '„Nutzt du das bewusst oder passiert es meistens nebenbei?“',
    },
    {
      id: 'bek-13',
      mainQuestion:
        '„Hast du gerade irgendeine neue Serie, ein Buch oder ein Thema, das dich abends komplett fesselt?“',
      followUp: '„Lohnt es sich wirklich oder ist es eher ein Guilty Pleasure?“',
    },
    {
      id: 'bek-14',
      mainQuestion:
        '„Hast du einen kleinen Geheimtipp, der dir im Alltag richtig viel Zeit oder Nerven spart?“',
      followUp: '„Wie bist du darauf gekommen?“',
    },
    {
      id: 'bek-15',
      mainQuestion:
        '„Welches Konzert, Event oder welchen Ausflug hast du dieses Mal richtig gut in Erinnerung behalten?“',
      followUp: '„Würdest du da sofort wieder hingehen?“',
    },
    {
      id: 'bek-16',
      mainQuestion:
        '„Wenn du einen Monat lang komplett ortsunabhängig arbeiten oder leben könntest – wo wärst du?“',
      followUp: '„Was würdest du dort nach Feierabend als Erstes machen?“',
    },
    {
      id: 'bek-17',
      mainQuestion:
        '„Welcher Trend aus deiner Schul- oder Jugendzeit dürfte deiner Meinung nach sofort ein Comeback feiern?“',
      followUp: '„Und welcher darf gern für immer wegbleiben?“',
    },
    {
      id: 'bek-18',
      mainQuestion:
        '„Hast du in letzter Zeit mal etwas gekocht oder gegessen, das dich komplett überrascht hat?“',
      followUp: '„Hast du es seitdem schon wieder gemacht?“',
    },
    {
      id: 'bek-19',
      mainQuestion:
        '„Welche App oder welches kleine Tool auf deinem Handy nutzt du erstaunlich oft?“',
      followUp: '„Und welche App könntest du eigentlich sofort löschen?“',
    },
    {
      id: 'bek-20',
      mainQuestion:
        '„Wenn du eine Sache an deiner Stadt oder Gegend per Fingerschnippen verbessern könntest – was wäre es?“',
      followUp: '„Und was findest du hier schon richtig gut gelöst?“',
    },
    {
      id: 'bek-21',
      mainQuestion:
        '„Hast du ein kleines Ritual am Wochenende, auf das du dich immer wieder freust?“',
      followUp: '„Seit wann machst du das schon so?“',
    },
    {
      id: 'bek-22',
      mainQuestion:
        '„Welche Empfehlung von jemand anderem hat sich für dich im Nachhinein als absoluter Volltreffer entpuppt?“',
      followUp: '„Gibst du den Tipp seitdem selbst ständig weiter?“',
    },
    {
      id: 'bek-23',
      mainQuestion:
        '„Wenn du eine Sportart oder ein Instrument sofort auf Profi-Niveau könntest – wofür würdest du dich entscheiden?“',
      followUp: '„Hast du das früher mal ausprobiert?“',
    },
    {
      id: 'bek-24',
      mainQuestion:
        '„Bei welcher kleinen Alltagssache bist du überraschend perfektionistisch?“',
      followUp: '„Und wo ist dir dafür fast alles egal?“',
    },
    {
      id: 'bek-25',
      mainQuestion:
        '„Was war der beste spontane Kauf unter 30 Euro, den du in letzter Zeit gemacht hast?“',
      followUp: '„Nutzt du das seitdem fast jeden Tag?“',
    },
    {
      id: 'bek-26',
      mainQuestion:
        '„Hast du eine Playlist oder ein Album, das bei dir sofort Urlaubsstimmung macht?“',
      followUp: '„Verbindest du damit einen bestimmten Ort?“',
    },
    {
      id: 'bek-27',
      mainQuestion:
        '„Welches unnütze Wissen hast du im Kopf, das bei jedem Quizabend Gold wert wäre?“',
      followUp: '„Woher weißt du sowas überhaupt?“',
    },
    {
      id: 'bek-28',
      mainQuestion:
        '„Wenn du eine Woche lang komplett ohne Handy wärst: Was würdest du am meisten vermissen – und was gar nicht?“',
      followUp: '„Hast du das schon mal ausprobiert?“',
    },
    {
      id: 'bek-29',
      mainQuestion:
        '„Gibt es eine Sache, bei der du deine Meinung in letzter Zeit komplett geändert hast?“',
      followUp: '„Was war der Auslöser dafür?“',
    },
    {
      id: 'bek-30',
      mainQuestion:
        '„Welcher Ort in der Nähe fühlt sich für dich sofort ein bisschen nach Kurzurlaub an?“',
      followUp: '„Wann warst du zuletzt dort?“',
    },
  ];

  /* =========================================================================
   * 3. GESPRÄCHSEINSTIEGE – BESTE FREUNDE (30 ehrliche, warme, tiefe Fragen)
   * ========================================================================= */
  const BESTE_FREUNDE_POOL = [
    {
      id: 'bf-01',
      mainQuestion:
        '„Was beschäftigt dich gerade im Hintergrund viel mehr, als man dir von außen anmerkt?“',
      followUp:
        '„Willst du darüber eher kurz Dampf ablassen oder suchst du wirklich nach einer Lösung?“',
    },
    {
      id: 'bf-02',
      mainQuestion:
        '„Worüber denkst du heute komplett anders als noch vor drei Jahren – und was hat das ausgelöst?“',
      followUp:
        '„Bist du froh über den Sinneswandel oder vermisst du manchmal die alte Sichtweise?“',
    },
    {
      id: 'bf-03',
      mainQuestion:
        '„Welche eine Sache in deinem Leben gibt dir gerade erstaunlich viel Energie – und welche zieht sie dir heimlich?“',
      followUp:
        '„Woran liegt es, dass der Energieräuber überhaupt noch so viel Platz hat?“',
    },
    {
      id: 'bf-04',
      mainQuestion:
        '„An welche gemeinsame Situation von uns musst du manchmal völlig zufällig denken und direkt schmunzeln?“',
      followUp: '„Glaubst du, wir würden das heute genauso wieder machen?“',
    },
    {
      id: 'bf-05',
      mainQuestion:
        '„Gibt es gerade etwas, das du eigentlich ziemlich gern tun würdest, aber immer wieder auf ‚irgendwann später‘ schiebst?“',
      followUp:
        '„Was wäre der kleinste, fast schon lächerlich einfache erste Schritt dafür?“',
    },
    {
      id: 'bf-06',
      mainQuestion:
        '„Welcher Satz oder welches Kompliment von jemandem ist dir über die Jahre hängen geblieben, weil es genau getroffen hat?“',
      followUp: '„Weiß die Person eigentlich, dass dir das so viel bedeutet hat?“',
    },
    {
      id: 'bf-07',
      mainQuestion:
        '„Wenn du für ein ganzes Jahr komplett folgenlos ein anderes Leben ausprobieren könntest – wo wärst du und wie sähe dein Dienstag aus?“',
      followUp:
        '„Welches kleine Stück davon ließe sich eigentlich auch in dein echtes Leben holen?“',
    },
    {
      id: 'bf-08',
      mainQuestion:
        '„Was bräuchtest du in dieser Lebensphase eigentlich öfter von den Menschen um dich herum?“',
      followUp:
        '„Fällt es dir leicht, danach zu fragen, oder hoffst du meistens, dass man es merkt?“',
    },
    {
      id: 'bf-09',
      mainQuestion:
        '„Wenn dein Leben eine Serie wäre: Wie würde das aktuelle Kapitel heißen – und welches Genre hätte es gerade?“',
      followUp: '„Welchen Plot-Twist würdest du dir für die nächste Folge wünschen?“',
    },
    {
      id: 'bf-10',
      mainQuestion:
        '„Worauf aus dem letzten Jahr bist du eigentlich heimlich stolz, redest aber fast nie darüber?“',
      followUp:
        '„Warum fällt es uns oft so schwer, sowas einfach mal laut zu feiern?“',
    },
    {
      id: 'bf-11',
      mainQuestion:
        '„Welche Entscheidung, vor der du erst richtig Respekt hattest, war rückblickend eine der besten überhaupt?“',
      followUp:
        '„Was würdest du jemandem raten, der gerade vor genau so einem Schritt steht?“',
    },
    {
      id: 'bf-12',
      mainQuestion:
        '„Woran merkst du heute – und woran in fünf Jahren –, dass du genau das richtige Leben für dich führst?“',
      followUp: '„Was davon ist jetzt schon da und was fehlt dir noch?“',
    },
    {
      id: 'bf-13',
      mainQuestion:
        '„Welche Erwartung an dich selbst würdest du am liebsten einfach mal komplett über Bord werfen?“',
      followUp: '„Wie sähe dein Alltag ohne diesen Druck aus?“',
    },
    {
      id: 'bf-14',
      mainQuestion:
        '„Gibt es eine Seite an dir, von der du das Gefühl hast, dass sie nur deine engsten Freunde wirklich kennen?“',
      followUp:
        '„Wünschst du dir manchmal, dass mehr Menschen diese Seite sehen?“',
    },
    {
      id: 'bf-15',
      mainQuestion:
        '„Wann hast du dich zuletzt so richtig angekommen und im Reinen mit dir gefühlt?“',
      followUp: '„Was genau hat diesen Moment möglich gemacht?“',
    },
    {
      id: 'bf-16',
      mainQuestion:
        '„Welchem früheren Ich von dir würdest du heute gern kurz auf die Schulter klopfen und sagen: ‚Wird alles gut‘?“',
      followUp: '„Was hätte dein früheres Ich am meisten überrascht?“',
    },
    {
      id: 'bf-17',
      mainQuestion:
        '„Gibt es eine Freundschaft oder Begegnung, die deinen Weg viel stärker geprägt hat, als du damals dachtest?“',
      followUp: '„Hast du mit dieser Person heute noch Kontakt?“',
    },
    {
      id: 'bf-18',
      mainQuestion:
        '„Wo merkst du gerade, dass du über dich hinauswächst – auch wenn es sich noch ungewohnt anfühlt?“',
      followUp: '„Was hilft dir dabei, dranzubleiben?“',
    },
    {
      id: 'bf-19',
      mainQuestion:
        '„Was würdest du öfter tun, wenn du dir sicher wärst, dass niemand dich dafür bewertet?“',
      followUp: '„Wessen Meinung hält dich da eigentlich am ehesten zurück?“',
    },
    {
      id: 'bf-20',
      mainQuestion:
        '„Welche Eigenschaft an Menschen zieht dich sofort an – und woran merkst du schnell, dass jemand dir wirklich guttut?“',
      followUp: '„Hat sich das bei dir über die Jahre verändert?“',
    },
    {
      id: 'bf-21',
      mainQuestion:
        '„Welche kleine Gewohnheit oder Entscheidung hat dein Leben stiller, aber nachhaltiger verändert als große Pläne?“',
      followUp: '„Wie bist du damals darauf gekommen?“',
    },
    {
      id: 'bf-22',
      mainQuestion:
        '„Worüber möchtest du in zehn Jahren beim Zurückblicken auf diese Zeit unbedingt lächeln können?“',
      followUp: '„Nimmst du dir dafür gerade genug Raum?“',
    },
    {
      id: 'bf-23',
      mainQuestion:
        '„Gibt es ein Thema, bei dem du erst spät gemerkt hast, dass du dir selbst zu streng warst?“',
      followUp: '„Wie gehst du heute damit um, wenn die alte Strenge wieder hochkommt?“',
    },
    {
      id: 'bf-24',
      mainQuestion:
        '„Was ist eine Sache, die du dir für unsere Freundschaft in den nächsten Jahren wünschst?“',
      followUp: '„Was sollten wir unbedingt mal wieder zusammen machen?“',
    },
    {
      id: 'bf-25',
      mainQuestion:
        '„Welcher Moment hat dir schon mal gezeigt, dass du deutlich mutiger bist, als du von dir selbst dachtest?“',
      followUp: '„Denkst du manchmal noch an dieses Gefühl zurück, wenn etwas schwer ist?“',
    },
    {
      id: 'bf-26',
      mainQuestion:
        '„Wenn du eine Sache aus deinem Alltag streichen könntest, die zwar wichtig wirkt, dich aber eigentlich nicht weiterbringt – was wäre es?“',
      followUp: '„Was würde passieren, wenn du sie testweise mal eine Woche weglässt?“',
    },
    {
      id: 'bf-27',
      mainQuestion:
        '„Welche Erinnerung aus deiner Kindheit oder Jugend fühlt sich bis heute nach purem Zuhause an?“',
      followUp: '„Gibt es heute noch einen Ort oder ein Geräusch, das dich sofort dorthin zurückbringt?“',
    },
    {
      id: 'bf-28',
      mainQuestion:
        '„Worin bist du in den letzten zwei Jahren spürbar gelassener geworden?“',
      followUp: '„Und was bringt dich trotzdem noch zuverlässig aus der Ruhe?“',
    },
    {
      id: 'bf-29',
      mainQuestion:
        '„Welchen Traum von früher hast du irgendwann losgelassen – und bist heute froh oder ein bisschen wehmütig darüber?“',
      followUp: '„Welcher neue Traum ist stattdessen nachgerückt?“',
    },
    {
      id: 'bf-30',
      mainQuestion:
        '„Wofür in deinem Leben bist du gerade dankbar, obwohl es im Alltag fast selbstverständlich geworden ist?“',
      followUp: '„Wann hast du das zuletzt bewusst wahrgenommen?“',
    },
  ];

  /* =========================================================================
   * 4. TAGES-RADAR (30 breit alltagstaugliche, konkrete Beobachtungs-Impulse)
   * ========================================================================= */
  const DAILY_RADAR_POOL = [
    {
      id: 'rad-01',
      title: 'Bücher im Alltag',
      observationFocus:
        'Achte heute im Café, in der Bahn oder im Wartebereich darauf, ob jemand ein gedrucktes Buch liest.',
      conversationHook:
        '„Mir ist dein Buch gerade aufgefallen – lohnt es sich?“',
    },
    {
      id: 'rad-02',
      title: 'Sticker, Taschen & Accessoires',
      observationFocus:
        'Halte heute Ausschau nach einem sympathischen Detail: einem Laptop-Sticker, einer besonderen Tasche oder einem coolen Pin.',
      conversationHook:
        '„Cooler Sticker auf deinem Laptop – woher kennst du das?“',
    },
    {
      id: 'rad-03',
      title: 'Kleine Alltags-Pannen',
      observationFocus:
        'Wenn heute etwas Kleines hakt (Verspätung, komische Durchsage, Aufzug streikt), nutze den gemeinsamen Moment für einen lockeren Kommentar.',
      conversationHook:
        '„Timing können die hier heute wirklich perfekt, oder?“',
    },
    {
      id: 'rad-04',
      title: 'Kleine Veränderung ansprechen',
      observationFocus:
        'Achte heute bei jemandem, den du kennst, auf eine positive Veränderung – eine neue Brille, neue Jacke oder auffällig gute Laune.',
      conversationHook:
        '„Irgendwas ist heute anders bei dir, ich kann’s nur nicht ganz festmachen – neue Brille oder einfach richtig gute Laune?“',
    },
    {
      id: 'rad-05',
      title: 'Auswahl vorm Regal',
      observationFocus:
        'Wenn du heute im Supermarkt unsicher vor zwei Sorten stehst (z. B. Kaffee, Pasta, Wein, Obst) und jemand daneben schaut, frag kurz um Rat.',
      conversationHook:
        '„Ich steh hier gerade komplett ratlos vor den Kaffeesorten – kennst du zufällig eine davon, die wirklich gut ist?“',
    },
    {
      id: 'rad-06',
      title: 'Direktes Kompliment unterwegs',
      observationFocus:
        'Achte heute auf ein Kleidungsstück, Schuhe oder eine Tasche, die dir wirklich gefällt – und mach ein kurzes, direktes Kompliment ohne große Vorrede.',
      conversationHook: '„Richtig starke Jacke – die steht dir super!“',
    },
    {
      id: 'rad-07',
      title: 'Hintergrundmusik im Café oder Laden',
      observationFocus:
        'Achte heute im Café, Laden oder Wartebereich auf die laufende Musik – wenn ein richtig guter Song oder angenehme Stimmung läuft, teil den Eindruck kurz.',
      conversationHook:
        '„Die Playlist hier macht heute erstaunlich gute Laune, oder?“',
    },
    {
      id: 'rad-08',
      title: 'Kaffee- oder Mittags-Pause',
      observationFocus:
        'Achte heute bei Kollegen oder Kommilitonen auf etwas Kleines auf dem Tisch – selbstgemachtes Essen, ein besonderer Snack oder eine coole Tasse.',
      conversationHook:
        '„Sieht richtig gut aus – hast du das selbst gemacht oder gibt es hier in der Nähe einen neuen Geheimtipp?“',
    },
    {
      id: 'rad-09',
      title: 'Gemeinsamer Blick ins Schaufenster',
      observationFocus:
        'Wenn du heute mit jemandem gleichzeitig vor einer Speisekarte draußen, einem Aushang oder einem besonderen Schaufenster stehen bleibst, kommentier kurz genau das Detail.',
      conversationHook:
        '„Ich überleg auch gerade, ob das so gut ist, wie es aussieht – warst du da schon mal drin?“',
    },
    {
      id: 'rad-10',
      title: 'Praktisches Alltags-Gadget',
      observationFocus:
        'Achte heute unterwegs, im Büro oder Hörsaal auf ein praktisches Teil, das du selbst spannend findest (Kopfhörer, E-Reader, Trinkflasche, Rucksack).',
      conversationHook:
        '„Kurze Frage zu deinen Kopfhörern – bist du mit denen wirklich zufrieden? Ich such gerade neue.“',
    },
    {
      id: 'rad-11',
      title: 'Notizbuch oder Planer',
      observationFocus:
        'Achte heute im Café, Meeting oder in der Bib darauf, ob jemand analog in ein schönes Notizbuch schreibt oder zeichnet.',
      conversationHook:
        '„Schönes Notizbuch – schreibst du lieber von Hand als am Laptop?“',
    },
    {
      id: 'rad-12',
      title: 'Besondere Schuhe oder Sneaker',
      observationFocus:
        'Achte heute beim Warten oder im Vorbeigehen auf auffällige oder wirklich stimmige Schuhe und gib ein entspanntes Kompliment.',
      conversationHook: '„Richtig coole Sneaker – die Farbe sieht super aus!“',
    },
    {
      id: 'rad-13',
      title: 'Frische Blumen oder Pflanzen',
      observationFocus:
        'Achte heute darauf, ob jemand mit einem Blumenstrauß oder einer Pflanze unterwegs ist – das sorgt fast immer für ein Lächeln.',
      conversationHook:
        '„Schöner Strauß – gibt’s heute einen besonderen Anlass oder einfach so für gute Laune?“',
    },
    {
      id: 'rad-14',
      title: 'Bäckerei-Auslage',
      observationFocus:
        'Wenn du heute beim Bäcker vor zwei Teilchen schwankst und jemand neben dir ebenfalls schaut, nutze das kleine Dilemma für einen kurzen Satz.',
      conversationHook:
        '„Schwere Entscheidung heute – eher Zimtschnecke oder das Laugengebäck?“',
    },
    {
      id: 'rad-15',
      title: 'Besondere Kaffeetasse im Büro',
      observationFocus:
        'Achte heute in der Küche oder am Schreibtisch bei jemandem auf eine Tasse mit Spruch, Motiv oder Geschichte.',
      conversationHook:
        '„Deine Tasse ist mir gerade erst aufgefallen – gibt’s dazu eine Geschichte?“',
    },
    {
      id: 'rad-16',
      title: 'Reisetasche oder Koffer unterwegs',
      observationFocus:
        'Achte heute am Bahnhof, in der Bahn oder im Flur darauf, ob jemand mit Koffer oder Weekender unterwegs ist.',
      conversationHook:
        '„Sieht nach Kurztrip aus – geht’s gerade erst los oder schon wieder zurück?“',
    },
    {
      id: 'rad-17',
      title: 'Kleine Geste im Alltag',
      observationFocus:
        'Wenn dir heute jemand die Tür aufhält, Platz macht oder kurz hilft, geh einen Schritt über das automatische „Danke“ hinaus.',
      conversationHook:
        '„Danke dir, das war gerade echt aufmerksam – schönen Tag dir noch!“',
    },
    {
      id: 'rad-18',
      title: 'Gute Laune im Vorbeigehen',
      observationFocus:
        'Achte heute bei Bekannten oder Kollegen darauf, wer auffällig entspannt oder gut drauf wirkt, und sprich es direkt an.',
      conversationHook:
        '„Du wirkst heute richtig entspannt – was ist dein Geheimnis für diesen Tag?“',
    },
    {
      id: 'rad-19',
      title: 'Neue Einrichtung oder Deko',
      observationFocus:
        'Achte heute in einem Café, Büro oder Laden auf ein Detail im Raum, das neu oder besonders schön gemacht ist (Licht, Pflanze, Poster).',
      conversationHook:
        '„Das Bild an der Wand hier ist mir noch nie aufgefallen – passt richtig gut rein.“',
    },
    {
      id: 'rad-20',
      title: 'Büchertisch im Buchladen',
      observationFocus:
        'Wenn du heute in einer Buchhandlung oder am Kiosk neben jemandem vorm selben Tisch stehst, sprich kurz ein auffälliges Cover an.',
      conversationHook:
        '„Über das Buch bin ich jetzt schon dreimal gestolpert – hast du davon schon was gehört?“',
    },
    {
      id: 'rad-21',
      title: 'Handy- oder Laptop-Hintergrund',
      observationFocus:
        'Achte heute im Gespräch mit Bekannten oder Kollegen kurz auf ein auffälliges Urlaubs- oder Naturfoto als Sperrbildschirm oder Wallpaper.',
      conversationHook:
        '„Starkes Foto auf deinem Bildschirm – wo ist das entstanden?“',
    },
    {
      id: 'rad-22',
      title: 'Spontane Straße oder Baustelle',
      observationFocus:
        'Wenn heute eine unerwartete Umleitung, Baustelle oder volle Bahn alle kurz stoppt, teil ein kurzes Grinsen statt zu seufzen.',
      conversationHook:
        '„Heute testen sie unsere Geduld mal wieder ordentlich, oder?“',
    },
    {
      id: 'rad-23',
      title: 'Ungewöhnliches Getränk im Café',
      observationFocus:
        'Achte heute im Café oder in der Pause auf ein spannendes Getränk nebenan (Matcha, besonderer Tee, hausgemachte Limo).',
      conversationHook:
        '„Sieht richtig erfrischend aus – schmeckt der Matcha hier wirklich gut?“',
    },
    {
      id: 'rad-24',
      title: 'Fahrrad oder Helm',
      observationFocus:
        'Achte heute am Fahrradständer oder im Eingang auf jemanden mit schickem Rad oder sportlichem Setup.',
      conversationHook:
        '„Schickes Rad – fährst du damit bei jedem Wetter?“',
    },
    {
      id: 'rad-25',
      title: 'Gemüse- oder Obststand',
      observationFocus:
        'Wenn du heute vor der Obst- oder Gemüseauslage überlegst, ob etwas reif ist, hol dir kurz eine zweite Meinung daneben.',
      conversationHook:
        '„Ich bin bei Avocados immer komplett hoffnungslos – woran erkennst du, ob die heute schon gut sind?“',
    },
    {
      id: 'rad-26',
      title: 'Gemeinsame Pause nach einem Termin',
      observationFocus:
        'Achte heute direkt nach einem Meeting, einer Vorlesung oder einem Kurs auf die zwei Minuten beim Rausgehen statt sofort loszurennen.',
      conversationHook:
        '„Wie fandest du das gerade – war für dich was Nützliches dabei?“',
    },
    {
      id: 'rad-27',
      title: 'Schmuck, Uhr oder Brille',
      observationFocus:
        'Achte heute auf ein dezentes, stilvolles Detail (besondere Uhr, Ring, Brillenfassung) und sag ein ehrliches, knappes Kompliment.',
      conversationHook:
        '„Die Brille steht dir richtig gut – sehr stimmige Form!“',
    },
    {
      id: 'rad-28',
      title: 'Guter Duft aus einer Küche oder Bäckerei',
      observationFocus:
        'Wenn heute in der Kantine, im Café oder auf der Straße etwas unglaublich gut riecht, nutze den geteilten Sinneseindruck.',
      conversationHook:
        '„Hier riecht es gerade so gut, dass ich meine eigentliche Bestellung sofort vergessen habe.“',
    },
    {
      id: 'rad-29',
      title: 'Wochenmarkt oder Pop-up-Stand',
      observationFocus:
        'Achte heute beim Schlendern auf einen Stand mit regionalen Sachen (Honig, Käse, Gewürze, Gebäck), vor dem noch jemand stöbert.',
      conversationHook:
        '„Hast du hier schon mal was probiert? Ich überlege gerade zwischen zwei Sorten.“',
    },
    {
      id: 'rad-30',
      title: 'Kleines Wochenend-Echo am Montag',
      observationFocus:
        'Achte heute bei jemandem aus deinem Umfeld auf ein kleines Detail nach dem Wochenende (Sonnenbräune, Konzertbändchen, neue Energie).',
      conversationHook:
        '„Sieht nach einem richtig guten Wochenende aus – wo warst du unterwegs?“',
    },
  ];

  /* =========================================================================
   * 5. HEUTE VOR … JAHREN (30 verifizierte Wikipedia-Jahrestage: 01.12.–30.12.)
   * ========================================================================= */
  const ON_THIS_DAY_POOL = [
    {
      key: '12-01',
      month: 12,
      day: 1,
      formattedDate: '01.12.',
      yearTitle: '1876 · Start der Berliner Rohrpost',
      event:
        'Am 1. Dezember 1876 ging in Berlin das öffentliche Rohrpostnetz in Betrieb – 15 Rohrpostämter und knapp 26 Kilometer unterirdische Röhren schossen Eilbriefe per Luftdruck quer durch die Stadt.',
      question:
        '„Welche alte Technik von früher findest du heute noch überraschend faszinierend?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/1._Dezember',
    },
    {
      key: '12-02',
      month: 12,
      day: 2,
      formattedDate: '02.12.',
      yearTitle: '1409 · Eröffnung der Universität Leipzig',
      event:
        'Am 2. Dezember 1409 wurde die Universität Leipzig feierlich eröffnet – entstanden, weil hunderte Studenten und Gelehrte aus Prag abwanderten und einfach eine neue Uni gründeten.',
      question:
        '„Wenn du heute nochmal völlig frei irgendein Fach aus reiner Neugier studieren könntest – welches wäre es?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/2._Dezember',
    },
    {
      key: '12-03',
      month: 12,
      day: 3,
      formattedDate: '03.12.',
      yearTitle: '1992 · Die erste SMS der Welt',
      event:
        'Am 3. Dezember 1992 verschickte der britische Ingenieur Neil Papworth die weltweit erste SMS – von einem PC an ein Mobiltelefon. Sie bestand aus genau zwei Worten: „Merry Christmas“.',
      question:
        '„Wem schreibst du heute noch am liebsten ganz kurze Nachrichten zwischendurch – oder bist du eher Team Sprachnachricht und Anruf?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/3._Dezember',
    },
    {
      key: '12-04',
      month: 12,
      day: 4,
      formattedDate: '04.12.',
      yearTitle: '1926 · Einweihung des Bauhauses in Dessau',
      event:
        'Am 4. Dezember 1926 wurde das von Walter Gropius entworfene Bauhausgebäude in Dessau eingeweiht – ein Schlüsselbau, der modernes Design, Architektur und Alltagsgegenstände bis heute prägt.',
      question:
        '„Gibt es einen ganz normalen Alltagsgegenstand, dessen Design dich richtig begeistert – oder heimlich wahnsinnig macht?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/4._Dezember',
    },
    {
      key: '12-05',
      month: 12,
      day: 5,
      formattedDate: '05.12.',
      yearTitle: '1854 · Genehmigung der ersten Litfaßsäulen',
      event:
        'Am 5. Dezember 1854 erhielt der Berliner Drucker Ernst Litfaß nach jahrelangen Verhandlungen die Genehmigung für seine „Annoncier-Säulen“ – erfunden, um dem wilden Plakatieren in der Stadt ein geordnetes Zuhause zu geben.',
      question:
        '„Welche Werbung, welches Plakat oder welcher Spruch im Stadtbild ist dir im Kopf geblieben, weil es irgendwie anders war?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/5._Dezember',
    },
    {
      key: '12-06',
      month: 12,
      day: 6,
      formattedDate: '06.12.',
      yearTitle: '1912 · Fund der Büste der Nofretete',
      event:
        'Am 6. Dezember 1912 entdeckte ein Grabungsteam um Ludwig Borchardt in Tell el-Amarna die weltberühmte Büste der altägyptischen Königin Nofretete. Ins Grabungstagebuch schrieb er nur: „Beschreiben nützt nichts, ansehen.“',
      question:
        '„Was war ein Ort, ein Kunstwerk oder ein Moment, bei dem Fotos vorher gar nicht gereicht haben – man musste es wirklich selbst gesehen haben?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/6._Dezember',
    },
    {
      key: '12-07',
      month: 12,
      day: 7,
      formattedDate: '07.12.',
      yearTitle: '1835 · Erste Dampfeisenbahn in Deutschland',
      event:
        'Am 7. Dezember 1835 fuhr die Dampflokomotive „Adler“ auf der gut sechs Kilometer langen Strecke zwischen Nürnberg und Fürth – die Eröffnungsfahrt der ersten mit Lokomotiven betriebenen Eisenbahn Deutschlands.',
      question:
        '„Magst du lange Zugfahrten eigentlich als kleine Auszeit – oder ist Bahnfahren für dich reines Glücksspiel?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/7._Dezember',
    },
    {
      key: '12-08',
      month: 12,
      day: 8,
      formattedDate: '08.12.',
      yearTitle: '1976 · „Hotel California“ erscheint',
      event:
        'Am 8. Dezember 1976 veröffentlichten die Eagles ihr Album „Hotel California“ – das Titelstück mit dem berühmten Gitarrensolo zählt bis heute zu den bekanntesten Rocksongs der Welt.',
      question:
        '„Welcher Song ist für dich so zeitlos, dass du ihn auch nach dem hundertsten Mal nie wegdrückst?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/8._Dezember',
    },
    {
      key: '12-09',
      month: 12,
      day: 9,
      formattedDate: '09.12.',
      yearTitle: '1968 · Erste Demo der Computermaus',
      event:
        'Am 9. Dezember 1968 stellte Douglas Engelbart in San Francisco erstmals öffentlich eine Computermaus vor – damals noch ein kleines Holzkästchen mit roter Taste und zwei Rädchen an der Unterseite.',
      question:
        '„Auf welche Erfindung aus der Tech-Welt könntest du im Alltag am wenigsten verzichten?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/9._Dezember',
    },
    {
      key: '12-10',
      month: 12,
      day: 10,
      formattedDate: '10.12.',
      yearTitle: '1901 · Erste Verleihung der Nobelpreise',
      event:
        'Am 10. Dezember 1901, dem fünften Todestag Alfred Nobels, wurden in Stockholm und Oslo erstmals die Nobelpreise verliehen – den ersten Physik-Nobelpreis erhielt Wilhelm Conrad Röntgen.',
      question:
        '„Wenn es einen inoffiziellen ‚Nobelpreis des Alltags‘ gäbe: Für welche Erfindung oder kleine Heldentat würdest du ihn sofort vergeben?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/10._Dezember',
    },
    {
      key: '12-11',
      month: 12,
      day: 11,
      formattedDate: '11.12.',
      yearTitle: '1972 · Apollo 17 landet auf dem Mond',
      event:
        'Am 11. Dezember 1972 landete Apollo 17 mit Eugene Cernan und Harrison Schmitt auf dem Mond – bis heute die bislang letzten Menschen, die Mondboden betreten haben.',
      question:
        '„Wenn ein Flug ins All irgendwann völlig sicher und bezahlbar wäre – würdest du einsteigen oder lieber mit beiden Beinen auf der Erde bleiben?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/11._Dezember',
    },
    {
      key: '12-12',
      month: 12,
      day: 12,
      formattedDate: '12.12.',
      yearTitle: '1913 · Die gestohlene Mona Lisa taucht auf',
      event:
        'Am 12. Dezember 1913 wurde in Florenz der Kunstdieb Vincenzo Peruggia festgenommen, nachdem er versucht hatte, die über zwei Jahre zuvor aus dem Louvre gestohlene Mona Lisa einem Kunsthändler anzubieten.',
      question:
        '„Gibt es einen berühmten Klassiker – egal ob Kunst, Film oder Musik –, der vor allem durch die Geschichte drumherum so groß geworden ist?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/12._Dezember',
    },
    {
      key: '12-13',
      month: 12,
      day: 13,
      formattedDate: '13.12.',
      yearTitle: '1934 · Erste Geschichte von „Vater und Sohn“',
      event:
        'Am 13. Dezember 1934 erschien in der „Berliner Illustrirten Zeitung“ die allererste Bildergeschichte der berühmten Comic-Reihe „Vater und Sohn“ von e.o.plauen – ganz ohne Worte, nur über Gestik und Humor.',
      question:
        '„Welche Serie, welchen Comic oder welches Buch aus deiner Kindheit würdest du heute noch gern mal wieder in die Hand nehmen?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/13._Dezember',
    },
    {
      key: '12-14',
      month: 12,
      day: 14,
      formattedDate: '14.12.',
      yearTitle: '1911 · Roald Amundsen erreicht den Südpol',
      event:
        'Am 14. Dezember 1911 erreichte der norwegische Polarforscher Roald Amundsen mit vier Begleitern als erster Mensch den geografischen Südpol – gut einen Monat vor dem britischen Team um Robert Falcon Scott.',
      question:
        '„Reizen dich extreme Reiseziele mit Kälte, Wildnis und Abenteuer – oder fängt echter Urlaub bei dir erst ab 25 Grad an?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/14._Dezember',
    },
    {
      key: '12-15',
      month: 12,
      day: 15,
      formattedDate: '15.12.',
      yearTitle: '1964 · Kanada bekommt seine Ahornblatt-Flagge',
      event:
        'Am 15. Dezember 1964 beschloss das kanadische Parlament offiziell die rot-weiße „Maple Leaf“-Flagge mit dem Ahornblatt – heute eines der weltweit bekanntesten Landessymbole.',
      question:
        '„Welches Land hat für dich eine besondere Ausstrahlung, obwohl du vielleicht noch gar nicht dort warst?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/15._Dezember',
    },
    {
      key: '12-16',
      month: 12,
      day: 16,
      formattedDate: '16.12.',
      yearTitle: '1995 · Der Name „Euro“ wird festgelegt',
      event:
        'Am 16. Dezember 1995 legten die Staats- und Regierungschefs auf dem EU-Gipfel in Madrid offiziell den Namen „Euro“ für die gemeinsame europäische Währung fest.',
      question:
        '„Zahlst du im Alltag eigentlich fast nur noch mit Karte und Handy – oder hast du immer gern noch Bargeld dabei?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/16._Dezember',
    },
    {
      key: '12-17',
      month: 12,
      day: 17,
      formattedDate: '17.12.',
      yearTitle: '1903 · Erster Motorflug der Brüder Wright',
      event:
        'Am 17. Dezember 1903 hob Orville Wright bei Kitty Hawk zum ersten gesteuerten Motorflug der Geschichte ab – zwölf Sekunden und rund 37 Meter. Beim vierten Versuch am selben Tag schaffte sein Bruder Wilbur schon etwa 260 Meter.',
      question:
        '„Erinnerst du dich noch an das Gefühl, als dir etwas zum allerersten Mal geklappt hat, das vorher ewig unmöglich schien?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/17._Dezember',
    },
    {
      key: '12-18',
      month: 12,
      day: 18,
      formattedDate: '18.12.',
      yearTitle: '1892 · Uraufführung von „Der Nussknacker“',
      event:
        'Am 18. Dezember 1892 wurde Pjotr Iljitsch Tschaikowskis Ballett „Der Nussknacker“ am Mariinski-Theater in Sankt Petersburg uraufgeführt – anfangs verhalten aufgenommen, heute ein weltweiter Winterklassiker.',
      question:
        '„Gibt es eine Winter- oder Weihnachtstradition, auf die du dich jedes Jahr richtig freust?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/18._Dezember',
    },
    {
      key: '12-19',
      month: 12,
      day: 19,
      formattedDate: '19.12.',
      yearTitle: '1843 · „Eine Weihnachtsgeschichte“ erscheint',
      event:
        'Am 19. Dezember 1843 veröffentlichte Charles Dickens „A Christmas Carol“ („Eine Weihnachtsgeschichte“) – die Erstauflage war innerhalb weniger Tage komplett ausverkauft.',
      question:
        '„Welche Geschichte, welchen Film oder welche Tradition holst du jedes Jahr im Dezember fast automatisch wieder raus?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/19._Dezember',
    },
    {
      key: '12-20',
      month: 12,
      day: 20,
      formattedDate: '20.12.',
      yearTitle: '1971 · Gründung von „Ärzte ohne Grenzen“',
      event:
        'Am 20. Dezember 1971 schlossen sich in Paris junge Ärztinnen, Ärzte und Journalisten zusammen und gründeten die unabhängige Hilfsorganisation „Ärzte ohne Grenzen“.',
      question:
        '„Vor welcher Art von Beruf oder Engagement hast du im Alltag besonders viel Respekt?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/20._Dezember',
    },
    {
      key: '12-21',
      month: 12,
      day: 21,
      formattedDate: '21.12.',
      yearTitle: '1913 · Das erste moderne Kreuzworträtsel',
      event:
        'Am 21. Dezember 1913 erschien in der Weihnachtsbeilage der „New York World“ das weltweit erste moderne Kreuzworträtsel von Arthur Wynne – rautenförmig, ohne schwarze Felder, und in der Mitte stand als Starthilfe schon das Wort „FUN“.',
      question:
        '„Welches Spiel oder Rätsel packt dich bis heute sofort – egal ob Sudoku, Wordle, Schach oder ein gutes Brettspiel?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/21._Dezember',
    },
    {
      key: '12-22',
      month: 12,
      day: 22,
      formattedDate: '22.12.',
      yearTitle: '1938 · Lebender Quastenflosser entdeckt',
      event:
        'Am 22. Dezember 1938 entdeckte die Museumskuratorin Marjorie Courtenay-Latimer in Südafrika einen lebenden Quastenflosser – eine Fischgruppe, die bis dahin seit der Kreidezeit als ausgestorben galt.',
      question:
        '„Findest du den Gedanken faszinierend oder eher unheimlich, wie viel in der Tiefsee bis heute noch völlig unentdeckt ist?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/22._Dezember',
    },
    {
      key: '12-23',
      month: 12,
      day: 23,
      formattedDate: '23.12.',
      yearTitle: '1958 · Eröffnung des Tokyo Tower',
      event:
        'Am 23. Dezember 1958 wurde der Tokyo Tower offiziell für Besucher geöffnet – inspiriert vom Pariser Eiffelturm, aber in markantem Orange-Weiß gestrichen und sogar ein paar Meter höher.',
      question:
        '„Welche Stadt auf der Welt würdest du unbedingt mal bei Nacht von ganz oben sehen wollen?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/23._Dezember',
    },
    {
      key: '12-24',
      month: 12,
      day: 24,
      formattedDate: '24.12.',
      yearTitle: '1968 · Apollo 8 fotografiert „Earthrise“',
      event:
        'Am 24. Dezember 1968 erreichte Apollo 8 als erste bemannte Mission eine Mondumlaufbahn – dabei entstand das weltberühmte Foto „Earthrise“, das erstmals die blaue Erde über dem Mondhorizont zeigte.',
      question:
        '„Welches Foto oder welcher Ausblick hat bei dir mal kurz alles andere in Perspektive gerückt?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/24._Dezember',
    },
    {
      key: '12-25',
      month: 12,
      day: 25,
      formattedDate: '25.12.',
      yearTitle: '2002 · Transsibirische Eisenbahn voll elektrifiziert',
      event:
        'Am 25. Dezember 2002 wurde die vollständige Elektrifizierung der über 9.000 Kilometer langen Transsibirischen Eisenbahn abgeschlossen – eine der legendärsten Bahnstrecken der Welt.',
      question:
        '„Hättest du Lust auf eine mehrtägige Zugreise quer durch einen Kontinent – oder würdest du nach sechs Stunden unruhig werden?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/25._Dezember',
    },
    {
      key: '12-26',
      month: 12,
      day: 26,
      formattedDate: '26.12.',
      yearTitle: '1860 · Erstes Vereins-Fußballspiel der Welt',
      event:
        'Am 26. Dezember 1860 traten der FC Sheffield und der FC Hallam gegeneinander an – das erste offizielle Fußballspiel zwischen zwei eigenständigen Fußballvereinen in der Geschichte.',
      question:
        '„Schaust du bei großen Sportevents gern mit – oder reizt dich selber aktiv sein deutlich mehr als Zuschauen?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/26._Dezember',
    },
    {
      key: '12-27',
      month: 12,
      day: 27,
      formattedDate: '27.12.',
      yearTitle: '1831 · Charles Darwin sticht mit der „Beagle“ in See',
      event:
        'Am 27. Dezember 1831 brach der erst 22-jährige Charles Darwin an Bord der HMS Beagle zu seiner fünfjährigen Weltreise auf – die Beobachtungen unterwegs legten den Grundstein für seine Evolutionstheorie.',
      question:
        '„Wenn du ein halbes Jahr lang eine Forschungs- oder Entdeckungsreise machen könntest – wohin würde sie dich führen?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/27._Dezember',
    },
    {
      key: '12-28',
      month: 12,
      day: 28,
      formattedDate: '28.12.',
      yearTitle: '1895 · Geburtsstunde des öffentlichen Kinos',
      event:
        'Am 28. Dezember 1895 führten die Brüder Auguste und Louis Lumière im Pariser „Grand Café“ erstmals Kurzfilme mit ihrem Cinématographe vor zahlendem Publikum auf – das Datum gilt als Geburtstag des Kinos.',
      question:
        '„Welcher Film hat dich im Kino mal so sehr reingezogen, dass du nach dem Abspann kurz gar nichts sagen wolltest?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/28._Dezember',
    },
    {
      key: '12-29',
      month: 12,
      day: 29,
      formattedDate: '29.12.',
      yearTitle: '1935 · Saint-Exupérys Notlandung in der Wüste',
      event:
        'Am 29. Dezember 1935 musste der Pilot und Schriftsteller Antoine de Saint-Exupéry bei einem Langstreckenflug in der ägyptischen Wüste notlanden – er überlebte fünf Tage im Sand und verarbeitete das Erlebnis später in „Der kleine Prinz“.',
      question:
        '„Welches Buch oder Zitat begleitest du schon richtig lange, weil es für dich irgendwie immer wahr bleibt?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/29._Dezember',
    },
    {
      key: '12-30',
      month: 12,
      day: 30,
      formattedDate: '30.12.',
      yearTitle: '2011 · Samoa überspringt den 30. Dezember',
      event:
        'Am 30. Dezember 2011 wechselten die Inselstaaten Samoa und Tokelau aus wirtschaftlichen Gründen die Seite der Datumsgrenze – direkt nach dem 29. Dezember folgte dort der 31. Dezember.',
      question:
        '„Wenn du umgekehrt einen einzigen Kalendertag im Jahr einfach doppelt bekommen könntest – welchen würdest du wählen?“',
      wikipediaUrl: 'https://de.wikipedia.org/wiki/30._Dezember',
    },
  ];

  const ON_THIS_DAY_BY_KEY = Object.fromEntries(
    ON_THIS_DAY_POOL.map((entry) => [entry.key, entry])
  );

  App.QuestionsCatalog = {
    starters: {
      unbekannte: UNBEKANNTE_POOL,
      bekannte: BEKANNTE_POOL,
      beste_freunde: BESTE_FREUNDE_POOL,
    },
    dailyRadar: DAILY_RADAR_POOL,
    onThisDayList: ON_THIS_DAY_POOL,
    onThisDayByKey: ON_THIS_DAY_BY_KEY,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
